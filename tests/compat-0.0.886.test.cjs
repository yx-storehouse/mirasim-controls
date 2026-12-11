'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');

const compat = require('../runtime/compat.cjs');
const agyBoost = require('../runtime/antigravity-boost-backend.cjs');
const ptFrontend = require('../runtime/powertools-frontend.cjs');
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

function checkEsmSyntax(source) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pt-886-esm-'));
  try {
    const file = path.join(dir, 'patched.mjs');
    fs.writeFileSync(file, source);
    const res = cp.spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(res.status, 0, `ESM syntax check failed: ${res.stderr}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('0.0.883–0.0.887 ultracode setter (override + BYOK effort) and catalog (retired CodeBuddy modelsUnread) fingerprints match exact reviewed diffs', () => {
  const setter886 = 'function hcr(b3,c8){if(!f7e["has"](b3))throw new Error("agent \'"+b3+"\' has no persistable native defaults");if(b3!=="claude"&&c8["accessMode"]!==void 0)throw new Error("accessMode applies to claude only");if(c8["approvalMode"]!==void 0&&!gNt(b3))throw new Error("approvalMode does not apply to "+b3);if(b3!=="claude"&&(c8["askTool"]!==void 0||c8["planMode"]!==void 0))throw new Error("askTool / planMode apply to claude only");if(c8["thinkingDisplay"]!==void 0&&!OJ[b3])throw new Error("agent \'"+b3+"\' has no thinking-display knob");if(c8["outputStyle"]!==void 0&&!DJ[b3])throw new Error("agent \'"+b3+"\' has no output-style knob");if(c8["autoCompactPercent"]!==void 0&&!tpe[b3])throw new Error("agent \'"+b3+"\' has no auto-compact knob");if(c8["defaultSubAgent"]!==void 0&&!rpe[b3])throw new Error("agent \'"+b3+"\' has no default-subagent knob");if(c8["effort"]!=null&&c8["effort"]["trim"]()){let j3=c8["model"]?.["trim"]()||(c8["model"]===void 0?VN(b3):null)||$et(b3)?.["model"],k3=b3==="codex"&&j3?hQt()[j3]:void 0,m4=Hn(j3)?mrr(b3,j3):k3?.["length"]?k3:b3==="qwen"?(rXe(j3)?.["rungs"]??[])["map"](p8=>({"id":p8})):b3==="opencode"?Yhi(j3)??[{"id":c8["effort"]["trim"]()["toLowerCase"]()}]:_p(b3,j3);if(!m4["length"])c8={...c8,"effort":void 0};else{if(!m4["some"](p8=>p8["id"]===c8["effort"]["trim"]()["toLowerCase"]()))throw new Error("invalid effort \'"+c8["effort"]+"\' for "+b3)}}let d8={...me()},{model:f4,effort:g4}=sz[b3];if(c8["model"]!==void 0&&(d8[f4]=c8["model"]?.["trim"]()||void 0),c8["effort"]!==void 0&&g4&&(d8[g4]=c8["effort"]?.["trim"]()["toLowerCase"]()||void 0),c8["accessMode"]!==void 0&&(d8["claudeAccessMode"]=c8["accessMode"]),c8["approvalMode"]!==void 0){let p8=xle[b3];p8&&(d8[p8]=c8["approvalMode"])}if(c8["thinkingDisplay"]!==void 0&&(d8["showThinkingByAgent"]=MVe(d8,{[b3]:c8["thinkingDisplay"]==="summarized"})),c8["askTool"]!==void 0&&(d8["claudeAskTool"]=c8["askTool"]||void 0),c8["planMode"]!==void 0&&(d8["claudePlanMode"]=c8["planMode"]||void 0),c8["serviceTier"]!==void 0){if(b3!=="codex")throw new Error("serviceTier applies to codex only");let q3=c8["serviceTier"]["trim"]();d8["codexServiceTier"]=q3&&q3["toLowerCase"]()!=="default"?q3:void 0}if(c8["contextWindow"]!==void 0){if(b3==="codex")d8["codexContextWindow"]=epi(c8["contextWindow"]);else{if(b3==="grok")d8["grokContextWindow"]=_pi(c8["contextWindow"]);else throw new Error("contextWindow applies to codex and grok only")}}if(c8["autoCompactPercent"]!==void 0&&(d8[tpe[b3]]=TRi(c8["autoCompactPercent"])),c8["defaultSubAgent"]!==void 0&&(d8[rpe[b3]]=BRi(c8["defaultSubAgent"])),c8["outputStyle"]!==void 0){let u8=c8["outputStyle"]["trim"]();d8[DJ[b3]]=u8&&u8["toLowerCase"]()!==E$?u8:void 0}Ps(d8),Ip(me()),c8["model"]!==void 0&&BVe(b3,d8[f4]??""),c8["effort"]!==void 0&&g4&&Mzn(b3,d8[g4]??""),b3==="claude"&&c8["accessMode"]!==void 0&&Ezn(c8["accessMode"]);let h4=$et(b3);return{"agent":b3,...h4,...h4["approvalMode"]?wWt(b3):{}}}';
  assert.equal(
    compat.structuralFingerprint(setter886),
    'df2cdcf7a8d4a326f9142a9ca92bf82322dd2ab03972061cc160d3189d8ec575'
  );
  // Removing only the two 0.0.883+ effort-lookup clauses restores 0.0.881 verbatim
  const revertedSetter = setter886
    .replace('||(c8["model"]===void 0?VN(b3):null)', '')
    .replace('Hn(j3)?mrr(b3,j3):', '');
  assert.equal(
    compat.structuralFingerprint(revertedSetter),
    'c566ff3abc7ab8d8a86d3cd817f77cb133af9e8037fecfe7f8f2a4f589fcd9b4'
  );

  const catalog886 = 'function FRi(b3,j3,k3=null){let q3=eB(b3),x3=j3["persistedAgentDefaults"](b3),z3=await j3["listModels"](b3)["catch"](()=>[]),B3=VN(b3)??spe(b3,k3)??(x3?.["model"]||q3["model"]||(b3==="opencode"?dXe()??void 0:void 0)),F4=yWt(b3,B3??null,k3),G3=F4||(b3==="codex"?Zlr(gWt(B3??null,k3),z3)??void 0:b3==="claude"?t2t(B3??null)??void 0:b3==="kimi"?Y$c(B3,z3):b3==="minimax"&&B3&&!B3["startsWith"]("profile:")?KQt(B3,k3)??void 0:B3),H3=Dfi(b3,l7(G3,z3),z3),I3=V=>!z3["some"](W=>Li(W["id"])===Li(V)),J3=!F4&&b3==="codex"&&B3&&G3&&Li(B3)!==Li(G3)&&I3(B3)?B3:void 0,K4=await Promise["all"](z3["map"](async V=>[V["id"],await j3["listEffort"](b3,V["id"])["catch"](()=>[])])),L3=Object["fromEntries"](K4),M3=H3&&L3[H3]?.["length"]?L3[H3]:await j3["listEffort"](b3,H3)["catch"](()=>[]),N3=Cgi(b3,z3),O3=(await Afi(b3,z3))["filter"](V=>!N3[V]),P3=Ns(b3)?z3["filter"](V=>ZM(b3,V["id"])):[],Q3=Object["fromEntries"](P3["flatMap"](V=>{let W=gi(b3,V["id"])?.["quotaFactor"];return W!==void 0?[[V["id"],W]]:[]})),R3=Object["fromEntries"](P3["flatMap"](V=>{let W=gi(b3,V["id"]),X=cRi(W?.["pricing"],W?.["quotaFactor"]);return X!==void 0?[[V["id"],X]]:[]})),S3=CWt(b3,x3)??(H3?L3[H3]?.["find"](V=>V["default"]&&!V["unavailable"])?.["id"]:void 0)??void 0,U=F4&&H3?q$c(L3[H3],S3):S3;return{"models":Q$c(z3),"effort":M3,...K4["length"]?{"effortByModel":L3}:{},...Object["keys"](N3)["length"]?{"routeByModel":N3}:{},...O3["length"]?{"ownOnlyModels":O3}:{},...Object["keys"](Q3)["length"]?{"quotaFactorByModel":Q3}:{},...Object["keys"](R3)["length"]?{"quotaRatioByModel":R3}:{},...J3?{"unlistedDefault":J3}:{},...b3==="antigravity"&&!mE()?.["length"]?{"modelsFloor":true}:{},...Ns(b3)&&hpi()?{"rosterFloor":true}:{},...b3==="opencode"?K$c():{},"defaultModel":H3,"defaultEffort":U,...x3?.["accessMode"]?{"accessMode":x3["accessMode"]}:{},...x3?.["approvalMode"]?wWt(b3):{},...x3?.["askTool"]!==void 0?{"askTool":x3["askTool"]}:{},...x3?.["planMode"]!==void 0?{"planMode":x3["planMode"]}:{},...x3?.["thinkingDisplay"]?{"thinkingDisplay":x3["thinkingDisplay"]}:{},...x3?.["outputStyle"]?{"outputStyle":x3["outputStyle"]}:{},...b3==="claude"?{"outputStyles":await Hfn()}:{},...b3==="codex"?{"outputStyles":[...zlr]}:{},...b3==="codex"?j$c():{},...x3?.["serviceTier"]?{"serviceTier":x3["serviceTier"]}:{},...x3?.["contextWindow"]!==void 0?{"contextWindow":x3["contextWindow"]}:{},...b3==="grok"?{"contextWindowOptions":dpi(H3)}:{},...x3?.["autoCompactPercent"]!==void 0?{"autoCompactPercent":x3["autoCompactPercent"]}:{},...x3?.["defaultSubAgent"]!==void 0?{"defaultSubAgent":x3["defaultSubAgent"]}:{}}}';
  assert.equal(
    compat.structuralFingerprint(catalog886),
    'cbc7eef6b381aa661b5fa876b627a57fe010bfcf83eac9c31bf4a67bd27ed795'
  );
  // Restoring only the removed CodeBuddy modelsUnread branch yields 0.0.881 verbatim
  const restoredCatalog = catalog886.replace(
    '...b3==="antigravity"&&!mE()?.["length"]?{"modelsFloor":true}:{},',
    '...b3==="antigravity"&&!mE()?.["length"]?{"modelsFloor":true}:{},...b3==="codebuddy"&&TZn()?{"modelsUnread":TZn()}:{},'
  );
  assert.equal(
    compat.structuralFingerprint(restoredCatalog),
    '95b49b71259e175d7ddfe0fa144dac9d95c0727b2b0fc203aa052cb997ba5787'
  );
});

test('0.0.886–0.0.887 Antigravity BYOK genai model normalization and 0.0.887 parallel getCommands fingerprints are trusted and fail closed on drift', () => {
  assert.ok(agyBoost.TRUSTED.agyByokGateway.includes('86445a5e3e9c78a1f0427f8797af42fe5ffd503502573696f3d16b24b3587b55'));
  assert.ok(agyBoost.TRUSTED.hostGetCommands.includes('880c52e6fc659b4d0fb8cf4d730e11f38d018e5dca649f6bc4e88f035eb4023c'));

  const byok886 = 'fci=async(a8,b3,c8)=>{let d8=lJe(a8);if(!d8)return{...Ng,"detail":"Antigravity BYOK needs a Gemini API (Google type) endpoint, or an OpenAI-compatible one whose base ends in /v1; "+a8["name"]+" ("+a8["kind"]+") is neither."};let f4={...cq(a8,b3)};d8["wire"]==="genai"&&(f4["x-goog-api-key"]=c8["value"]),TSc(d8["wire"],!c8["plain"]);let g4=d8["wire"]==="genai"?bce(b3["modelId"]):b3["modelId"];return{"env":{...Dae(await c8["direct"](d8["base"]),d8["wire"]==="genai"?"":c8["value"],{"wire":d8["wire"],"headers":f4})},"argvAppend":[],"modelOverride":g4,"detail":"Antigravity BYOK \\u2192 "+a8["name"]+" / "+g4+" ("+Eq(a8)+", gateway wire "+d8["wire"]+")"}}';
  assert.equal(
    agyBoost.structuralFingerprintRegexSafe(byok886),
    '86445a5e3e9c78a1f0427f8797af42fe5ffd503502573696f3d16b24b3587b55'
  );

  const getCmds887 = 'async["getCommands"](b9,d5,f8=true){let g10=new Set,h8=[];for(let p5 of wMi(b9))g10["has"](p5["name"])||(g10["add"](p5["name"]),h8["push"](p5));let[j3,k10]=await Promise["all"]([gMi(b9),this["listSkillsSoon"](void 0,d5,f8)]),m9=IMi(b9,this["resolveManagedWorkdir"](d5),void 0,f8?void 0:q3=>cl(this["fileAccessRoots"](),q3)),n5=new Set([...m9["map"](q3=>q3["name"]),...k10["map"](q3=>q3["name"])]);for(let q3 of j3)g10["has"](q3["name"])||q3["live"]&&n5["has"](q3["name"])||(g10["add"](q3["name"]),h8["push"]({"name":q3["name"],"description":q3["description"],"source":"builtin",...q3["unavailable"]?{"unavailable":q3["unavailable"]}:{}}));for(let v10 of m9)g10["has"](v10["name"])||(g10["add"](v10["name"]),h8["push"](v10));for(let w9 of k10)g10["has"](w9["name"])||(g10["add"](w9["name"]),h8["push"]({"name":w9["name"],"description":w9["description"]??w9["label"]??void 0,"source":"skill","scope":w9["scope"],"store":w9["source"]}));return h8}';
  assert.equal(
    agyBoost.structuralFingerprintRegexSafe(getCmds887),
    '880c52e6fc659b4d0fb8cf4d730e11f38d018e5dca649f6bc4e88f035eb4023c'
  );

  // Drifted BYOK contributor fails closed
  const driftedByok = byok886.replace('let g4=d8["wire"]==="genai"?bce(b3["modelId"]):b3["modelId"];', 'let g4=b3["modelId"].trim();');
  assert.notEqual(
    agyBoost.structuralFingerprintRegexSafe(driftedByok),
    '86445a5e3e9c78a1f0427f8797af42fe5ffd503502573696f3d16b24b3587b55'
  );
});

test('0.0.883–0.0.887 powertools-frontend matches session-git-right conditional gauge anchor and fails closed on gauge variable mismatch', () => {
  const synth886 = [
    'import{r as d,j as t}from"./react-vendor-1.js";',
    'const ys={createPortal:v=>v};',
    'function Ue(){return{session:{client:{}}}}',
    'function at(){return Promise.resolve({})}',
    'function Oke(){return null}',
    'function Composer(){',
    '  const La=d.useRef(null),p="antigravity",o=!1,i=!1,ds=!1,Zr=!1,Qt=!1,c=!1,Co=!1,Oe="antigravity:s1",ve={used:100,limit:1000};',
    '  return t.jsxs("div",{ref:La,"data-composer":"root","data-composer-agent":p||void 0,children:[',
    '    t.jsxs("div",{"data-composer":"controls",children:[t.jsx("div",{className:"flex-1"})]}),',
    '    t.jsx(VCe,{busy:o,backgroundBusy:!!i,scheduleArmed:ds,sendReady:Zr,working:Qt||c||Co}),',
    '    t.jsxs("div",{children:[t.jsxs("div",{children:[t.jsx(Gte,{sessionKey:Oe??null})]}),ve&&t.jsx("div",{className:"flex shrink-0","data-composer":"session-git-right",children:t.jsx(B3,{gauge:ve,t:n,form:"bar"})})]})',
    '  ]});',
    '}',
  ].join('\n');

  const det = ptFrontend.detectPowertoolsFrontend(synth886);
  assert.equal(det.compatible, true);
  assert.equal(det.metadata.composerRef, 'La');
  assert.equal(det.metadata.sessionKeyVar, 'Oe');
  assert.equal(det.metadata.gaugeVar, 've');

  const patched = ptFrontend.patchPowertoolsFrontend(synth886, {
    symbols: { REACT: 'd', JSX: 't', CONTEXT: 'Ue', REQUEST: 'at' },
    routeFunction: 'Oke',
  });
  checkEsmSyntax(patched.source);
  assert.ok(patched.source.includes('MirasimPowertoolsComposerV1,{composerRef:La,sessionKey:Oe??null,agent:p,busy:!!(o||i),sending:!!(Qt||c),gauge:ve}'));

  // Mismatched guard variable (xe&& ... gauge:ve) must fail closed
  const broken = synth886.replace('ve&&t.jsx("div"', 'xe&&t.jsx("div"');
  assert.throws(
    () => ptFrontend.detectPowertoolsFrontend(broken),
    err => err.code === 'powertools-frontend-anchor'
  );
});

test('0.0.886 (ABI 278) and 0.0.887 (ABI 279) bundled-manager metadata and kit 4.8.10', t => {
  assert.equal(KIT_VERSION, '4.8.10');
  for (const [version, abi] of [['0.0.886', 278], ['0.0.887', 279]]) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `mira-${version}-bundled-`));
    t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
    const resDir = path.join(tmp, 'AppData', 'Local', 'Programs', '@mirasimdesktop', 'resources');
    fs.mkdirSync(resDir, { recursive: true });
    fs.writeFileSync(path.join(resDir, 'app.asar'), makeFakeAsar(version, abi));
    fs.writeFileSync(path.join(resDir, 'server-main.cjs'), `// ${version}`);
    fs.writeFileSync(path.join(path.dirname(resDir), 'Mira.exe'), makeFakeElectronExe(0x30));

    const mgr = createBundledManager({ home: tmp });
    assert.ok(mgr);
    assert.equal(mgr.metadata().version, version);
    assert.equal(mgr.metadata().abi, abi);
    assert.deepEqual(readArchiveFuse(resolveExecutable(resDir)), { embeddedAsarIntegrityValidation: false });
  }
});
