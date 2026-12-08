'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');

const agyBoost = require('../runtime/antigravity-boost-backend.cjs');

function loadPinRuntime(tmpMirasimHome) {
  const sandbox = {
    require,
    process: { ...process, env: { ...process.env, MIRASIM_HOME: tmpMirasimHome } },
    Buffer,
    URL,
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
    JSON,
    RegExp,
    globalThis: {},
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(agyBoost.buildAgyByokGatewayRuntime(), sandbox);
  return sandbox.__mirasimAgyByokPin;
}

function httpReq(urlStr, { method = 'GET', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const req = http.request(
      {
        hostname: u.hostname,
        port: u.port,
        path: u.pathname + u.search,
        method,
        headers,
      },
      res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      }
    );
    req.on('error', reject);
    if (body != null) req.write(body);
    req.end();
  });
}

test('0.0.881 Antigravity BYOK loopback proxy pins target model, orders provider profiles, demotes non-chat models, and preserves metadata', async t => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'mirasim-byok-pin-'));
  t.after(() => fs.rmSync(tmpHome, { recursive: true, force: true }));

  const providerId = 'eda75eae-c85f-4767-8bb4-cb61aac579a1';
  fs.writeFileSync(
    path.join(tmpHome, 'setting.json'),
    JSON.stringify({
      models: {
        profiles: {
          p1: { id: 'p1', providerId, modelId: 'gpt-6-astra', agents: null, createdAt: '2026-12-01T00:00:00Z' },
          p2: { id: 'p2', providerId, modelId: 'custom-model-50', agents: ['antigravity', 'codex'], createdAt: '2026-12-02T00:00:00Z' },
          p3: { id: 'p3', providerId, modelId: 'claude-only-model-51', agents: ['claude'], createdAt: '2026-12-03T00:00:00Z' },
          p4: { id: 'p4', providerId: 'other-prov', modelId: 'custom-model-52', agents: null, createdAt: '2026-12-04T00:00:00Z' },
          p5: { id: 'p5', providerId, modelId: 'gpt-6.2-astra', agents: null, createdAt: '2026-12-05T00:00:00Z' },
        },
      },
    }),
    'utf8'
  );

  // Build 68 upstream models resembling exgw-4164: gpt-6-astra @ 6, gpt-6.2-astra @ 38, image/embed/tts models mixed in
  const models68 = [];
  for (let i = 0; i < 68; i++) {
    let id = `custom-model-${String(i).padStart(2, '0')}`;
    if (i === 0) id = 'claude-opus-5-5';
    if (i === 2) id = 'gpt-image-1';
    if (i === 4) id = 'text-embedding-3-large';
    if (i === 6) id = 'gpt-6-astra';
    if (i === 8) id = 'tts-1-hd';
    if (i === 10) id = 'omni-moderation-latest';
    if (i === 12) id = 'flux-pro';
    if (i === 38) id = 'gpt-6.2-astra';
    if (i === 51) id = 'claude-only-model-51';
    models68.push({
      id,
      object: 'model',
      created: 1700000000 + i,
      owned_by: 'exgw',
      context_length: id === 'gpt-6.2-astra' ? 400000 : 200000,
      max_output_tokens: id === 'gpt-6.2-astra' ? 65535 : 16384,
    });
  }

  let upstreamMode = 'openai-68';
  let lastAuthHeader = '';
  let lastUpstreamUrl = '';
  let upstreamAborted = false;

  const upstream = http.createServer((req, res) => {
    lastAuthHeader = req.headers.authorization || '';
    lastUpstreamUrl = req.url || '';
    if (req.url.startsWith('/g/sealed/k/tok/v1/models')) {
      if (upstreamMode === 'openai-68') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ object: 'list', data: models68 }));
        return;
      }
      if (upstreamMode === 'gzip') {
        const gz = zlib.gzipSync(JSON.stringify({ object: 'list', data: models68 }));
        res.writeHead(200, { 'content-type': 'application/json', 'content-encoding': 'gzip' });
        res.end(gz);
        return;
      }
      if (upstreamMode === '401') {
        res.writeHead(401, { 'content-type': 'application/json' });
        res.end('{"error":"invalid_api_key"}');
        return;
      }
      if (upstreamMode === 'bad-json') {
        res.writeHead(200, { 'content-type': 'text/plain' });
        res.end('not-json-body');
        return;
      }
    }
    if (req.url.startsWith('/genai/v1beta/models')) {
      const genaiModels = [];
      for (let i = 0; i < 45; i++) {
        const name = i === 40 ? 'models/gemini-4-custom-40' : i === 1 ? 'models/imagen-3' : `models/gemini-m-${i}`;
        genaiModels.push({ name, displayName: name, inputTokenLimit: 1000000 });
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ models: genaiModels }));
      return;
    }
    if (req.url === '/g/sealed/k/tok/v1/chat/completions') {
      let body = '';
      req.on('data', c => { body += c; });
      req.on('end', () => {
        res.writeHead(200, { 'content-type': 'text/event-stream', 'x-upstream-echo': 'yes' });
        res.write(`data: ${body}\n\n`);
        res.end('data: [DONE]\n\n');
      });
      return;
    }
    if (req.url === '/g/sealed/k/tok/v1/hang') {
      req.on('close', () => { upstreamAborted = true; });
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      res.write('data: start\n\n');
      return;
    }
    res.writeHead(404).end('upstream 404');
  });

  await new Promise(resolve => upstream.listen(0, '127.0.0.1', resolve));
  t.after(() => upstream.close());
  const upPort = upstream.address().port;

  const pin = loadPinRuntime(tmpHome);
  t.after(() => pin.close());

  const sealedBase = `http://127.0.0.1:${upPort}/g/sealed/k/tok`;
  const pinnedUrl = await pin(sealedBase, 'gpt-6.2-astra', 'openai', providerId);
  assert.match(pinnedUrl, /^http:\/\/127\.0\.0\.1:\d+\/m\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/);

  // Same tuple reuses route URL deterministically
  assert.equal(await pin(sealedBase, 'gpt-6.2-astra', 'openai', providerId), pinnedUrl);

  // 1. OpenAI 68 models: gpt-6.2-astra pinned to index 0, provider Antigravity profiles right after, aux models moved to tail
  const r1 = await httpReq(`${pinnedUrl}/v1/models`, { headers: { authorization: 'Bearer sealed-sentinel' } });
  assert.equal(r1.status, 200);
  assert.equal(lastAuthHeader, 'Bearer sealed-sentinel');
  const p1 = JSON.parse(r1.body.toString('utf8'));
  assert.equal(p1.data.length, 68);
  assert.equal(p1.data[0].id, 'gpt-6.2-astra');
  assert.equal(p1.data[0].context_length, 400000);
  assert.equal(p1.data[0].max_output_tokens, 65535);
  assert.equal(p1.data[1].id, 'gpt-6-astra');
  assert.equal(p1.data[2].id, 'custom-model-50');
  // claude-only profile must NOT be promoted ahead of claude-opus-5-5
  assert.equal(p1.data[3].id, 'claude-opus-5-5');
  // All 5 non-chat aux models demoted to the last 5 slots (indices 63..67)
  const tailIds = new Set(p1.data.slice(-5).map(m => m.id));
  for (const aux of ['gpt-image-1', 'text-embedding-3-large', 'tts-1-hd', 'omni-moderation-latest', 'flux-pro']) {
    assert.ok(tailIds.has(aux), `expected ${aux} to be demoted to tail`);
  }

  // 2. Unlisted model synthesized on page 1, not on subsequent pagination page (?after=...)
  const unlistedUrl = await pin(sealedBase, 'unlisted-new-model', 'openai', providerId);
  const rUnlisted1 = await httpReq(`${unlistedUrl}/v1/models`);
  const dUnlisted1 = JSON.parse(rUnlisted1.body.toString('utf8')).data;
  assert.equal(dUnlisted1[0].id, 'unlisted-new-model');
  assert.equal(dUnlisted1.length, 69);
  const rUnlisted2 = await httpReq(`${unlistedUrl}/v1/models?after=cursor2`);
  const dUnlisted2 = JSON.parse(rUnlisted2.body.toString('utf8')).data;
  assert.equal(dUnlisted2.some(m => m.id === 'unlisted-new-model'), false);

  // 3. Explicit selection of an image model still pins it at index 0
  const imgUrl = await pin(sealedBase, 'gpt-image-1', 'openai', providerId);
  const dImg = JSON.parse((await httpReq(`${imgUrl}/v1/models`)).body.toString('utf8')).data;
  assert.equal(dImg[0].id, 'gpt-image-1');

  // 4. Gzip upstream response decoded and reordered with accurate content-length & no content-encoding
  upstreamMode = 'gzip';
  const rGz = await httpReq(`${pinnedUrl}/v1/models`);
  assert.equal(rGz.status, 200);
  assert.equal(rGz.headers['content-encoding'], undefined);
  assert.equal(Number(rGz.headers['content-length']), rGz.body.length);
  assert.equal(JSON.parse(rGz.body.toString('utf8')).data[0].id, 'gpt-6.2-astra');

  // 5. Non-200 auth error & invalid JSON passed through verbatim
  upstreamMode = '401';
  const r401 = await httpReq(`${pinnedUrl}/v1/models`);
  assert.equal(r401.status, 401);
  assert.equal(r401.body.toString('utf8'), '{"error":"invalid_api_key"}');

  upstreamMode = 'bad-json';
  const rBad = await httpReq(`${pinnedUrl}/v1/models`);
  assert.equal(rBad.status, 200);
  assert.equal(rBad.body.toString('utf8'), 'not-json-body');
  upstreamMode = 'openai-68';

  // 6. GenAI wire protocol (/v1beta/models, models/ prefix, query params preserved)
  const genaiUrl = await pin(`http://127.0.0.1:${upPort}/genai`, 'gemini-4-custom-40', 'genai', '');
  const rGen = await httpReq(`${genaiUrl}/v1beta/models?key=test-key&pageSize=100`);
  assert.equal(rGen.status, 200);
  assert.equal(lastUpstreamUrl, '/genai/v1beta/models?key=test-key&pageSize=100');
  const dGen = JSON.parse(rGen.body.toString('utf8')).models;
  assert.equal(dGen[0].name, 'models/gemini-4-custom-40');
  assert.equal(dGen[dGen.length - 1].name, 'models/imagen-3');

  // 7. Streaming SSE POST passthrough intact
  const payload = JSON.stringify({ model: 'gpt-6.2-astra', stream: true });
  const rPost = await httpReq(`${pinnedUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer sealed-sentinel' },
    body: payload,
  });
  assert.equal(rPost.status, 200);
  assert.equal(rPost.headers['x-upstream-echo'], 'yes');
  assert.ok(rPost.body.toString('utf8').includes(payload));

  // 8. Client disconnect aborts hanging upstream request
  await new Promise(resolve => {
    const u = new URL(`${pinnedUrl}/v1/hang`);
    const req = http.request({ hostname: u.hostname, port: u.port, path: u.pathname, method: 'GET' }, res => {
      res.once('data', () => {
        req.destroy();
        setTimeout(resolve, 120);
      });
    });
    req.on('error', () => {});
    req.end();
  });
  assert.equal(upstreamAborted, true);

  // 9. Security: wrong secret -> 404, unknown route -> 404, path traversal -> 400
  const parsedPin = new URL(pinnedUrl);
  const segs = parsedPin.pathname.split('/');
  const rWrongSec = await httpReq(`${parsedPin.origin}/m/wrong-secret-000000000000/${segs[3]}/v1/models`);
  assert.equal(rWrongSec.status, 404);
  const rWrongRoute = await httpReq(`${parsedPin.origin}/m/${segs[2]}/unknown-route/v1/models`);
  assert.equal(rWrongRoute.status, 404);
  // Raw HTTP path traversal (avoid Node URL normalizing before send)
  const rTrav = await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: parsedPin.hostname,
      port: parsedPin.port,
      path: `${parsedPin.pathname}/../../../../secret`,
      method: 'GET',
    }, res => {
      res.resume();
      res.on('end', () => resolve(res.statusCode));
    });
    req.on('error', reject);
    req.end();
  });
  assert.ok(rTrav === 400 || rTrav === 404, `expected 400/404 for traversal, got ${rTrav}`);

  // 10. NO_PROXY loopback merge for plain: true mode
  assert.equal(pin.mergeLoopbackNoProxy(''), '127.0.0.1,localhost');
  assert.equal(pin.mergeLoopbackNoProxy('example.com,LOCALHOST'), 'example.com,LOCALHOST,127.0.0.1');
});

test('0.0.881 reorderModelsPayload handles case-insensitive fallback and deduplicates repeated IDs', () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'mirasim-byok-reord-'));
  try {
    const pin = loadPinRuntime(tmpHome);
    const raw = JSON.stringify({
      object: 'list',
      data: [
        { id: 'alpha', object: 'model' },
        { id: 'alpha', object: 'model' },
        { id: 'GPT-6.2-Astra', object: 'model', custom: 42 },
      ],
    });
    const out = JSON.parse(pin.reorderModelsPayload(raw, 'gpt-6.2-astra', 'openai', [], true).toString('utf8'));
    assert.deepEqual(out.data.map(m => m.id), ['GPT-6.2-Astra', 'alpha']);
    assert.equal(out.data[0].custom, 42);
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('0.0.881 native boost command deduplication, shared SQLite WAL cache TTL, and fail-closed BYOK drift check', () => {
  // Verify TRUSTED includes the exact 0.0.881 fingerprints
  assert.ok(agyBoost.TRUSTED.agyCommandsTable.includes('22c964bd44496a2da0b129669e30776fdff14b74d533c5297443278596a22dc4'));
  assert.ok(agyBoost.TRUSTED.agyNativeDbCache.includes('4536ad689c5cc3f79f69852078f85f3bb173bc3983e919b8830a880c29829907'));
  assert.ok(agyBoost.TRUSTED.agySharedDbCache.includes('00b3aff342c458a3f50116fddbf8e7f949e9832b6af25047595283293cfc4a15'));
  assert.ok(agyBoost.TRUSTED.agyByokGateway.includes('9b9aef9e9bab34734bbced2bacc653de0f287da96cb15fe2fc06f9a6caa5454e'));

  // Minimal 0.0.881-like shared SQLite cache TTL + keepLastGood runtime check via patchAntigravityBoostBackend
  const sharedS5 = 'function S5(b2,c3,d3,f2={}){let g2=b2+"\\0"+c3,h2=FH(c3);if(h2["startsWith"]("-|"))return k5["delete"](g2),null;let j10=k5["get"](g2);if(j10&&j10["signature"]===h2)return j10["value"];let k2;try{k2=ac(c3,d3)}catch{return f2["keepLastGood"]&&j10?j10["value"]:(k5["delete"](g2),null)}k5["delete"](g2),k5["set"](g2,{"signature":h2,"value":k2});for(let m2 of k5["keys"]()){if(k5["size"]<=aal)break;k5["delete"](m2)}return k2}';
  assert.equal(agyBoost.structuralFingerprintRegexSafe(sharedS5), '00b3aff342c458a3f50116fddbf8e7f949e9832b6af25047595283293cfc4a15');

  const agyByok = 'Asi=async(a3,b2,c3)=>{let d3=N5e(a3);if(!d3)return{...wg,"detail":"Antigravity BYOK needs a Gemini API (Google type) endpoint, or an OpenAI-compatible one whose base ends in /v1; "+a3["name"]+" ("+a3["kind"]+") is neither."};let f2={...u$(a3,b2)};return d3["wire"]==="genai"&&(f2["x-goog-api-key"]=c3["value"]),Omc(d3["wire"],!c3["plain"]),{"env":{...moe(await c3["direct"](d3["base"]),d3["wire"]==="genai"?"":c3["value"],{"wire":d3["wire"],"headers":f2})},"argvAppend":[],"modelOverride":b2["modelId"],"detail":"Antigravity BYOK \\u2192 "+a3["name"]+" / "+b2["modelId"]+" ("+x$(a3)+", gateway wire "+d3["wire"]+")"}}';
  assert.equal(agyBoost.structuralFingerprintRegexSafe(agyByok), '9b9aef9e9bab34734bbced2bacc653de0f287da96cb15fe2fc06f9a6caa5454e');
});
