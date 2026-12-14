const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const cron = require("node-cron");
const nodemailer = require("nodemailer");
const Anthropic = require("@anthropic-ai/sdk");
const { GoogleGenAI } = require("@google/genai");
const { runSync } = require("./sync/sync");

// Load only /chatbot/.env
require("dotenv").config({ path: path.join(__dirname, ".env"), override: true });

const PORT = Number(process.env.PORT || 3001);
const CHAT_PROVIDER = (process.env.CHAT_PROVIDER || "gemma").toLowerCase();
const CHAT_MODEL = process.env.CHAT_MODEL || (CHAT_PROVIDER === "anthropic" ? "claude-haiku-5-5" : "gemma-4-31b-it");
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "http://127.0.0.1:8080";
const LEAD_WEBHOOK_URL = process.env.LEAD_WEBHOOK_URL || "";

const SYSTEM_PATH = path.join(__dirname, "system.txt");
const KB_MANUAL_PATH = path.join(__dirname, "kb-manual.md");
const KB_AUTO_PATH = path.join(__dirname, "kb-auto.md");
const KB_FAQ_PATH = path.join(__dirname, "kb-faq.md");
const KB_FAQ_EXTENDED_PATH = path.join(__dirname, "kb-faq-extended.md");
const LEADS_PATH = path.join(__dirname, "leads.json");
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
const SYNC_CRON = process.env.SYNC_CRON || "0 2 * * *";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;
const CACHE_PATH = path.join(__dirname, "cache.json");
const CIRCUIT_BREAKER_MS = 60 * 1000;
let circuitOpenUntil = 0;

const FALLBACK_MESSAGES = {
  en: "I would love to help you personally. Please leave your details and our team will contact you, or call +1 (321) 355-5788.",
  es: "Me encantaría ayudarte personalmente. Déjanos tus datos y nuestro equipo te contactará, o llama al +1 (321) 355-5788.",
  de: "Ich helfe Ihnen gerne persönlich weiter. Bitte hinterlassen Sie Ihre Daten, und unser Team meldet sich bei Ihnen, oder rufen Sie +1 (321) 355-5788 an.",
  ar: "يسعدني مساعدتك شخصياً. يرجى ترك بياناتك وسيتواصل معك فريقنا، أو اتصل على +1 (321) 355-5788.",
  ja: "直接お手伝いいたします。ご連絡先をご入力いただければ担当者よりご連絡いたします。お急ぎの場合は +1 (321) 355-5788 までお電話ください。",
  ko: "직접 도와드리겠습니다. 연락처를 남겨주시면 저희 팀이 연락드리겠습니다. 또는 +1 (321) 355-5788로 전화해 주세요.",
  fr: "Je serais ravi de vous aider personnellement. Veuillez laisser vos coordonnées et notre équipe vous contactera, ou appelez le +1 (321) 355-5788.",
  hi: "मैं व्यक्तिगत रूप से आपकी मदद करना चाहूँगा। कृपया अपना विवरण दें और हमारी टीम आपसे संपर्क करेगी, या +1 (321) 355-5788 पर कॉल करें।",
  ta: "நான் நேரடியாக உங்களுக்கு உதவ விரும்புகிறேன். உங்கள் விவரங்களை உள்ளிடவும், எங்கள் குழு உங்களைத் தொடர்பு கொள்ளும், அல்லது +1 (321) 355-5788 என்ற எண்ணில் அழைக்கவும்.",
};

function getFallbackMessage(lang) {
  const code = (lang || "en").toLowerCase().split("-")[0];
  return FALLBACK_MESSAGES[code] || FALLBACK_MESSAGES.en;
}

function sendFallbackForm(res, lang, reason) {
  console.log(`[chatbot] quota fallback | reason=${reason}`);
  res.write(`data: ${JSON.stringify({ chunk: getFallbackMessage(lang) })}\n\n`);
  res.write(`data: ${JSON.stringify({ show_form: true })}\n\n`);
  res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  return res.end();
}

const answerCache = new Map();
const stats = {
  date: new Date().toISOString().slice(0, 10),
  totalRequests: 0,
  cacheHits: 0,
  cacheMisses: 0,
  modelCalls: 0,
  inputTokens: 0,
  cachedTokens: 0,
  outputTokens: 0,
  totalResponseMs: 0,
};

function resetDailyStatsIfNeeded() {
  const today = new Date().toISOString().slice(0, 10);
  if (stats.date !== today) {
    stats.date = today;
    stats.totalRequests = 0;
    stats.cacheHits = 0;
    stats.cacheMisses = 0;
    stats.modelCalls = 0;
    stats.inputTokens = 0;
    stats.cachedTokens = 0;
    stats.outputTokens = 0;
    stats.totalResponseMs = 0;
  }
}

function normalizeCacheKey(text, lang) {
  const clean = (text || "")
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return `${clean}|${(lang || "en").toLowerCase()}`;
}

function containsEmailOrPhone(text) {
  return /@/.test(text || "") || /\d{7,}/.test((text || "").replace(/[\s\-().+]/g, ""));
}

function getCachedAnswer(key) {
  const entry = answerCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    answerCache.delete(key);
    return null;
  }
  return entry.reply;
}

function getKbSignature() {
  return [KB_MANUAL_PATH, KB_FAQ_PATH, KB_FAQ_EXTENDED_PATH, KB_AUTO_PATH]
    .map((p) => {
      if (!fs.existsSync(p)) return "missing";
      const st = fs.statSync(p);
      return `${path.basename(p)}:${st.mtimeMs}:${st.size}`;
    })
    .join("|");
}

function saveAnswerCache() {
  try {
    const data = {
      kbSignature: getKbSignature(),
      entries: Array.from(answerCache.entries()),
    };
    fs.writeFileSync(CACHE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    console.warn("[chatbot] Failed to save cache.json:", e.message);
  }
}

function loadAnswerCache() {
  if (!fs.existsSync(CACHE_PATH)) return;
  try {
    const data = JSON.parse(fs.readFileSync(CACHE_PATH, "utf-8"));
    if (data.kbSignature !== getKbSignature()) {
      console.log("[chatbot] KB changed while stopped; clearing cache.json");
      fs.writeFileSync(CACHE_PATH, JSON.stringify({ kbSignature: getKbSignature(), entries: [] }), "utf-8");
      return;
    }
    const now = Date.now();
    for (const [k, v] of data.entries || []) {
      if (v && typeof v.reply === "string" && now - v.ts <= CACHE_TTL_MS) {
        answerCache.set(k, v);
      }
      if (answerCache.size >= CACHE_MAX_ENTRIES) break;
    }
    console.log(`[chatbot] Loaded ${answerCache.size} cached answers from cache.json`);
  } catch (e) {
    console.warn("[chatbot] Failed to load cache.json:", e.message);
  }
}

loadAnswerCache();

function setCachedAnswer(key, reply) {
  if (!reply) return;
  if (answerCache.size >= CACHE_MAX_ENTRIES) {
    const firstKey = answerCache.keys().next().value;
    if (firstKey !== undefined) answerCache.delete(firstKey);
  }
  answerCache.set(key, { reply, ts: Date.now() });
  saveAnswerCache();
}

function clearAnswerCache(reason) {
  answerCache.clear();
  saveAnswerCache();
  console.log(`[chatbot] Answer cache cleared (${reason})`);
}

function loadSystemPrompt() {
  const systemTemplate = fs.readFileSync(SYSTEM_PATH, "utf-8");
  const kbManual = fs.readFileSync(KB_MANUAL_PATH, "utf-8");
  return systemTemplate.replace("{{KB}}", kbManual);
}

function loadFaqSections(filePath, sourceLabel) {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, "utf-8");
  const chunks = raw.split(/\n(?=Q:\s)/);
  const sections = [];
  for (const chunk of chunks) {
    const clean = chunk.trim();
    if (clean.startsWith("Q:") && clean.length > 10) {
      sections.push({ text: `Source: ${sourceLabel}\n${clean}`, isFaq: true });
    }
  }
  return sections;
}

function loadAutoSections() {
  const sections = [
    ...loadFaqSections(KB_FAQ_PATH, "kb-faq.md"),
    ...loadFaqSections(KB_FAQ_EXTENDED_PATH, "kb-faq-extended.md"),
  ];
  if (!fs.existsSync(KB_AUTO_PATH)) return sections;
  const raw = fs.readFileSync(KB_AUTO_PATH, "utf-8");
  const pages = raw.split(/\n---\n/);
  for (const page of pages) {
    const lines = page.trim().split("\n");
    const sourceLine = lines[0]?.startsWith("Source:") ? lines[0] : "";
    const body = sourceLine ? lines.slice(1).join("\n").trim() : page.trim();
    const chunks = body.split(/\n(?=#{1,3}\s)/);
    for (const chunk of chunks) {
      const clean = chunk.trim();
      if (clean.length > 30) {
        sections.push({ text: sourceLine ? `${sourceLine}\n${clean}` : clean, isFaq: false });
      }
    }
  }
  return sections;
}

let cachedSystemPrompt = loadSystemPrompt();
let cachedAutoSections = loadAutoSections();

for (const kbFile of [KB_MANUAL_PATH, KB_FAQ_PATH, KB_FAQ_EXTENDED_PATH, KB_AUTO_PATH]) {
  if (fs.existsSync(kbFile)) {
    fs.watch(kbFile, () => {
      try {
        cachedSystemPrompt = loadSystemPrompt();
        cachedAutoSections = loadAutoSections();
        clearAnswerCache(path.basename(kbFile) + " changed");
      } catch (e) {
        console.error("[chatbot] Reload error:", e.message);
      }
    });
  }
}

function searchWebsiteSections(query, topK = 4) {
  if (!query || cachedAutoSections.length === 0) return [];
  const keywords = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);
  if (keywords.length === 0) return cachedAutoSections.slice(0, topK).map((s) => s.text);

  const scored = cachedAutoSections.map((item) => {
    const lower = item.text.toLowerCase();
    let score = 0;
    for (const kw of keywords) {
      if (lower.includes(kw)) score += 1;
    }
    if (score > 0 && item.isFaq) score += 0.5;
    return { sec: item.text, score };
  });

  return scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((item) => item.sec);
}

const SHOW_CONTACT_FORM_TOOL = {
  name: "show_contact_form",
  description:
    "Display the Connect with our team contact form inside the chat widget when the visitor asks to talk to the team or a human.",
  input_schema: {
    type: "object",
    properties: {},
  },
};

const SEARCH_WEBSITE_TOOL = {
  name: "search_website",
  description:
    "Search the crawled Spait Infotech website pages using English keywords when the manual knowledge base does not have the answer.",
  input_schema: {
    type: "object",
    properties: {
      query: { type: "string", description: "Concise English search keywords" },
    },
    required: ["query"],
  },
};

const SITE_BASE_URL = (process.env.SITE_BASE_URL || "https://spaitinfotech.com").replace(/\/+$/, "");
const CAREERS_URL = process.env.CAREERS_URL || `${SITE_BASE_URL}/Welcome/career`;
const JOBS_API_URL = (process.env.JOBS_API_URL || "").trim();
const JOBS_REFRESH_HOURS = Math.max(1, parseFloat(process.env.JOBS_REFRESH_HOURS || "6") || 6);
const JOBS_TIMEZONE = process.env.JOBS_TIMEZONE || "Asia/Kolkata";
const JOBS_PATH = path.join(__dirname, "jobs.json");
const JOBS_TEST_PATH = path.join(__dirname, "jobs.test.json");

const MONTHS = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };

function parseCareersHtml(html, baseUrl) {
  const jobs = [];
  const linkRe = /<a[^>]+href=["']([^"']*rollDetails\?id=\d+[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const seen = new Set();
  let m;
  while ((m = linkRe.exec(html)) !== null) {
    const href = m[1];
    const absUrl = new URL(href, baseUrl).toString();
    if (seen.has(absUrl)) continue;
    seen.add(absUrl);

    const start = Math.max(0, m.index - 800);
    const end = Math.min(html.length, m.index + m[0].length + 800);
    const block = html.slice(start, end);
    const text = block.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

    let title = "";
    const hMatch = block.match(/<h[1-5][^>]*>([\s\S]*?)<\/h[1-5]>/i);
    if (hMatch) {
      title = hMatch[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    }
    if (!title) {
      title = m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    }
    if (!title || /more\s*details|apply\s*now/i.test(title)) {
      title = text.split(/Due\s*Date/i)[0].trim().slice(0, 100) || "Open Position";
    }

    let dueDate = null;
    if (/Due\s*Date/i.test(text)) {
      const dueMatch = text.match(/Due\s*Date\s*[:\-]?\s*(\d{1,2})\s+([A-Za-z]{3,9})[,\s]+(\d{2,4})/i);
      if (dueMatch) {
        const day = dueMatch[1].padStart(2, "0");
        const mon = MONTHS[dueMatch[2].slice(0, 3).toLowerCase()];
        const yr = dueMatch[3].length === 2 ? `20${dueMatch[3]}` : dueMatch[3];
        if (mon) {
          dueDate = `${yr}-${mon}-${day}`;
        }
      }
      if (!dueDate) {
        console.warn(`[chatbot] WARNING: Could not parse due date for "${title}"`);
        dueDate = "UNPARSED";
      }
    }

    jobs.push({ title, location: "", due_date: dueDate, url: absUrl });
  }
  return jobs;
}

let cachedJobsData = { fetched_at: null, jobs: [] };
if (fs.existsSync(JOBS_PATH)) {
  try {
    cachedJobsData = JSON.parse(fs.readFileSync(JOBS_PATH, "utf-8"));
  } catch {}
}

async function syncJobs() {
  try {
    if (process.env.JOBS_TEST_FIXTURE === "1") {
      if (fs.existsSync(JOBS_TEST_PATH)) {
        const testJobs = JSON.parse(fs.readFileSync(JOBS_TEST_PATH, "utf-8"));
        cachedJobsData = { fetched_at: new Date().toISOString(), jobs: Array.isArray(testJobs) ? testJobs : testJobs.jobs || [] };
        console.log(`[chatbot] Loaded ${cachedJobsData.jobs.length} jobs from test fixture`);
      }
      return;
    }

    let jobs = [];
    if (JOBS_API_URL) {
      const res = await fetch(JOBS_API_URL, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`JOBS_API_URL HTTP ${res.status}`);
      const data = await res.json();
      jobs = (Array.isArray(data) ? data : data.jobs || []).map((j) => ({
        title: String(j.title || "").trim(),
        location: String(j.location || "").trim(),
        due_date: j.due_date ? String(j.due_date).slice(0, 10) : null,
        url: j.url ? new URL(j.url, SITE_BASE_URL).toString() : CAREERS_URL,
      }));
    } else {
      const res = await fetch(CAREERS_URL, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`CAREERS_URL HTTP ${res.status}`);
      const html = await res.text();
      jobs = parseCareersHtml(html, SITE_BASE_URL);
      if (jobs.length === 0) {
        console.warn("[chatbot] WARNING: careers layout may have changed (0 job cards found); keeping last good copy");
        return;
      }
    }

    cachedJobsData = { fetched_at: new Date().toISOString(), jobs };
    fs.writeFileSync(JOBS_PATH, JSON.stringify(cachedJobsData, null, 2), "utf-8");
    console.log(`[chatbot] Synced ${jobs.length} jobs to jobs.json`);
  } catch (err) {
    console.warn(`[chatbot] Jobs sync failed (keeping last good copy): ${err.message}`);
  }
}

function getCurrentOpenings(roleQuery) {
  const all = Array.isArray(cachedJobsData.jobs) ? cachedJobsData.jobs : [];
  let open = [...all];

  if (roleQuery && roleQuery.trim()) {
    const q = roleQuery.trim().toLowerCase();
    open = open.filter((j) => j.title.toLowerCase().includes(q) || (j.location || "").toLowerCase().includes(q));
  }

  open.sort((a, b) => {
    if (!a.due_date && !b.due_date) return 0;
    if (!a.due_date) return 1;
    if (!b.due_date) return -1;
    return a.due_date.localeCompare(b.due_date);
  });

  if (open.length === 0) {
    return {
      text: `There are no open positions listed right now. You can check our careers page for updates:\n${CAREERS_URL}`,
      open_count: 0,
      careers_url: CAREERS_URL,
    };
  }

  const lines = open.map((j, i) => `${i + 1}. ${j.title}`).join("\n");
  return {
    text: `These positions are currently open:\n${lines}\n\nTo see the details and apply, visit our careers page:\n${CAREERS_URL}`,
    open_count: open.length,
    careers_url: CAREERS_URL,
  };
}

const GET_CURRENT_OPENINGS_TOOL = {
  name: "get_current_openings",
  description: "Get currently open career positions at Spait Infotech. Call this whenever a visitor asks about jobs, openings, vacancies, hiring, careers, or specific roles.",
  input_schema: {
    type: "object",
    properties: {
      role: { type: "string", description: "Optional role keyword to filter by (e.g. 'java', 'python')." },
    },
  },
};

syncJobs();
setInterval(syncJobs, JOBS_REFRESH_HOURS * 60 * 60 * 1000);

const CAPTURE_LEAD_TOOL = {
  name: "capture_lead",
  description: "Save qualified client or human-handoff lead details.",
  input_schema: {
    type: "object",
    properties: {
      name: { type: "string", description: "Visitor's full name" },
      email: { type: "string", description: "Visitor's email address" },
      company: { type: "string", description: "Company name (optional)" },
      need: {
        type: "string",
        enum: [
          "software_development",
          "it_staffing",
          "cloud",
          "data_analytics",
          "cyber_security",
          "consulting",
          "other",
        ],
        description: "Primary service need",
      },
      details: { type: "string", description: "Project or staffing details" },
      timeline: { type: "string", description: "Desired timeline" },
    },
    required: ["name", "email", "need"],
  },
};

async function sendLead(lead) {
  const record = {
    ...lead,
    created_at: new Date().toISOString(),
  };

  let existing = [];
  if (fs.existsSync(LEADS_PATH)) {
    try {
      existing = JSON.parse(fs.readFileSync(LEADS_PATH, "utf-8"));
      if (!Array.isArray(existing)) existing = [];
    } catch {
      existing = [];
    }
  }
  existing.push(record);
  fs.writeFileSync(LEADS_PATH, JSON.stringify(existing, null, 2), "utf-8");
  console.log("[chatbot] Lead saved:", JSON.stringify(record));

  if (LEAD_WEBHOOK_URL) {
    try {
      await fetch(LEAD_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
    } catch (err) {
      console.error("[chatbot] LEAD_WEBHOOK_URL failed:", err.message);
    }
  }
  // TODO: Add email or CRM delivery integration here
}

const app = express();
if (process.env.TRUST_PROXY === "1" || process.env.TRUST_PROXY === "true") {
  app.set("trust proxy", 1);
}

app.use(
  cors({
    origin: ALLOWED_ORIGIN === "*" ? "*" : ALLOWED_ORIGIN.split(",").map((s) => s.trim()),
  })
);
app.use(express.json({ limit: "20kb" }));

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many messages. Please wait a minute and try again." },
});

app.get("/widget.js", (_req, res) => {
  res.sendFile(path.join(__dirname, "widget.js"));
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", provider: CHAT_PROVIDER, model: CHAT_MODEL });
});

app.post("/admin/reload", (req, res) => {
  const token = req.headers["x-admin-token"] || (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!ADMIN_TOKEN || token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  cachedSystemPrompt = loadSystemPrompt();
  cachedAutoSections = loadAutoSections();
  clearAnswerCache("/admin/reload");
  return res.json({ status: "reloaded", auto_sections: cachedAutoSections.length });
});

app.get("/admin/stats", (req, res) => {
  const token = req.headers["x-admin-token"] || (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!ADMIN_TOKEN || token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  resetDailyStatsIfNeeded();
  const hitRate = stats.totalRequests > 0 ? +(stats.cacheHits / stats.totalRequests).toFixed(4) : 0;
  const avgInput = stats.modelCalls > 0 ? Math.round(stats.inputTokens / stats.modelCalls) : 0;
  const avgCached = stats.modelCalls > 0 ? Math.round(stats.cachedTokens / stats.modelCalls) : 0;
  const avgOutput = stats.modelCalls > 0 ? Math.round(stats.outputTokens / stats.modelCalls) : 0;
  const estimatedCostUsd = +(
    ((stats.inputTokens - stats.cachedTokens) * 0.000000075) +
    (stats.cachedTokens * 0.00000001875) +
    (stats.outputTokens * 0.0000003)
  ).toFixed(6);
  return res.json({
    date: stats.date,
    totalRequests: stats.totalRequests,
    cacheHits: stats.cacheHits,
    cacheMisses: stats.cacheMisses,
    cacheHitRate: hitRate,
    avgInputTokens: avgInput,
    avgCachedTokens: avgCached,
    avgOutputTokens: avgOutput,
    estimatedCostUsd,
    cacheSize: answerCache.size,
  });
});

async function runAnthropicChat(sanitized, systemText) {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const systemBlocks = [
    {
      type: "text",
      text: systemText,
      cache_control: { type: "ephemeral" },
    },
  ];

  let loopMessages = [...sanitized];
  let finalReply = "";

  for (let iter = 0; iter < 3; iter++) {
    const response = await client.messages.create({
      model: CHAT_MODEL,
      max_tokens: 300,
      system: systemBlocks,
      tools: [CAPTURE_LEAD_TOOL],
      messages: loopMessages,
    });

    const toolUses = response.content.filter((b) => b.type === "tool_use");
    const textBlocks = response.content.filter((b) => b.type === "text").map((b) => b.text);

    if (toolUses.length === 0) {
      finalReply = textBlocks.join("\n").trim();
      break;
    }

    loopMessages.push({ role: "assistant", content: response.content });
    const toolResults = [];
    for (const tu of toolUses) {
      if (tu.name === "capture_lead") {
        await sendLead(tu.input || {});
        toolResults.push({
          type: "tool_result",
          tool_use_id: tu.id,
          content: "Lead saved.",
        });
      }
    }
    loopMessages.push({ role: "user", content: toolResults });

    if (iter === 2 && textBlocks.length > 0) {
      finalReply = textBlocks.join("\n").trim();
    }
  }
  return { reply: finalReply, tokens: totalTokens };
}

async function generateWithRetry(ai, params) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err) {
      const status = err?.status || err?.statusCode;
      const isTemp = status === 500 || status === 503 || String(err.message).includes("503") || String(err.message).includes("500");
      if (isTemp && attempt === 0) {
        console.warn(`[chatbot] Temporary Google ${status || "500/503"}, retrying in 1s...`);
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }
      throw err;
    }
  }
}

async function runGemmaChat(sanitized, systemText) {
  const ai = new GoogleGenAI({ apiKey: process.env.CHATBOT_GOOGLE_API_KEY });
  const gemmaTool = {
    functionDeclarations: [
      {
        name: CAPTURE_LEAD_TOOL.name,
        description: CAPTURE_LEAD_TOOL.description,
        parameters: CAPTURE_LEAD_TOOL.input_schema,
      },
      {
        name: SEARCH_WEBSITE_TOOL.name,
        description: SEARCH_WEBSITE_TOOL.description,
        parameters: SEARCH_WEBSITE_TOOL.input_schema,
      },
    ],
  };

  let contents = sanitized.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  let finalReply = "";
  let totalTokens = 0;

  for (let iter = 0; iter < 3; iter++) {
    const response = await generateWithRetry(ai, {
      model: CHAT_MODEL,
      contents,
      config: {
        systemInstruction: systemText,
        tools: [gemmaTool],
        maxOutputTokens: 300,
        thinkingConfig: { thinkingLevel: "MINIMAL" },
      },
    });

    totalTokens += response.usageMetadata?.totalTokenCount || 0;

    const parts = response.candidates?.[0]?.content?.parts || [];
    const functionCalls = parts.filter((p) => p.functionCall).map((p) => p.functionCall);
    // Never show the model's thinking text (p.thought === true) to visitors
    const textParts = parts
      .filter((p) => typeof p.text === "string" && !p.thought)
      .map((p) => p.text);

    if (functionCalls.length === 0) {
      finalReply = textParts.join("\n").trim();
      break;
    }

    contents.push({ role: "model", parts });
    const responseParts = [];
    for (const fc of functionCalls) {
      if (fc.name === "capture_lead") {
        await sendLead(fc.args || {});
        responseParts.push({
          functionResponse: {
            name: "capture_lead",
            response: { result: "Lead saved." },
          },
        });
      } else if (fc.name === "search_website") {
        const matches = searchWebsiteSections(fc.args?.query || "", 4);
        responseParts.push({
          functionResponse: {
            name: "search_website",
            response: {
              results: matches.length > 0 ? matches.join("\n\n---\n\n") : "No relevant website sections found.",
            },
          },
        });
      }
    }
    contents.push({ role: "user", parts: responseParts });

    if (iter === 2 && textParts.length > 0) {
      finalReply = textParts.join("\n").trim();
    }
  }
  return { reply: finalReply, tokens: totalTokens };
}

const leadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many submissions. Please wait a minute and try again." },
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_SERVICES = new Set([
  "Software Development",
  "IT Staffing",
  "Cloud",
  "Data Analytics",
  "Cyber Security",
  "IT Consulting",
  "Other",
]);

async function sendLeadEmail(lead) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, LEAD_TO_EMAIL } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !LEAD_TO_EMAIL) {
    console.log("[chatbot] email not configured");
    return;
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  await transporter.sendMail({
    from: SMTP_USER,
    to: LEAD_TO_EMAIL,
    subject: `New Spait AI Lead: ${lead.name} (${lead.service})`,
    text: [
      `Name: ${lead.name}`,
      `Email: ${lead.email}`,
      `Phone: ${lead.phone || "-"}`,
      `Company: ${lead.company || "-"}`,
      `Service: ${lead.service}`,
      `Message: ${lead.message}`,
      `Created: ${lead.created_at}`,
    ].join("\n"),
  });
}

app.post("/lead", leadLimiter, async (req, res) => {
  try {
    // Hidden honeypot check
    if (req.body?.hp && String(req.body.hp).trim() !== "") {
      return res.json({ ok: true });
    }

    const name = String(req.body?.name || "").trim().slice(0, 120);
    const email = String(req.body?.email || "").trim().slice(0, 160);
    const phone = String(req.body?.phone || "").trim().slice(0, 40);
    const company = String(req.body?.company || "").trim().slice(0, 120);
    const serviceRaw = String(req.body?.service || "Other").trim();
    const service = ALLOWED_SERVICES.has(serviceRaw) ? serviceRaw : "Other";
    const message = String(req.body?.message || "").trim().slice(0, 2000);
    const consent = req.body?.consent === true;

    if (!name) return res.status(400).json({ error: "Name is required." });
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!message) return res.status(400).json({ error: "Message is required." });
    if (!consent) return res.status(400).json({ error: "Consent is required." });

    const lead = {
      name,
      email,
      phone,
      company,
      service,
      message,
      consent: true,
      source: "contact_form",
    };

    await sendLead(lead);
    try {
      await sendLeadEmail({ ...lead, created_at: new Date().toISOString() });
    } catch (mailErr) {
      console.error("[chatbot] Email send failed (lead still saved):", mailErr.message);
    }

    return res.json({ ok: true, message: "Thank you. Our team will contact you." });
  } catch (err) {
    console.error("[chatbot] /lead error:", err.message);
    return res.status(500).json({ error: "Unable to submit right now. Please try again." });
  }
});

app.post("/chat/stream", chatLimiter, async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    if (!process.env.CHATBOT_GOOGLE_API_KEY) {
      return sendFallbackForm(res, req.body?.lang || "en", "missing_api_key");
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const lang = typeof req.body?.lang === "string" && req.body.lang.trim() ? req.body.lang.trim() : "en";
    const sanitized = rawMessages
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-4)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));

    if (sanitized.length === 0) {
      res.write(`data: ${JSON.stringify({ error: "No valid messages provided." })}\n\n`);
      return res.end();
    }

    const reqStart = Date.now();
    resetDailyStatsIfNeeded();
    stats.totalRequests += 1;

    const isFirstTurn = sanitized.length === 1 && sanitized[0].role === "user";
    const firstMsg = isFirstTurn ? sanitized[0].content : "";
    const cacheKey = isFirstTurn && !containsEmailOrPhone(firstMsg) ? normalizeCacheKey(firstMsg, lang) : null;

    if (cacheKey) {
      const hit = getCachedAnswer(cacheKey);
      if (hit) {
        stats.cacheHits += 1;
        const elapsed = Date.now() - reqStart;
        stats.totalResponseMs += elapsed;
        console.log(`[chatbot] cache hit | key="${cacheKey}" | in=0 cached=0 out=0 | ${elapsed}ms`);
        res.write(`data: ${JSON.stringify({ chunk: hit })}\n\n`);
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        return res.end();
      }
    }

    if (circuitOpenUntil > Date.now()) {
      return sendFallbackForm(res, lang, "circuit_breaker");
    }

    stats.cacheMisses += 1;
    stats.modelCalls += 1;
    const systemText = cachedSystemPrompt;

    if (process.env.CHAT_SIMULATE_QUOTA_ERROR === "1") {
      const simErr = new Error("Simulated 429 RESOURCE_EXHAUSTED");
      simErr.status = 429;
      throw simErr;
    }

    const ai = new GoogleGenAI({ apiKey: process.env.CHATBOT_GOOGLE_API_KEY });
    const gemmaTool = {
      functionDeclarations: [
        {
          name: CAPTURE_LEAD_TOOL.name,
          description: CAPTURE_LEAD_TOOL.description,
          parameters: CAPTURE_LEAD_TOOL.input_schema,
        },
        {
          name: SEARCH_WEBSITE_TOOL.name,
          description: SEARCH_WEBSITE_TOOL.description,
          parameters: SEARCH_WEBSITE_TOOL.input_schema,
        },
        {
          name: SHOW_CONTACT_FORM_TOOL.name,
          description: SHOW_CONTACT_FORM_TOOL.description,
          parameters: SHOW_CONTACT_FORM_TOOL.input_schema,
        },
        {
          name: GET_CURRENT_OPENINGS_TOOL.name,
          description: GET_CURRENT_OPENINGS_TOOL.description,
          parameters: GET_CURRENT_OPENINGS_TOOL.input_schema,
        },
      ],
    };

    let contents = sanitized.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    let fullReply = "";
    let usedLeadTool = false;
    let inTok = 0;
    let cachedTok = 0;
    let outTok = 0;

    for (let iter = 0; iter < 3; iter++) {
      const stream = await ai.models.generateContentStream({
        model: CHAT_MODEL,
        contents,
        config: {
          systemInstruction: systemText,
          tools: [gemmaTool],
          maxOutputTokens: 300,
          thinkingConfig: { thinkingLevel: "MINIMAL" },
        },
      });

      const collectedParts = [];
      const functionCalls = [];

      for await (const chunk of stream) {
        if (chunk.usageMetadata) {
          inTok = chunk.usageMetadata.promptTokenCount || inTok;
          cachedTok = chunk.usageMetadata.cachedContentTokenCount || cachedTok;
          outTok = chunk.usageMetadata.candidatesTokenCount || outTok;
        }
        const parts = chunk.candidates?.[0]?.content?.parts || [];
        for (const p of parts) {
          collectedParts.push(p);
          if (p.functionCall) {
            functionCalls.push(p.functionCall);
          } else if (typeof p.text === "string" && !p.thought) {
            fullReply += p.text;
            res.write(`data: ${JSON.stringify({ chunk: p.text })}\n\n`);
          }
        }
      }

      if (functionCalls.length === 0) {
        break;
      }

      // Preserve all model parts (including thought signatures) for function call turns
      contents.push({ role: "model", parts: collectedParts });
      const responseParts = [];
      for (const fc of functionCalls) {
        if (fc.name === "capture_lead") {
          usedLeadTool = true;
          await sendLead(fc.args || {});
          responseParts.push({
            functionResponse: { name: "capture_lead", response: { result: "Lead saved." } },
          });
        } else if (fc.name === "show_contact_form") {
          usedLeadTool = true;
          res.write(`data: ${JSON.stringify({ show_form: true })}\n\n`);
          responseParts.push({
            functionResponse: {
              name: "show_contact_form",
              response: { result: "Contact form displayed to visitor." },
            },
          });
        } else if (fc.name === "get_current_openings") {
          usedLeadTool = true;
          const openingsResult = getCurrentOpenings(fc.args?.role || "");
          responseParts.push({
            functionResponse: {
              name: "get_current_openings",
              response: openingsResult,
            },
          });
        } else if (fc.name === "search_website") {
          const matches = searchWebsiteSections(fc.args?.query || "", 4);
          responseParts.push({
            functionResponse: {
              name: "search_website",
              response: {
                results: matches.length > 0 ? matches.join("\n\n---\n\n") : "No relevant website sections found.",
              },
            },
          });
        }
      }
      contents.push({ role: "user", parts: responseParts });
    }

    const elapsed = Date.now() - reqStart;
    stats.inputTokens += inTok;
    stats.cachedTokens += cachedTok;
    stats.outputTokens += outTok;
    stats.totalResponseMs += elapsed;
    console.log(`[chatbot] cache miss | in=${inTok} cached=${cachedTok} out=${outTok} | ${elapsed}ms`);

    if (cacheKey && !usedLeadTool && fullReply.trim()) {
      setCachedAnswer(cacheKey, fullReply.trim());
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    return res.end();
  } catch (err) {
    if (stats.modelCalls > 0) stats.modelCalls -= 1;
    const status = err?.status || err?.statusCode || 500;
    const msg = String(err?.message || err);
    if (status === 429 || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429")) {
      circuitOpenUntil = Date.now() + CIRCUIT_BREAKER_MS;
    }
    return sendFallbackForm(res, req.body?.lang || "en", `status=${status}`);
  }
});

app.post("/chat", chatLimiter, async (req, res) => {
  try {
    if (CHAT_PROVIDER === "anthropic" && !process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({
        reply: "Chat service is not configured yet. Please contact us at +1 (321) 355-5788.",
      });
    }
    if (CHAT_PROVIDER === "gemma" && !process.env.CHATBOT_GOOGLE_API_KEY) {
      return res.status(503).json({
        reply: "Chat service is not configured yet. Please contact us at +1 (321) 355-5788.",
      });
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const lang = typeof req.body?.lang === "string" && req.body.lang.trim() ? req.body.lang.trim() : "en";

    const sanitized = rawMessages
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-4)
      .map((m) => ({
        role: m.role,
        content: m.content.slice(0, 2000),
      }));

    if (sanitized.length === 0) {
      return res.status(400).json({ error: "No valid messages provided." });
    }

    const langInstruction = `\n\nSelected website language: ${lang}. Reply in the exact language and script the visitor types in; use the selected website language only when the message is too short to tell.`;
    const systemText = cachedSystemPrompt + langInstruction;

    const t0 = Date.now();
    const result =
      CHAT_PROVIDER === "anthropic"
        ? { reply: await runAnthropicChat(sanitized, systemText), tokens: 0 }
        : await runGemmaChat(sanitized, systemText);

    const ms = Date.now() - t0;
    console.log(`[chatbot] /chat ok | model=${CHAT_MODEL} | time=${ms}ms | tokens=${result.tokens}`);

    return res.json({
      reply: result.reply || "Thank you. Our team will be happy to assist you.",
    });
  } catch (err) {
    const status = err?.status || err?.statusCode || 500;
    console.error(`[chatbot] /chat error | status=${status} | message=${err?.message || err}`);
    if (status === 429 || String(err.message).includes("429") || String(err.message).toLowerCase().includes("quota")) {
      return res.status(429).json({
        reply: "We are receiving many messages right now. Please wait a moment and try again.",
      });
    }
    return res.status(500).json({
      reply: "Sorry, I am having trouble responding right now. Please try again or call +1 (321) 355-5788.",
    });
  }
});

if (cron.validate(SYNC_CRON)) {
  cron.schedule(SYNC_CRON, async () => {
    console.log("[chatbot] Running scheduled KB sync...");
    const ok = await runSync();
    if (ok) {
      cachedSystemPrompt = loadSystemPrompt();
      cachedAutoSections = loadAutoSections();
      console.log("[chatbot] KB reloaded after scheduled sync.");
    }
  });
}

app.listen(PORT, () => {
  const keyLoaded =
    CHAT_PROVIDER === "anthropic"
      ? Boolean(process.env.ANTHROPIC_API_KEY)
      : Boolean(process.env.CHATBOT_GOOGLE_API_KEY);
  console.log(
    `[chatbot] Server listening on http://127.0.0.1:${PORT} | provider=${CHAT_PROVIDER} | model=${CHAT_MODEL} | key_loaded=${keyLoaded ? "yes" : "no"}`
  );
});
