"""Minimal FastAPI entry point serving the existing static site and mounting language_module."""

import logging

from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from language_module.server.config import get_settings
from language_module.server.router import limiter, router as language_router

logging.basicConfig(level=logging.INFO)
settings = get_settings()

app = FastAPI(title="Language Translator for SPAIT Infotech Website")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(language_router)


@app.get("/favicon.ico", include_in_schema=False)
async def favicon() -> Response:
    """Return empty 204 for favicon requests to avoid 404 logs."""
    return Response(status_code=204)


app.mount("/language_module/static", StaticFiles(directory="language_module/static"), name="lang_static")


@app.get("/chatbot/widget.js", include_in_schema=False)
async def chatbot_widget() -> FileResponse:
    """Serve only widget.js from /chatbot; block .env, leads.json, and server.js."""
    return FileResponse("chatbot/widget.js", media_type="application/javascript")


@app.get("/chatbot/{rest_of_path:path}", include_in_schema=False)
async def block_chatbot_files(rest_of_path: str) -> Response:
    """Block public access to all other files in /chatbot."""
    return Response(status_code=404)


app.mount("/", StaticFiles(directory=".", html=True), name="site")

