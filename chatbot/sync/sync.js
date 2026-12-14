const fs = require("fs");
const path = require("path");
const cheerio = require("cheerio");

const CHATBOT_DIR = path.resolve(__dirname, "..");
const SOURCES_PATH = path.join(__dirname, "sources.json");
const BACKUPS_DIR = path.join(__dirname, "backups");
const KB_AUTO_PATH = path.join(CHATBOT_DIR, "kb-auto.md");
const KB_MANUAL_PATH = path.join(CHATBOT_DIR, "kb-manual.md");

function parseExistingPages(mdContent) {
  const pages = new Map();
  if (!mdContent) return pages;
  const sections = mdContent.split(/\n(?=Source:\s+)/);
  for (const sec of sections) {
    const match = sec.match(/^Source:\s+(\S+)\s+\|\s+Fetched:/);
    if (match) {
      pages.set(match[1], sec.trim());
    }
  }
  return pages;
}

function extractReadableMarkdown(html) {
  const $ = cheerio.load(html);
  $("script, style, noscript, nav, header, footer, [class*='cookie'], [id*='cookie']").remove();

  const lines = [];
  const root = $("main").length ? $("main") : $("body");
  root.find("h1, h2, h3, h4, p, li").each((_, el) => {
    const tag = el.tagName.toLowerCase();
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (!text) return;
    if (tag === "h1") lines.push(`# ${text}`);
    else if (tag === "h2") lines.push(`## ${text}`);
    else if (tag === "h3" || tag === "h4") lines.push(`### ${text}`);
    else if (tag === "li") lines.push(`- ${text}`);
    else lines.push(text);
  });

  return Array.from(new Set(lines)).join("\n\n");
}

function rotateBackups() {
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  if (fs.existsSync(KB_AUTO_PATH)) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    fs.copyFileSync(KB_AUTO_PATH, path.join(BACKUPS_DIR, `kb-auto-${stamp}.md`));
  }
  const files = fs
    .readdirSync(BACKUPS_DIR)
    .filter((f) => f.startsWith("kb-auto-") && f.endsWith(".md"))
    .sort()
    .reverse();
  for (const oldFile of files.slice(5)) {
    fs.unlinkSync(path.join(BACKUPS_DIR, oldFile));
  }
}

const MAX_CRAWL_PAGES = 40;

function isExcludedUrl(url, excludes) {
  return excludes.some((ex) => url.toLowerCase().includes(ex.toLowerCase()));
}

async function discoverUrls(sources, excludes) {
  const seedUrls = Array.isArray(sources.pages) ? sources.pages : [];
  const discovered = new Set(seedUrls.filter((u) => !isExcludedUrl(u, excludes)));
  const origin = seedUrls[0] ? new URL(seedUrls[0]).origin : "https://spaitinfotech.com";

  // Try sitemap.xml if configured or at origin
  const sitemapUrl = sources.sitemap || `${origin}/sitemap.xml`;
  try {
    const res = await fetch(sitemapUrl, { signal: AbortSignal.timeout(8000) });
    if (res.ok) {
      const xml = await res.text();
      const matches = xml.matchAll(/<loc>([^<]+)<\/loc>/gi);
      for (const m of matches) {
        const loc = m[1].trim();
        if (loc.startsWith(origin) && !isExcludedUrl(loc, excludes)) {
          discovered.add(loc);
        }
      }
    }
  } catch {
    // Sitemap optional
  }

  // Crawl internal links from seed pages
  const queue = Array.from(discovered);
  const visited = new Set();
  while (queue.length > 0 && discovered.size < MAX_CRAWL_PAGES) {
    const url = queue.shift();
    if (visited.has(url)) continue;
    visited.add(url);
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const html = await res.text();
      const $ = cheerio.load(html);
      $("a[href]").each((_, a) => {
        if (discovered.size >= MAX_CRAWL_PAGES) return;
        const href = $(a).attr("href");
        if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
        try {
          const abs = new URL(href, url);
          abs.hash = "";
          if (abs.origin === origin && !isExcludedUrl(abs.href, excludes)) {
            if (!discovered.has(abs.href)) {
              discovered.add(abs.href);
              queue.push(abs.href);
            }
          }
        } catch {
          // Ignore invalid URLs
        }
      });
    } catch {
      // Ignore discovery fetch errors
    }
  }

  return Array.from(discovered).slice(0, MAX_CRAWL_PAGES);
}

async function runSync() {
  const sources = JSON.parse(fs.readFileSync(SOURCES_PATH, "utf-8"));
  const excludes = Array.isArray(sources.exclude) ? sources.exclude : ["/career", "/careers"];
  const urls = await discoverUrls(sources, excludes);

  const oldContent = fs.existsSync(KB_AUTO_PATH) ? fs.readFileSync(KB_AUTO_PATH, "utf-8") : "";
  const oldPages = parseExistingPages(oldContent);
  const newSections = [];
  const summary = { added: 0, modified: 0, unchanged: 0, failed_kept: 0, removed: 0 };

  for (const url of urls) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      const body = extractReadableMarkdown(html);
      const section = `Source: ${url} | Fetched: ${new Date().toISOString()}\n\n${body}`;
      newSections.push(section);

      if (!oldPages.has(url)) {
        summary.added++;
      } else {
        const prevBody = oldPages.get(url).split("\n").slice(2).join("\n").trim();
        if (prevBody !== body.trim()) summary.modified++;
        else summary.unchanged++;
      }
    } catch (err) {
      console.warn(`[sync] Failed to fetch ${url}: ${err.message}`);
      if (oldPages.has(url)) {
        newSections.push(oldPages.get(url));
        summary.failed_kept++;
      }
    }
  }

  for (const prevUrl of oldPages.keys()) {
    if (!urls.includes(prevUrl)) summary.removed++;
  }

  const nextContent = newSections.join("\n\n---\n\n") + "\n";

  if (oldContent.length > 0 && nextContent.length < oldContent.length * 0.5) {
    console.warn("[sync] Aborted: new kb-auto.md is smaller than 50% of the previous file.");
    return false;
  }

  rotateBackups();
  fs.writeFileSync(KB_AUTO_PATH, nextContent, "utf-8");

  const manualWords = fs.existsSync(KB_MANUAL_PATH)
    ? fs.readFileSync(KB_MANUAL_PATH, "utf-8").split(/\s+/).length
    : 0;
  const autoWords = nextContent.split(/\s+/).length;
  if (manualWords + autoWords > 25000) {
    console.warn(`[sync] Warning: combined KB exceeds 25,000 words (${manualWords + autoWords} words).`);
  }

  console.log("[sync] Summary:", JSON.stringify(summary));
  return true;
}

if (require.main === module) {
  runSync().catch((err) => {
    console.error("[sync] Fatal error:", err);
    process.exit(1);
  });
}

module.exports = { runSync };

