# Spait Infotech Language Translator (`/language_module`)

Standalone FastAPI language translator module.

## 1. Install
```bash
cd language_module
pip install -r requirements.txt
cp .env.example .env
# Fill in your translation provider API key in .env
```

## 2. Run Locally
From the parent directory:
```bash
python -m language_module.server
# Or: uvicorn language_module.server:app --host 0.0.0.0 --port 8001
```

## 3. Add to Any Website (One Script Tag)
```html
<script src="https://translate.spaitinfotech.com/language_module/static/embed.js" defer></script>
```
Optional: place `<div id="lang-switcher-mount"></div>` in your header; otherwise `embed.js` mounts it top-right automatically.

## 4. Run as a Service (systemd)
```ini
[Unit]
Description=Spait Language Translator
After=network.target

[Service]
WorkingDirectory=/var/www/spait
ExecStart=/usr/bin/python3 -m uvicorn language_module.server:app --host 127.0.0.1 --port 8001
Restart=always

[Install]
WantedBy=multi-user.target
```

## 5. Nginx & HTTPS
```nginx
server {
    listen 443 ssl;
    server_name translate.spaitinfotech.com;

    location / {
        proxy_pass http://127.0.0.1:8001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

## 6. Key `.env` Values
- `TRANSLATE_PROVIDER=...`
- `TRANSLATE_API_KEY=...`
- `CORS_ORIGINS=https://spaitinfotech.com,https://www.spaitinfotech.com`
- `RATE_LIMIT=...`
