import os
import uvicorn

if __name__ == "__main__":
    port = int(os.environ.get("LANG_PORT", "8001"))
    uvicorn.run("language_module.server_app:app", host="0.0.0.0", port=port)

