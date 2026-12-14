"""Supported languages registry — single source of truth for backend and frontend."""

from typing import TypedDict


class LanguageInfo(TypedDict):
    """Metadata for a supported language."""

    code: str
    native_name: str
    english_name: str
    rtl: bool


SUPPORTED_LANGUAGES: list[LanguageInfo] = [
    {"code": "en", "native_name": "English", "english_name": "English", "rtl": False},
    {"code": "es", "native_name": "Español", "english_name": "Spanish", "rtl": False},
    {"code": "fr", "native_name": "Français", "english_name": "French", "rtl": False},
    {"code": "de", "native_name": "Deutsch", "english_name": "German", "rtl": False},
    {"code": "pt-BR", "native_name": "Português Brasil", "english_name": "Portuguese (Brazil)", "rtl": False},
    {"code": "it", "native_name": "Italiano", "english_name": "Italian", "rtl": False},
    {"code": "nl", "native_name": "Nederlands", "english_name": "Dutch", "rtl": False},
    {"code": "ru", "native_name": "Русский", "english_name": "Russian", "rtl": False},
    {"code": "zh-CN", "native_name": "简体中文", "english_name": "Chinese (Simplified)", "rtl": False},
    {"code": "zh-TW", "native_name": "繁體中文", "english_name": "Chinese (Traditional)", "rtl": False},
    {"code": "ja", "native_name": "日本語", "english_name": "Japanese", "rtl": False},
    {"code": "ko", "native_name": "한국어", "english_name": "Korean", "rtl": False},
    {"code": "hi", "native_name": "हिन्दी", "english_name": "Hindi", "rtl": False},
    {"code": "ta", "native_name": "தமிழ்", "english_name": "Tamil", "rtl": False},
    {"code": "ar", "native_name": "العربية", "english_name": "Arabic", "rtl": True},
    {"code": "fa", "native_name": "فارسی", "english_name": "Persian", "rtl": True},
    {"code": "he", "native_name": "עברית", "english_name": "Hebrew", "rtl": True},
    {"code": "tr", "native_name": "Türkçe", "english_name": "Turkish", "rtl": False},
    {"code": "pl", "native_name": "Polski", "english_name": "Polish", "rtl": False},
    {"code": "uk", "native_name": "Українська", "english_name": "Ukrainian", "rtl": False},
    {"code": "id", "native_name": "Bahasa Indonesia", "english_name": "Indonesian", "rtl": False},
    {"code": "ms", "native_name": "Bahasa Melayu", "english_name": "Malay", "rtl": False},
    {"code": "th", "native_name": "ภาษาไทย", "english_name": "Thai", "rtl": False},
    {"code": "vi", "native_name": "Tiếng Việt", "english_name": "Vietnamese", "rtl": False},
    {"code": "sv", "native_name": "Svenska", "english_name": "Swedish", "rtl": False},
    {"code": "el", "native_name": "Ελληνικά", "english_name": "Greek", "rtl": False},
    {"code": "ga", "native_name": "Gaeilge", "english_name": "Irish", "rtl": False},
    {"code": "af", "native_name": "Afrikaans", "english_name": "Afrikaans", "rtl": False},
    {"code": "zu", "native_name": "isiZulu", "english_name": "Zulu", "rtl": False},
    {"code": "xh", "native_name": "isiXhosa", "english_name": "Xhosa", "rtl": False},
]

LANGUAGE_MAP: dict[str, LanguageInfo] = {lang["code"]: lang for lang in SUPPORTED_LANGUAGES}


def get_language(code: str) -> LanguageInfo | None:
    """Return language metadata for a code, or None if unsupported."""
    return LANGUAGE_MAP.get(code)

