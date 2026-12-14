"""Standalone FastAPI server for the language_module translator (default port 8001)."""

import logging
import os

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from language_module.server.config import get_settings
from language_module.server.router import limiter, router as language_router

logging.basicConfig(level=logging.INFO)
settings = get_settings()

app = FastAPI(title="Spait Infotech Language Translator")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

allowed_origins = settings.cors_origins_list
if allowed_origins == ["*"]:
    allowed_origins = ["http://127.0.0.1:8080", "http://localhost:8080"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(language_router)

static_dir = os.path.join(os.path.dirname(__file__), "static")
app.mount("/language_module/static", StaticFiles(directory=static_dir), name="lang_static")

if __name__ == "__main__":
    port = int(os.environ.get("LANG_PORT", "8001"))
    uvicorn.run(app, host="0.0.0.0", port=port)

