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

test('0.0.919 ultracode setter, defaults, sync-settings plugin, and frontend catalog match reviewed diffs', () => {
  const s919 = "function nNr(b,d){if(!_$e[\"has\"](b))throw new Error(\"agent '\"+b+\"' has no persistable native defaults\");if(b!==\"claude\"&&d[\"accessMode\"]!==void 0)throw new Error(\"accessMode applies to claude only\");if(d[\"approvalMode\"]!==void 0&&!A3t(b))throw new Error(\"approvalMode does not apply to \"+b);if(b!==\"claude\"&&(d[\"askTool\"]!==void 0||d[\"planMode\"]!==void 0))throw new Error(\"askTool / planMode apply to claude only\");if(d[\"memories\"]!==void 0&&(b!==\"codex\"||typeof d[\"memories\"]!=\"boolean\"))throw new Error(\"memories must be a boolean and applies to codex only\");if(d[\"platformLargeWindow\"]!==void 0&&(b!==\"codex\"||typeof d[\"platformLargeWindow\"]!=\"boolean\"))throw new Error(\"platformLargeWindow must be a boolean and applies to codex only\");if(d[\"thinkingDisplay\"]!==void 0&&!mne[b])throw new Error(\"agent '\"+b+\"' has no thinking-display knob\");if(d[\"outputStyle\"]!==void 0&&!gne[b])throw new Error(\"agent '\"+b+\"' has no output-style knob\");if(d[\"autoCompactPercent\"]!==void 0&&!Ave[b])throw new Error(\"agent '\"+b+\"' has no auto-compact knob\");if(d[\"defaultSubAgent\"]!==void 0&&!bve[b])throw new Error(\"agent '\"+b+\"' has no default-subagent knob\");if(d[\"effort\"]!=null&&d[\"effort\"][\"trim\"]()){let k=d[\"model\"]?.[\"trim\"]()||(d[\"model\"]===void 0?owe(b):null)||jmt(b)?.[\"model\"],m=b===\"codex\"&&k?nUe()[k]:void 0,p=QG(b,k),q=pn(k)?uRr(b,k):p!==null?[...p[\"map\"](v=>({\"id\":v})),...Ud(b,k)]:m?.[\"length\"]?m:b===\"qwen\"?(Cpt(k)?.[\"rungs\"]??[])[\"map\"](v=>({\"id\":v})):b===\"opencode\"?FKi(k)??[{\"id\":d[\"effort\"][\"trim\"]()[\"toLowerCase\"]()}]:Ud(b,k);if(!q[\"length\"])d={...d,\"effort\":void 0};else{if(!q[\"some\"](v=>v[\"id\"]===d[\"effort\"][\"trim\"]()[\"toLowerCase\"]()))throw new Error(\"invalid effort '\"+d[\"effort\"]+\"' for \"+b)}}let f={...pe()},{model:g,effort:h}=G5[b];if(d[\"model\"]!==void 0&&(f[g]=d[\"model\"]?.[\"trim\"]()||void 0),d[\"effort\"]!==void 0&&h&&(f[h]=d[\"effort\"]?.[\"trim\"]()[\"toLowerCase\"]()||void 0),d[\"accessMode\"]!==void 0&&(f[\"claudeAccessMode\"]=d[\"accessMode\"]),d[\"approvalMode\"]!==void 0){let u=Xge[b];u&&(f[u]=d[\"approvalMode\"])}if(d[\"thinkingDisplay\"]!==void 0&&(f[\"showThinkingByAgent\"]=Nat(f,{[b]:d[\"thinkingDisplay\"]===\"summarized\"})),d[\"askTool\"]!==void 0&&(f[\"claudeAskTool\"]=d[\"askTool\"]||void 0),d[\"planMode\"]!==void 0&&(f[\"claudePlanMode\"]=d[\"planMode\"]||void 0),d[\"memories\"]!==void 0&&(f[\"codexMemories\"]=d[\"memories\"]||void 0),d[\"platformLargeWindow\"]!==void 0&&(f[\"codexPlatformLargeWindow\"]=d[\"platformLargeWindow\"]||void 0),d[\"serviceTier\"]!==void 0){if(b!==\"codex\")throw new Error(\"serviceTier applies to codex only\");let v=d[\"serviceTier\"][\"trim\"]();f[\"codexServiceTier\"]=v&&v[\"toLowerCase\"]()!==\"default\"?v:void 0}if(d[\"contextWindow\"]!==void 0){if(b===\"codex\")f[\"codexContextWindow\"]=zGi(d[\"contextWindow\"]);else{if(b===\"grok\")f[\"grokContextWindow\"]=P4i(d[\"contextWindow\"]);else throw new Error(\"contextWindow applies to codex and grok only\")}}if(d[\"antigravityRunMode\"]!==void 0){if(b!==\"antigravity\"||!gve(d[\"antigravityRunMode\"]))throw new Error(\"Invalid Antigravity run mode\");if(process[\"env\"][\"MIRASIM_AGY_PRINT\"]===\"1\"&&d[\"antigravityRunMode\"]===\"acp\")throw new Error(\"MIRASIM_AGY_PRINT=1\");f[\"antigravityRunMode\"]=d[\"antigravityRunMode\"]}if(d[\"antigravityOrchestrator\"]!==void 0){if(b!==\"antigravity\")throw new Error(\"antigravityOrchestrator applies to antigravity only\");f[\"antigravityOrchestrator\"]=Hio(f[\"antigravityOrchestrator\"],d[\"antigravityOrchestrator\"])}if(d[\"autoCompactPercent\"]!==void 0&&(f[Ave[b]]=too(d[\"autoCompactPercent\"])),d[\"defaultSubAgent\"]!==void 0&&(f[bve[b]]=ioo(d[\"defaultSubAgent\"])),d[\"outputStyle\"]!==void 0){let w=d[\"outputStyle\"][\"trim\"]();f[gne[b]]=w&&w[\"toLowerCase\"]()!==wH?w:void 0}ps(f),bh(pe()),d[\"model\"]!==void 0&&Lat(b,f[g]??\"\"),d[\"effort\"]!==void 0&&h&&Gpr(b,f[h]??\"\"),b===\"claude\"&&d[\"accessMode\"]!==void 0&&$pr(d[\"accessMode\"]);let j=jmt(b);return{\"agent\":b,...j,...j[\"approvalMode\"]?jrn(b):{}}}";
  assert.equal(compat.structuralFingerprint(s919), 'aadddeeb72990ed7edd592b46109761eda472e50d0a860ecbbc18d5806dbfb2a');
  const revertedSetter = s919
    .replace('if(d["platformLargeWindow"]!==void 0&&(b!=="codex"||typeof d["platformLargeWindow"]!="boolean"))throw new Error("platformLargeWindow must be a boolean and applies to codex only");', '')
    .replace('d["platformLargeWindow"]!==void 0&&(f["codexPlatformLargeWindow"]=d["platformLargeWindow"]||void 0),', '')
    .replace('if(d["antigravityOrchestrator"]!==void 0){if(b!=="antigravity")throw new Error("antigravityOrchestrator applies to antigravity only");f["antigravityOrchestrator"]=Hio(f["antigravityOrchestrator"],d["antigravityOrchestrator"])}', '');
  assert.equal(compat.structuralFingerprint(revertedSetter), '6357debb8058af528255bb95d609a05009dec2214c589509969b69c34a322093');

  const plugin919 = 'function fjo(){return{"id":"mirasim-claude-workflow","contributeSpawn":({agent:a,mode:b,effort:c})=>a!=="claude"||b!=="run"||!Zge(c)["workflow"]?null:{"extraArgs":["--settings",JSON["stringify"]({"ultracode":true})]}}}';
  assert.equal(compat.structuralFingerprint(plugin919), '4319b47f4b5586ae60d8c5bb498ffadd2a3543783c99b11262996796a5da9b85');

  const dedup919 = 'case"catalog":{const l={models:i.models,effort:i.effort,effortByModel:i.effortByModel,defaultModel:i.defaultModel,defaultEffort:i.defaultEffort,modelDiscoveryError:i.modelDiscoveryError,approvalMode:i.approvalMode,routeByModel:i.routeByModel,unlistedDefault:i.unlistedDefault,modelsFloor:i.modelsFloor,modelsLoading:i.modelsLoading,modelsRead:i.modelsRead,rosterFloor:i.rosterFloor,ownOnlyModels:i.ownOnlyModels,quotaFactorByModel:i.quotaFactorByModel,quotaRatioByModel:i.quotaRatioByModel,agentModes:i.agentModes,defaultAgentMode:i.defaultAgentMode,serviceTiersByModel:i.serviceTiersByModel,serviceTier:i.serviceTier,antigravityOrchestrator:i.antigravityOrchestrator,antigravityOrchestratorChoices:i.antigravityOrchestratorChoices};J.setState(c=>BC(c.catalogs[i.agent],l)?c:{catalogs:{...c.catalogs,[i.agent]:l}});break}';
  assert.equal(compat.structuralFingerprint(dedup919), '862d35c753b247b405c5192ee454d55b1ce901cd8e785d835bbf2053ca2d2dfe');
});

test('0.0.919 Claude sealed proxy holder scoping and Antigravity responses-bridge BYOK fingerprints are trusted', () => {
  const sealed919 = 'function Mhu(a,b,c){return{"codexTools":b&&{"images":b["images"],"magpie":b["magpie"],"alphaSearch":b["alphaSearch"]},"value":aqi,"plain":false,"direct":d=>dqi(d,a,b,c),"bridgeToken":d=>cqi(d,a,b,c)}}';
  const direct919 = 'function dqi(a,b,c,d){return"http://127.0.0.1:"+await cdu()+Ore()+"/k/"+lqi(a["replace"](/\\/+$/,""),b,c,d)}';
  const register919 = 'function lqi(b,c,d,f){let g=JSON["stringify"]([b,c,d,f?[f["providerId"],[...f["people"]]["sort"]()]:void 0]),h=nqi["get"](g);if(h)return h;let j=(0,iqi["randomBytes"])(32)["toString"]("base64url");return Vut["set"](j,{"upstream":b,"apiKey":c,"codex":d,...f?{"holder":f}:{}}),nqi["set"](g,j),j}';
  assert.equal(compat.structuralFingerprint(sealed919), '8a24feac1937e884fdc34e666491b1dd0ec8b893c29fa891bcec16ece39d728c');
  assert.equal(compat.structuralFingerprint(direct919), '3f981c47e158232c1c3b24a9b36dd3ceab605042bdb8b74d554c9a457e8177dc');
  assert.equal(compat.structuralFingerprint(register919), '006f103a3e098a6ef0ff784ddd50b50398ffc9f44f479af909cc28c06e6d137e');

  assert.ok(agyBoost.TRUSTED.agyNotification.includes('52d82d9b8b61d25372922e5d1c9c71936b114e1e8ac2d41ded1c651927a4bced'));
  assert.ok(agyBoost.TRUSTED.agyByokGateway.includes('6cac20fe3ecc18ad6fbab4d8f7039f29051e4a7c1ec92cd1f98d6b53a55af0c1'));
});

test('0.0.919 (ABI 328) bundled-manager metadata, fuse check, and kit 4.8.18', t => {
  assert.equal(KIT_VERSION, '4.8.18');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mira-919-bundled-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const resDir = path.join(tmp, 'AppData', 'Local', 'Programs', '@mirasimdesktop', 'resources');
  fs.mkdirSync(resDir, { recursive: true });
  fs.writeFileSync(path.join(resDir, 'app.asar'), makeFakeAsar('0.0.919', 328));
  fs.writeFileSync(path.join(resDir, 'server-main.cjs'), '// 0.0.919');
  fs.writeFileSync(path.join(path.dirname(resDir), 'Mira.exe'), makeFakeElectronExe(0x30));

  const mgr = createBundledManager({ home: tmp });
  assert.ok(mgr);
  assert.equal(mgr.metadata().version, '0.0.919');
  assert.equal(mgr.metadata().abi, 328);
  assert.deepEqual(readArchiveFuse(resolveExecutable(resDir)), { embeddedAsarIntegrityValidation: false });
});
