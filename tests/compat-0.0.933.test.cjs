'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const compat = require('../runtime/compat.cjs');
const agyBoost = require('../runtime/antigravity-boost-backend.cjs');
const { createBundledManager, KIT_VERSION, readArchiveFuse, resolveExecutable } = require('../runtime/bundled-manager.cjs');

function makeFakeAsar(version, abi) {
  const pkg = Buffer.from(JSON.stringify({ name: '@mirasim/desktop', version, main: 'dist/main.cjs' }));
  const main = Buffer.from(`const info={abi:${abi},surface:"desktop"};module.exports=info;`);
  const header = {
    files: {
      'package.json': { size: pkg.length, offset: '0' },
      dist: {
        files: {
          'main.cjs': { size: main.length, offset: String(pkg.length) },
        },
      },
    },
  };
  const headerJson = Buffer.from(JSON.stringify(header));
  const alignedLen = Math.ceil(headerJson.length / 4) * 4;
  const padded = Buffer.concat([headerJson, Buffer.alloc(alignedLen - headerJson.length)]);
  const pickleSize = 4 + alignedLen;
  const outerSize = 4 + pickleSize;
  const prefix = Buffer.alloc(16);
  prefix.writeUInt32LE(4, 0);
  prefix.writeUInt32LE(outerSize, 4);
  prefix.writeUInt32LE(pickleSize, 8);
  prefix.writeUInt32LE(headerJson.length, 12);
  return Buffer.concat([prefix, padded, pkg, main]);
}

function makeFakeElectronExe(flagByte) {
  const sentinel = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX');
  const header = Buffer.from([1, 8]);
  const flags = Buffer.from([0x31, 0x31, 0x31, 0x31, flagByte, 0x30, 0x31, 0x30]);
  return Buffer.concat([Buffer.from('MZfake-mira-exe'), sentinel, header, flags, Buffer.from('tail')]);
}

test('0.0.931/0.0.933 Codex turn service tier follow/relay variant and frontend autoCompactNative catalog match reviewed fingerprints', () => {
  const turn933 = 'function y2r(b,d,f=[],g=false){let h=b?.["trim"]();if(!h)return{"param":void 0,"speed":null};if(g||UY(f))return{"param":null,"speed":h==="default"||h===Ibt?"none":"withheld"};if(h===Ibt){let{speed:m}=Cbt(f),{all:o,byModel:p}=IWe();return(d&&p[d]||o)["some"](q=>q["id"]===m)?{"param":m,"speed":m}:{"param":null,"speed":"none"}}if(h==="default")return{"param":"default","speed":"default"};let{all:j,byModel:k}=IWe();return(d&&k[d]||j)["some"](q=>q["id"]===h)?{"param":h,"speed":h}:{"param":void 0,"speed":"unoffered"}}';
  assert.equal(
    compat.structuralFingerprint(turn933),
    '25f928710b62cd1de1871867fba14c996b877dad86302e86099f96e9bd8a2fde'
  );

  const dedup933 = 'case"catalog":{const l={models:i.models,effort:i.effort,effortByModel:i.effortByModel,defaultModel:i.defaultModel,defaultEffort:i.defaultEffort,modelDiscoveryError:i.modelDiscoveryError,approvalMode:i.approvalMode,routeByModel:i.routeByModel,unlistedDefault:i.unlistedDefault,modelsFloor:i.modelsFloor,modelsLoading:i.modelsLoading,modelsRead:i.modelsRead,rosterFloor:i.rosterFloor,ownOnlyModels:i.ownOnlyModels,quotaFactorByModel:i.quotaFactorByModel,quotaRatioByModel:i.quotaRatioByModel,agentModes:i.agentModes,defaultAgentMode:i.defaultAgentMode,serviceTiersByModel:i.serviceTiersByModel,serviceTier:i.serviceTier,autoCompactPercent:i.autoCompactPercent,autoCompactNative:i.autoCompactNative,autoCompactOwn:i.autoCompactOwn,antigravityOrchestrator:i.antigravityOrchestrator,antigravityOrchestratorChoices:i.antigravityOrchestratorChoices};Y.setState(c=>x6(c.catalogs[i.agent],l)?c:{catalogs:{...c.catalogs,[i.agent]:l}});break}';
  assert.equal(
    compat.structuralFingerprint(dedup933),
    '01927213632b12fb01328142bf89e496d1ad66b9eae4d1a0fa30cac31c81b66e'
  );
  assert.equal(
    compat.structuralFingerprint(dedup933.replace('autoCompactPercent:i.autoCompactPercent,autoCompactNative:i.autoCompactNative,autoCompactOwn:i.autoCompactOwn,', '')),
    '862d35c753b247b405c5192ee454d55b1ce901cd8e785d835bbf2053ca2d2dfe'
  );
});

test('0.0.931/0.0.933 Antigravity async-refresh SQLite cache wrapper and sync helper fingerprints are trusted', () => {
  const y4t = 'function y4t(a,b="cli"){return c9s("antigravity-catalog",lri(b,a),ari[b])}';
  const c9s = 'function c9s(a,b,c){let d=GU["get"](a+"\\0"+b);if(d&&!AA()&&!Fer()){let f=oWt(b);if(f===d["signature"])return d["value"];if(!f["startsWith"]("-|"))return d9s(a,b,c),d["value"]}return one(a,b,g=>c["build"](pAc(g,c)),{"keepLastGood":true})}';
  const one = 'function one(b,c,d,f={}){let g=b+"\\0"+c,h=oWt(c);if(h["startsWith"]("-|"))return GU["delete"](g),null;let j=GU["get"](g);if(j&&j["signature"]===h)return j["value"];let k;try{k=Gc(c,d)}catch{return f["keepLastGood"]&&j?j["value"]:(GU["delete"](g),null)}return l9s(g,{"signature":h,"value":k}),k}';

  assert.equal(agyBoost.structuralFingerprintRegexSafe(y4t), '9034bbca04acc9cfb32b17c82a864f79efb90bacb8242195e03aeb48bb7309ba');
  assert.equal(agyBoost.structuralFingerprintRegexSafe(c9s), 'e815660b2ca7f6eb42be5a4229d9276eb77d1f985e33d79a1348e275ecdee81b');
  assert.equal(agyBoost.structuralFingerprintRegexSafe(one), '14f9ac9f99dd8c587abe2ff345fbc94eac2ea4257c21a716be35b2d0e4062b51');
  assert.ok(agyBoost.TRUSTED.agyNativeDbCache.includes('9034bbca04acc9cfb32b17c82a864f79efb90bacb8242195e03aeb48bb7309ba'));
  assert.ok(agyBoost.TRUSTED.agySharedDbCache.includes('e815660b2ca7f6eb42be5a4229d9276eb77d1f985e33d79a1348e275ecdee81b'));
  assert.ok(agyBoost.TRUSTED.agySyncDbCache.includes('14f9ac9f99dd8c587abe2ff345fbc94eac2ea4257c21a716be35b2d0e4062b51'));

  const runner933 = 'function A5s(a,b){let c=["-p","--verbose","--output-format","stream-json","--include-partial-messages","--input-format","stream-json"];b["model"]&&c["push"]("--model",b["model"]),c["push"](...Knt(b["model"],{"userAutoCompactWindow":bE(b["workdir"],b["model"]),"modelFallback":b["modelFallback"]??null,"fastMode":o5s(b["workdir"])})),b["effort"]&&c["push"]("--effort",b["effort"]==="ultra"?"max":b["effort"]),b["sessionId"]&&!u5s(b["extraArgs"],{"fork":b["fork"]})&&c["push"](...Zjt(b["sessionId"],b["fork"],b["rewind"])),b["systemPrompt"]&&c["push"]("--append-system-prompt",b["systemPrompt"]),b["mcpConfigPath"]&&c["push"]("--mcp-config",b["mcpConfigPath"]),b["permissionMode"]&&c["push"]("--permission-mode",b["permissionMode"]),b["steerable"]&&c["push"]("--replay-user-messages"),b["extraArgs"]?.["length"]&&c["push"](...b["extraArgs"]);let d=vV(c);return b["runAs"]&&b["runAs"]["refuse"]===void 0?d:Hme(d)}';
  assert.equal(compat.structuralFingerprint(runner933), '357eaa87dd20362cc13b55ea9b96aa0198e5c0c8b9f1871f82d7c65ecb1846f8');
});

test('0.0.931 and 0.0.933 (ABI 351) bundled-manager metadata, fuse check, and kit 4.8.18', t => {
  assert.equal(KIT_VERSION, '4.8.18');
  for (const version of ['0.0.931', '0.0.933']) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `mira-${version}-bundled-`));
    t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
    const resDir = path.join(tmp, 'AppData', 'Local', 'Programs', '@mirasimdesktop', 'resources');
    fs.mkdirSync(resDir, { recursive: true });
    fs.writeFileSync(path.join(resDir, 'app.asar'), makeFakeAsar(version, 351));
    fs.writeFileSync(path.join(resDir, 'server-main.cjs'), `// ${version}`);
    fs.writeFileSync(path.join(path.dirname(resDir), 'Mira.exe'), makeFakeElectronExe(0x30));

    const mgr = createBundledManager({ home: tmp });
    assert.ok(mgr);
    assert.equal(mgr.metadata().version, version);
    assert.equal(mgr.metadata().abi, 351);
    assert.deepEqual(readArchiveFuse(resolveExecutable(resDir)), { embeddedAsarIntegrityValidation: false });
  }
});
