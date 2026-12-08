/* mirasim-powertools:frontend-v1 */
const MirasimPowertoolsBusV1 = (() => {
  const g = typeof window !== "undefined" ? window : globalThis;
  if (g.__mirasimPowertoolsBusV1) return g.__mirasimPowertoolsBusV1;
  const listeners = new Set();
  const state = {
    open: false,
    tab: "overview",
    drillFilter: null,
    settings: {
      workingBeam: { enabled: true, palette: "gemini", speed: 100, awaitingGlow: true },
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
  function openModal(tab, drillFilter) {
    state.open = true;
    if (tab) state.tab = tab;
    if (drillFilter !== undefined) state.drillFilter = drillFilter;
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
  function setDrillFilter(drillFilter) {
    state.drillFilter = drillFilter;
    emit();
  }
  function rpc(client, action, params = {}, timeoutMs = 20000) {
    const c = client || state.activeClient;
    if (!c) return Promise.reject(new Error("Host client unavailable"));
    if (c.connected === false) return Promise.reject(new Error("Host client offline"));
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
  const bus = { state, subscribe, emit, openModal, closeModal, setTab, setDrillFilter, rpc, ensureSettings, updateSettings, registerOwner, isOwner };
  g.__mirasimPowertoolsBusV1 = bus;
  return bus;
})();

const MIRASIM_POWERTOOLS_PALETTES = {
  gemini: {
    label: "Gemini",
    stops: ["#4285F4", "#9B72CB", "#EA4335", "#FA8C32", "#FBBC05", "#34A853"],
    rgba: [
      [0.26, 0.52, 0.96, 1],
      [0.61, 0.45, 0.80, 1],
      [0.92, 0.26, 0.21, 1],
      [0.98, 0.55, 0.20, 1],
      [0.98, 0.74, 0.02, 1],
      [0.20, 0.66, 0.33, 1],
    ],
  },
  aurora: {
    label: "极光 Aurora",
    stops: ["#29E09E", "#26BDFA", "#7561FA", "#DB70FA"],
    rgba: [
      [0.16, 0.88, 0.62, 1],
      [0.15, 0.74, 0.98, 1],
      [0.46, 0.38, 0.98, 1],
      [0.86, 0.44, 0.98, 1],
    ],
  },
  colorful: {
    label: "炫彩 Colorful",
    stops: ["#33D170", "#2E94F2", "#AD57F2", "#FA57A3", "#FA9E38"],
    rgba: [
      [0.20, 0.82, 0.44, 1],
      [0.18, 0.58, 0.95, 1],
      [0.68, 0.34, 0.95, 1],
      [0.98, 0.34, 0.64, 1],
      [0.98, 0.62, 0.22, 1],
    ],
  },
  neon: {
    label: "霓虹 Neon",
    stops: ["#00D6FA", "#4766FF", "#D133FA", "#FA3394"],
    rgba: [
      [0.00, 0.84, 0.98, 1],
      [0.28, 0.40, 1.00, 1],
      [0.82, 0.20, 0.98, 1],
      [0.98, 0.20, 0.58, 1],
    ],
  },
  accent: {
    label: "跟随主题",
    stops: ["#3B69CF", "#5B87E8", "#7DA3F5", "#3B69CF"],
    rgba: null,
  },
};

const MPT_BEAM_VERT_SRC = "attribute vec2 a_pos;void main(){gl_Position=vec4(a_pos,0.0,1.0);}";
const MPT_BEAM_FRAG_SRC = `
precision highp float;
const float PI = 3.14159265359;
uniform vec2 u_res;
uniform float u_dpr;
uniform vec2 u_size;
uniform float u_pad;
uniform float u_radius;
uniform float u_phase;
uniform float u_arc;
uniform float u_glow;
uniform float u_intensity;
uniform float u_fade;
uniform float u_dark;
uniform float u_breathe;
uniform vec4 u_colors[8];
uniform int u_count;
float sdRoundedBox(vec2 p, vec2 hs, float r) {
  vec2 q = abs(p) - (hs - r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}
float perimeterParam(vec2 p, vec2 hs, float r) {
  vec2 ih = max(hs - r, vec2(0.0));
  float q = PI * r * 0.5;
  float L = 4.0 * ih.x + 4.0 * ih.y + 4.0 * q;
  float baseBL = ih.y + q + 2.0 * ih.x;
  float baseL = baseBL + q;
  float baseTL = baseL + 2.0 * ih.y;
  float baseTR = baseTL + q + 2.0 * ih.x;
  vec2 ap = abs(p);
  float s;
  if (ap.x > ih.x && ap.y > ih.y) {
    vec2 v = ap - ih;
    float ang = atan(v.y, v.x);
    if (p.x >= 0.0 && p.y >= 0.0) s = ih.y + r * ang;
    else if (p.x < 0.0 && p.y >= 0.0) s = baseBL + r * (PI * 0.5 - ang);
    else if (p.x < 0.0) s = baseTL + r * ang;
    else s = baseTR + r * (PI * 0.5 - ang);
  } else if ((hs.x - ap.x) < (hs.y - ap.y)) {
    if (p.x >= 0.0) s = p.y >= 0.0 ? p.y : L + p.y;
    else s = baseL + (ih.y - p.y);
  } else {
    if (p.y >= 0.0) s = ih.y + q + (ih.x - p.x);
    else s = baseTL + q + (p.x + ih.x);
  }
  return fract(s / max(L, 0.001));
}
vec4 getColor(int idx) {
  if (idx <= 0) return u_colors[0];
  if (idx == 1) return u_colors[1];
  if (idx == 2) return u_colors[2];
  if (idx == 3) return u_colors[3];
  if (idx == 4) return u_colors[4];
  if (idx == 5) return u_colors[5];
  if (idx == 6) return u_colors[6];
  return u_colors[7];
}
vec4 samplePalette(float t) {
  if (u_count <= 1) return u_colors[0];
  float x = clamp(t, 0.0, 1.0) * float(u_count - 1);
  int i = int(floor(x));
  if (i > u_count - 2) i = u_count - 2;
  float f = x - float(i);
  return mix(getColor(i), getColor(i + 1), f);
}
vec2 boundaryPoint(float s, vec2 hs, float r) {
  vec2 ih = max(hs - r, vec2(0.0));
  float q = PI * r * 0.5;
  float L = 4.0 * ih.x + 4.0 * ih.y + 4.0 * q;
  float rr = max(r, 0.001);
  s = s - L * floor(s / max(L, 0.001));
  float l = ih.y;
  if (s < l) return vec2(hs.x, s); s -= l;
  l = q; if (s < l) { float a = s / rr; return vec2(ih.x, ih.y) + r * vec2(cos(a), sin(a)); } s -= l;
  l = 2.0 * ih.x; if (s < l) return vec2(ih.x - s, hs.y); s -= l;
  l = q; if (s < l) { float a = PI * 0.5 + s / rr; return vec2(-ih.x, ih.y) + r * vec2(cos(a), sin(a)); } s -= l;
  l = 2.0 * ih.y; if (s < l) return vec2(-hs.x, ih.y - s); s -= l;
  l = q; if (s < l) { float a = PI + s / rr; return vec2(-ih.x, -ih.y) + r * vec2(cos(a), sin(a)); } s -= l;
  l = 2.0 * ih.x; if (s < l) return vec2(-ih.x + s, -hs.y); s -= l;
  l = q; if (s < l) { float a = PI * 1.5 + s / rr; return vec2(ih.x, -ih.y) + r * vec2(cos(a), sin(a)); } s -= l;
  return vec2(hs.x, -ih.y + s);
}
vec4 orbitGlowBlobs(vec2 p, float distIn, vec2 hs, float r, float sigmaBase) {
  vec2 ih = max(hs - r, vec2(0.0));
  float q = PI * r * 0.5;
  float L = 4.0 * ih.x + 4.0 * ih.y + 4.0 * q;
  float delta = u_arc * L / 48.0;
  float sigma = max(sigmaBase, 0.72 * delta);
  if (distIn > 3.0 * sigma) return vec4(0.0);
  float inv2s2 = 0.5 / (sigma * sigma);
  float norm = delta / (sigma * 2.50663);
  float start = 1.0 - u_arc;
  vec4 acc = vec4(0.0);
  for (int k = 0; k < 48; k++) {
    float t = (float(k) + 0.5) / 48.0;
    float sp = fract(start + t * u_arc + u_phase);
    vec2 pt = boundaryPoint(sp * L, hs, r);
    vec2 dv = p - pt;
    float g = exp(-dot(dv, dv) * inv2s2);
    if (g < 0.003) continue;
    float bell = pow(sin(PI * t), 1.6);
    vec4 c4 = samplePalette(t);
    float v = g * norm * bell * clamp(c4.a, 0.0, 1.0);
    acc += vec4(c4.rgb * v, v);
  }
  return acc;
}
void main() {
  if (u_fade <= 0.001) { gl_FragColor = vec4(0.0); return; }
  vec2 pos = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_dpr;
  vec2 hs = u_size * 0.5;
  float r = min(u_radius, min(hs.x, hs.y));
  vec2 p = pos - (vec2(u_pad) + hs);
  float sd = sdRoundedBox(p, hs, r);
  if (sd > u_pad) { gl_FragColor = vec4(0.0); return; }
  float distIn = max(0.0, -sd);
  float outsideMask = 1.0 - smoothstep(0.0, 4.4, max(0.0, sd));
  float insideMask = smoothstep(2.4, -0.4, sd);
  vec4 acc = vec4(0.0);
  float aParam = perimeterParam(p, hs, r);
  if (u_breathe > 0.5) {
    float wave = 0.5 + 0.5 * sin(u_phase * 2.0 * PI);
    float pulse = 0.42 + 0.58 * wave;
    float shimmer = 0.88 + 0.12 * sin(2.0 * PI * (aParam - u_phase * 0.5));
    float crispBoost = mix(1.06, 0.96, u_dark);
    float crisp = crispBoost * (1.0 - smoothstep(0.45, 2.05, abs(sd))) * smoothstep(2.1, -0.2, sd);
    float haloWt = mix(0.46, 0.62, u_dark);
    float halo = haloWt * exp(-distIn / max(u_glow * 0.18, 0.9)) * outsideMask;
    float innerSoft = mix(0.16, 0.28, u_dark) * exp(-distIn / max(u_glow * 0.55, 2.2)) * insideMask;
    vec4 c4 = samplePalette(0.5 + 0.42 * sin(2.0 * PI * (aParam + u_phase * 0.25)));
    float w = (crisp + halo + innerSoft) * pulse * shimmer * clamp(c4.a, 0.0, 1.0);
    acc += vec4(c4.rgb * w, w);
  } else {
    float tt = (fract(aParam - u_phase) - (1.0 - u_arc)) / u_arc;
    if (tt >= 0.0) {
      float profile = pow(sin(PI * clamp(tt, 0.0, 1.0)), 1.2);
      float crispBoost = mix(1.12, 1.0, u_dark);
      float crisp = crispBoost * (1.0 - smoothstep(0.45, 2.05, abs(sd))) * smoothstep(2.1, -0.2, sd);
      float haloWt = mix(0.46, 0.62, u_dark);
      float halo = haloWt * exp(-distIn / max(u_glow * 0.14, 0.7)) * outsideMask;
      vec4 c4 = samplePalette(tt);
      float w = (crisp + halo) * profile * clamp(c4.a, 0.0, 1.0);
      acc += vec4(c4.rgb * w, w);
    }
    vec4 blobs = orbitGlowBlobs(p, distIn, hs, r, max(u_glow, 0.001) * 0.72);
    float blobGain = mix(0.32, 0.54, u_dark) * max(insideMask, 0.24 * outsideMask);
    acc += blobGain * blobs;
  }
  float total = acc.a;
  if (total <= 0.0001) { gl_FragColor = vec4(0.0); return; }
  vec3 rgb = acc.rgb / total;
  float alpha = clamp(total * u_intensity * u_fade, 0.0, 1.0);
  gl_FragColor = vec4(rgb * alpha, alpha);
}
`;

let mptAccentCanvasCtx = null;
let mptAccentProbeEl = null;

function mptIsDarkMode() {
  try {
    const doc = document.documentElement;
    if (!doc) return false;
    if (doc.getAttribute?.("data-theme") === "dark") return true;
    if (doc.classList?.contains?.("dark")) return true;
    const cs = typeof getComputedStyle === "function" ? getComputedStyle(doc) : null;
    if (cs?.colorScheme?.includes?.("dark")) return true;
  } catch {}
  return false;
}

function mptResolveAccentRgb() {
  try {
    if (typeof document === "undefined" || typeof document.createElement !== "function") return [0.23, 0.41, 0.81];
    if (!mptAccentCanvasCtx) {
      const c = document.createElement("canvas");
      c.width = 1; c.height = 1;
      mptAccentCanvasCtx = c.getContext?.("2d", { willReadFrequently: true }) || null;
    }
    const readRgb = str => {
      if (!mptAccentCanvasCtx || !str) return null;
      mptAccentCanvasCtx.clearRect(0, 0, 1, 1);
      mptAccentCanvasCtx.fillStyle = "rgba(0,0,0,0)";
      mptAccentCanvasCtx.fillStyle = str;
      mptAccentCanvasCtx.fillRect(0, 0, 1, 1);
      const d = mptAccentCanvasCtx.getImageData(0, 0, 1, 1).data;
      return d[3] > 0 ? [d[0] / 255, d[1] / 255, d[2] / 255] : null;
    };
    if (!mptAccentProbeEl || mptAccentProbeEl.isConnected === false) {
      const el = document.createElement("span");
      el.setAttribute?.("aria-hidden", "true");
      el.style.cssText = "position:fixed;left:-9999px;top:-9999px;color:var(--brand-cta,var(--accent,#3b69cf));pointer-events:none;visibility:hidden";
      (document.head || document.body)?.append?.(el);
      mptAccentProbeEl = el;
    }
    const color = typeof getComputedStyle === "function" ? getComputedStyle(mptAccentProbeEl).color : "";
    const parsed = readRgb(color);
    if (parsed) return parsed;
  } catch {}
  return [0.23, 0.41, 0.81];
}

const MPT_AWAITING_RGBA = [
  [0.95, 0.55, 0.05, 1],
  [0.99, 0.75, 0.15, 1],
  [0.98, 0.62, 0.09, 1],
  [0.94, 0.48, 0.06, 1],
];

function mptResolveBeamRgba(paletteKey, mode) {
  if (mode === "awaiting") return MPT_AWAITING_RGBA;
  if (paletteKey === "accent") {
    const [r, g, b] = mptResolveAccentRgb();
    const hi = [Math.min(1, r * 1.18 + 0.14), Math.min(1, g * 1.18 + 0.14), Math.min(1, b * 1.18 + 0.14)];
    return [[r, g, b, 0.35], [r, g, b, 1], [hi[0], hi[1], hi[2], 1], [r, g, b, 0.35]];
  }
  const entry = MIRASIM_POWERTOOLS_PALETTES[paletteKey] || MIRASIM_POWERTOOLS_PALETTES.gemini;
  return entry.rgba || MIRASIM_POWERTOOLS_PALETTES.gemini.rgba;
}

const MPT_SOFTWARE_GL_RE = /(?:^|[^a-z0-9])(?:swiftshader|llvmpipe|softpipe|warp|lavapipe)(?:$|[^a-z0-9])|software\s+rasterizer|mesa\s+offscreen|chromium\s+cpu|microsoft\s+basic\s+render(?:\s+driver)?|google\s+swiftshader/i;
let mptBeamSoftwareGlDetected = false;

function mptIsSoftwareWebGl(gl) {
  if (!gl || typeof gl.getParameter !== "function") return false;
  try {
    const parts = [];
    const renderer = gl.getParameter(gl.RENDERER);
    if (typeof renderer === "string" && renderer) parts.push(renderer);
    const vendor = gl.getParameter(gl.VENDOR);
    if (typeof vendor === "string" && vendor) parts.push(vendor);
    const dbg = gl.getExtension?.("WEBGL_debug_renderer_info");
    if (dbg) {
      const unmaskedRenderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
      if (typeof unmaskedRenderer === "string" && unmaskedRenderer) parts.push(unmaskedRenderer);
      const unmaskedVendor = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL);
      if (typeof unmaskedVendor === "string" && unmaskedVendor) parts.push(unmaskedVendor);
    }
    return parts.length > 0 && MPT_SOFTWARE_GL_RE.test(parts.join(" | "));
  } catch {
    return false;
  }
}

function mptInitBeamGl(canvas) {
  if (mptBeamSoftwareGlDetected) return null;
  try {
    const ctxAttrs = {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      failIfMajorPerformanceCaveat: true,
    };
    const gl = canvas.getContext?.("webgl", ctxAttrs)
      || canvas.getContext?.("experimental-webgl", ctxAttrs);
    if (!gl) return null;
    if (mptIsSoftwareWebGl(gl)) {
      mptBeamSoftwareGlDetected = true;
      try { gl.getExtension?.("WEBGL_lose_context")?.loseContext?.(); } catch {}
      return null;
    }
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, MPT_BEAM_VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, MPT_BEAM_FRAG_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      try { gl.getExtension?.("WEBGL_lose_context")?.loseContext?.(); } catch {}
      return null;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      try { gl.getExtension?.("WEBGL_lose_context")?.loseContext?.(); } catch {}
      return null;
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);
    const u = name => gl.getUniformLocation(prog, name);
    return {
      gl, prog, buf,
      loc: {
        res: u("u_res"), dpr: u("u_dpr"), size: u("u_size"), pad: u("u_pad"), radius: u("u_radius"),
        phase: u("u_phase"), arc: u("u_arc"), glow: u("u_glow"), intensity: u("u_intensity"),
        fade: u("u_fade"), dark: u("u_dark"), breathe: u("u_breathe"), colors: u("u_colors[0]"), count: u("u_count"),
      },
    };
  } catch {
    return null;
  }
}

function mirasimPowertoolsEnsureStyle() {
  if (typeof document === "undefined" || document.getElementById("mirasim-powertools-style-v6")) return;
  for (const oldId of ["mirasim-powertools-style-v1", "mirasim-powertools-style-v3", "mirasim-powertools-style-v5"]) {
    const old = document.getElementById(oldId);
    if (old) old.remove();
  }
  const style = document.createElement("style");
  style.id = "mirasim-powertools-style-v6";
  style.textContent = `
@keyframes mpt-beam-dash {
  from { stroke-dashoffset: 100; }
  to { stroke-dashoffset: 0; }
}
@keyframes mpt-beam-breathe {
  0%, 100% { opacity: 0.42; }
  50% { opacity: 1; }
}
@keyframes mpt-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: .45; transform: scale(.82); }
}
@keyframes mpt-pop-in {
  from { opacity: 0; transform: translateY(4px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes mpt-sheet-in {
  from { opacity: 0; transform: scale(0.985); }
  to { opacity: 1; transform: scale(1); }
}

/* Composer Working Beam (exact outer-border aligned WebGL canvas + SVG fallback) */
.mpt-beam-canvas, .mpt-beam-svg {
  position: absolute;
  pointer-events: none;
  z-index: 6;
  display: block;
}
.mpt-beam-svg {
  overflow: visible;
  transition: opacity 260ms ease;
}
.mpt-beam-stroke {
  animation: mpt-beam-dash var(--mpt-beam-dur, 2.8s) linear infinite;
}
.mpt-beam-breathe {
  animation: mpt-beam-breathe 2.4s ease-in-out infinite;
}
[data-pane-hidden] .mpt-beam-stroke,
[data-pane-hidden] .mpt-beam-breathe,
.pane-parked .mpt-beam-stroke,
.pane-parked .mpt-beam-breathe,
[inert] .mpt-beam-stroke,
[inert] .mpt-beam-breathe,
[hidden] .mpt-beam-stroke,
[hidden] .mpt-beam-breathe {
  animation-play-state: paused !important;
}
.mpt-awaiting-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 22px;
  padding: 0 8px;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  border: 1px solid color-mix(in srgb, var(--th-warn-dot, #d97706) 35%, transparent);
  background: var(--th-badge-warn-bg, color-mix(in srgb, var(--th-warn-dot, #d97706) 13%, transparent));
  color: var(--th-badge-warn-text, var(--th-warn, #b45309));
}
.mpt-awaiting-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--th-warn-dot, #f59e0b);
  animation: mpt-pulse 1.6s ease-in-out infinite;
  flex-shrink: 0;
}

/* Composer Inline Controls */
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
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  color: var(--composer-ink-quiet, var(--th-fg-4, #64748b));
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
}
.mpt-pill:hover, .mpt-pill[aria-expanded="true"] {
  background: var(--layer-hover, rgba(128,128,128,0.10));
  color: var(--th-fg, inherit);
}
.mpt-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--th-ok-dot, #16a34a);
  animation: mpt-pulse 1.2s ease-in-out infinite;
  flex-shrink: 0;
}

/* Session Stats Popover (matches agy-powertools Screenshots 1 & 2, native Mirasim palette) */
.mpt-popover {
  --mpt-bg: var(--surface-0, #ffffff);
  --mpt-bg-sub: var(--surface-1, #f7f7f8);
  --mpt-card: var(--th-panel, var(--surface-2, #ffffff));
  --mpt-dropdown: var(--th-dropdown, var(--surface-elev, var(--th-panel, #ffffff)));
  --mpt-border: var(--edge-subtle, rgba(24,24,27,0.10));
  --mpt-border-default: var(--edge-default, rgba(24,24,27,0.16));
  --mpt-ink: var(--th-fg, #18181b);
  --mpt-ink-2: var(--th-fg-2, #27272a);
  --mpt-muted: var(--th-fg-5, var(--th-fg-4, #71717a));
  --mpt-accent: var(--brand-cta, #3b69cf);
  --mpt-ok: var(--th-ok, #38945f);
  --mpt-err: var(--th-err, #b93636);
  position: fixed;
  z-index: 99985;
  width: 286px;
  padding: 12px 14px 11px;
  border-radius: 14px;
  border: 1px solid var(--mpt-border-default);
  background: var(--mpt-dropdown);
  color: var(--mpt-ink);
  box-shadow: var(--elev-2, 0 14px 34px -10px rgba(0,0,0,0.22), 0 2px 8px rgba(0,0,0,0.08));
  font-size: 12.5px;
  line-height: 1.4;
  animation: mpt-pop-in 150ms cubic-bezier(.22,1,.36,1);
  user-select: text;
}
.mpt-pop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.mpt-pop-title {
  font-size: 12px;
  font-weight: 500;
  color: var(--mpt-muted);
}
.mpt-pop-dash-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 7px;
  border-radius: 6px;
  border: 1px solid var(--mpt-border);
  background: var(--mpt-bg-sub);
  color: var(--mpt-ink-2);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
}
.mpt-pop-dash-btn:hover {
  border-color: color-mix(in srgb, var(--mpt-accent) 40%, var(--mpt-border));
  color: var(--mpt-accent);
  background: color-mix(in srgb, var(--mpt-accent) 8%, var(--mpt-card));
}
.mpt-pop-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 0;
  font-size: 12.5px;
}
.mpt-pop-row.indent .mpt-pop-k {
  padding-left: 12px;
  font-size: 12px;
}
.mpt-pop-k {
  color: var(--mpt-muted);
  white-space: nowrap;
}
.mpt-pop-v {
  color: var(--mpt-ink);
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  text-align: right;
  white-space: nowrap;
}
.mpt-pop-divider {
  height: 1px;
  margin: 7px 0;
  background: var(--mpt-border);
}
.mpt-pop-more-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 0 3px;
  border: 0;
  background: transparent;
  color: var(--mpt-ink);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
}
.mpt-pop-more-btn:hover { color: var(--mpt-accent); }

/* Throughput Sparkline Inset Card inside Session Popover */
.mpt-spark-card {
  margin: 7px 0 8px;
  padding: 8px 10px 7px;
  border-radius: 10px;
  border: 1px solid var(--mpt-border);
  background: color-mix(in srgb, var(--mpt-bg-sub) 75%, transparent);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.mpt-spark-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  line-height: 1.35;
  font-variant-numeric: tabular-nums;
  min-height: 15px;
}
.mpt-spark-title { color: var(--mpt-muted); white-space: nowrap; }
.mpt-spark-meta { color: var(--mpt-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mpt-spark-meta strong { color: var(--mpt-ink); font-weight: 600; }
.mpt-spark-svg {
  width: 100%;
  height: 44px;
  display: block;
  overflow: visible;
  cursor: crosshair;
}
.mpt-spark-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 5px;
  border-top: 1px solid color-mix(in srgb, var(--mpt-border) 80%, transparent);
  font-size: 10.5px;
  color: var(--mpt-muted);
  font-variant-numeric: tabular-nums;
}
.mpt-spark-foot-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
}
.mpt-spark-tag {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--mpt-ink) 7%, transparent);
  color: var(--mpt-ink-2);
  font-size: 10px;
  font-weight: 500;
  line-height: 1.4;
  flex-shrink: 0;
}

/* Full Powertools Dashboard (Native Mirasim Surface Palette) */
.mpt-backdrop {
  --mpt-bg: var(--surface-0, #ffffff);
  --mpt-bg-sub: var(--surface-1, #f7f7f8);
  --mpt-card: var(--th-panel, var(--surface-2, #ffffff));
  --mpt-card-alt: var(--th-panel-alt, var(--surface-1, #fafafa));
  --mpt-card-hover: var(--th-panel-h, var(--surface-3, #f5f5f6));
  --mpt-control: var(--th-control-bg, var(--th-panel, #ffffff));
  --mpt-control-h: var(--th-control-bg-h, var(--th-panel-h, #f5f5f6));
  --mpt-border: var(--edge-subtle, rgba(24,24,27,0.10));
  --mpt-border-default: var(--edge-default, rgba(24,24,27,0.15));
  --mpt-border-strong: var(--edge-strong, rgba(24,24,27,0.24));
  --mpt-border-faint: var(--edge-faint, rgba(24,24,27,0.06));
  --mpt-ink: var(--th-fg, #18181b);
  --mpt-ink-2: var(--th-fg-2, #27272a);
  --mpt-ink-3: var(--th-fg-3, #3f3f46);
  --mpt-muted: var(--th-fg-5, var(--th-fg-4, #71717a));
  --mpt-faint: var(--th-fg-faint, #8f8f95);
  --mpt-accent: var(--brand-cta, #3b69cf);
  --mpt-ok: var(--th-ok, #38945f);
  --mpt-ok-dot: var(--th-ok-dot, #16a34a);
  --mpt-warn: var(--th-warn, #a88300);
  --mpt-err: var(--th-err, #b93636);
  --mpt-err-dot: var(--th-err-dot, #dc514e);
  --mpt-slot-empty: color-mix(in srgb, var(--mpt-ink) 6%, var(--mpt-bg-sub));
  position: fixed;
  inset: 0;
  z-index: 99990;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: var(--th-overlay, rgba(24, 24, 27, 0.36));
  backdrop-filter: blur(4px);
}
.mpt-modal {
  width: min(1140px, 95vw);
  height: min(880px, 92vh);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  border-radius: 16px;
  border: 1px solid var(--mpt-border-default);
  background: var(--mpt-bg);
  color: var(--mpt-ink);
  box-shadow: var(--elev-2, 0 24px 64px -16px rgba(0,0,0,0.28));
  overflow: hidden;
  animation: mpt-sheet-in 160ms cubic-bezier(.22,1,.36,1);
  font-family: inherit;
}

/* Header sitting cleanly directly on Mirasim surface-0 canvas */
.mpt-header-wrap {
  width: 100%;
  box-sizing: border-box;
  padding: 16px 24px 12px;
  background: var(--mpt-bg);
  border-bottom: 1px solid transparent;
  transition: border-color 140ms ease;
}
.mpt-header-wrap[data-scrolled="true"] {
  border-bottom-color: var(--mpt-border);
}
.mpt-header {
  width: 100%;
  max-width: 920px;
  margin-inline: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}
.mpt-modal[data-tab="requests"] .mpt-header,
.mpt-modal[data-tab="errors"] .mpt-header {
  max-width: 1040px;
}
.mpt-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: 1.25;
  color: var(--mpt-ink);
}
.mpt-brand-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--mpt-accent) 12%, var(--mpt-card));
  color: var(--mpt-accent);
  display: grid;
  place-items: center;
  flex: none;
}
.mpt-header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  min-width: 0;
}
.mpt-tabs {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  border: 1px solid var(--mpt-border);
  border-radius: 9999px;
  padding: 3px;
  gap: 2px;
  background: color-mix(in srgb, var(--mpt-bg-sub) 68%, transparent);
  user-select: none;
}
.mpt-tab {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 26px;
  padding: 0 11px;
  border-radius: 9999px;
  border: 0;
  background: transparent;
  color: var(--mpt-muted);
  font: inherit;
  font-size: 13px;
  font-weight: 400;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease, color 120ms ease;
}
.mpt-tab:hover:not([aria-current="page"]) {
  background: color-mix(in srgb, var(--mpt-ink) 5%, transparent);
  color: var(--mpt-ink);
}
.mpt-tab[aria-current="page"] {
  background: var(--mpt-card-hover);
  color: var(--mpt-ink);
  font-weight: 500;
}
.mpt-icon-circle {
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  border: 1px solid var(--mpt-border);
  background: var(--mpt-control);
  color: var(--mpt-muted);
  display: inline-grid;
  place-items: center;
  cursor: pointer;
  flex: none;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
}
.mpt-icon-circle:hover {
  background: var(--mpt-control-h);
  color: var(--mpt-ink);
  border-color: var(--mpt-border-default);
}

/* Main Scroll Canvas */
.mpt-body {
  box-sizing: border-box;
  width: 100%;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 6px 24px 28px;
  background: var(--mpt-bg);
  scrollbar-gutter: stable;
}
.mpt-container {
  width: 100%;
  max-width: 920px;
  margin-inline: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}
.mpt-modal[data-tab="requests"] .mpt-container,
.mpt-modal[data-tab="errors"] .mpt-container {
  max-width: 1040px;
}

/* Filter Row & Controls */
.mpt-filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.mpt-filter-left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  min-width: 0;
}
.mpt-select {
  appearance: none;
  -webkit-appearance: none;
  height: 34px;
  padding: 0 30px 0 13px;
  border-radius: 9999px;
  border: 1px solid var(--mpt-border-default);
  background-color: var(--mpt-control);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none' stroke='%238f8f95' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 4.5l3 3 3-3'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 11px center;
  color: var(--mpt-ink);
  font: inherit;
  font-size: 13px;
  outline: none;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.mpt-select:hover {
  background-color: var(--mpt-control-h);
  border-color: var(--mpt-border-strong);
}
.mpt-select-rect {
  border-radius: 8px;
}
.mpt-search {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  padding: 0 11px;
  border-radius: 8px;
  border: 1px solid var(--mpt-border-default);
  background: var(--mpt-control);
  color: var(--mpt-muted);
  flex: 1;
  min-width: 180px;
  transition: border-color 120ms ease, box-shadow 120ms ease;
}
.mpt-search:focus-within {
  border-color: var(--mpt-accent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--mpt-accent) 16%, transparent);
}
.mpt-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--mpt-ink);
  font: inherit;
  font-size: 13px;
  outline: none;
}
.mpt-search input::placeholder { color: var(--mpt-faint); }
.mpt-window-note {
  font-size: 12px;
  color: var(--mpt-muted);
  font-variant-numeric: tabular-nums;
}
.mpt-seg {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  gap: 2px;
  border-radius: 9999px;
  border: 1px solid var(--mpt-border);
  background: color-mix(in srgb, var(--mpt-bg-sub) 75%, transparent);
}
.mpt-seg-btn {
  height: 24px;
  padding: 0 10px;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  color: var(--mpt-muted);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease, color 120ms ease;
}
.mpt-seg-btn:hover { color: var(--mpt-ink); }
.mpt-seg-btn[aria-pressed="true"] {
  background: var(--mpt-card-hover);
  color: var(--mpt-ink);
  font-weight: 500;
}
.mpt-active-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.mpt-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 6px 0 10px;
  border-radius: 9999px;
  font-size: 11.5px;
  border: 1px solid color-mix(in srgb, var(--mpt-accent) 34%, var(--mpt-border));
  background: color-mix(in srgb, var(--mpt-accent) 10%, var(--mpt-card));
  color: var(--mpt-ink);
}
.mpt-chip-x {
  width: 16px;
  height: 16px;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  color: var(--mpt-muted);
  cursor: pointer;
  display: inline-grid;
  place-items: center;
  padding: 0;
  font-size: 13px;
  line-height: 1;
}
.mpt-chip-x:hover {
  background: color-mix(in srgb, var(--mpt-ink) 10%, transparent);
  color: var(--mpt-ink);
}

/* Cards */
.mpt-card {
  border: 1px solid var(--mpt-border);
  border-radius: 12px;
  background: var(--mpt-card);
  overflow: hidden;
  min-width: 0;
}
.mpt-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px 10px;
  flex-wrap: wrap;
}
.mpt-card-head h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.35;
  color: var(--mpt-ink);
}
.mpt-muted {
  color: var(--mpt-muted);
  font-size: 12px;
  line-height: 1.45;
}

/* 3 KPI Metric Cards (matches Screenshot 3 faint top-left accent wash + top-right icon badge) */
.mpt-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
@media (max-width: 780px) {
  .mpt-metrics { grid-template-columns: 1fr; }
}
.mpt-metric {
  padding: 15px 16px 13px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  background: linear-gradient(155deg, color-mix(in srgb, var(--mpt-accent) 4.5%, var(--mpt-card)) 0%, var(--mpt-card) 48%);
}
.mpt-metric-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.mpt-metric-label {
  font-size: 12.5px;
  color: var(--mpt-muted);
  font-weight: 400;
}
.mpt-metric-icon {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  flex: none;
  color: var(--mpt-accent);
  background: color-mix(in srgb, var(--mpt-accent) 11%, var(--mpt-card));
}
.mpt-value {
  font-size: 26px;
  line-height: 1.2;
  font-weight: 600;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--mpt-ink);
}
.mpt-metric-sub {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  color: var(--mpt-muted);
  font-variant-numeric: tabular-nums;
  min-height: 36px;
}
.mpt-status-inline {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.mpt-dot-ok { color: var(--mpt-ok); display: inline-flex; align-items: center; gap: 5px; }
.mpt-dot-err { color: var(--mpt-err); display: inline-flex; align-items: center; gap: 5px; }
.mpt-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex: none;
  display: inline-block;
}
.mpt-spark {
  width: 100%;
  height: 34px;
  display: block;
  margin-top: auto;
}

/* Heatmap (7 rows x 53 cols column-major, matching Screenshot 3) */
.mpt-heat {
  padding: 2px 16px 15px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  overflow-x: auto;
}
.mpt-heat-grid {
  display: grid;
  gap: 4px;
  grid-template-rows: repeat(7, 1fr);
  grid-auto-flow: column;
  grid-auto-columns: minmax(7px, 1fr);
  min-width: 460px;
  aspect-ratio: 53 / 7;
  width: 100%;
}
.mpt-heat-cell {
  border-radius: 3px;
  min-width: 0;
  min-height: 7px;
  background: var(--mpt-slot-empty);
  transition: transform 100ms ease;
}
.mpt-heat-cell:hover { transform: scale(1.16); }
.mpt-heat-axis {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 460px;
  font-size: 10.5px;
  color: var(--mpt-muted);
  font-variant-numeric: tabular-nums;
}

/* Model Health Timeline (32 slots, matching Screenshot 3) */
.mpt-health {
  padding: 2px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.mpt-health-row {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr) 44px;
  align-items: center;
  gap: 12px;
  font-size: 12px;
}
.mpt-health-rail {
  display: grid;
  grid-template-columns: repeat(32, minmax(0, 1fr));
  gap: 3px;
}
.mpt-health-cell {
  height: 16px;
  border-radius: 3px;
  background: var(--mpt-slot-empty);
}
.mpt-health-cell[data-s="ok"] { background: #5cb860; }
.mpt-health-cell[data-s="err"] { background: #ef4444; }
.mpt-health-cell[data-s="warn"] { background: #f59e0b; }

/* Distribution Donuts (Token & Cost side-by-side) */
.mpt-grid2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
@media (max-width: 780px) {
  .mpt-grid2 { grid-template-columns: 1fr; }
}
.mpt-dist-card {
  padding: 2px 16px 16px;
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr);
  gap: 16px;
  align-items: center;
  min-width: 0;
}
.mpt-donut {
  position: relative;
  width: 132px;
  max-width: 100%;
  aspect-ratio: 1;
  flex: none;
}
.mpt-donut-lg { width: 174px; }
.mpt-donut svg { width: 100%; height: 100%; display: block; }
.mpt-donut-total {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  pointer-events: none;
  padding: 14px;
}
.mpt-donut-total strong {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  color: var(--mpt-ink);
}
.mpt-donut-lg .mpt-donut-total strong { font-size: 20px; }
.mpt-donut-total span {
  font-size: 11px;
  color: var(--mpt-muted);
  margin-top: 2px;
  max-width: 90%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mpt-donut-seg {
  fill: none;
  cursor: pointer;
  transition: opacity 140ms ease;
}
.mpt-donut-seg[data-dim="true"] { opacity: 0.25; }
.mpt-dist-legend {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.mpt-dist-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) max-content 44px;
  align-items: center;
  column-gap: 10px;
  font-size: 12.5px;
  padding: 3px 6px;
  margin: 0 -6px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 120ms ease;
}
.mpt-dist-row:hover { background: var(--mpt-card-hover); }
.mpt-dist-name {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  color: var(--mpt-ink);
}
.mpt-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mpt-num {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* Project Usage Breakdown (matches Screenshot 2!) */
.mpt-projects {
  padding: 4px 16px 16px;
  display: grid;
  grid-template-columns: minmax(190px, 232px) minmax(0, 1fr);
  gap: 22px;
  align-items: center;
  min-width: 0;
}
@media (max-width: 780px) {
  .mpt-projects { grid-template-columns: 1fr; }
}
.mpt-project-donut-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
.mpt-project-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.mpt-project-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 11px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: color-mix(in srgb, var(--mpt-bg-sub) 66%, transparent);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.mpt-project-row:hover {
  background: color-mix(in srgb, var(--mpt-bg-sub) 95%, transparent);
  border-color: var(--mpt-border);
}
.mpt-project-row[data-selected="true"] {
  border-color: color-mix(in srgb, var(--mpt-accent) 48%, var(--mpt-border));
  background: color-mix(in srgb, var(--mpt-accent) 7%, var(--mpt-card));
}
.mpt-project-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12.5px;
  min-width: 0;
}
.mpt-project-name {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  font-weight: 500;
  color: var(--mpt-ink);
}
.mpt-project-share {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--mpt-muted);
  font-variant-numeric: tabular-nums;
  flex: none;
}
.mpt-project-stats {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex: none;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.mpt-project-heat {
  display: grid;
  grid-template-columns: repeat(28, minmax(0, 1fr));
  gap: 3px;
  width: 100%;
}
.mpt-project-cell {
  height: 11px;
  border-radius: 2.5px;
  background: var(--mpt-slot-empty);
  min-width: 0;
}
.mpt-project-axis {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  color: var(--mpt-muted);
  font-variant-numeric: tabular-nums;
  padding: 2px 10px 0;
}
.mpt-drill-btn {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--mpt-muted);
  cursor: pointer;
  padding: 0;
  opacity: 0.55;
  flex: none;
  transition: opacity 120ms ease, background-color 120ms ease, color 120ms ease;
}
.mpt-drill-btn:hover {
  opacity: 1;
  background: color-mix(in srgb, var(--mpt-ink) 8%, transparent);
  color: var(--mpt-ink);
}

/* Tables (Model Data & Request Events — matches Screenshots 2 & 5!) */
.mpt-table-wrap {
  overflow-x: auto;
  max-width: 100%;
}
.mpt-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.mpt-table th {
  padding: 9px 12px;
  font-size: 12px;
  font-weight: 400;
  color: var(--mpt-muted);
  border-bottom: 1px solid var(--mpt-border);
  white-space: nowrap;
}
.mpt-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--mpt-border-faint);
  vertical-align: middle;
  color: var(--mpt-ink);
}
.mpt-table tbody tr:last-child td { border-bottom: 0; }
.mpt-table tbody tr:hover td {
  background: color-mix(in srgb, var(--mpt-bg-sub) 75%, transparent);
}
.mpt-table th.num, .mpt-table td.num { text-align: right; white-space: nowrap; }
.mpt-cost-th {
  text-decoration: underline dotted color-mix(in srgb, var(--mpt-muted) 65%, transparent);
  text-underline-offset: 3px;
  cursor: help;
}
.mpt-speed-stack {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1.3;
}
.mpt-speed-main { font-weight: 500; color: var(--mpt-ink); }
.mpt-speed-sub { font-size: 11px; color: var(--mpt-muted); }
.mpt-cache-hit[data-tone="high"] { color: var(--mpt-ok); font-weight: 500; }
.mpt-cache-hit[data-tone="low"] { color: var(--mpt-warn); font-weight: 500; }
.mpt-cache-hit[data-tone="drop"] { color: var(--mpt-err); font-weight: 600; }
.mpt-cache-drop-row td {
  background: color-mix(in srgb, var(--mpt-err) 6%, transparent);
}
.mpt-cache-drop-tag {
  display: inline-flex;
  align-items: center;
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
  background: color-mix(in srgb, var(--mpt-err) 14%, transparent);
  color: var(--mpt-err);
  margin-top: 2px;
}

/* Inputs, Buttons, Switches */
.mpt-input {
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--mpt-border-default);
  background: var(--mpt-control);
  color: var(--mpt-ink);
  font: inherit;
  font-size: 13px;
  outline: none;
}
.mpt-input:focus {
  border-color: var(--mpt-accent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--mpt-accent) 16%, transparent);
}
.mpt-btn {
  height: 32px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--mpt-border-default);
  background: var(--mpt-control);
  color: var(--mpt-ink);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.mpt-btn:hover:not(:disabled) {
  background: var(--mpt-control-h);
  border-color: var(--mpt-border-strong);
}
.mpt-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.mpt-btn-primary {
  border-color: var(--mpt-accent);
  background: var(--mpt-accent);
  color: var(--brand-cta-fg, #ffffff);
}
.mpt-btn-primary:hover:not(:disabled) {
  filter: brightness(1.06);
  background: var(--mpt-accent);
  border-color: var(--mpt-accent);
}
.mpt-switch {
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 9999px;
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
  border-radius: 9999px;
  background: #ffffff;
  transition: transform 160ms ease;
  box-shadow: 0 1px 2px rgba(0,0,0,0.22);
}
.mpt-switch[data-on="true"]::after { transform: translateX(16px); }

/* Settings Beam Live Preview Box */
.mpt-beam-preview-shell {
  position: relative;
  border-radius: 14px;
  border: 1px solid var(--mpt-border-default);
  background: var(--mpt-card);
  padding: 14px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  box-shadow: var(--elev-1, 0 4px 14px -6px rgba(0,0,0,0.12));
}
.mpt-setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--mpt-border-faint);
}
.mpt-setting-row:last-child { border-bottom: 0; }
`;
  document.head.appendChild(style);
}

/* Formatting helpers */
function mptFmtCompact(n, lowerK = false) {
  const v = Number(n) || 0;
  if (v >= 1e9) return (v / 1e9).toFixed(2) + "B";
  if (v >= 1e6) return (v / 1e6).toFixed(2) + "M";
  if (v >= 1e3) return (v / 1e3).toFixed(lowerK ? 1 : 2) + (lowerK ? "k" : "K");
  return String(Math.round(v));
}

function mptFmtMoney(usd, currency, fxRate) {
  const v = (Number(usd) || 0) * (currency === "CNY" ? (Number(fxRate) || 7.25) : 1);
  const sym = currency === "CNY" ? "¥" : "$";
  if (v >= 1000) return sym + v.toFixed(1);
  if (v >= 0.01 || v === 0) return sym + v.toFixed(2);
  return sym + v.toFixed(3);
}

function mptFmtMoneyShort(usd, currency, fxRate) {
  const v = (Number(usd) || 0) * (currency === "CNY" ? (Number(fxRate) || 7.25) : 1);
  const sym = currency === "CNY" ? "¥" : "$";
  if (v >= 100) return sym + v.toFixed(2);
  if (v >= 0.01) return sym + v.toFixed(2);
  if (v > 0) return sym + v.toFixed(3);
  return sym + "0.00";
}

function mptFmtDateFull(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  const d = new Date(ms);
  const p = x => String(x).padStart(2, "0");
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function mptFmtEventTime(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  const d = new Date(ms);
  const p = x => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function mptFmtAxisTick(ms, showTime) {
  if (!Number.isFinite(ms) || ms <= 0) return "";
  const d = new Date(ms);
  const p = x => String(x).padStart(2, "0");
  return showTime ? `${p(d.getHours())}:${p(d.getMinutes())}` : `${p(d.getMonth() + 1)}/${p(d.getDate())}`;
}

function mptFmtDurSec(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  if (ms < 1000) return (ms / 1000).toFixed(1) + "s";
  if (ms < 60000) return (ms / 1000).toFixed(1) + "s";
  const m = Math.floor(ms / 60000);
  const s = Math.round((ms % 60000) / 1000);
  return `${m}m${s}s`;
}

function mptFmtDurZh(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  if (ms < 60000) return (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + "秒";
  const m = Math.floor(ms / 60000);
  const s = Math.round((ms % 60000) / 1000);
  return s > 0 ? `${m}分${s}秒` : `${m}分`;
}

function mptSpeedColor(tps, tone) {
  if (tone === "muted" || tps == null) return "var(--composer-ink-quiet, var(--th-fg-4, #64748b))";
  if (tps >= 60) return "var(--th-ok, #16a34a)";
  if (tps >= 25) return "var(--brand-cta, #3b69cf)";
  if (tps >= 10) return "var(--th-warn, #a88300)";
  return "var(--th-err, #b93636)";
}

/* Crisp Icons */
function MptIconSliders({ size = 16 }) {
  const jsx = __JSX__;
  return jsx.jsxs("svg", {
    width: size, height: size, viewBox: "0 0 18 18", fill: "none",
    stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round",
    children: [
      jsx.jsx("line", { x1: 3, y1: 5, x2: 15, y2: 5 }),
      jsx.jsx("line", { x1: 3, y1: 9, x2: 15, y2: 9 }),
      jsx.jsx("line", { x1: 3, y1: 13, x2: 15, y2: 13 }),
      jsx.jsx("circle", { cx: 6.5, cy: 5, r: 1.6, fill: "var(--mpt-card, #fff)" }),
      jsx.jsx("circle", { cx: 11.5, cy: 9, r: 1.6, fill: "var(--mpt-card, #fff)" }),
      jsx.jsx("circle", { cx: 7.5, cy: 13, r: 1.6, fill: "var(--mpt-card, #fff)" }),
    ],
  });
}

function MptIconGauge({ size = 14 }) {
  const jsx = __JSX__;
  return jsx.jsxs("svg", {
    width: size, height: size, viewBox: "0 0 16 16", fill: "none",
    stroke: "currentColor", strokeWidth: 1.45, strokeLinecap: "round", strokeLinejoin: "round",
    children: [
      jsx.jsx("circle", { cx: 8, cy: 8, r: 6.2 }),
      jsx.jsx("path", { d: "M4.8 10.6a4.1 4.1 0 1 1 6.4 0", strokeOpacity: 0.45 }),
      jsx.jsx("path", { d: "M8 8l2.6-2.4" }),
      jsx.jsx("circle", { cx: 8, cy: 8, r: 0.9, fill: "currentColor", stroke: "none" }),
    ],
  });
}

function MptIconDrill({ size = 12 }) {
  const jsx = __JSX__;
  return jsx.jsxs("svg", {
    width: size, height: size, viewBox: "0 0 14 14", fill: "none",
    stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round",
    children: [
      jsx.jsx("path", { d: "M8.5 2.5h3v3" }),
      jsx.jsx("path", { d: "M6 8l5.5-5.5" }),
      jsx.jsx("path", { d: "M10.5 7.5v3a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h3" }),
    ],
  });
}

function MptIconRefresh({ size = 14 }) {
  const jsx = __JSX__;
  return jsx.jsxs("svg", {
    width: size, height: size, viewBox: "0 0 16 16", fill: "none",
    stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round",
    children: [
      jsx.jsx("path", { d: "M13.5 8a5.5 5.5 0 1 1-1.45-3.72" }),
      jsx.jsx("path", { d: "M13.5 2.75v2.75h-2.75" }),
    ],
  });
}

function MptIconSearch({ size = 14 }) {
  const jsx = __JSX__;
  return jsx.jsxs("svg", {
    width: size, height: size, viewBox: "0 0 16 16", fill: "none",
    stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round",
    children: [
      jsx.jsx("circle", { cx: 7.2, cy: 7.2, r: 4.8 }),
      jsx.jsx("path", { d: "M10.8 10.8l2.9 2.9" }),
    ],
  });
}

function mptReleaseBeamGl(st, loseCtx = false) {
  if (!st || !st.glState) return;
  try {
    const { gl, buf, prog } = st.glState;
    if (gl && !gl.isContextLost?.()) {
      if (buf) gl.deleteBuffer(buf);
      if (prog) gl.deleteProgram(prog);
      if (loseCtx) gl.getExtension?.("WEBGL_lose_context")?.loseContext?.();
    }
  } catch {}
  st.glState = null;
  st.glCanvas = null;
}

/* Exact WebGL SDF Composer Working Beam (running comet + awaiting warm amber breathing, multi-turn resilient!) */
function MirasimPowertoolsBeamV1({ composerRef, active, mode = "running", paletteKey, speed, portal = true }) {
  const React = __REACT__;
  const jsx = __JSX__;
  const canvasRef = React.useRef(null);
  const [box, setBox] = React.useState(null);
  const [fallback, setFallback] = React.useState("");
  const [everActive, setEverActive] = React.useState(Boolean(active));
  const gradId = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const speedScale = Math.max(0.4, Math.min(2.0, (Number(speed) || 100) / 100));
  const hostEl = composerRef?.current || null;
  const effMode = mode === "awaiting" ? "awaiting" : "running";

  const animRef = React.useRef({
    phase: 0.62,
    fade: 0,
    lastTs: 0,
    raf: 0,
    timer: 0,
    glState: null,
    glCanvas: null,
    glFailed: false,
    severeStreak: 0,
    active: false,
    mode: "running",
    box: null,
    paletteKey: "gemini",
    speedScale: 1,
  });

  React.useEffect(() => {
    if (active) setEverActive(true);
  }, [active]);

  React.useEffect(() => {
    const el = composerRef?.current;
    if (!el || (!active && !everActive)) return;
    const measure = () => {
      try {
        const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : { width: 0, height: 0 };
        const w = Math.round(el.offsetWidth || rect.width || 0);
        const h = Math.round(el.offsetHeight || rect.height || 0);
        if (w > 10 && h > 10) {
          const cs = typeof getComputedStyle === "function" ? getComputedStyle(el) : null;
          const r = parseFloat(cs?.borderRadius) || 14;
          const bt = parseFloat(cs?.borderTopWidth) || 0;
          const bl = parseFloat(cs?.borderLeftWidth) || 0;
          setBox(prev => (prev && prev.w === w && prev.h === h && prev.r === r && prev.bt === bt && prev.bl === bl)
            ? prev
            : { w, h, r: Math.min(r, h / 2), bt, bl });
        }
      } catch {}
    };
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    try { ro?.observe(el); } catch {}
    return () => { try { ro?.disconnect(); } catch {} };
  }, [composerRef, hostEl, active, everActive]);

  const pad = 6;
  const st = animRef.current;
  st.active = Boolean(active);
  st.mode = effMode;
  st.box = box;
  st.paletteKey = paletteKey || "gemini";
  st.speedScale = speedScale;

  React.useEffect(() => {
    if (!box || !everActive || fallback) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Always verify WebGL context belongs to the current live canvas DOM node!
    if (st.glState && (st.glCanvas !== canvas || st.glState.gl.isContextLost?.())) {
      mptReleaseBeamGl(st, true);
    }
    const ensureGl = () => {
      if (st.glState && (st.glCanvas !== canvas || st.glState.gl.isContextLost?.())) {
        mptReleaseBeamGl(st, true);
      }
      if (!st.glState && !st.glFailed) {
        const glState = mptInitBeamGl(canvas);
        if (glState) {
          st.glState = glState;
          st.glCanvas = canvas;
        } else {
          st.glFailed = true;
          setFallback(mptBeamSoftwareGlDetected ? "software" : "unavailable");
          return false;
        }
      }
      return Boolean(st.glState);
    };

    const BLUR_FRAME_MS = 50;
    const SEVERE_DRAW_MS = 25;
    const PANE_HIDDEN_SEL = "[data-pane-hidden], .pane-parked, [inert], [hidden]";
    let inViewport = true;
    const isVisible = () => {
      if (typeof document !== "undefined" && document.hidden) return false;
      if (!inViewport) return false;
      const target = composerRef?.current || canvas.parentElement || null;
      if (target) {
        if (target.isConnected === false) return false;
        if (target.closest?.(PANE_HIDDEN_SEL)) return false;
      } else if (canvas.isConnected === false) {
        return false;
      }
      return true;
    };
    const isFocused = () => typeof document === "undefined" || document.hasFocus?.() !== false;
    const perfNow = () => (typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now());
    const clearScheduled = () => {
      if (st.raf) { try { cancelAnimationFrame(st.raf); } catch {} st.raf = 0; }
      if (st.timer) { clearTimeout(st.timer); st.timer = 0; }
    };
    const flat = new Float32Array(32);
    let count = 0, paletteAt = -Infinity, lastDark = null, lastPalKey = null, lastMode = null;

    const scheduleNext = () => {
      if (!isVisible() || !(st.active || st.fade > 0.001)) return;
      if (isFocused()) {
        if (st.timer) { clearTimeout(st.timer); st.timer = 0; }
        if (!st.raf) st.raf = requestAnimationFrame(drawFrame);
      } else {
        if (st.raf) { try { cancelAnimationFrame(st.raf); } catch {} st.raf = 0; }
        if (!st.timer) {
          st.timer = setTimeout(() => {
            st.timer = 0;
            if (!isVisible() || !(st.active || st.fade > 0.001)) return;
            if (!st.raf) st.raf = requestAnimationFrame(drawFrame);
          }, BLUR_FRAME_MS);
        }
      }
    };

    const drawFrame = now => {
      st.raf = 0;
      if (!isVisible()) { st.lastTs = 0; return; }
      const ts = Number.isFinite(now) ? now : perfNow();
      const rawDt = st.lastTs ? (ts - st.lastTs) / 1000 : 0.016;
      const dt = Math.min(0.1, Math.max(0.001, rawDt));
      st.lastTs = ts;
      if (st.active) st.fade = Math.min(1, st.fade + dt / 0.32);
      else st.fade = Math.max(0, st.fade - dt / 0.55);
      const isAwaitingMode = st.mode === "awaiting";
      const cycleSec = isAwaitingMode ? 2.6 : 2.8;
      st.phase = (st.phase + (dt * (isAwaitingMode ? 1 : st.speedScale)) / cycleSec) % 1;
      const glState = st.glState;
      const curBox = st.box;
      if (!glState || !curBox || st.glCanvas !== canvas) return;
      const { gl, loc } = glState;
      if (gl.isContextLost?.()) {
        mptReleaseBeamGl(st, false);
        st.glFailed = true;
        st.lastTs = 0;
        setFallback("context-lost");
        return;
      }
      const rawDpr = (typeof window !== "undefined" && window?.devicePixelRatio) || globalThis.devicePixelRatio || 1;
      const dpr = Math.min(2, Math.max(1, rawDpr));
      const cssW = curBox.w + pad * 2;
      const cssH = curBox.h + pad * 2;
      const pxW = Math.max(1, Math.round(cssW * dpr));
      const pxH = Math.max(1, Math.round(cssH * dpr));
      const tDrawStart = perfNow();
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
        gl.viewport(0, 0, pxW, pxH);
      }
      // Only stop when BOTH inactive AND fully faded out; keep canvas mounted cleanly with zero CPU!
      if (!st.active && st.fade <= 0.001) {
        st.fade = 0;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        st.lastTs = 0;
        return;
      }
      const isDark = mptIsDarkMode();
      if (!count || lastDark !== isDark || lastPalKey !== st.paletteKey || lastMode !== st.mode || (st.paletteKey === "accent" && st.mode !== "awaiting" && ts - paletteAt >= 500)) {
        const colors = mptResolveBeamRgba(st.paletteKey, st.mode);
        count = Math.min(8, colors.length);
        for (let i = 0; i < count; i++) {
          flat.set(colors[i], i * 4);
          flat[i * 4 + 3] = colors[i][3] ?? 1;
        }
        lastDark = isDark;
        lastPalKey = st.paletteKey;
        lastMode = st.mode;
        paletteAt = ts;
      }
      const easedFade = st.fade * st.fade * (3 - 2 * st.fade);
      gl.useProgram(glState.prog);
      gl.uniform2f(loc.res, pxW, pxH);
      gl.uniform1f(loc.dpr, dpr);
      gl.uniform2f(loc.size, curBox.w, curBox.h);
      gl.uniform1f(loc.pad, pad);
      gl.uniform1f(loc.radius, Math.max(4, Math.min(curBox.r, curBox.w / 2, curBox.h / 2)));
      gl.uniform1f(loc.phase, st.phase);
      gl.uniform1f(loc.arc, 0.36);
      gl.uniform1f(loc.glow, isDark ? 12.5 : 9.2);
      gl.uniform1f(loc.intensity, isDark ? 0.96 : 0.90);
      gl.uniform1f(loc.fade, easedFade);
      gl.uniform1f(loc.dark, isDark ? 1.0 : 0.0);
      if (loc.breathe) gl.uniform1f(loc.breathe, isAwaitingMode ? 1.0 : 0.0);
      gl.uniform4fv(loc.colors, flat);
      gl.uniform1i(loc.count, count);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const drawMs = perfNow() - tDrawStart;
      if (drawMs >= SEVERE_DRAW_MS) {
        st.severeStreak += 2;
        if (st.severeStreak >= 12) {
          mptReleaseBeamGl(st, true);
          st.glFailed = true;
          st.lastTs = 0;
          setFallback("slow");
          return;
        }
      } else if (st.severeStreak > 0) {
        st.severeStreak -= 1;
      }
      if (st.active || st.fade > 0.001) scheduleNext();
      else st.lastTs = 0;
    };

    const pause = () => { clearScheduled(); st.lastTs = 0; };
    const wake = () => {
      if (!isVisible()) { pause(); return; }
      if (!(st.active || st.fade > 0.001)) return;
      if (!ensureGl()) return;
      scheduleNext();
    };
    const onContextLost = e => {
      e?.preventDefault?.();
      pause();
      mptReleaseBeamGl(st, false);
      st.glFailed = true;
      setFallback("context-lost");
    };
    const obsTarget = composerRef?.current || canvas.parentElement || null;
    let paneObserver = null;
    if (obsTarget && typeof MutationObserver === "function") {
      const nodes = new Set();
      const tile = obsTarget.closest?.("[data-tile-key]") || null;
      if (tile) nodes.add(tile);
      let cur = obsTarget;
      for (let i = 0; cur && i < 8; i++, cur = cur.parentElement) {
        nodes.add(cur);
        if (typeof document !== "undefined" && cur === document.body) break;
      }
      if (nodes.size > 0) {
        paneObserver = new MutationObserver(() => wake());
        for (const n of nodes) {
          try { paneObserver.observe(n, { attributes: true, attributeFilter: ["data-pane-hidden", "class", "inert", "hidden"] }); } catch {}
        }
      }
    }
    let io = null;
    if (obsTarget && typeof IntersectionObserver === "function") {
      try {
        io = new IntersectionObserver(entries => {
          const entry = entries && entries[entries.length - 1];
          if (!entry) return;
          const next = entry.isIntersecting !== false;
          if (next !== inViewport) {
            inViewport = next;
            if (next) wake();
            else pause();
          }
        }, { threshold: 0 });
        io.observe(obsTarget);
      } catch {
        io = null;
      }
    }
    wake();
    const win = globalThis.window || globalThis;
    canvas.addEventListener?.("webglcontextlost", onContextLost, false);
    document.addEventListener?.("visibilitychange", wake);
    win?.addEventListener?.("focus", wake);
    win?.addEventListener?.("blur", wake);
    return () => {
      pause();
      canvas.removeEventListener?.("webglcontextlost", onContextLost, false);
      document.removeEventListener?.("visibilitychange", wake);
      win?.removeEventListener?.("focus", wake);
      win?.removeEventListener?.("blur", wake);
      try { paneObserver?.disconnect(); } catch {}
      try { io?.disconnect(); } catch {}
    };
  }, [box, everActive, fallback, active, effMode, paletteKey, speedScale, hostEl]);

  React.useEffect(() => () => {
    const cur = animRef.current;
    if (cur.raf) { try { cancelAnimationFrame(cur.raf); } catch {} }
    if (cur.timer) clearTimeout(cur.timer);
    mptReleaseBeamGl(cur, true);
  }, []);

  if (!everActive || !box || (portal && !hostEl)) return null;

  const posStyle = {
    top: `${-(pad + box.bt)}px`,
    left: `${-(pad + box.bl)}px`,
    width: `${box.w + pad * 2}px`,
    height: `${box.h + pad * 2}px`,
  };

  let node;
  if (!fallback) {
    node = jsx.jsx("canvas", {
      ref: canvasRef,
      className: "mpt-beam-canvas",
      "data-testid": "mirasim-composer-working-beam",
      "data-beam-engine": "webgl",
      "data-beam-mode": effMode,
      "data-beam-active": active ? "true" : "false",
      "aria-hidden": "true",
      style: posStyle,
    });
  } else {
    if (!active) return null;
    const isAwaitSvg = effMode === "awaiting";
    const pal = MIRASIM_POWERTOOLS_PALETTES[paletteKey] || MIRASIM_POWERTOOLS_PALETTES.gemini;
    const stops = isAwaitSvg ? ["#F59E0B", "#FBBF24", "#F97316", "#F59E0B"] : (pal.stops || MIRASIM_POWERTOOLS_PALETTES.gemini.stops);
    const durSec = (2.8 / speedScale).toFixed(2) + "s";
    const vw = box.w + pad * 2;
    const vh = box.h + pad * 2;
    node = jsx.jsxs("svg", {
      className: "mpt-beam-svg",
      "data-testid": "mirasim-composer-working-beam",
      "data-beam-engine": "svg",
      "data-beam-fallback": typeof fallback === "string" ? fallback : "unavailable",
      "data-beam-mode": effMode,
      "data-beam-active": "true",
      viewBox: `0 0 ${vw} ${vh}`,
      preserveAspectRatio: "none",
      fill: "none",
      "aria-hidden": "true",
      style: { ...posStyle, "--mpt-beam-dur": durSec },
      children: [
        jsx.jsx("defs", {
          children: jsx.jsx("linearGradient", {
            id: `mpt-bg-${gradId}`,
            x1: "0%", y1: "0%", x2: "100%", y2: "100%",
            children: stops.map((c, idx) => jsx.jsx("stop", {
              offset: `${Math.round((idx / Math.max(1, stops.length - 1)) * 100)}%`,
              stopColor: c,
            }, idx)),
          }),
        }),
        jsx.jsx("rect", {
          className: isAwaitSvg ? "mpt-beam-breathe" : "mpt-beam-stroke",
          x: pad, y: pad, width: box.w, height: box.h, rx: box.r, ry: box.r,
          pathLength: 100,
          stroke: `url(#mpt-bg-${gradId})`,
          strokeWidth: 5,
          strokeLinecap: "round",
          strokeDasharray: isAwaitSvg ? undefined : "38 62",
          style: { opacity: 0.22 },
        }),
        jsx.jsx("rect", {
          className: isAwaitSvg ? "mpt-beam-breathe" : "mpt-beam-stroke",
          x: pad, y: pad, width: box.w, height: box.h, rx: box.r, ry: box.r,
          pathLength: 100,
          stroke: `url(#mpt-bg-${gradId})`,
          strokeWidth: 2.1,
          strokeLinecap: "round",
          strokeDasharray: isAwaitSvg ? undefined : "38 62",
        }),
      ],
    });
  }

  return portal && __PORTAL__ ? __PORTAL__.createPortal(node, hostEl) : node;
}

/* Smooth Catmull-Rom Cubic Bezier Throughput Sparkline (for Session Stats Popover, Screenshots 1 & 2) */
function MirasimPowertoolsSessionSparkV1({ series, latestOut, latestTtftMs, latestMode }) {
  const React = __REACT__;
  const jsx = __JSX__;
  const [hoverIdx, setHoverIdx] = React.useState(null);
  const gid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");

  const pts = Array.isArray(series) ? series.filter(p => p && Number.isFinite(p.tps) && p.tps > 0) : [];
  if (pts.length < 2) return null;

  const avg = (() => {
    const weighted = pts.filter(p => {
      const dur = Number(p.tpsDurationMs > 0 ? p.tpsDurationMs : p.durationMs);
      return Number.isFinite(Number(p.outputTokens)) && Number(p.outputTokens) > 0 && Number.isFinite(dur) && dur > 0;
    });
    if (weighted.length === pts.length) {
      const sumOut = weighted.reduce((s, p) => s + Number(p.outputTokens), 0);
      const sumDur = weighted.reduce((s, p) => s + Number(p.tpsDurationMs > 0 ? p.tpsDurationMs : p.durationMs), 0);
      if (sumDur > 0) return sumOut * 1000 / sumDur;
    }
    return pts.reduce((s, p) => s + p.tps, 0) / pts.length;
  })();
  const maxV = Math.max(...pts.map(p => p.tps), avg * 1.15, 1);
  const minV = Math.min(...pts.map(p => p.tps), avg * 0.65);
  const spanV = Math.max(1, maxV - minV);
  const W = 240, H = 44, padX = 4, padY = 6;
  const coords = pts.map((p, i) => ({
    x: padX + (i / (pts.length - 1)) * (W - padX * 2),
    y: padY + (1 - (p.tps - minV) / spanV) * (H - padY * 2),
    item: p,
  }));
  const avgY = padY + (1 - (avg - minV) / spanV) * (H - padY * 2);

  let lineD = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = Math.max(2, Math.min(H - 2, p1.y + (p2.y - p0.y) / 6));
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = Math.max(2, Math.min(H - 2, p2.y - (p3.y - p1.y) / 6));
    lineD += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${H} L ${coords[0].x.toFixed(1)} ${H} Z`;
  const activeCoord = hoverIdx != null && coords[hoverIdx] ? coords[hoverIdx] : coords[coords.length - 1];
  const activeItem = activeCoord.item;
  const isHover = hoverIdx != null && Boolean(coords[hoverIdx]);

  const onMove = e => {
    try {
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width) return;
      const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const idx = Math.round(relX * (coords.length - 1));
      setHoverIdx(Math.max(0, Math.min(coords.length - 1, idx)));
    } catch {}
  };

  const outVal = isHover ? activeItem.outputTokens : (activeItem.outputTokens ?? latestOut);
  const ttftVal = isHover ? activeItem.ttftMs : (activeItem.ttftMs ?? latestTtftMs);
  const modeTag = isHover
    ? (activeItem.streamed ? "流式" : "整段")
    : (activeItem.streamed != null ? (activeItem.streamed ? "流式" : "整段") : (latestMode === "stream" ? "流式" : "整段"));

  return jsx.jsxs("div", {
    className: "mpt-spark-card",
    children: [
      jsx.jsxs("div", {
        className: "mpt-spark-head",
        children: [
          jsx.jsx("span", { className: "mpt-spark-title", children: isHover ? `第 #${activeItem.idx} 次请求` : "近期吞吐趋势" }),
          jsx.jsx("span", {
            className: "mpt-spark-meta",
            children: isHover
              ? jsx.jsx("strong", { children: `${activeItem.tps.toFixed(1)} tok/s` })
              : `近 ${pts.length} 次 均值 ${avg.toFixed(1)} tok/s`,
          }),
        ],
      }),
      jsx.jsxs("svg", {
        className: "mpt-spark-svg",
        viewBox: `0 0 ${W} ${H}`,
        preserveAspectRatio: "none",
        onMouseMove: onMove,
        onMouseLeave: () => setHoverIdx(null),
        children: [
          jsx.jsx("defs", {
            children: jsx.jsxs("linearGradient", {
              id: `mpt-ss-${gid}`, x1: "0", y1: "0", x2: "0", y2: "1",
              children: [
                jsx.jsx("stop", { offset: "0%", stopColor: "var(--mpt-accent)", stopOpacity: 0.24 }),
                jsx.jsx("stop", { offset: "100%", stopColor: "var(--mpt-accent)", stopOpacity: 0.01 }),
              ],
            }),
          }),
          jsx.jsx("line", {
            x1: padX, y1: avgY.toFixed(1), x2: W - padX, y2: avgY.toFixed(1),
            stroke: "var(--mpt-muted)", strokeWidth: 1, strokeDasharray: "3 3", strokeOpacity: 0.45,
          }),
          jsx.jsx("path", { d: areaD, fill: `url(#mpt-ss-${gid})` }),
          jsx.jsx("path", { d: lineD, fill: "none", stroke: "var(--mpt-accent)", strokeWidth: 1.85, strokeLinecap: "round", strokeLinejoin: "round" }),
          jsx.jsx("circle", {
            cx: activeCoord.x.toFixed(1), cy: activeCoord.y.toFixed(1), r: 5,
            fill: "var(--mpt-accent)", fillOpacity: 0.22,
          }),
          jsx.jsx("circle", {
            cx: activeCoord.x.toFixed(1), cy: activeCoord.y.toFixed(1), r: 2.6,
            fill: "var(--mpt-accent)", stroke: "var(--mpt-dropdown)", strokeWidth: 1.2,
          }),
        ],
      }),
      jsx.jsxs("div", {
        className: "mpt-spark-foot",
        children: [
          jsx.jsxs("span", {
            className: "mpt-spark-foot-left",
            children: [
              outVal != null && jsx.jsx("span", { children: `输出 ${mptFmtCompact(outVal, true)}` }),
              ttftVal != null && ttftVal > 0 && jsx.jsx("span", { children: `TTFT ${mptFmtDurZh(ttftVal)}` }),
            ],
          }),
          jsx.jsx("span", { className: "mpt-spark-tag", children: modeTag }),
        ],
      }),
    ],
  });
}

/* KPI Area Sparkline (Screenshot 3 crisp line) */
function MirasimPowertoolsSparklineV1({ values, idSuffix }) {
  const jsx = __JSX__;
  const arr = Array.isArray(values) && values.length > 1 ? values : [0, 0];
  const max = Math.max(...arr, 1);
  const w = 260, h = 34, padY = 3;
  const pts = arr.map((v, i) => {
    const x = (i / (arr.length - 1)) * w;
    const y = h - padY - ((v / max) * (h - padY * 2));
    return [x.toFixed(1), y.toFixed(1)];
  });
  const line = pts.map((p, i) => (i === 0 ? "M" : "L") + p[0] + " " + p[1]).join(" ");
  const area = `${line} L${w} ${h} L0 ${h} Z`;
  const gid = `mpt-sp-${idSuffix}`;
  return jsx.jsxs("svg", {
    className: "mpt-spark",
    viewBox: `0 0 ${w} ${h}`,
    preserveAspectRatio: "none",
    children: [
      jsx.jsx("defs", {
        children: jsx.jsxs("linearGradient", {
          id: gid, x1: "0", y1: "0", x2: "0", y2: "1",
          children: [
            jsx.jsx("stop", { offset: "0%", stopColor: "var(--mpt-accent)", stopOpacity: 0.20 }),
            jsx.jsx("stop", { offset: "100%", stopColor: "var(--mpt-accent)", stopOpacity: 0.01 }),
          ],
        }),
      }),
      jsx.jsx("path", { d: area, fill: `url(#${gid})` }),
      jsx.jsx("path", { d: line, fill: "none", stroke: "var(--mpt-accent)", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" }),
    ],
  });
}

/* Thin-ring Interactive Donut (matches Screenshots 2 & 3!) */
function MirasimPowertoolsDonutV1({ items, valueKey, centerTop, centerBottom, formatVal, large = false, selectedKey = null, onSelect }) {
  const jsx = __JSX__;
  const keyOf = it => it.id || it.model;
  const labelOf = it => it.name || it.model;
  const valid = (items || []).filter(it => (Number(it[valueKey]) || 0) > 0);
  const total = valid.reduce((s, it) => s + (Number(it[valueKey]) || 0), 0);
  const r = 78, cx = 100, cy = 100, c = 2 * Math.PI * r;
  let offset = 0;
  const segs = valid.map(it => {
    const share = total > 0 ? (Number(it[valueKey]) || 0) / total : 0;
    const len = share * c;
    const gap = valid.length > 1 ? Math.min(3.5, len * 0.25) : 0;
    const dash = Math.max(1.2, len - gap);
    const start = offset + gap / 2;
    offset += len;
    return { ...it, _key: keyOf(it), _label: labelOf(it), share, dash, start };
  });

  const donutSvg = jsx.jsxs("div", {
    className: large ? "mpt-donut mpt-donut-lg" : "mpt-donut",
    children: [
      jsx.jsxs("svg", {
        viewBox: "0 0 200 200",
        children: [
          jsx.jsx("circle", { cx, cy, r, fill: "none", stroke: "var(--mpt-slot-empty)", strokeWidth: 14 }),
          segs.map(seg => jsx.jsx("circle", {
            cx, cy, r,
            className: "mpt-donut-seg",
            stroke: seg.color,
            strokeWidth: 14,
            strokeDasharray: `${seg.dash.toFixed(2)} ${Math.max(0, c - seg.dash).toFixed(2)}`,
            strokeDashoffset: -seg.start,
            transform: `rotate(-90 ${cx} ${cy})`,
            "data-dim": selectedKey && selectedKey !== seg._key ? "true" : undefined,
            onClick: onSelect ? () => onSelect(seg._key) : undefined,
            children: jsx.jsx("title", { children: `${seg._label}: ${formatVal(seg[valueKey])} (${(seg.share * 100).toFixed(1)}%)` }),
          }, seg._key)),
        ],
      }),
      jsx.jsxs("div", {
        className: "mpt-donut-total",
        children: [
          jsx.jsx("strong", { children: centerTop }),
          jsx.jsx("span", { children: centerBottom }),
        ],
      }),
    ],
  });

  if (large) return donutSvg;

  return jsx.jsxs("div", {
    className: "mpt-dist-card",
    children: [
      donutSvg,
      jsx.jsx("div", {
        className: "mpt-dist-legend",
        children: (items || []).slice(0, 6).map(it => {
          const val = Number(it[valueKey]) || 0;
          const pct = total > 0 ? ((val * 100) / total).toFixed(1) + "%" : "-";
          const k = keyOf(it);
          const unpriced = valueKey === "costUsd" && it.priced === false;
          return jsx.jsxs("div", {
            className: "mpt-dist-row",
            onClick: onSelect ? () => onSelect(k) : undefined,
            style: selectedKey && selectedKey !== k ? { opacity: 0.45 } : undefined,
            children: [
              jsx.jsxs("span", {
                className: "mpt-dist-name",
                title: labelOf(it),
                children: [
                  jsx.jsx("span", { className: "mpt-dot", style: { background: it.color } }),
                  jsx.jsx("span", { className: "mpt-label", children: labelOf(it) }),
                ],
              }),
              jsx.jsx("span", { className: "mpt-num", children: unpriced ? "-" : formatVal(val) }),
              jsx.jsx("span", { className: "mpt-num mpt-muted", children: unpriced ? "-" : pct }),
            ],
          }, k);
        }),
      }),
    ],
  });
}

/* Full Powertools Dashboard Modal */
function MirasimPowertoolsModalV1({ client }) {
  const React = __REACT__;
  const jsx = __JSX__;
  const [busState, setBusState] = React.useState(() => ({ ...MirasimPowertoolsBusV1.state }));
  const [range, setRange] = React.useState("week_window");
  const [agentFilter, setAgentFilter] = React.useState("all");
  const [overviewModelFilter, setOverviewModelFilter] = React.useState("all");
  const [heatMetric, setHeatMetric] = React.useState("tokens");
  const [projMetric, setProjMetric] = React.useState("tokens");
  const [selectedProjectId, setSelectedProjectId] = React.useState(null);
  const [projectsExpanded, setProjectsExpanded] = React.useState(false);

  const [overview, setOverview] = React.useState(null);
  const [eventsData, setEventsData] = React.useState(null);
  const [quotaData, setQuotaData] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [scrolled, setScrolled] = React.useState(false);

  const [evSearch, setEvSearch] = React.useState("");
  const [evModel, setEvModel] = React.useState("all");
  const [evSession, setEvSession] = React.useState("all");
  const [evStatus, setEvStatus] = React.useState("all");
  const [evProject, setEvProject] = React.useState("all");
  const [evProjectLabel, setEvProjectLabel] = React.useState("");
  const [evPage, setEvPage] = React.useState(1);

  const [newPriceModel, setNewPriceModel] = React.useState("");
  const [newPriceIn, setNewPriceIn] = React.useState("");
  const [newPriceOut, setNewPriceOut] = React.useState("");
  const [newPriceCache, setNewPriceCache] = React.useState("");
  const [saveNotice, setSaveNotice] = React.useState("");
  const [previewMode, setPreviewMode] = React.useState("running");
  const previewBoxRef = React.useRef(null);

  React.useEffect(() => MirasimPowertoolsBusV1.subscribe(s => setBusState({ ...s })), []);

  // Consume drill-down filters when navigating from Project or Model rows
  React.useEffect(() => {
    const df = busState.drillFilter;
    if (!df) return;
    if (df.projectId) {
      setEvProject(df.projectId);
      setEvProjectLabel(df.projectLabel || df.projectId);
    }
    if (df.model) setEvModel(df.model);
    if (df.statusFilter) setEvStatus(df.statusFilter);
    setEvPage(1);
    MirasimPowertoolsBusV1.setDrillFilter(null);
  }, [busState.drillFilter]);

  const tab = busState.tab || "overview";
  const settings = busState.settings;
  const currency = settings?.currency || "USD";
  const fxRate = settings?.fxRateCny || 7.25;

  const loadData = React.useCallback((targetTab = tab) => {
    if (!busState.open) return;
    setLoading(true);
    setError("");
    const activeClient = client || busState.activeClient;
    let p;
    if (targetTab === "overview") {
      p = MirasimPowertoolsBusV1.rpc(activeClient, "overview", {
        range,
        agentFilter,
        modelFilter: overviewModelFilter,
      }).then(d => setOverview(d));
    } else if (targetTab === "requests" || targetTab === "errors") {
      p = MirasimPowertoolsBusV1.rpc(activeClient, "events", {
        range,
        kind: targetTab === "errors" ? "errors" : "all",
        agentFilter,
        modelFilter: evModel,
        sessionFilter: evSession,
        statusFilter: targetTab === "errors" ? "all" : evStatus,
        projectFilter: evProject,
        search: evSearch,
        page: evPage,
        pageSize: 30,
      }).then(d => setEventsData(d));
    } else if (targetTab === "quota") {
      p = MirasimPowertoolsBusV1.rpc(activeClient, "quota", {}).then(d => setQuotaData(d));
    } else {
      p = MirasimPowertoolsBusV1.ensureSettings(activeClient);
    }
    Promise.resolve(p)
      .catch(e => setError(e?.message || String(e)))
      .finally(() => setLoading(false));
  }, [busState.open, busState.activeClient, client, tab, range, agentFilter, overviewModelFilter, evModel, evSession, evStatus, evProject, evSearch, evPage]);

  React.useEffect(() => {
    if (busState.open) {
      MirasimPowertoolsBusV1.ensureSettings(client || busState.activeClient);
      loadData(tab);
    }
  }, [busState.open, tab, range, agentFilter, overviewModelFilter, evModel, evSession, evStatus, evProject, evPage, loadData, client, busState.activeClient]);

  if (!busState.open) return null;

  const drillToRequests = ({ projectId, projectLabel, model, statusFilter }) => {
    setEvProject(projectId || "all");
    setEvProjectLabel(projectLabel || "");
    setEvModel(model || "all");
    setEvStatus(statusFilter || "all");
    setEvSession("all");
    setEvSearch("");
    setEvPage(1);
    MirasimPowertoolsBusV1.setTab("requests");
  };

  const applySetting = patch => {
    setSaveNotice("保存中…");
    MirasimPowertoolsBusV1.updateSettings(client || busState.activeClient, patch)
      .then(() => {
        setSaveNotice("已保存");
        setTimeout(() => setSaveNotice(""), 1600);
        if (tab === "overview" || tab === "quota") loadData(tab);
      })
      .catch(e => setError(e?.message || String(e)));
  };

  const saveCustomPrice = () => {
    const key = newPriceModel.trim().toLowerCase();
    const inp = Number(newPriceIn);
    const out = Number(newPriceOut);
    const cr = newPriceCache === "" ? Number((inp * 0.1).toFixed(4)) : Number(newPriceCache);
    if (!key || !Number.isFinite(inp) || !Number.isFinite(out) || inp < 0 || out < 0) return;
    const next = { ...(settings.customPricing || {}), [key]: { input: inp, output: out, cacheRead: cr, cacheWrite: inp } };
    applySetting({ customPricing: next });
    setNewPriceModel(""); setNewPriceIn(""); setNewPriceOut(""); setNewPriceCache("");
  };

  const removeCustomPrice = key => {
    const next = { ...(settings.customPricing || {}) };
    delete next[key];
    applySetting({ customPricing: next });
  };

  const fmtVal = (metric, val) => {
    if (metric === "cost") return mptFmtMoney(val, currency, fxRate);
    if (metric === "requests") return mptFmtCompact(val);
    return mptFmtCompact(val);
  };

  const renderOverview = () => {
    const ov = overview;
    const s = ov?.summary || {
      requests: 0, success: 0, errors: 0, retries: 0, overallSuccessRate: 100,
      totalTokens: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0,
      cacheHitRate: 0, costUsd: 0, avgCostUsd: 0, pricedCalls: 0, totalCalls: 0,
    };
    const w = ov?.window;
    const spanMs = w ? Math.max(3600e3, (w.effToMs || Date.now()) - (w.effFromMs || 0)) : 86400e3;
    const showTimeAxis = spanMs <= 3 * 86400e3;
    const winDesc = w
      ? `${mptFmtDateFull(w.effFromMs)} - 现在${w.resetAtMs ? ` (${mptFmtDateFull(w.resetAtMs).slice(5)} 重置)` : ""}`
      : "";

    const hm = ov?.heatmap;
    const hmMax = heatMetric === "tokens" ? (hm?.maxTok || 0) : heatMetric === "requests" ? (hm?.maxReq || 0) : (hm?.maxCost || 0);
    const hmTicks = w ? [0, 0.25, 0.5, 0.75, 1].map(f => mptFmtAxisTick(w.effFromMs + f * spanMs, showTimeAxis)) : [];

    const projects = ov?.projects || [];
    const projMetricKey = projMetric === "cost" ? "costUsd" : projMetric === "requests" ? "requests" : "tokens";
    const projMetricLabel = projMetric === "cost" ? `费用 (${currency})` : projMetric === "requests" ? "请求" : "Token";
    const selectedProject = selectedProjectId ? projects.find(p => p.id === selectedProjectId) : null;
    const projTotal = projects.reduce((acc, p) => acc + (Number(p[projMetricKey]) || 0), 0);
    const projCenterVal = selectedProject
      ? fmtVal(projMetric, selectedProject[projMetricKey])
      : fmtVal(projMetric, projTotal);
    const projCenterLabel = selectedProject ? selectedProject.name : projMetricLabel;
    const visibleProjects = projectsExpanded ? projects : projects.slice(0, 6);
    const projAxisTicks = w ? [0, 0.5, 1].map(f => mptFmtAxisTick(w.effFromMs + f * spanMs, showTimeAxis)) : [];

    const modelStats = ov?.modelStats || [];

    return jsx.jsxs(React.Fragment, {
      children: [
        /* Filter Bar */
        jsx.jsxs("div", {
          className: "mpt-filter-bar",
          children: [
            jsx.jsxs("div", {
              className: "mpt-filter-left",
              children: [
                jsx.jsxs("select", {
                  className: "mpt-select",
                  value: range,
                  onChange: e => setRange(e.target.value),
                  children: [
                    jsx.jsx("option", { value: "week_window", children: "本轮周限额内用量" }),
                    jsx.jsx("option", { value: "24h", children: "最近 24 小时" }),
                    jsx.jsx("option", { value: "7d", children: "最近 7 天" }),
                    jsx.jsx("option", { value: "30d", children: "最近 30 天" }),
                    jsx.jsx("option", { value: "all", children: "全部记录" }),
                  ],
                }),
                winDesc && jsx.jsx("span", { className: "mpt-window-note", children: winDesc }),
              ],
            }),
            (ov?.agents?.length || 0) > 2 && jsx.jsx("div", {
              className: "mpt-seg",
              children: ov.agents.map(a => jsx.jsx("button", {
                type: "button",
                className: "mpt-seg-btn",
                "aria-pressed": agentFilter === a.id ? "true" : "false",
                onClick: () => setAgentFilter(a.id),
                children: a.id === "all" ? `全部 (${a.count})` : `${a.id} (${a.count})`,
              }, a.id)),
            }),
          ],
        }),

        overviewModelFilter !== "all" && jsx.jsx("div", {
          className: "mpt-active-chips",
          children: jsx.jsxs("span", {
            className: "mpt-chip",
            children: [
              jsx.jsx("span", { children: `模型: ${overviewModelFilter}` }),
              jsx.jsx("button", {
                type: "button", className: "mpt-chip-x", "aria-label": "清除模型筛选",
                onClick: () => setOverviewModelFilter("all"),
                children: "×",
              }),
            ],
          }),
        }),

        /* 3 KPI Metric Cards */
        jsx.jsxs("div", {
          className: "mpt-metrics",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card mpt-metric",
              children: [
                jsx.jsxs("div", {
                  className: "mpt-metric-top",
                  children: [
                    jsx.jsx("span", { className: "mpt-metric-label", children: "请求次数" }),
                    jsx.jsx("span", {
                      className: "mpt-metric-icon",
                      children: jsx.jsxs("svg", {
                        width: 15, height: 15, viewBox: "0 0 16 16", fill: "none",
                        stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round",
                        children: [
                          jsx.jsx("path", { d: "M3 5.5h8.5M9.5 3.5l2 2-2 2" }),
                          jsx.jsx("path", { d: "M13 10.5H4.5M6.5 8.5l-2 2 2 2" }),
                        ],
                      }),
                    }),
                  ],
                }),
                jsx.jsx("div", { className: "mpt-value", children: mptFmtCompact(s.requests) }),
                jsx.jsxs("div", {
                  className: "mpt-metric-sub",
                  children: [
                    jsx.jsxs("span", {
                      className: "mpt-status-inline",
                      children: [
                        jsx.jsxs("span", { className: "mpt-dot-ok", children: [jsx.jsx("span", { className: "mpt-dot", style: { background: "var(--mpt-ok-dot)" } }), `${s.success} 成功`] }),
                        jsx.jsxs("span", { className: "mpt-dot-err", children: [jsx.jsx("span", { className: "mpt-dot", style: { background: "var(--mpt-err-dot)" } }), `${s.errors} 错误`] }),
                      ],
                    }),
                    jsx.jsx("span", { children: `${s.retries} 重试错误` }),
                  ],
                }),
                jsx.jsx(MirasimPowertoolsSparklineV1, { values: ov?.sparklines?.requests, idSuffix: "req" }),
              ],
            }),

            jsx.jsxs("div", {
              className: "mpt-card mpt-metric",
              children: [
                jsx.jsxs("div", {
                  className: "mpt-metric-top",
                  children: [
                    jsx.jsx("span", { className: "mpt-metric-label", children: "累计 Token" }),
                    jsx.jsx("span", {
                      className: "mpt-metric-icon",
                      children: jsx.jsxs("svg", {
                        width: 15, height: 15, viewBox: "0 0 16 16", fill: "none",
                        stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round",
                        children: [
                          jsx.jsx("path", { d: "M8 2.5L2.5 5.5 8 8.5l5.5-3L8 2.5z" }),
                          jsx.jsx("path", { d: "M2.5 8.5L8 11.5l5.5-3" }),
                          jsx.jsx("path", { d: "M2.5 11.2L8 14.2l5.5-3" }),
                        ],
                      }),
                    }),
                  ],
                }),
                jsx.jsx("div", { className: "mpt-value", children: mptFmtCompact(s.totalTokens) }),
                jsx.jsxs("div", {
                  className: "mpt-metric-sub",
                  children: [
                    jsx.jsx("span", { children: `${mptFmtCompact((s.inputTokens || 0) + (s.cacheReadTokens || 0))} 输入 / ${mptFmtCompact(s.outputTokens)} 输出` }),
                    jsx.jsxs("span", {
                      children: [
                        "缓存命中 ",
                        jsx.jsx("span", { style: { color: "var(--mpt-ok)", fontWeight: 500 }, children: `${s.cacheHitRate}%` }),
                        ` (${mptFmtCompact(s.cacheReadTokens)})`,
                      ],
                    }),
                  ],
                }),
                jsx.jsx(MirasimPowertoolsSparklineV1, { values: ov?.sparklines?.tokens, idSuffix: "tok" }),
              ],
            }),

            jsx.jsxs("div", {
              className: "mpt-card mpt-metric",
              children: [
                jsx.jsxs("div", {
                  className: "mpt-metric-top",
                  children: [
                    jsx.jsx("span", { className: "mpt-metric-label", children: "费用" }),
                    jsx.jsx("span", {
                      className: "mpt-metric-icon",
                      children: jsx.jsxs("svg", {
                        width: 15, height: 15, viewBox: "0 0 16 16", fill: "none",
                        stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round",
                        children: [
                          jsx.jsx("rect", { x: 3, y: 2.5, width: 10, height: 11, rx: 2 }),
                          jsx.jsx("path", { d: "M5.5 6h5M5.5 8.5h5M5.5 11h3" }),
                        ],
                      }),
                    }),
                  ],
                }),
                jsx.jsx("div", { className: "mpt-value", children: mptFmtMoney(s.costUsd, currency, fxRate) }),
                jsx.jsxs("div", {
                  className: "mpt-metric-sub",
                  children: [
                    jsx.jsx("span", { children: `单次均价 ${mptFmtMoney(s.avgCostUsd, currency, fxRate)}` }),
                    jsx.jsx("span", { children: `已定价 ${s.pricedCalls} / ${s.totalCalls} 次请求` }),
                  ],
                }),
                jsx.jsx(MirasimPowertoolsSparklineV1, { values: ov?.sparklines?.cost, idSuffix: "cost" }),
              ],
            }),
          ],
        }),

        /* Heatmap Card (7 x 53 column-major) */
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card-head",
              children: [
                jsx.jsx("h2", { children: "用量热力图" }),
                jsx.jsxs("div", {
                  className: "mpt-seg",
                  children: [
                    jsx.jsx("button", { type: "button", className: "mpt-seg-btn", "aria-pressed": heatMetric === "tokens" ? "true" : "false", onClick: () => setHeatMetric("tokens"), children: "Token" }),
                    jsx.jsx("button", { type: "button", className: "mpt-seg-btn", "aria-pressed": heatMetric === "requests" ? "true" : "false", onClick: () => setHeatMetric("requests"), children: "请求" }),
                    jsx.jsx("button", { type: "button", className: "mpt-seg-btn", "aria-pressed": heatMetric === "cost" ? "true" : "false", onClick: () => setHeatMetric("cost"), children: "费用" }),
                  ],
                }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-heat",
              children: [
                jsx.jsx("div", {
                  className: "mpt-heat-grid",
                  children: (hm?.cells || []).map((cell, i) => {
                    const v = heatMetric === "tokens" ? cell.tokens : heatMetric === "requests" ? cell.requests : cell.costUsd;
                    const lv = v <= 0 || hmMax <= 0 ? 0 : Math.min(4, Math.ceil((v / hmMax) * 4));
                    const op = lv > 0 ? (0.20 + 0.80 * (lv / 4)).toFixed(2) : null;
                    const tip = `${mptFmtDateFull(cell.startMs)}\nToken: ${mptFmtCompact(cell.tokens)} · 请求: ${cell.requests} · 费用: ${mptFmtMoney(cell.costUsd, currency, fxRate)}`;
                    return jsx.jsx("div", {
                      className: "mpt-heat-cell",
                      title: tip,
                      style: op ? { background: "var(--mpt-accent)", opacity: op } : undefined,
                    }, i);
                  }),
                }),
                hmTicks.length > 0 && jsx.jsx("div", {
                  className: "mpt-heat-axis",
                  children: hmTicks.map((t, i) => jsx.jsx("span", { children: t }, i)),
                }),
              ],
            }),
          ],
        }),

        /* Model Health Timeline (32 slots) */
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card-head",
              children: [
                jsx.jsx("h2", { children: "模型健康时间线" }),
                jsx.jsx("span", { className: "mpt-muted", style: { fontVariantNumeric: "tabular-nums" }, children: `${s.overallSuccessRate}% 成功` }),
              ],
            }),
            jsx.jsx("div", {
              className: "mpt-health",
              children: (ov?.modelHealth || []).length === 0
                ? jsx.jsx("div", { className: "mpt-muted", style: { padding: "6px 0" }, children: "当前时间窗口内暂无请求数据。" })
                : ov.modelHealth.map(m => jsx.jsxs("div", {
                  className: "mpt-health-row",
                  children: [
                    jsx.jsx("span", { className: "mpt-label", title: m.model, children: m.model }),
                    jsx.jsx("div", {
                      className: "mpt-health-rail",
                      children: m.slots.map((slot, si) => jsx.jsx("div", {
                        className: "mpt-health-cell",
                        "data-s": slot.status,
                        title: `${m.model} (${mptFmtDateFull(slot.startMs)})\n成功 ${slot.ok} / 错误 ${slot.err}${slot.retries ? ` / 重试 ${slot.retries}` : ""}`,
                      }, si)),
                    }),
                    jsx.jsx("span", { className: "mpt-num", children: `${m.successRate}%` }),
                  ],
                }, m.model)),
            }),
          ],
        }),

        /* Token & Cost Distribution Donuts */
        jsx.jsxs("div", {
          className: "mpt-grid2",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card",
              children: [
                jsx.jsx("div", { className: "mpt-card-head", children: jsx.jsx("h2", { children: "Token 分布" }) }),
                jsx.jsx(MirasimPowertoolsDonutV1, {
                  items: ov?.distribution || [],
                  valueKey: "tokens",
                  centerTop: mptFmtCompact(s.totalTokens),
                  centerBottom: "Token",
                  formatVal: v => mptFmtCompact(v),
                  selectedKey: overviewModelFilter !== "all" ? overviewModelFilter : null,
                  onSelect: m => setOverviewModelFilter(prev => prev === m ? "all" : m),
                }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-card",
              children: [
                jsx.jsx("div", { className: "mpt-card-head", children: jsx.jsx("h2", { children: "费用分布" }) }),
                jsx.jsx(MirasimPowertoolsDonutV1, {
                  items: ov?.distribution || [],
                  valueKey: "costUsd",
                  centerTop: mptFmtMoney(s.costUsd, currency, fxRate),
                  centerBottom: `费用 (${currency})`,
                  formatVal: v => mptFmtMoney(v, currency, fxRate),
                  selectedKey: overviewModelFilter !== "all" ? overviewModelFilter : null,
                  onSelect: m => setOverviewModelFilter(prev => prev === m ? "all" : m),
                }),
              ],
            }),
          ],
        }),

        /* Project Usage Breakdown Card (exact parity with Screenshot 2!) */
        projects.length > 0 && jsx.jsxs("div", {
          className: "mpt-card",
          "data-testid": "mirasim-powertools-projects",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card-head",
              children: [
                jsx.jsx("h2", { children: "项目用量统计" }),
                jsx.jsxs("div", {
                  className: "mpt-seg",
                  children: [
                    jsx.jsx("button", { type: "button", className: "mpt-seg-btn", "aria-pressed": projMetric === "tokens" ? "true" : "false", onClick: () => setProjMetric("tokens"), children: "Token" }),
                    jsx.jsx("button", { type: "button", className: "mpt-seg-btn", "aria-pressed": projMetric === "requests" ? "true" : "false", onClick: () => setProjMetric("requests"), children: "请求" }),
                    jsx.jsx("button", { type: "button", className: "mpt-seg-btn", "aria-pressed": projMetric === "cost" ? "true" : "false", onClick: () => setProjMetric("cost"), children: "费用" }),
                  ],
                }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-projects",
              children: [
                jsx.jsxs("div", {
                  className: "mpt-project-donut-wrap",
                  children: [
                    jsx.jsx(MirasimPowertoolsDonutV1, {
                      items: projects,
                      valueKey: projMetricKey,
                      centerTop: projCenterVal,
                      centerBottom: projCenterLabel,
                      formatVal: v => fmtVal(projMetric, v),
                      large: true,
                      selectedKey: selectedProjectId,
                      onSelect: pid => setSelectedProjectId(prev => prev === pid ? null : pid),
                    }),
                    selectedProject && jsx.jsxs("span", {
                      className: "mpt-chip",
                      children: [
                        jsx.jsx("span", { children: selectedProject.name }),
                        jsx.jsx("button", {
                          type: "button", className: "mpt-chip-x", "aria-label": "返回全部项目",
                          onClick: () => setSelectedProjectId(null),
                          children: "×",
                        }),
                      ],
                    }),
                  ],
                }),
                jsx.jsxs("div", {
                  className: "mpt-project-list",
                  children: [
                    visibleProjects.map(p => {
                      const val = Number(p[projMetricKey]) || 0;
                      const pct = projTotal > 0 ? ((val * 100) / projTotal).toFixed(1) + "%" : "0.0%";
                      const bVals = (p.buckets || []).map(b => projMetric === "cost" ? b.costUsd : projMetric === "requests" ? b.requests : b.tokens);
                      const bMax = Math.max(1e-9, ...bVals);
                      const isSel = selectedProjectId === p.id;
                      return jsx.jsxs("div", {
                        className: "mpt-project-row",
                        "data-selected": isSel ? "true" : undefined,
                        onClick: () => setSelectedProjectId(prev => prev === p.id ? null : p.id),
                        children: [
                          jsx.jsxs("div", {
                            className: "mpt-project-head",
                            children: [
                              jsx.jsxs("span", {
                                className: "mpt-project-name",
                                title: p.path || p.name,
                                children: [
                                  jsx.jsx("span", { className: "mpt-dot", style: { background: p.color } }),
                                  jsx.jsx("span", { className: "mpt-label", children: p.name }),
                                  jsx.jsx("span", { className: "mpt-project-share", children: pct }),
                                ],
                              }),
                              jsx.jsxs("span", {
                                className: "mpt-project-stats",
                                children: [
                                  jsx.jsx("span", { children: projMetric === "cost" && !p.priced ? "-" : fmtVal(projMetric, val) }),
                                  jsx.jsx("span", { className: "mpt-muted", children: projMetric === "requests" ? `${mptFmtCompact(p.tokens)} Token` : `${mptFmtCompact(p.requests)} 次` }),
                                  jsx.jsx("button", {
                                    type: "button",
                                    className: "mpt-drill-btn",
                                    title: "在请求事件中查看该项目",
                                    onClick: e => { e.stopPropagation(); drillToRequests({ projectId: p.id, projectLabel: p.name }); },
                                    children: jsx.jsx(MptIconDrill, { size: 12 }),
                                  }),
                                ],
                              }),
                            ],
                          }),
                          jsx.jsx("div", {
                            className: "mpt-project-heat",
                            children: (p.buckets || []).map((b, bi) => {
                              const bv = bVals[bi] || 0;
                              const op = bv > 0 ? (0.22 + 0.78 * (Math.ceil((bv / bMax) * 4) / 4)).toFixed(2) : null;
                              return jsx.jsx("span", {
                                className: "mpt-project-cell",
                                title: `${p.name}\n${mptFmtDateFull(b.startMs)}: ${fmtVal(projMetric, bv)}`,
                                style: op ? { background: "var(--mpt-accent)", opacity: op } : undefined,
                              }, bi);
                            }),
                          }),
                        ],
                      }, p.id);
                    }),
                    projAxisTicks.length > 0 && jsx.jsx("div", {
                      className: "mpt-project-axis",
                      children: projAxisTicks.map((t, i) => jsx.jsx("span", { children: t }, i)),
                    }),
                    projects.length > 6 && jsx.jsx("button", {
                      type: "button",
                      className: "mpt-btn",
                      style: { alignSelf: "flex-start", height: 28, fontSize: 12, marginTop: 2 },
                      onClick: () => setProjectsExpanded(v => !v),
                      children: projectsExpanded ? "收起" : `展开全部 ${projects.length} 个项目`,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),

        /* Model Data Table Card (exact parity with Screenshot 2!) */
        modelStats.length > 0 && jsx.jsxs("div", {
          className: "mpt-card",
          "data-testid": "mirasim-powertools-model-table",
          children: [
            jsx.jsx("div", { className: "mpt-card-head", children: jsx.jsx("h2", { children: "模型数据" }) }),
            jsx.jsx("div", {
              className: "mpt-table-wrap",
              children: jsx.jsxs("table", {
                className: "mpt-table",
                children: [
                  jsx.jsx("thead", {
                    children: jsx.jsxs("tr", {
                      children: [
                        jsx.jsx("th", { children: "模型" }),
                        jsx.jsx("th", { className: "num", children: "请求次数" }),
                        jsx.jsx("th", { className: "num", children: "Token" }),
                        jsx.jsx("th", { className: "num", children: "缓存命中" }),
                        jsx.jsx("th", { className: "num", children: "费用" }),
                        jsx.jsx("th", { className: "num", children: "平均首字" }),
                        jsx.jsx("th", { className: "num", children: "平均速度" }),
                        jsx.jsx("th", { className: "num", children: "峰值速度" }),
                      ],
                    }),
                  }),
                  jsx.jsx("tbody", {
                    children: modelStats.map(m => jsx.jsxs("tr", {
                      style: { cursor: "pointer" },
                      onClick: () => setOverviewModelFilter(prev => prev === m.model ? "all" : m.model),
                      children: [
                        jsx.jsx("td", {
                          children: jsx.jsxs("div", {
                            style: { display: "flex", alignItems: "center", gap: 8 },
                            children: [
                              jsx.jsx("span", { className: "mpt-dot", style: { background: m.color } }),
                              jsx.jsx("span", { style: { fontWeight: 500 }, children: m.model }),
                              jsx.jsx("button", {
                                type: "button",
                                className: "mpt-drill-btn",
                                title: "在请求事件中查看该模型",
                                onClick: e => { e.stopPropagation(); drillToRequests({ model: m.model }); },
                                children: jsx.jsx(MptIconDrill, { size: 12 }),
                              }),
                            ],
                          }),
                        }),
                        jsx.jsx("td", { className: "num", children: mptFmtCompact(m.calls) }),
                        jsx.jsx("td", { className: "num", children: mptFmtCompact(m.tokens) }),
                        jsx.jsx("td", {
                          className: "num",
                          style: { color: m.cacheHitRate != null && m.cacheHitRate >= 80 ? "var(--mpt-ok)" : undefined, fontWeight: 500 },
                          children: m.cacheHitRate != null ? `${m.cacheHitRate.toFixed(1)}%` : "-",
                        }),
                        jsx.jsx("td", { className: "num", children: m.priced ? mptFmtMoney(m.costUsd, currency, fxRate) : "-" }),
                        jsx.jsx("td", { className: "num", children: m.avgTtftMs != null ? mptFmtDurSec(m.avgTtftMs) : "-" }),
                        jsx.jsx("td", { className: "num", children: m.avgTps != null ? `${m.avgTps.toFixed(1)} tok/s` : "-" }),
                        jsx.jsx("td", { className: "num", children: m.peakTps != null ? `${m.peakTps.toFixed(1)} tok/s` : "-" }),
                      ],
                    }, m.model)),
                  }),
                ],
              }),
            }),
          ],
        }),
      ],
    });
  };

  const renderEvents = isErrors => {
    const rows = eventsData?.rows || [];
    const models = eventsData?.models || [];
    const sessions = eventsData?.sessions || [];
    const hasChips = evProject !== "all" || evModel !== "all" || evSession !== "all" || (!isErrors && evStatus !== "all");
    return jsx.jsxs(React.Fragment, {
      children: [
        jsx.jsxs("div", {
          className: "mpt-filter-bar",
          children: [
            jsx.jsxs("div", {
              className: "mpt-search",
              children: [
                jsx.jsx(MptIconSearch, { size: 14 }),
                jsx.jsx("input", {
                  placeholder: "搜索事件",
                  value: evSearch,
                  onChange: e => setEvSearch(e.target.value),
                  onKeyDown: e => { if (e.key === "Enter") { setEvPage(1); loadData(tab); } },
                }),
              ],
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
              value: evSession,
              onChange: e => { setEvSession(e.target.value); setEvPage(1); },
              style: { maxWidth: 180 },
              children: [
                jsx.jsx("option", { value: "all", children: "全部会话" }),
                sessions.map(s => jsx.jsx("option", { value: s.id, children: `${s.label} (${s.count})` }, s.id)),
              ],
            }),
            !isErrors && jsx.jsxs("select", {
              className: "mpt-select",
              value: evStatus,
              onChange: e => { setEvStatus(e.target.value); setEvPage(1); },
              children: [
                jsx.jsx("option", { value: "all", children: "全部结果" }),
                jsx.jsx("option", { value: "success", children: "成功" }),
                jsx.jsx("option", { value: "error", children: "错误" }),
                jsx.jsx("option", { value: "cache-drop", children: "缓存掉落" }),
              ],
            }),
          ],
        }),

        hasChips && jsx.jsxs("div", {
          className: "mpt-active-chips",
          children: [
            evProject !== "all" && jsx.jsxs("span", {
              className: "mpt-chip",
              children: [
                jsx.jsx("span", { children: `项目: ${evProjectLabel || evProject}` }),
                jsx.jsx("button", { type: "button", className: "mpt-chip-x", onClick: () => { setEvProject("all"); setEvProjectLabel(""); setEvPage(1); }, children: "×" }),
              ],
            }),
            evModel !== "all" && jsx.jsxs("span", {
              className: "mpt-chip",
              children: [
                jsx.jsx("span", { children: `模型: ${evModel}` }),
                jsx.jsx("button", { type: "button", className: "mpt-chip-x", onClick: () => { setEvModel("all"); setEvPage(1); }, children: "×" }),
              ],
            }),
            evSession !== "all" && jsx.jsxs("span", {
              className: "mpt-chip",
              children: [
                jsx.jsx("span", { children: `会话: ${evSession.slice(0, 8)}` }),
                jsx.jsx("button", { type: "button", className: "mpt-chip-x", onClick: () => { setEvSession("all"); setEvPage(1); }, children: "×" }),
              ],
            }),
            !isErrors && evStatus !== "all" && jsx.jsxs("span", {
              className: "mpt-chip",
              children: [
                jsx.jsx("span", { children: `结果: ${evStatus}` }),
                jsx.jsx("button", { type: "button", className: "mpt-chip-x", onClick: () => { setEvStatus("all"); setEvPage(1); }, children: "×" }),
              ],
            }),
            jsx.jsx("button", {
              type: "button",
              className: "mpt-btn",
              style: { height: 24, padding: "0 9px", fontSize: 11.5, borderRadius: 9999 },
              onClick: () => { setEvProject("all"); setEvProjectLabel(""); setEvModel("all"); setEvSession("all"); setEvStatus("all"); setEvSearch(""); setEvPage(1); },
              children: "清除筛选",
            }),
          ],
        }),

        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsx("div", {
              className: "mpt-table-wrap",
              children: jsx.jsxs("table", {
                className: "mpt-table",
                children: [
                  jsx.jsx("thead", {
                    children: isErrors
                      ? jsx.jsxs("tr", {
                        children: [
                          jsx.jsx("th", { children: "时间" }),
                          jsx.jsx("th", { children: "模型" }),
                          jsx.jsx("th", { children: "项目" }),
                          jsx.jsx("th", { children: "结果" }),
                          jsx.jsx("th", { className: "num", children: "重试" }),
                          jsx.jsx("th", { children: "错误信息" }),
                        ],
                      })
                      : jsx.jsxs("tr", {
                        children: [
                          jsx.jsx("th", { children: "时间" }),
                          jsx.jsx("th", { children: "模型" }),
                          jsx.jsx("th", { children: "结果" }),
                          jsx.jsx("th", { className: "num", children: "速度 / 延迟" }),
                          jsx.jsx("th", { className: "num", children: "输入" }),
                          jsx.jsx("th", { className: "num", children: "缓存读取" }),
                          jsx.jsx("th", { className: "num", children: "缓存命中率" }),
                          jsx.jsx("th", { className: "num", children: "输出" }),
                          jsx.jsx("th", { className: "num", children: jsx.jsx("span", { className: "mpt-cost-th", title: "按公开 API 单价与缓存读写倍率折算的参考费用", children: "费用" }) }),
                        ],
                      }),
                  }),
                  jsx.jsx("tbody", {
                    children: rows.length === 0
                      ? jsx.jsx("tr", { children: jsx.jsx("td", { colSpan: isErrors ? 6 : 9, className: "mpt-muted", style: { textAlign: "center", padding: 30 }, children: isErrors ? "当前窗口无错误或重试记录。" : "暂无匹配的请求记录。" }) })
                      : rows.map(ev => {
                        const hit = ev.cacheHitRate;
                        const hitTone = ev.cacheDrop ? "drop" : hit != null ? (hit >= 80 ? "high" : hit < 30 ? "low" : undefined) : undefined;
                        if (isErrors) {
                          return jsx.jsxs("tr", {
                            children: [
                              jsx.jsx("td", { style: { whiteSpace: "nowrap", fontSize: 12, color: "var(--mpt-muted)" }, children: mptFmtEventTime(ev.ts) }),
                              jsx.jsx("td", { style: { fontWeight: 500 }, children: ev.displayModel || ev.model }),
                              jsx.jsx("td", { className: "mpt-muted", children: ev.projectName || "—" }),
                              jsx.jsx("td", {
                                children: jsx.jsxs("span", {
                                  className: ev.ok ? "mpt-dot-ok" : "mpt-dot-err",
                                  children: [jsx.jsx("span", { className: "mpt-dot", style: { background: ev.ok ? "var(--mpt-ok-dot)" : "var(--mpt-err-dot)" } }), ev.ok ? "重试后成功" : "错误"],
                                }),
                              }),
                              jsx.jsx("td", { className: "num", children: ev.retries || 0 }),
                              jsx.jsx("td", { style: { maxWidth: 380, wordBreak: "break-word", color: "var(--mpt-err)", fontSize: 12 }, children: ev.error || (ev.retryErrors || []).join(" | ") || "—" }),
                            ],
                          }, ev.id);
                        }
                        return jsx.jsxs("tr", {
                          className: ev.cacheDrop ? "mpt-cache-drop-row" : undefined,
                          children: [
                            jsx.jsx("td", { style: { whiteSpace: "nowrap", fontSize: 12, color: "var(--mpt-muted)" }, title: mptFmtEventTime(ev.ts), children: mptFmtEventTime(ev.ts).slice(0, 16) }),
                            jsx.jsx("td", { style: { fontWeight: 400 }, title: `${ev.displayModel || ev.model}${ev.projectName ? ` · ${ev.projectName}` : ""}`, children: ev.displayModel || ev.model }),
                            jsx.jsx("td", {
                              children: jsx.jsxs("span", {
                                className: ev.ok ? "mpt-dot-ok" : "mpt-dot-err",
                                children: [
                                  jsx.jsx("span", { className: "mpt-dot", style: { background: ev.ok ? "var(--mpt-ok-dot)" : "var(--mpt-err-dot)" } }),
                                  ev.ok ? "成功" : "错误",
                                ],
                              }),
                            }),
                            jsx.jsx("td", {
                              className: "num",
                              children: jsx.jsxs("div", {
                                className: "mpt-speed-stack",
                                children: [
                                  jsx.jsx("span", { className: "mpt-speed-main", children: ev.tps != null ? `${ev.tps} tok/s` : "—" }),
                                  jsx.jsx("span", { className: "mpt-speed-sub", children: mptFmtDurSec(ev.durationMs) }),
                                ],
                              }),
                            }),
                            jsx.jsx("td", { className: "num", children: mptFmtCompact(ev.inputTokens) }),
                            jsx.jsx("td", { className: "num", children: mptFmtCompact(ev.cacheReadTokens) }),
                            jsx.jsx("td", {
                              className: "num",
                              children: jsx.jsxs("div", {
                                style: { display: "inline-flex", flexDirection: "column", alignItems: "flex-end" },
                                children: [
                                  jsx.jsx("span", {
                                    className: "mpt-cache-hit",
                                    "data-tone": hitTone,
                                    children: hit != null ? `${hit.toFixed(1)}%` : "—",
                                  }),
                                  ev.cacheDrop && jsx.jsx("span", { className: "mpt-cache-drop-tag", children: "缓存掉落" }),
                                ],
                              }),
                            }),
                            jsx.jsx("td", { className: "num", children: mptFmtCompact(ev.outputTokens) }),
                            jsx.jsx("td", { className: "num", children: ev.priced ? mptFmtMoneyShort(ev.costUsd, currency, fxRate) : "-" }),
                          ],
                        }, ev.id);
                      }),
                  }),
                ],
              }),
            }),
            eventsData && jsx.jsxs("div", {
              style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", borderTop: "1px solid var(--mpt-border)" },
              children: [
                jsx.jsx("span", { className: "mpt-muted", children: `共 ${eventsData.total} 条记录 · 第 ${eventsData.page} / ${eventsData.totalPages} 页` }),
                jsx.jsxs("div", {
                  style: { display: "flex", gap: 6 },
                  children: [
                    jsx.jsx("button", { type: "button", className: "mpt-btn", disabled: evPage <= 1, onClick: () => setEvPage(p => Math.max(1, p - 1)), children: "上一页" }),
                    jsx.jsx("button", { type: "button", className: "mpt-btn", disabled: evPage >= (eventsData.totalPages || 1), onClick: () => setEvPage(p => p + 1), children: "下一页" }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    });
  };

  const renderQuota = () => {
    const q = quotaData;
    const s = q?.summary;
    const w = q?.window;
    return jsx.jsxs(React.Fragment, {
      children: [
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card-head",
              children: [
                jsx.jsx("h2", { children: "本轮周期额度与吞吐总览" }),
                w && jsx.jsx("span", { className: "mpt-muted", children: w.resetAtMs ? `周期重置：${mptFmtDateFull(w.resetAtMs)}` : "滚动 7 天窗口" }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-metrics",
              style: { padding: "0 16px 16px" },
              children: [
                jsx.jsxs("div", { className: "mpt-card mpt-metric", children: [jsx.jsx("span", { className: "mpt-metric-label", children: "本轮估算总值" }), jsx.jsx("div", { className: "mpt-value", children: s ? mptFmtMoney(s.costUsd, currency, fxRate) : "—" }), jsx.jsx("span", { className: "mpt-muted", children: s ? `${mptFmtCompact(s.requests)} 次请求 · ${mptFmtCompact(s.totalTokens)} Token` : "" })] }),
                jsx.jsxs("div", { className: "mpt-card mpt-metric", children: [jsx.jsx("span", { className: "mpt-metric-label", children: "全站平均速度" }), jsx.jsx("div", { className: "mpt-value", children: s?.avgTps != null ? `${s.avgTps} tok/s` : "—" }), jsx.jsx("span", { className: "mpt-muted", children: s?.peakTps != null ? `稳健峰值 ${s.peakTps} tok/s` : "等待足够流式样本" })] }),
                jsx.jsxs("div", { className: "mpt-card mpt-metric", children: [jsx.jsx("span", { className: "mpt-metric-label", children: "全局缓存命中率" }), jsx.jsx("div", { className: "mpt-value", style: { color: "var(--mpt-ok)" }, children: s ? `${s.cacheHitRate}%` : "—" }), jsx.jsx("span", { className: "mpt-muted", children: s ? `累计命中 ${mptFmtCompact(s.cacheReadTokens)}` : "" })] }),
              ],
            }),
          ],
        }),
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsx("div", { className: "mpt-card-head", children: jsx.jsx("h2", { children: "按模型周期明细" }) }),
            jsx.jsx("div", {
              className: "mpt-table-wrap",
              children: jsx.jsxs("table", {
                className: "mpt-table",
                children: [
                  jsx.jsx("thead", { children: jsx.jsxs("tr", { children: [jsx.jsx("th", { children: "模型" }), jsx.jsx("th", { children: "Agent" }), jsx.jsx("th", { className: "num", children: "请求" }), jsx.jsx("th", { className: "num", children: "Token" }), jsx.jsx("th", { className: "num", children: "占比" }), jsx.jsx("th", { className: "num", children: "估算费用" })] }) }),
                  jsx.jsx("tbody", {
                    children: (q?.distribution || []).map(d => jsx.jsxs("tr", {
                      children: [
                        jsx.jsxs("td", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [jsx.jsx("span", { className: "mpt-dot", style: { background: d.color } }), jsx.jsx("span", { style: { fontWeight: 500 }, children: d.model })] }),
                        jsx.jsx("td", { className: "mpt-muted", children: d.agent }),
                        jsx.jsx("td", { className: "num", children: mptFmtCompact(d.calls) }),
                        jsx.jsx("td", { className: "num", children: mptFmtCompact(d.tokens) }),
                        jsx.jsx("td", { className: "num", children: `${d.tokenPct}%` }),
                        jsx.jsx("td", { className: "num", children: d.priced ? mptFmtMoney(d.costUsd, currency, fxRate) : "-" }),
                      ],
                    }, d.model)),
                  }),
                ],
              }),
            }),
          ],
        }),
      ],
    });
  };

  const renderPricing = () => {
    const customEntries = Object.entries(settings?.customPricing || {});
    const baseline = busState.baselinePricing || [];
    return jsx.jsxs(React.Fragment, {
      children: [
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card-head",
              children: [
                jsx.jsx("h2", { children: "货币与汇率" }),
                saveNotice && jsx.jsx("span", { style: { color: "var(--mpt-ok)", fontSize: 12 }, children: saveNotice }),
              ],
            }),
            jsx.jsxs("div", {
              style: { padding: "2px 16px 16px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" },
              children: [
                jsx.jsxs("div", {
                  className: "mpt-seg",
                  children: [
                    jsx.jsx("button", { type: "button", className: "mpt-seg-btn", "aria-pressed": currency === "USD" ? "true" : "false", onClick: () => applySetting({ currency: "USD" }), children: "USD ($)" }),
                    jsx.jsx("button", { type: "button", className: "mpt-seg-btn", "aria-pressed": currency === "CNY" ? "true" : "false", onClick: () => applySetting({ currency: "CNY" }), children: "CNY (¥)" }),
                  ],
                }),
                jsx.jsxs("label", {
                  className: "mpt-muted",
                  style: { display: "inline-flex", alignItems: "center", gap: 6 },
                  children: [
                    "1 USD =",
                    jsx.jsx("input", {
                      className: "mpt-input",
                      type: "number", step: "0.05", style: { width: 84 },
                      defaultValue: fxRate,
                      onBlur: e => { const v = Number(e.target.value); if (Number.isFinite(v) && v > 0) applySetting({ fxRateCny: v }); },
                    }),
                    "CNY",
                  ],
                }),
              ],
            }),
          ],
        }),
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsx("div", { className: "mpt-card-head", children: jsx.jsx("h2", { children: "自定义模型单价（USD / 1M Tokens，优先于内置表）" }) }),
            jsx.jsxs("div", {
              style: { padding: "0 16px 14px", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },
              children: [
                jsx.jsx("input", { className: "mpt-input", placeholder: "模型前缀，如 my-model", value: newPriceModel, onChange: e => setNewPriceModel(e.target.value), style: { minWidth: 180 } }),
                jsx.jsx("input", { className: "mpt-input", type: "number", step: "0.01", placeholder: "输入 $/1M", value: newPriceIn, onChange: e => setNewPriceIn(e.target.value), style: { width: 108 } }),
                jsx.jsx("input", { className: "mpt-input", type: "number", step: "0.01", placeholder: "输出 $/1M", value: newPriceOut, onChange: e => setNewPriceOut(e.target.value), style: { width: 108 } }),
                jsx.jsx("input", { className: "mpt-input", type: "number", step: "0.01", placeholder: "缓存读 $/1M", value: newPriceCache, onChange: e => setNewPriceCache(e.target.value), style: { width: 118 } }),
                jsx.jsx("button", { type: "button", className: "mpt-btn mpt-btn-primary", onClick: saveCustomPrice, children: "添加覆盖" }),
              ],
            }),
            customEntries.length > 0 && jsx.jsx("div", {
              className: "mpt-table-wrap",
              children: jsx.jsxs("table", {
                className: "mpt-table",
                children: [
                  jsx.jsx("thead", { children: jsx.jsxs("tr", { children: [jsx.jsx("th", { children: "自定义前缀" }), jsx.jsx("th", { className: "num", children: "输入" }), jsx.jsx("th", { className: "num", children: "输出" }), jsx.jsx("th", { className: "num", children: "缓存读取" }), jsx.jsx("th", { className: "num", children: "操作" })] }) }),
                  jsx.jsx("tbody", {
                    children: customEntries.map(([k, v]) => jsx.jsxs("tr", {
                      children: [
                        jsx.jsx("td", { style: { fontWeight: 500 }, children: k }),
                        jsx.jsx("td", { className: "num", children: `$${v.input}` }),
                        jsx.jsx("td", { className: "num", children: `$${v.output}` }),
                        jsx.jsx("td", { className: "num", children: `$${v.cacheRead}` }),
                        jsx.jsx("td", { className: "num", children: jsx.jsx("button", { type: "button", className: "mpt-btn", style: { height: 26, fontSize: 11.5 }, onClick: () => removeCustomPrice(k), children: "删除" }) }),
                      ],
                    }, k)),
                  }),
                ],
              }),
            }),
          ],
        }),
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsx("div", { className: "mpt-card-head", children: jsx.jsx("h2", { children: "内置参考价目表（USD / 1M Tokens）" }) }),
            jsx.jsx("div", {
              className: "mpt-table-wrap",
              children: jsx.jsxs("table", {
                className: "mpt-table",
                children: [
                  jsx.jsx("thead", { children: jsx.jsxs("tr", { children: [jsx.jsx("th", { children: "模型" }), jsx.jsx("th", { className: "num", children: "输入" }), jsx.jsx("th", { className: "num", children: "输出" }), jsx.jsx("th", { className: "num", children: "缓存读取" }), jsx.jsx("th", { className: "num", children: "缓存写入" })] }) }),
                  jsx.jsx("tbody", {
                    children: baseline.map(r => jsx.jsxs("tr", {
                      children: [
                        jsx.jsx("td", { style: { fontWeight: 500 }, children: r.model }),
                        jsx.jsx("td", { className: "num", children: `$${r.input}` }),
                        jsx.jsx("td", { className: "num", children: `$${r.output}` }),
                        jsx.jsx("td", { className: "num", children: `$${r.cacheRead}` }),
                        jsx.jsx("td", { className: "num", children: `$${r.cacheWrite}` }),
                      ],
                    }, r.model)),
                  }),
                ],
              }),
            }),
          ],
        }),
      ],
    });
  };

  const renderSettings = () => {
    const wb = settings?.workingBeam || { enabled: true, palette: "gemini", speed: 100 };
    const ct = settings?.composerTps || { enabled: true, tone: "semantic" };
    const cr = settings?.composerContextRing || { enabled: true };
    const so = settings?.sources || { mirasimTraffic: true, antigravityCli: true, antigravityDesktop: true };
    return jsx.jsxs(React.Fragment, {
      children: [
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsxs("div", {
              className: "mpt-card-head",
              children: [
                jsx.jsx("h2", { children: "输入框动效与实时指示器" }),
                saveNotice && jsx.jsx("span", { style: { color: "var(--mpt-ok)", fontSize: 12 }, children: saveNotice }),
              ],
            }),
            /* Live WebGL Beam Preview (running comet vs awaiting amber breathing) */
            jsx.jsx("div", {
              style: { padding: "4px 16px 14px" },
              children: jsx.jsxs("div", {
                ref: previewBoxRef,
                className: "mpt-beam-preview-shell",
                children: [
                  jsx.jsx(MirasimPowertoolsBeamV1, {
                    composerRef: previewBoxRef,
                    active: !!wb.enabled && (previewMode === "running" || wb.awaitingGlow !== false),
                    mode: previewMode,
                    paletteKey: wb.palette,
                    speed: wb.speed,
                    portal: false,
                  }),
                  jsx.jsxs("div", {
                    children: [
                      jsx.jsx("div", { style: { fontSize: 13, fontWeight: 500 }, children: previewMode === "awaiting" ? "等待回复呼吸预览（琥珀金全边框呼吸提醒）" : "运行流光预览（发送即刻秒亮，贴合外边框）" }),
                      jsx.jsx("div", {
                        className: "mpt-muted",
                        children: !wb.enabled
                          ? "已关闭输入框流光边框"
                          : previewMode === "awaiting"
                            ? (wb.awaitingGlow !== false ? "检测到提问 / 权限确认时自动切换为琥珀金柔和呼吸" : "已设为等待回复时自动熄灭光束")
                            : `当前配色：${(MIRASIM_POWERTOOLS_PALETTES[wb.palette] || MIRASIM_POWERTOOLS_PALETTES.gemini).label} · 速度 ${wb.speed}%`,
                      }),
                    ],
                  }),
                  jsx.jsxs("div", {
                    style: { display: "inline-flex", alignItems: "center", gap: 10 },
                    children: [
                      jsx.jsxs("div", {
                        className: "mpt-seg",
                        children: [
                          jsx.jsx("button", { type: "button", className: "mpt-seg-btn", "aria-pressed": previewMode === "running" ? "true" : "false", onClick: () => setPreviewMode("running"), children: "运行流光" }),
                          jsx.jsx("button", { type: "button", className: "mpt-seg-btn", "aria-pressed": previewMode === "awaiting" ? "true" : "false", onClick: () => setPreviewMode("awaiting"), children: "等待回复" }),
                        ],
                      }),
                      previewMode === "awaiting"
                        ? jsx.jsxs("span", { className: "mpt-awaiting-badge", children: [jsx.jsx("span", { className: "mpt-awaiting-dot" }), "等待回复"] })
                        : jsx.jsxs("span", {
                          style: { display: "inline-flex", alignItems: "center", gap: 6, color: "var(--mpt-ok)", fontSize: 12.5, fontWeight: 500, fontVariantNumeric: "tabular-nums" },
                          children: [jsx.jsx("span", { className: "mpt-live-dot" }), jsx.jsx(MptIconGauge, { size: 14 }), "225.2 tok/s"],
                        }),
                    ],
                  }),
                ],
              }),
            }),
            jsx.jsxs("div", {
              className: "mpt-setting-row",
              children: [
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontWeight: 500, fontSize: 13 }, children: "输入框运行流光边框（Working Beam）" }), jsx.jsx("div", { className: "mpt-muted", children: "发送瞬间零延迟亮起，模型推理、工具调用与后台子代理运行期间持续环绕发光" })] }),
                jsx.jsx("button", { type: "button", className: "mpt-switch", "data-on": String(!!wb.enabled), onClick: () => applySetting({ workingBeam: { enabled: !wb.enabled } }) }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-setting-row",
              children: [
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontWeight: 500, fontSize: 13 }, children: "等待回复琥珀呼吸提醒（Awaiting）" }), jsx.jsx("div", { className: "mpt-muted", children: "开启：Agent 等待你回答问题或确认审批时切为琥珀金全边框呼吸；关闭：等待回复时暂停熄灭光束" })] }),
                jsx.jsx("button", { type: "button", className: "mpt-switch", "data-on": String(wb.awaitingGlow !== false), onClick: () => applySetting({ workingBeam: { awaitingGlow: wb.awaitingGlow === false } }) }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-setting-row",
              children: [
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontWeight: 500, fontSize: 13 }, children: "光束配色" }), jsx.jsx("div", { className: "mpt-muted", children: "切换流光渐变方案，或跟随当前 Mirasim 主题强调色" })] }),
                jsx.jsx("div", {
                  className: "mpt-seg",
                  children: Object.entries(MIRASIM_POWERTOOLS_PALETTES).map(([k, info]) => jsx.jsx("button", {
                    type: "button",
                    className: "mpt-seg-btn",
                    "aria-pressed": wb.palette === k ? "true" : "false",
                    onClick: () => applySetting({ workingBeam: { palette: k } }),
                    children: info.label,
                  }, k)),
                }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-setting-row",
              children: [
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontWeight: 500, fontSize: 13 }, children: `流光速度（${wb.speed}%）` }), jsx.jsx("div", { className: "mpt-muted", children: "40%（柔和）到 200%（明快）" })] }),
                jsx.jsx("input", {
                  type: "range", min: 40, max: 200, step: 10, value: wb.speed,
                  onChange: e => applySetting({ workingBeam: { speed: Number(e.target.value) } }),
                  style: { width: 170, accentColor: "var(--mpt-accent)" },
                }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-setting-row",
              children: [
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontWeight: 500, fontSize: 13 }, children: "实时速度与会话统计浮窗（tok/s）" }), jsx.jsx("div", { className: "mpt-muted", children: "在输入框工具栏显示实时 tok/s，点击展开会话统计与吞吐趋势图" })] }),
                jsx.jsx("button", { type: "button", className: "mpt-switch", "data-on": String(!!ct.enabled), onClick: () => applySetting({ composerTps: { enabled: !ct.enabled } }) }),
              ],
            }),
            jsx.jsxs("div", {
              className: "mpt-setting-row",
              children: [
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontWeight: 500, fontSize: 13 }, children: "上下文占用圆环" }), jsx.jsx("div", { className: "mpt-muted", children: "在输入框左下工具栏显示实时上下文百分比圆环" })] }),
                jsx.jsx("button", { type: "button", className: "mpt-switch", "data-on": String(!!cr.enabled), onClick: () => applySetting({ composerContextRing: { enabled: !cr.enabled } }) }),
              ],
            }),
          ],
        }),
        jsx.jsxs("div", {
          className: "mpt-card",
          children: [
            jsx.jsx("div", { className: "mpt-card-head", children: jsx.jsx("h2", { children: "数据源（零外部插件，全部内置读取）" }) }),
            [
              ["mirasimTraffic", "Mirasim 内置流量账本（Claude / Codex / BYOK）", "直接读取 Mirasim 后端内置流量库，覆盖非 Antigravity 会话"],
              ["antigravityCli", "Antigravity CLI 本地会话库（~/.gemini/antigravity-cli）", "精准解析 TTFT、流式 TPS、思考 Token、项目归属与缓存命中"],
              ["antigravityDesktop", "Antigravity Desktop 本地会话库（~/.gemini/antigravity）", "同步纳入桌面版 Antigravity 历史用量与项目统计"],
            ].map(([k, title, sub]) => jsx.jsxs("div", {
              className: "mpt-setting-row",
              children: [
                jsx.jsxs("div", { children: [jsx.jsx("div", { style: { fontWeight: 500, fontSize: 13 }, children: title }), jsx.jsx("div", { className: "mpt-muted", children: sub })] }),
                jsx.jsx("button", { type: "button", className: "mpt-switch", "data-on": String(!!so[k]), onClick: () => applySetting({ sources: { [k]: !so[k] } }) }),
              ],
            }, k)),
          ],
        }),
      ],
    });
  };

  const tabs = [
    ["overview", "概览"],
    ["requests", "请求事件"],
    ["errors", "错误事件"],
    ["quota", "额度"],
    ["pricing", "价格"],
    ["settings", "设置"],
  ];

  const modal = jsx.jsx("div", {
    className: "mpt-backdrop",
    "data-testid": "mirasim-powertools-modal",
    onClick: e => { if (e.target === e.currentTarget) MirasimPowertoolsBusV1.closeModal(); },
    children: jsx.jsxs("div", {
      className: "mpt-modal",
      "data-tab": tab,
      children: [
        jsx.jsx("div", {
          className: "mpt-header-wrap",
          "data-scrolled": scrolled ? "true" : "false",
          children: jsx.jsxs("div", {
            className: "mpt-header",
            children: [
              jsx.jsxs("div", {
                className: "mpt-brand",
                children: [
                  jsx.jsx("span", { className: "mpt-brand-icon", children: jsx.jsx(MptIconSliders, { size: 17 }) }),
                  jsx.jsx("span", { children: "Powertools" }),
                ],
              }),
              jsx.jsxs("div", {
                className: "mpt-header-right",
                children: [
                  jsx.jsx("div", {
                    className: "mpt-tabs",
                    role: "tablist",
                    children: tabs.map(([id, label]) => jsx.jsx("button", {
                      type: "button",
                      className: "mpt-tab",
                      "aria-current": tab === id ? "page" : undefined,
                      onClick: () => MirasimPowertoolsBusV1.setTab(id),
                      children: label,
                    }, id)),
                  }),
                  jsx.jsx("button", {
                    type: "button",
                    className: "mpt-icon-circle",
                    title: "刷新数据",
                    onClick: () => loadData(tab),
                    children: jsx.jsx(MptIconRefresh, { size: 14 }),
                  }),
                  jsx.jsx("button", {
                    type: "button",
                    className: "mpt-icon-circle",
                    title: "关闭 (Esc)",
                    onClick: () => MirasimPowertoolsBusV1.closeModal(),
                    style: { fontSize: 16, lineHeight: 1 },
                    children: "×",
                  }),
                ],
              }),
            ],
          }),
        }),
        jsx.jsx("div", {
          className: "mpt-body",
          onScroll: e => { const s = (e.currentTarget?.scrollTop || 0) > 4; if (s !== scrolled) setScrolled(s); },
          children: jsx.jsxs("div", {
            className: "mpt-container",
            children: [
              error && jsx.jsx("div", {
                className: "mpt-card",
                style: { padding: "10px 14px", borderColor: "var(--mpt-err)", color: "var(--mpt-err)", fontSize: 12.5 },
                children: `加载失败：${error}`,
              }),
              tab === "overview" && renderOverview(),
              tab === "requests" && renderEvents(false),
              tab === "errors" && renderEvents(true),
              tab === "quota" && renderQuota(),
              tab === "pricing" && renderPricing(),
              tab === "settings" && renderSettings(),
            ],
          }),
        }),
      ],
    }),
  });

  return __PORTAL__ ? __PORTAL__.createPortal(modal, document.body) : modal;
}

/* Composer Inline Widget + Clickable Session Stats Popover (Screenshots 1 & 2) */
function MirasimPowertoolsComposerV1({ composerRef, sessionKey, agent, busy, sending, gauge }) {
  const React = __REACT__;
  const jsx = __JSX__;
  let host = null;
  try { host = __CONTEXT__(); } catch {}
  const client = host?.session?.client ?? null;
  const ownerId = React.useId();
  const tpsBtnRef = React.useRef(null);
  const popRef = React.useRef(null);

  const [busState, setBusState] = React.useState(() => ({ ...MirasimPowertoolsBusV1.state }));
  const [live, setLive] = React.useState(null);
  const [domAwaiting, setDomAwaiting] = React.useState(false);
  const [popOpen, setPopOpen] = React.useState(false);
  const [popPos, setPopPos] = React.useState(null);
  const [moreOpen, setMoreOpen] = React.useState(false);

  React.useEffect(() => {
    mirasimPowertoolsEnsureStyle();
    const unsub = MirasimPowertoolsBusV1.subscribe(s => setBusState({ ...s }));
    const unreg = MirasimPowertoolsBusV1.registerOwner(ownerId);
    if (client) MirasimPowertoolsBusV1.ensureSettings(client);
    return () => { unsub(); unreg(); };
  }, [client, ownerId]);

  // 0ms split-pane-scoped awaiting detector watching Mirasim's native [data-state="awaiting"] badge inside [data-tile-key]
  React.useEffect(() => {
    const el = composerRef?.current;
    const scope = el?.closest?.("[data-tile-key]") || null;
    if (!scope || typeof MutationObserver !== "function") { setDomAwaiting(false); return; }
    const check = () => {
      try {
        const hit = Boolean(scope.querySelector?.('[data-state="awaiting"]'));
        setDomAwaiting(prev => (prev === hit ? prev : hit));
      } catch {}
    };
    check();
    const mo = new MutationObserver(check);
    try { mo.observe(scope, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-state"] }); } catch {}
    return () => { try { mo.disconnect(); } catch {} };
  }, [composerRef, sessionKey, busy]);

  React.useEffect(() => {
    if (!client || !sessionKey) { setLive(null); return; }
    setLive(prev => (prev && prev.sessionKey === sessionKey ? prev : null));
    let cancelled = false;
    let inFlight = false;
    const isPaneVisible = () => {
      if (typeof document !== "undefined" && document.hidden) return false;
      const el = composerRef?.current;
      if (el?.closest?.("[data-pane-hidden], .pane-parked, [inert]")) return false;
      return true;
    };
    const poll = (force = false) => {
      if (cancelled || inFlight || client.connected === false) return;
      if (!force && !isPaneVisible()) return;
      inFlight = true;
      MirasimPowertoolsBusV1.rpc(client, "sessionLive", { sessionKey, agent: agent || "" }, 12000)
        .then(data => {
          if (!cancelled && (!data || !data.sessionKey || data.sessionKey === sessionKey)) {
            setLive(data);
          }
        })
        .catch(() => {})
        .finally(() => { inFlight = false; });
    };
    poll();
    const iv = setInterval(() => poll(false), (busy || sending) ? 4000 : 12000);
    const onWake = () => { if (isPaneVisible()) poll(false); };
    const offConn = typeof client.onConnection === "function" ? client.onConnection(up => { if (up) onWake(); }) : null;
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onWake);
    const tile = composerRef?.current?.closest?.("[data-tile-key]") || null;
    let paneObserver = null;
    if (tile && typeof MutationObserver === "function") {
      paneObserver = new MutationObserver(() => onWake());
      try { paneObserver.observe(tile, { attributes: true, attributeFilter: ["data-pane-hidden", "class", "inert"] }); } catch {}
    }
    return () => {
      cancelled = true;
      clearInterval(iv);
      offConn?.();
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onWake);
      try { paneObserver?.disconnect(); } catch {}
    };
  }, [client, sessionKey, agent, busy, sending, composerRef]);

  // Reposition & click-outside / Esc close for interactive Session Stats Popover
  React.useEffect(() => {
    if (!popOpen) return;
    const updatePos = () => {
      try {
        const el = tpsBtnRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const w = 286;
        const left = Math.max(12, Math.min((window.innerWidth || 1280) - w - 12, r.left - 24));
        const bottom = Math.max(12, (window.innerHeight || 720) - r.top + 10);
        setPopPos({ left, bottom });
      } catch {}
    };
    updatePos();
    const onDown = e => {
      if (popRef.current?.contains?.(e.target) || tpsBtnRef.current?.contains?.(e.target)) return;
      setPopOpen(false);
    };
    const onKey = e => { if (e.key === "Escape") setPopOpen(false); };
    window.addEventListener("mousedown", onDown, true);
    window.addEventListener("resize", updatePos);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown, true);
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [popOpen]);

  const settings = busState.settings;
  const isAwaiting = Boolean(domAwaiting || live?.awaiting);
  const isWorking = Boolean(busy || sending);
  const awaitingGlowOn = settings?.workingBeam?.awaitingGlow !== false;
  const beamMode = isAwaiting ? "awaiting" : "running";
  const beamActive = Boolean(settings?.workingBeam?.enabled) && (isAwaiting ? awaitingGlowOn : isWorking);
  const pct = gauge?.pct != null ? Math.max(0, Math.min(100, Number(gauge.pct)))
    : live?.context?.percent != null ? Math.max(0, Math.min(100, Number(live.context.percent)))
    : null;
  const ringR = 5.2, ringC = 2 * Math.PI * ringR;
  const ringColor = pct != null ? (pct >= 85 ? "var(--th-err, #b93636)" : pct >= 65 ? "var(--th-warn, #a88300)" : "var(--th-fg-3, #64748b)") : "currentColor";
  const tpsVal = live?.tps ?? live?.avgTps ?? null;
  const tpsText = tpsVal != null ? `${Number(tpsVal).toFixed(1)} tok/s` : isAwaiting ? "— tok/s" : (sending && !busy ? "等待响应…" : isWorking ? "生成中…" : "— tok/s");
  const tpsColor = mptSpeedColor(tpsVal, settings?.composerTps?.tone);
  const currency = settings?.currency || "USD";
  const fxRate = settings?.fxRateCny || 7.25;

  const popoverNode = popOpen && popPos && __PORTAL__
    ? __PORTAL__.createPortal(jsx.jsxs("div", {
      ref: popRef,
      className: "mpt-popover",
      "data-testid": "mirasim-powertools-session-popover",
      style: { left: popPos.left, bottom: popPos.bottom },
      children: [
        jsx.jsxs("div", {
          className: "mpt-pop-head",
          children: [
            jsx.jsx("span", { className: "mpt-pop-title", children: "会话统计" }),
            jsx.jsxs("button", {
              type: "button",
              className: "mpt-pop-dash-btn",
              onClick: () => { setPopOpen(false); MirasimPowertoolsBusV1.openModal("overview"); },
              children: ["Powertools", jsx.jsx(MptIconDrill, { size: 11 })],
            }),
          ],
        }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "轮次 / 步数" }), jsx.jsx("span", { className: "mpt-pop-v", children: live?.turns != null || live?.stepCount != null ? `${live.turns ?? 1} / ${live.stepCount ?? live.requestCount ?? 0}` : `${live?.requestCount ?? 0} 次请求` })] }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "累计 Token" }), jsx.jsx("span", { className: "mpt-pop-v", children: live ? mptFmtCompact(live.totalTokens, true) : "—" })] }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "API 参考费用" }), jsx.jsx("span", { className: "mpt-pop-v", children: live ? mptFmtMoney(live.totalCostUsd, currency, fxRate) : "—" })] }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "平均速度" }), jsx.jsx("span", { className: "mpt-pop-v", children: live?.avgTps != null ? `${Number(live.avgTps).toFixed(1)} tok/s${live?.avgTpsMode === "whole" ? " (整段)" : ""}` : "—" })] }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "峰值速度" }), jsx.jsx("span", { className: "mpt-pop-v", children: live?.peakTps != null ? `${Number(live.peakTps).toFixed(1)} tok/s` : "—" })] }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "最近速度" }), jsx.jsx("span", { className: "mpt-pop-v", children: live?.tps != null ? `${Number(live.tps).toFixed(1)} tok/s${live?.latestTpsMode === "whole" ? " (整段)" : ""}` : "—" })] }),

        jsx.jsx(MirasimPowertoolsSessionSparkV1, {
          series: live?.recentSpeedSeries,
          latestOut: live?.latestOutputTokens,
          latestTtftMs: live?.latestTtftMs,
          latestMode: live?.latestTpsMode,
        }),

        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "缓存命中" }), jsx.jsx("span", { className: "mpt-pop-v", children: live?.cacheHitRate != null ? `${Number(live.cacheHitRate).toFixed(1)}%` : "—" })] }),

        jsx.jsxs("button", {
          type: "button",
          className: "mpt-pop-more-btn",
          "aria-expanded": moreOpen ? "true" : "false",
          onClick: () => setMoreOpen(v => !v),
          children: [
            jsx.jsx("span", { children: "更多统计" }),
            jsx.jsx("span", { style: { fontSize: 10, opacity: 0.75 }, children: moreOpen ? "∨" : ">" }),
          ],
        }),

        moreOpen && jsx.jsxs("div", {
          children: [
            jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "输入" }), jsx.jsx("span", { className: "mpt-pop-v", children: live ? mptFmtCompact(live.totalInputTokens, true) : "—" })] }),
            jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "缓存读取" }), jsx.jsx("span", { className: "mpt-pop-v", children: live ? mptFmtCompact(live.totalCacheReadTokens, true) : "—" })] }),
            live?.totalCacheWriteTokens > 0 && jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "缓存写入" }), jsx.jsx("span", { className: "mpt-pop-v", children: mptFmtCompact(live.totalCacheWriteTokens, true) })] }),
            jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "输出" }), jsx.jsx("span", { className: "mpt-pop-v", children: live ? mptFmtCompact(live.totalOutputTokens, true) : "—" })] }),
            live?.thinkingTokens > 0 && jsx.jsxs("div", {
              className: "mpt-pop-row indent",
              children: [
                jsx.jsx("span", { className: "mpt-pop-k", children: "思考 Token" }),
                jsx.jsx("span", { className: "mpt-pop-v", children: `${mptFmtCompact(live.thinkingTokens, true)}${live.thinkingPct != null ? ` (${live.thinkingPct}%)` : ""}` }),
              ],
            }),
            jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "请求次数" }), jsx.jsx("span", { className: "mpt-pop-v", children: live?.requestCount ?? 0 })] }),
            jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "错误次数" }), jsx.jsx("span", { className: "mpt-pop-v", style: (live?.errorCount || 0) > 0 ? { color: "var(--mpt-err)" } : undefined, children: live?.errorCount ?? 0 })] }),
            live?.toolCalls != null && jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "工具调用" }), jsx.jsx("span", { className: "mpt-pop-v", children: live.toolCalls })] }),
          ],
        }),

        jsx.jsx("div", { className: "mpt-pop-divider" }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "模型用时" }), jsx.jsx("span", { className: "mpt-pop-v", children: mptFmtDurZh(live?.modelTimeMs) })] }),
        live?.toolTimeMs != null && jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "工具用时" }), jsx.jsx("span", { className: "mpt-pop-v", children: mptFmtDurZh(live.toolTimeMs) })] }),
        jsx.jsxs("div", { className: "mpt-pop-row", children: [jsx.jsx("span", { className: "mpt-pop-k", children: "首 Token 延迟" }), jsx.jsx("span", { className: "mpt-pop-v", children: mptFmtDurZh(live?.avgTtftMs) })] }),
      ],
    }), document.body)
    : null;

  return jsx.jsxs("div", {
    className: "mpt-composer-group",
    "data-mirasim-powertools": "v7",
    children: [
      jsx.jsx(MirasimPowertoolsBeamV1, {
        composerRef,
        active: beamActive,
        mode: beamMode,
        paletteKey: settings?.workingBeam?.palette || "gemini",
        speed: settings?.workingBeam?.speed || 100,
      }),
      isAwaiting && jsx.jsxs("span", {
        className: "mpt-awaiting-badge",
        "data-testid": "mirasim-powertools-awaiting",
        title: "Agent 正在等待你的回复或审批确认",
        children: [
          jsx.jsx("span", { className: "mpt-awaiting-dot" }),
          "等待回复",
        ],
      }),
      settings?.composerContextRing?.enabled && pct != null && jsx.jsxs("button", {
        type: "button",
        className: "mpt-pill",
        "data-testid": "mirasim-powertools-ctx",
        onClick: () => MirasimPowertoolsBusV1.openModal("overview"),
        title: live?.context ? `上下文 ${Math.round(pct)}% (${mptFmtCompact(live.context.usedTokens, true)} / ${mptFmtCompact(live.context.maxTokens, true)}) · 点击打开 Powertools` : `上下文 ${Math.round(pct)}% · 点击打开 Powertools`,
        children: [
          jsx.jsxs("svg", {
            width: 14, height: 14, viewBox: "0 0 14 14",
            children: [
              jsx.jsx("circle", { cx: 7, cy: 7, r: ringR, fill: "none", stroke: "currentColor", strokeOpacity: 0.22, strokeWidth: 1.8 }),
              jsx.jsx("circle", {
                cx: 7, cy: 7, r: ringR, fill: "none",
                stroke: ringColor, strokeWidth: 1.8, strokeLinecap: "round",
                strokeDasharray: `${(ringC * pct / 100).toFixed(2)} ${ringC.toFixed(2)}`,
                transform: "rotate(-90 7 7)",
              }),
            ],
          }),
          jsx.jsx("span", { children: `${Math.round(pct)}%` }),
        ],
      }),
      settings?.composerTps?.enabled && jsx.jsxs("button", {
        ref: tpsBtnRef,
        type: "button",
        className: "mpt-pill",
        "data-testid": "mirasim-powertools-tps",
        "aria-expanded": popOpen ? "true" : "false",
        style: { color: tpsColor },
        onClick: () => setPopOpen(v => !v),
        title: tpsVal != null
          ? `${live?.latestTpsMode === "whole" ? "最近整段速度（含首字）" : "最近流式解码速度"} ${Number(tpsVal).toFixed(1)} tok/s · 点击展开会话统计与吞吐趋势`
          : "点击展开会话统计与吞吐趋势",
        children: [
          isWorking && !isAwaiting && jsx.jsx("span", { className: "mpt-live-dot" }),
          jsx.jsx(MptIconGauge, { size: 14 }),
          jsx.jsx("span", { children: tpsText }),
        ],
      }),
      jsx.jsx("button", {
        type: "button",
        className: "mpt-pill",
        "data-testid": "mirasim-powertools-open",
        style: { padding: "0 6px" },
        onClick: () => { setPopOpen(false); MirasimPowertoolsBusV1.openModal("overview"); },
        title: "打开 Powertools 用量面板 (Alt+Shift+P)",
        children: jsx.jsx(MptIconSliders, { size: 14 }),
      }),
      popoverNode,
      MirasimPowertoolsBusV1.isOwner(ownerId) && jsx.jsx(MirasimPowertoolsModalV1, { client }),
    ],
  });
}
