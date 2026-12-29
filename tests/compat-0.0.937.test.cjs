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

test('0.0.937 sealed BYOK proxy hop chain matches reviewed fingerprints', () => {
  const sealed937 = 'function HEu(a,b,c){return{"codexTools":b&&{"images":b["images"],"magpie":b["magpie"],"alphaSearch":b["alphaSearch"]},"value":pzi,"plain":false,"direct":(d,f)=>F_r(d,a,b,c,f),"bridgeToken":d=>fzi(d,a,b,c)}}';
  const direct937 = 'function F_r(a,b,c,d,f){return"http://127.0.0.1:"+await AIu()+cie()+"/k/"+hzi(a["replace"](/\\/+$/,""),b,c,d,f)}';
  const register937 = 'function hzi(b,c,d,f,g){let h=JSON["stringify"]([b,c,d,f?[f["providerId"],[...f["people"]]["sort"]()]:void 0,g]),j=azi["get"](h);if(j)return j;let k=(0,uzi["randomBytes"])(32)["toString"]("base64url");return yft["set"](k,{"upstream":b,"apiKey":c,"codex":d,...f?{"holder":f}:{},...g?{"hop":g}:{}}),azi["set"](h,k),k}';
  const proxyForward937 = 'function yzi(b,f,g,j,k){if(!BCr(g["holder"])){mzi(f);return}if(g["codex"]&&(j==="/images/generations"||j==="/images/edits")&&(!g["codex"]["images"]||b["method"]!=="POST")){f["writeHead"](404)["end"]("not found");return}let m=j==="/alpha/search"&&g["codex"];if(m&&b["method"]!=="POST"){f["writeHead"](404)["end"]("not found");return}let q;try{q=new URL(""+g["upstream"]+j)}catch{f["writeHead"](400)["end"]("bad path");return}if(q["origin"]!==new URL(g["upstream"])["origin"]){f["writeHead"](400)["end"]("bad path");return}for(let[z,A]of k)q["searchParams"]["append"](z,z==="key"?g["apiKey"]:A);let v=[];for await(let B of b)v["push"](B);let w=v["length"]?Buffer["concat"](v):null,x=new AbortController;f["on"]("close",()=>{f["writableEnded"]||x["abort"]()});let y;try{let C=bIu(b["headers"],g["apiKey"]),D=g["codex"]?M7t(C,g["codex"]):g["hop"]?vIu(C,g["hop"],g["apiKey"]):C;if(m){let E=await szi(q,m,D,w,x["signal"]);x["signal"]["aborted"]||f["writeHead"](200,{"content-type":"application/json","cache-control":"no-store"})["end"](E);return}g["codex"]&&j==="/responses"&&b["method"]==="POST"&&w&&!b["headers"]["content-encoding"]?y=await stn(q,D,w,x["signal"],g["codex"]):y=await Se(q,{"method":b["method"]??"GET","headers":D,"body":b["method"]==="GET"||b["method"]==="HEAD"?null:w,"signal":x["signal"],"redirect":"manual"})}catch(F){if(x["signal"]["aborted"]){f["end"]();return}otn(b["method"]+" "+q["host"]+q["pathname"]+" failed: "+(F instanceof Error?F["message"]:String(F))),f["writeHead"](502,{"content-type":"application/json"}),f["end"](JSON["stringify"]({"error":{"type":"upstream_unreachable","message":"mirasim could not reach the model provider"}}));return}if(g["codex"]&&y["status"]>=300&&y["status"]<400&&y["headers"]["has"]("location")){await y["body"]?.["cancel"](),f["writeHead"](y["status"])["end"]();return}await YQe(y,f,x,otn)}';

  assert.equal(compat.structuralFingerprint(sealed937), 'ca32582fa306d0d7b585ba55c342c3341f137f071f0caea7077ab49135794027');
  assert.equal(compat.structuralFingerprint(direct937), 'bbf24e85c4467d7e7b8d1fbcff1fbfec673d46166e007ede7cef805bf16a367a');
  assert.equal(compat.structuralFingerprint(register937), '378a00994c158c3d9223d7038bafb2523dd21a637f9f4b16480b164b5fa77de0');
  assert.equal(compat.structuralFingerprint(proxyForward937), '8a4b96c568514b3b92166a2a3cd3d0a1f10ffdecc5474dda8c1c8b90f62265bc');
});

test('0.0.937 Antigravity onNotification fingerprint is trusted', () => {
  const notif937 = '["onNotification"](b,e,j,k,q){let t=b==="session/update"?e?.["update"]??e:null,v=this["records"]["get"](j);v&&this["readTaken"](j,v,q),v&&t?.["sessionUpdate"]==="usage_update"&&typeof t["used"]=="number"&&(v["agyUsed"]=true);let w=t?.["sessionUpdate"]==="agent_message_chunk"||t?.["sessionUpdate"]==="agent_thought_chunk"||t?.["sessionUpdate"]==="tool_call";v&&w&&(v["wireAt"]=Date["now"]()),v&&(w||t?.["sessionUpdate"]==="tool_call_update")&&(t?.["sessionUpdate"]==="agent_message_chunk"&&KWt(vc(t["content"]))||v["retryWatch"]?.["noteProgress"]());let x=v?.["held"];if(t?.["sessionUpdate"]==="user_message_chunk"&&(x&&Object["assign"](x,{"words":"","thought":"","rows":[]}),v&&!v["echoed"]&&(v["echoed"]=true,v["wireIds"]["length"]=0,v["mcp"]["resetWire"]()),v&&(v["stepProse"]=""),j["text"]&&!j["steered"]&&!j["text"]["endsWith"]("\\n")&&super["onNotification"](b,{"update":{"sessionUpdate":"agent_message_chunk","content":{"type":"text","text":"\\n\\n"}}},j,k,q)),x&&(t?.["sessionUpdate"]==="agent_message_chunk"||t?.["sessionUpdate"]==="agent_thought_chunk")){let A=t["sessionUpdate"]==="agent_message_chunk"?"words":"thought";if(x[A]){let B=vc(t["content"]),{owed:C,show:D}=Nei(x[A],B);if(x[A]=C,!D)return;D!==B&&(t={...t,"content":{"type":"text","text":D}},e={"update":t})}}if(x&&(t?.["sessionUpdate"]==="tool_call"||t?.["sessionUpdate"]==="tool_call_update")&&typeof t["toolCallId"]=="string"){let E=!j["toolIdentity"]?.["has"](t["toolCallId"])&&t["sessionUpdate"]==="tool_call"?x["rows"]["findIndex"](G=>G["name"]===(t["name"]??"")):-1;E>=0&&x["alias"]["set"](t["toolCallId"],x["rows"]["splice"](0,E+1)[E]["id"]);let F=x["alias"]["get"](t["toolCallId"]);if(F){if((t["status"]==="completed"||t["status"]==="failed")&&j["backgroundTasks"]?.["delete"](F),!j["toolIdentity"]?.["has"](F))return;t={...t,"toolCallId":F},e={"update":t}}}if(v&&(t?.["sessionUpdate"]==="tool_call"||t?.["sessionUpdate"]==="tool_call_update")&&typeof t["toolCallId"]=="string"&&typeof t["name"]=="string"&&v["edits"]["note"](t["toolCallId"],t["name"],t["rawInput"]??t["args"]),v&&(t?.["sessionUpdate"]==="tool_call"||t?.["sessionUpdate"]==="tool_call_update")&&t?.["name"]===NH){let G=Kme(t["rawInput"]??t["args"]);G&&q["emit"]({"type":"plan","plan":G})}let y=t?.["sessionUpdate"]==="tool_call"&&!!v&&typeof t["toolCallId"]=="string"&&!j["toolIdentity"]?.["has"](t["toolCallId"]);if(y&&(v["spoke"]=false,v["wireIds"]["push"](t["toolCallId"]),typeof t["name"]=="string"&&v["mcp"]["noteWire"](t["toolCallId"],t["name"],t["rawInput"]??t["args"]),t["name"]===Jme&&v["subs"]["onWire"](t["toolCallId"],t["rawInput"]??t["args"]),t["name"]==="swarm"&&v["swarm"]["arm"]()),t?.["sessionUpdate"]==="agent_message_chunk"){let H=this["failures"]["get"](j),I=KWt(vc(t["content"]));if(I){this["failures"]["set"](j,t);let J=v?.["wireAt"];j["steers"]?.["roundFailed"](I,()=>this["failures"]["get"](j)===t&&v?.["wireAt"]===J);return}H&&(this["failures"]["delete"](j),super["onNotification"](b,{"update":H},j,k,q))}if(v&&t?.["sessionUpdate"]==="agent_message_chunk"){let K=vc(t["content"]),L=v["boardLine"]["push"](K);if(!L)return;L["trim"]()&&(v["spoke"]=true),v["stepProse"]+=L,L!==K&&(e={"update":{...t,"content":{"type":"text","text":L}}})}else v&&(t?.["sessionUpdate"]==="tool_call"||t?.["sessionUpdate"]==="agent_thought_chunk")&&(this["flushBoardLine"](j,v,q),t["sessionUpdate"]==="agent_thought_chunk"&&(v["stepProse"]=""));y&&v&&(t["name"]===NH&&v["stepProse"]["trim"]()?(q["emit"]({"type":"narration","text":v["stepProse"]["trim"]()}),v["stepProse"]=""):t["name"]===gGt&&(v["stepProse"]="")),v&&t?.["sessionUpdate"]==="tool_call_update"&&(t["status"]==="completed"||t["status"]==="failed")&&(v["stepProse"]=""),this["speaking"]=v?.["servers"]??[],super["onNotification"](b,e,j,k,q),t?.["sessionUpdate"]==="tool_call"&&v&&(this["reportCalls"](j,v,q),this["answerMcp"](j,v,q));let z=t?.["toolCallId"];if(t?.["sessionUpdate"]==="tool_call_update"&&v&&typeof z=="string"&&v["mcp"]["isMcp"](z)&&(t["status"]==="completed"||t["status"]==="failed")&&!vc(t["content"])["trim"]()&&t["rawOutput"]==null&&(v["mcpOwed"]["add"](z),this["answerMcp"](j,v,q)),t?.["sessionUpdate"]==="tool_call_update"&&v&&typeof z=="string"){let M=v["edits"]["ended"](z,t["status"],t["content"]);M&&this["closeRow"](z,"done",M,j,q)}t?.["sessionUpdate"]==="tool_call_update"&&(t["status"]==="completed"||t["status"]==="failed")&&j["backgroundTasks"]?.["delete"](t["toolCallId"])}';

  assert.equal(
    agyBoost.structuralFingerprintRegexSafe(notif937),
    '40f517b0e2151f0d53a2c0a6ea96049df0c9c1f8d6a5671d50abbc53fb096094'
  );
  assert.ok(agyBoost.TRUSTED.agyNotification.includes('40f517b0e2151f0d53a2c0a6ea96049df0c9c1f8d6a5671d50abbc53fb096094'));
});

test('0.0.937 (ABI 363) bundled-manager metadata, fuse check, and kit 4.8.17', t => {
  assert.equal(KIT_VERSION, '4.8.17');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mira-0.0.937-bundled-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const resDir = path.join(tmp, 'AppData', 'Local', 'Programs', '@mirasimdesktop', 'resources');
  fs.mkdirSync(resDir, { recursive: true });
  fs.writeFileSync(path.join(resDir, 'app.asar'), makeFakeAsar('0.0.937', 363));
  fs.writeFileSync(path.join(resDir, 'server-main.cjs'), '// 0.0.937');
  fs.writeFileSync(path.join(path.dirname(resDir), 'Mira.exe'), makeFakeElectronExe(0x30));

  const mgr = createBundledManager({ home: tmp });
  assert.ok(mgr);
  assert.equal(mgr.metadata().version, '0.0.937');
  assert.equal(mgr.metadata().abi, 363);
  assert.deepEqual(readArchiveFuse(resolveExecutable(resDir)), { embeddedAsarIntegrityValidation: false });
});
