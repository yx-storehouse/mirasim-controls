'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const compat = require('../runtime/compat.cjs');
const agyBoost = require('../runtime/antigravity-boost-backend.cjs');
const claudeControls = require('../runtime/claude-controls-backend.cjs');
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

test('0.0.896 ultracode catalog and merge fingerprints match exact reviewed diffs', () => {
  const catalog896 = 'function Eqi(j5,k10,q4=null){let w10=A_(j5),x5=k10["persistedAgentDefaults"](j5),z5=await k10["listModels"](j5)["catch"](()=>[]),B5=cL(j5)??mme(j5,q4)??(x5?.["model"]||w10["model"]||(j5==="opencode"?Pnt()??void 0:TSi(j5)??void 0)),D5=d8t(j5,B5??null,q4),F5=D5||(j5==="codex"?mAr(u8t(B5??null,q4),z5)??void 0:j5==="claude"?D4t(B5??null)??void 0:j5==="antigravity"?Nnt(B5??null,q4)??void 0:j5==="kimi"?mXc(B5,z5):j5==="minimax"&&B5&&!B5["startsWith"]("profile:")?T4t(B5,q4)??void 0:B5),G5=b8t(j5,q4==="cloud")?void 0:KCi(j5,fZ(F5,z5),z5),H5=V=>!z5["some"](W=>Qi(W["id"])===Qi(V)),I5=!D5&&j5==="codex"&&B5&&F5&&Qi(B5)!==Qi(F5)&&H5(B5)?B5:void 0,J5=await Promise["all"](z5["map"](async V=>[V["id"],await k10["listEffort"](j5,V["id"])["catch"](()=>[])])),K5=Object["fromEntries"](J5),L5=G5&&K5[G5]?.["length"]?K5[G5]:await k10["listEffort"](j5,G5)["catch"](()=>[]),M5=Oxi(j5,z5),O5=(await PCi(j5,z5))["filter"](V=>!M5[V]),P5=Os(j5)?z5["filter"](V=>$I(j5,V["id"])):[],Q7=Object["fromEntries"](P5["flatMap"](V=>{let W=ci(j5,V["id"])?.["quotaFactor"];return W!==void 0?[[V["id"],W]]:[]})),R5=Object["fromEntries"](P5["flatMap"](V=>{let W=ci(j5,V["id"]),X=X$i(W?.["pricing"],W?.["quotaFactor"]);return X!==void 0?[[V["id"],X]]:[]})),S5=w8t(j5,x5)??(G5?K5[G5]?.["find"](V=>V["default"]&&!V["unavailable"])?.["id"]:void 0)??void 0,U=D5&&G5?dXc(K5[G5],S5):S5;return{"models":pXc(z5),"effort":L5,...J5["length"]?{"effortByModel":K5}:{},...Object["keys"](M5)["length"]?{"routeByModel":M5}:{},...O5["length"]?{"ownOnlyModels":O5}:{},...Object["keys"](Q7)["length"]?{"quotaFactorByModel":Q7}:{},...Object["keys"](R5)["length"]?{"quotaRatioByModel":R5}:{},...I5?{"unlistedDefault":I5}:{},...j5==="antigravity"&&!zb()?.["length"]?{"modelsFloor":true}:{},...Os(j5)&&dIi()?{"rosterFloor":true}:{},...j5==="opencode"?fXc():{},"defaultModel":G5,"defaultEffort":U,...x5?.["accessMode"]?{"accessMode":x5["accessMode"]}:{},...x5?.["approvalMode"]?h8t(j5):{},...x5?.["askTool"]!==void 0?{"askTool":x5["askTool"]}:{},...x5?.["planMode"]!==void 0?{"planMode":x5["planMode"]}:{},...x5?.["thinkingDisplay"]?{"thinkingDisplay":x5["thinkingDisplay"]}:{},...x5?.["outputStyle"]?{"outputStyle":x5["outputStyle"]}:{},...j5==="claude"?{"outputStyles":await fzn()}:{},...j5==="codex"?{"outputStyles":[...PAr]}:{},...j5==="codex"?hXc():{},...x5?.["serviceTier"]?{"serviceTier":x5["serviceTier"]}:{},...x5?.["contextWindow"]!==void 0?{"contextWindow":x5["contextWindow"]}:{},...j5==="grok"?{"contextWindowOptions":U0i(G5)}:{},...x5?.["autoCompactPercent"]!==void 0?{"autoCompactPercent":x5["autoCompactPercent"]}:{},...x5?.["defaultSubAgent"]!==void 0?{"defaultSubAgent":x5["defaultSubAgent"]}:{}}}';
  assert.equal(
    compat.structuralFingerprint(catalog896),
    '1bf05f137e5e5186a8792a047b06740964673f915e7dd55f16736189a7f6027c'
  );
  const reverted = catalog896
    .replace(':TSi(j5)??void 0', ':void 0')
    .replace('j5==="antigravity"?Nnt(B5??null,q4)??void 0:', '')
    .replace('b8t(j5,q4==="cloud")?void 0:', '');
  assert.equal(
    compat.structuralFingerprint(reverted),
    'cbc7eef6b381aa661b5fa876b627a57fe010bfcf83eac9c31bf4a67bd27ed795'
  );

  const merge896 = 'function $Tt(b10){let g10,j5=[],k10=[],m10=[],q4=[],v10=[],w10=null,x5=null,y8=null,z5=new Set,A8=[],B5=[];for(let C2 of b10)if(C2){C2["env"]&&Object["keys"](C2["env"])["length"]&&(g10={...g10||{},...C2["env"]}),C2["extraArgs"]?.["length"]&&j5["push"](...C2["extraArgs"]),C2["configOverrides"]?.["length"]&&k10["push"](...C2["configOverrides"]);for(let D5 of C2["skillRoots"]??[])m10["includes"](D5)||m10["push"](D5);for(let F5 of C2["pathPrepend"]??[])F5&&!q4["includes"](F5)&&q4["push"](F5);for(let G5 of C2["pathAppend"]??[])G5&&!v10["includes"](G5)&&v10["push"](G5);if(C2["liveness"]&&(w10=C2["liveness"]),C2["runAs"]&&(x5=C2["runAs"]),C2["actor"]&&(y8=C2["actor"]),C2["actorEnv"]){for(let H5 of Object["keys"](C2["env"]??{}))z5["add"](H5)}if(C2["actorEnv"]){for(let I5 of[...C2["pathPrepend"]??[],...C2["pathAppend"]??[]])I5&&!A8["includes"](I5)&&A8["push"](I5)}for(let J5 of C2["volatile"]??[])J5&&!B5["includes"](J5)&&B5["push"](J5)}if(q4["length"]||v10["length"]){let K5=g10?.["PATH"]??g10?.["Path"]??process["env"]["PATH"]??"";g10={...g10||{},"PATH":[...q4,K5,...v10]["filter"](Boolean)["join"](CCs["default"]["delimiter"])}}return{"env":g10,"extraArgs":j5["length"]?j5:void 0,"configOverrides":k10["length"]?k10:void 0,"skillRoots":m10["length"]?m10:void 0,"liveness":w10,"runAs":x5,"actor":y8?{"id":y8,...z5["size"]?{"envKeys":[...z5]}:{},...A8["length"]?{"path":A8}:{}}:null,...B5["length"]?{"volatile":B5}:{}}}';
  assert.equal(
    compat.structuralFingerprint(merge896),
    '991e2529d48255b138a3cc78603430ef5ebe64b88efc5047f767f969d0b0caba'
  );
});

test('0.0.896 Claude native BYOK accepts CLAUDE_CODE_THINKING_DISPLAY_UPDATES constant and fails closed if mutated', () => {
  const byok896 = 'function __mirasimNativeByok(b10,c10,d10,f10){if(!Iv("claude",b10))return{...yy,"detail":"Claude BYOK needs an Anthropic Messages, chat/completions or Responses endpoint; "+b10["name"]+" ("+b10["kind"]+") offers none."};if(!aGt(b10)){let j5=lGt(b10),k10=j5==="responses"?await UGt():await NGt(),m10=f10["sessionId"]?"/s/"+ahe("claude",f10["sessionId"]):"",p10={"ANTHROPIC_BASE_URL":"http://127.0.0.1:"+k10+JX()+"/u/"+d10["bridgeToken"](vf(b10))+m10,...Ywi(d10["value"]),...Xwi(c10),...Zwi(c10),...evi(c10),...tvi(c10["modelId"]),"CLAUDE_CODE_ATTRIBUTION_HEADER":"0",...Wwi,...zwi,...Vwi,...Kwi};return{"env":p10,"argvAppend":Jwi(p10),"modelOverride":c10["modelId"],"detail":"Claude BYOK \\u2192 "+b10["name"]+" / "+c10["modelId"]+" via Anthropic\\u2194"+(j5==="responses"?"Responses":"Chat")+" bridge"}}let g10=XO(b10),h10={"ANTHROPIC_BASE_URL":await d10["direct"](g10),...Ywi(d10["value"],n_(b10)),...Xwi(c10),...evi(c10),...uai(b10,c10)};return iUc(g10)||(Object["assign"](h10,Zwi(c10),tvi(c10["modelId"]),Wwi,zwi,Vwi,Kwi),h10["CLAUDE_CODE_ATTRIBUTION_HEADER"]="0"),{"env":h10,"argvAppend":Jwi(h10),"modelOverride":c10["modelId"],"detail":"Claude BYOK \\u2192 "+b10["name"]+" / "+c10["modelId"]}}';
  assert.equal(
    compat.structuralFingerprint(byok896),
    'e6a9f4023b728cb0aa3a95a46ffade74a34618d87cf6f1a915de5d1f7ff188e1'
  );
  assert.equal(
    compat.structuralFingerprint('Vwi={"CLAUDE_CODE_THINKING_DISPLAY_UPDATES":"0"}'),
    '59cf0a407581d1ce1c05ab6b96c04a6b5daf6e0e2e64be69aac5821ff7506f1d'
  );
  // Mutating thinking-display default fails closed
  assert.notEqual(
    compat.structuralFingerprint('Vwi={"CLAUDE_CODE_THINKING_DISPLAY_UPDATES":"1"}'),
    '59cf0a407581d1ce1c05ab6b96c04a6b5daf6e0e2e64be69aac5821ff7506f1d'
  );
  // Confirm claudeControls module loads cleanly and exports expected hooks
  assert.equal(typeof claudeControls.detectClaudeNativeApiAuth, 'function');
});

test('0.0.896 Antigravity hostSubagentReaders and shared FOs status mapper fingerprints match and respect CASCADE_RUN_STATUS_IDLE', () => {
  const readers896 = 'async["readSubAgentTrail"](b10,c10){let{agent:d10}=rt(b10);if(d10==="claude"){let h10=vWi(await this["nativeWorkdirForSession"](b10),await this["nativeIdForSession"](b10),c10);if(h10)return h10}let f10=this["snapByKey"]["get"](b10)?.["snap"]["subAgents"]?.["find"](j5=>j5["id"]===c10);if(f10?.["tools"]["length"])return f10["tools"];let{turns:g10}=await this["composeHistory"](b10);for(let j5=g10["length"]-1;j5>=0;j5-=1){let k10=g10[j5]["subAgents"]?.["find"](m10=>m10["id"]===c10);if(k10?.["tools"]["length"])return k10["tools"]}return null}async["readSubAgentReport"](a9,b10){let{agent:c10}=rt(a9);return c10!=="claude"?null:n4i(await this["nativeIdForSession"](a9),await this["nativeWorkdirForSession"](a9),dht["default"]["homedir"](),b10)}';
  assert.equal(
    agyBoost.structuralFingerprintRegexSafe(readers896),
    'e90e89633caf772c5502ab1054c4f9f4beca7fef2c49356eaf3962d21b2a188a'
  );
  assert.ok(agyBoost.TRUSTED.hostSubagentReaders.includes('e90e89633caf772c5502ab1054c4f9f4beca7fef2c49356eaf3962d21b2a188a'));

  const tail896 = 'function _Os(a9){if(a9["type"]==="PLANNER_RESPONSE"){if(a9["status"]==="CANCELED")return"idle";let b10=Array["isArray"](a9["tool_calls"])&&a9["tool_calls"]["length"]>0;return a9["status"]==="DONE"&&!b10?"idle":"running"}return a9["type"]==="GENERIC"&&a9["status"]==="CANCELED"?"idle":a9["type"]==="USER_INPUT"||a9["type"]==="GENERIC"||a9["type"]==="SYSTEM_MESSAGE"?"running":null}';
  assert.equal(
    agyBoost.structuralFingerprintRegexSafe(tail896),
    'f970864e33f7ef04db5c7e697e0289a3ca07ab129b1c026f53f8d8d5dabeb04b'
  );
  assert.ok(agyBoost.TRUSTED.agyTailStatus.includes('f970864e33f7ef04db5c7e697e0289a3ca07ab129b1c026f53f8d8d5dabeb04b'));

  const fos896 = 'function FOs({meta:b10,trStat:d10,updatedMs:f10},g10,h10){let j5=b10["status"]==="CASCADE_RUN_STATUS_RUNNING"||b10["notFullyIdle"],k10=false,m10="transcript",p10;g10&&d10?g10["tailState"]==="running"?h10-d10["mtimeMs"]<_d?(k10=true,p10=d10["mtimeMs"]+_d):m10="mtime":g10["tailState"]===null&&j5&&h10-f10<_d&&(k10=true,p10=f10+_d):j5&&h10-f10<_d&&(k10=true,p10=f10+_d);let q4=g10?.["openingText"]??b10["preview"]??b10["title"]??null;return{"sessionId":b10["id"],"title":b10["title"]??q4,"openingText":q4,"preview":g10?.["preview"]??b10["preview"]??b10["title"]??null,"cwd":b10["cwd"],"model":g10?.["model"]??null,"effort":g10?.["effort"]??null,"createdAt":g10?.["createdAt"]??IOs(b10["promptedMs"]||b10["updatedMs"]),"updatedAt":IOs(f10),"running":k10,"runSource":m10,...p10!==void 0?{"staleAt":p10}:{},"messageCount":null}}';
  assert.equal(
    agyBoost.structuralFingerprintRegexSafe(fos896),
    '2990770e777bad9814aefc93ad78a0da99eb265210383e6e2530b642bfb17fa9'
  );
  assert.ok(agyBoost.TRUSTED.agyListNativeSessions.includes('2990770e777bad9814aefc93ad78a0da99eb265210383e6e2530b642bfb17fa9'));

  // Run patched FOs mapper logic directly in VM to verify IDLE Desktop sessions are not stuck running
  const patchedFos = fos896.replace(
    'let j5=b10["status"]==="CASCADE_RUN_STATUS_RUNNING"||b10["notFullyIdle"],k10=false,m10="transcript",p10;g10&&d10?g10["tailState"]==="running"?h10-d10["mtimeMs"]<_d?(k10=true,p10=d10["mtimeMs"]+_d):m10="mtime":g10["tailState"]===null&&j5&&h10-f10<_d&&(k10=true,p10=f10+_d):j5&&h10-f10<_d&&(k10=true,p10=f10+_d);',
    'let j5=b10["status"]==="CASCADE_RUN_STATUS_RUNNING"||b10["notFullyIdle"],k10=false,m10="transcript",p10;let _mirasimDbIdle=b10["status"]==="CASCADE_RUN_STATUS_IDLE"&&!b10["notFullyIdle"];if(g10&&d10){if(g10["tailState"]==="running"){if(_mirasimDbIdle&&(!b10["updatedMs"]||d10["mtimeMs"]<=b10["updatedMs"]+5e3)){}else if(h10-d10["mtimeMs"]<_d){k10=true,p10=d10["mtimeMs"]+_d}else m10="mtime"}else g10["tailState"]===null&&j5&&h10-f10<_d&&(k10=true,p10=f10+_d)}else j5&&h10-f10<_d&&(k10=true,p10=f10+_d);'
  );
  const sb = { _d: 600000, IOs: ms => (ms > 0 ? new Date(ms).toISOString() : null) };
  vm.runInNewContext(`${patchedFos}; this.FOs = FOs;`, sb);
  const now = 1_797_000_000_000;
  const idleRow = sb.FOs(
    { meta: { id: 's-idle', status: 'CASCADE_RUN_STATUS_IDLE', notFullyIdle: false, updatedMs: now - 10_000, cwd: 'C:/repo' }, trStat: { mtimeMs: now - 9_000 }, updatedMs: now - 9_000 },
    { tailState: 'running' },
    now
  );
  assert.equal(idleRow.running, false, 'IDLE SQLite status must override stale running transcript tail');

  const runRow = sb.FOs(
    { meta: { id: 's-run', status: 'CASCADE_RUN_STATUS_RUNNING', notFullyIdle: false, updatedMs: now - 10_000, cwd: 'C:/repo' }, trStat: { mtimeMs: now - 5_000 }, updatedMs: now - 5_000 },
    { tailState: 'running' },
    now
  );
  assert.equal(runRow.running, true, 'RUNNING session must stay running');
});

test('0.0.896 (ABI 286) bundled-manager metadata, fuse check, and kit 4.8.11', t => {
  assert.equal(KIT_VERSION, '4.8.11');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mira-896-bundled-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const resDir = path.join(tmp, 'AppData', 'Local', 'Programs', '@mirasimdesktop', 'resources');
  fs.mkdirSync(resDir, { recursive: true });
  fs.writeFileSync(path.join(resDir, 'app.asar'), makeFakeAsar('0.0.896', 286));
  fs.writeFileSync(path.join(resDir, 'server-main.cjs'), '// 0.0.896');
  fs.writeFileSync(path.join(path.dirname(resDir), 'Mira.exe'), makeFakeElectronExe(0x30));

  const mgr = createBundledManager({ home: tmp });
  assert.ok(mgr);
  assert.equal(mgr.metadata().version, '0.0.896');
  assert.equal(mgr.metadata().abi, 286);
  assert.deepEqual(readArchiveFuse(resolveExecutable(resDir)), { embeddedAsarIntegrityValidation: false });
});
