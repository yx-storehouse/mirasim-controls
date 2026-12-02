'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const ptBackend = require('../runtime/powertools-backend.cjs');
const ptFrontend = require('../runtime/powertools-frontend.cjs');

function checkSyntax(source, type) {
  const res = spawnSync(process.execPath, [`--input-type=${type}`, '--check'], {
    input: source,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  });
  assert.equal(res.status, 0, `${type} syntax check failed: ${res.stderr}`);
}

function syntheticServerSource() {
  return [
    'const allow = ["getState","getTrafficMeta","getTrafficStats","getUsage"];',
    'class MockServer {',
    '  async handle(c4, d2) {',
    '    switch (d2["type"]) {',
    '      case"getTrafficStats":this["host"]["bankRunningDirectTurns"](d2["filter"]?.["sessions"]);{let m4=d2["reqId"]&&typeof d2["have"]=="string"?d2["have"]:void 0,p2=await MX()["stats"]({"userId":tut(c4),"fromMs":d2["fromMs"]});break}',
    '      default: break;',
    '    }',
    '  }',
    '}',
  ].join('\n');
}

function syntheticFrontendSource() {
  return [
    'import{j as t,r as d}from"./react-vendor.js";',
    'import{p as ys}from"./react-dom.js";',
    'const Modal=()=>ys.createPortal(t.jsx("div",{}),document.body);',
    'function Oke(){return null}',
    'function Composer({busy:o,agent:p,sessionKey:lt,gauge:Se}){',
    '  const vr=d.useRef(null);',
    '  return t.jsxs("div",{children:[',
    '    t.jsxs("div",{ref:vr,"data-composer":"root","data-composer-agent":p||void 0,children:[',
    '      t.jsxs("div",{"data-composer":"controls",children:[',
    '        t.jsx("button",{}),',
    '        t.jsx("div",{className:"flex-1"}),',
    '        t.jsx(Lve,{busy:o,backgroundBusy:!!i,scheduleArmed:vs,sendReady:yr,working:nt||c||Ta})',
    '      ]})',
    '    ]}),',
    '    t.jsx(T9,{sessionKey:lt??null}),t.jsx("div",{className:"ml-auto flex shrink-0",children:t.jsx(tT,{gauge:Se,t:n,form:"bar"})})',
    '  ]});',
    '}',
  ].join('\n');
}

test('powertools backend detection, patching, syntax validation, and fail-closed checks', () => {
  const src = syntheticServerSource();
  const det = ptBackend.detectPowertoolsBackend(src);
  assert.equal(det.compatible, true);
  assert.equal(det.metadata.frameVar, 'd2');
  assert.equal(det.metadata.clientVar, 'c4');
  assert.equal(det.metadata.trafficFn, 'MX');
  assert.equal(det.metadata.userIdOfFn, 'tut');

  const patched = ptBackend.patchPowertoolsBackend(src);
  assert.ok(patched.source.includes('"getTrafficMeta","getTrafficStats","powertoolsRpc"'));
  assert.ok(patched.source.includes('case"powertoolsRpc":{__mirasimPowertoolsRpc(this,c4,d2,{"traffic":MX,"userIdOf":tut});break}'));
  checkSyntax(patched.source, 'commonjs');

  // Re-detecting already patched source must fail closed
  assert.throws(() => ptBackend.detectPowertoolsBackend(patched.source), /already-patched|Existing powertools/);
  // Missing allowlist anchor must fail closed
  assert.throws(() => ptBackend.detectPowertoolsBackend(src.replace('"getTrafficMeta","getTrafficStats"', '"other"')), /Traffic WS allowlist anchor/);
  // Missing dispatcher anchor must fail closed
  assert.throws(() => ptBackend.detectPowertoolsBackend(src.replace('case"getTrafficStats":', 'case"other":')), /Traffic WS dispatcher anchor/);
});

test('powertools backend runtime aggregates traffic calls, computes KPIs/heatmap/health/donuts/sessionLive, and persists settings safely', async (t) => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'mirasim-pt-test-'));
  t.after(() => fs.rmSync(tmpHome, { recursive: true, force: true }));

  const fakeOs = { ...os, homedir: () => tmpHome };
  const customRequire = id => (id === 'node:os' ? fakeOs : require(id));
  const code = ptBackend.buildBackendRuntime() + '\nmodule.exports = __mirasimPowertoolsRpc;';
  const mod = { exports: null };
  vm.runInNewContext(code, {
    require: customRequire,
    module: mod,
    exports: mod.exports,
    process,
    Buffer,
    console,
    Map,
    Set,
    Date,
    Math,
    Number,
    String,
    Object,
    Array,
    Error,
    Promise,
    BigInt,
    JSON,
    RegExp,
  });
  const rpc = mod.exports;

  const now = Date.now();
  const sampleTrafficRows = [
    {
      callId: 'c1', ts: now - 120000, agent: 'claude', sessionId: 'sess-claude-1',
      workspaceLabel: 'excl', workspace: 'C:\\Users\\Administrator\\Desktop\\excl',
      model: 'claude-sonnet-4-6', status: 200, durationMs: 4000, usage: 'metered',
      input: 10000, output: 400, cacheRead: 90000, cacheWrite: 0, costUsd: 0.063,
    },
    {
      callId: 'c2', ts: now - 60000, agent: 'codex', sessionId: 'sess-codex-1',
      workspaceLabel: 'Kameleo', workspace: 'C:\\Users\\Administrator\\Desktop\\Kameleo',
      model: 'gpt-5.3-codex', status: 200, durationMs: 2000, usage: 'metered',
      input: 5000, output: 300, cacheRead: 15000, cacheWrite: 0, costUsd: null,
    },
    {
      callId: 'c3', ts: now - 30000, agent: 'claude', sessionId: 'sess-claude-1',
      workspaceLabel: 'excl', workspace: 'C:\\Users\\Administrator\\Desktop\\excl',
      model: 'claude-sonnet-4-6', status: 500, durationMs: 800, usage: 'failed',
      input: 0, output: 0, cacheRead: 0, cacheWrite: 0, error: 'HTTP 500 upstream overloaded',
    },
  ];

  const callRpc = (action, params = {}) => new Promise((resolve, reject) => {
    const fakeClient = {
      client: {
        send: frame => {
          if (frame.type !== 'powertoolsReply') return;
          if (frame.ok) resolve(frame.data);
          else reject(new Error(frame.error));
        },
      },
    };
    const fakeServer = {
      host: {
        bankRunningDirectTurns() {},
        inFlightModelCalls() { return []; },
        snapByKey: new Map([['claude:sess-claude-1', { snap: { phase: 'awaiting', interactions: [{ promptId: 'q1' }] } }]]),
        codexQuestions: new Set(),
        async getUsage() { return { capturedAt: now }; },
      },
    };
    const fakeDeps = {
      traffic: () => ({
        async calls(opts) {
          const sess = opts.filter?.sessions?.[0];
          const rows = sess ? sampleTrafficRows.filter(r => r.sessionId === sess) : sampleTrafficRows;
          return { rows, nextCursor: null };
        },
      }),
      userIdOf: () => 'usr-1',
    };
    rpc(fakeServer, fakeClient, { type: 'powertoolsRpc', reqId: 'req-1', action, params }, fakeDeps);
  });

  // 1. Overview
  const ov = await callRpc('overview', { range: '24h', agentFilter: 'all' });
  assert.equal(ov.summary.requests, 3);
  assert.equal(ov.summary.success, 2);
  assert.equal(ov.summary.errors, 1);
  assert.equal(ov.summary.inputTokens, 15000);
  assert.equal(ov.summary.outputTokens, 700);
  assert.equal(ov.summary.cacheReadTokens, 105000);
  assert.equal(ov.summary.cacheHitRate, 87.5);
  assert.ok(ov.summary.costUsd > 0.063);
  assert.equal(ov.sparklines.requests.length, 28);
  assert.equal(ov.heatmap.cells.length, 7 * 53);
  assert.equal(ov.modelHealth.length, 2);
  assert.equal(ov.modelHealth[0].slots.length, 32);
  assert.equal(ov.distribution.length, 2);
  assert.equal(ov.modelStats.length, 2);
  assert.equal(ov.modelStats[0].model, 'claude-sonnet-4-6');
  assert.equal(ov.projects.length, 2);
  assert.equal(ov.projects[0].name, 'excl');
  assert.equal(ov.projects[0].buckets.length, 28);

  // 2. Events, project drill-down, status filtering & errors
  const errs = await callRpc('events', { range: '24h', kind: 'errors' });
  assert.equal(errs.total, 1);
  assert.equal(errs.rows[0].error, 'HTTP 500 upstream overloaded');
  const projOnly = await callRpc('events', { range: '24h', projectFilter: ov.projects[1].id });
  assert.equal(projOnly.total, 1);
  assert.equal(projOnly.rows[0].projectName, 'Kameleo');
  const okOnly = await callRpc('events', { range: '24h', statusFilter: 'success' });
  assert.equal(okOnly.total, 2);
  assert.ok(okOnly.rows.every(r => r.ok && r.cacheHitRate != null));

  // 3. SessionLive TPS, recentSpeedSeries, modelTimeMs
  const live = await callRpc('sessionLive', { sessionKey: 'claude:sess-claude-1', agent: 'claude' });
  assert.equal(live.tps, 100);
  assert.equal(live.requestCount, 2);
  assert.equal(live.errorCount, 1);
  assert.equal(live.cacheHitRate, 90);
  assert.equal(live.projectName, 'excl');
  assert.equal(live.modelTimeMs, 4800);
  assert.equal(live.recentSpeedSeries.length, 1);
  assert.equal(live.awaiting, true);
  assert.equal(live.phase, 'awaiting');
  assert.equal(live.interactionCount, 1);

  // 4. Settings persistence & legacy palette migration (isolated inside tmpHome/.mirasim-extras/powertools-settings.json)
  const saved = await callRpc('saveSettings', {
    settings: {
      workingBeam: { enabled: true, palette: 'cyan', speed: 140 },
      currency: 'CNY',
      fxRateCny: 7.3,
      customPricing: { 'my-custom-model': { input: 1, output: 5, cacheRead: 0.1, cacheWrite: 1 } },
    },
  });
  assert.equal(saved.settings.workingBeam.palette, 'aurora');
  const savedNeon = await callRpc('saveSettings', { settings: { workingBeam: { palette: 'neon' } } });
  assert.equal(savedNeon.settings.workingBeam.palette, 'neon');
  assert.equal(saved.settings.workingBeam.speed, 140);
  assert.equal(saved.settings.currency, 'CNY');
  assert.equal(saved.settings.customPricing['my-custom-model'].output, 5);
  assert.ok(fs.existsSync(path.join(tmpHome, '.mirasim-extras', 'powertools-settings.json')));
  assert.ok(!fs.existsSync(path.join(tmpHome, '.mirasim', 'setting.json')));
});

test('powertools frontend detection, patching, ESM syntax validation, and fail-closed checks', () => {
  const src = syntheticFrontendSource();
  const det = ptFrontend.detectPowertoolsFrontend(src);
  assert.equal(det.compatible, true);
  assert.equal(det.metadata.composerRef, 'vr');
  assert.equal(det.metadata.agentVar, 'p');
  assert.equal(det.metadata.busyVar, 'o');
  assert.equal(det.metadata.bgBusyVar, 'i');
  assert.equal(det.metadata.submittingVar, 'nt');
  assert.equal(det.metadata.sendingVar, 'c');
  assert.equal(det.metadata.sessionKeyVar, 'lt');
  assert.equal(det.metadata.gaugeVar, 'Se');
  assert.equal(det.metadata.portalObj, 'ys');

  const patched = ptFrontend.patchPowertoolsFrontend(src, {
    symbols: { REACT: 'd', JSX: 't', CONTEXT: 'Ue', REQUEST: 'at' },
    routeFunction: 'Oke',
  });
  assert.ok(patched.source.includes('MirasimPowertoolsComposerV1'));
  assert.ok(patched.source.includes('try { host = Ue(); } catch {}'));
  assert.ok(patched.source.includes('const client = host?.session?.client ?? null;'));
  assert.ok(patched.source.includes('MPT_BEAM_FRAG_SRC'));
  assert.ok(patched.source.includes('MirasimPowertoolsSessionSparkV1'));
  assert.ok(patched.source.includes('var(--surface-0'));
  assert.ok(!patched.source.includes('undefined('), 'rendered template must never emit undefined()');
  assert.ok(patched.source.includes('composerRef:vr,sessionKey:lt??null,agent:p,busy:!!(o||i),sending:!!(nt||c),gauge:Se'));
  assert.ok(patched.source.includes('u_breathe'), 'WebGL shader must support awaiting breathing mode');
  assert.ok(patched.source.includes('st.glCanvas !== canvas'), 'WebGL beam must rebind if canvas node changes');
  assert.ok(patched.source.includes('if (!st.active && st.fade <= 0.001)'), 'WebGL beam must never abort RAF while active');
  assert.ok(patched.source.includes('ys.createPortal'));
  checkSyntax(patched.source, 'module');

  // Missing CONTEXT binding must fail closed instead of emitting "undefined()"
  assert.throws(
    () => ptFrontend.patchPowertoolsFrontend(src, { symbols: { REACT: 'd', JSX: 't', REQUEST: 'at' }, routeFunction: 'Oke' }),
    /binding CONTEXT is missing/
  );

  // Re-detecting already patched source must fail closed
  assert.throws(() => ptFrontend.detectPowertoolsFrontend(patched.source), /already-patched|Existing powertools/);
  // Missing composer root anchor must fail closed
  assert.throws(() => ptFrontend.detectPowertoolsFrontend(src.replace('"data-composer": "root"', '"data-composer": "x"').replace('"data-composer":"root"', '"data-composer":"x"')), /Composer root ref anchor/);
});
