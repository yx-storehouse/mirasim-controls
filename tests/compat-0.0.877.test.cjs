'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const agyBoost = require('../runtime/antigravity-boost-backend.cjs');
const { createBundledManager, readArchiveFuse, resolveExecutable, KIT_VERSION } = require('../runtime/bundled-manager.cjs');

function checkSyntax(source, type) {
  const res = spawnSync(process.execPath, [`--input-type=${type}`, '--check'], {
    input: source,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  });
  assert.equal(res.status, 0, `${type} syntax check failed: ${res.stderr}`);
}

function makeFakeAsar(version, abi) {
  const pkg = Buffer.from(JSON.stringify({ name: '@mirasim/desktop', version, main: 'dist/main.cjs' }));
  const main = Buffer.from(`const info = {"abi":${abi},"surface":"desktop"}; module.exports = info;\n`);
  const header = {
    files: {
      'package.json': { size: pkg.length, offset: '0' },
      dist: { files: { 'main.cjs': { size: main.length, offset: String(pkg.length) } } },
    },
  };
  const headerJson = Buffer.from(JSON.stringify(header));
  const aligned = headerJson.length + ((4 - (headerJson.length % 4)) % 4);
  const headerBuf = Buffer.alloc(aligned);
  headerJson.copy(headerBuf);
  const pre = Buffer.alloc(16);
  pre.writeUInt32LE(4, 0);
  pre.writeUInt32LE(aligned + 8, 4);
  pre.writeUInt32LE(aligned + 4, 8);
  pre.writeUInt32LE(headerJson.length, 12);
  return Buffer.concat([pre, headerBuf, pkg, main]);
}

function makeFakeElectronExe(archiveValidationByte = 0x30) {
  const sentinel = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX');
  const fusePayload = Buffer.from([1, 9, 0x30, 0x30, 0x30, 0x30, archiveValidationByte, 0x30, 0x30, 0x30, 0x30]);
  return Buffer.concat([Buffer.from('MZfake-mira-0.0.877-exe'), sentinel, fusePayload, Buffer.from('tail')]);
}

function buildAntigravity877Fixture() {
  return [
    'const _wrapMod = m => ({ default: m });',
    'const C = fn => { let ran = false; return () => { if (!ran) { ran = true; fn(); } }; };',
    'const _ = (m) => _wrapMod(m);',
    'var Df, bkt, fx, Av, bre = C(() => { Df = _(require("node:fs"), 1); bkt = _(require("node:os"), 1); fx = _(require("node:path"), 1); Av = class { constructor(a2){this["file"]=a2}["offset"]=0;["partial"]="";["lastStep"]=null;["unanswered"]=[];["answers"]=new WeakMap;["asked"]=new WeakMap;["tasks"]=new Map;["running"]=new Set;["known"]=false;["skipToEnd"](){try{this["offset"]=Df["default"]["statSync"](this["file"])["size"]}catch{this["offset"]=0}}["read"](){let b2;try{b2=Df["default"]["openSync"](this["file"],"r")}catch{return this["known"]=false,[]}try{this["known"]=true;let c2=Df["default"]["fstatSync"](b2)["size"];if(c2<=this["offset"])return[];let d2=Buffer["alloc"](c2-this["offset"]);Df["default"]["readSync"](b2,d2,0,d2["length"],this["offset"]),this["offset"]=c2;let f6=(this["partial"]+d2["toString"]("utf8"))["split"]("\\n");this["partial"]=f6["pop"]()??"";let g2=[];for(let h6 of f6)if(h6["trim"]())try{g2["push"](JSON["parse"](h6))}catch{}for(let j7 of g2)this["note"](j7);return g2}catch{return[]}finally{Df["default"]["closeSync"](b2)}}["note"](b2){this["lastStep"]=b2;if(b2["type"]==="PLANNER_RESPONSE"){let d2=(b2["tool_calls"]??[])["map"]((f6,g2)=>({"step":b2["step_index"]??-1,"index":g2,"name":typeof f6?.["name"]=="string"?f6["name"]:"","args":hje(f6?.["args"])}));this["asked"]["set"](b2,d2),this["unanswered"]["push"](...d2);return}if(b2["type"]==="GENERIC"){let f6=this["unanswered"]["shift"]()??null;f6&&this["answers"]["set"](b2,f6)}}["waiting"](){return false}["callsOf"](a2){return this["asked"]["get"](a2)??[]}["callOf"](a2){return this["answers"]["get"](a2)??null}["lastIndex"](){return typeof this["lastStep"]?.["step_index"]=="number"?this["lastStep"]["step_index"]:null}["answered"](){let a2=this["lastStep"];return!!a2&&a2["type"]==="PLANNER_RESPONSE"&&a2["status"]==="DONE"&&!a2["tool_calls"]?.["length"]} }; });',
    'function hje(a2){if(!a2||typeof a2!="object"||Array["isArray"](a2))return{};let b2={};for(let[c2,d2]of Object["entries"](a2)){if(typeof d2!="string"){b2[c2]=d2;continue}try{b2[c2]=JSON["parse"](d2)}catch{b2[c2]=d2}}return b2}',
    // 0.0.875 / 0.0.877 dual-root resolver (antigravity-cli + antigravity desktop fallback)
    'function Ops(a2,b2){let c2=fx["default"]["join"](b2,".gemini","antigravity-cli"),d2=fx["default"]["join"](b2,".gemini","antigravity"),f2=g2=>Df["default"]["existsSync"](fx["default"]["join"](g2,"conversations",a2+".db"))||Df["default"]["existsSync"](fx["default"]["join"](g2,"brain",a2,".system_generated"));return f2(c2)||!f2(d2)?c2:d2}',
    'function wv(a2,b2=bkt["default"]["homedir"]()){return fx["default"]["join"](Ops(a2,b2),"brain",a2,".system_generated")}',
    'function Dps(a2,b2){return fx["default"]["join"](Ops(a2,b2),"conversations",a2+".db")}',
    'function vkt(a2=bkt["default"]["homedir"]()){return(b2,c2)=>{let d2=Dps(b2,a2);return Df["default"]["existsSync"](d2)?Va(d2,f6=>{let g2=f6["prepare"]("SELECT step_payload FROM steps WHERE idx = ?")["get"](c2);return g2?.["step_payload"]instanceof Uint8Array?g2["step_payload"]:null}):null}}',
    'function s2(a2){return a2}',
    'function Hxn(a2,b2){try{let c2=fx["default"]["join"](a2,"tasks");for(let d2 of Df["default"]["readdirSync"](c2))if(Df["default"]["statSync"](fx["default"]["join"](c2,d2))["mtimeMs"]>b2)return true}catch{}try{let f6=fx["default"]["dirname"](fx["default"]["dirname"](a2));for(let g2 of Df["default"]["readdirSync"](fx["default"]["join"](a2,"subagents"))){if(!g2["endsWith"](".json"))continue;let h6=fx["default"]["join"](f6,g2["slice"](0,-5),".system_generated","logs","transcript.jsonl");try{if(Df["default"]["statSync"](h6)["mtimeMs"]>b2)return true}catch{}}}catch{}return false}',
    'function vre(a2,b2){return a2["length"]<=b2?a2:a2["slice"](0,b2)["trimEnd"]()+"\\u2026"}',
    'function Nkt(a2){return typeof a2=="string"&&a2["trim"]()?a2["trim"]():null}',
    'function Vwe(a2){return a2["replace"](/\\r\\n?/g,"\\n")["replace"](Esl,"")["trim"]()}',
    'function mQa(a2){let b2=typeof a2["created_at"]=="string"?Date["parse"](a2["created_at"]):NaN;return Number["isFinite"](b2)?b2:null}',
    'function CEp(a2){return ksl["exec"](a2)?.[1]??null}',
    'function sAn(a2){return[...a2["matchAll"](Ssl)]["map"](b2=>({"from":b2[1],"text":b2[2]["trim"]()}))}',
    'function Mkt(a2,b2){let c2=b2??{},d2=Nkt(c2["TypeName"]),f6=Nkt(c2["Prompt"]);return{"id":a2,"kind":d2&&d2!=="self"?d2:null,"description":Nkt(c2["Role"]),"model":null,"tools":[],"status":"running",...f6?{"prompt":vre(f6,Aje)}:{}}}',
    'function ahs(a2,b2,c2){let d2=yje["default"]["join"](wv(a2,b2),"logs"),f6=yje["default"]["join"](d2,"transcript_full.jsonl");return c2&&Kxn["default"]["existsSync"](f6)?f6:yje["default"]["join"](d2,"transcript.jsonl")}',
    'function lhs(b2,d2,f6,g2,h6,j7,k10,m2){let p6=Mkt(b2,d2);if(!f6)return p6["status"]="failed",j7&&(p6["report"]=vre(j7,Aje)),p6;let q10=ahs(f6,h6,true),v2=new Sre(p6,f6,g2,q10,k10,m2);try{Kxn["default"]["statSync"](q10)["size"]<=vsl&&v2["read"]()}catch{}return v2["settle"]("done",j7),p6}',
    'function ihs(a2,b2){return String(a2?.["Prompt"]??"")===String(b2?.["Prompt"]??"")&&String(a2?.["Role"]??"")===String(b2?.["Role"]??"")}',
    'var Kxn,yje,kre,Aje,rhs,Asl,wsl,bsl,vsl,ksl,Ssl,Isl,Csl,Esl,Sre,_sl,shs,Tkt,Pkt,Bkt=C(()=>{"use strict";Kxn=_(require("node:fs"),1),yje=_(require("node:path"),1),bre(),kre="invoke_subagent",Aje=600,rhs=2e3,Asl=process["platform"]==="win32"?1e3:500,wsl=15e3,bsl=5e3,vsl=4*1024*1024,ksl=/Created the following subagent:\\s*\\{[\\s\\S]*?"conversationId":\\s*"([^"]+)"/,Ssl=/\\[Message\\] timestamp=\\S+ sender=(\\S+) priority=\\S+ content=([\\s\\S]*?)(?=\\n?\\[Message\\] timestamp=|\\n<\\/SYSTEM_MESSAGE>|$)/g,Isl=/^Message sent to /m,Csl=/All your subagents and background tasks have been stopped/,Esl=/^(?:(?:Created|Completed) At: [^\\n]*\\n)+/,Sre=class{constructor(b6,c4,d2,f4,g7,h7,j3=(k9,m4)=>k9["name"]==="send_message"&&k9["args"]["Recipient"]===m4?Nkt(k9["args"]["Message"]):null){this["sub"]=b6,this["child"]=c4,this["parent"]=d2,this["readStep"]=g7,this["row"]=h7,this["tells"]=j3,this["log"]=new Av(f4)}["log"];["calls"]=new Map;["sent"]=0;["told"]=null;["words"]=null;["spent"]={"input":0,"output":0,"cached":0};["outputSum"]=0;["contextPeak"]=0;["firstAt"]=null;["lastAt"]=null;["read"](){let a3=this["log"]["read"]();for(let b6 of a3)this["step"](b6);return a3["length"]&&this["stamp"](),a3["length"]>0}["ended"](){return this["log"]["answered"]()}["stamp"](){let a3=this["sub"];this["firstAt"]!=null&&this["lastAt"]!=null&&(a3["durationMs"]=this["lastAt"]-this["firstAt"]),(this["outputSum"]||this["contextPeak"])&&(a3["totalTokens"]=this["outputSum"]+this["contextPeak"])}["step"](b6){let c4=mQa(b6);c4!=null&&(this["firstAt"]??=c4,this["lastAt"]=c4);let d2=this["sub"];if(b6["type"]==="PLANNER_RESPONSE"){typeof b6["model"]=="string"&&b6["model"]&&(d2["model"]=b6["model"]);let f4=j3=>typeof j3=="number"&&Number["isFinite"](j3)&&j3>=0?j3:0;this["spent"]["input"]+=f4(b6["input_tokens"]),this["spent"]["output"]+=f4(b6["output_tokens"]),this["spent"]["cached"]+=f4(b6["cache_read_tokens"]),this["outputSum"]+=f4(b6["output_tokens"]),this["contextPeak"]=Math["max"](this["contextPeak"],f4(b6["input_tokens"])+f4(b6["cache_read_tokens"])+f4(b6["output_tokens"]));let g7=s2(b6["content"]??"",this["child"],b6["step_index"],this["readStep"])["trim"](),h7=this["log"]["callsOf"](b6);for(let j3 of h7){let k9=this["row"](j3);this["calls"]["set"](j3["step"]+":"+j3["index"],d2["tools"]["length"]),d2["tools"]["push"]({"id":this["child"]+":"+j3["step"]+":"+j3["index"],"name":k9["name"],"summary":k9["summary"],...k9["input"]?{"input":vre(k9["input"],rhs)}:{}}),this["told"]=this["tells"](j3,this["parent"])??this["told"]}g7&&(this["words"]=g7,d2["text"]=vre(g7,Aje)),(g7||h7["length"])&&(d2["textIsLatest"]=!!g7&&!h7["length"]);return}if(b6["type"]==="GENERIC"){let m4=this["log"]["callOf"](b6),n7=m4?this["calls"]["get"](m4["step"]+":"+m4["index"]):void 0,p2=Vwe(s2(b6["content"]??"",this["child"],b6["step_index"],this["readStep"]));n7!=null&&p2&&(d2["tools"][n7]={...d2["tools"][n7],"result":vre(p2,rhs)}),m4?.["name"]==="send_message"&&m4["args"]["Recipient"]===this["parent"]&&Isl["test"](p2)&&this["sent"]++}}["settle"](a3,b6){let c4=this["sub"];c4["status"]=a3;let d2=b6??this["told"]??this["words"];d2&&(c4["report"]=vre(d2,Aje)),delete c4["text"],delete c4["textIsLatest"]}},_sl=/\\n<truncated \\d+ bytes>(?:\\n|$)/,shs=6,Tkt=a3=>a3["step"]+":"+a3["index"],Pkt=class{constructor(a3){this["opts"]=a3,this["parentLog"]=new Av(yje["default"]["join"](a3["brain"],"logs","transcript.jsonl")),this["parentLog"]["skipToEnd"]()}["parentLog"];["subs"]=[];["byCall"]=new Map;["candidates"]=[];["asked"]=new Map;["answered"]=new Map;["timer"]=null;["onWire"](a3,b6){this["subs"]["some"](c4=>c4["sub"]["id"]===a3)||(this["candidates"]["push"]({"id":a3,"args":b6??{},"at":Date["now"]()}),this["arm"](),this["poll"]())}["onHeld"](a3,b6){let c4=Tkt(b6);this["byCall"]["has"](c4)||(this["asked"]["delete"](c4),this["start"](a3,b6["args"],c4),this["arm"]())}["poll"](){let a3=false,b6=new Set;try{for(let c4 of this["parentLog"]["read"]())a3=true,this["parentStep"](c4,b6);for(let d2 of this["subs"])d2["fold"]?.["read"]()&&(a3=true,b6["add"](d2))}catch{}for(let f4 of this["subs"])this["settle"](f4)&&b6["add"](f4);for(let g7 of b6)this["emitSub"](g7);return a3}["alive"](){let a3=Date["now"]();return this["subs"]["some"](b6=>b6["sub"]["status"]==="running")||this["candidates"]["some"](b6=>a3-b6["at"]<bsl)}["leaveRunning"](){this["stop"]();let a3=[];for(let b6 of this["subs"])b6["sub"]["status"]==="running"&&(a3["push"](b6["sub"]["id"]),b6["sub"]["status"]="done",b6["sub"]["report"]="(still running in the background)",delete b6["sub"]["text"],delete b6["sub"]["textIsLatest"],this["emitSub"](b6));return a3}["stop"](){this["timer"]&&clearInterval(this["timer"]),this["timer"]=null}["arm"](){this["timer"]||(this["timer"]=setInterval(()=>this["poll"](),Asl),this["timer"]["unref"]?.())}["start"](a3,b6,c4){let d2={"sub":{...Mkt(a3,b6),"startedAt":Date["now"]()},"key":c4,"fold":null,"heard":0,"report":null,"endedAt":null,"closed":false};this["subs"]["push"](d2),this["byCall"]["set"](c4,d2);let f4=this["answered"]["get"](c4);return this["answered"]["delete"](c4),f4&&this["bind"](d2,f4["child"],f4["failure"]),this["emitSub"](d2),d2}["bind"](a3,b6,c4){if(!b6){a3["closed"]=true,a3["sub"]["status"]="failed",c4&&(a3["sub"]["report"]=vre(c4,Aje));return}a3["fold"]=new Sre(a3["sub"],b6,this["opts"]["parent"],ahs(b6,this["opts"]["home"],false),this["opts"]["readStep"],this["opts"]["row"])}["parentStep"](b6,c4){let d2=b6["content"]??"";if(b6["type"]==="PLANNER_RESPONSE"){for(let f4 of this["parentLog"]["callsOf"](b6)){if(f4["name"]!==kre)continue;let g7=Tkt(f4);if(this["byCall"]["has"](g7))continue;let h7=this["candidates"]["findIndex"](k9=>ihs(k9["args"],f4["args"]));if(h7<0){this["asked"]["set"](g7,f4);continue}let[j3]=this["candidates"]["splice"](h7,1);this["start"](j3["id"],j3["args"],g7)}for(let[k9,m4]of this["asked"]){let n7=this["candidates"]["findIndex"](q3=>ihs(q3["args"],m4["args"]));if(n7<0)continue;let[p2]=this["candidates"]["splice"](n7,1);this["asked"]["delete"](k9),this["start"](p2["id"],p2["args"],k9)}return}if(b6["type"]==="GENERIC"){let q3=this["parentLog"]["callOf"](b6);if(!q3)return;if(q3["name"]===kre){let u2=CEp(d2),v9=u2?null:Vwe(d2)||"invoke_subagent failed",w6=this["byCall"]["get"](Tkt(q3));if(!w6){this["answered"]["set"](Tkt(q3),{"child":u2,"failure":v9});return}this["bind"](w6,u2,v9),c4["add"](w6);return}if(q3["name"]==="manage_subagents"&&String(q3["args"]["Action"]??"")["toLowerCase"]()==="kill"&&b6["status"]!=="ERROR"){let x4=Array["isArray"](q3["args"]["ConversationIds"])?q3["args"]["ConversationIds"]["map"](String):[];for(let y7 of this["subs"])!y7["fold"]||!x4["includes"](y7["fold"]["child"])||y7["sub"]["status"]!=="running"||(y7["closed"]=true,y7["fold"]["settle"]("done",y7["report"]??Vwe(d2)),c4["add"](y7))}return}if(b6["type"]==="SYSTEM_MESSAGE"){if(Csl["test"](d2)){for(let z3 of this["subs"])z3["sub"]["status"]==="running"&&(z3["closed"]=true,z3["fold"]?z3["fold"]["settle"]("done",z3["report"]):z3["sub"]["status"]="done",c4["add"](z3));return}for(let A7 of sAn(s2(d2,this["opts"]["parent"],b6["step_index"],this["opts"]["readStep"]))){let B3=this["subs"]["find"](D3=>D3["fold"]?.["child"]===A7["from"]);B3&&(B3["heard"]++,A7["text"]&&(B3["report"]=A7["text"]),c4["add"](B3))}}}["settle"](a3){let b6=a3["fold"];return a3["closed"]||!b6?false:b6["ended"]()?(a3["endedAt"]??=Date["now"](),a3["sub"]["status"]!=="running"||a3["heard"]<b6["sent"]&&Date["now"]()-a3["endedAt"]<wsl?false:(b6["settle"]("done",a3["report"]),true)):(a3["endedAt"]=null,a3["sub"]["status"]==="running"?false:(a3["sub"]["status"]="running",delete a3["sub"]["report"],true))}["emitSub"](a3){this["opts"]["emit"]({"type":"subagent","subagent":{...a3["sub"],"tools":[...a3["sub"]["tools"]]}})}}});',
    'var C5l="1.5.9",E5l="1.5.13",_0c={"claude":[{"name":"compact"}],"antigravity":[{"name":"compact","description":"Compact the conversation context","minVersion":C5l},{"name":"swarm","description":"Split the work across several agents that hand off on a shared board. Uses a lot of quota","minVersion":E5l}]};',
    'function l7s(){return[]}function a7s(a3,b6){return(_0c[a3]??[])["map"](c4=>!c4["minVersion"]||b6==="1.5.21"?c4:{...c4,"unavailable":{"agent":a3,"needsVersion":c4["minVersion"],"installedVersion":b6}})}function h7s(){return[]}async function Fie(){return "1.5.21"}',
    'function at(a3){let[agent,sessionId]=a3.split(":");return{agent,sessionId}}',
    'var nrt=_wrapMod({homedir:()=>mockHome});',
    'function Pki(){return[{"id":"claude-tool"}]}function pSi(){return"claude-report"}',
    'class BaseRunner{["onNotification"](){}}',
    'class AgyRunner extends BaseRunner{["records"]=new Map;["failures"]=new Map;["speaking"]=[];["readTaken"](){}["flushBoardLine"](){}["reportCalls"](){}["answerMcp"](){}["closeRow"](){}["onNotification"](b6,e2,g7,j3,k9){let m4=b6==="session/update"?e2?.["update"]??e2:null,n7=this["records"]["get"](g7);n7&&this["readTaken"](g7,n7,k9),n7&&m4?.["sessionUpdate"]==="usage_update"&&typeof m4["used"]=="number"&&(n7["agyUsed"]=true),n7&&(m4?.["sessionUpdate"]==="agent_message_chunk"||m4?.["sessionUpdate"]==="agent_thought_chunk"||m4?.["sessionUpdate"]==="tool_call")&&(n7["wireAt"]=Date["now"]());let q3=n7?.["held"];if(m4?.["sessionUpdate"]==="user_message_chunk"&&(q3&&Object["assign"](q3,{"words":"","thought":"","rows":[]}),n7&&!n7["echoed"]&&(n7["echoed"]=true,n7["wireIds"]["length"]=0,n7["mcp"]["resetWire"]()),g7["text"]&&!g7["steered"]&&!g7["text"]["endsWith"]("\\n")&&super["onNotification"](b6,{"update":{"sessionUpdate":"agent_message_chunk","content":{"type":"text","text":"\\n\\n"}}},g7,j3,k9)),q3&&(m4?.["sessionUpdate"]==="agent_message_chunk"||m4?.["sessionUpdate"]==="agent_thought_chunk")){let w6=m4["sessionUpdate"]==="agent_message_chunk"?"words":"thought";if(q3[w6]){let x4=lc(m4["content"]),{owed:y7,show:z3}=N7r(q3[w6],x4);if(q3[w6]=y7,!z3)return;z3!==x4&&(m4={...m4,"content":{"type":"text","text":z3}},e2={"update":m4})}}if(q3&&(m4?.["sessionUpdate"]==="tool_call"||m4?.["sessionUpdate"]==="tool_call_update")&&typeof m4["toolCallId"]=="string"){let A7=!g7["toolIdentity"]?.["has"](m4["toolCallId"])&&m4["sessionUpdate"]==="tool_call"?q3["rows"]["findIndex"](D3=>D3["name"]===(m4["name"]??"")):-1;A7>=0&&q3["alias"]["set"](m4["toolCallId"],q3["rows"]["splice"](0,A7+1)[A7]["id"]);let B3=q3["alias"]["get"](m4["toolCallId"]);if(B3){if((m4["status"]==="completed"||m4["status"]==="failed")&&g7["backgroundTasks"]?.["delete"](B3),!g7["toolIdentity"]?.["has"](B3))return;m4={...m4,"toolCallId":B3},e2={"update":m4}}}if(n7&&(m4?.["sessionUpdate"]==="tool_call"||m4?.["sessionUpdate"]==="tool_call_update")&&typeof m4["toolCallId"]=="string"&&typeof m4["name"]=="string"&&n7["edits"]["note"](m4["toolCallId"],m4["name"],m4["rawInput"]??m4["args"]),m4?.["sessionUpdate"]==="tool_call"&&n7&&typeof m4["toolCallId"]=="string"&&!g7["toolIdentity"]?.["has"](m4["toolCallId"])&&(n7["wireIds"]["push"](m4["toolCallId"]),typeof m4["name"]=="string"&&n7["mcp"]["noteWire"](m4["toolCallId"],m4["name"],m4["rawInput"]??m4["args"]),m4["name"]===kre&&n7["subs"]["onWire"](m4["toolCallId"],m4["rawInput"]??m4["args"]),m4["name"]==="swarm"&&n7["swarm"]["arm"]()),m4?.["sessionUpdate"]==="agent_message_chunk"){let D3=this["failures"]["get"](g7);if(uXr["test"](lc(m4["content"]))){this["failures"]["set"](g7,m4);return}D3&&(this["failures"]["delete"](g7),super["onNotification"](b6,{"update":D3},g7,j3,k9))}if(n7&&m4?.["sessionUpdate"]==="agent_message_chunk"){let E4=lc(m4["content"]),F3=n7["boardLine"]["push"](E4);if(!F3)return;F3!==E4&&(e2={"update":{...m4,"content":{"type":"text","text":F3}}})}else n7&&(m4?.["sessionUpdate"]==="tool_call"||m4?.["sessionUpdate"]==="agent_thought_chunk")&&this["flushBoardLine"](g7,n7,k9);this["speaking"]=n7?.["servers"]??[],super["onNotification"](b6,e2,g7,j3,k9),m4?.["sessionUpdate"]==="tool_call"&&n7&&(this["reportCalls"](g7,n7,k9),this["answerMcp"](g7,n7,k9));let v9=m4?.["toolCallId"];if(m4?.["sessionUpdate"]==="tool_call_update"&&n7&&typeof v9=="string"&&n7["mcp"]["isMcp"](v9)&&(m4["status"]==="completed"||m4["status"]==="failed")&&!lc(m4["content"])["trim"]()&&m4["rawOutput"]==null&&(n7["mcpOwed"]["add"](v9),this["answerMcp"](g7,n7,k9)),m4?.["sessionUpdate"]==="tool_call_update"&&n7&&typeof v9=="string"){let G3=n7["edits"]["ended"](v9,m4["status"],m4["content"]);G3&&this["closeRow"](v9,"done",G3,g7,k9)}m4?.["sessionUpdate"]==="tool_call_update"&&(m4["status"]==="completed"||m4["status"]==="failed")&&g7["backgroundTasks"]?.["delete"](m4["toolCallId"])}}',
    'class Host{["resolveManagedWorkdir"](w){return w}["fileAccessRoots"](){return[]}async["listSkillsSoon"](){return[]}async["nativeIdForSession"](k){return at(k).sessionId}async["nativeWorkdirForSession"](){return mockHome}async["getCommands"](b6,c4,d2=true){let f4=new Set,g7=[];for(let h7 of l7s(b6))f4["has"](h7["name"])||(f4["add"](h7["name"]),g7["push"](h7));for(let j3 of a7s(b6,await Fie(b6)))f4["has"](j3["name"])||(f4["add"](j3["name"]),g7["push"]({"name":j3["name"],"description":j3["description"],"source":"builtin",...j3["unavailable"]?{"unavailable":j3["unavailable"]}:{}}));for(let k9 of h7s(b6,this["resolveManagedWorkdir"](c4),void 0,d2?void 0:m4=>Tl(this["fileAccessRoots"](),m4)))f4["has"](k9["name"])||(f4["add"](k9["name"]),g7["push"](k9));for(let m4 of await this["listSkillsSoon"](void 0,c4,d2))f4["has"](m4["name"])||(f4["add"](m4["name"]),g7["push"]({"name":m4["name"],"description":m4["description"]??m4["label"]??void 0,"source":"skill","scope":m4["scope"],"store":m4["source"]}));return g7}async["readSubAgentTrail"](a3,b6){let{agent:c4}=at(a3);return c4!=="claude"?null:Pki(await this["nativeWorkdirForSession"](a3),await this["nativeIdForSession"](a3),b6)}async["readSubAgentReport"](a3,b6){let{agent:c4}=at(a3);return c4!=="claude"?null:pSi(await this["nativeIdForSession"](a3),await this["nativeWorkdirForSession"](a3),nrt["default"]["homedir"](),b6)}}',
    'var Ti=C(()=>{}),Lkt=C(()=>{}),Ekt=C(()=>{}),ne=C(()=>{}),Zw=C(()=>{}),sA=C(()=>{}),p0=C(()=>{});',
    'function Wj(a2){return{"name":a2["name"],"summary":a2["name"],"input":a2["rawInput"]||{}}}',
    'function Svt(){return{"toolInput":(_b,inp)=>JSON["stringify"](inp||{})}}',
    'function zSi(a2){let b2=Wj({"name":a2["name"]||"tool","rawInput":a2["args"]},null)??{"name":a2["name"],"summary":a2["name"],"input":{}};return{"name":b2["name"],"summary":b2["summary"],"input":wsr(b2,b2["input"])}}',
    'function a0(a2,b2){a2["subAgents"]["set"](b2["id"],b2)}',
    'function ParseStep(aS,aT,aV,x,q10,v2,W){let aU=x["content"]??"";let bf=x["status"]==="ERROR"?null:CEp(aU),bg=lhs(aT,aV,bf,q10,v2,bf?null:Vwe(aU)["trim"]()||null,KSi,zSi);a0(aS,bg),bf&&W["set"](bf,{"draft":aS,"sub":bg});return bg}',
    'var kHt,sRc,iRc,oRc,aRc,lRc,cRc,wsr,KSi,uRc,hRc,YSi=C(()=>{"use strict";kHt=_(require("node:path"),1),Ti(),Bkt(),Lkt(),bre(),Ekt(),ne(),Zw(),sA(),p0(),sRc=/^[A-Za-z0-9][A-Za-z0-9-]*$/,iRc=/<USER_REQUEST>\\n?([\\s\\S]*?)\\n?<\\/USER_REQUEST>/,oRc=/\\n?\\[(?:The image above is also on disk at|Attached image \\u2014 open it with view_file to see it): [^\\]\\n]+\\]/g,aRc=/running as a background task with task id: (\\S+)/,lRc=4e3,cRc=200,wsr=Svt(()=>[])["toolInput"],KSi=()=>null,uRc=(a2,b2)=>"agy-"+a2+"-"+b2,hRc=a2=>a2["created_at"]&&Date["parse"](a2["created_at"])||0});',
    'var VFi=_wrapMod({homedir:()=>mockHome}),ELc=128*1024,xLc=new Set(["toolSummary","toolAction"]),tPe={"input":null,"result":null},_Lc=/^agy-(?:held-)?(\\d+)-(\\d+)$/;',
    'function YJn(a2,b2){let g2=Object["fromEntries"](Object["entries"](a2["args"])["filter"](([h6])=>!xLc["has"](h6)));return{"input":Object["keys"](g2)["length"]?JSON["stringify"](g2,null,2):null,"result":b2?b2["content"]:null}}',
    'function TLc(b2,c2,d2,f6){if(!b2)return tPe;let g2=wv(b2,f6),h6=new Av(g2+"/logs/transcript.jsonl"),j7=h6["read"]();if(!h6["known"])return tPe;let k10=null;for(let m2 of j7)if(!k10&&m2["type"]==="PLANNER_RESPONSE"&&m2["step_index"]===c2)k10=h6["callsOf"](m2)[d2]??null;else{if(k10&&m2["type"]==="GENERIC"&&h6["callOf"](m2)===k10)return YJn(k10,m2)}return k10?YJn(k10,null):tPe}',
    'function yFi(b2,j7,k10,q10=VFi["default"]["homedir"]()){let v2=_Lc["exec"](j7);if(v2)return TLc(b2,Number(v2[1]),Number(v2[2]),q10);let x4=k10["findIndex"](K3=>K3["id"]===j7),z3=k10[x4],A7=z3?/^mcp__(.+?)__/["exec"](z3["name"])?.[1]:void 0;if(!z3||!A7||!b2)return tPe;let B3=K3=>K3["name"]===z3["name"]&&K3["summary"]===z3["summary"],D3=k10["slice"](0,x4)["filter"](B3)["length"],E4=wv(b2,q10),F3=new Av(E4+"/logs/transcript.jsonl"),G3=F3["read"]();if(!F3["known"])return tPe;let H3=new Map,I9=[];for(let K3 of G3)if(K3["type"]==="PLANNER_RESPONSE")for(let L4 of F3["callsOf"](K3)){let N3=i2({"name":L4["name"],"rawInput":L4["args"]},null,[A7]);N3&&N3["name"]===z3["name"]&&N3["summary"]===z3["summary"]&&I9["push"](L4)}else{if(K3["type"]==="GENERIC"){let O3=F3["callOf"](K3);O3&&H3["set"](O3,K3)}}let J3=I9[D3];return J3?YJn(J3,H3["get"](J3)??null,b2,E4,q10):tPe}',
  ].join('\n');
}

test('0.0.875/0.0.877 Antigravity Boost detects dual-root Ops+wv helper, reads both antigravity-cli and desktop antigravity roots on cold start, and fails closed on drift', async t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'mira-877-agy-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));

  const src = buildAntigravity877Fixture();
  const det = agyBoost.detectAntigravityBoostBackend(src);
  assert.equal(det.compatible, true);
  assert.equal(det.supported, true);
  assert.equal(det.metadata.brainHelper, 'wv');
  assert.equal(det.metadata.sqliteStepFactory, 'vkt');
  assert.equal(det.metadata.pniInit, 'YSi');

  const patched = agyBoost.patchAntigravityBoostBackend(src);
  checkSyntax(patched.source, 'commonjs');

  // Seed one conversation under .gemini/antigravity-cli and another under .gemini/antigravity (desktop fallback)
  const seedPair = (subdir, rootConv, childConv, label) => {
    const brainDir = conv => path.join(home, '.gemini', subdir, 'brain', conv, '.system_generated');
    fs.mkdirSync(path.join(brainDir(rootConv), 'subagents'), { recursive: true });
    fs.writeFileSync(path.join(brainDir(rootConv), 'subagents', `${childConv}.json`), JSON.stringify({ spawnStepIndex: 1 }));
    fs.mkdirSync(path.join(brainDir(childConv), 'messages'), { recursive: true });
    fs.writeFileSync(path.join(brainDir(childConv), 'messages', '001.json'), JSON.stringify({
      sender: rootConv, timestamp: '2026-12-07T06:00:00Z', content: `Brief (${label})`,
    }));
    fs.mkdirSync(path.join(brainDir(childConv), 'logs'), { recursive: true });
    fs.writeFileSync(
      path.join(brainDir(childConv), 'logs', 'transcript.jsonl'),
      [
        JSON.stringify({ step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-07T06:00:00Z', content: 'Inspecting', tool_calls: [{ name: 'read_file', args: { Path: `/tmp/${label}.txt` } }] }),
        JSON.stringify({ step_index: 2, type: 'GENERIC', status: 'DONE', created_at: '2026-12-07T06:00:01Z', content: `output-${label}` }),
        JSON.stringify({ step_index: 3, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-07T06:00:02Z', content: `Report (${label})` }),
      ].join('\n') + '\n'
    );
  };

  seedPair('antigravity-cli', 'cli-root-877', 'cli-child-877', 'cli');
  seedPair('antigravity', 'desk-root-877', 'desk-child-877', 'desktop');

  const g = {
    require, console, Object, Array, String, Number, Boolean, Math, JSON, Error, TypeError,
    Promise, Set, Map, WeakMap, WeakSet, Date, RegExp, Buffer, process,
    setTimeout, clearTimeout, setInterval, clearInterval,
    mockHome: home,
    uXr: /^\n\u26A0 ([^\n]+)\n$/,
    lc: v => (typeof v === 'string' ? v : v?.text || ''),
    N7r: (a, b) => ({ owed: '', show: b }),
    i2: () => null,
    Va: () => null,
    Tl: () => true,
  };
  g.globalThis = g;
  const ctx = vm.createContext(g);
  vm.runInContext(`${patched.source}\nglobalThis.__Host = Host; globalThis.__yFi = yFi;`, ctx);
  const host = new ctx.__Host();

  for (const [rootConv, childConv, label] of [
    ['cli-root-877', 'cli-child-877', 'cli'],
    ['desk-root-877', 'desk-child-877', 'desktop'],
  ]) {
    const trail = await host.readSubAgentTrail(`antigravity:${rootConv}`, `agy-sub:${childConv}`);
    assert.ok(Array.isArray(trail) && trail.length === 1, `${label} trail must load on cold start`);
    assert.equal(trail[0].name, 'read_file');
    assert.equal(trail[0].result, `output-${label}`);

    const report = await host.readSubAgentReport(`antigravity:${rootConv}`, `agy-sub:${childConv}`);
    assert.equal(report, `Report (${label})`);

    const detail = ctx.__yFi(rootConv, `agy-sub:${childConv}`, [], home);
    assert.equal(JSON.parse(detail.input).prompt, `Brief (${label})`);
  }

  // Fail-closed: if Ops is no longer an antigravity-cli + antigravity root resolver, reject
  const badRootFn = src.replace('".gemini","antigravity")', '".gemini","other-dir")');
  assert.throws(
    () => agyBoost.detectAntigravityBoostBackend(badRootFn),
    err => err.code === 'antigravity-boost-structure-mismatch'
  );

  // Fail-closed: swapped argument order Ops(b2, a2) must be rejected
  const swappedArgs = src.replace('Ops(a2,b2),"brain",a2', 'Ops(b2,a2),"brain",a2');
  assert.throws(
    () => agyBoost.detectAntigravityBoostBackend(swappedArgs),
    err => err.code === 'antigravity-boost-structure-mismatch'
  );
});

test('0.0.877 Antigravity native status watch fixes stopped Desktop sessions, WAL cache, and tail statuses (fail-closed)', t => {
  const { DatabaseSync } = require('node:sqlite');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mira-877-native-watch-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const workdir = path.join(tmp, 'proj');
  const cliRoot = path.join(tmp, '.gemini', 'antigravity-cli');
  const deskRoot = path.join(tmp, '.gemini', 'antigravity');
  fs.mkdirSync(workdir, { recursive: true });
  fs.mkdirSync(cliRoot, { recursive: true });
  fs.mkdirSync(deskRoot, { recursive: true });

  const nativeWatchFixture = [
    buildAntigravity877Fixture(),
    'const { DatabaseSync: __DbSync } = require("node:sqlite");',
    'var bv = { default: path };',
    'function $kt(h) { return h || mockHome; }',
    'function iwe() {}',
    'function bR(p) { return p; }',
    'function Zsl(p) { return p; }',
    'function a_n(store, home) { return store === "cli" ? path.join(home, ".gemini", "antigravity-cli") : path.join(home, ".gemini", "antigravity"); }',
    'function Rhs(store, id, home) { return path.join(a_n(store, home), "conversations", id + ".db"); }',
    'function AR(p) { return Df["default"]["existsSync"](p); }',
    'function nil(id, store, home) { const f = path.join(a_n(store, home), "brain", id, ".system_generated", "logs", "transcript.jsonl"); try { return { file: f, stat: Df["default"]["statSync"](f) }; } catch { return { file: f, stat: null }; } }',
    'function mi(p) { try { return Df["default"]["statSync"](p); } catch { return null; } }',
    'function Qh(fn) { return fn(); }',
    'function Ip(c) { return \'"\' + c + \'"\'; }',
    'function Va(dbPath, fn) { const db = new __DbSync(dbPath, { readOnly: true }); try { return fn(db); } finally { db.close(); } }',
    'function rh(db, tbl) { return new Set(db.prepare("PRAGMA table_info(" + tbl + ")").all().map(r => r.name)); }',
    'var Xsl = ["conversation_id","title","preview","step_count","workspace_uris","parent_conversation_id","nesting_depth","status","not_fully_idle","last_modified_time","last_user_input_time"];',
    'function vje(v) { return v == null ? "" : String(v); }',
    'function ril(v) { const s = vje(v).trim(); return s || null; }',
    'function s_n(v, n) { return vje(v).slice(0, n) || null; }',
    'function r_n(v) { return Number(v) || 0; }',
    'function Qkt(v) { if (typeof v === "number") return v; const p = Date.parse(v || ""); return Number.isFinite(p) ? p : 0; }',
    'function iil(v) { try { return JSON.parse(v)[0] || null; } catch { return null; } }',
    'var kje = /^[A-Za-z0-9-]+$/;',
    'var n_n = new Map(), zsl = new Map(), Vsl = new Map(), til = ["cli", "desktop"], Qu = 10 * 6e4;',
    'var Ths = [65536], Wsl = 65536, Chs = /\\s+\\(([^)]+)\\)$/;',
    'function Rl(_cache, _f, _s, fn) { return fn(); }',
    'function Dd(file, _stat, off, len) { const fd = Df["default"]["openSync"](file, "r"); try { const buf = Buffer.alloc(len); Df["default"]["readSync"](fd, buf, 0, len, off); return buf.toString("utf8"); } finally { Df["default"]["closeSync"](fd); } }',
    'function oil(a2){return Qh(()=>{let b2=mi(a2);if(!b2?.["isFile"]())return{"exists":false,"signature":"-|-"};let c2=mi(a2+"-wal");return{"exists":true,"signature":b2["mtimeMs"]+":"+b2["size"]+"|"+(c2&&c2["size"]>0?c2["mtimeMs"]+":"+c2["size"]:"-")}})}',
    'function ail(a2,b2){return a2["map"](c2=>b2["has"](c2)?Ip(c2):"NULL AS "+Ip(c2))["join"](", ")}',
    'function lil(b2,f2,g2){let h2=Va(b2,m2=>{if(!m2["prepare"]("SELECT name FROM sqlite_master WHERE type = \'table\' AND name = \'conversation_summaries\'")["all"]()["length"])return[];let p2=rh(m2,"conversation_summaries");return p2["has"]("conversation_id")?m2["prepare"]("SELECT "+ail(Xsl,p2)+\' FROM "conversation_summaries"\')["all"]():[]}),j8=new Map,k2=new Map;for(let m2 of h2){let p2=vje(m2["conversation_id"])["trim"]();if(!p2||!kje["test"](p2))continue;let q10=iil(m2["workspace_uris"]),v2={"id":p2,"store":g2,"title":ril(m2["title"]),"preview":s_n(vje(m2["preview"]),200),"stepCount":r_n(m2["step_count"]),"cwd":q10,"parentId":vje(m2["parent_conversation_id"])["trim"]()||null,"nestingDepth":r_n(m2["nesting_depth"]),"status":vje(m2["status"])["trim"](),"notFullyIdle":!!r_n(m2["not_fully_idle"]),"updatedMs":Qkt(m2["last_modified_time"]),"promptedMs":Qkt(m2["last_user_input_time"])};if(j8["set"](p2,v2),!v2["parentId"]&&v2["nestingDepth"]===0&&v2["stepCount"]>0&&q10){let w2=Zsl(q10),x6=k2["get"](w2);x6||k2["set"](w2,x6=[]),x6["push"](v2)}}for(let y10 of k2["values"]())y10["sort"]((z3,A2)=>A2["updatedMs"]-z3["updatedMs"]||(z3["id"]<A2["id"]?1:-1));return{"signature":f2,"byId":j8,"byWorkdir":k2}}',
    'function i_n(b2,c2="cli"){let d2=bv["default"]["join"](a_n(c2,b2),"conversation_summaries.db"),{exists:f2,signature:g2}=oil(d2);if(!f2)return n_n["delete"](d2),null;let h2=n_n["get"](d2);if(h2&&h2["signature"]===g2)return h2;try{let j8=lil(d2,g2,c2);return j8?(n_n["set"](d2,j8),j8):h2??null}catch{return h2??null}}',
    'function o_n(a2){let b2=a2["trim"]();if(!b2||b2[0]!=="{")return null;try{return JSON["parse"](b2)}catch{return null}}',
    'function Bhs(a2){if(a2["type"]==="PLANNER_RESPONSE"){if(a2["status"]==="CANCELED")return"idle";let b2=Array["isArray"](a2["tool_calls"])&&a2["tool_calls"]["length"]>0;return a2["status"]==="DONE"&&!b2?"idle":"running"}return a2["type"]==="USER_INPUT"||a2["type"]==="GENERIC"||a2["type"]==="SYSTEM_MESSAGE"?"running":null}',
    'function cil(a2){let b2=a2?.["trim"]();if(!b2)return{"model":null,"effort":null};let c2=Chs["exec"](b2)?.[1]??null;return{"model":b2["replace"](Chs,""),"effort":c2}}',
    'function dil(a2,b2){return Rl(zsl,a2,b2,()=>{let g2=null,j8=null;try{let w2=Dd(a2,b2,0,Math["min"](Wsl,b2["size"]));for(let x6 of w2["split"]("\\n")){let y10=o_n(x6);if(y10){if(!g2&&typeof y10["created_at"]=="string"){let z3=Qkt(y10["created_at"]);z3>0&&(g2=new Date(z3)["toISOString"]())}if(y10["type"]==="USER_INPUT"){let A2=Qkt(y10["created_at"]);A2>0&&(g2=new Date(A2)["toISOString"]()),j8=s_n(y10["content"],200);break}}}}catch{}let k2=null,m2=null,q10=null,v2=null;for(let B2 of Ths){let D2=Math["min"](B2,b2["size"]),E2;try{E2=Dd(a2,b2,b2["size"]-D2,D2)}catch{break}let F10=E2["split"]("\\n");for(let G8=F10["length"]-1;G8>=0;G8--){let H8=o_n(F10[G8]);if(H8){if(v2===null&&(v2=Bhs(H8)),!m2&&H8["type"]==="PLANNER_RESPONSE"&&H8["model"]){let I2=cil(H8["model"]);m2=I2["model"],q10=I2["effort"]}if(!k2&&(H8["type"]==="PLANNER_RESPONSE"||H8["type"]==="USER_INPUT")&&(k2=s_n(H8["content"],200)),v2!==null&&m2&&k2)break}}if(v2!==null&&m2||D2>=b2["size"])break}return{"createdAt":g2,"openingText":j8,"preview":k2,"model":m2,"effort":q10,"tailState":v2}})}',
    'function Ehs(a2){return a2>0?new Date(a2)["toISOString"]():null}',
    'function tbe(b2,g2={}){let j8=$kt(g2["home"]);iwe(j8);let k2=bR(b2),m2=new Set,q10=[];for(let y10 of til)for(let z3 of i_n(j8,y10)?.["byWorkdir"]["get"](k2)??[])m2["has"](z3["id"])||(m2["add"](z3["id"]),q10["push"](z3));if(!q10["length"])return[];q10["sort"]((A2,B2)=>B2["updatedMs"]-A2["updatedMs"]||(A2["id"]<B2["id"]?1:-1));let v2=g2["limit"]&&g2["limit"]>0?Math["max"](g2["limit"]*2,g2["limit"]+24):q10["length"],w2=[];for(let A2 of q10){if(w2["length"]>=v2)break;if(!AR(Rhs(A2["store"],A2["id"],j8)))continue;let B2=nil(A2["id"],A2["store"],j8),D2=B2?.["file"]??null,E2=B2?.["stat"]??null,F10=A2["status"]==="CASCADE_RUN_STATUS_RUNNING"||A2["notFullyIdle"];if(!E2&&!F10)continue;let G8=Math["max"](A2["updatedMs"],E2?.["mtimeMs"]??0);G8<=0||w2["push"]({"meta":A2,"trFile":D2,"trStat":E2,"updatedMs":G8})}w2["sort"]((H8,I2)=>I2["updatedMs"]-H8["updatedMs"]||(H8["meta"]["id"]<I2["meta"]["id"]?1:-1)),g2["limit"]&&g2["limit"]>0&&(w2["length"]=Math["min"](w2["length"],g2["limit"]));let x6=Date["now"]();return w2["map"](({meta:H8,trFile:I2,trStat:J10,updatedMs:K3})=>{let L10=I2&&J10?dil(I2,J10):null,M2=H8["status"]==="CASCADE_RUN_STATUS_RUNNING"||H8["notFullyIdle"],N2=false,P2="transcript",Q10;L10&&J10?L10["tailState"]==="running"?x6-J10["mtimeMs"]<Qu?(N2=true,Q10=J10["mtimeMs"]+Qu):P2="mtime":L10["tailState"]===null&&M2&&x6-K3<Qu&&(N2=true,Q10=K3+Qu):M2&&x6-K3<Qu&&(N2=true,Q10=K3+Qu);let R2=L10?.["openingText"]??H8["preview"]??H8["title"]??null;return{"sessionId":H8["id"],"title":H8["title"]??R2,"openingText":R2,"preview":L10?.["preview"]??H8["preview"]??H8["title"]??null,"cwd":H8["cwd"],"model":L10?.["model"]??null,"effort":L10?.["effort"]??null,"createdAt":L10?.["createdAt"]??Ehs(H8["promptedMs"]||H8["updatedMs"]),"updatedAt":Ehs(K3),"running":N2,"runSource":P2,...Q10!==void 0?{"staleAt":Q10}:{},"messageCount":null}})}',
    'bre();',
  ].join('\n');

  const det = agyBoost.detectAntigravityBoostBackend(nativeWatchFixture);
  assert.ok(det.metadata.nativeStatus, '0.0.877 native status watch must be detected');
  const patched = agyBoost.patchAntigravityBoostBackend(nativeWatchFixture);
  checkSyntax(patched.source, 'commonjs');

  // Prepare Desktop WAL conversation_summaries.db + transcript files
  const summaryDbPath = path.join(deskRoot, 'conversation_summaries.db');
  const writerDb = new DatabaseSync(summaryDbPath);
  writerDb.exec('PRAGMA journal_mode = WAL;');
  writerDb.exec('CREATE TABLE conversation_summaries (conversation_id TEXT PRIMARY KEY, title TEXT, preview TEXT, step_count INTEGER, workspace_uris TEXT, parent_conversation_id TEXT, nesting_depth INTEGER, status TEXT, not_fully_idle INTEGER, last_modified_time INTEGER, last_user_input_time INTEGER);');

  const writeSessionFiles = (id, tailJsonl) => {
    fs.mkdirSync(path.join(deskRoot, 'conversations'), { recursive: true });
    fs.writeFileSync(path.join(deskRoot, 'conversations', `${id}.db`), '');
    const logDir = path.join(deskRoot, 'brain', id, '.system_generated', 'logs');
    fs.mkdirSync(logDir, { recursive: true });
    const logPath = path.join(logDir, 'transcript.jsonl');
    fs.writeFileSync(logPath, tailJsonl.map(x => JSON.stringify(x)).join('\n') + '\n');
    return logPath;
  };

  const now = Date.now();
  const sIdleTail = 'desk-idle-with-tool-tail';
  const sActive = 'desk-genuinely-running';
  const sCancelled = 'desk-cancelled-tail';
  const sErrMsg = 'desk-error-message-tail';

  writeSessionFiles(sIdleTail, [
    { type: 'USER_INPUT', created_at: new Date(now - 2000).toISOString(), content: 'hi' },
    { type: 'PLANNER_RESPONSE', status: 'DONE', tool_calls: [{ name: 'run_command' }], content: 'finished' },
  ]);
  writeSessionFiles(sActive, [
    { type: 'USER_INPUT', created_at: new Date(now - 2000).toISOString(), content: 'working' },
    { type: 'PLANNER_RESPONSE', status: 'DONE', tool_calls: [{ name: 'run_command' }], content: 'running' },
  ]);
  writeSessionFiles(sCancelled, [
    { type: 'USER_INPUT', created_at: new Date(now - 2000).toISOString(), content: 'stop' },
    { type: 'PLANNER_RESPONSE', status: 'CANCELLED', content: 'stopped' },
  ]);
  writeSessionFiles(sErrMsg, [
    { type: 'USER_INPUT', created_at: new Date(now - 2000).toISOString(), content: 'fail' },
    { type: 'ERROR_MESSAGE', content: 'boom' },
  ]);

  const upsert = writerDb.prepare(
    'INSERT OR REPLACE INTO conversation_summaries VALUES (?,?,?,?,?,?,?,?,?,?,?)'
  );
  const wsUri = JSON.stringify([workdir]);
  upsert.run(sIdleTail, 'Stopped With Tool Tail', 'done', 2, wsUri, null, 0, 'CASCADE_RUN_STATUS_RUNNING', 1, now - 500, now - 2000);
  upsert.run(sActive, 'Genuinely Running', 'working', 2, wsUri, null, 0, 'CASCADE_RUN_STATUS_RUNNING', 1, now - 500, now - 2000);
  upsert.run(sCancelled, 'Cancelled Tail', 'stopped', 2, wsUri, null, 0, 'CASCADE_RUN_STATUS_RUNNING', 0, now - 500, now - 2000);
  upsert.run(sErrMsg, 'Error Message Tail', 'err', 2, wsUri, null, 0, 'CASCADE_RUN_STATUS_RUNNING', 0, now - 500, now - 2000);

  let fakeNow = now;
  const g = {
    require,
    process,
    Buffer,
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    Date: class extends Date {
      constructor(...a) { super(...(a.length ? a : [fakeNow])); }
      static now() { return fakeNow; }
    },
    path,
    mockHome: tmp,
    uXr: /^\n\u26A0 ([^\n]+)\n$/,
    lc: v => (typeof v === 'string' ? v : v?.text || ''),
    N7r: (_a, b) => ({ owed: '', show: b }),
    i2: () => null,
    Va: () => null,
    Tl: () => true,
  };
  g.globalThis = g;
  const ctx = vm.createContext(g);
  vm.runInContext(`${patched.source}\nglobalThis.__tbe = tbe; globalThis.__Bhs = Bhs; globalThis.__i_n = i_n;`, ctx);

  // Direct tail classifier checks
  assert.equal(ctx.__Bhs({ type: 'ERROR_MESSAGE', content: 'boom' }), 'idle');
  assert.equal(ctx.__Bhs({ type: 'PLANNER_RESPONSE', status: 'CANCELLED' }), 'idle');
  assert.equal(ctx.__Bhs({ type: 'PLANNER_RESPONSE', status: 'FAILED' }), 'idle');
  assert.equal(ctx.__Bhs({ type: 'PLANNER_RESPONSE', status: 'ERROR' }), 'idle');
  assert.equal(ctx.__Bhs({ type: 'GENERIC', status: 'CANCELLED' }), 'idle');

  const list1 = Object.fromEntries(ctx.__tbe(workdir, { home: tmp }).map(x => [x.sessionId, x]));
  assert.equal(list1[sIdleTail].running, true, 'while SQLite says RUNNING, tool_calls tail is running');
  assert.equal(list1[sActive].running, true);
  assert.equal(list1[sCancelled].running, false, 'CANCELLED planner tail must be idle immediately');
  assert.equal(list1[sErrMsg].running, false, 'ERROR_MESSAGE tail must be idle immediately');

  // Capture NTFS-frozen signature BEFORE mutating SQLite WAL!
  const origOil = g.oil;
  const frozenSig = origOil(summaryDbPath);
  g.oil = p => (p === summaryDbPath ? frozenSig : origOil(p));

  // Now simulate Desktop stopping sIdleTail in WAL DB WITHOUT checkpointing and WITHOUT touching transcript mtime
  fakeNow += 100;
  upsert.run(sIdleTail, 'Stopped With Tool Tail', 'done', 2, wsUri, null, 0, 'CASCADE_RUN_STATUS_IDLE', 0, fakeNow, now - 2000);
  // Within 2000ms WAL TTL, frozen signature hits short cache and still shows previous RUNNING state
  const listCached = Object.fromEntries(ctx.__tbe(workdir, { home: tmp }).map(x => [x.sessionId, x]));
  assert.equal(listCached[sIdleTail].running, true, 'within 2000ms WAL TTL, frozen signature hits short cache');
  // Once >= 2000ms WAL TTL expires, cache MUST re-read SQLite WAL even when NTFS signature stayed identical
  fakeNow += 2000;
  const list2 = Object.fromEntries(ctx.__tbe(workdir, { home: tmp }).map(x => [x.sessionId, x]));
  assert.equal(list2[sIdleTail].running, false, 'CASCADE_RUN_STATUS_IDLE + !notFullyIdle must immediately mark stopped Desktop session idle even with PLANNER_RESPONSE tool_calls tail');
  assert.equal(list2[sActive].running, true, 'genuinely running session must stay running: true');
  writerDb.close();

  // Fail-closed: changing tbe tail check anchor throws structure-mismatch
  const driftedAnchor = nativeWatchFixture.replace('["tailState"]==="running"', '["tailState"]==="busy"');
  assert.throws(
    () => agyBoost.detectAntigravityBoostBackend(driftedAnchor),
    err => err.code === 'antigravity-boost-structure-mismatch'
  );
  // Fail-closed: altering Bhs/tbe semantics without breaking regex throws unverified-structure
  const driftedFingerprint = nativeWatchFixture.replace('return a2["type"]==="USER_INPUT"', 'a2["_x"]=1;return a2["type"]==="USER_INPUT"');
  assert.throws(
    () => agyBoost.detectAntigravityBoostBackend(driftedFingerprint),
    err => err.code === 'antigravity-boost-unverified-structure'
  );
});

test('0.0.877 bundled-manager detects ABI 266, kit 4.8.10, and verifies Mira.exe fuse', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mira-877-bundled-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const resDir = path.join(tmp, 'AppData', 'Local', 'Programs', 'Mira', 'resources');
  fs.mkdirSync(resDir, { recursive: true });
  fs.writeFileSync(path.join(resDir, 'app.asar'), makeFakeAsar('0.0.877', 266));
  fs.writeFileSync(path.join(resDir, 'server-main.cjs'), '// 0.0.877');
  fs.writeFileSync(path.join(path.dirname(resDir), 'Mira.exe'), makeFakeElectronExe(0x30));

  const mgr = createBundledManager({ home: tmp });
  assert.ok(mgr);
  assert.equal(KIT_VERSION, '4.8.10');
  assert.equal(mgr.metadata().version, '0.0.877');
  assert.equal(mgr.metadata().abi, 266);
  assert.deepEqual(readArchiveFuse(resolveExecutable(resDir)), { embeddedAsarIntegrityValidation: false });
});
