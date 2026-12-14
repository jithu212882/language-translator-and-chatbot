"""Configuration management using pydantic-settings (Gemini-only)."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables and .env."""

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    gemini_requests_per_minute: int = 10
    gemini_daily_request_budget: int = 200

    cache_db_path: str = str(Path(__file__).resolve().parent.parent / "translations_cache.db")
    cors_allowed_origins: str = "*"
    rate_limit_per_minute: int = 120
    request_timeout_seconds: float = 15.0
    max_strings_per_request: int = 40
    max_chars_per_string: int = 2000

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated CORS origins."""
        raw = self.cors_allowed_origins.strip()
        if raw == "*":
            return ["*"]
        return [origin.strip() for origin in raw.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()
