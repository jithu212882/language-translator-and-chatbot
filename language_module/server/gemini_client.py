"""Google Gemini translation client with RPM rate gate and daily budget protection.

To swap the AI provider later, replace `translate_batch` in this single file.
"""

import asyncio
import datetime
import json
import logging
import re
import time
from collections import deque

from google import genai
from google.genai import types

from language_module.server.cache import TranslationCache
from language_module.server.config import get_settings

logger = logging.getLogger("language_module.gemini")

SYSTEM_PROMPT = (
    "You are a professional website translator. Translate the given JSON array of English "
    "strings naturally for a professional business website into {target_language}. "
    "Keep brand names, product names, emails, URLs, and numbers unchanged. "
    "Return ONLY a valid JSON array of strings with identical length and order."
)

_rpm_lock = asyncio.Lock()
_request_timestamps: deque[float] = deque()


class GeminiQuotaError(Exception):
    """Raised when Gemini RPM/daily quota is exhausted."""

    def __init__(self, message: str, retry_after: int = 10) -> None:
        super().__init__(message)
        self.retry_after = retry_after


def _today_str() -> str:
    return datetime.date.today().isoformat()


def get_remaining_daily_budget(cache: TranslationCache) -> int:
    """Return remaining Gemini requests allowed today."""
    settings = get_settings()
    count, exhausted = cache.get_daily_usage(_today_str())
    if exhausted:
        return 0
    return max(0, settings.gemini_daily_request_budget - count)


def _is_rate_limit_error(exc: Exception) -> bool:
    msg = str(exc).lower()
    status = getattr(exc, "status_code", None) or getattr(exc, "code", None)
    return status == 429 or "429" in msg or "resource_exhausted" in msg or "quota" in msg


def _extract_retry_after(exc: Exception) -> int:
    msg = str(exc)
    match = re.search(r"retry[^\d]*(\d+)", msg, re.IGNORECASE)
    if match:
        return min(20, max(1, int(match.group(1))))
    return 5


def _parse_json_array(raw_text: str, expected_len: int) -> list[str]:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)

    parsed = json.loads(cleaned)
    if not isinstance(parsed, list) or len(parsed) != expected_len:
        raise ValueError(
            f"Expected JSON array of length {expected_len}, got {type(parsed).__name__}"
        )
    return [str(item) for item in parsed]


async def _wait_for_rpm_slot() -> None:
    """Queue requests with asyncio so we never exceed GEMINI_REQUESTS_PER_MINUTE."""
    rpm = max(1, get_settings().gemini_requests_per_minute)
    async with _rpm_lock:
        while True:
            now = time.monotonic()
            while _request_timestamps and now - _request_timestamps[0] >= 60.0:
                _request_timestamps.popleft()
            if len(_request_timestamps) < rpm:
                _request_timestamps.append(now)
                return
            wait_seconds = 60.0 - (now - _request_timestamps[0]) + 0.05
            await asyncio.sleep(max(0.05, wait_seconds))


async def translate_batch(strings: list[str], target_language: str) -> list[str]:
    """Translate a batch of English strings into target_language using Google Gemini."""
    settings = get_settings()
    if not settings.gemini_api_key or settings.gemini_api_key == "your_api_key_here":
        raise RuntimeError("GEMINI_API_KEY is not configured in .env.")

    cache = TranslationCache(settings.cache_db_path)
    today = _today_str()
    count, exhausted = cache.get_daily_usage(today)
    if exhausted or count >= settings.gemini_daily_request_budget:
        cache.mark_daily_quota_exhausted(today)
        raise GeminiQuotaError(
            "Daily Gemini request budget exhausted. Please try again tomorrow.",
            retry_after=60,
        )

    system_instruction = SYSTEM_PROMPT.format(target_language=target_language)
    user_payload = json.dumps(strings, ensure_ascii=False)
    client = genai.Client(api_key=settings.gemini_api_key)

    async def _call_once() -> list[str]:
        await _wait_for_rpm_slot()
        cache.increment_daily_usage(today)
        response = await asyncio.wait_for(
            client.aio.models.generate_content(
                model=settings.gemini_model,
                contents=user_payload,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=0.0,
                    response_mime_type="application/json",
                    response_schema=list[str],
                ),
            ),
            timeout=settings.request_timeout_seconds,
        )
        return _parse_json_array(response.text or "", len(strings))

    try:
        return await _call_once()
    except Exception as exc:
        if _is_rate_limit_error(exc):
            retry_after = _extract_retry_after(exc)
            logger.warning("Gemini 429/quota on first attempt, retrying once after %ds", retry_after)
            await asyncio.sleep(retry_after)
            try:
                return await _call_once()
            except Exception as exc2:
                if _is_rate_limit_error(exc2):
                    if "daily" in str(exc2).lower() or "day" in str(exc2).lower():
                        cache.mark_daily_quota_exhausted(today)
                    raise GeminiQuotaError(
                        "Gemini rate limit / quota exceeded.",
                        retry_after=retry_after,
                    ) from exc2
                raise
        raise

