"""Free-tier-friendly CLI to pre-warm the SQLite translation cache from an HTML file.

Usage:
    python -m language_module.prewarm index.html
    python -m language_module.prewarm index.html --langs hi,ta,ko
"""

import argparse
import asyncio
import sys
from pathlib import Path

from bs4 import BeautifulSoup, Comment

from language_module.languages import SUPPORTED_LANGUAGES
from language_module.server.cache import TranslationCache
from language_module.server.config import get_settings
from language_module.server.gemini_client import GeminiQuotaError
from language_module.server.router import _translate_with_fallback

SKIP_TAGS = {"script", "style", "code", "pre"}
TRANSLATE_ATTRS = ("placeholder", "alt", "title", "aria-label")


def extract_strings_from_html(html_path: Path) -> list[str]:
    """Extract visible text nodes and translatable attributes from an HTML file."""
    soup = BeautifulSoup(html_path.read_text(encoding="utf-8"), "html.parser")
    collected: list[str] = []

    if soup.title and soup.title.string:
        t = soup.title.string.strip()
        if t:
            collected.append(t)

    for el in soup.find_all(True):
        if el.name in SKIP_TAGS or el.has_attr("data-no-translate"):
            continue
        if any(p.name in SKIP_TAGS or p.has_attr("data-no-translate") for p in el.parents):
            continue

        for attr in TRANSLATE_ATTRS:
            val = el.get(attr)
            if isinstance(val, str) and val.strip():
                collected.append(val.strip())

        for child in el.children:
            if isinstance(child, Comment):
                continue
            if isinstance(child, str):
                text = " ".join(child.split())
                if text:
                    collected.append(text)

    return list(dict.fromkeys(collected))


async def prewarm_file(html_path: Path, selected_langs: set[str] | None = None) -> None:
    """Pre-translate extracted strings one language at a time, respecting rate & daily budget."""
    settings = get_settings()
    cache = TranslationCache(settings.cache_db_path)
    strings = extract_strings_from_html(html_path)

    print(f"Extracted {len(strings)} unique strings from {html_path}")
    batch_size = settings.max_strings_per_request

    for lang in SUPPORTED_LANGUAGES:
        code = lang["code"]
        if code == "en":
            continue
        if selected_langs is not None and code not in selected_langs:
            continue

        cached = cache.get_many(code, strings)
        missing = [s for s in strings if s not in cached]
        if not missing:
            print(f"[{code}] Already cached ({len(strings)} strings)")
            continue

        target_name = f"{lang['english_name']} ({lang['native_name']})"
        print(f"[{code}] Translating {len(missing)} missing strings...")
        try:
            for i in range(0, len(missing), batch_size):
                chunk = missing[i : i + batch_size]
                translated = await _translate_with_fallback(chunk, target_name)
                new_pairs = [(src, dst) for src, dst in zip(chunk, translated) if dst != src]
                if new_pairs:
                    cache.set_many(code, new_pairs)
                print(f"[{code}] Progress: {min(i + batch_size, len(missing))}/{len(missing)}")
        except GeminiQuotaError:
            print("Daily budget reached — run again tomorrow to continue.")
            return
        print(f"[{code}] Done.")


def main() -> None:
    """CLI entry point."""
    parser = argparse.ArgumentParser(description="Pre-warm SQLite translation cache.")
    parser.add_argument("html_file", help="Path to HTML file (e.g. index.html)")
    parser.add_argument(
        "--langs",
        help="Comma-separated language codes to prewarm (e.g. hi,ta,ko)",
        default=None,
    )
    args = parser.parse_args()

    target = Path(args.html_file)
    if not target.exists():
        print(f"File not found: {target}")
        sys.exit(1)

    selected = (
        {c.strip() for c in args.langs.split(",") if c.strip()}
        if args.langs
        else None
    )
    asyncio.run(prewarm_file(target, selected))


if __name__ == "__main__":
    main()
