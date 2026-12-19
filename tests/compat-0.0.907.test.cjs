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

test('0.0.907 ultracode setter, defaults, and route-filtered catalog fingerprints match reviewed diffs', () => {
  const setter907 = 'function jEr(b3,d4){if(!TNe["has"](b3))throw new Error("agent \'"+b3+"\' has no persistable native defaults");if(b3!=="claude"&&d4["accessMode"]!==void 0)throw new Error("accessMode applies to claude only");if(d4["approvalMode"]!==void 0&&!EGt(b3))throw new Error("approvalMode does not apply to "+b3);if(b3!=="claude"&&(d4["askTool"]!==void 0||d4["planMode"]!==void 0))throw new Error("askTool / planMode apply to claude only");if(d4["memories"]!==void 0&&(b3!=="codex"||typeof d4["memories"]!="boolean"))throw new Error("memories must be a boolean and applies to codex only");if(d4["thinkingDisplay"]!==void 0&&!GZ[b3])throw new Error("agent \'"+b3+"\' has no thinking-display knob");if(d4["outputStyle"]!==void 0&&!WZ[b3])throw new Error("agent \'"+b3+"\' has no output-style knob");if(d4["autoCompactPercent"]!==void 0&&!Vye[b3])throw new Error("agent \'"+b3+"\' has no auto-compact knob");if(d4["defaultSubAgent"]!==void 0&&!Jye[b3])throw new Error("agent \'"+b3+"\' has no default-subagent knob");if(d4["effort"]!=null&&d4["effort"]["trim"]()){let k3=d4["model"]?.["trim"]()||(d4["model"]===void 0?kF(b3):null)||vut(b3)?.["model"],m3=b3==="codex"&&k3?tLe()[k3]:void 0,p4=Oj(b3,k3),q6=In(k3)?pbr(b3,k3):p4!==null?[...p4["map"](v3=>({"id":v3})),...Cd(b3,k3)]:m3?.["length"]?m3:b3==="qwen"?(gat(k3)?.["rungs"]??[])["map"](v3=>({"id":v3})):b3==="opencode"?ZLi(k3)??[{"id":d4["effort"]["trim"]()["toLowerCase"]()}]:Cd(b3,k3);if(!q6["length"])d4={...d4,"effort":void 0};else{if(!q6["some"](v3=>v3["id"]===d4["effort"]["trim"]()["toLowerCase"]()))throw new Error("invalid effort \'"+d4["effort"]+"\' for "+b3)}}let f3={...le()},{model:g3,effort:h3}=B3[b3];if(d4["model"]!==void 0&&(f3[g3]=d4["model"]?.["trim"]()||void 0),d4["effort"]!==void 0&&h3&&(f3[h3]=d4["effort"]?.["trim"]()["toLowerCase"]()||void 0),d4["accessMode"]!==void 0&&(f3["claudeAccessMode"]=d4["accessMode"]),d4["approvalMode"]!==void 0){let u3=Uhe[b3];u3&&(f3[u3]=d4["approvalMode"])}if(d4["thinkingDisplay"]!==void 0&&(f3["showThinkingByAgent"]=_nt(f3,{[b3]:d4["thinkingDisplay"]==="summarized"})),d4["askTool"]!==void 0&&(f3["claudeAskTool"]=d4["askTool"]||void 0),d4["planMode"]!==void 0&&(f3["claudePlanMode"]=d4["planMode"]||void 0),d4["memories"]!==void 0&&(f3["codexMemories"]=d4["memories"]||void 0),d4["serviceTier"]!==void 0){if(b3!=="codex")throw new Error("serviceTier applies to codex only");let v3=d4["serviceTier"]["trim"]();f3["codexServiceTier"]=v3&&v3["toLowerCase"]()!=="default"?v3:void 0}if(d4["contextWindow"]!==void 0){if(b3==="codex")f3["codexContextWindow"]=IDi(d4["contextWindow"]);else{if(b3==="grok")f3["grokContextWindow"]=YNi(d4["contextWindow"]);else throw new Error("contextWindow applies to codex and grok only")}}if(d4["antigravityRunMode"]!==void 0){if(b3!=="antigravity"||!Wye(d4["antigravityRunMode"]))throw new Error("Invalid Antigravity run mode");if(process["env"]["MIRASIM_AGY_PRINT"]==="1"&&d4["antigravityRunMode"]==="acp")throw new Error("MIRASIM_AGY_PRINT=1");f3["antigravityRunMode"]=d4["antigravityRunMode"]}if(d4["autoCompactPercent"]!==void 0&&(f3[Vye[b3]]=U5i(d4["autoCompactPercent"])),d4["defaultSubAgent"]!==void 0&&(f3[Jye[b3]]=j5i(d4["defaultSubAgent"])),d4["outputStyle"]!==void 0){let x4=d4["outputStyle"]["trim"]();f3[WZ[b3]]=x4&&x4["toLowerCase"]()!==m2?x4:void 0}hs(f3),lh(le()),d4["model"]!==void 0&&Rnt(b3,f3[g3]??""),d4["effort"]!==void 0&&h3&&Yrr(b3,f3[h3]??""),b3==="claude"&&d4["accessMode"]!==void 0&&Hrr(d4["accessMode"]);let j2=vut(b3);return{"agent":b3,...j2,...j2["approvalMode"]?SXt(b3):{}}}';
  assert.equal(compat.structuralFingerprint(setter907), '6357debb8058af528255bb95d609a05009dec2214c589509969b69c34a322093');

  const defaults907 = 'function vut(a4){if(!TNe["has"](a4))return null;let b3=le(),c4=Krr(b3,a4),d4=Vrr(b3,a4),f3=a4==="claude"?MEr():null;return{"model":Rgu(b3,a4),"effort":qrr(b3,a4),...c4?{"thinkingDisplay":c4}:{},...d4?{"outputStyle":d4}:{},...a4==="codex"?{"serviceTier":BEr(b3)??"default"}:{},...a4==="codex"?{"memories":b3["codexMemories"]===true}:{},...a4==="codex"?{"contextWindow":kte(b3)}:a4==="grok"?{"contextWindow":lLe(b3)}:{},...a4==="antigravity"?{"antigravityRunMode":Kye()}:{},...Vye[a4]?{"autoCompactPercent":FP(b3,a4)}:{},...Jye[a4]?{"defaultSubAgent":wFe(b3,a4)}:{},...a4==="claude"?{"accessMode":jrr(b3)}:{},...EGt(a4)?{"approvalMode":RC(a4)}:{},...f3?{"askTool":f3["ask"],"planMode":f3["plan"]}:{}}}';
  assert.equal(compat.structuralFingerprint(defaults907), 'ad8b0e47840dcac15d207351e5bf165a18c1be5faf90a379cba52ebc650bdd53');
  assert.equal(
    compat.structuralFingerprint(defaults907.replace(',...a4==="codex"?{"memories":b3["codexMemories"]===true}:{}', '')),
    'd275f40d780d7ec49578864dc2758631f168b12053a3d6f841f22a91251fc0be'
  );
});

test('0.0.907 Claude sealed proxy codexTools forwarding chain fingerprints are verified fail-closed', () => {
  const sealed907 = 'function mJc(a4,b3){return{"codexTools":b3&&{"images":b3["images"],"magpie":b3["magpie"],"alphaSearch":b3["alphaSearch"]},"value":CTi,"plain":false,"direct":c4=>_Ti(c4,a4,b3),"bridgeToken":c4=>xTi(c4,a4,b3)}}';
  const direct907 = 'function _Ti(a4,b3,c4){return"http://127.0.0.1:"+await iVc()+ate()+"/k/"+ETi(a4["replace"](/\\/+$/,""),b3,c4)}';
  const register907 = 'function ETi(a4,b3,c4){let d4=JSON["stringify"]([a4,b3,c4]),f3=bTi["get"](d4);if(f3)return f3;let g3=(0,STi["randomBytes"])(32)["toString"]("base64url");return d3t["set"](g3,{"upstream":a4,"apiKey":b3,"codex":c4}),bTi["set"](d4,g3),g3}';
  const proxy907 = 'function lVc(a4,b3){let c4=new URL(a4["url"]||"/","http://127.0.0.1"),d4=ote(c4["pathname"]),f3=d4===null?null:/^\\/k\\/([^/]+)(\\/.*)?$/["exec"](d4),g3=f3?d3t["get"](f3[1]):void 0;if(!f3||!g3){b3["writeHead"](404)["end"]("not found");return}await TTi(a4,b3,g3,f3[2]??"",c4["searchParams"])}';
  const forward907 = 'function TTi(b3,f3,g3,j2,k3){if(g3["codex"]&&(j2==="/images/generations"||j2==="/images/edits")&&(!g3["codex"]["images"]||b3["method"]!=="POST")){f3["writeHead"](404)["end"]("not found");return}let m3=j2==="/alpha/search"&&g3["codex"];if(m3&&b3["method"]!=="POST"){f3["writeHead"](404)["end"]("not found");return}let q6;try{q6=new URL(""+g3["upstream"]+j2)}catch{f3["writeHead"](400)["end"]("bad path");return}if(q6["origin"]!==new URL(g3["upstream"])["origin"]){f3["writeHead"](400)["end"]("bad path");return}for(let[A3,B4]of k3)q6["searchParams"]["append"](A3,A3==="key"?g3["apiKey"]:B4);let v3=[];for await(let D4 of b3)v3["push"](D4);let x4=v3["length"]?Buffer["concat"](v3):null,y3=new AbortController;f3["on"]("close",()=>{f3["writableEnded"]||y3["abort"]()});let z10;try{let E4=aVc(b3["headers"],g3["apiKey"]),F4=g3["codex"]?OKt(E4,g3["codex"]):E4;if(m3){let G2=await ATi(q6,m3,F4,x4,y3["signal"]);y3["signal"]["aborted"]||f3["writeHead"](200,{"content-type":"application/json","cache-control":"no-store"})["end"](G2);return}g3["codex"]&&j2==="/responses"&&b3["method"]==="POST"&&x4&&!b3["headers"]["content-encoding"]?z10=await c3t(q6,F4,x4,y3["signal"],g3["codex"]):z10=await be(q6,{"method":b3["method"]??"GET","headers":F4,"body":b3["method"]==="GET"||b3["method"]==="HEAD"?null:x4,"signal":y3["signal"],"redirect":"manual"})}catch(H2){if(y3["signal"]["aborted"]){f3["end"]();return}u3t(b3["method"]+" "+q6["host"]+q6["pathname"]+" failed: "+(H2 instanceof Error?H2["message"]:String(H2))),f3["writeHead"](502,{"content-type":"application/json"}),f3["end"](JSON["stringify"]({"error":{"type":"upstream_unreachable","message":"mirasim could not reach the model provider"}}));return}if(g3["codex"]&&z10["status"]>=300&&z10["status"]<400&&z10["headers"]["has"]("location")){await z10["body"]?.["cancel"](),f3["writeHead"](z10["status"])["end"]();return}await aNe(z10,f3,y3,u3t)}';

  assert.equal(compat.structuralFingerprint(sealed907), '14227c91cb19b2eb7503bb0397f727ff31c9d629a1c9a5894b1eeba23d54548e');
  assert.equal(compat.structuralFingerprint(direct907), '5a1300cb8ce60902c8925875eafdca3e70f70efab93594f4562a74f297aea59c');
  assert.equal(compat.structuralFingerprint(register907), '540bb12d3940dbcad935f803722088f0b6485d4bfc7dfb524cc3b2f5c9a43731');
  assert.equal(compat.structuralFingerprint(proxy907), '1f313074f915ab8b71e805179ac005f8693d0b10e704d56662aaeb037e7fc90c');
  assert.equal(compat.structuralFingerprint(forward907), '4890c76e9064854a7a3d6380ab31cdbc1f3964523125d4a8e19954dd668e1067');
});

test('0.0.907 Antigravity onNotification and frontend modelsLoading fingerprints are trusted', () => {
  assert.ok(agyBoost.TRUSTED.agyNotification.includes('f066ab598492f430fbf535a42d5a2c220888b173820f42097d18bf2bc738c797'));
  const dedup907 = 'case"catalog":{const l={models:i.models,effort:i.effort,effortByModel:i.effortByModel,defaultModel:i.defaultModel,defaultEffort:i.defaultEffort,approvalMode:i.approvalMode,routeByModel:i.routeByModel,unlistedDefault:i.unlistedDefault,modelsFloor:i.modelsFloor,modelsLoading:i.modelsLoading,rosterFloor:i.rosterFloor,ownOnlyModels:i.ownOnlyModels,quotaFactorByModel:i.quotaFactorByModel,quotaRatioByModel:i.quotaRatioByModel,agentModes:i.agentModes,defaultAgentMode:i.defaultAgentMode,serviceTiersByModel:i.serviceTiersByModel,serviceTier:i.serviceTier};Z.setState(c=>gN(c.catalogs[i.agent],l)?c:{catalogs:{...c.catalogs,[i.agent]:l}});break}';
  assert.equal(compat.structuralFingerprint(dedup907), '214f4092c8c5030df7f830e85a0e9b0af9ea9733ed88b7a8a985b27b57ac90ba');
});

test('0.0.907 (ABI 314) bundled-manager metadata, fuse check, and kit 4.8.13', t => {
  assert.equal(KIT_VERSION, '4.8.13');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mira-907-bundled-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const resDir = path.join(tmp, 'AppData', 'Local', 'Programs', '@mirasimdesktop', 'resources');
  fs.mkdirSync(resDir, { recursive: true });
  fs.writeFileSync(path.join(resDir, 'app.asar'), makeFakeAsar('0.0.907', 314));
  fs.writeFileSync(path.join(resDir, 'server-main.cjs'), '// 0.0.907');
  fs.writeFileSync(path.join(path.dirname(resDir), 'Mira.exe'), makeFakeElectronExe(0x30));

  const mgr = createBundledManager({ home: tmp });
  assert.ok(mgr);
  assert.equal(mgr.metadata().version, '0.0.907');
  assert.equal(mgr.metadata().abi, 314);
  assert.deepEqual(readArchiveFuse(resolveExecutable(resDir)), { embeddedAsarIntegrityValidation: false });
});
