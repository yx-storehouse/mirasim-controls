'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const agyBoost = require('../runtime/antigravity-boost-backend.cjs');

function writeJsonl(file, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, rows.map(r => JSON.stringify(r)).join('\n') + '\n', 'utf8');
}

function appendJsonl(file, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, rows.map(r => JSON.stringify(r)).join('\n') + '\n', 'utf8');
}

function writeJson(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj), 'utf8');
}

// Structural mirror of the 0.0.854/0.0.856 Antigravity command, activity, subagent,
// history, and lazy detail reader sections for isolated VM execution and fail-closed tests.
function buildAntigravity856Fixture() {
  return [
    'const _wrapMod = m => ({ default: m });',
    'const C = fn => { let ran = false; return () => { if (!ran) { ran = true; fn(); } }; };',
    'const _ = (m) => _wrapMod(m);',
    'var ig, r2, kmt, gw, Mee = C(() => { ig = _(require("node:fs"), 1); r2 = _(require("node:path"), 1); kmt = _(require("node:os"), 1); gw = class { constructor(a3){this["file"]=a3}["offset"]=0;["partial"]="";["lastStep"]=null;["unanswered"]=[];["answers"]=new WeakMap;["asked"]=new WeakMap;["tasks"]=new Map;["running"]=new Set;["known"]=false;["skipToEnd"](){try{this["offset"]=ig["default"]["statSync"](this["file"])["size"]}catch{this["offset"]=0}}["read"](){let b6;try{b6=ig["default"]["openSync"](this["file"],"r")}catch{return this["known"]=false,[]}try{this["known"]=true;let c4=ig["default"]["fstatSync"](b6)["size"];if(c4<=this["offset"])return[];let d2=Buffer["alloc"](c4-this["offset"]);ig["default"]["readSync"](b6,d2,0,d2["length"],this["offset"]),this["offset"]=c4;let f4=(this["partial"]+d2["toString"]("utf8"))["split"]("\\n");this["partial"]=f4["pop"]()??"";let g7=[];for(let h7 of f4)if(h7["trim"]())try{g7["push"](JSON["parse"](h7))}catch{}for(let j3 of g7)this["note"](j3);return g7}catch{return[]}finally{ig["default"]["closeSync"](b6)}}["note"](b6){this["lastStep"]=b6;let c4=b6["content"]??"";if(b6["type"]==="PLANNER_RESPONSE"){let d2=(b6["tool_calls"]??[])["map"]((f4,g7)=>({"step":b6["step_index"]??-1,"index":g7,"name":typeof f4?.["name"]=="string"?f4["name"]:"","args":RLe(f4?.["args"])}));this["asked"]["set"](b6,d2),this["unanswered"]["push"](...d2);return}if(b6["type"]==="GENERIC"){let f4=this["unanswered"]["shift"]()??null;f4&&this["answers"]["set"](b6,f4);let g7=/running as a background task with task id: (\\S+)\\nTask Description: ([^\\n]*)/["exec"](c4);if(g7){let j3=g7[2]["trim"](),k9=f4?.["args"]["IsDaemon"]===true||f4?.["args"]["IsDaemon"]==="true";this["tasks"]["set"](g7[1],{"id":g7[1],"command":j3,"call":f4,"detached":k9}),this["running"]["add"](g7[1])}return}if(b6["type"]==="SYSTEM_MESSAGE"){let m4=/Task id "([^"]+)" (?:finished|was canceled) with result:\\n([\\s\\S]*?)(?:\\nLog: |<\\/SYSTEM_MESSAGE>|$)/["exec"](c4);m4&&this["running"]["delete"](m4[1]);/All your subagents and background tasks have been stopped/["test"](c4)&&this["running"]["clear"]()}}["waiting"](){for(let a3 of this["running"])if(!this["tasks"]["get"](a3)?.["detached"])return true;return false}["callsOf"](a3){return this["asked"]["get"](a3)??[]}["callOf"](a3){return this["answers"]["get"](a3)??null}["lastIndex"](){return typeof this["lastStep"]?.["step_index"]=="number"?this["lastStep"]["step_index"]:null}["answered"](){let a3=this["lastStep"];return!!a3&&a3["type"]==="PLANNER_RESPONSE"&&a3["status"]==="DONE"&&!a3["tool_calls"]?.["length"]} }; });',
    'function RLe(a3){if(!a3||typeof a3!="object"||Array["isArray"](a3))return{};let b6={};for(let[c4,d2]of Object["entries"](a3)){if(typeof d2!="string"){b6[c4]=d2;continue}try{b6[c4]=JSON["parse"](d2)}catch{b6[c4]=d2}}return b6}',
    'function yw(a3,b6=kmt["default"]["homedir"]()){return r2["default"]["join"](b6,".gemini","antigravity-cli","brain",a3,".system_generated")}',
    'function A7r(a3,b6){return r2["default"]["join"](b6,".gemini","antigravity-cli","conversations",a3+".db")}',
    'function Smt(a3=kmt["default"]["homedir"]()){return(b6,c4)=>{let d2=A7r(b6,a3);return ig["default"]["existsSync"](d2)?al(d2,f4=>{let g7=f4["prepare"]("SELECT step_payload FROM steps WHERE idx = ?")["get"](c4);return g7?.["step_payload"]instanceof Uint8Array?g7["step_payload"]:null}):null}}',
    'function s2(a3){return a3}',
    'function Zyn(a3,b6){try{let c4=r2["default"]["join"](a3,"tasks");for(let d2 of ig["default"]["readdirSync"](c4))if(ig["default"]["statSync"](r2["default"]["join"](c4,d2))["mtimeMs"]>b6)return true}catch{}try{let f4=r2["default"]["dirname"](r2["default"]["dirname"](a3));for(let g7 of ig["default"]["readdirSync"](r2["default"]["join"](a3,"subagents"))){if(!g7["endsWith"](".json"))continue;let h7=r2["default"]["join"](f4,g7["slice"](0,-5),".system_generated","logs","transcript.jsonl");try{if(ig["default"]["statSync"](h7)["mtimeMs"]>b6)return true}catch{}}}catch{}return false}',
    'function Bee(a3,b6){return a3["length"]<=b6?a3:a3["slice"](0,b6)["trimEnd"]()+"\\u2026"}',
    'function Mmt(a3){return typeof a3=="string"&&a3["trim"]()?a3["trim"]():null}',
    'function tAn(a3){return a3["replace"](/\\r\\n?/g,"\\n")["replace"](fQa,"")["trim"]()}',
    'function mQa(a3){let b6=typeof a3["created_at"]=="string"?Date["parse"](a3["created_at"]):NaN;return Number["isFinite"](b6)?b6:null}',
    'function rAn(a3){return uQa["exec"](a3)?.[1]??null}',
    'function sAn(a3){return[...a3["matchAll"](dQa)]["map"](b6=>({"from":b6[1],"text":b6[2]["trim"]()}))}',
    'function Dmt(a3,b6){let c4=b6??{},d2=Mmt(c4["TypeName"]),f4=Mmt(c4["Prompt"]);return{"id":a3,"kind":d2&&d2!=="self"?d2:null,"description":Mmt(c4["Role"]),"model":null,"tools":[],"status":"running",...f4?{"prompt":Bee(f4,DLe)}:{}}}',
    'function q7r(a3,b6,c4){let d2=BLe["default"]["join"](yw(a3,b6),"logs"),f4=BLe["default"]["join"](d2,"transcript_full.jsonl");return c4&&nAn["default"]["existsSync"](f4)?f4:BLe["default"]["join"](d2,"transcript.jsonl")}',
    'function j7r(b6,d2,f4,g7,h7,j3,k9,m4){let p2=Dmt(b6,d2);if(!f4)return p2["status"]="failed",j3&&(p2["report"]=Bee(j3,DLe)),p2;let q3=q7r(f4,h7,true),v9=new Oee(p2,f4,g7,q3,k9,m4);try{nAn["default"]["statSync"](q3)["size"]<=cQa&&v9["read"]()}catch{}return v9["settle"]("done",j3),p2}',
    'function $7r(a3,b6){return String(a3?.["Prompt"]??"")===String(b6?.["Prompt"]??"")&&String(a3?.["Role"]??"")===String(b6?.["Role"]??"")}',
    'var nAn,BLe,Dee,DLe,L7r,oQa,aQa,lQa,cQa,uQa,dQa,pQa,hQa,fQa,Oee,gQa,U7r,Pmt,Bmt,Omt=C(()=>{"use strict";nAn=_(require("node:fs"),1),BLe=_(require("node:path"),1),Mee(),Dee="invoke_subagent",DLe=600,L7r=2e3,oQa=process["platform"]==="win32"?1e3:500,aQa=15e3,lQa=5e3,cQa=4*1024*1024,uQa=/Created the following subagent:\\s*\\{[\\s\\S]*?"conversationId":\\s*"([^"]+)"/,dQa=/\\[Message\\] timestamp=\\S+ sender=(\\S+) priority=\\S+ content=([\\s\\S]*?)(?=\\n?\\[Message\\] timestamp=|\\n<\\/SYSTEM_MESSAGE>|$)/g,pQa=/^Message sent to /m,hQa=/All your subagents and background tasks have been stopped/,fQa=/^(?:(?:Created|Completed) At: [^\\n]*\\n)+/,Oee=class{constructor(b6,c4,d2,f4,g7,h7,j3=(k9,m4)=>k9["name"]==="send_message"&&k9["args"]["Recipient"]===m4?Mmt(k9["args"]["Message"]):null){this["sub"]=b6,this["child"]=c4,this["parent"]=d2,this["readStep"]=g7,this["row"]=h7,this["tells"]=j3,this["log"]=new gw(f4)}["log"];["calls"]=new Map;["sent"]=0;["told"]=null;["words"]=null;["spent"]={"input":0,"output":0,"cached":0};["outputSum"]=0;["contextPeak"]=0;["firstAt"]=null;["lastAt"]=null;["read"](){let a3=this["log"]["read"]();for(let b6 of a3)this["step"](b6);return a3["length"]&&this["stamp"](),a3["length"]>0}["ended"](){return this["log"]["answered"]()}["stamp"](){let a3=this["sub"];this["firstAt"]!=null&&this["lastAt"]!=null&&(a3["durationMs"]=this["lastAt"]-this["firstAt"]),(this["outputSum"]||this["contextPeak"])&&(a3["totalTokens"]=this["outputSum"]+this["contextPeak"])}["step"](b6){let c4=mQa(b6);c4!=null&&(this["firstAt"]??=c4,this["lastAt"]=c4);let d2=this["sub"];if(b6["type"]==="PLANNER_RESPONSE"){typeof b6["model"]=="string"&&b6["model"]&&(d2["model"]=b6["model"]);let f4=j3=>typeof j3=="number"&&Number["isFinite"](j3)&&j3>=0?j3:0;this["spent"]["input"]+=f4(b6["input_tokens"]),this["spent"]["output"]+=f4(b6["output_tokens"]),this["spent"]["cached"]+=f4(b6["cache_read_tokens"]),this["outputSum"]+=f4(b6["output_tokens"]),this["contextPeak"]=Math["max"](this["contextPeak"],f4(b6["input_tokens"])+f4(b6["cache_read_tokens"])+f4(b6["output_tokens"]));let g7=s2(b6["content"]??"",this["child"],b6["step_index"],this["readStep"])["trim"](),h7=this["log"]["callsOf"](b6);for(let j3 of h7){let k9=this["row"](j3);this["calls"]["set"](j3["step"]+":"+j3["index"],d2["tools"]["length"]),d2["tools"]["push"]({"id":this["child"]+":"+j3["step"]+":"+j3["index"],"name":k9["name"],"summary":k9["summary"],...k9["input"]?{"input":Bee(k9["input"],L7r)}:{}}),this["told"]=this["tells"](j3,this["parent"])??this["told"]}g7&&(this["words"]=g7,d2["text"]=Bee(g7,DLe)),(g7||h7["length"])&&(d2["textIsLatest"]=!!g7&&!h7["length"]);return}if(b6["type"]==="GENERIC"){let m4=this["log"]["callOf"](b6),n7=m4?this["calls"]["get"](m4["step"]+":"+m4["index"]):void 0,p2=tAn(s2(b6["content"]??"",this["child"],b6["step_index"],this["readStep"]));n7!=null&&p2&&(d2["tools"][n7]={...d2["tools"][n7],"result":Bee(p2,L7r)}),m4?.["name"]==="send_message"&&m4["args"]["Recipient"]===this["parent"]&&pQa["test"](p2)&&this["sent"]++}}["settle"](a3,b6){let c4=this["sub"];c4["status"]=a3;let d2=b6??this["told"]??this["words"];d2&&(c4["report"]=Bee(d2,DLe)),delete c4["text"],delete c4["textIsLatest"]}},gQa=/\\n<truncated \\d+ bytes>(?:\\n|$)/,U7r=6,Pmt=a3=>a3["step"]+":"+a3["index"],Bmt=class{constructor(a3){this["opts"]=a3,this["parentLog"]=new gw(BLe["default"]["join"](a3["brain"],"logs","transcript.jsonl")),this["parentLog"]["skipToEnd"]()}["parentLog"];["subs"]=[];["byCall"]=new Map;["candidates"]=[];["asked"]=new Map;["answered"]=new Map;["timer"]=null;["onWire"](a3,b6){this["subs"]["some"](c4=>c4["sub"]["id"]===a3)||(this["candidates"]["push"]({"id":a3,"args":b6??{},"at":Date["now"]()}),this["arm"](),this["poll"]())}["onHeld"](a3,b6){let c4=Pmt(b6);this["byCall"]["has"](c4)||(this["asked"]["delete"](c4),this["start"](a3,b6["args"],c4),this["arm"]())}["poll"](){let a3=false,b6=new Set;try{for(let c4 of this["parentLog"]["read"]())a3=true,this["parentStep"](c4,b6);for(let d2 of this["subs"])d2["fold"]?.["read"]()&&(a3=true,b6["add"](d2))}catch{}for(let f4 of this["subs"])this["settle"](f4)&&b6["add"](f4);for(let g7 of b6)this["emitSub"](g7);return a3}["alive"](){let a3=Date["now"]();return this["subs"]["some"](b6=>b6["sub"]["status"]==="running")||this["candidates"]["some"](b6=>a3-b6["at"]<lQa)}["leaveRunning"](){this["stop"]();let a3=[];for(let b6 of this["subs"])b6["sub"]["status"]==="running"&&(a3["push"](b6["sub"]["id"]),b6["sub"]["status"]="done",b6["sub"]["report"]="(still running in the background)",delete b6["sub"]["text"],delete b6["sub"]["textIsLatest"],this["emitSub"](b6));return a3}["stop"](){this["timer"]&&clearInterval(this["timer"]),this["timer"]=null}["arm"](){this["timer"]||(this["timer"]=setInterval(()=>this["poll"](),oQa),this["timer"]["unref"]?.())}["start"](a3,b6,c4){let d2={"sub":{...Dmt(a3,b6),"startedAt":Date["now"]()},"key":c4,"fold":null,"heard":0,"report":null,"endedAt":null,"closed":false};this["subs"]["push"](d2),this["byCall"]["set"](c4,d2);let f4=this["answered"]["get"](c4);return this["answered"]["delete"](c4),f4&&this["bind"](d2,f4["child"],f4["failure"]),this["emitSub"](d2),d2}["bind"](a3,b6,c4){if(!b6){a3["closed"]=true,a3["sub"]["status"]="failed",c4&&(a3["sub"]["report"]=Bee(c4,DLe));return}a3["fold"]=new Oee(a3["sub"],b6,this["opts"]["parent"],q7r(b6,this["opts"]["home"],false),this["opts"]["readStep"],this["opts"]["row"])}["parentStep"](b6,c4){let d2=b6["content"]??"";if(b6["type"]==="PLANNER_RESPONSE"){for(let f4 of this["parentLog"]["callsOf"](b6)){if(f4["name"]!==Dee)continue;let g7=Pmt(f4);if(this["byCall"]["has"](g7))continue;let h7=this["candidates"]["findIndex"](k9=>$7r(k9["args"],f4["args"]));if(h7<0){this["asked"]["set"](g7,f4);continue}let[j3]=this["candidates"]["splice"](h7,1);this["start"](j3["id"],j3["args"],g7)}for(let[k9,m4]of this["asked"]){let n7=this["candidates"]["findIndex"](q3=>$7r(q3["args"],m4["args"]));if(n7<0)continue;let[p2]=this["candidates"]["splice"](n7,1);this["asked"]["delete"](k9),this["start"](p2["id"],p2["args"],k9)}return}if(b6["type"]==="GENERIC"){let q3=this["parentLog"]["callOf"](b6);if(!q3)return;if(q3["name"]===Dee){let u2=rAn(d2),v9=u2?null:tAn(d2)||"invoke_subagent failed",w6=this["byCall"]["get"](Pmt(q3));if(!w6){this["answered"]["set"](Pmt(q3),{"child":u2,"failure":v9});return}this["bind"](w6,u2,v9),c4["add"](w6);return}if(q3["name"]==="manage_subagents"&&String(q3["args"]["Action"]??"")["toLowerCase"]()==="kill"&&b6["status"]!=="ERROR"){let x4=Array["isArray"](q3["args"]["ConversationIds"])?q3["args"]["ConversationIds"]["map"](String):[];for(let y7 of this["subs"])!y7["fold"]||!x4["includes"](y7["fold"]["child"])||y7["sub"]["status"]!=="running"||(y7["closed"]=true,y7["fold"]["settle"]("done",y7["report"]??tAn(d2)),c4["add"](y7))}return}if(b6["type"]==="SYSTEM_MESSAGE"){if(hQa["test"](d2)){for(let z3 of this["subs"])z3["sub"]["status"]==="running"&&(z3["closed"]=true,z3["fold"]?z3["fold"]["settle"]("done",z3["report"]):z3["sub"]["status"]="done",c4["add"](z3));return}for(let A7 of sAn(s2(d2,this["opts"]["parent"],b6["step_index"],this["opts"]["readStep"]))){let B3=this["subs"]["find"](D3=>D3["fold"]?.["child"]===A7["from"]);B3&&(B3["heard"]++,A7["text"]&&(B3["report"]=A7["text"]),c4["add"](B3))}}}["settle"](a3){let b6=a3["fold"];return a3["closed"]||!b6?false:b6["ended"]()?(a3["endedAt"]??=Date["now"](),a3["sub"]["status"]!=="running"||a3["heard"]<b6["sent"]&&Date["now"]()-a3["endedAt"]<aQa?false:(b6["settle"]("done",a3["report"]),true)):(a3["endedAt"]=null,a3["sub"]["status"]==="running"?false:(a3["sub"]["status"]="running",delete a3["sub"]["report"],true))}["emitSub"](a3){this["opts"]["emit"]({"type":"subagent","subagent":{...a3["sub"],"tools":[...a3["sub"]["tools"]]}})}}});',
    'var C5l="1.5.9",E5l="1.5.13",x5l={"claude":[{"name":"compact"}],"antigravity":[{"name":"compact","description":"Compact the conversation context","minVersion":C5l},{"name":"swarm","description":"Split the work across several agents that hand off on a shared board. Uses a lot of quota","minVersion":E5l}]};',
    'function l7s(){return[]}function a7s(a3,b6){return(x5l[a3]??[])["map"](c4=>!c4["minVersion"]||b6==="1.5.21"?c4:{...c4,"unavailable":{"agent":a3,"needsVersion":c4["minVersion"],"installedVersion":b6}})}function h7s(){return[]}async function Fie(){return mockVersion}',
    'function ot(a3){let[agent,sessionId]=a3.split(":");return{agent,sessionId}}',
    'var s9e=_wrapMod({homedir:()=>mockHome});',
    'function dti(){return[{"id":"claude-tool"}]}function Wti(){return"claude-report"}',
    'class BaseRunner{["onNotification"](){}}',
    'class AgyRunner extends BaseRunner{["records"]=new Map;["failures"]=new Map;["speaking"]=[];["readTaken"](){}["flushBoardLine"](){}["reportCalls"](){}["answerMcp"](){}["closeRow"](){}["onNotification"](b6,e2,g7,j3,k9){let m4=b6==="session/update"?e2?.["update"]??e2:null,n7=this["records"]["get"](g7);n7&&this["readTaken"](g7,n7,k9),n7&&m4?.["sessionUpdate"]==="usage_update"&&typeof m4["used"]=="number"&&(n7["agyUsed"]=true),n7&&(m4?.["sessionUpdate"]==="agent_message_chunk"||m4?.["sessionUpdate"]==="agent_thought_chunk"||m4?.["sessionUpdate"]==="tool_call")&&(n7["wireAt"]=Date["now"]());let q3=n7?.["held"];if(m4?.["sessionUpdate"]==="user_message_chunk"&&(q3&&Object["assign"](q3,{"words":"","thought":"","rows":[]}),n7&&!n7["echoed"]&&(n7["echoed"]=true,n7["wireIds"]["length"]=0,n7["mcp"]["resetWire"]()),g7["text"]&&!g7["steered"]&&!g7["text"]["endsWith"]("\\n")&&super["onNotification"](b6,{"update":{"sessionUpdate":"agent_message_chunk","content":{"type":"text","text":"\\n\\n"}}},g7,j3,k9)),q3&&(m4?.["sessionUpdate"]==="agent_message_chunk"||m4?.["sessionUpdate"]==="agent_thought_chunk")){let w6=m4["sessionUpdate"]==="agent_message_chunk"?"words":"thought";if(q3[w6]){let x4=lc(m4["content"]),{owed:y7,show:z3}=N7r(q3[w6],x4);if(q3[w6]=y7,!z3)return;z3!==x4&&(m4={...m4,"content":{"type":"text","text":z3}},e2={"update":m4})}}if(q3&&(m4?.["sessionUpdate"]==="tool_call"||m4?.["sessionUpdate"]==="tool_call_update")&&typeof m4["toolCallId"]=="string"){let A7=!g7["toolIdentity"]?.["has"](m4["toolCallId"])&&m4["sessionUpdate"]==="tool_call"?q3["rows"]["findIndex"](D3=>D3["name"]===(m4["name"]??"")):-1;A7>=0&&q3["alias"]["set"](m4["toolCallId"],q3["rows"]["splice"](0,A7+1)[A7]["id"]);let B3=q3["alias"]["get"](m4["toolCallId"]);if(B3){if((m4["status"]==="completed"||m4["status"]==="failed")&&g7["backgroundTasks"]?.["delete"](B3),!g7["toolIdentity"]?.["has"](B3))return;m4={...m4,"toolCallId":B3},e2={"update":m4}}}if(n7&&(m4?.["sessionUpdate"]==="tool_call"||m4?.["sessionUpdate"]==="tool_call_update")&&typeof m4["toolCallId"]=="string"&&typeof m4["name"]=="string"&&n7["edits"]["note"](m4["toolCallId"],m4["name"],m4["rawInput"]??m4["args"]),m4?.["sessionUpdate"]==="tool_call"&&n7&&typeof m4["toolCallId"]=="string"&&!g7["toolIdentity"]?.["has"](m4["toolCallId"])&&(n7["wireIds"]["push"](m4["toolCallId"]),typeof m4["name"]=="string"&&n7["mcp"]["noteWire"](m4["toolCallId"],m4["name"],m4["rawInput"]??m4["args"]),m4["name"]===Dee&&n7["subs"]["onWire"](m4["toolCallId"],m4["rawInput"]??m4["args"]),m4["name"]==="swarm"&&n7["swarm"]["arm"]()),m4?.["sessionUpdate"]==="agent_message_chunk"){let D3=this["failures"]["get"](g7);if(uXr["test"](lc(m4["content"]))){this["failures"]["set"](g7,m4);return}D3&&(this["failures"]["delete"](g7),super["onNotification"](b6,{"update":D3},g7,j3,k9))}if(n7&&m4?.["sessionUpdate"]==="agent_message_chunk"){let E4=lc(m4["content"]),F3=n7["boardLine"]["push"](E4);if(!F3)return;F3!==E4&&(e2={"update":{...m4,"content":{"type":"text","text":F3}}})}else n7&&(m4?.["sessionUpdate"]==="tool_call"||m4?.["sessionUpdate"]==="agent_thought_chunk")&&this["flushBoardLine"](g7,n7,k9);this["speaking"]=n7?.["servers"]??[],super["onNotification"](b6,e2,g7,j3,k9),m4?.["sessionUpdate"]==="tool_call"&&n7&&(this["reportCalls"](g7,n7,k9),this["answerMcp"](g7,n7,k9));let v9=m4?.["toolCallId"];if(m4?.["sessionUpdate"]==="tool_call_update"&&n7&&typeof v9=="string"&&n7["mcp"]["isMcp"](v9)&&(m4["status"]==="completed"||m4["status"]==="failed")&&!lc(m4["content"])["trim"]()&&m4["rawOutput"]==null&&(n7["mcpOwed"]["add"](v9),this["answerMcp"](g7,n7,k9)),m4?.["sessionUpdate"]==="tool_call_update"&&n7&&typeof v9=="string"){let G3=n7["edits"]["ended"](v9,m4["status"],m4["content"]);G3&&this["closeRow"](v9,"done",G3,g7,k9)}m4?.["sessionUpdate"]==="tool_call_update"&&(m4["status"]==="completed"||m4["status"]==="failed")&&g7["backgroundTasks"]?.["delete"](m4["toolCallId"])}}',
    'class Host{["resolveManagedWorkdir"](w){return w}["fileAccessRoots"](){return[]}async["listSkillsSoon"](){return mockSkills}async["nativeIdForSession"](k){return ot(k).sessionId}async["nativeWorkdirForSession"](){return mockHome}async["getCommands"](b6,c4,d2=true){let f4=new Set,g7=[];for(let h7 of l7s(b6))f4["has"](h7["name"])||(f4["add"](h7["name"]),g7["push"](h7));for(let j3 of a7s(b6,await Fie(b6)))f4["has"](j3["name"])||(f4["add"](j3["name"]),g7["push"]({"name":j3["name"],"description":j3["description"],"source":"builtin",...j3["unavailable"]?{"unavailable":j3["unavailable"]}:{}}));for(let k9 of h7s(b6,this["resolveManagedWorkdir"](c4),void 0,d2?void 0:m4=>Tl(this["fileAccessRoots"](),m4)))f4["has"](k9["name"])||(f4["add"](k9["name"]),g7["push"](k9));for(let m4 of await this["listSkillsSoon"](void 0,c4,d2))f4["has"](m4["name"])||(f4["add"](m4["name"]),g7["push"]({"name":m4["name"],"description":m4["description"]??m4["label"]??void 0,"source":"skill","scope":m4["scope"],"store":m4["source"]}));return g7}async["readSubAgentTrail"](a3,b6){let{agent:c4}=ot(a3);return c4!=="claude"?null:dti(await this["nativeWorkdirForSession"](a3),await this["nativeIdForSession"](a3),b6)}async["readSubAgentReport"](a3,b6){let{agent:c4}=ot(a3);return c4!=="claude"?null:Wti(await this["nativeIdForSession"](a3),await this["nativeWorkdirForSession"](a3),s9e["default"]["homedir"](),b6)}}',
    'var Umt=C(()=>{}),_ni,sNt,Eni,xni,Pni=C(()=>{"use strict";_ni=_(require("node:fs"),1),sNt=_(require("node:path"),1),Omt(),Umt(),Mee(),xni=()=>null,Eni=a3=>({"name":a3["name"]||"tool","summary":a3["name"]||"tool","input":JSON["stringify"](a3["args"]||{})})});',
    'function Xme(a3){return tAn(a3)}',
    'function Gk(a3,b6){a3["subAgents"]["set"](b6["id"],b6)}',
    'function mXlHistoryStep(aX,b6,b9,as,k9,v9,Q3){let b7=as["content"]??"";let bt=as["status"]==="ERROR"?null:rAn(b7),bv=j7r(b6,b9,bt,k9,v9,bt?null:Xme(b7)["trim"]()||null,xni,Eni);Gk(aX,bv),bt&&Q3["set"](bt,{"draft":aX,"sub":bv});return bv}',
    'var Fyi=_wrapMod({homedir:()=>mockHome}),idc=128*1024,odc=new Set(["toolSummary","toolAction"]),dEe={"input":null,"result":null},adc=/^agy-(?:held-)?(\\d+)-(\\d+)$/;',
    'function YJn(a3,b6){let g7=Object["fromEntries"](Object["entries"](a3["args"])["filter"](([h7])=>!odc["has"](h7)));return{"input":Object["keys"](g7)["length"]?JSON["stringify"](g7,null,2):null,"result":b6?b6["content"]:null}}',
    'function ldc(b6,c4,d2,f4){if(!b6)return dEe;let g7=yw(b6,f4),h7=new gw(g7+"/logs/transcript.jsonl"),j3=h7["read"]();if(!h7["known"])return dEe;let k9=null;for(let m4 of j3)if(!k9&&m4["type"]==="PLANNER_RESPONSE"&&m4["step_index"]===c4)k9=h7["callsOf"](m4)[d2]??null;else{if(k9&&m4["type"]==="GENERIC"&&h7["callOf"](m4)===k9)return YJn(k9,m4)}return k9?YJn(k9,null):dEe}',
    'function Lyi(j3,k9,q3,v9=Fyi["default"]["homedir"]()){let w6=adc["exec"](k9);if(w6)return ldc(j3,Number(w6[1]),Number(w6[2]),v9);let x4=q3["findIndex"](K3=>K3["id"]===k9),z3=q3[x4],A7=z3?/^mcp__(.+?)__/["exec"](z3["name"])?.[1]:void 0;if(!z3||!A7||!j3)return dEe;let B3=K3=>K3["name"]===z3["name"]&&K3["summary"]===z3["summary"],D3=q3["slice"](0,x4)["filter"](B3)["length"],E4=yw(j3,v9),F3=new gw(E4+"/logs/transcript.jsonl"),G3=F3["read"]();if(!F3["known"])return dEe;let H3=new Map,I9=[];for(let K3 of G3)if(K3["type"]==="PLANNER_RESPONSE")for(let L4 of F3["callsOf"](K3)){let N3=i2({"name":L4["name"],"rawInput":L4["args"]},null,[A7]);N3&&N3["name"]===z3["name"]&&N3["summary"]===z3["summary"]&&I9["push"](L4)}else{if(K3["type"]==="GENERIC"){let O3=F3["callOf"](K3);O3&&H3["set"](O3,K3)}}let J3=I9[D3];return J3?YJn(J3,H3["get"](J3)??null,j3,E4,v9):dEe}',
  ].join('\n');
}

function runPatchedVm(t, opts = {}) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'mirasim-agy-boost-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const source = buildAntigravity856Fixture();
  const patched = agyBoost.patchAntigravityBoostBackend(source);
  const g = {
    require, console, Object, Array, String, Number, Boolean, Math, JSON, Error, TypeError,
    Promise, Set, Map, WeakMap, WeakSet, Date, RegExp, Buffer, process,
    setTimeout, clearTimeout, setInterval, clearInterval,
    mockHome: home,
    mockVersion: opts.version ?? '1.5.21',
    mockSkills: opts.skills ?? [{ name: 'eval', description: 'eval skill', scope: 'user', source: 'local' }],
    uXr: /^\n\u26A0 ([^\n]+)\n$/,
    lc: v => (typeof v === 'string' ? v : v?.text || ''),
    N7r: (a, b) => ({ owed: '', show: b }),
    i2: () => null,
    al: () => null,
    Tl: () => true,
  };
  g.globalThis = g;
  const ctx = vm.createContext(g);
  vm.runInContext(
    `${patched.source}\nPni(); globalThis.__exports = { Host, AgyRunner, Oee, Bmt, Zyn, j7r, mXlHistoryStep, Lyi, x5l, yw, Eni };`,
    ctx
  );
  return { home, patched, ctx, ...ctx.__exports };
}

test('built-in Antigravity slash commands include /boost and merge live ACP available_commands_update without clobbering skills', async t => {
  const env = runPatchedVm(t);
  const host = new env.Host();
  const runner = new env.AgyRunner();

  // Before any ACP session runs, /boost and peers are already offered immediately
  const initial = await host.getCommands('antigravity', env.home);
  const names = initial.map(c => c.name);
  assert.ok(names.includes('compact'));
  assert.ok(names.includes('swarm'));
  assert.ok(names.includes('boost'));
  assert.ok(names.includes('goal'));
  assert.ok(names.includes('plan'));
  assert.ok(names.includes('grill-me'));
  assert.ok(names.includes('teamwork'));
  assert.ok(names.includes('schedule'));
  assert.ok(names.includes('browser'));
  assert.ok(names.includes('learn'));
  const boostCmd = initial.find(c => c.name === 'boost');
  assert.equal(boostCmd.source, 'builtin');
  assert.equal(boostCmd.unavailable, undefined);

  // Live ACP available_commands_update adds future commands, skips invalid names, and does not override skill entries
  runner.onNotification('session/update', {
    update: {
      sessionUpdate: 'available_commands_update',
      availableCommands: [
        { name: 'future-cmd', description: '  Brand new agy command  ' },
        { name: 'eval', description: 'Should not shadow local skill source' },
        { name: '../bad', description: 'Invalid name ignored' },
        { name: 'boost', description: 'Duplicate builtin ignored' },
      ],
    },
  }, {}, new Set(), { emit: () => {} });

  const afterAcp = await host.getCommands('antigravity', env.home);
  const future = afterAcp.find(c => c.name === 'future-cmd');
  assert.deepEqual({ ...future }, { name: 'future-cmd', description: 'Brand new agy command', source: 'builtin' });
  assert.equal(afterAcp.find(c => c.name === 'eval').source, 'skill');
  assert.equal(afterAcp.some(c => c.name === '../bad'), false);
  // Does not leak into Claude
  const claudeCmds = await host.getCommands('claude', env.home);
  assert.equal(claudeCmds.some(c => c.name === 'future-cmd'), false);
});

test('recursive Zyn detects mtime activity at L2/L3 workers and background tasks without looping on cycles', t => {
  const env = runPatchedVm(t);
  const now = Date.now();
  const old = new Date(now - 600_000);
  const fresh = new Date(now + 2_000);

  const l0 = '11111111-1111-1111-1111-111111111111';
  const l1 = '22222222-2222-2222-2222-222222222222';
  const l2 = '33333333-3333-3333-3333-333333333333';

  const b0 = env.yw(l0, env.home);
  const b1 = env.yw(l1, env.home);
  const b2 = env.yw(l2, env.home);

  writeJson(path.join(b0, 'subagents', `${l1}.json`), { conversationId: l1 });
  writeJson(path.join(b1, 'subagents', `${l2}.json`), { conversationId: l2 });
  // Deliberate cycle L2 -> L0 to prove visited guard
  writeJson(path.join(b2, 'subagents', `${l0}.json`), { conversationId: l0 });

  const l1Log = path.join(b1, 'logs', 'transcript.jsonl');
  const l2Log = path.join(b2, 'logs', 'transcript.jsonl');
  const l2Task = path.join(b2, 'tasks', 'task-1.log');
  writeJsonl(l1Log, [{ type: 'PLANNER_RESPONSE', status: 'DONE' }]);
  writeJsonl(l2Log, [{ type: 'PLANNER_RESPONSE', status: 'DONE' }]);
  fs.mkdirSync(path.dirname(l2Task), { recursive: true });
  fs.writeFileSync(l2Task, 'running');

  fs.utimesSync(l1Log, old, old);
  fs.utimesSync(l2Log, old, old);
  fs.utimesSync(l2Task, old, old);
  assert.equal(env.Zyn(b0, now), false, 'All quiet returns false and terminates despite cycle');

  // Fresh L2 transcript mtime keeps turn alive even while L1 transcript is untouched
  fs.utimesSync(l2Log, fresh, fresh);
  assert.equal(env.Zyn(b0, now), true);

  // Reset L2 transcript, touch L2 background task log
  fs.utimesSync(l2Log, old, old);
  fs.utimesSync(l2Task, fresh, fresh);
  assert.equal(env.Zyn(b0, now), true);
});

test('live /boost Bmt + Oee keeps L1 running across L2-1 -> handoff -> L2-2, prevents premature done, and handles background tasks', t => {
  const env = runPatchedVm(t);
  const l0 = 'aaaa0000-0000-0000-0000-000000000000';
  const l1 = 'bbbb1111-1111-1111-1111-111111111111';
  const l2a = 'cccc2222-2222-2222-2222-222222222222';
  const l2b = 'dddd3333-3333-3333-3333-333333333333';

  const l0Log = path.join(env.yw(l0, env.home), 'logs', 'transcript.jsonl');
  const l1Log = path.join(env.yw(l1, env.home), 'logs', 'transcript.jsonl');
  const l2aLog = path.join(env.yw(l2a, env.home), 'logs', 'transcript.jsonl');
  const l2bLog = path.join(env.yw(l2b, env.home), 'logs', 'transcript.jsonl');
  writeJsonl(l0Log, [{ step_index: 0, type: 'USER_INPUT', status: 'DONE', content: '/boost run full test' }]);

  const emitted = new Map();
  const events = [];
  const watch = new env.Bmt({
    parent: l0,
    brain: env.yw(l0, env.home),
    home: env.home,
    readStep: () => null,
    row: env.Eni,
    emit: ev => { events.push(ev); emitted.set(ev.subagent.id, ev.subagent); },
  });

  // L0 invokes L1 with initially empty rawInput on wire, then populates via onWireUpdate
  watch.onWire('wire-l1', {});
  watch.onWireUpdate('wire-l1', { Role: 'Comprehensive QA Auditor', TypeName: 'DeepInvestigator', Prompt: 'Audit everything' });
  appendJsonl(l0Log, [
    { step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:00:00Z', tool_calls: [{ name: 'invoke_subagent', args: { Role: JSON.stringify('Comprehensive QA Auditor'), TypeName: JSON.stringify('DeepInvestigator'), Prompt: JSON.stringify('Audit everything') } }] },
    { step_index: 2, type: 'GENERIC', status: 'DONE', created_at: '2026-12-01T15:00:01Z', content: `Created the following subagent:\n{"conversationId":"${l1}"}` },
  ]);
  watch.poll();
  assert.equal(emitted.get('wire-l1').status, 'running');
  assert.equal(watch.alive(), true);

  // L1 spawns L2-1 and emits PLANNER_RESPONSE (status DONE, no tool calls): "Waiting for completion"
  writeJsonl(l1Log, [
    { step_index: 2, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:00:02Z', model: 'gemini-4-neon-xhigh', input_tokens: 1000, output_tokens: 100, tool_calls: [{ name: 'invoke_subagent', args: { Role: JSON.stringify('Layer 0 Investigation Worker'), TypeName: JSON.stringify('DeepInvestigatorWorkerL0'), Prompt: JSON.stringify('Investigate L0') } }] },
    { step_index: 3, type: 'GENERIC', status: 'DONE', created_at: '2026-12-01T15:00:03Z', content: `Created the following subagent:\n{"conversationId":"${l2a}"}` },
    { step_index: 5, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:00:04Z', model: 'gemini-4-neon-xhigh', input_tokens: 1200, output_tokens: 40, content: 'Spawned Layer 0 worker. Waiting for completion.' },
  ]);
  writeJsonl(l2aLog, [
    { step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:00:05Z', model: 'gemini-4-neon-xhigh', input_tokens: 3000, output_tokens: 200, tool_calls: [{ name: 'run_command', args: { CommandLine: JSON.stringify('cargo test') } }] },
    { step_index: 2, type: 'GENERIC', status: 'RUNNING', created_at: '2026-12-01T15:00:06Z', content: `Tool is running as a background task with task id: ${l2a}/task-2\nTask Description: cargo test` },
    // L2a stops calling tools while waiting on its background task!
    { step_index: 3, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:00:07Z', content: 'Waiting for cargo test background task.' },
  ]);

  watch.poll();
  watch.poll();
  // CRITICAL ASSERTIONS:
  // 1) L1 MUST remain "running" (never prematurely marked "done"!)
  assert.equal(emitted.get('wire-l1').status, 'running');
  // 2) L2a MUST be emitted as its own card with hierarchy prefix and MUST remain "running" while waiting on background task!
  const l2aCard = emitted.get(`agy-sub:${l2a}`);
  assert.ok(l2aCard, 'L2a child card should be emitted');
  assert.equal(l2aCard.description, '↳ Layer 0 Investigation Worker');
  assert.equal(l2aCard.kind, 'DeepInvestigatorWorkerL0');
  assert.equal(l2aCard.status, 'running');
  // 3) L1 ticker reflects active L2a worker
  assert.ok(emitted.get('wire-l1').text.includes('Layer 0 Investigation Worker'));
  assert.equal(watch.alive(), true);

  // L2a background task completes, L2a sends report to L1 and finishes
  appendJsonl(l2aLog, [
    { step_index: 4, type: 'SYSTEM_MESSAGE', status: 'DONE', created_at: '2026-12-01T15:10:00Z', content: `Task id "${l2a}/task-2" finished with result:\nall tests passed` },
    { step_index: 5, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:10:05Z', tool_calls: [{ name: 'send_message', args: { Recipient: JSON.stringify(l1), Message: JSON.stringify('L2a detailed findings report') } }] },
    { step_index: 6, type: 'GENERIC', status: 'DONE', created_at: '2026-12-01T15:10:06Z', content: `Message sent to ${l1}` },
    { step_index: 7, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:10:07Z', content: 'Done sending L2a findings.' },
  ]);
  // L1 receives L2a's message (step 6), then spawns L2b!
  watch.poll();
  // Even BEFORE L1 receives step 6, L2a waits for L1 to hear (sent=1, heard=0) AND L1 stays "running" (zero flicker!)
  assert.equal(emitted.get('wire-l1').status, 'running');

  appendJsonl(l1Log, [
    { step_index: 6, type: 'SYSTEM_MESSAGE', status: 'DONE', created_at: '2026-12-01T15:10:08Z', content: `<SYSTEM_MESSAGE>\n[Message] timestamp=2026-12-01T15:10:08Z sender=${l2a} priority=HIGH content=L2a detailed findings report\n</SYSTEM_MESSAGE>` },
  ]);
  watch.poll();
  // L2a now settles to "done" with report, while L1 is STILL "running" (in wake grace + SYSTEM_MESSAGE owed!)
  assert.equal(emitted.get(`agy-sub:${l2a}`).status, 'done');
  assert.equal(emitted.get(`agy-sub:${l2a}`).report, 'L2a detailed findings report');
  assert.equal(emitted.get('wire-l1').status, 'running');

  // L1 spawns L2b
  appendJsonl(l1Log, [
    { step_index: 7, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:10:10Z', tool_calls: [{ name: 'invoke_subagent', args: { Role: JSON.stringify('Improvement Investigation Worker'), TypeName: JSON.stringify('DeepInvestigatorImprovementWorker'), Prompt: JSON.stringify('Deep dive') } }] },
    { step_index: 8, type: 'GENERIC', status: 'DONE', created_at: '2026-12-01T15:10:11Z', content: `Created the following subagent:\n{"conversationId":"${l2b}"}` },
    { step_index: 9, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:10:12Z', content: 'Spawned improvement worker. Waiting.' },
  ]);
  writeJsonl(l2bLog, [
    { step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:10:15Z', tool_calls: [{ name: 'read_file', args: { Path: JSON.stringify('src/main.rs') } }] },
  ]);
  watch.poll();
  assert.equal(emitted.get('wire-l1').status, 'running');
  assert.equal(emitted.get(`agy-sub:${l2b}`).status, 'running');
  assert.ok(emitted.get('wire-l1').text.includes('[1/2]'));

  // L2b finishes and messages L1; L1 wakes up, sends final report to L0, and finishes
  appendJsonl(l2bLog, [
    { step_index: 2, type: 'GENERIC', status: 'DONE', created_at: '2026-12-01T15:15:00Z', content: 'fn main() {}' },
    { step_index: 3, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:15:01Z', tool_calls: [{ name: 'send_message', args: { Recipient: JSON.stringify(l1), Message: JSON.stringify('L2b final audit') } }] },
    { step_index: 4, type: 'GENERIC', status: 'DONE', created_at: '2026-12-01T15:15:02Z', content: `Message sent to ${l1}` },
    { step_index: 5, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:15:03Z', content: 'L2b done.' },
  ]);
  appendJsonl(l1Log, [
    { step_index: 10, type: 'SYSTEM_MESSAGE', status: 'DONE', created_at: '2026-12-01T15:15:04Z', content: `<SYSTEM_MESSAGE>\n[Message] timestamp=2026-12-01T15:15:04Z sender=${l2b} priority=HIGH content=L2b final audit\n</SYSTEM_MESSAGE>` },
    { step_index: 11, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:15:05Z', tool_calls: [{ name: 'send_message', args: { Recipient: JSON.stringify(l0), Message: JSON.stringify('Final Boost Pipeline Report') } }] },
    { step_index: 12, type: 'GENERIC', status: 'DONE', created_at: '2026-12-01T15:15:06Z', content: `Message sent to ${l0}` },
    { step_index: 13, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T15:15:07Z', content: 'Pipeline complete.' },
  ]);
  appendJsonl(l0Log, [
    { step_index: 3, type: 'SYSTEM_MESSAGE', status: 'DONE', created_at: '2026-12-01T15:15:08Z', content: `<SYSTEM_MESSAGE>\n[Message] timestamp=2026-12-01T15:15:08Z sender=${l1} priority=HIGH content=Final Boost Pipeline Report\n</SYSTEM_MESSAGE>` },
  ]);

  watch.poll();
  watch.stop();

  assert.equal(emitted.get(`agy-sub:${l2b}`).status, 'done');
  assert.equal(emitted.get('wire-l1').status, 'done');
  assert.equal(emitted.get('wire-l1').report, 'Final Boost Pipeline Report');
  assert.equal(watch.alive(), false);

  // Verify L1 NEVER flipped to "done" prematurely before the very last event
  const l1Statuses = events.filter(e => e.subagent.id === 'wire-l1').map(e => e.subagent.status);
  const firstDoneIdx = l1Statuses.indexOf('done');
  assert.equal(firstDoneIdx, l1Statuses.length - 1, `L1 should only become done once at the end; got: ${JSON.stringify(l1Statuses)}`);
});

test('history j7r + mXl expands nested L2 children, does not leak __mirasimChildren, and readSubAgentReport/Trail/Lyi load full untruncated content with descendant containment', async t => {
  const env = runPatchedVm(t);
  const root = '10000000-0000-0000-0000-000000000001';
  const l1 = '20000000-0000-0000-0000-000000000002';
  const l2 = '30000000-0000-0000-0000-000000000003';
  const foreign = '99999999-9999-9999-9999-999999999999';

  const longBriefL1 = 'L1_BRIEF_START ' + 'A'.repeat(1200) + ' L1_BRIEF_END';
  const longBriefL2 = 'L2_BRIEF_START ' + 'B'.repeat(1400) + ' L2_BRIEF_END';
  const longReportL2 = '# Full Audit Report\n\n' + 'R'.repeat(2000) + '\nEND_REPORT';

  // Disk layout mimicking real agy brain directories
  writeJson(path.join(env.yw(root, env.home), 'subagents', `${l1}.json`), { conversationId: l1, spawnStepIndex: 10 });
  writeJson(path.join(env.yw(l1, env.home), 'subagents', `${l2}.json`), { conversationId: l2, spawnStepIndex: 2 });
  writeJson(path.join(env.yw(l1, env.home), 'messages', 'msg-from-root.json'), { sender: root, recipient: l1, timestamp: '2026-12-01T10:00:00Z', content: longBriefL1 });
  writeJson(path.join(env.yw(l2, env.home), 'messages', 'msg-from-l1.json'), { sender: l1, recipient: l2, timestamp: '2026-12-01T10:00:05Z', content: longBriefL2 });
  writeJson(path.join(env.yw(l1, env.home), 'messages', 'msg-from-l2.json'), { sender: l2, recipient: l1, timestamp: '2026-12-01T10:05:00Z', content: longReportL2 });
  writeJson(path.join(env.yw(foreign, env.home), 'messages', 'secret.json'), { sender: foreign, recipient: foreign, timestamp: '2026-12-01T10:00:00Z', content: 'SECRET_OUTSIDE_TREE' });

  writeJsonl(path.join(env.yw(root, env.home), 'logs', 'transcript.jsonl'), [
    { step_index: 10, type: 'PLANNER_RESPONSE', status: 'DONE', tool_calls: [{ name: 'invoke_subagent', args: { Role: JSON.stringify('Coordinator'), TypeName: JSON.stringify('DeepCoder'), Prompt: JSON.stringify('truncated\n<truncated 900 bytes>\nend') } }] },
    { step_index: 11, type: 'GENERIC', status: 'DONE', content: `Created the following subagent:\n{"conversationId":"${l1}"}` },
  ]);
  writeJsonl(path.join(env.yw(l1, env.home), 'logs', 'transcript_full.jsonl'), [
    { step_index: 2, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T10:00:02Z', tool_calls: [{ name: 'invoke_subagent', args: { Role: JSON.stringify('Layer 0 Coding Worker'), TypeName: JSON.stringify('DeepCoderWorkerL0'), Prompt: JSON.stringify(longBriefL2) } }] },
    { step_index: 3, type: 'GENERIC', status: 'DONE', created_at: '2026-12-01T10:00:03Z', content: `Created the following subagent:\n{"conversationId":"${l2}"}` },
    { step_index: 4, type: 'SYSTEM_MESSAGE', status: 'DONE', created_at: '2026-12-01T10:05:00Z', content: `<SYSTEM_MESSAGE>\n[Message] timestamp=2026-12-01T10:05:00Z sender=${l2} priority=HIGH content=${longReportL2.slice(0, 700)}\n</SYSTEM_MESSAGE>` },
  ]);
  writeJsonl(path.join(env.yw(l2, env.home), 'logs', 'transcript_full.jsonl'), [
    { step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T10:00:10Z', model: 'gemini-4-neon-xhigh', input_tokens: 5000, output_tokens: 300, tool_calls: [{ name: 'edit_file', args: { Path: JSON.stringify('src/lib.rs') } }] },
    { step_index: 2, type: 'GENERIC', status: 'DONE', created_at: '2026-12-01T10:00:12Z', content: 'Edited src/lib.rs' },
  ]);

  // History replay emits L1 AND L2 cleanly without leaking __mirasimChildren
  const draft = { subAgents: new Map() };
  const q3 = new Map();
  const l1Sub = env.mXlHistoryStep(
    draft, 'agy-10-0', { Role: 'Coordinator', TypeName: 'DeepCoder', Prompt: 'truncated' },
    { status: 'DONE', content: `Created the following subagent:\n{"conversationId":"${l1}"}` },
    root, env.home, q3
  );
  assert.equal(Object.keys(l1Sub).includes('__mirasimChildren'), false);
  assert.equal(JSON.stringify(l1Sub).includes('__mirasimChildren'), false);
  assert.deepEqual([...draft.subAgents.keys()], ['agy-10-0', `agy-sub:${l2}`]);
  const l2Hist = draft.subAgents.get(`agy-sub:${l2}`);
  assert.equal(l2Hist.description, '↳ Layer 0 Coding Worker');
  assert.equal(l2Hist.tools.length, 1);
  assert.equal(l2Hist.tools[0].name, 'edit_file');

  // Lazy readers work for both L1 and L2 (even with empty live registry — pure disk resolution!)
  const host = new env.Host();
  const fullRepL2 = await host.readSubAgentReport(`antigravity:${root}`, `agy-sub:${l2}`);
  assert.equal(fullRepL2, longReportL2);

  const trailL2 = await host.readSubAgentTrail(`antigravity:${root}`, `agy-sub:${l2}`);
  assert.equal(Array.isArray(trailL2), true);
  assert.equal(trailL2.length, 1);
  assert.equal(trailL2[0].name, 'edit_file');

  // Lyi returns lowercase "prompt" (for frontend E$e parser) with full untruncated Brief!
  const briefL1 = env.Lyi(root, 'agy-10-0', [], env.home);
  assert.equal(JSON.parse(briefL1.input).prompt, longBriefL1);
  const briefL2 = env.Lyi(root, `agy-sub:${l2}`, [], env.home);
  assert.equal(JSON.parse(briefL2.input).prompt, longBriefL2);

  // Security: refuses path traversal and conversations outside root's subagent tree
  assert.equal(await host.readSubAgentReport(`antigravity:${root}`, `agy-sub:${foreign}`), null);
  assert.equal(await host.readSubAgentReport(`antigravity:${root}`, 'agy-sub:../secret'), null);
  assert.equal(await host.readSubAgentTrail(`antigravity:${root}`, foreign), null);
  assert.deepEqual({ ...env.Lyi(root, `agy-sub:${foreign}`, [], env.home) }, { input: null, result: null });

  // Claude readers remain completely untouched
  assert.equal(await host.readSubAgentReport('claude:sess', 'call-1'), 'claude-report');
  assert.deepEqual(JSON.parse(JSON.stringify(await host.readSubAgentTrail('claude:sess', 'agent-1'))), [{ id: 'claude-tool' }]);
});

test('Bmt handles kill/kill_all, leaveRunning cascade, synthetic fallback without onWire, and 7-arg Swarm Oee compatibility', t => {
  const env = runPatchedVm(t);
  const l0 = 'eeee0000-0000-0000-0000-000000000000';
  const l1 = 'ffff1111-1111-1111-1111-111111111111';
  const l2 = 'ffff2222-2222-2222-2222-222222222222';
  const l0Log = path.join(env.yw(l0, env.home), 'logs', 'transcript.jsonl');
  const l1Log = path.join(env.yw(l1, env.home), 'logs', 'transcript.jsonl');
  const l2Log = path.join(env.yw(l2, env.home), 'logs', 'transcript.jsonl');
  writeJsonl(l0Log, [{ step_index: 0, type: 'USER_INPUT', status: 'DONE', content: '/boost test' }]);

  const emitted = new Map();
  const watch = new env.Bmt({
    parent: l0, brain: env.yw(l0, env.home), home: env.home,
    readStep: () => null, row: env.Eni,
    emit: ev => emitted.set(ev.subagent.id, ev.subagent),
  });

  // Deliberately DO NOT call onWire — verify synthetic fallback still starts & tracks L1 + L2
  appendJsonl(l0Log, [
    { step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T16:00:00Z', tool_calls: [{ name: 'invoke_subagent', args: { Role: JSON.stringify('Fallback L1'), TypeName: JSON.stringify('DeepCoder'), Prompt: JSON.stringify('Fix bug') } }] },
    { step_index: 2, type: 'GENERIC', status: 'DONE', created_at: '2026-12-01T16:00:01Z', content: `Created the following subagent:\n{"conversationId":"${l1}"}` },
  ]);
  writeJsonl(l1Log, [
    { step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T16:00:02Z', tool_calls: [{ name: 'invoke_subagent', args: { Role: JSON.stringify('Worker'), TypeName: JSON.stringify('DeepCoderWorkerL0'), Prompt: JSON.stringify('Do work') } }] },
    { step_index: 2, type: 'GENERIC', status: 'DONE', created_at: '2026-12-01T16:00:03Z', content: `Created the following subagent:\n{"conversationId":"${l2}"}` },
    { step_index: 3, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T16:00:04Z', content: 'Waiting on worker' },
  ]);
  writeJsonl(l2Log, [
    { step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-01T16:00:05Z', tool_calls: [{ name: 'read_file', args: { Path: JSON.stringify('a.txt') } }] },
  ]);

  watch.poll();
  watch.poll();
  assert.equal(emitted.get('agy-held-1-0')?.status, 'running');
  assert.equal(emitted.get(`agy-sub:${l2}`)?.status, 'running');

  // leaveRunning cascades to both L1 and L2 cleanly
  const leftIds = watch.leaveRunning();
  assert.ok(leftIds.includes('agy-held-1-0'));
  assert.ok(leftIds.includes(`agy-sub:${l2}`));
  assert.equal(emitted.get('agy-held-1-0').status, 'done');
  assert.equal(emitted.get(`agy-sub:${l2}`).status, 'done');

  // Verify manage_subagents kill_all settles running L1 + L2
  const l0b = 'eeee1000-0000-0000-0000-000000000000';
  const l1b = 'ffff3333-3333-3333-3333-333333333333';
  const l2b = 'ffff4444-4444-4444-4444-444444444444';
  const l0bLog = path.join(env.yw(l0b, env.home), 'logs', 'transcript.jsonl');
  const l1bLog = path.join(env.yw(l1b, env.home), 'logs', 'transcript.jsonl');
  const l2bLog = path.join(env.yw(l2b, env.home), 'logs', 'transcript.jsonl');
  writeJsonl(l0bLog, [{ step_index: 0, type: 'USER_INPUT', status: 'DONE', content: '/boost' }]);
  const emittedB = new Map();
  const watchB = new env.Bmt({
    parent: l0b, brain: env.yw(l0b, env.home), home: env.home,
    readStep: () => null, row: env.Eni,
    emit: ev => emittedB.set(ev.subagent.id, ev.subagent),
  });
  watchB.onWire('wire-kill', { Role: 'Coord', TypeName: 'DeepCoder', Prompt: 'P' });
  appendJsonl(l0bLog, [
    { step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', tool_calls: [{ name: 'invoke_subagent', args: { Role: JSON.stringify('Coord'), TypeName: JSON.stringify('DeepCoder'), Prompt: JSON.stringify('P') } }] },
    { step_index: 2, type: 'GENERIC', status: 'DONE', content: `Created the following subagent:\n{"conversationId":"${l1b}"}` },
  ]);
  writeJsonl(l1bLog, [
    { step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', tool_calls: [{ name: 'invoke_subagent', args: { Role: JSON.stringify('W'), TypeName: JSON.stringify('DeepCoderWorkerL0'), Prompt: JSON.stringify('W') } }] },
    { step_index: 2, type: 'GENERIC', status: 'DONE', content: `Created the following subagent:\n{"conversationId":"${l2b}"}` },
    { step_index: 3, type: 'PLANNER_RESPONSE', status: 'DONE', content: 'Waiting' },
  ]);
  writeJsonl(l2bLog, [
    { step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', tool_calls: [{ name: 'read_file', args: { Path: JSON.stringify('b.txt') } }] },
  ]);
  watchB.poll();
  watchB.poll();
  assert.equal(emittedB.get('wire-kill').status, 'running');
  assert.equal(emittedB.get(`agy-sub:${l2b}`).status, 'running');

  appendJsonl(l0bLog, [
    { step_index: 3, type: 'PLANNER_RESPONSE', status: 'DONE', tool_calls: [{ name: 'manage_subagents', args: { Action: JSON.stringify('kill_all') } }] },
    { step_index: 4, type: 'GENERIC', status: 'DONE', content: 'Killed all subagents.' },
  ]);
  watchB.poll();
  watchB.stop();
  assert.equal(emittedB.get('wire-kill').status, 'done');
  assert.equal(emittedB.get(`agy-sub:${l2b}`).status, 'done');

  // Verify 7-arg Swarm Oee constructor (no _tree) still works and respects gw.waiting()
  const swarmLog = path.join(env.yw('aaaa9999-9999-9999-9999-999999999999', env.home), 'logs', 'transcript.jsonl');
  writeJsonl(swarmLog, [
    { step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', content: 'Finished swarm work.' },
  ]);
  const swarmSub = { id: 'agy-swarm:m1', tools: [], status: 'running' };
  const swarmFold = new env.Oee(swarmSub, 'aaaa9999-9999-9999-9999-999999999999', l0, swarmLog, () => null, env.Eni, () => null);
  assert.equal(swarmFold.read(), true);
  assert.equal(swarmFold.ended(), true);
});

test('fail-closed structural validation rejects drifted Antigravity internals and skips pre-Antigravity minimal fixtures', () => {
  const clean = buildAntigravity856Fixture();
  assert.equal(agyBoost.detectAntigravityBoostBackend(clean).supported, true);

  // Pre-Antigravity minimal source is cleanly skipped
  const minimal = 'function unrelated(){return 1;}';
  const skip = agyBoost.detectAntigravityBoostBackend(minimal);
  assert.equal(skip.compatible, true);
  assert.equal(skip.supported, false);
  assert.equal(agyBoost.patchAntigravityBoostBackend(minimal).source, minimal);

  // Mutating verified structures fails closed with antigravity-boost-unverified-structure
  assert.throws(
    () => agyBoost.detectAntigravityBoostBackend(clean.replace('return this["log"]["answered"]()', 'return this["log"]["answered"]()&&true')),
    err => err.code === 'antigravity-boost-unverified-structure' && err.details.family === 'agySubagentFold'
  );
  assert.throws(
    () => agyBoost.detectAntigravityBoostBackend(clean.replace('catch{}}}catch{}return false}', 'catch{}}}catch{}return 0}')),
    err => err.code === 'antigravity-boost-unverified-structure' && err.details.family === 'agyActivityProbe'
  );
  assert.throws(
    () => agyBoost.detectAntigravityBoostBackend(clean.replace('return c4!=="claude"?null:dti(', 'return c4!=="claude"?void 0:dti(')),
    err => err.code === 'antigravity-boost-structure-mismatch'
  );

  // Re-patching an already-patched source fails closed
  const patched = agyBoost.patchAntigravityBoostBackend(clean).source;
  assert.throws(
    () => agyBoost.detectAntigravityBoostBackend(patched),
    err => err.code === 'antigravity-boost-already-present'
  );
});
