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
  const fakeProcess = { ...process, env: { ...process.env, MIRASIM_HOME: '', ANTIGRAVITY_APP_DATA_DIR: '' } };
  const customRequire = id => (id === 'node:os' ? fakeOs : require(id));
  const code = ptBackend.buildBackendRuntime() + '\nmodule.exports = __mirasimPowertoolsRpc;';
  const mod = { exports: null };
  vm.runInNewContext(code, {
    require: customRequire,
    module: mod,
    exports: mod.exports,
    process: fakeProcess,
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

  // 3. SessionLive TPS, recentSpeedSeries, modelTimeMs, cacheWriteTokens, inFlight ISO ts, <20 token filter
  const live = await callRpc('sessionLive', { sessionKey: 'claude:sess-claude-1', agent: 'claude' });
  assert.equal(live.tps, 100);
  assert.equal(live.avgTps, 100);
  assert.equal(live.avgTpsMode, 'whole');
  assert.equal(live.latestTpsMode, 'whole');
  assert.equal(live.requestCount, 2);
  assert.equal(live.errorCount, 1);
  assert.equal(live.cacheHitRate, 90);
  assert.equal(live.projectName, 'excl');
  assert.equal(live.modelTimeMs, 4800);
  assert.equal(live.recentSpeedSeries.length, 1);
  assert.equal(live.recentSpeedSeries[0].tpsDurationMs, 4000);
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
  assert.ok(patched.source.includes('prev && prev.sessionKey === sessionKey ? prev : null'), 'switching sessionKey must clear stale live TPS');
  assert.ok(patched.source.includes('p.tpsDurationMs > 0 ? p.tpsDurationMs : p.durationMs'), 'sparkline average must be token-weighted');
  assert.ok(patched.source.includes('totalCacheWriteTokens'), 'session popover must expose cacheWriteTokens');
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

test('powertools 4.8.3 resolves nativeSessionId, aligns bufferedTail/stream bucketing/checkpoints, deduplicates Antigravity turnTotal, and refreshes WAL', async (t) => {
  const { DatabaseSync } = require('node:sqlite');
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'mirasim-pt-483-'));
  t.after(() => fs.rmSync(tmpHome, { recursive: true, force: true }));

  const encVarint = n => {
    let v = BigInt(n);
    const out = [];
    while (v >= 0x80n) { out.push(Number((v & 0x7fn) | 0x80n)); v >>= 7n; }
    out.push(Number(v));
    return Buffer.from(out);
  };
  const pbVarint = (num, val) => Buffer.concat([encVarint((num << 3) | 0), encVarint(val)]);
  const pbBytes = (num, buf) => Buffer.concat([encVarint((num << 3) | 2), encVarint(buf.length), buf]);
  const pbStr = (num, str) => pbBytes(num, Buffer.from(str, 'utf8'));
  const pbDuration = ms => {
    const sec = Math.floor(ms / 1000);
    const ns = Math.round((ms - sec * 1000) * 1e6);
    return Buffer.concat([pbVarint(1, sec), pbVarint(2, ns)]);
  };
  const pbTimestamp = ms => pbDuration(ms);
  const encodeGen = ({ stepIdx, modelEnum, modelName, inTok, outTok, cacheRead, ttftMs, streamMs, reqId }) => {
    const usage = Buffer.concat([
      pbVarint(2, inTok),
      pbVarint(3, outTok),
      pbVarint(5, cacheRead),
    ]);
    const reqEntry = Buffer.concat([pbStr(1, 'request_id'), pbStr(2, reqId)]);
    const chat = Buffer.concat([
      modelEnum ? pbVarint(3, modelEnum) : Buffer.alloc(0),
      pbBytes(4, usage),
      ttftMs != null ? pbBytes(11, pbDuration(ttftMs)) : Buffer.alloc(0),
      streamMs != null ? pbBytes(12, pbDuration(streamMs)) : Buffer.alloc(0),
      pbBytes(20, reqEntry),
      modelName ? pbStr(21, modelName) : Buffer.alloc(0),
    ]);
    return Buffer.concat([
      pbBytes(1, chat),
      pbVarint(2, stepIdx),
      pbStr(4, 'exec-' + stepIdx),
    ]);
  };
  const encodeStepMeta = ({ createdMs, completedMs, checkpointUsage }) => {
    const parts = [pbBytes(1, pbTimestamp(createdMs))];
    if (completedMs != null) parts.push(pbBytes(8, pbTimestamp(completedMs)));
    if (checkpointUsage) {
      const u = Buffer.concat([
        checkpointUsage.modelEnum ? pbVarint(1, checkpointUsage.modelEnum) : Buffer.alloc(0),
        pbVarint(2, checkpointUsage.inTok),
        pbVarint(3, checkpointUsage.outTok),
        pbVarint(5, checkpointUsage.cacheRead),
        pbStr(7, checkpointUsage.reqId),
      ]);
      parts.push(pbBytes(9, u));
    }
    return Buffer.concat(parts);
  };

  // Create real Antigravity CLI SQLite DB under tmpHome/.gemini/antigravity-cli/conversations/<nativeId>.db
  const nativeId = '2db8fb1e-0000-4000-8000-000000000001';
  const mirasimId = '759d8ed5-0000-4000-8000-000000000002';
  const deletedNativeId = 'fcb3da09-0000-4000-8000-000000000003';
  const convDir = path.join(tmpHome, '.gemini', 'antigravity-cli', 'conversations');
  fs.mkdirSync(convDir, { recursive: true });

  const now = Date.now();
  const dbPath = path.join(convDir, nativeId + '.db');
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode=WAL;');
  db.exec('CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB);');
  db.exec('CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, metadata BLOB);');
  const insGen = db.prepare('INSERT INTO gen_metadata (idx, data) VALUES (?, ?)');
  const insStep = db.prepare('INSERT INTO steps (idx, step_type, metadata) VALUES (?, ?, ?)');

  // 1) Normal streamed Neon call: 1500 tok / 10000ms = 150.0 tok/s
  insStep.run(1, 14, encodeStepMeta({ createdMs: now - 120000 }));
  insGen.run(1, encodeGen({ stepIdx: 1, modelEnum: 1535, modelName: 'Gemini 4 Neon (XHigh)', inTok: 1000, outTok: 1500, cacheRead: 9000, ttftMs: 8000, streamMs: 10000, reqId: 'req-1' }));
  // 2) Fast genuine streamed call that old 4.8.2 bufferedTail wrongly killed: out=469, stream=584ms, ttft=5000ms (ratio 10.5% > 6% -> streamed 803.1 tok/s!)
  insStep.run(2, 14, encodeStepMeta({ createdMs: now - 90000 }));
  insGen.run(2, encodeGen({ stepIdx: 2, modelEnum: 1535, modelName: 'Gemini 4 Neon (XHigh)', inTok: 1000, outTok: 469, cacheRead: 9000, ttftMs: 5000, streamMs: 584, reqId: 'req-2' }));
  // 3) True buffered tail flush: out=595, stream=1280ms, ttft=34200ms (ratio 3.6% < 6% & out>=500 -> whole ~16.8 tok/s, excluded from stream avg)
  insStep.run(3, 14, encodeStepMeta({ createdMs: now - 60000 }));
  insGen.run(3, encodeGen({ stepIdx: 3, modelEnum: 1535, modelName: 'Gemini 4 Neon (XHigh)', inTok: 1000, outTok: 595, cacheRead: 9000, ttftMs: 34200, streamMs: 1280, reqId: 'req-3' }));
  // 4) Checkpoint step with unknown enum 1340 -> must resolve preceding model (gemini-4-neon, NOT gemini-4-hydrogen) and be excluded from avgTps
  insStep.run(4, 23, encodeStepMeta({
    createdMs: now - 45000,
    completedMs: now - 35000,
    checkpointUsage: { modelEnum: 1340, inTok: 2000, outTok: 100, cacheRead: 10000, reqId: 'req-cp-1' },
  }));
  // 5) Quick tool-call response right after streamed calls: out=30, ttft=8000ms, stream=180ms (<500ms -> whole 3.7 tok/s); composer pill must keep last streamed speed!
  insStep.run(5, 14, encodeStepMeta({ createdMs: now - 30000 }));
  insGen.run(5, encodeGen({ stepIdx: 5, modelEnum: 1535, modelName: 'Gemini 4 Neon (XHigh)', inTok: 500, outTok: 30, cacheRead: 9500, ttftMs: 8000, streamMs: 180, reqId: 'req-5' }));

  // Second CLI DB representing a deleted Mirasim session (no record.json)
  const delDb = new DatabaseSync(path.join(convDir, deletedNativeId + '.db'));
  delDb.exec('CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB);');
  delDb.exec('CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, metadata BLOB);');
  delDb.prepare('INSERT INTO steps (idx, step_type, metadata) VALUES (?, ?, ?)').run(1, 14, encodeStepMeta({ createdMs: now - 20000 }));
  delDb.prepare('INSERT INTO gen_metadata (idx, data) VALUES (?, ?)').run(1, encodeGen({ stepIdx: 1, modelEnum: 1535, modelName: 'Gemini 4 Neon (XHigh)', inTok: 800, outTok: 600, cacheRead: 8000, ttftMs: 6000, streamMs: 4000, reqId: 'req-del-1' }));
  delDb.close();

  // Write record.json mapping mirasimId -> nativeId
  const recDir = path.join(tmpHome, '.mirasim', 'sessions', 'antigravity', mirasimId);
  fs.mkdirSync(recDir, { recursive: true });
  fs.writeFileSync(path.join(recDir, 'record.json'), JSON.stringify({ id: mirasimId, nativeSessionId: nativeId }), 'utf8');

  const fakeOs = { ...os, homedir: () => tmpHome };
  const fakeProcess = { ...process, env: { ...process.env, MIRASIM_HOME: '', ANTIGRAVITY_APP_DATA_DIR: '' } };
  const customRequire = id => (id === 'node:os' ? fakeOs : require(id));
  const code = ptBackend.buildBackendRuntime() + '\nmodule.exports = __mirasimPowertoolsRpc;';
  const mod = { exports: null };
  vm.runInNewContext(code, {
    require: customRequire, module: mod, exports: mod.exports, process: fakeProcess,
    Buffer, console, Map, Set, Date, Math, Number, String, Object, Array, Error, Promise, BigInt, JSON, RegExp,
  });
  const rpc = mod.exports;

  const bankedIds = [];
  const trafficRows = [
    // Turn-level aggregate row for mapped Mirasim session (must be deduplicated in overview/events)
    {
      callId: 'tr-agy-mapped', ts: now - 25000, agent: 'antigravity', sessionId: mirasimId, turnTotal: true,
      model: 'Gemini 4 Neon (XHigh)', status: 200, durationMs: 65000, usage: 'metered',
      input: 3500, output: 2594, cacheRead: 36500, cacheWrite: 0,
    },
    // /boost turn row with durationMs: -1 for mapped session (must also be deduplicated)
    {
      callId: 'tr-agy-boost', ts: now - 22000, agent: 'antigravity', sessionId: mirasimId, turnTotal: true,
      model: 'Gemini 4 Neon (XHigh)', status: 200, durationMs: -1, usage: 'metered',
      input: 1000, output: 5000, cacheRead: 20000, cacheWrite: 0,
    },
    // Deleted Mirasim session turnTotal row overlapping deletedNativeId DB (must be deduplicated)
    {
      callId: 'tr-agy-deleted', ts: now - 15000, agent: 'antigravity', sessionId: '24511d89-deleted', turnTotal: true,
      model: 'Gemini 4 Neon (XHigh)', status: 200, durationMs: 10000, usage: 'metered',
      input: 800, output: 600, cacheRead: 8000, cacheWrite: 0,
    },
    // Claude session with cacheWriteTokens + a 4-token tiny call that must be filtered from composer TPS
    {
      callId: 'tr-cl-1', ts: now - 50000, agent: 'claude', sessionId: 'fd8eadde',
      model: 'claude-sonnet-4-6', status: 200, durationMs: 5331, usage: 'metered',
      input: 100, output: 32, cacheRead: 4000, cacheWrite: 4900,
    },
    {
      callId: 'tr-cl-2', ts: now - 40000, agent: 'claude', sessionId: 'fd8eadde',
      model: 'claude-sonnet-4-6', status: 200, durationMs: 3422, usage: 'metered',
      input: 50, output: 4, cacheRead: 1000, cacheWrite: 0,
    },
  ];

  const callRpc = (action, params = {}, hostOverrides = {}) => new Promise((resolve, reject) => {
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
        bankRunningDirectTurns(ids) { if (ids) bankedIds.push(...ids); },
        inFlightModelCalls() {
          return [{ sessionId: mirasimId, model: 'Gemini 4 Neon (XHigh)', ts: new Date(now - 2500).toISOString() }];
        },
        snapByKey: new Map(),
        codexQuestions: new Set(),
        loom: { io: { getSnapshot: () => null } },
        ...hostOverrides,
      },
    };
    const fakeDeps = {
      traffic: () => ({
        async calls(opts) {
          const sess = opts.filter?.sessions?.[0];
          const rows = sess ? trafficRows.filter(r => r.sessionId === sess) : trafficRows;
          return { rows, nextCursor: null };
        },
      }),
      userIdOf: () => 'usr-1',
    };
    rpc(fakeServer, fakeClient, { type: 'powertoolsRpc', reqId: 'req-483', action, params }, fakeDeps);
  });

  // 1. Resolve via record.json fallback even when params.agent is empty; confirm native DB hit & WAL + bufferedTail + stream bucketing
  const live1 = await callRpc('sessionLive', { sessionKey: 'antigravity:' + mirasimId, agent: '' });
  assert.equal(live1.agent, 'antigravity');
  assert.equal(live1.sessionId, mirasimId);
  assert.equal(live1.nativeSessionId, nativeId);
  assert.equal(live1.tps, 803.1, 'composer pill must keep fast streamed req-2 (803.1) rather than red 3.7 tok/s from <500ms req-5');
  assert.equal(live1.latestTpsMode, 'stream');
  // Strict stream bucket = (1500 + 469) / (10.000 + 0.584) = 186.0 tok/s (excludes bufferedTail req-3, checkpoint step 4, and <500ms req-5)
  assert.equal(live1.avgTps, 186);
  assert.equal(live1.avgTpsMode, 'stream');
  assert.ok(live1.inFlight && live1.inFlight.elapsedMs >= 2000, 'inFlight must parse ISO hit.ts');
  assert.equal(live1.recentSpeedSeries[0].idx, 1);
  assert.equal(live1.recentSpeedSeries[1].tpsDurationMs, 584);

  // 2. Append a new streamed row directly into the open WAL-mode DB; buildSessionLive({ force: true }) must immediately see it!
  insStep.run(6, 14, encodeStepMeta({ createdMs: now - 5000 }));
  insGen.run(6, encodeGen({ stepIdx: 6, modelEnum: 1535, modelName: 'Gemini 4 Neon (XHigh)', inTok: 600, outTok: 900, cacheRead: 9000, ttftMs: 7000, streamMs: 6000, reqId: 'req-6' }));
  const liveWal = await callRpc('sessionLive', { sessionKey: 'antigravity:' + mirasimId, agent: 'antigravity' });
  assert.equal(liveWal.tps, 150, 'WAL live append must immediately update composer TPS without stale cache');
  db.close();

  // 3. Turn 0 / pendingFork resolution via loom.io.getSnapshot before record.json exists
  const liveFork = await callRpc('sessionLive', { sessionKey: 'antigravity:fresh-fork-id', agent: 'antigravity' }, {
    loom: { io: { getSnapshot: k => (k === 'antigravity:fresh-fork-id' ? { snapshot: { sessionId: nativeId } } : null) } },
  });
  assert.equal(liveFork.nativeSessionId, nativeId);
  assert.equal(liveFork.tps, 150);

  // 4. Overview deduplication & checkpoint model attribution & exclusion from avgTps
  const ov = await callRpc('overview', { range: '24h', agentFilter: 'all' });
  // Total events = 6 from nativeId DB (5 gen + 1 checkpoint) + 1 from deletedNativeId DB + 2 Claude traffic rows = 9 (all 3 Antigravity turnTotal rows deduplicated!)
  assert.equal(ov.summary.requests, 9);
  const neonStat = ov.modelStats.find(m => m.model === 'gemini-4-neon');
  const hydroStat = ov.modelStats.find(m => m.model === 'gemini-4-hydrogen');
  assert.ok(neonStat, 'checkpoint with unknown enum 1340 must attribute to preceding gemini-4-neon');
  assert.equal(hydroStat, undefined, 'unknown checkpoint enum must never be hardcoded to gemini-4-hydrogen');
  // Neon streamed avg = (1500 + 469 + 900 + 600) / (10 + 0.584 + 6 + 4) = 3469 / 20.584 = 168.5 tok/s
  assert.equal(neonStat.avgTps, 168.5);
  assert.equal(ov.summary.avgTps, 168.5);

  // 5. Claude sessionLive: filters 4-token noise (1.2 tok/s) and counts cacheWriteTokens in cacheHitRate & totalTokens
  const clLive = await callRpc('sessionLive', { sessionKey: 'claude:fd8eadde', agent: 'claude' });
  assert.equal(clLive.tps, 6, '4-token 1.2 tok/s noise must be excluded from composer pill');
  assert.equal(clLive.avgTps, 6);
  assert.equal(clLive.latestTpsMode, 'whole');
  assert.equal(clLive.totalCacheWriteTokens, 4900);
  // promptTot = (100+50) + (4000+1000) + 4900 = 10050; cacheRead = 5000 -> 49.8% (not ~97%)
  assert.equal(clLive.cacheHitRate, 49.8);
  assert.equal(clLive.totalTokens, 10050 + 36);
  assert.ok(bankedIds.includes('fd8eadde'), 'traffic fallback must pass mirasimSessionId to bankRunningDirectTurns');
});

test('powertools 4.8.7 quantizes fromMs for traffic cache, throttles bankRunningDirectTurns, deduplicates in-flight sessionLive, and gates frontend polling', async (t) => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'mirasim-pt-487-'));
  t.after(() => fs.rmSync(tmpHome, { recursive: true, force: true }));

  let fakeNow = Date.UTC(2026, 11, 7, 10, 0, 15);
  class FakeDate extends Date {
    constructor(...args) { super(...(args.length ? args : [fakeNow])); }
    static now() { return fakeNow; }
  }
  const fakeOs = { ...os, homedir: () => tmpHome };
  const fakeProcess = { ...process, env: { ...process.env, MIRASIM_HOME: '', ANTIGRAVITY_APP_DATA_DIR: '' } };
  const customRequire = id => (id === 'node:os' ? fakeOs : require(id));
  const code = ptBackend.buildBackendRuntime() + '\nmodule.exports = __mirasimPowertoolsRpc;';
  const mod = { exports: null };
  vm.runInNewContext(code, {
    require: customRequire,
    module: mod,
    exports: mod.exports,
    process: fakeProcess,
    Buffer,
    console,
    Map,
    Set,
    Date: FakeDate,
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
    setImmediate,
  });
  const rpc = mod.exports;

  let bankSingleCalls = 0;
  let bankAllCalls = 0;
  let curPhase = 'streaming';
  let trafficDeferred = null;
  const trafficFromMsLog = [];
  const callRows = [
    {
      callId: 'older-boundary',
      ts: fakeNow - 30 * 86400e3 - 1000, // inside quantized 86400e3 day bucket, BEFORE exactFromMs
      agent: 'claude',
      sessionId: 'sess-487',
      model: 'claude-opus-5-5',
      status: 200,
      durationMs: 1000,
      usage: 'metered',
      input: 100,
      output: 10,
      cacheRead: 0,
      cacheWrite: 0,
    },
    {
      callId: 'in-window',
      ts: fakeNow - 10000,
      agent: 'claude',
      sessionId: 'sess-487',
      model: 'claude-opus-5-5',
      status: 200,
      durationMs: 2000,
      usage: 'metered',
      input: 200,
      output: 80,
      cacheRead: 0,
      cacheWrite: 0,
    },
  ];

  const runRpc = (action, params = {}) => new Promise((resolve, reject) => {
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
        bankRunningDirectTurns(ids) {
          if (ids) bankSingleCalls++;
          else bankAllCalls++;
        },
        snapByKey: new Map([['claude:sess-487', { snap: { phase: curPhase } }]]),
        codexQuestions: new Set(),
        inFlightModelCalls: () => [],
        loom: { io: { getSnapshot: () => null } },
      },
    };
    const fakeDeps = {
      traffic: () => ({
        async calls(opts) {
          trafficFromMsLog.push(opts.fromMs);
          if (trafficDeferred) await trafficDeferred;
          return { rows: callRows, nextCursor: null };
        },
      }),
      userIdOf: () => 'usr-1',
    };
    rpc(fakeServer, fakeClient, { type: 'powertoolsRpc', reqId: 'req-487', action, params }, fakeDeps);
  });

  // 1. Concurrent sessionLive requests for the same sessionKey coalesce into 1 traffic scan,
  //    pass quantized fromMs (UTC day), and exclude rows older than exactFromMs.
  let releaseTraffic;
  trafficDeferred = new Promise(r => { releaseTraffic = r; });
  const pA = runRpc('sessionLive', { sessionKey: 'claude:sess-487', agent: 'claude' });
  const pB = runRpc('sessionLive', { sessionKey: 'claude:sess-487', agent: 'claude' });
  releaseTraffic();
  const [resA, resB] = await Promise.all([pA, pB]);
  trafficDeferred = null;
  assert.equal(trafficFromMsLog.length, 1, 'concurrent identical sessionLive calls must share one in-flight scan');
  assert.equal(resA.totalTokens, 280, 'rows older than exactFromMs must still be filtered out');
  assert.equal(resA.recentSpeedSeries.length, 1);
  assert.equal(resB.totalTokens, 280);
  assert.equal(bankSingleCalls, 1, 'first poll banks once');

  // 2. Active poll within 8000ms cooldown reuses quantized fromMs and skips redundant bankRunningDirectTurns
  fakeNow += 2000;
  await runRpc('sessionLive', { sessionKey: 'claude:sess-487', agent: 'claude' });
  assert.equal(trafficFromMsLog[1], trafficFromMsLog[0], 'sessionLive fromMs must quantize to identical day bucket');
  assert.equal(bankSingleCalls, 1, 'bankRunningDirectTurns must skip inside 8s cooldown');

  // 3. Settled transition (streaming -> null) flushes bankRunningDirectTurns immediately even before 8s cooldown
  fakeNow += 1000;
  curPhase = null;
  await runRpc('sessionLive', { sessionKey: 'claude:sess-487', agent: 'claude' });
  assert.equal(bankSingleCalls, 2, 'transition from streaming to idle must flush bankRunningDirectTurns immediately');

  // 4. Subsequent idle polls must NOT keep calling bankRunningDirectTurns
  fakeNow += 15000;
  await runRpc('sessionLive', { sessionKey: 'claude:sess-487', agent: 'claude' });
  assert.equal(bankSingleCalls, 2, 'settled idle session must not re-bank repeatedly');

  // 5. Overview throttles global bankRunningDirectTurns() to >=5s and quantizes fromMs to 60s
  await runRpc('overview', { range: '24h', agentFilter: 'all' });
  fakeNow += 2000;
  await runRpc('overview', { range: '24h', agentFilter: 'all' });
  assert.equal(bankAllCalls, 1, 'overview bankRunningDirectTurns() must throttle within 5s');
  assert.equal(trafficFromMsLog[trafficFromMsLog.length - 1], trafficFromMsLog[trafficFromMsLog.length - 2], 'overview fromMs must quantize to 60s bucket');

  // 6. Frontend MirasimPowertoolsBusV1 + MirasimPowertoolsComposerV1 offline / hidden-pane / in-flight guards
  const patchedFe = ptFrontend.patchPowertoolsFrontend(syntheticFrontendSource(), {
    symbols: { REACT: 'd', JSX: 't', CONTEXT: 'Ue', REQUEST: 'at' },
    routeFunction: 'Oke',
  });
  checkSyntax(patchedFe.source, 'module');
  const busStart = patchedFe.source.indexOf('const MirasimPowertoolsBusV1');
  const okeIdx = patchedFe.source.indexOf('\nfunction Oke(');
  assert.ok(busStart >= 0 && okeIdx > busStart);

  // Extract runtime helpers + MirasimPowertoolsBusV1 + MirasimPowertoolsComposerV1 cleanly before synthetic route/Composer
  const evalCode = patchedFe.source.slice(busStart, okeIdx)
    + '\nreturn { MirasimPowertoolsBusV1, MirasimPowertoolsComposerV1 };';

  let reqCalls = 0;
  let pendingRpcResolve = null;
  const intervals = [];
  let hiddenFlag = false;
  let paneHiddenFlag = false;
  const connListeners = new Set();
  const docListeners = new Map();
  let observerCb = null;
  let observerDisconnected = false;

  const fakeClient = {
    connected: false,
    onConnection: fn => { connListeners.add(fn); return () => connListeners.delete(fn); },
  };
  let effectRuns = [];
  const fakeReact = {
    useId: () => 'own-1',
    useState: init => [typeof init === 'function' ? init() : init, () => {}],
    useRef: v => ({ current: v }),
    useMemo: fn => fn(),
    useEffect: (fn) => { effectRuns.push(fn); },
    useCallback: fn => fn,
  };
  const fakeDocument = {
    get hidden() { return hiddenFlag; },
    addEventListener: (ev, fn) => docListeners.set(ev, fn),
    removeEventListener: (ev) => docListeners.delete(ev),
    body: { appendChild: () => {} },
    head: { appendChild: () => {} },
    getElementById: () => null,
    createElement: () => ({ id: '', textContent: '', style: {}, addEventListener: () => {} }),
  };
  const fakeTile = {
    closest: sel => (sel === '[data-tile-key]' ? fakeTile : (paneHiddenFlag && sel.includes('[data-pane-hidden]') ? {} : null)),
  };
  const fakeComposerRef = {
    current: {
      closest: sel => {
        if (sel === '[data-tile-key]') return fakeTile;
        return paneHiddenFlag && sel.includes('[data-pane-hidden]') ? fakeTile : null;
      },
    },
  };

  const sandboxMod = new Function(
    'd', 't', 'Ue', 'at', 'ys', 'document', 'window', 'navigator', 'MutationObserver', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance',
    evalCode
  );
  const exportsFe = sandboxMod(
    fakeReact,
    { jsx: () => null, jsxs: () => null },
    () => ({ session: { client: fakeClient } }),
    () => {
      reqCalls++;
      return new Promise(r => { pendingRpcResolve = r; });
    },
    { createPortal: v => v },
    fakeDocument,
    { addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1280, innerHeight: 800, matchMedia: () => ({ matches: false, addEventListener: () => {} }) },
    { language: 'en-US' },
    class { constructor(cb) { observerCb = cb; } observe() {} disconnect() { observerDisconnected = true; } },
    (fn, ms) => { const entry = { fn, ms, cleared: false }; intervals.push(entry); return entry; },
    entry => { if (entry) entry.cleared = true; },
    () => 1,
    () => {},
    () => 1,
    () => {},
    { now: () => 0 }
  );

  // Offline rpc rejects immediately without touching REQUEST
  await assert.rejects(
    () => exportsFe.MirasimPowertoolsBusV1.rpc(fakeClient, 'sessionLive', { sessionKey: 'claude:sess-487' }),
    /offline/
  );
  assert.equal(reqCalls, 0);

  // Mount composer polling effect while pane is parked/hidden -> skips RPC and uses 4000ms busy interval
  fakeClient.connected = true;
  paneHiddenFlag = true;
  exportsFe.MirasimPowertoolsComposerV1({ composerRef: fakeComposerRef, sessionKey: 'claude:sess-487', agent: 'claude', busy: true, sending: false, gauge: null });
  const pollEffect = effectRuns.find(fn => String(fn).includes('sessionLive'));
  assert.ok(pollEffect, 'polling useEffect must exist');
  const pollCleanup = pollEffect();
  assert.equal(intervals[0].ms, 4000);
  assert.equal(reqCalls, 0, 'hidden pane must not send RPC on mount');

  intervals[0].fn();
  assert.equal(reqCalls, 0, 'hidden pane must skip interval tick');

  // Document hidden must also skip even if pane attribute cleared
  paneHiddenFlag = false;
  hiddenFlag = true;
  intervals[0].fn();
  assert.equal(reqCalls, 0, 'document.hidden must skip interval tick');

  // Becoming visible triggers wake poll; overlapping tick while inFlight must be suppressed
  hiddenFlag = false;
  docListeners.get('visibilitychange')();
  assert.equal(reqCalls, 1, 'becoming visible wakes polling immediately');
  intervals[0].fn();
  assert.equal(reqCalls, 1, 'inFlight guard prevents overlapping sessionLive RPCs');

  // Resolve in-flight RPC -> subsequent wake when offline skips, wake on reconnect fires once
  pendingRpcResolve({ sessionKey: 'claude:sess-487', agent: 'claude' });
  for (let i = 0; i < 6; i++) await Promise.resolve();
  fakeClient.connected = false;
  intervals[0].fn();
  assert.equal(reqCalls, 1, 'disconnected client skips polling');
  fakeClient.connected = true;
  for (const cb of connListeners) cb(true);
  assert.equal(reqCalls, 2, 'reconnect listener triggers fresh poll once connected');
  observerCb?.();
  assert.equal(reqCalls, 2, 'MutationObserver wake also respects inFlight guard');

  pollCleanup();
  assert.equal(intervals[0].cleared, true);
  assert.equal(observerDisconnected, true);
});
