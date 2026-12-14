# Spait Infotech Website Modules — Developer Handoff

## 1. What Each Module Does
- **`/chatbot` (Spait AI)**: Node.js + Express AI assistant widget. Answers visitor questions using `system.txt`, `kb-manual.md`, `kb-faq.md`, `kb-faq-extended.md`, and `kb-auto.md`, syncs live career openings from `CAREERS_URL`, caches first-turn answers in `cache.json`, and captures leads via `/lead` into `leads.json` (with graceful contact-form fallback on quota/network errors).
- **`/language_module` (Language Translator)**: Python + FastAPI service that translates website text into 30+ languages (including RTL support for Arabic/Urdu/Persian/Hebrew) and caches translations in SQLite (`translations_cache.db`).

## 2. Folder List & Requirements
- `/chatbot`: Node.js 18+ (`npm install`)
- `/language_module`: Python 3.11+ (`pip install -r language_module/requirements.txt`)

## 3. Local Run Commands
- **Website (dummy site)**: `uvicorn main:app --reload --port 8080`
- **Chatbot**: `cd chatbot && node server.js` (port `3001`)
- **Standalone Translator**: `python -m language_module.server` (port `8001`)

## 4. Production Setup (Nginx, HTTPS, PM2 / systemd)
- Run `/chatbot` with PM2 (`pm2 start chatbot/server.js --name spait-chatbot`) or `systemd`.
- Run `/language_module` with `systemd` (`uvicorn language_module.server_app:app --host 127.0.0.1 --port 8001`).
- Put both behind Nginx with HTTPS (Let's Encrypt) and set `TRUST_PROXY=true` in `chatbot/.env`. See `chatbot/README.md` and `language_module/README.md` for full Nginx configs.

## 5. Environment Variables
### `chatbot/.env`
- `PORT=3001`
- `ALLOWED_ORIGIN=https://spaitinfotech.com,https://www.spaitinfotech.com`
- `TRUST_PROXY=true`
- `CHATBOT_GOOGLE_API_KEY=` (required)
- `ADMIN_TOKEN=` (for `/admin/stats` and `/admin/reload`)
- `SITE_BASE_URL=https://spaitinfotech.com`
- `CAREERS_URL=https://spaitinfotech.com/Welcome/career`
- `JOBS_API_URL=` (optional JSON endpoint)
- `JOBS_REFRESH_HOURS=6`
- `JOBS_TIMEZONE=Asia/Kolkata`
- `JOBS_FILTER_EXPIRED=true`

### `language_module/.env`
- `TRANSLATE_PROVIDER=`
- `TRANSLATE_API_KEY=`
- `CORS_ORIGINS=https://spaitinfotech.com,https://www.spaitinfotech.com`
- `RATE_LIMIT=`

## 6. Script Tags for the Real Website
```html
<script src="https://chat.spaitinfotech.com/widget.js" defer></script>
<script src="https://translate.spaitinfotech.com/language_module/static/embed.js" defer></script>
```

## 7. Open Items Before Launch
1. **Email SMTP**: Configure SMTP credentials in `chatbot/.env` so `/lead` sends email notifications (currently logs `email not configured` and saves to `leads.json`).
2. **Company Facts to Confirm**: Review `NEEDS_CONFIRMATION` items in `chatbot/kb-faq-extended.md` (UK office address, business hours, ISO certifications, NDA terms, candidate fees).
3. **Privacy Policy**: Link the website's privacy policy URL in the chat consent/privacy text if required.
4. **Paid API Tier**: Upgrade Google API keys to a paid tier before production traffic to avoid free-tier `429` quota limits.

