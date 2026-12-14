(() => {
  "use strict";

  const API_BASE = window.SPAIT_LANG_URL || "";
  const STORAGE_LANG_KEY = "lang_module_selected";
  const STORAGE_ROW_KEY = "lang_module_selected_row";
  const STORAGE_CACHE_PREFIX = "lang_module_cache_v1_";
  const BATCH_SIZE = 30;
  const REQUEST_TIMEOUT_MS = 60000;
  const LANGUAGES_TIMEOUT_MS = 2500;
  const RETRY_DELAYS_MS = [1000, 2000, 4000];
  const CIRCUIT_BREAKER_THRESHOLD = 5;
  const CIRCUIT_BREAKER_COOLDOWN_MS = 60000;
  const OBSERVER_DEBOUNCE_MS = 300;
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "NOSCRIPT"]);
  const TRANSLATE_ATTRS = ["placeholder", "alt", "title", "aria-label"];

  const BUILTIN_LANGUAGES = [
    { code: "en", native_name: "English", english_name: "English", rtl: false },
    { code: "es", native_name: "Español", english_name: "Spanish", rtl: false },
    { code: "fr", native_name: "Français", english_name: "French", rtl: false },
    { code: "de", native_name: "Deutsch", english_name: "German", rtl: false },
    { code: "pt-BR", native_name: "Português Brasil", english_name: "Portuguese (Brazil)", rtl: false },
    { code: "it", native_name: "Italiano", english_name: "Italian", rtl: false },
    { code: "nl", native_name: "Nederlands", english_name: "Dutch", rtl: false },
    { code: "ru", native_name: "Русский", english_name: "Russian", rtl: false },
    { code: "zh-CN", native_name: "简体中文", english_name: "Chinese (Simplified)", rtl: false },
    { code: "zh-TW", native_name: "繁體中文", english_name: "Chinese (Traditional)", rtl: false },
    { code: "ja", native_name: "日本語", english_name: "Japanese", rtl: false },
    { code: "ko", native_name: "한국어", english_name: "Korean", rtl: false },
    { code: "hi", native_name: "हिन्दी", english_name: "Hindi", rtl: false },
    { code: "ta", native_name: "தமிழ்", english_name: "Tamil", rtl: false },
    { code: "bn", native_name: "বাংলা", english_name: "Bengali", rtl: false },
    { code: "te", native_name: "తెలుగు", english_name: "Telugu", rtl: false },
    { code: "mr", native_name: "मराठी", english_name: "Marathi", rtl: false },
    { code: "ur", native_name: "اردو", english_name: "Urdu", rtl: true },
    { code: "ar", native_name: "العربية", english_name: "Arabic", rtl: true },
    { code: "fa", native_name: "فارسی", english_name: "Persian", rtl: true },
    { code: "he", native_name: "עברית", english_name: "Hebrew", rtl: true },
    { code: "tr", native_name: "Türkçe", english_name: "Turkish", rtl: false },
    { code: "pl", native_name: "Polski", english_name: "Polish", rtl: false },
    { code: "uk", native_name: "Українська", english_name: "Ukrainian", rtl: false },
    { code: "id", native_name: "Bahasa Indonesia", english_name: "Indonesian", rtl: false },
    { code: "ms", native_name: "Bahasa Melayu", english_name: "Malay", rtl: false },
    { code: "th", native_name: "ภาษาไทย", english_name: "Thai", rtl: false },
    { code: "vi", native_name: "Tiếng Việt", english_name: "Vietnamese", rtl: false },
    { code: "sv", native_name: "Svenska", english_name: "Swedish", rtl: false },
    { code: "el", native_name: "Ελληνικά", english_name: "Greek", rtl: false }
  ];

  let languages = [...BUILTIN_LANGUAGES];
  let currentLang = "en";
  let currentRowId = localStorage.getItem(STORAGE_ROW_KEY) || "us-en";
  let originalTitle = document.title;
  const originalTextNodes = new WeakMap();
  const trackedTextNodes = new Set();
  const originalAttrs = new WeakMap();
  const trackedAttrElements = new Set();

  let observer = null;
  let isApplying = false;
  let activeJob = null;
  let failedStrings = new Set();
  let consecutiveFailures = 0;
  let circuitOpenUntil = 0;

  const GLOBE_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10"></circle>
      <line x1="2" y1="12" x2="22" y2="12"></line>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
    </svg>
  `;

  const CHEVRON_SVG = `
    <svg class="ls-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
  `;

  const REGION_COLUMNS = [
    [
      {
        region: "Americas",
        countries: [
          {
            id: "us",
            country: "United States",
            flag: "us",
            langs: [{ code: "en", short: "En", native_name: "English", english_name: "English", rtl: false }]
          },
          {
            id: "ca",
            country: "Canada",
            flag: "ca",
            langs: [
              { code: "en", short: "En", native_name: "English", english_name: "English", rtl: false },
              { code: "fr", short: "Fr", native_name: "Français", english_name: "French", rtl: false }
            ]
          },
          {
            id: "br",
            country: "Brazil",
            flag: "br",
            langs: [{ code: "pt-BR", short: "Pt", native_name: "Português Brasil", english_name: "Portuguese (Brazil)", rtl: false }]
          }
        ]
      },
      {
        region: "Europe",
        countries: [
          {
            id: "gb",
            country: "United Kingdom",
            flag: "gb",
            langs: [{ code: "en", short: "En", native_name: "English", english_name: "English", rtl: false }]
          },
          {
            id: "ie",
            country: "Ireland",
            flag: "ie",
            langs: [
              { code: "en", short: "En", native_name: "English", english_name: "English", rtl: false },
              { code: "ga", short: "Ga", native_name: "Gaeilge", english_name: "Irish", rtl: false }
            ]
          },
          {
            id: "ru",
            country: "Russia",
            flag: "ru",
            langs: [{ code: "ru", short: "Ru", native_name: "Русский", english_name: "Russian", rtl: false }]
          },
          {
            id: "es",
            country: "Spain",
            flag: "es",
            langs: [{ code: "es", short: "Es", native_name: "Español", english_name: "Spanish", rtl: false }]
          },
          {
            id: "de",
            country: "Germany",
            flag: "de",
            langs: [{ code: "de", short: "De", native_name: "Deutsch", english_name: "German", rtl: false }]
          },
          {
            id: "it",
            country: "Italy",
            flag: "it",
            langs: [{ code: "it", short: "It", native_name: "Italiano", english_name: "Italian", rtl: false }]
          },
          {
            id: "nl",
            country: "Netherlands",
            flag: "nl",
            langs: [{ code: "nl", short: "Nl", native_name: "Nederlands", english_name: "Dutch", rtl: false }]
          },
          {
            id: "pl",
            country: "Poland",
            flag: "pl",
            langs: [{ code: "pl", short: "Pl", native_name: "Polski", english_name: "Polish", rtl: false }]
          },
          {
            id: "ua",
            country: "Ukraine",
            flag: "ua",
            langs: [{ code: "uk", short: "Uk", native_name: "Українська", english_name: "Ukrainian", rtl: false }]
          },
          {
            id: "se",
            country: "Sweden",
            flag: "se",
            langs: [{ code: "sv", short: "Sv", native_name: "Svenska", english_name: "Swedish", rtl: false }]
          },
          {
            id: "gr",
            country: "Greece",
            flag: "gr",
            langs: [{ code: "el", short: "El", native_name: "Ελληνικά", english_name: "Greek", rtl: false }]
          }
        ]
      }
    ],
    [
      {
        region: "Middle East and Africa",
        countries: [
          {
            id: "sa",
            country: "Gulf / Saudi Arabia",
            flag: "sa",
            langs: [
              { code: "ar", short: "Ar", native_name: "العربية", english_name: "Arabic", rtl: true },
              { code: "en", short: "En", native_name: "English", english_name: "English", rtl: false }
            ]
          },
          {
            id: "za",
            country: "South Africa",
            flag: "za",
            langs: [
              { code: "en", short: "En", native_name: "English", english_name: "English", rtl: false },
              { code: "af", short: "Af", native_name: "Afrikaans", english_name: "Afrikaans", rtl: false },
              { code: "zu", short: "Zu", native_name: "isiZulu", english_name: "Zulu", rtl: false },
              { code: "xh", short: "Xh", native_name: "isiXhosa", english_name: "Xhosa", rtl: false }
            ]
          },
          {
            id: "tr",
            country: "Turkey",
            flag: "tr",
            langs: [{ code: "tr", short: "Tr", native_name: "Türkçe", english_name: "Turkish", rtl: false }]
          },
          {
            id: "ir",
            country: "Iran",
            flag: "ir",
            langs: [{ code: "fa", short: "Fa", native_name: "فارسی", english_name: "Persian", rtl: true }]
          },
          {
            id: "il",
            country: "Israel",
            flag: "il",
            langs: [{ code: "he", short: "He", native_name: "עברית", english_name: "Hebrew", rtl: true }]
          }
        ]
      }
    ],
    [
      {
        region: "Asia Pacific",
        countries: [
          {
            id: "au",
            country: "Australia",
            flag: "au",
            langs: [{ code: "en", short: "En", native_name: "English", english_name: "English", rtl: false }]
          },
          {
            id: "in",
            country: "India",
            flag: "in",
            langs: [
              { code: "hi", short: "Hi", native_name: "हिन्दी", english_name: "Hindi", rtl: false },
              { code: "ta", short: "Ta", native_name: "தமிழ்", english_name: "Tamil", rtl: false }
            ]
          },
          {
            id: "cn",
            country: "China",
            flag: "cn",
            langs: [{ code: "zh-CN", short: "中文", native_name: "简体中文", english_name: "Chinese Simplified", rtl: false }]
          },
          {
            id: "sg",
            country: "Singapore",
            flag: "sg",
            langs: [
              { code: "en", short: "En", native_name: "English", english_name: "English", rtl: false },
              { code: "zh-CN", short: "中文", native_name: "简体中文", english_name: "Chinese Simplified", rtl: false },
              { code: "ms", short: "Ms", native_name: "Bahasa Melayu", english_name: "Malay", rtl: false },
              { code: "ta", short: "Ta", native_name: "தமிழ்", english_name: "Tamil", rtl: false }
            ]
          },
          {
            id: "my",
            country: "Malaysia",
            flag: "my",
            langs: [
              { code: "ms", short: "Ms", native_name: "Bahasa Melayu", english_name: "Malay", rtl: false },
              { code: "en", short: "En", native_name: "English", english_name: "English", rtl: false },
              { code: "zh-CN", short: "中文", native_name: "简体中文", english_name: "Chinese Simplified", rtl: false },
              { code: "ta", short: "Ta", native_name: "தமிழ்", english_name: "Tamil", rtl: false }
            ]
          },
          {
            id: "vn",
            country: "Vietnam",
            flag: "vn",
            langs: [{ code: "vi", short: "Vi", native_name: "Tiếng Việt", english_name: "Vietnamese", rtl: false }]
          },
          {
            id: "tw",
            country: "Taiwan",
            flag: "tw",
            langs: [{ code: "zh-TW", short: "繁體", native_name: "繁體中文", english_name: "Chinese (Traditional)", rtl: false }]
          },
          {
            id: "jp",
            country: "Japan",
            flag: "jp",
            langs: [{ code: "ja", short: "Ja", native_name: "日本語", english_name: "Japanese", rtl: false }]
          },
          {
            id: "kr",
            country: "South Korea",
            flag: "kr",
            langs: [{ code: "ko", short: "Ko", native_name: "한국어", english_name: "Korean", rtl: false }]
          },
          {
            id: "pk",
            country: "Pakistan",
            flag: "pk",
            langs: [{ code: "ur", short: "Ur", native_name: "اردو", english_name: "Urdu", rtl: true }]
          },
          {
            id: "id",
            country: "Indonesia",
            flag: "id",
            langs: [{ code: "id", short: "Id", native_name: "Bahasa Indonesia", english_name: "Indonesian", rtl: false }]
          },
          {
            id: "th",
            country: "Thailand",
            flag: "th",
            langs: [{ code: "th", short: "Th", native_name: "ภาษาไทย", english_name: "Thai", rtl: false }]
          }
        ]
      }
    ]
  ];

  const FLAG_SVGS = {
    gb: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#012169"/><path d="M0 0L20 14M20 0L0 14" stroke="#fff" stroke-width="2.6"/><path d="M0 0L20 14M20 0L0 14" stroke="#C8102E" stroke-width="1.4"/><path d="M10 0V14M0 7H20" stroke="#fff" stroke-width="4.2"/><path d="M10 0V14M0 7H20" stroke="#C8102E" stroke-width="2.4"/></svg>`,
    in: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="4.67" fill="#FF9933"/><rect y="4.67" width="20" height="4.67" fill="#fff"/><rect y="9.33" width="20" height="4.67" fill="#138808"/><circle cx="10" cy="7" r="1.6" fill="none" stroke="#000080" stroke-width="0.6"/></svg>`,
    ca: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#fff"/><rect width="5" height="14" fill="#D80621"/><rect x="15" width="5" height="14" fill="#D80621"/><path d="M10 3l1 2.2 2-.4-.8 1.8 1.5.9-1.8.8.2 1.7-1.6-.6V11h-1V9.4l-1.6.6.2-1.7-1.8-.8 1.5-.9-.8-1.8 2 .4z" fill="#D80621"/></svg>`,
    ie: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="6.67" height="14" fill="#169B62"/><rect x="6.67" width="6.67" height="14" fill="#fff"/><rect x="13.33" width="6.67" height="14" fill="#FF883E"/></svg>`,
    vn: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#DA251D"/><polygon points="10,3 11.1,6.2 14.5,6.2 11.7,8.2 12.8,11.4 10,9.4 7.2,11.4 8.3,8.2 5.5,6.2 8.9,6.2" fill="#FFFF00"/></svg>`,
    cn: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#DE2910"/><polygon points="4.2,2.2 4.8,4 6.7,4 5.2,5.1 5.8,6.9 4.2,5.8 2.6,6.9 3.2,5.1 1.7,4 3.6,4" fill="#FFDE00"/></svg>`,
    my: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#fff"/><rect y="0" width="20" height="2" fill="#CC0001"/><rect y="4" width="20" height="2" fill="#CC0001"/><rect y="8" width="20" height="2" fill="#CC0001"/><rect y="12" width="20" height="2" fill="#CC0001"/><rect width="10" height="8" fill="#010066"/><circle cx="4.4" cy="4" r="2.2" fill="#FFCC00"/><circle cx="5.1" cy="4" r="1.8" fill="#010066"/><polygon points="6.8,2.5 7.2,3.6 8.3,3.6 7.4,4.2 7.7,5.3 6.8,4.6 5.9,5.3 6.2,4.2 5.3,3.6 6.4,3.6" fill="#FFCC00"/></svg>`,
    sa: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#006C35"/><rect x="4" y="4.5" width="12" height="1.8" rx="0.5" fill="#fff"/><rect x="4" y="8.5" width="12" height="1.2" fill="#fff"/></svg>`,
    ru: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="4.67" fill="#fff"/><rect y="4.67" width="20" height="4.67" fill="#0039A6"/><rect y="9.33" width="20" height="4.67" fill="#D52B1E"/></svg>`,
    za: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="7" fill="#E03C31"/><rect y="7" width="20" height="7" fill="#001489"/><polygon points="0,0 9,7 0,14" fill="#000"/><path d="M0,1.6 L7.2,7 L0,12.4 M7.2,7 L20,7" stroke="#007749" stroke-width="2.6" fill="none"/><path d="M0,0 L9,7 L0,14" stroke="#FFB81C" stroke-width="1" fill="none"/></svg>`,
    es: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="3.5" fill="#AA151B"/><rect y="3.5" width="20" height="7" fill="#F1BF00"/><rect y="10.5" width="20" height="3.5" fill="#AA151B"/></svg>`,
    de: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="4.67" fill="#000"/><rect y="4.67" width="20" height="4.67" fill="#DD0000"/><rect y="9.33" width="20" height="4.67" fill="#FFCE00"/></svg>`,
    br: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#009C3B"/><polygon points="10,2 18,7 10,12 2,7" fill="#FFDF00"/><circle cx="10" cy="7" r="2.8" fill="#002776"/></svg>`,
    it: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="6.67" height="14" fill="#009246"/><rect x="6.67" width="6.67" height="14" fill="#fff"/><rect x="13.33" width="6.67" height="14" fill="#CE2B37"/></svg>`,
    nl: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="4.67" fill="#AE1C28"/><rect y="4.67" width="20" height="4.67" fill="#fff"/><rect y="9.33" width="20" height="4.67" fill="#21468B"/></svg>`,
    jp: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#fff"/><circle cx="10" cy="7" r="3.8" fill="#BC002D"/></svg>`,
    kr: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#fff"/><circle cx="10" cy="7" r="3.2" fill="#CD2E3A"/><path d="M10 3.8a3.2 3.2 0 0 1 0 6.4 1.6 1.6 0 0 1 0-3.2 1.6 1.6 0 0 0 0-3.2z" fill="#0047A0"/></svg>`,
    pk: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#01411C"/><rect width="5" height="14" fill="#fff"/><circle cx="12.5" cy="7" r="3.2" fill="#fff"/><circle cx="13.5" cy="6.4" r="2.7" fill="#01411C"/><polygon points="14.2,4.8 14.6,5.8 15.6,5.8 14.8,6.4 15.1,7.4 14.2,6.8 13.3,7.4 13.6,6.4 12.8,5.8 13.8,5.8" fill="#fff"/></svg>`,
    ir: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="4.67" fill="#239F40"/><rect y="4.67" width="20" height="4.67" fill="#fff"/><rect y="9.33" width="20" height="4.67" fill="#DA0000"/><circle cx="10" cy="7" r="1.3" fill="#DA0000"/></svg>`,
    il: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#fff"/><rect y="1.5" width="20" height="2" fill="#0038B8"/><rect y="10.5" width="20" height="2" fill="#0038B8"/><polygon points="10,4.5 12,8.2 8,8.2" fill="none" stroke="#0038B8" stroke-width="0.9"/><polygon points="10,9.5 12,5.8 8,5.8" fill="none" stroke="#0038B8" stroke-width="0.9"/></svg>`,
    tr: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#E30A17"/><circle cx="8.5" cy="7" r="3.2" fill="#fff"/><circle cx="9.4" cy="7" r="2.6" fill="#E30A17"/><polygon points="12.5,5.5 12.9,6.5 13.9,6.5 13.1,7.1 13.4,8.1 12.5,7.5 11.6,8.1 11.9,7.1 11.1,6.5 12.1,6.5" fill="#fff"/></svg>`,
    pl: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="7" fill="#fff"/><rect y="7" width="20" height="7" fill="#DC143C"/></svg>`,
    ua: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="7" fill="#0057B7"/><rect y="7" width="20" height="7" fill="#FFD700"/></svg>`,
    id: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="7" fill="#FF0000"/><rect y="7" width="20" height="7" fill="#fff"/></svg>`,
    th: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="2.33" fill="#A51931"/><rect y="2.33" width="20" height="2.33" fill="#fff"/><rect y="4.67" width="20" height="4.67" fill="#2D2A4A"/><rect y="9.33" width="20" height="2.33" fill="#fff"/><rect y="11.67" width="20" height="2.33" fill="#A51931"/></svg>`,
    se: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#006AA7"/><rect x="5.5" width="2.6" height="14" fill="#FECC00"/><rect y="5.7" width="20" height="2.6" fill="#FECC00"/></svg>`,
    gr: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#0D5EAF"/><rect y="1.55" width="20" height="1.55" fill="#fff"/><rect y="4.65" width="20" height="1.55" fill="#fff"/><rect y="7.75" width="20" height="1.55" fill="#fff"/><rect y="10.85" width="20" height="1.55" fill="#fff"/><rect width="8" height="7.75" fill="#0D5EAF"/><rect x="3.2" width="1.6" height="7.75" fill="#fff"/><rect y="3.1" width="8" height="1.6" fill="#fff"/></svg>`,
    default: `<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#f3f4f6"/><circle cx="10" cy="7" r="4.5" fill="none" stroke="#6f7285" stroke-width="1.2"/><line x1="5.5" y1="7" x2="14.5" y2="7" stroke="#6f7285" stroke-width="1"/></svg>`
  };

  const LANG_TO_COUNTRY = {
    en: "gb",
    hi: "in",
    ta: "in",
    bn: "in",
    te: "in",
    mr: "in",
    fr: "ca",
    ga: "ie",
    vi: "vn",
    "zh-CN": "cn",
    "zh-TW": "cn",
    zh: "cn",
    ms: "my",
    ar: "sa",
    ru: "ru",
    af: "za",
    zu: "za",
    xh: "za",
    es: "es",
    de: "de",
    "pt-BR": "br",
    it: "it",
    nl: "nl",
    ja: "jp",
    ko: "kr",
    ur: "pk",
    fa: "ir",
    he: "il",
    tr: "tr",
    pl: "pl",
    uk: "ua",
    id: "id",
    th: "th",
    sv: "se",
    el: "gr"
  };

  function getFlagSvg(langCode) {
    const country = LANG_TO_COUNTRY[langCode] || "default";
    return FLAG_SVGS[country] || FLAG_SVGS.default;
  }

  function sleep(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function setLoading(loading) {
    const switcherEl = document.querySelector(".ls-switcher");
    if (switcherEl) switcherEl.classList.toggle("ls-is-loading", loading);
  }

  function showToast(message) {
    let toast = document.getElementById("ls-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ls-toast";
      toast.className = "ls-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      toast.setAttribute("data-no-translate", "true");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("ls-visible");
    window.clearTimeout(toast._hideTimer);
    toast._hideTimer = window.setTimeout(() => {
      toast.classList.remove("ls-visible");
    }, 4000);
  }

  function getLocalCache(langCode) {
    try {
      const raw = localStorage.getItem(STORAGE_CACHE_PREFIX + langCode);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function setLocalCache(langCode, map) {
    try {
      localStorage.setItem(STORAGE_CACHE_PREFIX + langCode, JSON.stringify(map));
    } catch {
      // Ignore quota errors
    }
  }

  function shouldSkipElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.hasAttribute("data-no-translate")) return true;
    return Boolean(el.closest("[data-no-translate], .ls-switcher, #ls-toast, script, style, code, pre"));
  }

  function isElementInViewport(el) {
    if (!el || !el.getBoundingClientRect) return false;
    const rect = el.getBoundingClientRect();
    return (
      rect.bottom >= 0 &&
      rect.top <= (window.innerHeight || document.documentElement.clientHeight)
    );
  }

  function scanDom(root = document.body) {
    let foundNew = false;
    if (!root) return foundNew;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (shouldSkipElement(node.parentElement)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let node;
    while ((node = walker.nextNode())) {
      if (!originalTextNodes.has(node)) {
        originalTextNodes.set(node, node.nodeValue);
        trackedTextNodes.add(node);
        foundNew = true;
      }
    }

    const elements = root.querySelectorAll ? root.querySelectorAll("*") : [];
    elements.forEach((el) => {
      if (shouldSkipElement(el)) return;
      let attrMap = originalAttrs.get(el);
      TRANSLATE_ATTRS.forEach((attr) => {
        const val = el.getAttribute(attr);
        if (val && val.trim()) {
          if (!attrMap) {
            attrMap = {};
            originalAttrs.set(el, attrMap);
          }
          if (!(attr in attrMap)) {
            attrMap[attr] = val;
            trackedAttrElements.add(el);
            foundNew = true;
          }
        }
      });
    });

    return foundNew;
  }

  function restoreEnglish() {
    isApplying = true;
    try {
      document.title = originalTitle;
      trackedTextNodes.forEach((node) => {
        if (node.isConnected && originalTextNodes.has(node)) {
          node.nodeValue = originalTextNodes.get(node);
        }
      });
      trackedAttrElements.forEach((el) => {
        if (!el.isConnected) return;
        const attrMap = originalAttrs.get(el);
        if (!attrMap) return;
        Object.entries(attrMap).forEach(([attr, val]) => {
          el.setAttribute(attr, val);
        });
      });
      document.documentElement.dir = "ltr";
      document.documentElement.lang = "en";
    } finally {
      isApplying = false;
    }
  }

  function applyCachedTranslations(langCode, langInfo, cache) {
    isApplying = true;
    try {
      document.documentElement.dir = langInfo.rtl ? "rtl" : "ltr";
      document.documentElement.lang = langCode;

      if (originalTitle.trim() && cache[originalTitle.trim()]) {
        document.title = cache[originalTitle.trim()];
      }

      trackedTextNodes.forEach((node) => {
        if (!node.isConnected) return;
        const orig = originalTextNodes.get(node);
        if (!orig) return;
        const trimmed = orig.trim();
        if (trimmed && cache[trimmed]) {
          const leading = orig.match(/^\s*/)?.[0] || "";
          const trailing = orig.match(/\s*$/)?.[0] || "";
          node.nodeValue = leading + cache[trimmed] + trailing;
        }
      });

      trackedAttrElements.forEach((el) => {
        if (!el.isConnected) return;
        const attrMap = originalAttrs.get(el);
        if (!attrMap) return;
        Object.entries(attrMap).forEach(([attr, origVal]) => {
          const trimmed = origVal.trim();
          if (trimmed && cache[trimmed]) {
            el.setAttribute(attr, cache[trimmed]);
          }
        });
      });
    } finally {
      isApplying = false;
    }
  }

  async function translateBatchWithRetry(job, strings) {
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      if (job.aborted) return { ok: false, aborted: true, translations: strings };

      const controller = new AbortController();
      job.currentController = controller;
      let timedOut = false;
      const timer = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, REQUEST_TIMEOUT_MS);

      try {
        const res = await fetch(`${API_BASE}/api/translate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ target_language: job.langCode, strings }),
          signal: controller.signal,
        });
        window.clearTimeout(timer);

        if (job.aborted) return { ok: false, aborted: true, translations: strings };

        if (res.ok) {
          consecutiveFailures = 0;
          const data = await res.json();
          return { ok: true, aborted: false, translations: data.translations || strings };
        }

        console.error(`[lang-switcher] /api/translate failed with status ${res.status}`);
        if ((res.status === 429 || res.status === 503) && attempt < RETRY_DELAYS_MS.length) {
          const retryAfter = Number(res.headers.get("Retry-After"));
          const waitMs =
            Number.isFinite(retryAfter) && retryAfter > 0
              ? retryAfter * 1000
              : RETRY_DELAYS_MS[attempt];
          await sleep(waitMs);
          continue;
        }
        return { ok: false, aborted: false, translations: strings };
      } catch (err) {
        window.clearTimeout(timer);
        if (job.aborted || (err && err.name === "AbortError" && !timedOut)) {
          return { ok: false, aborted: true, translations: strings };
        }
        console.error("[lang-switcher] /api/translate request error:", err);
        if (attempt < RETRY_DELAYS_MS.length) {
          await sleep(RETRY_DELAYS_MS[attempt]);
          continue;
        }
        return { ok: false, aborted: false, translations: strings };
      }
    }
    return { ok: false, aborted: false, translations: strings };
  }

  function cancelActiveJob() {
    if (activeJob) {
      activeJob.aborted = true;
      if (activeJob.currentController) {
        activeJob.currentController.abort();
      }
      activeJob = null;
    }
  }

  async function applyLanguage(langCode, { updateUrl = true, isObserver = false } = {}) {
    if (!isObserver) {
      cancelActiveJob();
      failedStrings = new Set();
    }

    const langInfo = languages.find((l) => l.code === langCode) || {
      code: "en",
      native_name: "English",
      rtl: false,
    };

    currentLang = langInfo.code;
    localStorage.setItem(STORAGE_LANG_KEY, currentLang);

    if (updateUrl) {
      const url = new URL(window.location.href);
      if (currentLang === "en") {
        url.searchParams.delete("lang");
      } else {
        url.searchParams.set("lang", currentLang);
      }
      window.history.replaceState({}, "", url.toString());
    }

    updateSwitcherUI();

    if (currentLang === "en") {
      restoreEnglish();
      setLoading(false);
      return;
    }

    if (Date.now() < circuitOpenUntil) {
      setLoading(false);
      return;
    }

    const job = {
      langCode: currentLang,
      aborted: false,
      currentController: null,
    };
    activeJob = job;
    setLoading(true);

    try {
      scanDom(document.body);

      const visibleStrings = [];
      const offscreenStrings = [];
      const seen = new Set();

      const addUnique = (str, inViewport) => {
        const trimmed = (str || "").trim();
        if (!trimmed || seen.has(trimmed) || failedStrings.has(trimmed)) return;
        seen.add(trimmed);
        if (inViewport) {
          visibleStrings.push(trimmed);
        } else {
          offscreenStrings.push(trimmed);
        }
      };

      if (originalTitle.trim()) addUnique(originalTitle, true);

      trackedTextNodes.forEach((node) => {
        if (!node.isConnected) return;
        addUnique(originalTextNodes.get(node), isElementInViewport(node.parentElement));
      });

      trackedAttrElements.forEach((el) => {
        if (!el.isConnected) return;
        const attrMap = originalAttrs.get(el);
        if (!attrMap) return;
        const inView = isElementInViewport(el);
        Object.values(attrMap).forEach((val) => addUnique(val, inView));
      });

      const orderedUnique = [...visibleStrings, ...offscreenStrings];
      const cache = getLocalCache(currentLang);
      const missing = orderedUnique.filter((s) => !(s in cache));

      applyCachedTranslations(currentLang, langInfo, cache);

      if (missing.length === 0) return;

      let hadFailure = false;
      for (let i = 0; i < missing.length; i += BATCH_SIZE) {
        if (job.aborted) break;
        if (Date.now() < circuitOpenUntil) break;

        const batch = missing.slice(i, i + BATCH_SIZE);
        const result = await translateBatchWithRetry(job, batch);
        if (result.aborted || job.aborted) break;

        if (!result.ok) {
          hadFailure = true;
          consecutiveFailures += 1;
          batch.forEach((src) => failedStrings.add(src));
          if (consecutiveFailures >= CIRCUIT_BREAKER_THRESHOLD) {
            circuitOpenUntil = Date.now() + CIRCUIT_BREAKER_COOLDOWN_MS;
            showToast("Translation paused due to repeated errors. Keeping English for remaining text.");
            break;
          }
        } else {
          batch.forEach((src, idx) => {
            cache[src] = result.translations[idx] ?? src;
          });
          setLocalCache(currentLang, cache);
          applyCachedTranslations(currentLang, langInfo, cache);
        }
      }

      if (hadFailure && Date.now() >= circuitOpenUntil) {
        showToast("Some text could not be translated. Kept English for those items.");
      }
    } catch (err) {
      if (!job.aborted) {
        console.error("[lang-switcher] Unexpected error applying language:", err);
        showToast("Translation unavailable right now. Kept English.");
      }
    } finally {
      if (activeJob === job) {
        activeJob = null;
        setLoading(false);
      }
    }
  }

  function findCountryAndLang(rowId, langCode) {
    const [cId, lCode] = (rowId || "").split(":");
    for (const col of REGION_COLUMNS) {
      for (const group of col) {
        for (const c of group.countries) {
          if (c.id === cId) {
            const l = c.langs.find((x) => x.code === (lCode || langCode));
            if (l) return { country: c, lang: l };
          }
        }
      }
    }
    for (const col of REGION_COLUMNS) {
      for (const group of col) {
        for (const c of group.countries) {
          const l = c.langs.find((x) => x.code === langCode);
          if (l) return { country: c, lang: l };
        }
      }
    }
    return null;
  }

  function updateSwitcherUI() {
    const labelEl = document.querySelector(".ls-current-label");
    const match = findCountryAndLang(currentRowId, currentLang);
    if (match) {
      currentRowId = `${match.country.id}:${match.lang.code}`;
      if (labelEl) {
        labelEl.textContent =
          currentRowId === "us:en"
            ? "EN"
            : `${match.country.id.toUpperCase()}-${match.lang.code.split("-")[0].toUpperCase()}`;
      }
    } else if (labelEl) {
      labelEl.textContent = currentLang.toUpperCase();
    }

    document.querySelectorAll(".ls-country-btn").forEach((btn) => {
      const isActive = btn.dataset.countryId === (match && match.country.id);
      btn.classList.toggle("ls-active", isActive);
    });
    document.querySelectorAll(".ls-lang-link").forEach((btn) => {
      const isActive = btn.dataset.rowId === currentRowId;
      btn.classList.toggle("ls-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    document.querySelectorAll(".ls-flat-item").forEach((btn) => {
      const isActive = btn.dataset.rowId === currentRowId;
      btn.classList.toggle("ls-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
  }

  function buildDropdown(mountEl) {
    const wrapper = document.createElement("div");
    wrapper.className = "ls-switcher";
    wrapper.setAttribute("data-no-translate", "true");

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "ls-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-label", "Select language");
    trigger.innerHTML = `${GLOBE_SVG}<span class="ls-current-label">EN</span>${CHEVRON_SVG}<span class="ls-spinner" aria-hidden="true"></span>`;

    const backdrop = document.createElement("div");
    backdrop.className = "ls-backdrop";
    backdrop.setAttribute("aria-hidden", "true");

    const panel = document.createElement("div");
    panel.className = "ls-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Select language");

    const panelTop = document.createElement("div");
    panelTop.className = "ls-panel-top";

    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "ls-search";
    searchInput.placeholder = "Search country or language...";
    searchInput.setAttribute("aria-label", "Search country or language");

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ls-close";
    closeBtn.setAttribute("aria-label", "Close language menu");
    closeBtn.textContent = "✕";

    panelTop.appendChild(searchInput);
    panelTop.appendChild(closeBtn);
    panel.appendChild(panelTop);

    const body = document.createElement("div");
    body.className = "ls-body";

    const regionsEl = document.createElement("div");
    regionsEl.className = "ls-regions";

    const flatListEl = document.createElement("div");
    flatListEl.className = "ls-flat-list";
    flatListEl.setAttribute("role", "listbox");
    flatListEl.hidden = true;

    const emptyMsg = document.createElement("div");
    emptyMsg.className = "ls-empty";
    emptyMsg.textContent = "No language found";
    emptyMsg.hidden = true;

    function selectLanguage(countryId, langCode) {
      currentRowId = `${countryId}:${langCode}`;
      try {
        localStorage.setItem(STORAGE_ROW_KEY, currentRowId);
      } catch {
        // Ignore storage errors
      }
      closePanel();
      applyLanguage(langCode);
    }

    const flatItems = [];

    REGION_COLUMNS.forEach((colGroups) => {
      const colEl = document.createElement("div");
      colEl.className = "ls-col";

      colGroups.forEach((group) => {
        const groupEl = document.createElement("div");
        groupEl.className = "ls-region-group";

        const titleEl = document.createElement("div");
        titleEl.className = "ls-region-title";
        titleEl.textContent = group.region;
        groupEl.appendChild(titleEl);

        const listEl = document.createElement("div");
        listEl.className = "ls-country-list";

        group.countries.forEach((c) => {
          const rowEl = document.createElement("div");
          rowEl.className = "ls-country-row";

          const flagImg = document.createElement("img");
          flagImg.className = "ls-flag";
          flagImg.src = `/language_module/static/flags/${c.flag}.svg`;
          flagImg.alt = "";
          flagImg.setAttribute("aria-hidden", "true");
          rowEl.appendChild(flagImg);

          const countryBtn = document.createElement("button");
          countryBtn.type = "button";
          countryBtn.className = "ls-country-btn";
          countryBtn.dataset.countryId = c.id;
          countryBtn.textContent = c.country;
          countryBtn.title = c.langs[0].native_name;
          countryBtn.addEventListener("click", () => {
            selectLanguage(c.id, c.langs[0].code);
          });
          rowEl.appendChild(countryBtn);

          if (c.langs.length > 1) {
            const brackets = document.createElement("span");
            brackets.className = "ls-brackets";
            brackets.appendChild(document.createTextNode("( "));
            c.langs.forEach((l, idx) => {
              if (idx > 0) {
                brackets.appendChild(document.createTextNode(" | "));
              }
              const langBtn = document.createElement("button");
              langBtn.type = "button";
              langBtn.className = "ls-lang-link";
              langBtn.dataset.rowId = `${c.id}:${l.code}`;
              langBtn.textContent = l.short;
              langBtn.title = l.native_name;
              langBtn.addEventListener("click", () => {
                selectLanguage(c.id, l.code);
              });
              brackets.appendChild(langBtn);
            });
            brackets.appendChild(document.createTextNode(" )"));
            rowEl.appendChild(brackets);
          }

          listEl.appendChild(rowEl);

          c.langs.forEach((l) => {
            const flatBtn = document.createElement("button");
            flatBtn.type = "button";
            flatBtn.className = "ls-flat-item";
            flatBtn.dataset.rowId = `${c.id}:${l.code}`;
            flatBtn.dataset.search = `${c.country} ${l.native_name} ${l.english_name} ${l.code}`.toLowerCase();
            flatBtn.setAttribute("role", "option");
            const labelText =
              l.code === "en"
                ? `${c.country} - ${l.native_name}`
                : `${c.country} - ${l.native_name} (${l.english_name})`;
            const dirAttr = l.rtl ? ' dir="rtl"' : "";
            flatBtn.innerHTML = `<img class="ls-flag" src="/language_module/static/flags/${c.flag}.svg" alt="" aria-hidden="true" /><span${dirAttr}>${labelText}</span>`;
            flatBtn.addEventListener("click", () => {
              selectLanguage(c.id, l.code);
            });
            flatItems.push(flatBtn);
            flatListEl.appendChild(flatBtn);
          });
        });

        groupEl.appendChild(listEl);
        colEl.appendChild(groupEl);
      });

      regionsEl.appendChild(colEl);
    });

    body.appendChild(regionsEl);
    body.appendChild(flatListEl);
    body.appendChild(emptyMsg);
    panel.appendChild(body);

    wrapper.appendChild(trigger);
    wrapper.appendChild(backdrop);
    wrapper.appendChild(panel);
    mountEl.appendChild(wrapper);

    function filterOptions(query) {
      const q = query.trim().toLowerCase();
      if (!q) {
        regionsEl.hidden = false;
        flatListEl.hidden = true;
        emptyMsg.hidden = true;
        return;
      }
      regionsEl.hidden = true;
      let visibleCount = 0;
      flatItems.forEach((btn) => {
        const match = btn.dataset.search.includes(q);
        btn.hidden = !match;
        if (match) visibleCount += 1;
      });
      flatListEl.hidden = visibleCount === 0;
      emptyMsg.hidden = visibleCount > 0;
    }

    function openPanel() {
      wrapper.classList.add("ls-open");
      trigger.setAttribute("aria-expanded", "true");
      searchInput.value = "";
      filterOptions("");
      searchInput.focus();
    }

    function closePanel() {
      wrapper.classList.remove("ls-open");
      trigger.setAttribute("aria-expanded", "false");
    }

    searchInput.addEventListener("input", () => {
      filterOptions(searchInput.value);
    });

    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const target = !flatListEl.hidden
          ? flatItems.find((b) => !b.hidden)
          : regionsEl.querySelector("button");
        if (target) target.focus();
      } else if (e.key === "Enter" && !flatListEl.hidden) {
        const visible = flatItems.filter((b) => !b.hidden);
        if (visible.length === 1) {
          e.preventDefault();
          visible[0].click();
        }
      }
    });

    body.addEventListener("keydown", (e) => {
      const focusables = Array.from(
        (!flatListEl.hidden ? flatListEl : regionsEl).querySelectorAll("button:not([hidden])")
      );
      if (focusables.length === 0) return;
      const idx = focusables.indexOf(document.activeElement);
      if (idx === -1) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        focusables[(idx + 1) % focusables.length].focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (idx === 0) {
          searchInput.focus();
        } else {
          focusables[idx - 1].focus();
        }
      }
    });

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      if (wrapper.classList.contains("ls-open")) {
        closePanel();
      } else {
        openPanel();
      }
    });

    backdrop.addEventListener("click", closePanel);
    closeBtn.addEventListener("click", () => {
      closePanel();
      trigger.focus();
    });

    document.addEventListener("click", (e) => {
      if (!wrapper.contains(e.target)) {
        closePanel();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && wrapper.classList.contains("ls-open")) {
        closePanel();
        trigger.focus();
      }
    });
  }

  function startObserver() {
    if (!("MutationObserver" in window) || !document.body) return;
    let debounceTimer = null;
    observer = new MutationObserver((mutations) => {
      if (isApplying || currentLang === "en" || activeJob) return;
      const hasExternalAddedNode = mutations.some((m) =>
        Array.from(m.addedNodes).some(
          (n) =>
            n.nodeType === Node.ELEMENT_NODE &&
            !shouldSkipElement(n)
        )
      );
      if (!hasExternalAddedNode) return;

      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        if (!isApplying && currentLang !== "en" && !activeJob && scanDom(document.body)) {
          applyLanguage(currentLang, { updateUrl: false, isObserver: true });
        }
      }, OBSERVER_DEBOUNCE_MS);
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  async function init() {
    const mountEl = document.getElementById("lang-switcher-mount");
    if (!mountEl) return;

    originalTitle = document.title;
    scanDom(document.body);

    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), LANGUAGES_TIMEOUT_MS);
      const res = await fetch(`${API_BASE}/api/languages`, { signal: controller.signal });
      window.clearTimeout(timer);
      if (!res.ok) {
        console.error(`[lang-switcher] /api/languages failed with status ${res.status}`);
      } else {
        const remote = await res.json();
        if (Array.isArray(remote) && remote.length > 0) {
          languages = remote;
        }
      }
    } catch (err) {
      console.error("[lang-switcher] /api/languages request failed, using built-in list:", err);
    }

    buildDropdown(mountEl);
    startObserver();

    const urlLang = new URLSearchParams(window.location.search).get("lang");
    const savedLang = localStorage.getItem(STORAGE_LANG_KEY);
    const initialLang = urlLang || savedLang || "en";

    if (initialLang && initialLang !== "en" && languages.some((l) => l.code === initialLang)) {
      await applyLanguage(initialLang, { updateUrl: Boolean(urlLang) });
    } else {
      updateSwitcherUI();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
