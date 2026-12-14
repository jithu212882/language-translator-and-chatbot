"""FastAPI APIRouter for Gemini-powered page translation."""

import logging
import time

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator
from slowapi import Limiter
from slowapi.util import get_remote_address

from language_module.languages import SUPPORTED_LANGUAGES, get_language
from language_module.server.cache import TranslationCache
from language_module.server.config import get_settings
from language_module.server.gemini_client import (
    GeminiQuotaError,
    get_remaining_daily_budget,
    translate_batch,
)

logger = logging.getLogger("language_module")

router = APIRouter(tags=["translation"])
limiter = Limiter(key_func=get_remote_address)

_settings = get_settings()
_cache = TranslationCache(_settings.cache_db_path)


class TranslateRequest(BaseModel):
    """Request body for POST /api/translate."""

    target_language: str = Field(..., min_length=2, max_length=16)
    strings: list[str] = Field(..., min_length=1)

    @field_validator("strings")
    @classmethod
    def validate_strings(cls, v: list[str]) -> list[str]:
        settings = get_settings()
        if len(v) > settings.max_strings_per_request:
            raise ValueError(
                f"Maximum {settings.max_strings_per_request} strings allowed per request."
            )
        for item in v:
            if len(item) > settings.max_chars_per_string:
                raise ValueError(
                    f"Each string must be at most {settings.max_chars_per_string} characters."
                )
        return v


class TranslateResponse(BaseModel):
    """Response body for POST /api/translate."""

    target_language: str
    translations: list[str]
    cache_hits: int
    ai_calls: int


async def _translate_with_fallback(
    strings: list[str],
    target_language_name: str,
) -> list[str]:
    """Translate strings: retry once on mismatch/error, then split batch, then fall back to English."""
    if not strings:
        return []

    for attempt in range(2):
        try:
            return await translate_batch(strings, target_language_name)
        except GeminiQuotaError:
            raise
        except Exception as exc:
            logger.warning(
                "Gemini attempt %d failed for batch of %d: %s",
                attempt + 1,
                len(strings),
                exc,
            )

    if len(strings) > 1:
        mid = len(strings) // 2
        left = await _translate_with_fallback(strings[:mid], target_language_name)
        right = await _translate_with_fallback(strings[mid:], target_language_name)
        return left + right

    logger.error("Falling back to original English for string: %r", strings[0][:60])
    return strings


@router.get("/health")
async def health() -> dict[str, str | int]:
    """Health check endpoint."""
    settings = get_settings()
    return {
        "status": "ok",
        "provider": "gemini",
        "model": settings.gemini_model,
        "remaining_daily_budget": get_remaining_daily_budget(_cache),
    }


@router.get("/api/languages")
async def list_languages() -> list[dict]:
    """Return all supported languages."""
    return SUPPORTED_LANGUAGES


@router.post("/api/translate", response_model=TranslateResponse)
@limiter.limit(f"{_settings.rate_limit_per_minute}/minute")
async def translate(request: Request, body: TranslateRequest) -> TranslateResponse | JSONResponse:
    """Translate a batch of English strings into the requested target language."""
    t0 = time.perf_counter()
    lang_info = get_language(body.target_language)
    if not lang_info:
        raise HTTPException(status_code=400, detail=f"Unsupported language: {body.target_language}")

    if body.target_language == "en":
        return TranslateResponse(
            target_language="en",
            translations=body.strings,
            cache_hits=len(body.strings),
            ai_calls=0,
        )

    unique_strings = list(dict.fromkeys(body.strings))
    cached = _cache.get_many(body.target_language, unique_strings)
    missing = [s for s in unique_strings if s not in cached]

    cache_hits = len(unique_strings) - len(missing)
    gemini_calls = 0

    if missing:
        if await request.is_disconnected():
            logger.info(
                "lang=%s strings=%d cache_hits=%d gemini_calls=0 duration=%.2fs result=client_disconnected remaining_daily_budget=%d",
                body.target_language,
                len(body.strings),
                cache_hits,
                time.perf_counter() - t0,
                get_remaining_daily_budget(_cache),
            )
            return JSONResponse(status_code=499, content={"detail": "Client disconnected"})

        target_name = f"{lang_info['english_name']} ({lang_info['native_name']})"
        try:
            translated_missing = await _translate_with_fallback(missing, target_name)
        except GeminiQuotaError as exc:
            logger.error(
                "lang=%s strings=%d cache_hits=%d gemini_calls=0 duration=%.2fs result=503 remaining_daily_budget=%d",
                body.target_language,
                len(body.strings),
                cache_hits,
                time.perf_counter() - t0,
                get_remaining_daily_budget(_cache),
            )
            return JSONResponse(
                status_code=503,
                content={"detail": str(exc)},
                headers={"Retry-After": str(exc.retry_after)},
            )
        gemini_calls = len(missing)

        new_pairs = [
            (src, dst)
            for src, dst in zip(missing, translated_missing)
            if dst != src
        ]
        if new_pairs:
            _cache.set_many(body.target_language, new_pairs)
        for src, dst in zip(missing, translated_missing):
            cached[src] = dst

    logger.info(
        "lang=%s strings=%d cache_hits=%d gemini_calls=%d duration=%.2fs result=200 remaining_daily_budget=%d",
        body.target_language,
        len(body.strings),
        cache_hits,
        gemini_calls,
        time.perf_counter() - t0,
        get_remaining_daily_budget(_cache),
    )

    ordered = [cached.get(s, s) for s in body.strings]
    return TranslateResponse(
        target_language=body.target_language,
        translations=ordered,
        cache_hits=cache_hits,
        ai_calls=gemini_calls,
    )
