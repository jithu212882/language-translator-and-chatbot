(() => {
  "use strict";
  const scriptEl = document.currentScript;
  const origin = scriptEl && scriptEl.src ? new URL(scriptEl.src).origin : "";
  if (!window.SPAIT_LANG_URL && origin && origin !== window.location.origin) {
    window.SPAIT_LANG_URL = origin;
  }
  const base = window.SPAIT_LANG_URL || "";

  if (!document.querySelector('link[href*="lang-switcher.css"]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `${base}/language_module/static/lang-switcher.css`;
    document.head.appendChild(link);
  }

  if (!document.getElementById("lang-switcher-mount")) {
    const mount = document.createElement("div");
    mount.id = "lang-switcher-mount";
    mount.style.position = "fixed";
    mount.style.top = "16px";
    mount.style.right = "16px";
    mount.style.zIndex = "9998";
    document.body.appendChild(mount);
  }

  const s = document.createElement("script");
  s.src = `${base}/language_module/static/lang-switcher.js`;
  s.defer = true;
  document.head.appendChild(s);
})();

