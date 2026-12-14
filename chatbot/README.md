# Spait AI Chatbot (`/chatbot`)

Standalone Node.js/Express chatbot service for Spait Infotech.

## 1. Install
```bash
cd chatbot
npm install
cp .env.example .env
# Fill in CHATBOT_GOOGLE_API_KEY, ADMIN_TOKEN, etc. in .env
```

## 2. Run Locally
```bash
cd chatbot
node server.js
# Listens on http://127.0.0.1:3001
```

## 3. Add to Any Website (One Script Tag)
```html
<script src="https://chat.spaitinfotech.com/widget.js" defer></script>
```
Optional override before the script tag:
```html
<script>window.SPAIT_CHAT_URL = "https://chat.spaitinfotech.com/chat";</script>
```
On `localhost` / `127.0.0.1`, `widget.js` automatically uses `http://127.0.0.1:3001/chat`.

## 4. Run as a Service (systemd)
```ini
[Unit]
Description=Spait AI Chatbot
After=network.target

[Service]
WorkingDirectory=/var/www/spait/chatbot
ExecStart=/usr/bin/node server.js
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

## 5. Nginx & HTTPS
```nginx
server {
    listen 443 ssl;
    server_name chat.spaitinfotech.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_buffering off;
    }
}
```

## 6. Key `.env` Values
- `PORT=3001`
- `ALLOWED_ORIGIN=https://spaitinfotech.com,https://www.spaitinfotech.com`
- `TRUST_PROXY=true` (when behind Nginx)
- `CHATBOT_GOOGLE_API_KEY=...`
- `ADMIN_TOKEN=...`
- `SITE_BASE_URL=https://spaitinfotech.com`
- `CAREERS_URL=https://spaitinfotech.com/Welcome/career`
- `JOBS_FILTER_EXPIRED=true`
