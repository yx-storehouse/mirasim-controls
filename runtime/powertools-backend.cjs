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
    workingBeam: { enabled: true, palette: "gemini", speed: 100, awaitingGlow: true },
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
    "#3B69CF", "#C86B2D", "#16A34A", "#8B5CF6", "#E11D48",
    "#0891B2", "#CA8A04", "#DC2626", "#6366F1", "#14B8A6",
  ];

  const dbCache = new Map();
  const transcriptCache = new Map();
  const sessionRecordCache = new Map();
  const bankTurnAt = new Map();
  const bankTurnPhase = new Map();
  const sessionLiveInflight = new Map();
  const DB_CACHE_LIMIT = 256;
  const WAL_CACHE_TTL_MS = 2000;
  const BANK_COOLDOWN_MS = 8000;
  const yieldEventLoop = () => (typeof setImmediate === "function" ? new Promise(r => setImmediate(r)) : Promise.resolve());
  let lastAllBankAt = 0;
  let settingsCache = null;

  function sanitizeSettings(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const wb = src.workingBeam && typeof src.workingBeam === "object" ? src.workingBeam : {};
    const ct = src.composerTps && typeof src.composerTps === "object" ? src.composerTps : {};
    const cr = src.composerContextRing && typeof src.composerContextRing === "object" ? src.composerContextRing : {};
    const so = src.sources && typeof src.sources === "object" ? src.sources : {};
    const cp = src.customPricing && typeof src.customPricing === "object" && !Array.isArray(src.customPricing) ? src.customPricing : {};
    const legacyPaletteMap = { cyan: "aurora", emerald: "aurora", sunset: "colorful", rainbow: "colorful" };
    const palettes = new Set(["gemini", "aurora", "colorful", "neon", "accent"]);
    const rawPal = legacyPaletteMap[wb.palette] || wb.palette;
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
        palette: palettes.has(rawPal) ? rawPal : "gemini",
        speed: Number.isFinite(speed) ? Math.min(200, Math.max(40, Math.round(speed))) : 100,
        awaitingGlow: wb.awaitingGlow !== false,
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

  function isAuxiliaryEvent(r) {
    return Boolean(r && (r.role === "checkpoint" || r.role === "compaction" || r.kind === "checkpoint" || r.kind === "compaction"));
  }

  function isBufferedTailFlush(outputTokens, streamingMs, durationMs) {
    return Boolean(
      Number.isFinite(durationMs) && durationMs > 0 &&
      Number.isFinite(streamingMs) && streamingMs != null &&
      streamingMs < 1500 &&
      (streamingMs / durationMs) < 0.06 &&
      outputTokens >= 500
    );
  }

  function summarizeAverageSpeed(rows) {
    const stream = { output: 0, duration: 0 };
    const whole = { output: 0, duration: 0 };
    for (const r of rows || []) {
      if (!r || isAuxiliaryEvent(r)) continue;
      const outTok = Number(r.outputTokens) || 0;
      if (outTok < 20) continue;
      const fullDur = Number.isFinite(r.durationMs) && r.durationMs > 0
        ? r.durationMs
        : (Number.isFinite(r.ttftMs) && Number.isFinite(r.streamingMs) ? r.ttftMs + r.streamingMs : null);
      const bufferedTail = Boolean(r.streamed) && isBufferedTailFlush(outTok, r.streamingMs, fullDur);
      const isStream = Boolean(r.streamed) && !bufferedTail;
      const dur = bufferedTail
        ? fullDur
        : (Number.isFinite(r.tpsDurationMs) && r.tpsDurationMs > 0
            ? r.tpsDurationMs
            : (isStream && Number.isFinite(r.streamingMs) && r.streamingMs > 0 ? r.streamingMs : fullDur));
      if (!(dur > 0)) continue;
      const tps = outTok * 1000 / dur;
      if (!Number.isFinite(tps) || tps <= 0 || tps >= 5000) continue;
      const bucket = isStream ? stream : whole;
      bucket.output += outTok;
      bucket.duration += dur;
    }
    const chosen = stream.duration > 0 ? stream : whole;
    return {
      output: chosen.output,
      duration: chosen.duration,
      mode: stream.duration > 0 ? "stream" : (whole.duration > 0 ? "whole" : null),
      avgTps: chosen.duration > 0 ? Number((chosen.output * 1000 / chosen.duration).toFixed(1)) : null,
    };
  }

  function robustPeakTps(rows) {
    if (!Array.isArray(rows) || !rows.length) return null;
    const valid = [];
    for (const r of rows) {
      if (!r || isAuxiliaryEvent(r)) continue;
      if (!(r.tps > 0) || !Number.isFinite(r.tps) || r.tps >= 5000) continue;
      if (!((r.outputTokens || 0) >= 20 && (r.tpsDurationMs || 0) > 0)) continue;
      const fullDur = Number.isFinite(r.durationMs) && r.durationMs > 0
        ? r.durationMs
        : (Number.isFinite(r.ttftMs) && Number.isFinite(r.streamingMs) ? r.ttftMs + r.streamingMs : null);
      const wholeTps = Number.isFinite(r.wholeTps) && r.wholeTps > 0
        ? r.wholeTps
        : (fullDur > 0 ? Number(((r.outputTokens || 0) * 1000 / fullDur).toFixed(1)) : null);
      valid.push({ tps: r.tps, wholeTps, out: r.outputTokens || 0, streamMs: r.streamingMs || 0, streamed: Boolean(r.streamed) });
    }
    if (!valid.length) return null;
    const sustainedStream = valid.filter(v => v.streamed && v.out >= 100 && v.streamMs >= 3000);
    const sustained = valid.filter(v => v.out >= 100 && (v.streamed ? v.streamMs >= 3000 : true));
    const streamPool = valid.filter(v => v.streamed);
    const pool = sustainedStream.length >= 1
      ? sustainedStream
      : (sustained.length >= 3 ? sustained : (streamPool.length ? streamPool : valid));
    const sorted = pool.map(v => v.tps).sort((a, b) => a - b);
    if (sorted.length >= 5) {
      const quantile = p => {
        const pos = (sorted.length - 1) * p;
        const lo = Math.floor(pos), hi = Math.ceil(pos);
        return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
      };
      const q1 = quantile(0.25);
      const q3 = quantile(0.75);
      const fence = Math.max(q3 + 1.5 * Math.max(0, q3 - q1), q3 * 1.25);
      const accepted = pool.filter(v => v.tps <= fence || (v.wholeTps != null && v.wholeTps >= v.tps * 0.5));
      if (accepted.length) return Number(Math.max(...accepted.map(v => v.tps)).toFixed(1));
    }
    return Number(sorted[sorted.length - 1].toFixed(1));
  }

  function resolveSpeed(outputTokens, ttftMs, streamingMs, durationMs) {
    const outTok = Number.isFinite(outputTokens) && outputTokens > 0 ? outputTokens : 0;
    const totalMs = Number.isFinite(durationMs) && durationMs > 0
      ? durationMs
      : (Number.isFinite(ttftMs) && Number.isFinite(streamingMs) ? ttftMs + streamingMs : null);
    const bufferedTail = isBufferedTailFlush(outTok, streamingMs, totalMs);
    const streamed = Boolean(Number.isFinite(streamingMs) && streamingMs >= 500 && outTok >= 20 && !bufferedTail);
    const tpsMs = streamed ? streamingMs : totalMs;
    const tps = outTok > 0 && Number.isFinite(tpsMs) && tpsMs > 0 ? Number((outTok * 1000 / tpsMs).toFixed(1)) : null;
    const wholeTps = outTok > 0 && Number.isFinite(totalMs) && totalMs > 0 ? Number((outTok * 1000 / totalMs).toFixed(1)) : null;
    return { durationMs: totalMs, tpsDurationMs: tpsMs, tps, wholeTps, streamed };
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

  function parseWorkspaceUri(uri) {
    const raw = String(uri || "").trim();
    if (!raw) return null;
    let p = raw;
    if (/^file:\\/\\//i.test(p)) {
      p = p.replace(/^file:\\/\\//i, "");
      if (/^localhost\\//i.test(p)) p = p.slice("localhost".length);
    } else if (/^vscode-remote:\\/\\//i.test(p)) {
      p = p.replace(/^vscode-remote:\\/\\/[^/]*/, "");
    }
    try { p = decodeURIComponent(p); } catch {}
    p = p.replace(/\\\\/g, "/");
    if (/^\\/[a-zA-Z]:(?:\\/|$)/.test(p)) p = p.slice(1);
    if (p.length > 1) p = p.replace(/\\/+$/, "");
    if (!p) return null;
    const segments = p.split("/").filter(Boolean);
    const name = segments[segments.length - 1] || p;
    return { id: p.toLowerCase(), name, path: p };
  }

  function decodeWorkspaceMetadata(bytes) {
    if (!bytes || !bytes.length) return null;
    try {
      const root = pbFields(bytes);
      for (const buf of root.get(1) || []) {
        if (!buf || typeof buf === "number" || !buf.length) continue;
        try {
          const w = pbFields(buf);
          const parsed = parseWorkspaceUri(pbString(w, 1) || pbString(w, 2));
          if (parsed) return parsed;
        } catch {}
      }
    } catch {}
    return null;
  }

  function mergeIntervalsMs(intervals) {
    if (!intervals || !intervals.length) return 0;
    const sorted = intervals
      .filter(it => Number.isFinite(it[0]) && Number.isFinite(it[1]) && it[1] > it[0])
      .sort((a, b) => a[0] - b[0]);
    if (!sorted.length) return 0;
    let total = 0;
    let [curS, curE] = sorted[0];
    for (let i = 1; i < sorted.length; i++) {
      const [s, e] = sorted[i];
      if (s <= curE) curE = Math.max(curE, e);
      else { total += curE - curS; curS = s; curE = e; }
    }
    total += curE - curS;
    return Math.round(total);
  }

  function readAgyTranscriptSummary(rootDir, conversationId, stepTimes) {
    const file = path.join(rootDir, "brain", conversationId, ".system_generated", "logs", "transcript.jsonl");
    if (!fs.existsSync(file)) return null;
    let st;
    try { st = fs.statSync(file); } catch { return null; }
    const stamp = st.mtimeMs + ":" + st.size;
    const cached = transcriptCache.get(file);
    if (cached && cached.stamp === stamp) return cached.value;
    try {
      const raw = fs.readFileSync(file, "utf8");
      const lines = raw.split("\\n");
      let turns = 0, steps = 0, toolCalls = 0, title = "";
      const toolIntervals = [];
      for (const line of lines) {
        if (!line || line[0] !== "{") continue;
        let obj;
        try { obj = JSON.parse(line); } catch { continue; }
        const tp = obj.type || "";
        if (tp === "USER_INPUT") {
          if (/^Error: The stream was interrupted/i.test(obj.content || "")) continue;
          turns++;
          if (!title && typeof obj.content === "string") {
            const m = obj.content.match(/<USER_REQUEST>([\\s\\S]*?)<\\/USER_REQUEST>/);
            const txt = (m ? m[1] : obj.content).trim().split("\\n")[0];
            if (txt) title = txt.slice(0, 72);
          }
          continue;
        }
        steps++;
        if (Array.isArray(obj.tool_calls) && obj.tool_calls.length) {
          toolCalls += obj.tool_calls.length;
        }
        const isToolStep = /TOOL|COMMAND|VIEW_FILE|WRITE|EDIT|SEARCH|GREP|FIND|LIST_DIR|BROWSER|MCP/i.test(tp) && tp !== "PLANNER_RESPONSE";
        if (isToolStep) {
          if (!(Array.isArray(obj.tool_calls) && obj.tool_calls.length)) toolCalls++;
          const tm = stepTimes?.get(obj.step_index);
          const sMs = tm?.startedMs ?? tm?.createdMs ?? null;
          const eMs = tm?.completedMs ?? tm?.finishedMs ?? null;
          if (Number.isFinite(sMs) && Number.isFinite(eMs) && eMs > sMs && (eMs - sMs) < 3600e3) {
            toolIntervals.push([sMs, eMs]);
          }
        }
      }
      const value = { turns, steps, toolCalls, toolTimeMs: mergeIntervalsMs(toolIntervals), title };
      transcriptCache.delete(file);
      if (transcriptCache.size >= 128) transcriptCache.delete(transcriptCache.keys().next().value);
      transcriptCache.set(file, { stamp, value });
      return value;
    } catch {
      return null;
    }
  }

  function readAgyDb(dbPath, conversationId, sourceTag, opts) {
    if (!DatabaseSync || !fs.existsSync(dbPath)) return null;
    const force = Boolean(opts && opts.force);
    const walPath = dbPath + "-wal";
    const hasWal = fs.existsSync(walPath);
    const stamp = [dbPath, walPath].map(p => {
      try { const s = fs.statSync(p); return s.mtimeMs + ":" + s.size; } catch { return ""; }
    }).join("|");
    const cached = dbCache.get(dbPath);
    if (!force && cached && cached.stamp === stamp) {
      // On Windows NTFS, open -wal handles can report stale mtime/size; expire WAL-backed entries quickly.
      if (!hasWal || (Date.now() - (cached.readAt || 0)) < WAL_CACHE_TTL_MS) {
        dbCache.delete(dbPath);
        dbCache.set(dbPath, cached);
        return cached.value;
      }
    }
    let db = null;
    try {
      db = new DatabaseSync(dbPath, { readOnly: true });
      db.exec("PRAGMA query_only=ON; PRAGMA busy_timeout=500;");
      let workspace = null;
      try {
        const metaRow = db.prepare("SELECT data FROM trajectory_metadata_blob WHERE id = 'main'").get();
        if (metaRow?.data) workspace = decodeWorkspaceMetadata(metaRow.data);
      } catch {}
      const projectId = workspace?.id || "__unassigned__";
      const projectName = workspace?.name || "未归属项目";
      const projectPath = workspace?.path || "";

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
      const genModelsByStep = [];
      for (const g of gens) {
        const resolved = g.modelName || KNOWN_AGY_ENUMS.get(g.modelEnum);
        if (!resolved) continue;
        const maxStep = Array.isArray(g.stepIndices) && g.stepIndices.length ? Math.max(...g.stepIndices) : -1;
        genModelsByStep.push({ step: maxStep, genIndex: g.index, modelEnum: g.modelEnum || null, modelName: resolved });
      }
      const resolvePrecedingModel = (stepIdx, modelEnum) => {
        let best = null, matchingEnum = null;
        const later = (a, b) => !b || a.step > b.step || (a.step === b.step && a.genIndex > b.genIndex);
        for (const item of genModelsByStep) {
          if (item.step < 0 || item.step >= stepIdx) continue;
          if (later(item, best)) best = item;
          if (modelEnum && item.modelEnum === modelEnum && later(item, matchingEnum)) matchingEnum = item;
        }
        return matchingEnum?.modelName || KNOWN_AGY_ENUMS.get(modelEnum) || best?.modelName || "unknown";
      };
      const times = new Map();
      const checkpointEvents = [];
      let hasStepType = false;
      try {
        const cols = db.prepare("PRAGMA table_info(steps)").all().map(c => c.name);
        hasStepType = cols.includes("step_type");
      } catch {}
      const sql = hasStepType ? "SELECT idx, step_type, metadata FROM steps ORDER BY idx" : "SELECT idx, metadata FROM steps ORDER BY idx";
      let stepCount = 0;
      const stepToolIntervals = [];
      for (const row of db.prepare(sql).all()) {
        stepCount++;
        try {
          const f = pbFields(row.metadata);
          const createdMs = pbMs(pbFirst(f, 1));
          const finishedMs = pbMs(pbFirst(f, 7));
          const completedMs = pbMs(pbFirst(f, 8));
          const startedMs = pbMs(pbFirst(f, 32));
          times.set(row.idx, { createdMs, finishedMs, completedMs, startedMs, stepType: hasStepType ? row.step_type : null });
          if (hasStepType && row.step_type !== 1 && row.step_type !== 14 && row.step_type !== 23) {
            const sMs = startedMs ?? createdMs;
            const eMs = completedMs ?? finishedMs;
            if (Number.isFinite(sMs) && Number.isFinite(eMs) && eMs > sMs && (eMs - sMs) < 3600e3) {
              stepToolIntervals.push([sMs, eMs]);
            }
          }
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
                const cpRawModel = resolvePrecedingModel(row.idx, mEnum);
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
                  projectId,
                  projectName,
                  projectPath,
                  rawModel: cpRawModel,
                  model: canonicalModelKey(cpRawModel, ""),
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
                  wholeTps: outTok > 0 && dur > 0 ? Number((outTok * 1000 / dur).toFixed(1)) : null,
                  tpsDurationMs: dur,
                  streamed: false,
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
          projectId,
          projectName,
          projectPath,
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
          wholeTps: spd.wholeTps,
          tpsDurationMs: spd.tpsDurationMs,
          streamed: spd.streamed,
          rawCostUsd: null,
          context: g.context,
        });
      }
      for (const ce of checkpointEvents) events.push(ce);
      const value = {
        conversationId,
        source: sourceTag,
        workspace,
        projectId,
        projectName,
        projectPath,
        stepCount,
        times,
        fallbackToolTimeMs: mergeIntervalsMs(stepToolIntervals),
        events,
        latestContext,
        mtimeMs: fallbackMs || 0,
      };
      dbCache.delete(dbPath);
      if (dbCache.size >= DB_CACHE_LIMIT) dbCache.delete(dbCache.keys().next().value);
      dbCache.set(dbPath, { stamp, readAt: Date.now(), value });
      return value;
    } catch {
      return null;
    } finally {
      try { db?.close(); } catch {}
    }
  }

  function mirasimHomeDir() {
    const envHome = String(process.env.MIRASIM_HOME || "").trim();
    return envHome || path.join(os.homedir(), ".mirasim");
  }

  function agyRoots(settings) {
    const out = [];
    const seen = new Set();
    const pushRoot = (dir, tag) => {
      if (!dir) return;
      const norm = path.resolve(dir);
      if (seen.has(norm)) return;
      seen.add(norm);
      out.push({ dir: norm, tag });
    };
    const gem = path.join(os.homedir(), ".gemini");
    if (settings.sources.antigravityCli) {
      const envDir = String(process.env.ANTIGRAVITY_APP_DATA_DIR || "").trim();
      if (envDir) pushRoot(envDir, "antigravity-cli");
      pushRoot(path.join(gem, "antigravity-cli"), "antigravity-cli");
    }
    if (settings.sources.antigravityDesktop) {
      pushRoot(path.join(gem, "antigravity"), "antigravity-desktop");
    }
    return out;
  }

  function readMirasimRecordNativeId(agentName, mirasimId) {
    if (!agentName || !mirasimId) return null;
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(agentName) || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(mirasimId)) return null;
    const recPath = path.join(mirasimHomeDir(), "sessions", agentName, mirasimId, "record.json");
    try {
      const st = fs.statSync(recPath);
      const stamp = st.mtimeMs + ":" + st.size;
      const cached = sessionRecordCache.get(recPath);
      if (cached && cached.stamp === stamp) return cached.nativeId;
      const parsed = JSON.parse(fs.readFileSync(recPath, "utf8"));
      const nativeId = typeof parsed?.nativeSessionId === "string" && parsed.nativeSessionId.trim()
        ? parsed.nativeSessionId.trim()
        : null;
      sessionRecordCache.set(recPath, { stamp, nativeId });
      return nativeId;
    } catch {
      return null;
    }
  }

  function buildAgySessionIdMap(server) {
    const map = new Map();
    try {
      const snaps = server?.["host"]?.["snapByKey"];
      if (snaps && typeof snaps.entries === "function") {
        for (const [k, wrap] of snaps.entries()) {
          if (typeof k !== "string" || !k.startsWith("antigravity:")) continue;
          const sid = k.slice("antigravity:".length).trim();
          const snap = wrap?.["snap"] || wrap || null;
          const nid = typeof snap?.["sessionId"] === "string" ? snap["sessionId"].trim() : "";
          if (sid && nid) map.set(sid, nid);
        }
      }
    } catch {}
    try {
      const dir = path.join(mirasimHomeDir(), "sessions", "antigravity");
      if (fs.existsSync(dir)) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (!entry.isDirectory()) continue;
          const sid = entry.name;
          if (map.has(sid)) continue;
          const nid = readMirasimRecordNativeId("antigravity", sid);
          if (nid) map.set(sid, nid);
        }
      }
    } catch {}
    return map;
  }

  async function scanAgyEvents(settings, fromMs, toMs) {
    if (!DatabaseSync) return { events: [], cliDbIds: new Set() };
    const seenIds = new Set();
    const cliDbIds = new Set();
    const out = [];
    let scanned = 0;
    for (const root of agyRoots(settings)) {
      const convDir = path.join(root.dir, "conversations");
      if (!fs.existsSync(convDir)) continue;
      let entries;
      try { entries = fs.readdirSync(convDir, { withFileTypes: true }); } catch { continue; }
      for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith(".db")) continue;
        if ((++scanned & 7) === 0) await yieldEventLoop();
        const dbPath = path.join(convDir, entry.name);
        const convId = entry.name.slice(0, -3);
        if (root.tag === "antigravity-cli") cliDbIds.add(convId);
        // Fast skip files untouched long before fromMs (never fast-skip WAL-backed active DBs on Windows NTFS)
        const hasWal = fs.existsSync(dbPath + "-wal");
        if (fromMs > 0 && !hasWal) {
          try {
            const st = fs.statSync(dbPath);
            if (st.mtimeMs < fromMs - 3600e3) continue;
          } catch { continue; }
        }
        const parsed = readAgyDb(dbPath, convId, root.tag, { force: false });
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
    return { events: out, cliDbIds };
  }

  async function scanTrafficEvents(deps, userId, fromMs, toMs, sessionFilter) {
    if (!deps?.traffic) return [];
    const rows = [];
    let cursor = 0;
    const maxPages = sessionFilter ? 2 : 12;
    const exactFromMs = fromMs > 0 ? fromMs : 0;
    // Quantize fromMs so Mirasim's N6r range cache hits across repeated sessionLive/overview polls
    // instead of missing on every millisecond Date.now() shift.
    const bucketMs = sessionFilter ? 86400e3 : 60e3;
    const queryFromMs = exactFromMs > 0 ? Math.floor(exactFromMs / bucketMs) * bucketMs : 0;
    for (let page = 0; page < maxPages; page++) {
      let res;
      try {
        res = await deps.traffic()["calls"]({
          userId,
          fromMs: queryFromMs,
          toMs: toMs > 0 ? toMs : Date.now() + 60000,
          ...(sessionFilter ? { filter: { sessions: [sessionFilter] } } : {}),
          cursor,
          limit: 500,
        });
      } catch { break; }
      const batch = Array.isArray(res?.rows) ? res.rows : [];
      for (const r of batch) {
        const rTs = Number(r?.ts) || 0;
        if (exactFromMs > 0 && rTs > 0 && rTs < exactFromMs) continue;
        rows.push(r);
      }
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
      const wsRaw = String(r.workspace || r.cwd || r.repo || "").trim();
      const wsParsed = wsRaw ? parseWorkspaceUri(wsRaw) : null;
      const wsLabel = String(r.workspaceLabel || "").trim();
      const projectName = wsLabel || wsParsed?.name || "未归属项目";
      const projectPath = wsParsed?.path || wsRaw || "";
      const projectId = (wsParsed?.id || wsLabel.toLowerCase() || "__unassigned__");
      return {
        id: r.callId || r.id || ("tr:" + r.ts + ":" + i),
        ts: Number(r.ts) || 0,
        agent: String(r.agent || "unknown").toLowerCase(),
        source: "mirasim-traffic",
        sessionId: String(r.sessionId || ""),
        projectId,
        projectName,
        projectPath,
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
        wholeTps: tps,
        tpsDurationMs: dur,
        streamed: false,
        turnTotal: Boolean(r.turnTotal),
        rawCostUsd: typeof r.costUsd === "number" && Number.isFinite(r.costUsd) ? r.costUsd : null,
        leg: r.leg || "",
        provider: r.provider || "",
      };
    });
  }

  async function collectAllEvents(server, client, deps, settings, fromMs, toMs) {
    const agyScan = await scanAgyEvents(settings, fromMs, toMs);
    const agyEvents = agyScan.events;
    const cliDbIds = agyScan.cliDbIds;
    let trafficEvents = [];
    if (settings.sources.mirasimTraffic) {
      const nowMs = Date.now();
      if (nowMs - lastAllBankAt >= 5000) {
        lastAllBankAt = nowMs;
        try { server?.["host"]?.["bankRunningDirectTurns"]?.(); } catch {}
      }
      const userId = deps?.userIdOf ? deps.userIdOf(client) : undefined;
      trafficEvents = await scanTrafficEvents(deps, userId, fromMs, toMs, null);
    }
    const agySessionMap = settings.sources.antigravityCli ? buildAgySessionIdMap(server) : new Map();
    const agySigs = new Set(agyEvents.map(e => Math.floor((e.ts || 0) / 5000) + "|" + e.model + "|" + e.outputTokens));
    const cliEvents = agyEvents.filter(e => e.source === "antigravity-cli");
    const isCoveredByCliDb = te => {
      if (!settings.sources.antigravityCli || !DatabaseSync) return false;
      const sid = te.sessionId || "";
      if (sid && cliDbIds.has(sid)) return true;
      const mappedNative = sid ? agySessionMap.get(sid) : null;
      if (mappedNative && cliDbIds.has(mappedNative)) return true;
      // Fallback for deleted Mirasim sessions whose record.json is gone while the CLI SQLite DB remains
      if (te.turnTotal && cliEvents.length > 0 && Number.isFinite(te.ts) && te.ts > 0) {
        const lookbackMs = te.durationMs != null && te.durationMs > 0
          ? Math.max(te.durationMs, 120000) + 90000
          : 690000;
        const winStart = te.ts - lookbackMs;
        const winEnd = te.ts + 90000;
        for (const ce of cliEvents) {
          if (!Number.isFinite(ce.ts) || ce.ts < winStart || ce.ts > winEnd) continue;
          if (te.model && ce.model && te.model === ce.model) return true;
          if (te.projectId && te.projectId !== "__unassigned__" && ce.projectId === te.projectId) return true;
        }
      }
      return false;
    };
    const merged = [...agyEvents];
    for (const te of trafficEvents) {
      if (te.agent === "antigravity") {
        if (isCoveredByCliDb(te)) continue;
        if (agySigs.has(Math.floor((te.ts || 0) / 5000) + "|" + te.model + "|" + te.outputTokens)) continue;
      }
      merged.push(te);
    }
    for (const ev of merged) {
      const c = computeCostUsd(ev, settings);
      ev.costUsd = c.costUsd;
      ev.priced = c.priced;
      const promptTot = (ev.inputTokens || 0) + (ev.cacheReadTokens || 0) + (ev.cacheWriteTokens || 0);
      ev.cacheHitRate = promptTot > 0 ? Number(((ev.cacheReadTokens || 0) * 100 / promptTot).toFixed(1)) : null;
      ev.cacheDrop = Boolean(promptTot >= 30000 && ev.cacheHitRate != null && ev.cacheHitRate < 20 && (ev.inputTokens || 0) >= 25000);
      ev.displayModel = ev.rawModel || ev.model || "unknown";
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

  function buildOverview(events, win, agentFilter, settings, modelFilter) {
    const agentCounts = new Map();
    for (const ev of events) {
      const a = ev.agent || "unknown";
      agentCounts.set(a, (agentCounts.get(a) || 0) + 1);
    }
    const agentFiltered = agentFilter && agentFilter !== "all"
      ? events.filter(e => e.agent === agentFilter)
      : events;
    const filtered = modelFilter && modelFilter !== "all"
      ? agentFiltered.filter(e => e.model === modelFilter)
      : agentFiltered;

    let success = 0, errors = 0, retries = 0;
    let inputTokens = 0, outputTokens = 0, cacheReadTokens = 0, cacheWriteTokens = 0, totalTokens = 0;
    let costUsd = 0, pricedCalls = 0;
    let peakTps = 0;

    for (const ev of filtered) {
      if (ev.ok) success++; else errors++;
      retries += ev.retries || 0;
      inputTokens += ev.inputTokens || 0;
      outputTokens += ev.outputTokens || 0;
      cacheReadTokens += ev.cacheReadTokens || 0;
      cacheWriteTokens += ev.cacheWriteTokens || 0;
      totalTokens += ev.totalTokens || 0;
      if (ev.priced) { pricedCalls++; costUsd += ev.costUsd || 0; }
      if (!isAuxiliaryEvent(ev) && ev.tps != null && ev.tps > 0 && ev.outputTokens >= 20 && ev.tpsDurationMs > 0) {
        if (ev.tps > peakTps && ev.tps < 5000) peakTps = ev.tps;
      }
    }

    const totalRequests = filtered.length;
    const promptTotal = inputTokens + cacheReadTokens + cacheWriteTokens;
    const cacheHitRate = promptTotal > 0 ? Number((cacheReadTokens * 100 / promptTotal).toFixed(1)) : 0;
    const avgCostUsd = pricedCalls > 0 ? costUsd / pricedCalls : 0;
    const avgTps = summarizeAverageSpeed(filtered).avgTps;
    const robustPeak = robustPeakTps(filtered);

    // Effective span for sparklines / heatmap / health timeline / projects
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

    // 2. Heatmap (7 rows x 53 cols = 371 cells, column-major matching agy-powertools)
    const hmRows = 7, hmCols = 53, hmTotal = hmRows * hmCols;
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

    // 3. Model Health Timeline & Rich Model Stats Table (32 slots each)
    const healthSlotsN = 32;
    const byModel = new Map();
    for (const ev of filtered) {
      const key = ev.model || "unknown";
      let entry = byModel.get(key);
      if (!entry) {
        entry = {
          model: key,
          agent: ev.agent,
          calls: 0,
          ok: 0,
          errors: 0,
          retries: 0,
          tokens: 0,
          inputTokens: 0,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
          outputTokens: 0,
          costUsd: 0,
          pricedCalls: 0,
          ttftSum: 0,
          ttftCount: 0,
          peakTps: 0,
          evRows: [],
          slots: Array.from({ length: healthSlotsN }, (_, i) => ({
            startMs: Math.round(effFrom + (i * span) / healthSlotsN),
            endMs: Math.round(effFrom + ((i + 1) * span) / healthSlotsN),
            ok: 0, err: 0, retries: 0,
          })),
        };
        byModel.set(key, entry);
      }
      entry.calls++;
      if (ev.ok) entry.ok++; else entry.errors++;
      entry.retries += ev.retries || 0;
      entry.tokens += ev.totalTokens || 0;
      entry.inputTokens += ev.inputTokens || 0;
      entry.cacheReadTokens += ev.cacheReadTokens || 0;
      entry.cacheWriteTokens += ev.cacheWriteTokens || 0;
      entry.outputTokens += ev.outputTokens || 0;
      if (ev.priced) { entry.pricedCalls++; entry.costUsd += ev.costUsd || 0; }
      if (ev.ttftMs != null && ev.ttftMs > 0) { entry.ttftSum += ev.ttftMs; entry.ttftCount++; }
      if (!isAuxiliaryEvent(ev) && ev.tps != null && ev.tps > 0 && ev.outputTokens >= 20 && ev.tpsDurationMs > 0) {
        if (ev.tps > entry.peakTps && ev.tps < 5000) entry.peakTps = ev.tps;
      }
      entry.evRows.push(ev);
      const sIdx = Math.min(healthSlotsN - 1, Math.max(0, Math.floor(((ev.ts - effFrom) / span) * healthSlotsN)));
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
        status: s.ok === 0 && s.err === 0 ? "empty" : s.err > 0 ? "err" : "ok",
      })),
    }));

    // 4. Distribution (Token & Cost Donut charts) & Model Stats Table
    const distribution = modelList.map((m, idx) => ({
      model: m.model,
      agent: m.agent,
      calls: m.calls,
      tokens: m.tokens,
      tokenPct: totalTokens > 0 ? Number((m.tokens * 100 / totalTokens).toFixed(1)) : 0,
      costUsd: m.costUsd,
      priced: m.pricedCalls > 0,
      costPct: costUsd > 0 ? Number((m.costUsd * 100 / costUsd).toFixed(1)) : 0,
      color: MODEL_COLORS[idx % MODEL_COLORS.length],
    }));

    const modelStats = modelList.map((m, idx) => {
      const mPrompt = m.inputTokens + m.cacheReadTokens + m.cacheWriteTokens;
      return {
        model: m.model,
        agent: m.agent,
        calls: m.calls,
        ok: m.ok,
        errors: m.errors,
        tokens: m.tokens,
        cacheHitRate: mPrompt > 0 ? Number((m.cacheReadTokens * 100 / mPrompt).toFixed(1)) : null,
        costUsd: m.costUsd,
        priced: m.pricedCalls > 0,
        avgTtftMs: m.ttftCount > 0 ? Math.round(m.ttftSum / m.ttftCount) : null,
        avgTps: summarizeAverageSpeed(m.evRows).avgTps,
        peakTps: robustPeakTps(m.evRows) ?? (m.peakTps > 0 ? Number(m.peakTps.toFixed(1)) : null),
        color: MODEL_COLORS[idx % MODEL_COLORS.length],
      };
    });

    // 5. Project Usage Breakdown (28-bucket mini heatmap per project)
    const projBucketsN = 28;
    const byProject = new Map();
    for (const ev of filtered) {
      const pid = ev.projectId || "__unassigned__";
      let p = byProject.get(pid);
      if (!p) {
        p = {
          id: pid,
          name: ev.projectName || "未归属项目",
          path: ev.projectPath || "",
          requests: 0,
          sessions: new Set(),
          tokens: 0,
          inputTokens: 0,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
          outputTokens: 0,
          costUsd: 0,
          pricedCalls: 0,
          buckets: Array.from({ length: projBucketsN }, (_, i) => ({
            startMs: Math.round(effFrom + (i * span) / projBucketsN),
            endMs: Math.round(effFrom + ((i + 1) * span) / projBucketsN),
            tokens: 0, requests: 0, costUsd: 0,
          })),
        };
        byProject.set(pid, p);
      }
      p.requests++;
      if (ev.sessionId) p.sessions.add(ev.sessionId);
      p.tokens += ev.totalTokens || 0;
      p.inputTokens += ev.inputTokens || 0;
      p.cacheReadTokens += ev.cacheReadTokens || 0;
      p.cacheWriteTokens += ev.cacheWriteTokens || 0;
      p.outputTokens += ev.outputTokens || 0;
      if (ev.priced) { p.pricedCalls++; p.costUsd += ev.costUsd || 0; }
      const bIdx = Math.min(projBucketsN - 1, Math.max(0, Math.floor(((ev.ts - effFrom) / span) * projBucketsN)));
      p.buckets[bIdx].tokens += ev.totalTokens || 0;
      p.buckets[bIdx].requests += 1;
      p.buckets[bIdx].costUsd += ev.costUsd || 0;
    }
    const projectList = [...byProject.values()].sort((a, b) => b.tokens - a.tokens || b.requests - a.requests);
    const projects = projectList.map((p, idx) => {
      const pPrompt = p.inputTokens + p.cacheReadTokens + p.cacheWriteTokens;
      return {
        id: p.id,
        name: p.name,
        path: p.path,
        requests: p.requests,
        conversations: p.sessions.size,
        tokens: p.tokens,
        tokenPct: totalTokens > 0 ? Number((p.tokens * 100 / totalTokens).toFixed(1)) : 0,
        requestPct: totalRequests > 0 ? Number((p.requests * 100 / totalRequests).toFixed(1)) : 0,
        costUsd: p.costUsd,
        priced: p.pricedCalls > 0,
        costPct: costUsd > 0 ? Number((p.costUsd * 100 / costUsd).toFixed(1)) : 0,
        cacheHitRate: pPrompt > 0 ? Number((p.cacheReadTokens * 100 / pPrompt).toFixed(1)) : null,
        color: MODEL_COLORS[idx % MODEL_COLORS.length],
        buckets: p.buckets,
      };
    });

    const agents = [
      { id: "all", count: events.length },
      ...[...agentCounts.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, count })),
    ];

    return {
      window: { ...win, effFromMs: effFrom, effToMs: effTo },
      currency: settings.currency,
      fxRateCny: settings.fxRateCny,
      modelFilter: modelFilter && modelFilter !== "all" ? modelFilter : null,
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
        peakTps: robustPeak ?? (peakTps > 0 ? Number(peakTps.toFixed(1)) : null),
      },
      sparklines: { requests: sparkReq, tokens: sparkTok, cost: sparkCost },
      heatmap: { rows: hmRows, cols: hmCols, maxTok, maxReq, maxCost, cells: hmCells },
      modelHealth,
      distribution,
      modelStats,
      projects,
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
        if (fs.existsSync(direct)) return { dbPath: direct, rootDir: root.dir, convId: sessionId, tag: root.tag };
      }
    }
    return null;
  }

  async function resolveNativeSessionId(server, sessionKey, agentName, mirasimId) {
    const clean = v => (typeof v === "string" && v.trim() ? v.trim() : null);
    try {
      const snap = server?.["host"]?.["loom"]?.["io"]?.["getSnapshot"]?.(sessionKey)?.["snapshot"];
      const id = clean(snap?.["sessionId"]);
      if (id) return id;
    } catch {}
    try {
      const wrap = server?.["host"]?.["snapByKey"]?.get?.(sessionKey);
      const snap = wrap?.["snap"] || wrap || null;
      const id = clean(snap?.["sessionId"]);
      if (id) return id;
    } catch {}
    try {
      if (typeof server?.["host"]?.["nativeIdForSession"] === "function") {
        const id = clean(await server["host"]["nativeIdForSession"](sessionKey));
        if (id) return id;
      }
    } catch {}
    try {
      if (typeof server?.["host"]?.["listedNativeIdForSession"] === "function") {
        const id = clean(await server["host"]["listedNativeIdForSession"](sessionKey));
        if (id) return id;
      }
    } catch {}
    try {
      const id = clean(readMirasimRecordNativeId(agentName, mirasimId));
      if (id) return id;
    } catch {}
    return mirasimId;
  }

  async function buildSessionLive(server, client, deps, params, settings) {
    const sessionKey = String(params?.sessionKey || "");
    let agent = String(params?.agent || "").trim().toLowerCase();
    if (!agent && sessionKey.includes(":")) {
      agent = sessionKey.slice(0, sessionKey.indexOf(":")).trim().toLowerCase();
    }
    const mirasimSessionId = extractRawSessionId(sessionKey);
    const nativeSessionId = agent === "antigravity"
      ? await resolveNativeSessionId(server, sessionKey, agent, mirasimSessionId)
      : mirasimSessionId;
    const now = Date.now();
    let events = [];
    let latestContext = null;
    let inFlight = null;
    let awaiting = false;
    let livePhase = null;
    let interactionCount = 0;
    let turns = null, stepCount = null, toolCalls = null, toolTimeMs = null, projectName = null;

    try {
      const snapWrap = server?.["host"]?.["snapByKey"]?.get?.(sessionKey);
      const snap = snapWrap?.["snap"] || snapWrap || null;
      if (snap && typeof snap === "object") {
        if (typeof snap.phase === "string") livePhase = snap.phase;
        if (Array.isArray(snap.interactions)) interactionCount = snap.interactions.length;
        if (interactionCount > 0 || livePhase === "awaiting") awaiting = true;
      }
      if (!awaiting && server?.["host"]?.["codexQuestions"]?.has?.(sessionKey)) {
        awaiting = true;
        if (interactionCount === 0) interactionCount = 1;
      }
    } catch {}

    try {
      const liveCalls = server?.["host"]?.["inFlightModelCalls"]?.() || [];
      const hit = liveCalls.find(c => {
        if (!c) return false;
        if (sessionKey && c.sessionKey === sessionKey) return true;
        if (mirasimSessionId && (c.sessionId === mirasimSessionId || String(c.sessionKey || "").endsWith(mirasimSessionId))) return true;
        if (nativeSessionId && (c.sessionId === nativeSessionId || String(c.sessionKey || "").endsWith(nativeSessionId))) return true;
        return false;
      });
      if (hit) {
        const startedMs = typeof hit.startedAt === "number" && Number.isFinite(hit.startedAt)
          ? hit.startedAt
          : (typeof hit.ts === "number" && Number.isFinite(hit.ts)
              ? hit.ts
              : (typeof hit.ts === "string" ? Date.parse(hit.ts) : NaN));
        inFlight = {
          model: canonicalModelKey(hit.model || "", ""),
          elapsedMs: Number.isFinite(startedMs) ? Math.max(0, now - startedMs) : null,
        };
      }
    } catch {}

    if (agent === "antigravity") {
      const found = findAgyDbForSession(nativeSessionId, settings)
        || (mirasimSessionId && mirasimSessionId !== nativeSessionId ? findAgyDbForSession(mirasimSessionId, settings) : null);
      if (found) {
        const parsed = readAgyDb(found.dbPath, found.convId, found.tag, { force: true });
        if (parsed) {
          events = parsed.events.map(ev => {
            const c = computeCostUsd(ev, settings);
            return { ...ev, costUsd: c.costUsd, priced: c.priced };
          });
          latestContext = parsed.latestContext;
          projectName = parsed.projectName || null;
          stepCount = parsed.stepCount || null;
          const tr = readAgyTranscriptSummary(found.rootDir, found.convId, parsed.times);
          if (tr) {
            turns = tr.turns || null;
            if (tr.steps > 0) stepCount = Math.max(stepCount || 0, tr.steps);
            toolCalls = tr.toolCalls;
            toolTimeMs = tr.toolTimeMs > 0 ? tr.toolTimeMs : (parsed.fallbackToolTimeMs || null);
          } else if (parsed.fallbackToolTimeMs > 0) {
            toolTimeMs = parsed.fallbackToolTimeMs;
          }
        }
      }
    }

    if (!events.length && mirasimSessionId && settings.sources.mirasimTraffic) {
      const prevBankAt = bankTurnAt.get(mirasimSessionId) || 0;
      const prevPhase = bankTurnPhase.get(mirasimSessionId) || null;
      const curPhase = livePhase || null;
      const activePhases = ["streaming", "queued", "awaiting"];
      const wasActive = Boolean(prevPhase && activePhases.includes(prevPhase));
      const isNowActive = Boolean(curPhase && activePhases.includes(curPhase));
      const settledTransition = wasActive && !isNowActive;
      const shouldBank = !bankTurnAt.has(mirasimSessionId) || settledTransition || (isNowActive && (now - prevBankAt) >= BANK_COOLDOWN_MS);
      if (shouldBank) {
        bankTurnAt.delete(mirasimSessionId);
        bankTurnAt.set(mirasimSessionId, now);
        if (bankTurnAt.size > 256) bankTurnAt.delete(bankTurnAt.keys().next().value);
        try { server?.["host"]?.["bankRunningDirectTurns"]?.([mirasimSessionId]); } catch {}
      }
      bankTurnPhase.delete(mirasimSessionId);
      bankTurnPhase.set(mirasimSessionId, curPhase);
      if (bankTurnPhase.size > 256) bankTurnPhase.delete(bankTurnPhase.keys().next().value);
      const userId = deps?.userIdOf ? deps.userIdOf(client) : undefined;
      const rows = await scanTrafficEvents(deps, userId, now - 30 * 86400e3, now + 60000, mirasimSessionId);
      events = rows.map(ev => {
        const c = computeCostUsd(ev, settings);
        return { ...ev, costUsd: c.costUsd, priced: c.priced };
      });
      if (events.length && !projectName) projectName = events[events.length - 1]?.projectName || null;
    }

    events.sort((a, b) => (a.ts || 0) - (b.ts || 0));
    const mainEvents = events.filter(e => !isAuxiliaryEvent(e));
    const validSpeedEvents = mainEvents.filter(
      e => e.tps != null && Number.isFinite(e.tps) && e.tps > 0 && e.tps < 5000 && (e.outputTokens || 0) >= 20
    );
    const lastValid = validSpeedEvents[validSpeedEvents.length - 1] || null;
    const lastStreamed = [...validSpeedEvents].reverse().find(e => e.streamed) || null;
    const lastWithTps = (
      lastValid && !lastValid.streamed && lastStreamed &&
      lastValid.streamingMs != null && lastValid.streamingMs < 500 &&
      (!lastValid.model || !lastStreamed.model || lastValid.model === lastStreamed.model)
    ) ? lastStreamed : lastValid;

    const speedSummary = summarizeAverageSpeed(mainEvents);
    let peakTps = 0, ttftSum = 0, ttftCount = 0;
    let totalIn = 0, totalOut = 0, totalCache = 0, totalCacheWrite = 0, totalThinking = 0, totalCost = 0, errCount = 0;
    let modelTimeMs = 0;
    for (const ev of events) {
      totalIn += ev.inputTokens || 0;
      totalOut += ev.outputTokens || 0;
      totalCache += ev.cacheReadTokens || 0;
      totalCacheWrite += ev.cacheWriteTokens || 0;
      totalThinking += ev.reasoningTokens || 0;
      totalCost += ev.costUsd || 0;
      if (!ev.ok) errCount++;
      if (ev.durationMs != null && ev.durationMs > 0 && ev.durationMs < 3600e3) {
        modelTimeMs += ev.durationMs;
      }
      if (!isAuxiliaryEvent(ev) && ev.tps != null && ev.tps > 0 && ev.outputTokens >= 20 && ev.tpsDurationMs > 0) {
        if (ev.tps > peakTps && ev.tps < 5000) peakTps = ev.tps;
      }
      if (ev.ttftMs != null && ev.ttftMs > 0) { ttftSum += ev.ttftMs; ttftCount++; }
    }
    const lastEv = lastWithTps || mainEvents[mainEvents.length - 1] || events[events.length - 1] || null;
    const promptTot = totalIn + totalCache + totalCacheWrite;
    const recentSpeedSeries = mainEvents
      .map((e, i) => ({ ev: e, idx: i + 1 }))
      .filter(x => x.ev.tps != null && x.ev.tps > 0 && x.ev.tps < 5000 && (x.ev.outputTokens || 0) >= 20)
      .slice(-14)
      .map(({ ev: e, idx }) => ({
        idx,
        tps: e.tps,
        outputTokens: e.outputTokens || 0,
        thinkingTokens: e.reasoningTokens || 0,
        ttftMs: e.ttftMs ?? null,
        durationMs: e.durationMs ?? null,
        tpsDurationMs: e.tpsDurationMs ?? null,
        streamed: Boolean(e.streamed),
        model: e.displayModel || e.rawModel || e.model || "",
        ts: e.ts || 0,
      }));
    return {
      sessionKey,
      sessionId: mirasimSessionId || null,
      nativeSessionId: nativeSessionId || null,
      agent,
      projectName,
      turns,
      stepCount,
      toolCalls,
      tps: lastWithTps?.tps ?? null,
      avgTps: speedSummary.avgTps,
      avgTpsMode: speedSummary.mode,
      peakTps: robustPeakTps(mainEvents) ?? (peakTps > 0 ? Number(peakTps.toFixed(1)) : null),
      avgTtftMs: ttftCount > 0 ? Math.round(ttftSum / ttftCount) : null,
      latestOutputTokens: lastEv?.outputTokens ?? null,
      latestTtftMs: lastEv?.ttftMs ?? null,
      latestTpsMode: lastWithTps ? (lastWithTps.streamed ? "stream" : "whole") : null,
      totalTokens: totalIn + totalCache + totalCacheWrite + totalOut,
      totalOutputTokens: totalOut,
      totalInputTokens: totalIn,
      totalCacheReadTokens: totalCache,
      totalCacheWriteTokens: totalCacheWrite,
      thinkingTokens: totalThinking,
      thinkingPct: totalOut > 0 && totalThinking > 0 ? Math.min(100, Math.round((totalThinking * 100) / totalOut)) : null,
      cacheHitRate: promptTot > 0 ? Number((totalCache * 100 / promptTot).toFixed(1)) : null,
      requestCount: events.length,
      errorCount: errCount,
      modelTimeMs: modelTimeMs > 0 ? Math.round(modelTimeMs) : null,
      toolTimeMs: toolTimeMs != null && toolTimeMs > 0 ? Math.round(toolTimeMs) : null,
      totalCostUsd: totalCost,
      model: lastEv?.model || inFlight?.model || null,
      displayModel: lastEv?.displayModel || lastEv?.rawModel || lastEv?.model || inFlight?.model || null,
      recentSpeedSeries,
      context: latestContext ? {
        usedTokens: latestContext.usedTokens,
        maxTokens: latestContext.maxTokens,
        percent: latestContext.maxTokens > 0 ? Number((latestContext.usedTokens * 100 / latestContext.maxTokens).toFixed(1)) : null,
      } : null,
      inFlight,
      awaiting,
      phase: livePhase,
      interactionCount,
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
        const inflightKey = String(params?.sessionKey || "") + "\0" + String(params?.agent || "");
        let pending = sessionLiveInflight.get(inflightKey);
        if (!pending) {
          pending = buildSessionLive(server, client, deps, params, settings).finally(() => {
            if (sessionLiveInflight.get(inflightKey) === pending) sessionLiveInflight.delete(inflightKey);
          });
          sessionLiveInflight.set(inflightKey, pending);
        }
        const live = await pending;
        return reply(true, live);
      }
      if (action === "overview") {
        const win = resolveWindow(params.range || "week_window");
        const events = await collectAllEvents(server, client, deps, settings, win.fromMs, win.toMs);
        return reply(true, buildOverview(events, win, params.agentFilter || "all", settings, params.modelFilter || "all"));
      }
      if (action === "events") {
        const win = resolveWindow(params.range || "week_window");
        const all = await collectAllEvents(server, client, deps, settings, win.fromMs, win.toMs);
        const models = [...new Set(all.map(e => e.model).filter(Boolean))].sort();
        const sessionMap = new Map();
        const projectMap = new Map();
        for (const ev of all) {
          if (ev.sessionId) {
            let s = sessionMap.get(ev.sessionId);
            if (!s) {
              s = { id: ev.sessionId, projectName: ev.projectName || "", count: 0, latestTs: ev.ts || 0 };
              sessionMap.set(ev.sessionId, s);
            }
            s.count++;
            if ((ev.ts || 0) > s.latestTs) s.latestTs = ev.ts || 0;
          }
          const pid = ev.projectId || "__unassigned__";
          let p = projectMap.get(pid);
          if (!p) { p = { id: pid, name: ev.projectName || "未归属项目", count: 0 }; projectMap.set(pid, p); }
          p.count++;
        }
        const sessions = [...sessionMap.values()]
          .sort((a, b) => b.latestTs - a.latestTs)
          .slice(0, 40)
          .map(s => ({
            id: s.id,
            label: (s.projectName && s.projectName !== "未归属项目" ? s.projectName + " · " : "") + s.id.slice(0, 8),
            count: s.count,
          }));
        const projects = [...projectMap.values()].sort((a, b) => b.count - a.count);
        const q = String(params.search || "").trim().toLowerCase();
        const statusFilter = String(params.statusFilter || "all");
        const filtered = all.filter(ev => {
          if (params.kind === "errors" && ev.ok && !(ev.retries > 0)) return false;
          if (statusFilter === "success" && !ev.ok) return false;
          if (statusFilter === "error" && ev.ok) return false;
          if (statusFilter === "cache-drop" && !ev.cacheDrop) return false;
          if (params.agentFilter && params.agentFilter !== "all" && ev.agent !== params.agentFilter) return false;
          if (params.modelFilter && params.modelFilter !== "all" && ev.model !== params.modelFilter) return false;
          if (params.projectFilter && params.projectFilter !== "all" && (ev.projectId || "__unassigned__") !== params.projectFilter) return false;
          if (params.sessionFilter && params.sessionFilter !== "all" && ev.sessionId !== params.sessionFilter) return false;
          if (q) {
            const hay = (ev.displayModel + " " + ev.model + " " + ev.agent + " " + (ev.projectName || "") + " " + ev.error + " " + ev.sessionId + " " + (ev.retryErrors || []).join(" ")).toLowerCase();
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
          sessions,
          projects,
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
