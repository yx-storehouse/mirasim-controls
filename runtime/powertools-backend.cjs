'use strict';

const compat = require('./compat.cjs');

const MARKER = 'mirasim-powertools:backend-v1';
const ID = '[$A-Z_a-z][$\\w]*';

function regex(pattern, flags = 'g') {
  return new RegExp(pattern.replaceAll('@ID', ID), flags);
}

function fail(code, message, detail) {
  throw new compat.CompatibilityError(code, message, detail);
}

function only(source, re, label) {
  const matches = [...source.matchAll(re)];
  if (matches.length !== 1) {
    fail('powertools-backend-anchor', `${label}: expected 1 match, found ${matches.length}`);
  }
  return matches[0];
}

function detectPowertoolsBackend(source) {
  if (typeof source !== 'string') throw new TypeError('Backend source must be a string');
  if (source.includes(MARKER)) {
    fail('already-patched', 'Existing powertools backend patch detected; use original backup');
  }

  const allowRe = /"getTrafficMeta","getTrafficStats"/g;
  const allowMatch = only(source, allowRe, 'Traffic WS allowlist anchor');

  const caseRe = regex(
    String.raw`case"getTrafficStats":this\["host"\]\["bankRunningDirectTurns"\]\((?<frame>@ID)\["filter"\]\?\.\["sessions"\]\);\{let @ID=\k<frame>\["reqId"\]&&typeof \k<frame>\["have"\]=="string"\?\k<frame>\["have"\]:void 0,@ID=await (?<traffic>@ID)\(\)\["stats"\]\(\{"userId":(?<userIdOf>@ID)\((?<client>@ID)\),`
  );
  const caseMatch = only(source, caseRe, 'Traffic WS dispatcher anchor');

  return {
    compatible: true,
    evidence: [
      { family: 'powertools-ws-allowlist', index: allowMatch.index },
      { family: 'powertools-ws-dispatcher', index: caseMatch.index, frame: caseMatch.groups.frame, client: caseMatch.groups.client },
    ],
    metadata: {
      allowIndex: allowMatch.index,
      allowText: allowMatch[0],
      caseIndex: caseMatch.index,
      caseText: caseMatch[0],
      frameVar: caseMatch.groups.frame,
      clientVar: caseMatch.groups.client,
      trafficFn: caseMatch.groups.traffic,
      userIdOfFn: caseMatch.groups.userIdOf,
    },
  };
}

function buildBackendRuntime() {
  return `
/* ${MARKER} */
var __mirasimPowertoolsRpc = (() => {
  "use strict";
  const fs = require("node:fs");
  const os = require("node:os");
  const path = require("node:path");
  const crypto = require("node:crypto");

  let DatabaseSync = null;
  try {
    ({ DatabaseSync } = require("node:sqlite"));
  } catch {}

  const SETTINGS_FILE = path.join(os.homedir(), ".mirasim-extras", "powertools-settings.json");
  const DEFAULT_SETTINGS = {
    workingBeam: { enabled: true, palette: "gemini", speed: 100 },
    composerTps: { enabled: true, tone: "semantic" },
    composerContextRing: { enabled: true },
    currency: "USD",
    fxRateCny: 7.25,
    sources: { mirasimTraffic: true, antigravityCli: true, antigravityDesktop: true },
    customPricing: {},
  };

  // USD per 1M tokens (input, output, cacheRead, cacheWrite)
  const BASELINE_PRICING = [
    { model: "gemini-4-neon", input: 3, output: 15, cacheRead: 0.15, cacheWrite: 3 },
    { model: "gemini-4-hydrogen", input: 1.5, output: 7.5, cacheRead: 0.075, cacheWrite: 1.5 },
    { model: "gemini-4-argon", input: 4, output: 20, cacheRead: 0.2, cacheWrite: 4 },
    { model: "gemini-4-carbon", input: 4, output: 20, cacheRead: 0.2, cacheWrite: 4 },
    { model: "gemini-3.1-pro", input: 2, output: 12, cacheRead: 0.2, cacheWrite: 2 },
    { model: "gemini-3-pro", input: 2, output: 12, cacheRead: 0.2, cacheWrite: 2 },
    { model: "gemini-3.8-flash", input: 0.3, output: 2.5, cacheRead: 0.03, cacheWrite: 0.3 },
    { model: "gemini-3.7-flash", input: 0.3, output: 2.5, cacheRead: 0.03, cacheWrite: 0.3 },
    { model: "gemini-3.6-flash", input: 0.3, output: 2.5, cacheRead: 0.03, cacheWrite: 0.3 },
    { model: "gemini-3.5-flash", input: 0.3, output: 2.5, cacheRead: 0.03, cacheWrite: 0.3 },
    { model: "gemini-3-flash", input: 0.3, output: 2.5, cacheRead: 0.03, cacheWrite: 0.3 },
    { model: "gemini-2.5-pro", input: 1.25, output: 10, cacheRead: 0.125, cacheWrite: 1.25 },
    { model: "gemini-2.5-flash", input: 0.15, output: 0.6, cacheRead: 0.0375, cacheWrite: 0.15 },
    { model: "claude-opus-5-5", input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
    { model: "claude-sonnet-5-5", input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
    { model: "claude-opus-4-6", input: 15, output: 75, cacheRead: 1.5, cacheWrite: 18.75 },
    { model: "claude-opus-4-5", input: 15, output: 75, cacheRead: 1.5, cacheWrite: 18.75 },
    { model: "claude-opus-4", input: 15, output: 75, cacheRead: 1.5, cacheWrite: 18.75 },
    { model: "claude-sonnet-4-6", input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
    { model: "claude-sonnet-4-5", input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
    { model: "claude-sonnet-4", input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
    { model: "claude-haiku-4-5", input: 0.8, output: 4, cacheRead: 0.08, cacheWrite: 1.0 },
    { model: "claude-haiku-3-5", input: 0.8, output: 4, cacheRead: 0.08, cacheWrite: 1.0 },
    { model: "gpt-6-astra", input: 5, output: 20, cacheRead: 0.5, cacheWrite: 5 },
    { model: "gpt-6-sol", input: 2.5, output: 10, cacheRead: 0.25, cacheWrite: 2.5 },
    { model: "gpt-6-luna", input: 1.25, output: 5, cacheRead: 0.125, cacheWrite: 1.25 },
    { model: "gpt-5.4", input: 2.5, output: 15, cacheRead: 0.25, cacheWrite: 2.5 },
    { model: "gpt-5.3-codex", input: 1.75, output: 14, cacheRead: 0.175, cacheWrite: 1.75 },
    { model: "gpt-5.2-codex", input: 1.75, output: 14, cacheRead: 0.175, cacheWrite: 1.75 },
    { model: "gpt-5.1-codex", input: 1.25, output: 10, cacheRead: 0.125, cacheWrite: 1.25 },
    { model: "gpt-5-codex", input: 1.25, output: 10, cacheRead: 0.125, cacheWrite: 1.25 },
    { model: "gpt-5", input: 1.25, output: 10, cacheRead: 0.125, cacheWrite: 1.25 },
    { model: "o3", input: 2, output: 8, cacheRead: 0.5, cacheWrite: 2 },
    { model: "o4-mini", input: 1.1, output: 4.4, cacheRead: 0.275, cacheWrite: 1.1 },
    { model: "deepseek-r1", input: 0.55, output: 2.19, cacheRead: 0.14, cacheWrite: 0.55 },
    { model: "deepseek-chat", input: 0.27, output: 1.1, cacheRead: 0.07, cacheWrite: 0.27 },
    { model: "kimi-k2", input: 0.6, output: 2.5, cacheRead: 0.15, cacheWrite: 0.6 },
    { model: "glm-5", input: 0.5, output: 2.0, cacheRead: 0.1, cacheWrite: 0.5 },
  ];

  const KNOWN_AGY_ENUMS = new Map([
    [342, "GPT-OSS 120B (Medium)"],
    [1016, "Gemini 3.1 Pro (High)"],
    [1026, "Claude Opus 4.6 (Thinking)"],
    [1035, "Claude Sonnet 4.6 (Thinking)"],
    [1071, "Gemini 3.6 Flash (High)"],
    [1132, "Gemini 3.5 Flash (High)"],
    [1298, "Gemini 3.7 Flash"],
    [1318, "Gemini 3.8 Flash"],
    [1319, "Gemini 3.8 Flash (Medium)"],
    [1320, "Gemini 3.8 Flash"],
    [1401, "Claude Opus 5.5 (Medium)"],
    [1402, "Claude Opus 5.5 (High)"],
    [1417, "Gemini 4 Argon (High)"],
    [1418, "Gemini 4 Argon (Medium)"],
    [1419, "Gemini 4 Argon (Low)"],
    [1427, "Gemini 4 Carbon (High)"],
    [1437, "Gemini 4 Carbon (Medium)"],
    [1525, "Gemini 4 Hydrogen (High)"],
    [1526, "Gemini 4 Hydrogen (Medium)"],
    [1528, "Gemini 4 Hydrogen (XHigh)"],
    [1530, "Gemini 4 Hydrogen (High)"],
    [1532, "Gemini 4 Neon (High)"],
    [1533, "Gemini 4 Neon (Medium)"],
    [1535, "Gemini 4 Neon (XHigh)"],
    [1537, "Orchestrator (Neon)"],
    [1668, "Orchestrator (Argon)"],
    [1669, "Gemini 4 Hydrogen (Orchestrator)"],
  ]);

  const MODEL_COLORS = [
    "#3B82F6", "#F97316", "#10B981", "#8B5CF6", "#EC4899",
    "#06B6D4", "#EAB308", "#EF4444", "#6366F1", "#14B8A6",
  ];

  const dbCache = new Map();
  const DB_CACHE_LIMIT = 256;
  let settingsCache = null;

  function sanitizeSettings(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const wb = src.workingBeam && typeof src.workingBeam === "object" ? src.workingBeam : {};
    const ct = src.composerTps && typeof src.composerTps === "object" ? src.composerTps : {};
    const cr = src.composerContextRing && typeof src.composerContextRing === "object" ? src.composerContextRing : {};
    const so = src.sources && typeof src.sources === "object" ? src.sources : {};
    const cp = src.customPricing && typeof src.customPricing === "object" && !Array.isArray(src.customPricing) ? src.customPricing : {};
    const palettes = new Set(["gemini", "cyan", "emerald", "sunset", "rainbow"]);
    const cleanPricing = {};
    for (const [k, v] of Object.entries(cp)) {
      const key = String(k || "").trim().toLowerCase().slice(0, 80);
      if (!key || !v || typeof v !== "object") continue;
      const inp = Number(v.input), out = Number(v.output);
      const crd = v.cacheRead == null ? 0 : Number(v.cacheRead);
      const cwr = v.cacheWrite == null ? inp : Number(v.cacheWrite);
      if ([inp, out, crd, cwr].every(n => Number.isFinite(n) && n >= 0 && n <= 10000)) {
        cleanPricing[key] = { input: inp, output: out, cacheRead: crd, cacheWrite: cwr };
      }
    }
    const speed = Number(wb.speed);
    const fx = Number(src.fxRateCny);
    return {
      workingBeam: {
        enabled: wb.enabled !== false,
        palette: palettes.has(wb.palette) ? wb.palette : "gemini",
        speed: Number.isFinite(speed) ? Math.min(200, Math.max(40, Math.round(speed))) : 100,
      },
      composerTps: {
        enabled: ct.enabled !== false,
        tone: ct.tone === "muted" ? "muted" : "semantic",
      },
      composerContextRing: {
        enabled: cr.enabled !== false,
      },
      currency: src.currency === "CNY" ? "CNY" : "USD",
      fxRateCny: Number.isFinite(fx) && fx > 0 && fx < 100 ? Number(fx.toFixed(4)) : 7.25,
      sources: {
        mirasimTraffic: so.mirasimTraffic !== false,
        antigravityCli: so.antigravityCli !== false,
        antigravityDesktop: so.antigravityDesktop !== false,
      },
      customPricing: cleanPricing,
    };
  }

  function loadSettings() {
    try {
      const st = fs.statSync(SETTINGS_FILE);
      if (settingsCache && settingsCache.mtimeMs === st.mtimeMs && settingsCache.size === st.size) {
        return settingsCache.value;
      }
      const parsed = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8"));
      const value = sanitizeSettings(parsed);
      settingsCache = { mtimeMs: st.mtimeMs, size: st.size, value };
      return value;
    } catch {
      return sanitizeSettings(DEFAULT_SETTINGS);
    }
  }

  function saveSettings(patch) {
    const current = loadSettings();
    const merged = sanitizeSettings({
      ...current,
      ...(patch && typeof patch === "object" ? patch : {}),
      workingBeam: { ...current.workingBeam, ...(patch?.workingBeam || {}) },
      composerTps: { ...current.composerTps, ...(patch?.composerTps || {}) },
      composerContextRing: { ...current.composerContextRing, ...(patch?.composerContextRing || {}) },
      sources: { ...current.sources, ...(patch?.sources || {}) },
      customPricing: patch?.customPricing !== undefined ? patch.customPricing : current.customPricing,
    });
    fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
    const tmp = SETTINGS_FILE + ".tmp-" + process.pid + "-" + crypto.randomBytes(4).toString("hex");
    try {
      fs.writeFileSync(tmp, JSON.stringify(merged, null, 2) + "\\n", "utf8");
      fs.renameSync(tmp, SETTINGS_FILE);
    } finally {
      try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
    }
    try {
      const st = fs.statSync(SETTINGS_FILE);
      settingsCache = { mtimeMs: st.mtimeMs, size: st.size, value: merged };
    } catch {
      settingsCache = null;
    }
    return merged;
  }

  // Minimal wire reader for Antigravity protobuf blobs
  function pbFields(bytes) {
    const data = Buffer.from(bytes || []);
    const result = new Map();
    let offset = 0;
    const varint = () => {
      let value = 0n;
      for (let shift = 0n; shift < 70n && offset < data.length; shift += 7n) {
        const byte = data[offset++];
        value |= BigInt(byte & 127) << shift;
        if (!(byte & 128)) return value;
      }
      throw new Error("Invalid protobuf varint");
    };
    while (offset < data.length) {
      const key = Number(varint());
      const num = key >>> 3;
      const wire = key & 7;
      if (!num) throw new Error("Invalid protobuf field");
      let value;
      if (wire === 0) value = Number(BigInt.asIntN(64, varint()));
      else if (wire === 1 || wire === 2 || wire === 5) {
        const len = wire === 2 ? Number(varint()) : wire === 1 ? 8 : 4;
        if (len < 0 || offset + len > data.length) throw new Error("Truncated protobuf");
        value = data.subarray(offset, offset + len);
        offset += len;
      } else throw new Error("Unsupported protobuf wire type");
      let list = result.get(num);
      if (!list) { list = []; result.set(num, list); }
      list.push(value);
    }
    return result;
  }
  const pbFirst = (map, num, fallback = null) => map.get(num)?.[0] ?? fallback;
  const pbNested = (map, num) => {
    const raw = pbFirst(map, num);
    if (!raw || typeof raw === "number") return new Map();
    try { return pbFields(raw); } catch { return new Map(); }
  };
  const pbString = (map, num) => {
    const raw = pbFirst(map, num);
    if (!raw || typeof raw === "number") return "";
    return Buffer.from(raw).toString("utf8");
  };
  const pbMs = bytes => {
    if (!bytes || typeof bytes === "number") return null;
    try {
      const map = pbFields(bytes);
      const sec = pbFirst(map, 1, 0);
      const ns = pbFirst(map, 2, 0);
      const ms = sec * 1000 + ns / 1e6;
      return Number.isFinite(ms) ? ms : null;
    } catch { return null; }
  };

  function canonicalModelKey(raw, role) {
    const text = String(raw || "").trim();
    if (!text) return "unknown";
    if (/orchestrator/i.test(text)) {
      if (role === "execution" && /^orchestrator\\b/i.test(text)) return "gemini-4-hydrogen";
      const cm = text.match(/claude[\\s-]*(opus|sonnet|haiku)[\\s-]*(\\d+)[.-](\\d+)/i);
      if (cm) return "claude-" + cm[1].toLowerCase() + "-" + cm[2] + "-" + cm[3];
      const gm = text.match(/gemini[\\s-]*(\\d+(?:\\.\\d+)?)[\\s-]*flash/i);
      if (gm) return "gemini-" + gm[1] + "-flash";
      if (/hydrogen/i.test(text)) return "gemini-4-hydrogen";
      if (/neon/i.test(text)) return "gemini-4-neon";
      if (/argon/i.test(text)) return "gemini-4-argon";
      if (/carbon/i.test(text)) return "gemini-4-carbon";
      return role === "execution" ? "gemini-4-hydrogen" : "gemini-4-carbon";
    }
    return text
      .toLowerCase()
      .replace(/\\([^)]*\\)/g, "")
      .replace(/\\[[^\\]]*\\]/g, "")
      .replace(/^models\\//, "")
      .trim()
      .replace(/\\s+/g, "-")
      .replace(/(claude-(?:opus|sonnet|haiku)-\\d+)\\.(\\d+)/, "$1-$2")
      .replace(/-\\d{8}$/, "");
  }

  function resolvePriceRate(modelKey, settings) {
    const custom = settings?.customPricing || {};
    if (custom[modelKey]) return custom[modelKey];
    let bestCustom = null, bestCustomLen = 0;
    for (const [k, v] of Object.entries(custom)) {
      if ((modelKey === k || modelKey.startsWith(k + "-") || modelKey.startsWith(k)) && k.length > bestCustomLen) {
        bestCustom = v; bestCustomLen = k.length;
      }
    }
    if (bestCustom) return bestCustom;
    let best = null, bestLen = 0;
    for (const r of BASELINE_PRICING) {
      if (modelKey === r.model) return r;
      if ((modelKey.startsWith(r.model + "-") || modelKey.includes(r.model)) && r.model.length > bestLen) {
        best = r; bestLen = r.model.length;
      }
    }
    return best;
  }

  function computeCostUsd(ev, settings) {
    if (typeof ev.rawCostUsd === "number" && Number.isFinite(ev.rawCostUsd) && ev.rawCostUsd >= 0) {
      return { costUsd: ev.rawCostUsd, priced: true };
    }
    const rate = resolvePriceRate(ev.model, settings);
    if (!rate) return { costUsd: 0, priced: false };
    const inp = Math.max(0, ev.inputTokens || 0);
    const out = Math.max(0, ev.outputTokens || 0);
    const cr = Math.max(0, ev.cacheReadTokens || 0);
    const cw = Math.max(0, ev.cacheWriteTokens || 0);
    const usd = (inp * rate.input + out * rate.output + cr * (rate.cacheRead ?? 0) + cw * (rate.cacheWrite ?? rate.input)) / 1e6;
    return { costUsd: Number.isFinite(usd) ? usd : 0, priced: true };
  }

  function resolveSpeed(outputTokens, ttftMs, streamingMs, durationMs) {
    const outTok = Number.isFinite(outputTokens) && outputTokens > 0 ? outputTokens : 0;
    const totalMs = Number.isFinite(durationMs) && durationMs > 0
      ? durationMs
      : (Number.isFinite(ttftMs) && Number.isFinite(streamingMs) ? ttftMs + streamingMs : null);
    const bufferedTail = Boolean(
      Number.isFinite(streamingMs) && streamingMs > 0 && Number.isFinite(totalMs) && totalMs > 0 &&
      outTok >= 150 && streamingMs < 1500 && totalMs >= 3000 && (outTok * 1000 / streamingMs) > 600
    );
    const streamed = Boolean(Number.isFinite(streamingMs) && streamingMs >= 500 && outTok >= 20 && !bufferedTail);
    const tpsMs = streamed ? streamingMs : totalMs;
    const tps = outTok > 0 && Number.isFinite(tpsMs) && tpsMs > 0 ? Number((outTok * 1000 / tpsMs).toFixed(1)) : null;
    return { durationMs: totalMs, tpsDurationMs: tpsMs, tps, streamed };
  }

  function decodeAgyGeneration(bytes) {
    const gen = pbFields(bytes);
    const chat = pbNested(gen, 1);
    const planner = pbNested(gen, 3);
    const planExec = pbNested(planner, 60);
    const usage = pbNested(chat, 4);
    const start = pbNested(chat, 9);
    const ctx = pbNested(start, 10);
    const modelEnum = pbFirst(chat, 3, 0) || null;
    const execEnum = pbFirst(planExec, 1, 0) || null;
    const stepIndices = (gen.get(2) || []).flatMap(v => {
      if (typeof v === "number") return [v];
      const out = []; let idx = 0, shift = 0;
      for (const b of v) {
        idx |= (b & 127) << shift;
        if (b & 128) shift += 7;
        else { out.push(idx); idx = 0; shift = 0; }
      }
      return out;
    });
    let requestId = "";
    for (const b of chat.get(20) || []) {
      try {
        const entry = pbFields(b);
        if (pbString(entry, 1) === "request_id") { requestId = pbString(entry, 2); break; }
      } catch {}
    }
    const retryErrors = [];
    for (const b of chat.get(17) || []) {
      try {
        const msg = pbString(pbFields(b), 3);
        if (msg) retryErrors.push(msg);
      } catch {}
    }
    const maxCtx = pbFirst(ctx, 4, 0);
    const usedCtx = pbFirst(ctx, 1, 0);
    return {
      executionId: pbString(gen, 4),
      error: pbString(gen, 5),
      stepIndices,
      modelName: pbString(chat, 21) || pbString(chat, 19) || KNOWN_AGY_ENUMS.get(modelEnum) || "",
      modelEnum,
      role: execEnum ? (modelEnum === execEnum ? "execution" : "planner") : "",
      inputTokens: Math.max(0, pbFirst(usage, 2, 0) || 0),
      cacheReadTokens: Math.max(0, pbFirst(usage, 5, 0) || 0),
      outputTokens: Math.max(0, pbFirst(usage, 3, 0) || 0),
      thinkingTokens: Math.max(0, pbFirst(usage, 9, 0) || 0),
      requestId,
      retries: Math.max(0, pbFirst(chat, 14, 0) || 0),
      retryErrors,
      ttftMs: pbMs(pbFirst(chat, 11)),
      streamingMs: pbMs(pbFirst(chat, 12)),
      context: maxCtx > 0 ? { usedTokens: Math.max(0, usedCtx || 0), maxTokens: maxCtx } : null,
    };
  }

  function readAgyDb(dbPath, conversationId, sourceTag) {
    if (!DatabaseSync || !fs.existsSync(dbPath)) return null;
    const stamp = [dbPath, dbPath + "-wal"].map(p => {
      try { const s = fs.statSync(p); return s.mtimeMs + ":" + s.size; } catch { return ""; }
    }).join("|");
    const cached = dbCache.get(dbPath);
    if (cached && cached.stamp === stamp) {
      dbCache.delete(dbPath);
      dbCache.set(dbPath, cached);
      return cached.value;
    }
    let db = null;
    try {
      db = new DatabaseSync(dbPath, { readOnly: true });
      db.exec("PRAGMA query_only=ON; PRAGMA busy_timeout=500;");
      const gens = [];
      const coveredSteps = new Set();
      const coveredIds = new Set();
      for (const row of db.prepare("SELECT idx, data FROM gen_metadata ORDER BY idx").all()) {
        try {
          const g = { index: row.idx, ...decodeAgyGeneration(row.data) };
          gens.push(g);
          for (const si of g.stepIndices) coveredSteps.add(si);
          if (g.requestId) coveredIds.add(g.requestId);
        } catch {}
      }
      const times = new Map();
      const checkpointEvents = [];
      let hasStepType = false;
      try {
        const cols = db.prepare("PRAGMA table_info(steps)").all().map(c => c.name);
        hasStepType = cols.includes("step_type");
      } catch {}
      const sql = hasStepType ? "SELECT idx, step_type, metadata FROM steps ORDER BY idx" : "SELECT idx, metadata FROM steps ORDER BY idx";
      for (const row of db.prepare(sql).all()) {
        try {
          const f = pbFields(row.metadata);
          const createdMs = pbMs(pbFirst(f, 1));
          const finishedMs = pbMs(pbFirst(f, 7));
          const completedMs = pbMs(pbFirst(f, 8));
          const startedMs = pbMs(pbFirst(f, 32));
          times.set(row.idx, { createdMs, finishedMs, completedMs, startedMs });
          if (hasStepType && row.step_type === 23 && !coveredSteps.has(row.idx)) {
            const u9 = f.has(9) ? pbNested(f, 9) : null;
            const hasU9 = Boolean(u9 && u9.size && (pbFirst(u9, 2, 0) > 0 || pbFirst(u9, 3, 0) > 0 || pbFirst(u9, 5, 0) > 0));
            const usage = hasU9 ? u9 : pbNested(pbNested(f, 28), 2);
            if (usage && usage.size) {
              const inTok = Math.max(0, pbFirst(usage, 2, 0) || 0);
              const outTok = Math.max(0, pbFirst(usage, 3, 0) || 0);
              const crTok = Math.max(0, pbFirst(usage, 5, 0) || 0);
              const reqId = pbString(usage, 7) || pbString(usage, 11) || pbString(f, 35) || "";
              if ((inTok > 0 || outTok > 0 || crTok > 0) && (!reqId || !coveredIds.has(reqId))) {
                const mEnum = pbFirst(usage, 1, 0) || null;
                const ts = Number.isFinite(createdMs) ? createdMs : (Number.isFinite(startedMs) ? startedMs : (Number.isFinite(completedMs) ? completedMs : null));
                const endMs = Number.isFinite(completedMs) ? completedMs : finishedMs;
                const dur = Number.isFinite(ts) && Number.isFinite(endMs) && endMs >= ts ? endMs - ts : null;
                if (reqId) coveredIds.add(reqId);
                checkpointEvents.push({
                  id: reqId || ("cp:" + conversationId + ":" + row.idx),
                  ts,
                  agent: "antigravity",
                  source: sourceTag,
                  sessionId: conversationId,
                  rawModel: KNOWN_AGY_ENUMS.get(mEnum) || "gemini-4-hydrogen",
                  model: canonicalModelKey(KNOWN_AGY_ENUMS.get(mEnum) || "gemini-4-hydrogen", ""),
                  role: "checkpoint",
                  ok: true,
                  status: 200,
                  error: "",
                  retries: 0,
                  retryErrors: [],
                  inputTokens: inTok,
                  cacheReadTokens: crTok,
                  cacheWriteTokens: 0,
                  outputTokens: outTok,
                  reasoningTokens: Math.max(0, pbFirst(usage, 9, 0) || 0),
                  totalTokens: inTok + crTok + outTok,
                  ttftMs: null,
                  streamingMs: null,
                  durationMs: dur,
                  tps: outTok > 0 && dur > 0 ? Number((outTok * 1000 / dur).toFixed(1)) : null,
                  tpsDurationMs: dur,
                  rawCostUsd: null,
                  context: null,
                });
              }
            }
          }
        } catch {}
      }
      let fallbackMs = null;
      try { fallbackMs = fs.statSync(dbPath).mtimeMs; } catch {}
      const events = [];
      let latestContext = null;
      for (const g of gens) {
        if (!g.modelName && !g.error && g.outputTokens <= 0 && g.inputTokens <= 0 && g.cacheReadTokens <= 0) continue;
        if (g.context && g.context.maxTokens > 0) latestContext = g.context;
        const stepTimes = g.stepIndices.map(si => times.get(si)).filter(Boolean);
        const created = stepTimes.map(t => t.createdMs).filter(Number.isFinite);
        const ts = created.length ? Math.min(...created) : fallbackMs;
        const spd = resolveSpeed(g.outputTokens, g.ttftMs, g.streamingMs, null);
        const model = canonicalModelKey(g.modelName, g.role);
        events.push({
          id: g.requestId || (conversationId + ":" + g.executionId + ":" + g.index),
          ts,
          agent: "antigravity",
          source: sourceTag,
          sessionId: conversationId,
          rawModel: g.modelName || model,
          model,
          role: g.role || "",
          ok: !g.error,
          status: g.error ? 500 : 200,
          error: g.error || "",
          retries: g.retries || 0,
          retryErrors: g.retryErrors || [],
          inputTokens: g.inputTokens,
          cacheReadTokens: g.cacheReadTokens,
          cacheWriteTokens: 0,
          outputTokens: g.outputTokens,
          reasoningTokens: g.thinkingTokens || 0,
          totalTokens: g.inputTokens + g.cacheReadTokens + g.outputTokens,
          ttftMs: g.ttftMs,
          streamingMs: g.streamingMs,
          durationMs: spd.durationMs,
          tps: spd.tps,
          tpsDurationMs: spd.tpsDurationMs,
          rawCostUsd: null,
          context: g.context,
        });
      }
      for (const ce of checkpointEvents) events.push(ce);
      const value = { conversationId, source: sourceTag, events, latestContext, mtimeMs: fallbackMs || 0 };
      dbCache.delete(dbPath);
      if (dbCache.size >= DB_CACHE_LIMIT) dbCache.delete(dbCache.keys().next().value);
      dbCache.set(dbPath, { stamp, value });
      return value;
    } catch {
      return null;
    } finally {
      try { db?.close(); } catch {}
    }
  }

  function agyRoots(settings) {
    const out = [];
    const gem = path.join(os.homedir(), ".gemini");
    if (settings.sources.antigravityCli) out.push({ dir: path.join(gem, "antigravity-cli"), tag: "antigravity-cli" });
    if (settings.sources.antigravityDesktop) out.push({ dir: path.join(gem, "antigravity"), tag: "antigravity-desktop" });
    return out;
  }

  function scanAgyEvents(settings, fromMs, toMs) {
    if (!DatabaseSync) return [];
    const seenIds = new Set();
    const out = [];
    for (const root of agyRoots(settings)) {
      const convDir = path.join(root.dir, "conversations");
      if (!fs.existsSync(convDir)) continue;
      let entries;
      try { entries = fs.readdirSync(convDir, { withFileTypes: true }); } catch { continue; }
      for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith(".db")) continue;
        const dbPath = path.join(convDir, entry.name);
        // Fast skip files untouched long before fromMs
        if (fromMs > 0) {
          try {
            const st = fs.statSync(dbPath);
            let walMtime = 0;
            try { walMtime = fs.statSync(dbPath + "-wal").mtimeMs; } catch {}
            if (Math.max(st.mtimeMs, walMtime) < fromMs - 3600e3) continue;
          } catch { continue; }
        }
        const convId = entry.name.slice(0, -3);
        const parsed = readAgyDb(dbPath, convId, root.tag);
        if (!parsed) continue;
        for (const ev of parsed.events) {
          if (!Number.isFinite(ev.ts)) continue;
          if (fromMs > 0 && ev.ts < fromMs) continue;
          if (toMs > 0 && ev.ts > toMs) continue;
          if (ev.id && seenIds.has(ev.id)) continue;
          if (ev.id) seenIds.add(ev.id);
          out.push(ev);
        }
      }
    }
    return out;
  }

  async function scanTrafficEvents(deps, userId, fromMs, toMs, sessionFilter) {
    if (!deps?.traffic) return [];
    const rows = [];
    let cursor = 0;
    const maxPages = sessionFilter ? 2 : 12;
    for (let page = 0; page < maxPages; page++) {
      let res;
      try {
        res = await deps.traffic()["calls"]({
          userId,
          fromMs: fromMs > 0 ? fromMs : 0,
          toMs: toMs > 0 ? toMs : Date.now() + 60000,
          ...(sessionFilter ? { filter: { sessions: [sessionFilter] } } : {}),
          cursor,
          limit: 500,
        });
      } catch { break; }
      const batch = Array.isArray(res?.rows) ? res.rows : [];
      for (const r of batch) rows.push(r);
      if (res?.nextCursor == null || batch.length === 0) break;
      cursor = res.nextCursor;
    }
    return rows.map((r, i) => {
      const inp = Math.max(0, Number(r.input) || 0);
      const out = Math.max(0, Number(r.output) || 0);
      const cr = Math.max(0, Number(r.cacheRead) || 0);
      const cw = Math.max(0, Number(r.cacheWrite) || 0);
      const dur = Number.isFinite(r.durationMs) && r.durationMs > 0 ? r.durationMs : null;
      const status = Number.isFinite(r.status) ? r.status : 0;
      const ok = r.usage !== "failed" && (status === 0 || (status >= 200 && status < 400));
      const rawModel = String(r.model || r.modelAsked || "").trim();
      const model = canonicalModelKey(rawModel, "");
      const tps = out > 0 && dur != null && dur > 0 ? Number((out * 1000 / dur).toFixed(1)) : null;
      return {
        id: r.callId || r.id || ("tr:" + r.ts + ":" + i),
        ts: Number(r.ts) || 0,
        agent: String(r.agent || "unknown").toLowerCase(),
        source: "mirasim-traffic",
        sessionId: String(r.sessionId || ""),
        rawModel: rawModel || model,
        model,
        role: "",
        ok,
        status,
        error: ok ? "" : (r.error || ("HTTP " + (status || "error"))),
        retries: 0,
        retryErrors: [],
        inputTokens: inp,
        cacheReadTokens: cr,
        cacheWriteTokens: cw,
        outputTokens: out,
        reasoningTokens: Math.max(0, Number(r.reasoning) || 0),
        totalTokens: inp + cr + cw + out,
        ttftMs: null,
        streamingMs: null,
        durationMs: dur,
        tps,
        tpsDurationMs: dur,
        rawCostUsd: typeof r.costUsd === "number" && Number.isFinite(r.costUsd) ? r.costUsd : null,
        leg: r.leg || "",
        provider: r.provider || "",
      };
    });
  }

  async function collectAllEvents(server, client, deps, settings, fromMs, toMs) {
    const agyEvents = scanAgyEvents(settings, fromMs, toMs);
    let trafficEvents = [];
    if (settings.sources.mirasimTraffic) {
      try { server?.["host"]?.["bankRunningDirectTurns"]?.(); } catch {}
      const userId = deps?.userIdOf ? deps.userIdOf(client) : undefined;
      trafficEvents = await scanTrafficEvents(deps, userId, fromMs, toMs, null);
    }
    const agySigs = new Set(agyEvents.map(e => Math.floor((e.ts || 0) / 5000) + "|" + e.model + "|" + e.outputTokens));
    const merged = [...agyEvents];
    for (const te of trafficEvents) {
      if (te.agent === "antigravity" && agySigs.has(Math.floor((te.ts || 0) / 5000) + "|" + te.model + "|" + te.outputTokens)) {
        continue;
      }
      merged.push(te);
    }
    for (const ev of merged) {
      const c = computeCostUsd(ev, settings);
      ev.costUsd = c.costUsd;
      ev.priced = c.priced;
    }
    merged.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    return merged;
  }

  function detectWeeklyResetMs() {
    const candidates = [
      path.join(os.homedir(), ".gemini", "antigravity", "plugin_data", "agy-powertools", "quota-samples.json"),
      path.join(os.homedir(), ".gemini", "antigravity-cli", "plugin_data", "agy-powertools", "quota-samples.json"),
      path.join(os.homedir(), ".gemini", "config", "plugins", "agy-powertools", "data", "quota-samples.json"),
    ];
    const now = Date.now();
    let bestReset = null;
    for (const file of candidates) {
      try {
        if (!fs.existsSync(file)) continue;
        const arr = JSON.parse(fs.readFileSync(file, "utf8"));
        if (!Array.isArray(arr)) continue;
        for (let i = arr.length - 1; i >= 0; i--) {
          const r = Number(arr[i]?.resetTimeMs);
          if (Number.isFinite(r) && r > now && r <= now + 8 * 86400e3) {
            if (bestReset === null || r > bestReset) bestReset = r;
            break;
          }
        }
      } catch {}
    }
    return bestReset;
  }

  function resolveWindow(range) {
    const now = Date.now();
    if (range === "24h") return { range: "24h", fromMs: now - 24 * 3600e3, toMs: now, resetAtMs: null };
    if (range === "7d") return { range: "7d", fromMs: now - 7 * 86400e3, toMs: now, resetAtMs: null };
    if (range === "30d") return { range: "30d", fromMs: now - 30 * 86400e3, toMs: now, resetAtMs: null };
    if (range === "all") return { range: "all", fromMs: 0, toMs: now, resetAtMs: null };
    const resetAtMs = detectWeeklyResetMs();
    if (resetAtMs != null) {
      return { range: "week_window", fromMs: resetAtMs - 7 * 86400e3, toMs: now, resetAtMs };
    }
    const fromMs = now - 7 * 86400e3;
    return { range: "week_window", fromMs, toMs: now, resetAtMs: null };
  }

  function formatSuccessRate(ok, calls) {
    if (calls <= 0) return 100;
    if (ok >= calls) return 100;
    return Math.min(99.9, Number((ok * 100 / calls).toFixed(1)));
  }

  function buildOverview(events, win, agentFilter, settings) {
    const agentCounts = new Map();
    for (const ev of events) {
      const a = ev.agent || "unknown";
      agentCounts.set(a, (agentCounts.get(a) || 0) + 1);
    }
    const filtered = agentFilter && agentFilter !== "all"
      ? events.filter(e => e.agent === agentFilter)
      : events;

    let success = 0, errors = 0, retries = 0;
    let inputTokens = 0, outputTokens = 0, cacheReadTokens = 0, cacheWriteTokens = 0, totalTokens = 0;
    let costUsd = 0, pricedCalls = 0;
    let tpsOutSum = 0, tpsMsSum = 0, peakTps = 0;

    for (const ev of filtered) {
      if (ev.ok) success++; else errors++;
      retries += ev.retries || 0;
      inputTokens += ev.inputTokens || 0;
      outputTokens += ev.outputTokens || 0;
      cacheReadTokens += ev.cacheReadTokens || 0;
      cacheWriteTokens += ev.cacheWriteTokens || 0;
      totalTokens += ev.totalTokens || 0;
      if (ev.priced) { pricedCalls++; costUsd += ev.costUsd || 0; }
      if (ev.tps != null && ev.tps > 0 && ev.outputTokens >= 20 && ev.tpsDurationMs > 0) {
        tpsOutSum += ev.outputTokens;
        tpsMsSum += ev.tpsDurationMs;
        if (ev.tps > peakTps && ev.tps < 5000) peakTps = ev.tps;
      }
    }

    const totalRequests = filtered.length;
    const promptTotal = inputTokens + cacheReadTokens + cacheWriteTokens;
    const cacheHitRate = promptTotal > 0 ? Number((cacheReadTokens * 100 / promptTotal).toFixed(1)) : 0;
    const avgCostUsd = pricedCalls > 0 ? costUsd / pricedCalls : 0;
    const avgTps = tpsMsSum > 0 ? Number((tpsOutSum * 1000 / tpsMsSum).toFixed(1)) : null;

    // Effective span for sparklines / heatmap / health timeline
    let effFrom = win.fromMs;
    const effTo = win.toMs;
    if (effFrom <= 0) {
      let minTs = effTo - 7 * 86400e3;
      for (const ev of filtered) if (ev.ts > 0 && ev.ts < minTs) minTs = ev.ts;
      effFrom = minTs;
    }
    const span = Math.max(3600e3, effTo - effFrom);

    // 1. Sparklines (28 buckets)
    const sparkN = 28;
    const sparkReq = new Array(sparkN).fill(0);
    const sparkTok = new Array(sparkN).fill(0);
    const sparkCost = new Array(sparkN).fill(0);
    for (const ev of filtered) {
      const idx = Math.min(sparkN - 1, Math.max(0, Math.floor(((ev.ts - effFrom) / span) * sparkN)));
      sparkReq[idx] += 1;
      sparkTok[idx] += ev.totalTokens || 0;
      sparkCost[idx] += ev.costUsd || 0;
    }

    // 2. Heatmap (7 rows x 32 cols = 224 cells)
    const hmRows = 7, hmCols = 32, hmTotal = hmRows * hmCols;
    const cellSpan = span / hmTotal;
    const hmCells = Array.from({ length: hmTotal }, (_, i) => ({
      startMs: Math.round(effFrom + i * cellSpan),
      endMs: Math.round(effFrom + (i + 1) * cellSpan),
      tokens: 0, requests: 0, costUsd: 0,
    }));
    for (const ev of filtered) {
      const idx = Math.min(hmTotal - 1, Math.max(0, Math.floor(((ev.ts - effFrom) / span) * hmTotal)));
      hmCells[idx].tokens += ev.totalTokens || 0;
      hmCells[idx].requests += 1;
      hmCells[idx].costUsd += ev.costUsd || 0;
    }
    let maxTok = 0, maxReq = 0, maxCost = 0;
    for (const c of hmCells) {
      if (c.tokens > maxTok) maxTok = c.tokens;
      if (c.requests > maxReq) maxReq = c.requests;
      if (c.costUsd > maxCost) maxCost = c.costUsd;
    }

    // 3. Model Health Timeline (top 8 models, 28 slots each)
    const byModel = new Map();
    for (const ev of filtered) {
      const key = ev.model || "unknown";
      let entry = byModel.get(key);
      if (!entry) {
        entry = { model: key, agent: ev.agent, calls: 0, ok: 0, errors: 0, retries: 0, tokens: 0, costUsd: 0, slots: Array.from({ length: 28 }, (_, i) => ({ startMs: Math.round(effFrom + (i * span) / 28), endMs: Math.round(effFrom + ((i + 1) * span) / 28), ok: 0, err: 0, retries: 0 })) };
        byModel.set(key, entry);
      }
      entry.calls++;
      if (ev.ok) entry.ok++; else entry.errors++;
      entry.retries += ev.retries || 0;
      entry.tokens += ev.totalTokens || 0;
      entry.costUsd += ev.costUsd || 0;
      const sIdx = Math.min(27, Math.max(0, Math.floor(((ev.ts - effFrom) / span) * 28)));
      if (ev.ok) entry.slots[sIdx].ok++; else entry.slots[sIdx].err++;
      entry.slots[sIdx].retries += ev.retries || 0;
    }
    const modelList = [...byModel.values()].sort((a, b) => b.tokens - a.tokens || b.calls - a.calls);
    const modelHealth = modelList.slice(0, 8).map(m => ({
      model: m.model,
      agent: m.agent,
      calls: m.calls,
      errors: m.errors,
      successRate: formatSuccessRate(m.ok, m.calls),
      slots: m.slots.map(s => ({
        ...s,
        status: s.ok === 0 && s.err === 0 ? "empty" : s.err > 0 ? (s.ok === 0 ? "err" : "warn") : "ok",
      })),
    }));

    // 4. Distribution (Token & Cost Donut charts)
    const distribution = modelList.map((m, idx) => ({
      model: m.model,
      agent: m.agent,
      calls: m.calls,
      tokens: m.tokens,
      tokenPct: totalTokens > 0 ? Number((m.tokens * 100 / totalTokens).toFixed(1)) : 0,
      costUsd: m.costUsd,
      costPct: costUsd > 0 ? Number((m.costUsd * 100 / costUsd).toFixed(1)) : 0,
      color: MODEL_COLORS[idx % MODEL_COLORS.length],
    }));

    const agents = [
      { id: "all", count: events.length },
      ...[...agentCounts.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, count })),
    ];

    return {
      window: { ...win, effFromMs: effFrom, effToMs: effTo },
      currency: settings.currency,
      fxRateCny: settings.fxRateCny,
      summary: {
        requests: totalRequests,
        success,
        errors,
        retries,
        overallSuccessRate: formatSuccessRate(success, totalRequests),
        totalTokens,
        inputTokens,
        outputTokens,
        cacheReadTokens,
        cacheWriteTokens,
        cacheHitRate,
        costUsd,
        avgCostUsd,
        pricedCalls,
        totalCalls: totalRequests,
        avgTps,
        peakTps: peakTps > 0 ? Number(peakTps.toFixed(1)) : null,
      },
      sparklines: { requests: sparkReq, tokens: sparkTok, cost: sparkCost },
      heatmap: { rows: hmRows, cols: hmCols, maxTok, maxReq, maxCost, cells: hmCells },
      modelHealth,
      distribution,
      agents,
    };
  }

  function extractRawSessionId(sessionKey) {
    const raw = String(sessionKey || "").trim();
    if (!raw) return "";
    const idx = raw.indexOf(":");
    return idx >= 0 ? raw.slice(idx + 1).trim() : raw;
  }

  function findAgyDbForSession(sessionId, settings) {
    const safe = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(sessionId);
    const roots = agyRoots(settings);
    if (safe) {
      for (const root of roots) {
        const direct = path.join(root.dir, "conversations", sessionId + ".db");
        if (fs.existsSync(direct)) return { dbPath: direct, convId: sessionId, tag: root.tag };
      }
    }
    return null;
  }

  async function buildSessionLive(server, client, deps, params, settings) {
    const sessionKey = String(params?.sessionKey || "");
    const agent = String(params?.agent || "").toLowerCase();
    let rawId = extractRawSessionId(sessionKey);
    try {
      const sessObj = server?.["host"]?.["getSession"]?.(sessionKey);
      if (sessObj?.nativeSessionId && typeof sessObj.nativeSessionId === "string") {
        rawId = sessObj.nativeSessionId;
      }
    } catch {}
    const now = Date.now();
    let events = [];
    let latestContext = null;
    let inFlight = null;

    try {
      const liveCalls = server?.["host"]?.["inFlightModelCalls"]?.() || [];
      const hit = liveCalls.find(c => c && rawId && (c.sessionId === rawId || String(c.sessionKey || "").endsWith(rawId)));
      if (hit) {
        inFlight = {
          model: canonicalModelKey(hit.model || "", ""),
          elapsedMs: hit.startedAt ? Math.max(0, now - hit.startedAt) : null,
        };
      }
    } catch {}

    if (agent === "antigravity") {
      const found = findAgyDbForSession(rawId, settings);
      if (found) {
        const parsed = readAgyDb(found.dbPath, found.convId, found.tag);
        if (parsed) {
          events = parsed.events.map(ev => {
            const c = computeCostUsd(ev, settings);
            return { ...ev, costUsd: c.costUsd, priced: c.priced };
          });
          latestContext = parsed.latestContext;
        }
      }
    }

    if (!events.length && rawId && settings.sources.mirasimTraffic) {
      try { server?.["host"]?.["bankRunningDirectTurns"]?.([rawId]); } catch {}
      const userId = deps?.userIdOf ? deps.userIdOf(client) : undefined;
      const rows = await scanTrafficEvents(deps, userId, now - 30 * 86400e3, now + 60000, rawId);
      events = rows.map(ev => {
        const c = computeCostUsd(ev, settings);
        return { ...ev, costUsd: c.costUsd, priced: c.priced };
      });
    }

    events.sort((a, b) => (a.ts || 0) - (b.ts || 0));
    const mainEvents = events.filter(e => e.role !== "checkpoint");
    const lastWithTps = [...mainEvents].reverse().find(e => e.tps != null && e.tps > 0);
    let tpsOut = 0, tpsMs = 0, peakTps = 0, ttftSum = 0, ttftCount = 0;
    let totalIn = 0, totalOut = 0, totalCache = 0, totalCost = 0, errCount = 0;
    for (const ev of events) {
      totalIn += ev.inputTokens || 0;
      totalOut += ev.outputTokens || 0;
      totalCache += ev.cacheReadTokens || 0;
      totalCost += ev.costUsd || 0;
      if (!ev.ok) errCount++;
      if (ev.role !== "checkpoint" && ev.tps != null && ev.tps > 0 && ev.outputTokens >= 20 && ev.tpsDurationMs > 0) {
        tpsOut += ev.outputTokens;
        tpsMs += ev.tpsDurationMs;
        if (ev.tps > peakTps && ev.tps < 5000) peakTps = ev.tps;
      }
      if (ev.ttftMs != null && ev.ttftMs > 0) { ttftSum += ev.ttftMs; ttftCount++; }
    }
    const lastEv = mainEvents[mainEvents.length - 1] || events[events.length - 1] || null;
    const promptTot = totalIn + totalCache;
    return {
      sessionKey,
      agent,
      tps: lastWithTps?.tps ?? null,
      avgTps: tpsMs > 0 ? Number((tpsOut * 1000 / tpsMs).toFixed(1)) : null,
      peakTps: peakTps > 0 ? Number(peakTps.toFixed(1)) : null,
      avgTtftMs: ttftCount > 0 ? Math.round(ttftSum / ttftCount) : null,
      latestOutputTokens: lastEv?.outputTokens ?? null,
      totalOutputTokens: totalOut,
      totalInputTokens: totalIn,
      totalCacheReadTokens: totalCache,
      cacheHitRate: promptTot > 0 ? Number((totalCache * 100 / promptTot).toFixed(1)) : null,
      requestCount: events.length,
      errorCount: errCount,
      totalCostUsd: totalCost,
      model: lastEv?.model || inFlight?.model || null,
      context: latestContext ? {
        usedTokens: latestContext.usedTokens,
        maxTokens: latestContext.maxTokens,
        percent: latestContext.maxTokens > 0 ? Number((latestContext.usedTokens * 100 / latestContext.maxTokens).toFixed(1)) : null,
      } : null,
      inFlight,
      currency: settings.currency,
      fxRateCny: settings.fxRateCny,
    };
  }

  return function handlePowertoolsRpc(server, client, frame, deps) {
    const reqId = frame?.reqId || null;
    const action = String(frame?.action || "");
    const params = frame?.params && typeof frame.params === "object" ? frame.params : {};
    const reply = (ok, data, error) => {
      try {
        client["client"]["send"]({
          type: "powertoolsReply",
          ...(reqId ? { reqId } : {}),
          action,
          ok,
          ...(ok ? { data } : { error: String(error || "powertools error") }),
        });
      } catch {}
    };

    (async () => {
      const settings = loadSettings();
      if (action === "getSettings") {
        return reply(true, { settings, baselinePricing: BASELINE_PRICING });
      }
      if (action === "saveSettings") {
        const saved = saveSettings(params.settings || params);
        return reply(true, { settings: saved, baselinePricing: BASELINE_PRICING });
      }
      if (action === "sessionLive") {
        const live = await buildSessionLive(server, client, deps, params, settings);
        return reply(true, live);
      }
      if (action === "overview") {
        const win = resolveWindow(params.range || "week_window");
        const events = await collectAllEvents(server, client, deps, settings, win.fromMs, win.toMs);
        return reply(true, buildOverview(events, win, params.agentFilter || "all", settings));
      }
      if (action === "events") {
        const win = resolveWindow(params.range || "week_window");
        const all = await collectAllEvents(server, client, deps, settings, win.fromMs, win.toMs);
        const models = [...new Set(all.map(e => e.model).filter(Boolean))].sort();
        const q = String(params.search || "").trim().toLowerCase();
        const filtered = all.filter(ev => {
          if (params.kind === "errors" && ev.ok && !(ev.retries > 0)) return false;
          if (params.agentFilter && params.agentFilter !== "all" && ev.agent !== params.agentFilter) return false;
          if (params.modelFilter && params.modelFilter !== "all" && ev.model !== params.modelFilter) return false;
          if (q) {
            const hay = (ev.model + " " + ev.agent + " " + ev.error + " " + ev.sessionId + " " + (ev.retryErrors || []).join(" ")).toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        const pageSize = Math.min(100, Math.max(10, Number(params.pageSize) || 30));
        const page = Math.max(1, Number(params.page) || 1);
        const start = (page - 1) * pageSize;
        return reply(true, {
          rows: filtered.slice(start, start + pageSize),
          total: filtered.length,
          page,
          pageSize,
          totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
          models,
          currency: settings.currency,
          fxRateCny: settings.fxRateCny,
        });
      }
      if (action === "quota") {
        const win = resolveWindow("week_window");
        const events = await collectAllEvents(server, client, deps, settings, win.fromMs, win.toMs);
        const ov = buildOverview(events, win, "all", settings);
        let nativeUsage = null;
        try {
          if (typeof server?.["host"]?.["getUsage"] === "function") {
            nativeUsage = await server["host"]["getUsage"]();
          }
        } catch {}
        return reply(true, {
          window: ov.window,
          summary: ov.summary,
          distribution: ov.distribution,
          agents: ov.agents,
          nativeUsage,
          currency: settings.currency,
          fxRateCny: settings.fxRateCny,
        });
      }
      return reply(false, null, "Unknown powertools action: " + action);
    })().catch(err => reply(false, null, err?.message || String(err)));
  };
})();
`;
}

function patchPowertoolsBackend(source) {
  const detected = detectPowertoolsBackend(source);
  const m = detected.metadata;
  const allowReplacement = `"getTrafficMeta","getTrafficStats","powertoolsRpc"`;
  const rpcCase = `case"powertoolsRpc":{__mirasimPowertoolsRpc(this,${m.clientVar},${m.frameVar},{"traffic":${m.trafficFn},"userIdOf":${m.userIdOfFn}});break}`;

  // Apply replacements from higher offset to lower offset so indices remain valid.
  const ops = [
    { start: m.allowIndex, end: m.allowIndex + m.allowText.length, text: allowReplacement },
    { start: m.caseIndex, end: m.caseIndex + m.caseText.length, text: rpcCase + m.caseText },
  ].sort((a, b) => b.start - a.start);

  let out = source;
  for (const op of ops) {
    out = out.slice(0, op.start) + op.text + out.slice(op.end);
  }
  out = out + '\n' + buildBackendRuntime() + '\n';

  return {
    source: out,
    evidence: detected.evidence,
    metadata: m,
    changes: [
      'Register powertoolsRpc in Mirasim WebSocket frame allowlist and dispatcher',
      'Add unified Mirasim Traffic Ledger + Antigravity SQLite telemetry, TPS, pricing, heatmap, health timeline, and persistent Powertools settings engine',
    ],
  };
}

module.exports = {
  MARKER,
  detectPowertoolsBackend,
  patchPowertoolsBackend,
  buildBackendRuntime,
};
