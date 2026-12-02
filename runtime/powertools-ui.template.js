/* mirasim-powertools:frontend-v1 */
const MirasimPowertoolsBusV1 = (() => {
  const g = typeof window !== "undefined" ? window : globalThis;
  if (g.__mirasimPowertoolsBusV1) return g.__mirasimPowertoolsBusV1;
  const listeners = new Set();
  const state = {
    open: false,
    tab: "overview",
    settings: {
      workingBeam: { enabled: true, palette: "gemini", speed: 100 },
      composerTps: { enabled: true, tone: "semantic" },
      composerContextRing: { enabled: true },
      currency: "USD",
      fxRateCny: 7.25,
      sources: { mirasimTraffic: true, antigravityCli: true, antigravityDesktop: true },
      customPricing: {},
    },
    baselinePricing: [],
    settingsLoaded: false,
    settingsPromise: null,
    activeClient: null,
    owners: [],
  };
  let reqSeq = 0;
  function emit() { for (const fn of [...listeners]) { try { fn(state); } catch {} } }
  function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  function registerOwner(id) {
    if (!state.owners.includes(id)) { state.owners.push(id); emit(); }
    return () => {
      const idx = state.owners.indexOf(id);
      if (idx >= 0) { state.owners.splice(idx, 1); emit(); }
    };
  }
  function isOwner(id) { return state.owners[0] === id; }
  function openModal(tab) {
    state.open = true;
    if (tab) state.tab = tab;
    emit();
  }
  function closeModal() {
    if (!state.open) return;
    state.open = false;
    emit();
  }
  function setTab(tab) {
    state.tab = tab;
    emit();
  }
  function rpc(client, action, params = {}, timeoutMs = 20000) {
    const c = client || state.activeClient;
    if (!c) return Promise.reject(new Error("Host client unavailable"));
    const reqId = `mpt-${Date.now().toString(36)}-${++reqSeq}`;
    return __REQUEST__(
      c,
      { type: "powertoolsRpc", reqId, action, params },
      "powertoolsReply",
      { match: frame => frame.reqId === reqId, rejectOnError: false, timeoutMs }
    ).then(reply => {
      if (!reply || !reply.ok) throw new Error(reply?.error || `Powertools ${action} failed`);
      return reply.data;
    });
  }
  function ensureSettings(client) {
    if (client) state.activeClient = client;
    if (state.settingsLoaded) return Promise.resolve(state.settings);
    if (state.settingsPromise) return state.settingsPromise;
    state.settingsPromise = rpc(client, "getSettings")
      .then(data => {
        if (data?.settings) state.settings = data.settings;
        if (Array.isArray(data?.baselinePricing)) state.baselinePricing = data.baselinePricing;
        state.settingsLoaded = true;
        state.settingsPromise = null;
        emit();
        return state.settings;
      })
      .catch(() => {
        state.settingsPromise = null;
        return state.settings;
      });
    return state.settingsPromise;
  }
  function updateSettings(client, patch) {
    return rpc(client, "saveSettings", { settings: patch }).then(data => {
      if (data?.settings) state.settings = data.settings;
      if (Array.isArray(data?.baselinePricing)) state.baselinePricing = data.baselinePricing;
      state.settingsLoaded = true;
      emit();
      return state.settings;
    });
  }
  if (typeof window !== "undefined" && !g.__mirasimPowertoolsKeyBound) {
    g.__mirasimPowertoolsKeyBound = true;
    window.addEventListener("keydown", e => {
      if (e.altKey && e.shiftKey && (e.key === "P" || e.key === "p")) {
        e.preventDefault();
        if (state.open) closeModal(); else openModal("overview");
      } else if (e.key === "Escape" && state.open) {
        e.stopPropagation();
        closeModal();
      }
    }, true);
  }
  const bus = { state, subscribe, emit, openModal, closeModal, setTab, rpc, ensureSettings, updateSettings, registerOwner, isOwner };
  g.__mirasimPowertoolsBusV1 = bus;
  return bus;
})();

const MIRASIM_POWERTOOLS_PALETTES = {
  gemini: { label: "Gemini", stops: ["#4285F4", "#8B5CF6", "#EC4899", "#34A853"] },
  cyan: { label: "赛博青", stops: ["#06B6D4", "#3B82F6", "#6366F1", "#22D3EE"] },
  emerald: { label: "翡翠绿", stops: ["#10B981", "#34D399", "#06B6D4", "#22C55E"] },
  sunset: { label: "日落橙", stops: ["#F97316", "#EC4899", "#8B5CF6", "#F59E0B"] },
  rainbow: { label: "极光彩", stops: ["#3B82F6", "#10B981", "#F59E0B", "#EC4899"] },
};

function mirasimPowertoolsEnsureStyle() {
  if (typeof document === "undefined" || document.getElementById("mirasim-powertools-style-v1")) return;
  const style = document.createElement("style");
  style.id = "mirasim-powertools-style-v1";
  style.textContent = `
@keyframes mpt-beam-dash {
  from { stroke-dashoffset: 100; }
  to { stroke-dashoffset: 0; }
}
@keyframes mpt-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: .45; transform: scale(.82); }
}
@keyframes mpt-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.mpt-beam-svg {
  position: absolute;
  inset: -1.5px;
  width: calc(100% + 3px);
  height: calc(100% + 3px);
  pointer-events: none;
  z-index: 6;
  overflow: visible;
  transition: opacity 260ms ease;
}
.mpt-beam-stroke {
  animation: mpt-beam-dash var(--mpt-beam-dur, 2.6s) linear infinite;
}
.mpt-composer-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
  margin-left: 2px;
}
.mpt-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 7px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  color: var(--composer-ink-quiet, #64748b);
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
}
.mpt-pill:hover {
  background: var(--layer-hover, rgba(128,128,128,0.12));
  color: var(--fg-1, inherit);
}
.mpt-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #22c55e;
  animation: mpt-pulse 1.2s ease-in-out infinite;
  flex-shrink: 0;
}
.mpt-popover {
  position: fixed;
  z-index: 99980;
  width: 268px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--edge-strong, rgba(128,128,128,0.22));
  background: var(--th-dropdown, var(--color-panel, #ffffff));
  color: var(--fg-1, #0f172a);
  box-shadow: 0 10px 30px rgba(0,0,0,0.2), 0 2px 8px rgba(0,0,0,0.08);
  font-size: 12px;
  pointer-events: none;
}
.mpt-pop-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 3px 0;
}
.mpt-pop-k { color: var(--fg-4, #64748b); }
.mpt-pop-v { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; font-weight: 500; }

/* Full Powertools Dashboard Modal */
.mpt-backdrop {
  --mpt-bg: #f6f8fb;
  --mpt-card: #ffffff;
  --mpt-card-alt: #f1f5f9;
  --mpt-border: #e5e9f0;
  --mpt-border-strong: #d5dce6;
  --mpt-ink: #0f172a;
  --mpt-ink-2: #334155;
  --mpt-muted: #64748b;
  --mpt-accent: #2563eb;
  --mpt-accent-soft: #eff6ff;
  --mpt-green: #16a34a;
  --mpt-red: #dc2626;
  --mpt-amber: #d97706;
  --mpt-heat-0: #eef2f7;
  --mpt-heat-1: #dbeafe;
  --mpt-heat-2: #93c5fd;
  --mpt-heat-3: #3b82f6;
  --mpt-heat-4: #1d4ed8;
  --mpt-slot-empty: #e8ecf2;
  position: fixed;
  inset: 0;
  z-index: 99990;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(4px);
}
html[data-theme="dark"] .mpt-backdrop {
  --mpt-bg: #14161a;
  --mpt-card: #1c1f26;
  --mpt-card-alt: #252932;
  --mpt-border: rgba(255,255,255,0.08);
  --mpt-border-strong: rgba(255,255,255,0.16);
  --mpt-ink: #f1f5f9;
  --mpt-ink-2: #cbd5e1;
  --mpt-muted: #94a3b8;
  --mpt-accent: #60a5fa;
  --mpt-accent-soft: rgba(59,130,246,0.16);
  --mpt-green: #4ade80;
  --mpt-red: #f87171;
  --mpt-amber: #fbbf24;
  --mpt-heat-0: rgba(255,255,255,0.05);
  --mpt-heat-1: rgba(59,130,246,0.22);
  --mpt-heat-2: rgba(59,130,246,0.45);
  --mpt-heat-3: rgba(59,130,246,0.72);
  --mpt-heat-4: #3b82f6;
  --mpt-slot-empty: rgba(255,255,255,0.07);
}
.mpt-modal {
  width: min(1140px, 95vw);
  height: min(860px, 90vh);
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  border: 1px solid var(--mpt-border-strong);
  background: var(--mpt-bg);
  color: var(--mpt-ink);
  box-shadow: 0 24px 64px rgba(0,0,0,0.32);
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
}
.mpt-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  background: var(--mpt-card);
  border-bottom: 1px solid var(--mpt-border);
  flex-shrink: 0;
}
.mpt-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.01em;
}
.mpt-brand-icon {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: var(--mpt-accent-soft);
  color: var(--mpt-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.mpt-tabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: var(--mpt-card-alt);
  border: 1px solid var(--mpt-border);
}
.mpt-tab {
  border: 0;
  background: transparent;
  color: var(--mpt-muted);
  font-size: 12.5px;
  font-weight: 500;
  padding: 5px 13px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 140ms ease;
}
.mpt-tab:hover { color: var(--mpt-ink); }
.mpt-tab[data-active="true"] {
  background: var(--mpt-card);
  color: var(--mpt-ink);
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
  font-weight: 600;
}
.mpt-icon-btn {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: 1px solid var(--mpt-border);
  background: var(--mpt-card);
  color: var(--mpt-ink-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms ease;
}
.mpt-icon-btn:hover { background: var(--mpt-card-alt); color: var(--mpt-ink); }
.mpt-spin { animation: mpt-spin 0.8s linear infinite; }
.mpt-body {
  flex: 1;
  overflow-y: auto;
  padding: 18px 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.mpt-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.mpt-select {
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--mpt-border-strong);
  background: var(--mpt-card);
  color: var(--mpt-ink);
  font-size: 12.5px;
  font-weight: 500;
  outline: none;
  cursor: pointer;
}
.mpt-agent-pills {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
}
.mpt-agent-pill {
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--mpt-border);
  background: var(--mpt-card);
  color: var(--mpt-muted);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}
.mpt-agent-pill[data-active="true"] {
  border-color: var(--mpt-accent);
  background: var(--mpt-accent-soft);
  color: var(--mpt-accent);
  font-weight: 600;
}
.mpt-kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
@media (max-width: 820px) {
  .mpt-kpi-grid { grid-template-columns: 1fr; }
}
.mpt-card {
  background: var(--mpt-card);
  border: 1px solid var(--mpt-border);
  border-radius: 14px;
  padding: 16px 18px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.03);
}
.mpt-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}
.mpt-card-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--mpt-ink-2);
}
.mpt-kpi-val {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
  margin: 4px 0 6px;
}
.mpt-kpi-sub {
  font-size: 12px;
  color: var(--mpt-muted);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  line-height: 1.5;
}
.mpt-dot { width: 7px; height: 7px; border-radius: 999px; display: inline-block; margin-right: 4px; }
.mpt-heat-grid {
  display: grid;
  grid-template-columns: repeat(32, minmax(0, 1fr));
  gap: 4px;
}
.mpt-heat-cell {
  aspect-ratio: 1;
  min-height: 12px;
  border-radius: 4px;
  transition: transform 120ms ease;
}
.mpt-heat-cell:hover { transform: scale(1.18); }
.mpt-heat-axis {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 11px;
  color: var(--mpt-muted);
  font-variant-numeric: tabular-nums;
}
.mpt-health-row {
  display: grid;
  grid-template-columns: 170px minmax(0, 1fr) 52px;
  align-items: center;
  gap: 12px;
  padding: 5px 0;
}
.mpt-health-slots {
  display: grid;
  grid-template-columns: repeat(28, minmax(0, 1fr));
  gap: 4px;
}
.mpt-health-slot {
  height: 18px;
  border-radius: 4px;
}
.mpt-donut-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
@media (max-width: 820px) {
  .mpt-donut-grid { grid-template-columns: 1fr; }
}
.mpt-donut-wrap {
  display: flex;
  align-items: center;
  gap: 20px;
}
.mpt-legend {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.mpt-legend-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
}
.mpt-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
.mpt-table th {
  text-align: left;
  padding: 8px 10px;
  color: var(--mpt-muted);
  font-weight: 600;
  border-bottom: 1px solid var(--mpt-border);
  white-space: nowrap;
}
.mpt-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--mpt-border);
  vertical-align: middle;
  font-variant-numeric: tabular-nums;
}
.mpt-table tr:hover td { background: var(--mpt-card-alt); }
.mpt-input {
  height: 30px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--mpt-border-strong);
  background: var(--mpt-card);
  color: var(--mpt-ink);
  font-size: 12.5px;
  outline: none;
}
.mpt-btn {
  height: 30px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--mpt-border-strong);
  background: var(--mpt-card);
  color: var(--mpt-ink);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}
.mpt-btn:hover { background: var(--mpt-card-alt); }
.mpt-btn-primary {
  border-color: var(--mpt-accent);
  background: var(--mpt-accent);
  color: #ffffff;
}
.mpt-btn-primary:hover { filter: brightness(1.08); background: var(--mpt-accent); }
.mpt-switch {
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  border: 0;
  background: var(--mpt-border-strong);
  cursor: pointer;
  transition: background-color 160ms ease;
  padding: 0;
  flex-shrink: 0;
}
.mpt-switch[data-on="true"] { background: var(--mpt-accent); }
.mpt-switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: #ffffff;
  transition: transform 160ms ease;
  box-shadow: 0 1px 2px rgba(0,0,0,0.2);
}
.mpt-switch[data-on="true"]::after { transform: translateX(16px); }
`;
  document.head.appendChild(style);
}

function mptFmtCompact(n) {
  const v = Number(n) || 0;
  if (v >= 1e9) return (v / 1e9).toFixed(2) + "B";
  if (v >= 1e6) return (v / 1e6).toFixed(2) + "M";
  if (v >= 1e3) return (v / 1e3).toFixed(2) + "K";
  return String(Math.round(v));
}

function mptFmtMoney(usd, currency, fxRate) {
  const v = (Number(usd) || 0) * (currency === "CNY" ? (Number(fxRate) || 7.25) : 1);
  const sym = currency === "CNY" ? "¥" : "$";
  if (v >= 1000) return sym + v.toFixed(1);
  if (v >= 1) return sym + v.toFixed(2);
  if (v >= 0.01) return sym + v.toFixed(3);
  return sym + v.toFixed(4);
}

function mptFmtTimeShort(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  const d = new Date(ms);
  const pad = x => String(x).padStart(2, "0");
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function mptFmtDateFull(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  const d = new Date(ms);
  const pad = x => String(x).padStart(2, "0");
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function mptFmtDur(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  if (ms < 1000) return Math.round(ms) + "ms";
  if (ms < 60000) return (ms / 1000).toFixed(1) + "s";
  const m = Math.floor(ms / 60000);
  const s = Math.round((ms % 60000) / 1000);
  return `${m}m ${s}s`;
}

function mptSpeedColor(tps, tone) {
  if (tone === "muted" || tps == null) return "var(--composer-ink-quiet, #64748b)";
  if (tps >= 60) return "#16a34a";
  if (tps >= 25) return "#2563eb";
  if (tps >= 10) return "#d97706";
  return "#dc2626";
}

function MirasimPowertoolsBeamV1({ composerRef, active, paletteKey, speed }) {
  const React = __REACT__;
  const jsx = __JSX__;
  const [box, setBox] = React.useState(null);
  const gradId = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");

  React.useEffect(() => {
    const el = composerRef?.current;
    if (!el || !active) { setBox(null); return; }
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) {
        const cs = getComputedStyle(el);
        const rad = parseFloat(cs.borderRadius) || 14;
        setBox({ w: Math.round(r.width), h: Math.round(r.height), r: Math.min(rad, r.height / 2) });
      }
    };
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [composerRef, active]);

  if (!active || !box || !composerRef?.current) return null;
  const pal = MIRASIM_POWERTOOLS_PALETTES[paletteKey] || MIRASIM_POWERTOOLS_PALETTES.gemini;
  const durSec = (2.6 * 100 / Math.max(40, Math.min(200, Number(speed) || 100))).toFixed(2) + "s";
  const pad = 1.5;
  const vw = box.w + pad * 2;
  const vh = box.h + pad * 2;
  const svg = jsx.jsxs("svg", {
    className: "mpt-beam-svg",
    "data-testid": "mirasim-composer-working-beam",
    viewBox: `0 0 ${vw} ${vh}`,
    fill: "none",
    "aria-hidden": "true",
    style: { "--mpt-beam-dur": durSec },
    children: [
      jsx.jsx("defs", {
        children: jsx.jsxs("linearGradient", {
          id: `mpt-bg-${gradId}`,
          x1: "0%", y1: "0%", x2: "100%", y2: "100%",
          children: [
            jsx.jsx("stop", { offset: "0%", stopColor: pal.stops[0] }),
            jsx.jsx("stop", { offset: "35%", stopColor: pal.stops[1] }),
            jsx.jsx("stop", { offset: "70%", stopColor: pal.stops[2] }),
            jsx.jsx("stop", { offset: "100%", stopColor: pal.stops[3] }),
          ],
        }),
      }),
      jsx.jsx("rect", {
        className: "mpt-beam-stroke",
        x: pad, y: pad, width: box.w, height: box.h, rx: box.r, ry: box.r,
        pathLength: 100,
        stroke: `url(#mpt-bg-${gradId})`,
        strokeWidth: 4.5,
        strokeLinecap: "round",
        strokeDasharray: "26 74",
        style: { opacity: 0.42, filter: "blur(3.5px)" },
      }),
      jsx.jsx("rect", {
        className: "mpt-beam-stroke",
        x: pad, y: pad, width: box.w, height: box.h, rx: box.r, ry: box.r,
        pathLength: 100,
        stroke: `url(#mpt-bg-${gradId})`,
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeDasharray: "26 74",
      }),
    ],
  });
  return __PORTAL__ ? __PORTAL__.createPortal(svg, composerRef.current) : null;
}

function MirasimPowertoolsSparklineV1({ values, color = "#3B82F6", idSuffix }) {
  const jsx = __JSX__;
  const arr = Array.isArray(values) && values.length > 1 ? values : [0, 0];
  const max = Math.max(...arr, 1);
  const w = 260, h = 44, padY = 4;
  const pts = arr.map((v, i) => {
    const x = (i / (arr.length - 1)) * w;
    const y = h - padY - ((v / max) * (h - padY * 2));
    return [x.toFixed(1), y.toFixed(1)];
  });
  const line = pts.map((p, i) => (i === 0 ? "M" : "L") + p[0] + " " + p[1]).join(" ");
  const area = `${line} L${w} ${h} L0 ${h} Z`;
  const gid = `mpt-sp-${idSuffix}`;
  return jsx.jsxs("svg", {
    viewBox: `0 0 ${w} ${h}`,
    style: { width: "100%", height: 42, display: "block", marginTop: 8 },
    preserveAspectRatio: "none",
    children: [
      jsx.jsx("defs", {
        children: jsx.jsxs("linearGradient", {
          id: gid, x1: "0", y1: "0", x2: "0", y2: "1",
          children: [
            jsx.jsx("stop", { offset: "0%", stopColor: color, stopOpacity: 0.22 }),
            jsx.jsx("stop", { offset: "100%", stopColor: color, stopOpacity: 0.01 }),
          ],
        }),
      }),
      jsx.jsx("path", { d: area, fill: `url(#${gid})` }),
      jsx.jsx("path", { d: line, fill: "none", stroke: color, strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" }),
    ],
  });
}

function MirasimPowertoolsDonutV1({ items, valueKey, centerTop, centerBottom, formatVal }) {
  const jsx = __JSX__;
  const total = items.reduce((s, it) => s + (Number(it[valueKey]) || 0), 0);
  const r = 56, cx = 70, cy = 70, c = 2 * Math.PI * r;
  let offset = 0;
  const segs = items.filter(it => (Number(it[valueKey]) || 0) > 0).map(it => {
    const frac = total > 0 ? (Number(it[valueKey]) || 0) / total : 0;
    const len = frac * c;
    const seg = { ...it, len, offset };
    offset += len;
    return seg;
  });
  return jsx.jsxs("div", {
    className: "mpt-donut-wrap",
    children: [
      jsx.jsxs("svg", {
        viewBox: "0 0 140 140",
        style: { width: 138, height: 138, flexShrink: 0 },
        children: [
          jsx.jsx("circle", { cx, cy, r, fill: "none", stroke: "var(--mpt-slot-empty)", strokeWidth: 16 }),
          segs.map(seg => jsx.jsx("circle", {
            cx, cy, r, fill: "none",
            stroke: seg.color,
            strokeWidth: 16,
            strokeDasharray: `${Math.max(1.5, seg.len - 1)} ${c}`,
            strokeDashoffset: -seg.offset,
            transform: `rotate(-90 ${cx} ${cy})`,
          }, seg.model)),
          jsx.jsx("text", { x: cx, y: cy - 3, textAnchor: "middle", fill: "var(--mpt-ink)", style: { fontSize: 15, fontWeight: 700, fontVariantNumeric: "tabular-nums" }, children: centerTop }),
          jsx.jsx("text", { x: cx, y: cy + 15, textAnchor: "middle", fill: "var(--mpt-muted)", style: { fontSize: 10.5 }, children: centerBottom }),
        ],
      }),
      jsx.jsx("div", {
        className: "mpt-legend",
        children: items.slice(0, 7).map(it => {
          const pct = valueKey === "tokens" ? it.tokenPct : it.costPct;
          return jsx.jsxs("div", {
            className: "mpt-legend-row",
            children: [
              jsx.jsx("span", { className: "mpt-dot", style: { background: it.color, marginRight: 0, flexShrink: 0 } }),
              jsx.jsx("span", { style: { flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--mpt-ink)" }, title: it.model, children: it.model }),
              jsx.jsx("span", { style: { fontFamily: "ui-monospace,monospace", color: "var(--mpt-ink-2)", fontWeight: 500 }, children: formatVal(it[valueKey]) }),
              jsx.jsx("span", { style: { width: 42, textAlign: "right", color: "var(--mpt-muted)", fontVariantNumeric: "tabular-nums" }, children: `${pct}%` }),
            ],
          }, it.model);
        }),
      }),
    ],
  });
}

function MirasimPowertoolsDashboardModalV1({ client }) {
  const React = __REACT__;
  const jsx = __JSX__;
  const [busTick, setBusTick] = React.useState(0);
  const [range, setRange] = React.useState("week_window");
  const [agentFilter, setAgentFilter] = React.useState("all");
  const [heatMetric, setHeatMetric] = React.useState("tokens");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [overview, setOverview] = React.useState(null);
  const [eventsData, setEventsData] = React.useState(null);
  const [quotaData, setQuotaData] = React.useState(null);
  const [evSearch, setEvSearch] = React.useState("");
  const [evModel, setEvModel] = React.useState("all");
  const [evPage, setEvPage] = React.useState(1);
  const [copiedId, setCopiedId] = React.useState(null);
  const [newModelKey, setNewModelKey] = React.useState("");
  const [newIn, setNewIn] = React.useState("2");
  const [newOut, setNewOut] = React.useState("10");
  const [newCr, setNewCr] = React.useState("0.2");
  const [newCw, setNewCw] = React.useState("2.5");
  const [savingMsg, setSavingMsg] = React.useState("");

  React.useEffect(() => MirasimPowertoolsBusV1.subscribe(() => setBusTick(x => x + 1)), []);

  const isOpen = MirasimPowertoolsBusV1.state.open;
  const tab = MirasimPowertoolsBusV1.state.tab;
  const settings = MirasimPowertoolsBusV1.state.settings;
  const baselinePricing = MirasimPowertoolsBusV1.state.baselinePricing;

  const loadData = React.useCallback(async () => {
    if (!isOpen) return;
    setLoading(true);
    setError(null);
    try {
      await MirasimPowertoolsBusV1.ensureSettings(client);
      if (tab === "overview") {
        const data = await MirasimPowertoolsBusV1.rpc(client, "overview", { range, agentFilter });
        setOverview(data);
      } else if (tab === "requests" || tab === "errors") {
        const data = await MirasimPowertoolsBusV1.rpc(client, "events", {
          range,
          agentFilter,
          modelFilter: evModel,
          kind: tab === "errors" ? "errors" : "all",
          search: evSearch,
          page: evPage,
          pageSize: 25,
        });
        setEventsData(data);
      } else if (tab === "quota") {
        const data = await MirasimPowertoolsBusV1.rpc(client, "quota", {});
        setQuotaData(data);
      }
    } catch (e) {
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  }, [isOpen, tab, range, agentFilter, evModel, evSearch, evPage, client]);

  React.useEffect(() => { loadData(); }, [loadData, busTick]);

  if (!isOpen) return null;

  const currency = settings.currency || "USD";
  const fx = settings.fxRateCny || 7.25;
  const fmtMoney = v => mptFmtMoney(v, currency, fx);

  const patchSettings = async patch => {
    setSavingMsg("保存中…");
    try {
      await MirasimPowertoolsBusV1.updateSettings(client, patch);
      setSavingMsg("已保存");
      setTimeout(() => setSavingMsg(""), 1600);
      if (tab === "overview") loadData();
    } catch (e) {
      setSavingMsg("保存失败: " + (e?.message || e));
    }
  };

  const tabs = [
    { id: "overview", label: "概览" },
    { id: "requests", label: "请求事件" },
    { id: "errors", label: "错误事件" },
    { id: "quota", label: "额度" },
    { id: "pricing", label: "价格" },
    { id: "settings", label: "设置" },
  ];

  const renderWindowLabel = w => {
    if (!w) return "";
    const base = `${mptFmtDateFull(w.effFromMs)} - 现在`;
    return w.resetAtMs ? `${base}（${mptFmtTimeShort(w.resetAtMs)} 重置）` : base;
  };

  const renderOverview = () => {
    if (!overview) return jsx.jsx("div", { className: "mpt-card", style: { textAlign: "center", padding: 48, color: "var(--mpt-muted)" }, children: loading ? "正在汇总多智能体用量数据…" : (error || "暂无数据") });
    const s = overview.summary;
    const hm = overview.heatmap;
    const hmMax = heatMetric === "tokens" ? hm.maxTok : heatMetric === "requests" ? hm.maxReq : hm.maxCost;
    const cellColor = val => {
      if (!val || hmMax <= 0) return "var(--mpt-heat-0)";
      const ratio = val / hmMax;
      if (ratio < 0.2) return "var(--mpt-heat-1)";
      if (ratio < 0.45) return "var(--mpt-heat-2)";
      if (ratio < 0.75) return "var(--mpt-heat-3)";
      return "var(--mpt-heat-4)";
    };
    const tickIdxs = [0, 55, 111, 167, hm.cells.length - 1];
    return jsx.jsxs(React.Fragment, {
      children: [
        jsx.jsxs("div", {
          className: "mpt-filter-bar",
          children: [
            jsx.jsxs("div", {
              style: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" },
              children: [
                jsx.jsxs("select", {
                  className: "mpt-select",
                  value: range,
                  onChange: e => { setRange(e.target.value); setEvPage(1); },
                  children: [
                    jsx.jsx("option", { value: "week_window", children: "本轮周限额内用量" }),
                    jsx.jsx("option", { value: "24h", children: "最近 24 小时" }),
                    jsx.jsx("option", { value: "7d", children: "近 7 天" }),
                    jsx.jsx("option", { value: "30d", children: "近 30 天" }),
                    jsx.jsx("option", { value: "all", children: "全部历史" }),
                  ],
                }),
                jsx.jsx("span", { style: { fontSize: 12.5, color: "var(--mpt-muted)", fontVariantNumeric: "tabular-nums" }, children: renderWindowLabel(overview.window) }),
              ],
            }),
            jsx.jsx("div", {
              className: "mpt-agent-pills",
              children: (overview.agents || []).map(ag => jsx.jsx("button", {
                type: "button",
                className: "mpt-agent-pill",
                "data-active": agentFilter === ag.id ? "true" : "false",
                onClick: () => { setAgentFilter(ag.id); setEvPage(1); },
                children: `${ag.id === "all" ? "全部智能体" : ag.id} (${ag.count})`,
              }, ag.id)),
            }),
          ],
        }),
        jsx.jsxs("div", {
          className: "mpt-kpi-grid",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card",
              children: [
                jsx.jsxs("div", { className: "mpt-card-head", children: [jsx.jsx("span", { className: "mpt-card-title", children: "请求次数" }), jsx.jsx("span", { className: "mpt-brand-icon", style: { width: 26, height: 26, fontSize: 12 }, children: "⇄" })] }),
                jsx.jsx("div", { className: "mpt-kpi-val", children: mptFmtCompact(s.requests) }),
                jsx.jsxs("div", {
                  className: "mpt-kpi-sub",
                  children: [
                    jsx.jsxs("span", { style: { color: "var(--mpt-green)" }, children: [jsx.jsx("span", { className: "mpt-dot", style: { background: "var(--mpt-green)" } }), `${s.success} 成功`] }),
                    jsx.jsxs("span", { style: { color: s.errors > 0 ? "var(--mpt-red)" : "var(--mpt-muted)" }, children: [jsx.jsx("span", { className: "mpt-dot", style: { background: s.errors > 0 ? "var(--mpt-red)" : "var(--mpt-muted)" } }), `${s.errors} 错误`] }),
                  ],
                }),
                jsx.jsx("div", { className: "mpt-kpi-sub", children: `${s.retries} 重试错误${s.avgTps != null ? ` · 均速 ${s.avgTps} tok/s` : ""}` }),
                jsx.jsx(MirasimPowertoolsSparklineV1, { values: overview.sparklines.requests, color: "#3B82F6", idSuffix: "req" }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-card",
              children: [
                jsx.jsxs("div", { className: "mpt-card-head", children: [jsx.jsx("span", { className: "mpt-card-title", children: "累计 Token" }), jsx.jsx("span", { className: "mpt-brand-icon", style: { width: 26, height: 26, fontSize: 12 }, children: "▤" })] }),
                jsx.jsx("div", { className: "mpt-kpi-val", children: mptFmtCompact(s.totalTokens) }),
                jsx.jsx("div", { className: "mpt-kpi-sub", children: `${mptFmtCompact(s.inputTokens)} 输入 / ${mptFmtCompact(s.outputTokens)} 输出` }),
                jsx.jsxs("div", { className: "mpt-kpi-sub", children: ["缓存命中 ", jsx.jsx("strong", { style: { color: "var(--mpt-green)" }, children: `${s.cacheHitRate}%` }), ` (${mptFmtCompact(s.cacheReadTokens)})`] }),
                jsx.jsx(MirasimPowertoolsSparklineV1, { values: overview.sparklines.tokens, color: "#2563EB", idSuffix: "tok" }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-card",
              children: [
                jsx.jsxs("div", { className: "mpt-card-head", children: [jsx.jsx("span", { className: "mpt-card-title", children: "费用" }), jsx.jsx("span", { className: "mpt-brand-icon", style: { width: 26, height: 26, fontSize: 12 }, children: currency === "CNY" ? "¥" : "$" })] }),
                jsx.jsx("div", { className: "mpt-kpi-val", children: fmtMoney(s.costUsd) }),
                jsx.jsx("div", { className: "mpt-kpi-sub", children: `单次均价 ${fmtMoney(s.avgCostUsd)}` }),
                jsx.jsx("div", { className: "mpt-kpi-sub", children: `已定价 ${s.pricedCalls} / ${s.totalCalls} 次请求` }),
                jsx.jsx(MirasimPowertoolsSparklineV1, { values: overview.sparklines.cost, color: "#1D4ED8", idSuffix: "cost" }),
              ],
            }),
          ],
        }),
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card-head",
              children: [
                jsx.jsx("span", { className: "mpt-card-title", children: "用量热力图" }),
                jsx.jsx("div", {
                  className: "mpt-tabs",
                  children: [
                    { id: "tokens", label: "Token" },
                    { id: "requests", label: "请求" },
                    { id: "costUsd", label: "费用" },
                  ].map(m => jsx.jsx("button", {
                    type: "button",
                    className: "mpt-tab",
                    style: { padding: "3px 10px", fontSize: 11.5 },
                    "data-active": heatMetric === m.id ? "true" : "false",
                    onClick: () => setHeatMetric(m.id),
                    children: m.label,
                  }, m.id)),
                }),
              ],
            }),
            jsx.jsx("div", {
              className: "mpt-heat-grid",
              children: hm.cells.map((cell, idx) => jsx.jsx("div", {
                className: "mpt-heat-cell",
                style: { background: cellColor(cell[heatMetric]) },
                title: `${mptFmtTimeShort(cell.startMs)} - ${mptFmtTimeShort(cell.endMs)}\nToken: ${mptFmtCompact(cell.tokens)} · 请求: ${cell.requests} · 费用: ${fmtMoney(cell.costUsd)}`,
              }, idx)),
            }),
            jsx.jsx("div", {
              className: "mpt-heat-axis",
              children: tickIdxs.map((ti, k) => jsx.jsx("span", { children: hm.cells[ti] ? mptFmtTimeShort(hm.cells[ti].startMs) : "" }, k)),
            }),
          ],
        }),
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card-head",
              children: [
                jsx.jsx("span", { className: "mpt-card-title", children: "模型健康时间线" }),
                jsx.jsx("span", { style: { fontSize: 12, color: "var(--mpt-muted)", fontVariantNumeric: "tabular-nums" }, children: `${s.overallSuccessRate}% 成功` }),
              ],
            }),
            overview.modelHealth.length === 0
              ? jsx.jsx("div", { style: { color: "var(--mpt-muted)", fontSize: 12.5, padding: "10px 0" }, children: "当前时间窗口内暂无模型调用记录" })
              : overview.modelHealth.map(row => jsx.jsxs("div", {
                className: "mpt-health-row",
                children: [
                  jsx.jsx("span", { style: { fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--mpt-ink)" }, title: row.model, children: row.model }),
                  jsx.jsx("div", {
                    className: "mpt-health-slots",
                    children: row.slots.map((sl, si) => jsx.jsx("div", {
                      className: "mpt-health-slot",
                      style: {
                        background: sl.status === "ok" ? "#4ade80" : sl.status === "err" ? "#ef4444" : sl.status === "warn" ? "#f59e0b" : "var(--mpt-slot-empty)",
                        opacity: sl.status === "ok" ? 0.85 : 1,
                      },
                      title: `${row.model}\n${mptFmtTimeShort(sl.startMs)} - ${mptFmtTimeShort(sl.endMs)}\n成功: ${sl.ok} · 错误: ${sl.err} · 重试: ${sl.retries}`,
                    }, si)),
                  }),
                  jsx.jsx("span", { style: { textAlign: "right", fontSize: 12.5, fontVariantNumeric: "tabular-nums", color: "var(--mpt-ink-2)" }, children: `${row.successRate}%` }),
                ],
              }, row.model)),
          ],
        }),
        jsx.jsxs("div", {
          className: "mpt-donut-grid",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card",
              children: [
                jsx.jsx("div", { className: "mpt-card-head", children: jsx.jsx("span", { className: "mpt-card-title", children: "Token 分布" }) }),
                jsx.jsx(MirasimPowertoolsDonutV1, {
                  items: overview.distribution,
                  valueKey: "tokens",
                  centerTop: mptFmtCompact(s.totalTokens),
                  centerBottom: "Token",
                  formatVal: mptFmtCompact,
                }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-card",
              children: [
                jsx.jsx("div", { className: "mpt-card-head", children: jsx.jsx("span", { className: "mpt-card-title", children: "费用分布" }) }),
                jsx.jsx(MirasimPowertoolsDonutV1, {
                  items: [...overview.distribution].sort((a, b) => b.costUsd - a.costUsd),
                  valueKey: "costUsd",
                  centerTop: fmtMoney(s.costUsd),
                  centerBottom: `费用 (${currency})`,
                  formatVal: fmtMoney,
                }),
              ],
            }),
          ],
        }),
      ],
    });
  };

  const renderEvents = () => {
    const rows = eventsData?.rows || [];
    const models = eventsData?.models || [];
    return jsx.jsxs("div", {
      className: "mpt-card",
      children: [
        jsx.jsxs("div", {
          className: "mpt-filter-bar",
          style: { marginBottom: 12 },
          children: [
            jsx.jsxs("div", {
              style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },
              children: [
                jsx.jsx("input", {
                  className: "mpt-input",
                  style: { width: 210 },
                  placeholder: "搜索模型、报错或会话 ID…",
                  value: evSearch,
                  onChange: e => { setEvSearch(e.target.value); setEvPage(1); },
                }),
                jsx.jsxs("select", {
                  className: "mpt-select",
                  value: evModel,
                  onChange: e => { setEvModel(e.target.value); setEvPage(1); },
                  children: [
                    jsx.jsx("option", { value: "all", children: "全部模型" }),
                    models.map(m => jsx.jsx("option", { value: m, children: m }, m)),
                  ],
                }),
                jsx.jsxs("select", {
                  className: "mpt-select",
                  value: range,
                  onChange: e => { setRange(e.target.value); setEvPage(1); },
                  children: [
                    jsx.jsx("option", { value: "week_window", children: "本轮周限额" }),
                    jsx.jsx("option", { value: "24h", children: "最近 24 小时" }),
                    jsx.jsx("option", { value: "7d", children: "近 7 天" }),
                    jsx.jsx("option", { value: "30d", children: "近 30 天" }),
                    jsx.jsx("option", { value: "all", children: "全部" }),
                  ],
                }),
              ],
            }),
            jsx.jsx("span", { style: { fontSize: 12, color: "var(--mpt-muted)" }, children: `共 ${eventsData?.total ?? 0} 条记录` }),
          ],
        }),
        jsx.jsx("div", {
          style: { overflowX: "auto" },
          children: jsx.jsxs("table", {
            className: "mpt-table",
            children: [
              jsx.jsx("thead", {
                children: jsx.jsxs("tr", {
                  children: [
                    jsx.jsx("th", { children: "时间" }),
                    jsx.jsx("th", { children: "智能体" }),
                    jsx.jsx("th", { children: "模型" }),
                    jsx.jsx("th", { children: "状态" }),
                    jsx.jsx("th", { children: "输入 / 缓存" }),
                    jsx.jsx("th", { children: "输出" }),
                    jsx.jsx("th", { children: "速度" }),
                    jsx.jsx("th", { children: "耗时" }),
                    jsx.jsx("th", { children: "费用" }),
                  ],
                }),
              }),
              jsx.jsx("tbody", {
                children: rows.length === 0
                  ? jsx.jsx("tr", { children: jsx.jsx("td", { colSpan: 9, style: { textAlign: "center", padding: 32, color: "var(--mpt-muted)" }, children: loading ? "加载中…" : "没有匹配的事件记录" }) })
                  : rows.map(r => jsx.jsxs(React.Fragment, {
                    children: [
                      jsx.jsxs("tr", {
                        children: [
                          jsx.jsx("td", { style: { whiteSpace: "nowrap" }, children: mptFmtTimeShort(r.ts) }),
                          jsx.jsx("td", { children: r.agent }),
                          jsx.jsx("td", { style: { maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, title: r.rawModel || r.model, children: r.model }),
                          jsx.jsx("td", {
                            children: jsx.jsxs("span", {
                              style: { color: r.ok ? "var(--mpt-green)" : "var(--mpt-red)", whiteSpace: "nowrap" },
                              children: [jsx.jsx("span", { className: "mpt-dot", style: { background: r.ok ? "var(--mpt-green)" : "var(--mpt-red)" } }), r.ok ? (r.retries > 0 ? `成功(${r.retries}重试)` : "成功") : "错误"],
                            }),
                          }),
                          jsx.jsx("td", { children: `${mptFmtCompact(r.inputTokens)} / ${mptFmtCompact(r.cacheReadTokens)}` }),
                          jsx.jsx("td", { children: mptFmtCompact(r.outputTokens) }),
                          jsx.jsx("td", { style: { color: mptSpeedColor(r.tps, "semantic"), fontWeight: 600 }, children: r.tps != null ? `${r.tps} tok/s` : "—" }),
                          jsx.jsx("td", { children: mptFmtDur(r.durationMs) }),
                          jsx.jsx("td", { children: fmtMoney(r.costUsd) }),
                        ],
                      }),
                      (!r.ok || (r.retryErrors && r.retryErrors.length > 0)) && jsx.jsx("tr", {
                        children: jsx.jsx("td", {
                          colSpan: 9,
                          style: { background: "rgba(220,38,38,0.06)", color: "var(--mpt-red)", fontSize: 11.5 },
                          children: jsx.jsxs("div", {
                            style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 },
                            children: [
                              jsx.jsx("span", { style: { wordBreak: "break-word" }, children: r.error || (r.retryErrors || []).join(" | ") || "请求失败" }),
                              jsx.jsx("button", {
                                type: "button",
                                className: "mpt-btn",
                                style: { height: 24, fontSize: 11, flexShrink: 0 },
                                onClick: () => {
                                  const msg = r.error || (r.retryErrors || []).join("\n");
                                  try { navigator.clipboard?.writeText(msg); setCopiedId(r.id); setTimeout(() => setCopiedId(null), 1500); } catch {}
                                },
                                children: copiedId === r.id ? "已复制" : "复制报错",
                              }),
                            ],
                          }),
                        }),
                      }),
                    ],
                  }, r.id)),
              }),
            ],
          }),
        }),
        eventsData && eventsData.totalPages > 1 && jsx.jsxs("div", {
          style: { display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8, marginTop: 12 },
          children: [
            jsx.jsx("button", { type: "button", className: "mpt-btn", disabled: evPage <= 1, onClick: () => setEvPage(p => Math.max(1, p - 1)), children: "上一页" }),
            jsx.jsx("span", { style: { fontSize: 12, color: "var(--mpt-muted)" }, children: `第 ${evPage} / ${eventsData.totalPages} 页` }),
            jsx.jsx("button", { type: "button", className: "mpt-btn", disabled: evPage >= eventsData.totalPages, onClick: () => setEvPage(p => Math.min(eventsData.totalPages, p + 1)), children: "下一页" }),
          ],
        }),
      ],
    });
  };

  const renderQuota = () => {
    const q = quotaData;
    if (!q) return jsx.jsx("div", { className: "mpt-card", style: { textAlign: "center", padding: 48, color: "var(--mpt-muted)" }, children: loading ? "正在读取额度信息…" : "暂无额度数据" });
    return jsx.jsxs(React.Fragment, {
      children: [
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card-head",
              children: [
                jsx.jsx("span", { className: "mpt-card-title", children: "本轮周限额窗口统计" }),
                jsx.jsx("span", { style: { fontSize: 12, color: "var(--mpt-muted)" }, children: renderWindowLabel(q.window) }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-kpi-grid",
              children: [
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontSize: 12, color: "var(--mpt-muted)" }, children: "窗口内总请求" }), jsx.jsx("div", { className: "mpt-kpi-val", style: { fontSize: 22 }, children: mptFmtCompact(q.summary.requests) })] }),
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontSize: 12, color: "var(--mpt-muted)" }, children: "窗口内总 Token" }), jsx.jsx("div", { className: "mpt-kpi-val", style: { fontSize: 22 }, children: mptFmtCompact(q.summary.totalTokens) })] }),
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontSize: 12, color: "var(--mpt-muted)" }, children: "折算 API 价值" }), jsx.jsx("div", { className: "mpt-kpi-val", style: { fontSize: 22 }, children: fmtMoney(q.summary.costUsd) })] }),
              ],
            }),
          ],
        }),
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsx("div", { className: "mpt-card-head", children: jsx.jsx("span", { className: "mpt-card-title", children: "按模型消耗占比" }) }),
            q.distribution.map(item => jsx.jsxs("div", {
              style: { marginBottom: 10 },
              children: [
                jsx.jsxs("div", {
                  style: { display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 4 },
                  children: [
                    jsx.jsx("span", { style: { fontWeight: 500 }, children: `${item.model} (${item.calls} 次)` }),
                    jsx.jsx("span", { style: { color: "var(--mpt-muted)", fontVariantNumeric: "tabular-nums" }, children: `${mptFmtCompact(item.tokens)} · ${fmtMoney(item.costUsd)} (${item.tokenPct}%)` }),
                  ],
                }),
                jsx.jsx("div", {
                  style: { height: 7, borderRadius: 999, background: "var(--mpt-slot-empty)", overflow: "hidden" },
                  children: jsx.jsx("div", { style: { height: "100%", width: `${Math.min(100, item.tokenPct)}%`, background: item.color, borderRadius: 999 } }),
                }),
              ],
            }, item.model)),
          ],
        }),
      ],
    });
  };

  const renderPricing = () => {
    const customMap = settings.customPricing || {};
    const combined = [
      ...Object.entries(customMap).map(([model, r]) => ({ model, ...r, custom: true })),
      ...baselinePricing.filter(r => !customMap[r.model]).map(r => ({ ...r, custom: false })),
    ];
    return jsx.jsxs("div", {
      className: "mpt-card",
      children: [
        jsx.jsxs("div", {
          className: "mpt-card-head",
          children: [
            jsx.jsx("span", { className: "mpt-card-title", children: "模型单价表（USD / 1M Tokens）" }),
            jsx.jsxs("div", {
              style: { display: "flex", alignItems: "center", gap: 8 },
              children: [
                jsx.jsxs("select", {
                  className: "mpt-select",
                  value: currency,
                  onChange: e => patchSettings({ currency: e.target.value }),
                  children: [
                    jsx.jsx("option", { value: "USD", children: "美元 (USD $)" }),
                    jsx.jsx("option", { value: "CNY", children: "人民币 (CNY ¥)" }),
                  ],
                }),
                jsx.jsx("input", {
                  className: "mpt-input",
                  style: { width: 76 },
                  type: "number",
                  step: "0.05",
                  value: fx,
                  title: "USD -> CNY 汇率",
                  onChange: e => { const v = Number(e.target.value); if (v > 0 && v < 100) patchSettings({ fxRateCny: v }); },
                }),
              ],
            }),
          ],
        }),
        jsx.jsxs("div", {
          style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 14, padding: 10, borderRadius: 10, background: "var(--mpt-card-alt)" },
          children: [
            jsx.jsx("input", { className: "mpt-input", style: { width: 170 }, placeholder: "模型名/前缀 (如 glm-5)", value: newModelKey, onChange: e => setNewModelKey(e.target.value) }),
            jsx.jsx("input", { className: "mpt-input", style: { width: 72 }, placeholder: "输入$", value: newIn, onChange: e => setNewIn(e.target.value) }),
            jsx.jsx("input", { className: "mpt-input", style: { width: 72 }, placeholder: "输出$", value: newOut, onChange: e => setNewOut(e.target.value) }),
            jsx.jsx("input", { className: "mpt-input", style: { width: 76 }, placeholder: "缓存读$", value: newCr, onChange: e => setNewCr(e.target.value) }),
            jsx.jsx("input", { className: "mpt-input", style: { width: 76 }, placeholder: "缓存写$", value: newCw, onChange: e => setNewCw(e.target.value) }),
            jsx.jsx("button", {
              type: "button",
              className: "mpt-btn mpt-btn-primary",
              onClick: () => {
                const k = newModelKey.trim().toLowerCase();
                if (!k) return;
                patchSettings({ customPricing: { ...customMap, [k]: { input: Number(newIn) || 0, output: Number(newOut) || 0, cacheRead: Number(newCr) || 0, cacheWrite: Number(newCw) || 0 } } });
                setNewModelKey("");
              },
              children: "添加/覆盖单价",
            }),
            savingMsg && jsx.jsx("span", { style: { fontSize: 12, color: "var(--mpt-green)" }, children: savingMsg }),
          ],
        }),
        jsx.jsx("div", {
          style: { maxHeight: 420, overflowY: "auto" },
          children: jsx.jsxs("table", {
            className: "mpt-table",
            children: [
              jsx.jsx("thead", {
                children: jsx.jsxs("tr", {
                  children: [
                    jsx.jsx("th", { children: "模型" }),
                    jsx.jsx("th", { children: "输入 ($/1M)" }),
                    jsx.jsx("th", { children: "输出 ($/1M)" }),
                    jsx.jsx("th", { children: "缓存读取 ($/1M)" }),
                    jsx.jsx("th", { children: "缓存写入 ($/1M)" }),
                    jsx.jsx("th", { children: "操作" }),
                  ],
                }),
              }),
              jsx.jsx("tbody", {
                children: combined.map(r => jsx.jsxs("tr", {
                  children: [
                    jsx.jsxs("td", { style: { fontWeight: 500 }, children: [r.model, r.custom && jsx.jsx("span", { style: { marginLeft: 6, fontSize: 10.5, padding: "1px 6px", borderRadius: 999, background: "var(--mpt-accent-soft)", color: "var(--mpt-accent)" }, children: "自定义" })] }),
                    jsx.jsx("td", { children: `$${r.input}` }),
                    jsx.jsx("td", { children: `$${r.output}` }),
                    jsx.jsx("td", { children: `$${r.cacheRead ?? 0}` }),
                    jsx.jsx("td", { children: `$${r.cacheWrite ?? r.input}` }),
                    jsx.jsx("td", {
                      children: r.custom ? jsx.jsx("button", {
                        type: "button",
                        className: "mpt-btn",
                        style: { height: 24, fontSize: 11 },
                        onClick: () => {
                          const next = { ...customMap };
                          delete next[r.model];
                          patchSettings({ customPricing: next });
                        },
                        children: "恢复默认",
                      }) : jsx.jsx("span", { style: { color: "var(--mpt-muted)", fontSize: 11 }, children: "内置" }),
                    }),
                  ],
                }, r.model)),
              }),
            ],
          }),
        }),
      ],
    });
  };

  const renderSettings = () => {
    const wb = settings.workingBeam;
    const ct = settings.composerTps;
    const cr = settings.composerContextRing;
    const so = settings.sources;
    const pal = MIRASIM_POWERTOOLS_PALETTES[wb.palette] || MIRASIM_POWERTOOLS_PALETTES.gemini;
    const durSec = (2.6 * 100 / Math.max(40, Math.min(200, wb.speed || 100))).toFixed(2) + "s";
    return jsx.jsxs(React.Fragment, {
      children: [
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsxs("div", { className: "mpt-card-head", children: [jsx.jsx("span", { className: "mpt-card-title", children: "文本框「正在运行」流光动效" }), savingMsg && jsx.jsx("span", { style: { fontSize: 12, color: "var(--mpt-green)" }, children: savingMsg })] }),
            jsx.jsxs("div", {
              style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0" },
              children: [
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontSize: 13, fontWeight: 500 }, children: "开启运行时边框流光动效" }), jsx.jsx("div", { style: { fontSize: 12, color: "var(--mpt-muted)" }, children: "智能体正在生成或执行工具时，在输入框外圈展示流光动画" })] }),
                jsx.jsx("button", { type: "button", className: "mpt-switch", "data-on": wb.enabled ? "true" : "false", onClick: () => patchSettings({ workingBeam: { enabled: !wb.enabled } }) }),
              ],
            }),
            jsx.jsxs("div", {
              style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 },
              children: Object.entries(MIRASIM_POWERTOOLS_PALETTES).map(([key, info]) => jsx.jsxs("button", {
                type: "button",
                className: "mpt-agent-pill",
                "data-active": wb.palette === key ? "true" : "false",
                style: { display: "inline-flex", alignItems: "center", gap: 6 },
                onClick: () => patchSettings({ workingBeam: { palette: key } }),
                children: [
                  jsx.jsx("span", { style: { width: 12, height: 12, borderRadius: 999, background: `linear-gradient(135deg, ${info.stops[0]}, ${info.stops[2]})` } }),
                  info.label,
                ],
              }, key)),
            }),
            jsx.jsxs("div", {
              style: { display: "flex", alignItems: "center", gap: 12, marginTop: 12 },
              children: [
                jsx.jsx("span", { style: { fontSize: 12.5, color: "var(--mpt-muted)", width: 72 }, children: `流光速度 ${wb.speed}%` }),
                jsx.jsx("input", {
                  type: "range", min: 40, max: 200, step: 10, value: wb.speed,
                  style: { flex: 1, maxWidth: 260 },
                  onChange: e => patchSettings({ workingBeam: { speed: Number(e.target.value) } }),
                }),
              ],
            }),
            jsx.jsxs("div", {
              style: { position: "relative", marginTop: 14, padding: "14px 16px", borderRadius: 14, border: "1px solid var(--mpt-border-strong)", background: "var(--mpt-bg)", fontSize: 12.5, color: "var(--mpt-muted)" },
              children: [
                wb.enabled && jsx.jsxs("svg", {
                  className: "mpt-beam-svg",
                  viewBox: "0 0 400 48",
                  preserveAspectRatio: "none",
                  fill: "none",
                  style: { "--mpt-beam-dur": durSec },
                  children: [
                    jsx.jsx("defs", {
                      children: jsx.jsxs("linearGradient", {
                        id: "mpt-preview-grad", x1: "0%", y1: "0%", x2: "100%", y2: "100%",
                        children: [
                          jsx.jsx("stop", { offset: "0%", stopColor: pal.stops[0] }),
                          jsx.jsx("stop", { offset: "50%", stopColor: pal.stops[1] }),
                          jsx.jsx("stop", { offset: "100%", stopColor: pal.stops[2] }),
                        ],
                      }),
                    }),
                    jsx.jsx("rect", { className: "mpt-beam-stroke", x: 1, y: 1, width: 398, height: 46, rx: 14, ry: 14, pathLength: 100, stroke: "url(#mpt-preview-grad)", strokeWidth: 2.2, strokeLinecap: "round", strokeDasharray: "28 72" }),
                  ],
                }),
                wb.enabled ? "实时预览：智能体运行时的输入框边框流光效果" : "当前已关闭流光边框",
              ],
            }),
          ],
        }),
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsx("div", { className: "mpt-card-head", children: jsx.jsx("span", { className: "mpt-card-title", children: "输入框遥测与数据源" }) }),
            [
              { title: "输入框常驻实时 TPS 速度胶囊", desc: "在输入栏直接显示 tok/s 速度，悬停查看峰值速度 / TTFT / 缓存命中率", on: ct.enabled, toggle: () => patchSettings({ composerTps: { enabled: !ct.enabled } }) },
              { title: "输入框圆形上下文进度环", desc: "在速度胶囊左侧展示紧凑圆形上下文占用环（类似 agy-powertools）", on: cr.enabled, toggle: () => patchSettings({ composerContextRing: { enabled: !cr.enabled } }) },
              { title: "汇总 Mirasim 流量账本（Claude / Codex / BYOK）", desc: "读取本地 Mirasim 流量统计记录", on: so.mirasimTraffic, toggle: () => patchSettings({ sources: { mirasimTraffic: !so.mirasimTraffic } }) },
              { title: "汇总 Antigravity CLI 本地会话库", desc: "只读 ~/.gemini/antigravity-cli/conversations/*.db", on: so.antigravityCli, toggle: () => patchSettings({ sources: { antigravityCli: !so.antigravityCli } }) },
              { title: "汇总 Antigravity 桌面端本地会话库", desc: "只读 ~/.gemini/antigravity/conversations/*.db", on: so.antigravityDesktop, toggle: () => patchSettings({ sources: { antigravityDesktop: !so.antigravityDesktop } }) },
            ].map((item, idx) => jsx.jsxs("div", {
              style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 0", borderTop: idx > 0 ? "1px solid var(--mpt-border)" : "none" },
              children: [
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontSize: 13, fontWeight: 500 }, children: item.title }), jsx.jsx("div", { style: { fontSize: 12, color: "var(--mpt-muted)" }, children: item.desc })] }),
                jsx.jsx("button", { type: "button", className: "mpt-switch", "data-on": item.on ? "true" : "false", onClick: item.toggle }),
              ],
            }, item.title)),
            jsx.jsx("div", { style: { marginTop: 10, fontSize: 11.5, color: "var(--mpt-muted)" }, children: "快捷键：按 Alt + Shift + P 随时打开或关闭 Powertools 看板；设置保存在 ~/.mirasim-extras/powertools-settings.json，不改写原生 setting.json。" }),
          ],
        }),
      ],
    });
  };

  const modal = jsx.jsx("div", {
    className: "mpt-backdrop",
    "data-testid": "mirasim-powertools-modal",
    onMouseDown: e => { if (e.target === e.currentTarget) MirasimPowertoolsBusV1.closeModal(); },
    children: jsx.jsxs("div", {
      className: "mpt-modal",
      onMouseDown: e => e.stopPropagation(),
      children: [
        jsx.jsxs("div", {
          className: "mpt-header",
          children: [
            jsx.jsxs("div", {
              className: "mpt-brand",
              children: [
                jsx.jsx("span", {
                  className: "mpt-brand-icon",
                  children: jsx.jsxs("svg", {
                    width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round",
                    children: [
                      jsx.jsx("line", { x1: 4, y1: 7, x2: 20, y2: 7 }),
                      jsx.jsx("circle", { cx: 9, cy: 7, r: 2 }),
                      jsx.jsx("line", { x1: 4, y1: 17, x2: 20, y2: 17 }),
                      jsx.jsx("circle", { cx: 15, cy: 17, r: 2 }),
                    ],
                  }),
                }),
                jsx.jsx("span", { children: "Powertools" }),
              ],
            }),
            jsx.jsxs("div", {
              style: { display: "flex", alignItems: "center", gap: 8 },
              children: [
                jsx.jsx("div", {
                  className: "mpt-tabs",
                  children: tabs.map(t => jsx.jsx("button", {
                    type: "button",
                    className: "mpt-tab",
                    "data-active": tab === t.id ? "true" : "false",
                    onClick: () => MirasimPowertoolsBusV1.setTab(t.id),
                    children: t.label,
                  }, t.id)),
                }),
                jsx.jsx("button", {
                  type: "button",
                  className: "mpt-icon-btn",
                  title: "刷新数据",
                  onClick: () => loadData(),
                  children: jsx.jsxs("svg", {
                    className: loading ? "mpt-spin" : "",
                    width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round",
                    children: [
                      jsx.jsx("path", { d: "M21 12a9 9 0 1 1-2.64-6.36" }),
                      jsx.jsx("polyline", { points: "21 3 21 9 15 9" }),
                    ],
                  }),
                }),
                jsx.jsx("button", {
                  type: "button",
                  className: "mpt-icon-btn",
                  title: "关闭 (Esc)",
                  onClick: () => MirasimPowertoolsBusV1.closeModal(),
                  children: "✕",
                }),
              ],
            }),
          ],
        }),
        jsx.jsx("div", {
          className: "mpt-body",
          children: tab === "overview" ? renderOverview()
            : (tab === "requests" || tab === "errors") ? renderEvents()
            : tab === "quota" ? renderQuota()
            : tab === "pricing" ? renderPricing()
            : renderSettings(),
        }),
      ],
    }),
  });

  return __PORTAL__ && typeof document !== "undefined" ? __PORTAL__.createPortal(modal, document.body) : modal;
}

let MirasimPowertoolsModalOwnerId = 0;

function MirasimPowertoolsComposerV1({ composerRef, sessionKey, agent, busy, gauge }) {
  const React = __REACT__;
  const jsx = __JSX__;
  let client = null;
  try {
    const host = __CONTEXT__();
    client = host?.session?.client ?? null;
  } catch {}
  const [busTick, setBusTick] = React.useState(0);
  const [live, setLive] = React.useState(null);
  const [hoverPos, setHoverPos] = React.useState(null);
  const pillRef = React.useRef(null);
  const prevBusyRef = React.useRef(!!busy);
  const ownerIdRef = React.useRef(0);
  if (!ownerIdRef.current) ownerIdRef.current = ++MirasimPowertoolsModalOwnerId;

  React.useEffect(() => {
    mirasimPowertoolsEnsureStyle();
    MirasimPowertoolsBusV1.ensureSettings(client);
    const unreg = MirasimPowertoolsBusV1.registerOwner(ownerIdRef.current);
    const unsub = MirasimPowertoolsBusV1.subscribe(() => setBusTick(x => x + 1));
    return () => { unsub(); unreg(); };
  }, [client]);

  const fetchLive = React.useCallback(() => {
    if (!client || !sessionKey) return;
    MirasimPowertoolsBusV1.rpc(client, "sessionLive", { sessionKey, agent, busy: !!busy }, 10000)
      .then(data => { if (data) setLive(data); })
      .catch(() => {});
  }, [client, sessionKey, agent, busy]);

  React.useEffect(() => {
    setLive(null);
    if (!sessionKey) return;
    fetchLive();
  }, [sessionKey, agent, client]);

  React.useEffect(() => {
    const wasBusy = prevBusyRef.current;
    prevBusyRef.current = !!busy;
    if (busy) {
      fetchLive();
      const timer = setInterval(fetchLive, 2000);
      return () => clearInterval(timer);
    }
    if (wasBusy && !busy) {
      const t1 = setTimeout(fetchLive, 350);
      const t2 = setTimeout(fetchLive, 1500);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
  }, [busy, fetchLive]);

  const settings = MirasimPowertoolsBusV1.state.settings;
  const pct = gauge && typeof gauge.percent === "number" && Number.isFinite(gauge.percent)
    ? gauge.percent
    : (live?.context?.percent ?? null);
  const tps = live?.tps ?? live?.avgTps ?? null;
  const speedColor = mptSpeedColor(tps, settings.composerTps.tone);
  const ringR = 5.5, ringC = 2 * Math.PI * ringR;
  const ringFill = pct != null ? Math.min(100, Math.max(0, pct)) / 100 * ringC : 0;
  const ringColor = pct == null ? "var(--composer-ink-quiet, #94a3b8)" : pct >= 85 ? "#ef4444" : pct >= 65 ? "#f59e0b" : "#3b82f6";

  const showPopover = () => {
    const r = pillRef.current?.getBoundingClientRect();
    if (!r) return;
    setHoverPos({ left: Math.max(12, Math.min(window.innerWidth - 280, r.left)), bottom: window.innerHeight - r.top + 8 });
  };

  const isPrimaryOwner = MirasimPowertoolsBusV1.isOwner(ownerIdRef.current);

  const popover = hoverPos && __PORTAL__ && typeof document !== "undefined"
    ? __PORTAL__.createPortal(jsx.jsxs("div", {
      className: "mpt-popover",
      style: { left: hoverPos.left, bottom: hoverPos.bottom },
      children: [
        jsx.jsxs("div", {
          style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, paddingBottom: 6, borderBottom: "1px solid var(--edge-subtle, rgba(128,128,128,0.16))" },
          children: [
            jsx.jsx("strong", { style: { fontSize: 12.5 }, children: "会话实时遥测" }),
            jsx.jsx("span", { style: { fontSize: 11, color: busy ? "#16a34a" : "var(--fg-4, #64748b)" }, children: busy ? "● 运行中" : (live?.model || agent || "就绪") }),
          ],
        }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "最新速度" }), jsx.jsx("span", { className: "mpt-pop-v", style: { color: speedColor }, children: live?.tps != null ? `${live.tps} tok/s` : "—" })] }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "会话均速" }), jsx.jsx("span", { className: "mpt-pop-v", children: live?.avgTps != null ? `${live.avgTps} tok/s` : "—" })] }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "峰值速度" }), jsx.jsx("span", { className: "mpt-pop-v", children: live?.peakTps != null ? `${live.peakTps} tok/s` : "—" })] }),
        live?.avgTtftMs != null && jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "平均首字延迟" }), jsx.jsx("span", { className: "mpt-pop-v", children: mptFmtDur(live.avgTtftMs) })] }),
        live?.cacheHitRate != null && jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "缓存命中率" }), jsx.jsx("span", { className: "mpt-pop-v", style: { color: "#16a34a" }, children: `${live.cacheHitRate}%` })] }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "请求 / 输出" }), jsx.jsx("span", { className: "mpt-pop-v", children: live ? `${live.requestCount} 次 · ${mptFmtCompact(live.totalOutputTokens)}` : "—" })] }),
        live && jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "本会话估算费用" }), jsx.jsx("span", { className: "mpt-pop-v", children: mptFmtMoney(live.totalCostUsd, settings.currency, settings.fxRateCny) })] }),
        jsx.jsx("div", { style: { marginTop: 6, paddingTop: 6, borderTop: "1px solid var(--edge-subtle, rgba(128,128,128,0.16))", fontSize: 11, color: "var(--fg-4, #64748b)" }, children: "点击打开 Powertools 用量看板 · Alt+Shift+P" }),
      ],
    }), document.body)
    : null;

  return jsx.jsxs("div", {
    className: "mpt-composer-group",
    "data-mirasim-powertools": "v1",
    children: [
      jsx.jsx(MirasimPowertoolsBeamV1, {
        composerRef,
        active: !!busy && !!settings.workingBeam.enabled,
        paletteKey: settings.workingBeam.palette,
        speed: settings.workingBeam.speed,
      }),
      settings.composerContextRing.enabled && pct != null && jsx.jsxs("button", {
        type: "button",
        className: "mpt-pill",
        "data-testid": "mirasim-powertools-ctx",
        onClick: () => MirasimPowertoolsBusV1.openModal("overview"),
        title: live?.context ? `上下文 ${Math.round(pct)}% (${mptFmtCompact(live.context.usedTokens)} / ${mptFmtCompact(live.context.maxTokens)}) · 点击打开 Powertools` : `上下文 ${Math.round(pct)}% · 点击打开 Powertools`,
        children: [
          jsx.jsxs("svg", {
            width: 14, height: 14, viewBox: "0 0 14 14",
            children: [
              jsx.jsx("circle", { cx: 7, cy: 7, r: ringR, fill: "none", stroke: "currentColor", strokeOpacity: 0.22, strokeWidth: 2 }),
              jsx.jsx("circle", { cx: 7, cy: 7, r: ringR, fill: "none", stroke: ringColor, strokeWidth: 2, strokeLinecap: "round", strokeDasharray: `${ringFill} ${ringC}`, transform: "rotate(-90 7 7)" }),
            ],
          }),
          jsx.jsx("span", { children: `${Math.round(pct)}%` }),
        ],
      }),
      settings.composerTps.enabled && jsx.jsxs("button", {
        ref: pillRef,
        type: "button",
        className: "mpt-pill",
        "data-testid": "mirasim-powertools-tps",
        style: { color: tps != null ? speedColor : undefined },
        onMouseEnter: showPopover,
        onMouseLeave: () => setHoverPos(null),
        onClick: () => { setHoverPos(null); MirasimPowertoolsBusV1.openModal("overview"); },
        children: [
          busy && jsx.jsx("span", { className: "mpt-live-dot" }),
          jsx.jsxs("svg", {
            width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round",
            children: [
              jsx.jsx("circle", { cx: 12, cy: 12, r: 9 }),
              jsx.jsx("path", { d: "M12 12l4-3" }),
              jsx.jsx("path", { d: "M8 16h8" }),
            ],
          }),
          jsx.jsx("span", { children: tps != null ? `${tps.toFixed(1)} tok/s` : (busy ? "运行中" : "用量") }),
        ],
      }),
      !settings.composerTps.enabled && !settings.composerContextRing.enabled && jsx.jsx("button", {
        type: "button",
        className: "mpt-pill",
        "data-testid": "mirasim-powertools-open",
        title: "打开 Powertools (Alt+Shift+P)",
        onClick: () => MirasimPowertoolsBusV1.openModal("overview"),
        children: jsx.jsxs("svg", {
          width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round",
          children: [
            jsx.jsx("line", { x1: 4, y1: 7, x2: 20, y2: 7 }),
            jsx.jsx("circle", { cx: 9, cy: 7, r: 2 }),
            jsx.jsx("line", { x1: 4, y1: 17, x2: 20, y2: 17 }),
            jsx.jsx("circle", { cx: 15, cy: 17, r: 2 }),
          ],
        }),
      }),
      popover,
      isPrimaryOwner && jsx.jsx(MirasimPowertoolsDashboardModalV1, { client }),
    ],
  });
}
