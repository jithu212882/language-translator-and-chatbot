"""Persistent SQLite translation cache keyed by (language_code, sha256(text))."""

import hashlib
import sqlite3
from pathlib import Path


def _hash_text(text: str) -> str:
    """Return SHA-256 hex digest of a string."""
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


class TranslationCache:
    """SQLite-backed cache for translated strings."""

    def __init__(self, db_path: str) -> None:
        self.db_path = db_path
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=5.0)
        conn.execute("PRAGMA journal_mode=WAL;")
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS translations (
                    lang_code TEXT NOT NULL,
                    text_hash TEXT NOT NULL,
                    source_text TEXT NOT NULL,
                    translated_text TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (lang_code, text_hash)
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS daily_usage (
                    usage_date TEXT PRIMARY KEY,
                    request_count INTEGER NOT NULL DEFAULT 0,
                    quota_exhausted INTEGER NOT NULL DEFAULT 0
                )
                """
            )
            conn.commit()

    def get_daily_usage(self, usage_date: str) -> tuple[int, bool]:
        """Return (request_count, quota_exhausted) for the given YYYY-MM-DD date."""
        with self._connect() as conn:
            row = conn.execute(
                "SELECT request_count, quota_exhausted FROM daily_usage WHERE usage_date = ?",
                (usage_date,),
            ).fetchone()
        if not row:
            return 0, False
        return int(row[0]), bool(row[1])

    def increment_daily_usage(self, usage_date: str) -> int:
        """Increment and return today's Gemini request count."""
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO daily_usage (usage_date, request_count, quota_exhausted)
                VALUES (?, 1, 0)
                ON CONFLICT(usage_date) DO UPDATE SET request_count = request_count + 1
                """,
                (usage_date,),
            )
            row = conn.execute(
                "SELECT request_count FROM daily_usage WHERE usage_date = ?",
                (usage_date,),
            ).fetchone()
            conn.commit()
        return int(row[0]) if row else 1

    def mark_daily_quota_exhausted(self, usage_date: str) -> None:
        """Mark today's Gemini quota as exhausted so no further calls are made until tomorrow."""
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO daily_usage (usage_date, request_count, quota_exhausted)
                VALUES (?, 0, 1)
                ON CONFLICT(usage_date) DO UPDATE SET quota_exhausted = 1
                """,
                (usage_date,),
            )
            conn.commit()

    def get_many(self, lang_code: str, texts: list[str]) -> dict[str, str]:
        """Fetch cached translations for a list of source texts."""
        if not texts:
            return {}
        hashes = [_hash_text(t) for t in texts]
        placeholders = ",".join("?" for _ in hashes)
        query = (
            f"SELECT text_hash, translated_text FROM translations "
            f"WHERE lang_code = ? AND text_hash IN ({placeholders})"
        )
        with self._connect() as conn:
            rows = conn.execute(query, [lang_code, *hashes]).fetchall()

        by_hash = {row[0]: row[1] for row in rows}
        return {
            text: by_hash[h]
            for text, h in zip(texts, hashes)
            if h in by_hash
        }

    def set_many(self, lang_code: str, pairs: list[tuple[str, str]]) -> None:
        """Store (source_text, translated_text) pairs in the cache."""
        if not pairs:
            return
        records = [
            (lang_code, _hash_text(src), src, dst)
            for src, dst in pairs
        ]
        with self._connect() as conn:
            conn.executemany(
                """
                INSERT OR REPLACE INTO translations
                (lang_code, text_hash, source_text, translated_text)
                VALUES (?, ?, ?, ?)
                """,
                records,
            )
            conn.commit()

