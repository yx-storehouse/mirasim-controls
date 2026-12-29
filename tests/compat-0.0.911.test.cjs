'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const compat = require('../runtime/compat.cjs');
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

test('0.0.911 ultracode catalog and frontend deduplicatedCatalog match exact modelDiscoveryError diff against 0.0.907', () => {
  const catalog911 = 'function rYi(b4,j10,k4=null){let q4=await j10["listModels"](b4)["catch"](()=>[]),z4=k4??(b4==="claude"&&qte(b4,k4)?"cloud":"local"),{models:B3}=EVi({"models":q4,"effort":[]},z4),D3=EP(b4),F3=j10["persistedAgentDefaults"](b4),G4=k4==="cloud"&&F3?.["model"]?.["startsWith"]("profile:")?void 0:F3?.["model"],H10=(k4==="cloud"?null:DF(b4)??oAe(b4,k4))??(G4||D3["model"]||eNi(b4)||void 0),I4=K$i(b4,B3),J2=_Le(b4,B3)["filter"](ay=>!I4[ay]),K4=new Set(J2),Q10=Es(b4)?B3["filter"](ay=>!K4["has"](ay["id"])&&(!I4[ay["id"]]||I4[ay["id"]]==="relay")):[],S4=k4==="cloud"&&Es(b4)?Q10:k4==="local"?B3["filter"](ay=>I4[ay["id"]]!=="relay"):B3,U3=s7t(b4,H10??null,k4),V4=b4==="codex"&&!H10?.["startsWith"]("profile:")&&(k4==="local"||!k4&&!Pte(null)),W=U3||(V4?S4["find"](ay=>ay["availableOn"]!=="platform"&&ay["id"]===H10)?.["id"]??kat()["ownDefault"]??void 0:b4==="codex"?_xr(H10??null,S4)??void 0:b4==="claude"&&!H10?.["startsWith"]("profile:")&&z4==="local"?vAu(H10,B3):b4==="claude"?gVt(H10??null)??void 0:b4==="antigravity"&&!H10?.["startsWith"]("profile:")?SAu(H10,D3["model"],k4==="cloud"?Q10:B3["filter"](ay=>!I4[ay["id"]])):b4==="kimi"?IAu(H10,S4):b4==="minimax"&&H10&&!H10["startsWith"]("profile:")?fVt(H10,k4)??void 0:H10),X=W?.["startsWith"]("profile:")?B3:S4,Y=p7t(b4,k4==="cloud")?void 0:kAu(W,D3["model"],X),Z=ay=>!B3["some"](aI=>ap(aI["id"])===ap(ay)),a1=!U3&&b4==="codex"&&H10&&!H10["startsWith"]("profile:")&&H10!==Y&&Z(H10)?H10:void 0,a3=await Promise["all"](B3["map"](async ay=>[ay["id"],ay["sourceOptions"]?.[z4==="cloud"?"platform":"own"]["effort"]??await j10["listEffort"](b4,ay["id"])["catch"](()=>[])])),ae=Object["fromEntries"](a3),ai=Y&&ae[Y]?ae[Y]:await j10["listEffort"](b4,Y)["catch"](()=>[]),al=Object["fromEntries"](Q10["flatMap"](ay=>{let aI=oi(b4,ay["id"])?.["quotaFactor"];return aI!==void 0?[[ay["id"],aI]]:[]})),am=Object["fromEntries"](Q10["flatMap"](ay=>{let aI=oi(b4,ay["id"]),aL=_Vi(aI?.["pricing"],aI?.["quotaFactor"]);return aL!==void 0?[[ay["id"],aL]]:[]})),an=h7t(b4,F3)??(Y?ae[Y]?.["find"](ay=>ay["default"]&&!ay["unavailable"])?.["id"]:void 0)??void 0,ar=U3&&Y?yAu(ae[Y],an):an;return{"models":AAu(B3),"effort":ai,...a3["length"]?{"effortByModel":ae}:{},...Object["keys"](I4)["length"]?{"routeByModel":I4}:{},...J2["length"]?{"ownOnlyModels":J2}:{},...Object["keys"](al)["length"]?{"quotaFactorByModel":al}:{},...Object["keys"](am)["length"]?{"quotaRatioByModel":am}:{},...a1?{"unlistedDefault":a1}:{},...Es(b4)&&R1i()?{"rosterFloor":true}:{},...avr(b4)?{"modelsLoading":true}:{},...b4==="antigravity"&&l1i()==="google-ineligible"?{"modelDiscoveryError":"google-ineligible"}:{},...b4==="opencode"?bAu():{},"defaultModel":Y,"defaultEffort":ar,...F3?.["accessMode"]?{"accessMode":F3["accessMode"]}:{},...F3?.["approvalMode"]?o7t(b4):{},...F3?.["askTool"]!==void 0?{"askTool":F3["askTool"]}:{},...F3?.["planMode"]!==void 0?{"planMode":F3["planMode"]}:{},...F3?.["memories"]!==void 0?{"memories":F3["memories"]}:{},...F3?.["thinkingDisplay"]?{"thinkingDisplay":F3["thinkingDisplay"]}:{},...F3?.["outputStyle"]?{"outputStyle":F3["outputStyle"]}:{},...b4==="claude"?{"outputStyles":await sXn()}:{},...b4==="codex"?{"outputStyles":[...Wxr]}:{},...b4==="codex"?wAu():{},...F3?.["serviceTier"]?{"serviceTier":F3["serviceTier"]}:{},...F3?.["contextWindow"]!==void 0?{"contextWindow":F3["contextWindow"]}:{},...b4==="grok"?{"contextWindowOptions":n1i(Y)}:{},...F3?.["antigravityRunMode"]?{"antigravityRunMode":F3["antigravityRunMode"]}:{},...F3?.["autoCompactPercent"]!==void 0?{"autoCompactPercent":F3["autoCompactPercent"]}:{},...F3?.["defaultSubAgent"]!==void 0?{"defaultSubAgent":F3["defaultSubAgent"]}:{}}}';
  assert.equal(
    compat.structuralFingerprint(catalog911),
    'fea16444997f1efb7c2ef7c0b78d88fdc7c01057b69634da00107b3769054732'
  );
  // Removing only the new modelDiscoveryError spread restores 0.0.907 verbatim
  const revertedCatalog = catalog911.replace(
    ',...b4==="antigravity"&&l1i()==="google-ineligible"?{"modelDiscoveryError":"google-ineligible"}:{}',
    ''
  );
  assert.equal(
    compat.structuralFingerprint(revertedCatalog),
    'ad0c3fcc0490eaf01f7b57ae62eb54252a85466319351e43b58ca1aa5a61e89a'
  );

  const dedup911 = 'case"catalog":{const l={models:i.models,effort:i.effort,effortByModel:i.effortByModel,defaultModel:i.defaultModel,defaultEffort:i.defaultEffort,modelDiscoveryError:i.modelDiscoveryError,approvalMode:i.approvalMode,routeByModel:i.routeByModel,unlistedDefault:i.unlistedDefault,modelsFloor:i.modelsFloor,modelsLoading:i.modelsLoading,rosterFloor:i.rosterFloor,ownOnlyModels:i.ownOnlyModels,quotaFactorByModel:i.quotaFactorByModel,quotaRatioByModel:i.quotaRatioByModel,agentModes:i.agentModes,defaultAgentMode:i.defaultAgentMode,serviceTiersByModel:i.serviceTiersByModel,serviceTier:i.serviceTier};Z.setState(c=>EN(c.catalogs[i.agent],l)?c:{catalogs:{...c.catalogs,[i.agent]:l}});break}';
  assert.equal(
    compat.structuralFingerprint(dedup911),
    '49e0ea8528db944cfdb2c6523f98c0efe6a315bdb40dc3cb5663d83fd3a69c47'
  );
  // Removing only modelDiscoveryError restores 0.0.907 verbatim
  assert.equal(
    compat.structuralFingerprint(dedup911.replace('modelDiscoveryError:i.modelDiscoveryError,', '')),
    '214f4092c8c5030df7f830e85a0e9b0af9ea9733ed88b7a8a985b27b57ac90ba'
  );
});

test('0.0.911 (ABI 317) bundled-manager metadata, fuse check, and kit 4.8.17', t => {
  assert.equal(KIT_VERSION, '4.8.17');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mira-911-bundled-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const resDir = path.join(tmp, 'AppData', 'Local', 'Programs', '@mirasimdesktop', 'resources');
  fs.mkdirSync(resDir, { recursive: true });
  fs.writeFileSync(path.join(resDir, 'app.asar'), makeFakeAsar('0.0.911', 317));
  fs.writeFileSync(path.join(resDir, 'server-main.cjs'), '// 0.0.911');
  fs.writeFileSync(path.join(path.dirname(resDir), 'Mira.exe'), makeFakeElectronExe(0x30));

  const mgr = createBundledManager({ home: tmp });
  assert.ok(mgr);
  assert.equal(mgr.metadata().version, '0.0.911');
  assert.equal(mgr.metadata().abi, 317);
  assert.deepEqual(readArchiveFuse(resolveExecutable(resDir)), { embeddedAsarIntegrityValidation: false });
});
