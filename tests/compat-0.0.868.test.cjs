'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const ultracode = require('../runtime/ultracode-backend.cjs');
const agyBoost = require('../runtime/antigravity-boost-backend.cjs');
const frontendAssets = require('../runtime/frontend-assets.cjs');
const { createBundledManager, readArchiveFuse, resolveExecutable } = require('../runtime/bundled-manager.cjs');

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function checkSyntax(source, type) {
  const res = spawnSync(process.execPath, [`--input-type=${type}`, '--check'], {
    input: source,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  });
  assert.equal(res.status, 0, `${type} syntax check failed: ${res.stderr}`);
}

function buildUltracode868Fragment() {
  return [
    'u5={"claude":{"model":"claudeModel","effort":"claudeEffort"},"codex":{"model":"codexModel","effort":"codexEffort"}};',
    'function y7n(b2,c5){if(!u4e["has"](b2))throw new Error("agent \'"+b2+"\' has no persistable native defaults");if(b2!=="claude"&&c5["accessMode"]!==void 0)throw new Error("accessMode applies to claude only");if(c5["approvalMode"]!==void 0&&!xSt(b2))throw new Error("approvalMode does not apply to "+b2);if(b2!=="claude"&&(c5["askTool"]!==void 0||c5["planMode"]!==void 0))throw new Error("askTool / planMode apply to claude only");if(c5["thinkingDisplay"]!==void 0&&!L8[b2])throw new Error("agent \'"+b2+"\' has no thinking-display knob");if(c5["outputStyle"]!==void 0&&!U8[b2])throw new Error("agent \'"+b2+"\' has no output-style knob");if(c5["autoCompactPercent"]!==void 0&&!Mie[b2])throw new Error("agent \'"+b2+"\' has no auto-compact knob");if(c5["defaultSubAgent"]!==void 0&&!Oie[b2])throw new Error("agent \'"+b2+"\' has no default-subagent knob");if(c5["effort"]!=null&&c5["effort"]["trim"]()){let j3=c5["model"]?.["trim"]()||DYe(b2)?.["model"],k9=b2==="codex"&&j3?cRt()[j3]:void 0,m4=k9?.["length"]?k9:b2==="qwen"?(q4e(j3)?.["rungs"]??[])["map"](p2=>({"id":p2})):b2==="opencode"?xGs(j3)??[{"id":c5["effort"]["trim"]()["toLowerCase"]()}]:yd(b2,j3);if(!m4["length"])c5={...c5,"effort":void 0};else{if(!m4["some"](p2=>p2["id"]===c5["effort"]["trim"]()["toLowerCase"]()))throw new Error("invalid effort \'"+c5["effort"]+"\' for "+b2)}}let d2={...me()},{model:f4,effort:g7}=u5[b2];if(c5["model"]!==void 0&&(d2[f4]=c5["model"]?.["trim"]()||void 0),c5["effort"]!==void 0&&g7&&(d2[g7]=c5["effort"]?.["trim"]()["toLowerCase"]()||void 0),c5["accessMode"]!==void 0&&(d2["claudeAccessMode"]=c5["accessMode"]),c5["approvalMode"]!==void 0){let p2=Bne[b2];p2&&(d2[p2]=c5["approvalMode"])}if(c5["thinkingDisplay"]!==void 0&&(d2["showThinkingByAgent"]=Mje(d2,{[b2]:c5["thinkingDisplay"]==="summarized"})),c5["askTool"]!==void 0&&(d2["claudeAskTool"]=c5["askTool"]||void 0),c5["planMode"]!==void 0&&(d2["claudePlanMode"]=c5["planMode"]||void 0),c5["serviceTier"]!==void 0){if(b2!=="codex")throw new Error("serviceTier applies to codex only");let q3=c5["serviceTier"]["trim"]();d2["codexServiceTier"]=q3&&q3["toLowerCase"]()!=="default"?q3:void 0}if(c5["contextWindow"]!==void 0){if(b2!=="codex")throw new Error("contextWindow applies to codex only");d2["codexContextWindow"]=f9s(c5["contextWindow"])}if(c5["autoCompactPercent"]!==void 0&&(d2[Mie[b2]]=S9s(c5["autoCompactPercent"])),c5["defaultSubAgent"]!==void 0&&(d2[Oie[b2]]=E9s(c5["defaultSubAgent"])),c5["outputStyle"]!==void 0){let u2=c5["outputStyle"]["trim"]();d2[U8[b2]]=u2&&u2["toLowerCase"]()!==zN?u2:void 0}Mi(d2),my(me()),c5["model"]!==void 0&&YTn(b2,d2[f4]??""),c5["effort"]!==void 0&&g7&&JTn(b2,d2[g7]??""),b2==="claude"&&c5["accessMode"]!==void 0&&HTn(c5["accessMode"]);let h7=DYe(b2);return{"agent":b2,...h7,...h7["approvalMode"]?iBt(b2):{}}}',
    'function DYe(a3){if(!u4e["has"](a3))return null;let b6=me(),c4=KTn(b6,a3),d2=VTn(b6,a3),f4=a3==="claude"?W4n():null;return{"model":Mne(b6,a3),"effort":$Tn(b6,a3),...c4?{"thinkingDisplay":c4}:{},...d2?{"outputStyle":d2}:{},...a3==="codex"?{"serviceTier":z4n(b6)??"default"}:{},...a3==="codex"?{"contextWindow":USe(b6)}:{},...Mie[a3]?{"autoCompactPercent":Bie(b6,a3)}:{},...Oie[a3]?{"defaultSubAgent":QSe(b6,a3)}:{},...a3==="claude"?{"accessMode":jTn(b6)}:{},...xSt(a3)?{"approvalMode":Uk(a3)}:{},...f4?{"askTool":f4["ask"],"planMode":f4["plan"]}:{}}}',
    'async function Xhi(j7,k10,q10=null){let v2=OU(j7),w2=k10["persistedAgentDefaults"](j7),x8=await k10["listModels"](j7)["catch"](()=>[]),z7=CU(j7)??kle(j7,q10)??(w2?.["model"]||v2["model"]||(j7==="opencode"?m5e()??void 0:void 0)),D10=vUt(j7,z7??null,q10),F10=D10||(j7==="codex"?r7n(bUt(z7??null,q10),x8)??void 0:j7==="claude"?D1t(z7??null)??void 0:j7==="kimi"?ywc(z7,x8):j7==="minimax"&&z7&&!z7["startsWith"]("profile:")?C1t(z7,q10)??void 0:z7),G4=Jei(j7,_Y(F10,x8),x8),H4=U=>!x8["some"](V=>Yi(V["id"])===Yi(U)),J7=!D10&&j7==="codex"&&z7&&F10&&Yi(z7)!==Yi(F10)&&H4(z7)?z7:void 0,K7=await Promise["all"](x8["map"](async U=>[U["id"],await k10["listEffort"](j7,U["id"])["catch"](()=>[])])),L10=Object["fromEntries"](K7),M10=G4&&L10[G4]?.["length"]?L10[G4]:await k10["listEffort"](j7,G4)["catch"](()=>[]),N10=dni(j7,x8),O10=(await Mei(j7,x8))["filter"](U=>!N10[U]),P3=Ei(j7)?x8["filter"](U=>IP(j7,U["id"])):[],Q10=Object["fromEntries"](P3["flatMap"](U=>{let V=Eo(j7,U["id"])?.["quotaFactor"];return V!==void 0?[[U["id"],V]]:[]})),R3=Object["fromEntries"](P3["flatMap"](U=>{let V=Eo(j7,U["id"]),W=Ahi(V?.["pricing"],V?.["quotaFactor"]);return W!==void 0?[[U["id"],W]]:[]})),S10=PUt(j7,w2)??(G4?L10[G4]?.["find"](U=>U["default"]&&!U["unavailable"])?.["id"]:void 0)??void 0,T=D10&&G4?hwc(L10[G4],S10):S10;return{"models":fwc(x8),"effort":M10,...K7["length"]?{"effortByModel":L10}:{},...Object["keys"](N10)["length"]?{"routeByModel":N10}:{},...O10["length"]?{"ownOnlyModels":O10}:{},...Object["keys"](Q10)["length"]?{"quotaFactorByModel":Q10}:{},...Object["keys"](R3)["length"]?{"quotaRatioByModel":R3}:{},...J7?{"unlistedDefault":J7}:{},...j7==="antigravity"&&!n_()?.["length"]?{"modelsFloor":true}:{},...j7==="codebuddy"&&yVn()?{"modelsUnread":yVn()}:{},...Ei(j7)&&aZs()?{"rosterFloor":true}:{},...j7==="opencode"?gwc():{},"defaultModel":G4,"defaultEffort":T,...w2?.["accessMode"]?{"accessMode":w2["accessMode"]}:{},...w2?.["approvalMode"]?SUt(j7):{},...w2?.["askTool"]!==void 0?{"askTool":w2["askTool"]}:{},...w2?.["planMode"]!==void 0?{"planMode":w2["planMode"]}:{},...w2?.["thinkingDisplay"]?{"thinkingDisplay":w2["thinkingDisplay"]}:{},...w2?.["outputStyle"]?{"outputStyle":w2["outputStyle"]}:{},...j7==="claude"?{"outputStyles":await SOn()}:{},...j7==="codex"?{"outputStyles":[...A7n]}:{},...j7==="codex"?mwc():{},...w2?.["serviceTier"]?{"serviceTier":w2["serviceTier"]}:{},...w2?.["contextWindow"]!==void 0?{"contextWindow":w2["contextWindow"]}:{},...w2?.["autoCompactPercent"]!==void 0?{"autoCompactPercent":w2["autoCompactPercent"]}:{},...w2?.["defaultSubAgent"]!==void 0?{"defaultSubAgent":w2["defaultSubAgent"]}:{}}}',
    'class RouterHost{handle(d2,c4){switch(d2["type"]){case"setAgentDefaults":{let T=this["host"]["setAgentDefaults"](d2["agent"],{"model":d2["model"],"effort":d2["effort"],"accessMode":d2["accessMode"],"approvalMode":d2["approvalMode"],"askTool":d2["askTool"],"planMode":d2["planMode"],"thinkingDisplay":d2["thinkingDisplay"],"outputStyle":d2["outputStyle"],"serviceTier":d2["serviceTier"],"contextWindow":d2["contextWindow"],"autoCompactPercent":d2["autoCompactPercent"],"defaultSubAgent":d2["defaultSubAgent"]});c4["client"]["send"]({"type":"agentDefaults",...T}),d2["thinkingDisplay"]!==void 0&&this["fanDisplayPrefs"]();break}}}}',
    'function dKi(a3){return{"id":"mirasim-claude-workflow","contributeSpawn":async({agent:b6,mode:c4,effort:d2})=>b6!=="claude"||c4!=="run"?null:await a3(d2??null)?{"env":{"CLAUDE_WORKFLOW":"1"}}:null}}',
    'function FSn(a3,b6){let c4=b6["runAs"]&&b6["runAs"]["refuse"]===void 0?b6["runAs"]:null,d2=Z5a(b6["launchVolatile"]);return JSON["stringify"]([c4?c4["bin"]+" "+c4["uid"]+":"+c4["gid"]+" "+c4["cwd"]+(c4["wrap"]?.["length"]?" "+JSON["stringify"](c4["wrap"]):""):a3,b6["workdir"],b6["model"]??null,b6["effort"]??null,b6["modelFallback"]==="forbid"?"forbid":null,Lns(b6["mcpConfigPath"],d2),b6["permissionMode"]??null,!!b6["steerable"],eVa(b6["extraArgs"],d2),Object["entries"](b6["env"]??{})["map"](([f4,g7])=>[f4,d2(g7)])["sort"](([f4],[g7])=>f4<g7?-1:f4>g7?1:0)])}',
    'function eVa(a3,b6){let c4=a3??[],d2=[];for(let f4=0;f4<c4["length"];f4++){if(c4[f4]==="--session-id"){f4++;continue}if(c4[f4]==="--mcp-config"&&f4+1<c4["length"]){d2["push"](c4[f4],Lns(c4[f4+1],b6)??""),f4++;continue}d2["push"](b6(c4[f4]))}return d2}',
    'function iwt(b6){let f4,g7=[],j3=[],k9=[],m4=[],q3=null,v9=null,w6=null,x4=new Set,y7=[],z3=[];for(let A7 of b6)if(A7){A7["env"]&&Object["keys"](A7["env"])["length"]&&(f4={...f4||{},...A7["env"]}),A7["extraArgs"]?.["length"]&&g7["push"](...A7["extraArgs"]),A7["configOverrides"]?.["length"]&&j3["push"](...A7["configOverrides"]);for(let B3 of A7["skillRoots"]??[])k9["includes"](B3)||k9["push"](B3);for(let D3 of A7["pathPrepend"]??[])D3&&!m4["includes"](D3)&&m4["push"](D3);if(A7["liveness"]&&(q3=A7["liveness"]),A7["runAs"]&&(v9=A7["runAs"]),A7["actor"]&&(w6=A7["actor"]),A7["actorEnv"]){for(let E4 of Object["keys"](A7["env"]??{}))x4["add"](E4)}if(A7["actorEnv"]){for(let F3 of A7["pathPrepend"]??[])F3&&!y7["includes"](F3)&&y7["push"](F3)}for(let G3 of A7["volatile"]??[])G3&&!z3["includes"](G3)&&z3["push"](G3)}if(m4["length"]){let H3=f4?.["PATH"]??process["env"]["PATH"]??"";f4={...f4||{},"PATH":[...m4,H3]["filter"](Boolean)["join"](D8r["default"]["delimiter"])}}return{"env":f4,"extraArgs":g7["length"]?g7:void 0,"configOverrides":j3["length"]?j3:void 0,"skillRoots":k9["length"]?k9:void 0,"liveness":q3,"runAs":v9,"actor":w6?{"id":w6,...x4["size"]?{"envKeys":[...x4]}:{},...y7["length"]?{"path":y7}:{}}:null,...z3["length"]?{"volatile":z3}:{}}}',
    'var SBa=16,kBa="<boot-secret>";',
    'function Z5a(a3){let b6=(a3??[])["filter"](c4=>typeof c4=="string"&&c4["length"]>=SBa);return b6["length"]?c4=>b6["reduce"]((d2,f4)=>d2["includes"](f4)?d2["split"](f4)["join"](kBa):d2,c4):c4=>c4}',
    'function Lns(a3,b6){if(!a3)return null;try{return(0,M6r["createHash"])("sha1")["update"](b6(P6r["default"]["readFileSync"](a3,"utf8")))["digest"]("hex")["slice"](0,16)}catch{return a3}}',
    'async function lht(b6,g7){let{agent:j3,workdir:k9,workspacePath:m4,sessionId:q3,effort:v9}=g7,w6=await b6["modelResolver"]["resolve"](j3,{"model":g7["model"],"profileId":null,"sessionId":q3}),x4=w6?.["model"]??g7["model"]??null,y7=await uDa(b6,j3,k9,m4,q3),z3=await Yfn(b6,j3,k9,"run",q3,x4,v9,w6?.["contextWindow"]??null),A7=iwt([{"env":w6?.["env"],"extraArgs":w6?.["extraArgs"],"configOverrides":w6?.["configOverrides"]},{"env":y7["env"]},...z3]),B3=await dDa(b6,{"agent":j3,"workdir":k9,"sessionId":q3},{...A7,"mcpServers":y7["servers"]}),{mcpServers:D3,...E4}=B3;return{"injection":w6,"model":x4,"tools":{...y7,"servers":D3??y7["servers"]},"spawn":E4}}',
  ].join('\n');
}

function buildAntigravity868Fixture() {
  return [
    'const _wrapMod = m => ({ default: m });',
    'const C = fn => { let ran = false; return () => { if (!ran) { ran = true; fn(); } }; };',
    'const _ = (m) => _wrapMod(m);',
    'var $g, Hj, wvt, gw, ire = C(() => { $g = _(require("node:fs"), 1); Hj = _(require("node:path"), 1); wvt = _(require("node:os"), 1); gw = class { constructor(a2){this["file"]=a2}["offset"]=0;["partial"]="";["lastStep"]=null;["unanswered"]=[];["answers"]=new WeakMap;["asked"]=new WeakMap;["tasks"]=new Map;["running"]=new Set;["known"]=false;["skipToEnd"](){try{this["offset"]=$g["default"]["statSync"](this["file"])["size"]}catch{this["offset"]=0}}["read"](){let b2;try{b2=$g["default"]["openSync"](this["file"],"r")}catch{return this["known"]=false,[]}try{this["known"]=true;let c2=$g["default"]["fstatSync"](b2)["size"];if(c2<=this["offset"])return[];let d2=Buffer["alloc"](c2-this["offset"]);$g["default"]["readSync"](b2,d2,0,d2["length"],this["offset"]),this["offset"]=c2;let f6=(this["partial"]+d2["toString"]("utf8"))["split"]("\\n");this["partial"]=f6["pop"]()??"";let g2=[];for(let h6 of f6)if(h6["trim"]())try{g2["push"](JSON["parse"](h6))}catch{}for(let j7 of g2)this["note"](j7);return g2}catch{return[]}finally{$g["default"]["closeSync"](b2)}}["note"](b2){this["lastStep"]=b2;let c2=b2["content"]??"";if(b2["type"]==="PLANNER_RESPONSE"){let d2=(b2["tool_calls"]??[])["map"]((f6,g2)=>({"step":b2["step_index"]??-1,"index":g2,"name":typeof f6?.["name"]=="string"?f6["name"]:"","args":RLe(f6?.["args"])}));this["asked"]["set"](b2,d2),this["unanswered"]["push"](...d2);return}if(b2["type"]==="GENERIC"){let f6=this["unanswered"]["shift"]()??null;f6&&this["answers"]["set"](b2,f6)}return}["waiting"](){return false}["callsOf"](a2){return this["asked"]["get"](a2)??[]}["callOf"](a2){return this["answers"]["get"](a2)??null}["lastIndex"](){return typeof this["lastStep"]?.["step_index"]=="number"?this["lastStep"]["step_index"]:null}["answered"](){let a2=this["lastStep"];return!!a2&&a2["type"]==="PLANNER_RESPONSE"&&a2["status"]==="DONE"&&!a2["tool_calls"]?.["length"]} }; });',
    'function RLe(a2){if(!a2||typeof a2!="object"||Array["isArray"](a2))return{};let b2={};for(let[c2,d2]of Object["entries"](a2)){if(typeof d2!="string"){b2[c2]=d2;continue}try{b2[c2]=JSON["parse"](d2)}catch{b2[c2]=d2}}return b2}',
    'function pv(a2,b2=wvt["default"]["homedir"]()){return Hj["default"]["join"](b2,".gemini","antigravity-cli","brain",a2,".system_generated")}',
    'function Eus(a2,b2){return Hj["default"]["join"](b2,".gemini","antigravity-cli","conversations",a2+".db")}',
    'function bvt(a2=wvt["default"]["homedir"]()){return(b2,c2)=>{let d2=Eus(b2,a2);return $g["default"]["existsSync"](d2)?Ka(d2,f6=>{let g2=f6["prepare"]("SELECT step_payload FROM steps WHERE idx = ?")["get"](c2);return g2?.["step_payload"]instanceof Uint8Array?g2["step_payload"]:null}):null}}',
    'function s2(a2){return a2}',
    'function vEn(a2,b2){try{let c2=Hj["default"]["join"](a2,"tasks");for(let d2 of $g["default"]["readdirSync"](c2))if($g["default"]["statSync"](Hj["default"]["join"](c2,d2))["mtimeMs"]>b2)return true}catch{}try{let f6=Hj["default"]["dirname"](Hj["default"]["dirname"](a2));for(let g2 of $g["default"]["readdirSync"](Hj["default"]["join"](a2,"subagents"))){if(!g2["endsWith"](".json"))continue;let h6=Hj["default"]["join"](f6,g2["slice"](0,-5),".system_generated","logs","transcript.jsonl");try{if($g["default"]["statSync"](h6)["mtimeMs"]>b2)return true}catch{}}}catch{}return false}',
    'function ore(a2,b2){return a2["length"]<=b2?a2:a2["slice"](0,b2)["trimEnd"]()+"\\u2026"}',
    'function Tvt(a2){return typeof a2=="string"&&a2["trim"]()?a2["trim"]():null}',
    'function Rwe(a2){return a2["replace"](/\\r\\n?/g,"\\n")["replace"](Xel,"")["trim"]()}',
    'function mQa(a2){let b2=typeof a2["created_at"]=="string"?Date["parse"](a2["created_at"]):NaN;return Number["isFinite"](b2)?b2:null}',
    'function CEn(a2){return zel["exec"](a2)?.[1]??null}',
    'function sAn(a2){return[...a2["matchAll"](Vel)]["map"](b2=>({"from":b2[1],"text":b2[2]["trim"]()}))}',
    'function Pvt(a2,b2){let c2=b2??{},d2=Tvt(c2["TypeName"]),f6=Tvt(c2["Prompt"]);return{"id":a2,"kind":d2&&d2!=="self"?d2:null,"description":Tvt(c2["Role"]),"model":null,"tools":[],"status":"running",...f6?{"prompt":ore(f6,R2e)}:{}}}',
    'function Xus(a2,b2,c2){let d2=T2e["default"]["join"](pv(a2,b2),"logs"),f6=T2e["default"]["join"](d2,"transcript_full.jsonl");return c2&&IEn["default"]["existsSync"](f6)?f6:T2e["default"]["join"](d2,"transcript.jsonl")}',
    'function Zus(b2,d2,f6,g2,h6,j7,k10,m2){let p6=Pvt(b2,d2);if(!f6)return p6["status"]="failed",j7&&(p6["report"]=ore(j7,R2e)),p6;let q10=Xus(f6,h6,true),v2=new lre(p6,f6,g2,q10,k10,m2);try{IEn["default"]["statSync"](q10)["size"]<=Kel&&v2["read"]()}catch{}return v2["settle"]("done",j7),p6}',
    'function Jus(a2,b2){return String(a2?.["Prompt"]??"")===String(b2?.["Prompt"]??"")&&String(a2?.["Role"]??"")===String(b2?.["Role"]??"")}',
    'var IEn,T2e,are,R2e,zus,Hel,Gel,Wel,Kel,zel,Vel,Yel,Jel,Xel,lre,etl,Vus,_v,Rvt,Mvt=C(()=>{"use strict";IEn=_(require("node:fs"),1),T2e=_(require("node:path"),1),ire(),are="invoke_subagent",R2e=600,zus=2e3,Hel=process["platform"]==="win32"?1e3:500,Gel=15e3,Wel=5e3,Kel=4*1024*1024,zel=/Created the following subagent:\\s*\\{[\\s\\S]*?"conversationId":\\s*"([^"]+)"/,Vel=/\\[Message\\] timestamp=\\S+ sender=(\\S+) priority=\\S+ content=([\\s\\S]*?)(?=\\n?\\[Message\\] timestamp=|\\n<\\/SYSTEM_MESSAGE>|$)/g,Yel=/^Message sent to /m,Jel=/All your subagents and background tasks have been stopped/,Xel=/^(?:(?:Created|Completed) At: [^\\n]*\\n)+/,lre=class{constructor(b6,c4,d2,f4,g7,h7,j3=(k9,m4)=>k9["name"]==="send_message"&&k9["args"]["Recipient"]===m4?Tvt(k9["args"]["Message"]):null){this["sub"]=b6,this["child"]=c4,this["parent"]=d2,this["readStep"]=g7,this["row"]=h7,this["tells"]=j3,this["log"]=new gw(f4)}["log"];["calls"]=new Map;["sent"]=0;["told"]=null;["words"]=null;["spent"]={"input":0,"output":0,"cached":0};["outputSum"]=0;["contextPeak"]=0;["firstAt"]=null;["lastAt"]=null;["read"](){let a3=this["log"]["read"]();for(let b6 of a3)this["step"](b6);return a3["length"]&&this["stamp"](),a3["length"]>0}["ended"](){return this["log"]["answered"]()}["stamp"](){let a3=this["sub"];this["firstAt"]!=null&&this["lastAt"]!=null&&(a3["durationMs"]=this["lastAt"]-this["firstAt"]),(this["outputSum"]||this["contextPeak"])&&(a3["totalTokens"]=this["outputSum"]+this["contextPeak"])}["step"](b6){let c4=mQa(b6);c4!=null&&(this["firstAt"]??=c4,this["lastAt"]=c4);let d2=this["sub"];if(b6["type"]==="PLANNER_RESPONSE"){typeof b6["model"]=="string"&&b6["model"]&&(d2["model"]=b6["model"]);let f4=j3=>typeof j3=="number"&&Number["isFinite"](j3)&&j3>=0?j3:0;this["spent"]["input"]+=f4(b6["input_tokens"]),this["spent"]["output"]+=f4(b6["output_tokens"]),this["spent"]["cached"]+=f4(b6["cache_read_tokens"]),this["outputSum"]+=f4(b6["output_tokens"]),this["contextPeak"]=Math["max"](this["contextPeak"],f4(b6["input_tokens"])+f4(b6["cache_read_tokens"])+f4(b6["output_tokens"]));let g7=s2(b6["content"]??"",this["child"],b6["step_index"],this["readStep"])["trim"](),h7=this["log"]["callsOf"](b6);for(let j3 of h7){let k9=this["row"](j3);this["calls"]["set"](j3["step"]+":"+j3["index"],d2["tools"]["length"]),d2["tools"]["push"]({"id":this["child"]+":"+j3["step"]+":"+j3["index"],"name":k9["name"],"summary":k9["summary"],...k9["input"]?{"input":ore(k9["input"],zus)}:{}}),this["told"]=this["tells"](j3,this["parent"])??this["told"]}g7&&(this["words"]=g7,d2["text"]=ore(g7,R2e)),(g7||h7["length"])&&(d2["textIsLatest"]=!!g7&&!h7["length"]);return}if(b6["type"]==="GENERIC"){let m4=this["log"]["callOf"](b6),n7=m4?this["calls"]["get"](m4["step"]+":"+m4["index"]):void 0,p2=Rwe(s2(b6["content"]??"",this["child"],b6["step_index"],this["readStep"]));n7!=null&&p2&&(d2["tools"][n7]={...d2["tools"][n7],"result":ore(p2,zus)}),m4?.["name"]==="send_message"&&m4["args"]["Recipient"]===this["parent"]&&Yel["test"](p2)&&this["sent"]++}}["settle"](a3,b6){let c4=this["sub"];c4["status"]=a3;let d2=b6??this["told"]??this["words"];d2&&(c4["report"]=ore(d2,R2e)),delete c4["text"],delete c4["textIsLatest"]}},etl=/\\n<truncated \\d+ bytes>(?:\\n|$)/,Vus=6,_v=a3=>a3["step"]+":"+a3["index"],Rvt=class{constructor(a3){this["opts"]=a3,this["parentLog"]=new gw(T2e["default"]["join"](a3["brain"],"logs","transcript.jsonl")),this["parentLog"]["skipToEnd"]()}["parentLog"];["subs"]=[];["byCall"]=new Map;["candidates"]=[];["asked"]=new Map;["answered"]=new Map;["timer"]=null;["onWire"](a3,b6){this["subs"]["some"](c4=>c4["sub"]["id"]===a3)||(this["candidates"]["push"]({"id":a3,"args":b6??{},"at":Date["now"]()}),this["arm"](),this["poll"]())}["onHeld"](a3,b6){let c4=_v(b6);this["byCall"]["has"](c4)||(this["asked"]["delete"](c4),this["start"](a3,b6["args"],c4),this["arm"]())}["poll"](){let a3=false,b6=new Set;try{for(let c4 of this["parentLog"]["read"]())a3=true,this["parentStep"](c4,b6);for(let d2 of this["subs"])d2["fold"]?.["read"]()&&(a3=true,b6["add"](d2))}catch{}for(let f4 of this["subs"])this["settle"](f4)&&b6["add"](f4);for(let g7 of b6)this["emitSub"](g7);return a3}["alive"](){let a3=Date["now"]();return this["subs"]["some"](b6=>b6["sub"]["status"]==="running")||this["candidates"]["some"](b6=>a3-b6["at"]<Wel)}["leaveRunning"](){this["stop"]();let a3=[];for(let b6 of this["subs"])b6["sub"]["status"]==="running"&&(a3["push"](b6["sub"]["id"]),b6["sub"]["status"]="done",b6["sub"]["report"]="(still running in the background)",delete b6["sub"]["text"],delete b6["sub"]["textIsLatest"],this["emitSub"](b6));return a3}["stop"](){this["timer"]&&clearInterval(this["timer"]),this["timer"]=null}["arm"](){this["timer"]||(this["timer"]=setInterval(()=>this["poll"](),Hel),this["timer"]["unref"]?.())}["start"](a3,b6,c4){let d2={"sub":{...Pvt(a3,b6),"startedAt":Date["now"]()},"key":c4,"fold":null,"heard":0,"report":null,"endedAt":null,"closed":false};this["subs"]["push"](d2),this["byCall"]["set"](c4,d2);let f4=this["answered"]["get"](c4);return this["answered"]["delete"](c4),f4&&this["bind"](d2,f4["child"],f4["failure"]),this["emitSub"](d2),d2}["bind"](a3,b6,c4){if(!b6){a3["closed"]=true,a3["sub"]["status"]="failed",c4&&(a3["sub"]["report"]=ore(c4,R2e));return}a3["fold"]=new lre(a3["sub"],b6,this["opts"]["parent"],Xus(b6,this["opts"]["home"],false),this["opts"]["readStep"],this["opts"]["row"])}["parentStep"](b6,c4){let d2=b6["content"]??"";if(b6["type"]==="PLANNER_RESPONSE"){for(let f4 of this["parentLog"]["callsOf"](b6)){if(f4["name"]!==are)continue;let g7=_v(f4);if(this["byCall"]["has"](g7))continue;let h7=this["candidates"]["findIndex"](k9=>Jus(k9["args"],f4["args"]));if(h7<0){this["asked"]["set"](g7,f4);continue}let[j3]=this["candidates"]["splice"](h7,1);this["start"](j3["id"],j3["args"],g7)}for(let[k9,m4]of this["asked"]){let n7=this["candidates"]["findIndex"](q3=>Jus(q3["args"],m4["args"]));if(n7<0)continue;let[p2]=this["candidates"]["splice"](n7,1);this["asked"]["delete"](k9),this["start"](p2["id"],p2["args"],k9)}return}if(b6["type"]==="GENERIC"){let q3=this["parentLog"]["callOf"](b6);if(!q3)return;if(q3["name"]===are){let u2=CEn(d2),v9=u2?null:Rwe(d2)||"invoke_subagent failed",w6=this["byCall"]["get"](_v(q3));if(!w6){this["answered"]["set"](_v(q3),{"child":u2,"failure":v9});return}this["bind"](w6,u2,v9),c4["add"](w6);return}if(q3["name"]==="manage_subagents"&&String(q3["args"]["Action"]??"")["toLowerCase"]()==="kill"&&b6["status"]!=="ERROR"){let x4=Array["isArray"](q3["args"]["ConversationIds"])?q3["args"]["ConversationIds"]["map"](String):[];for(let y7 of this["subs"])!y7["fold"]||!x4["includes"](y7["fold"]["child"])||y7["sub"]["status"]!=="running"||(y7["closed"]=true,y7["fold"]["settle"]("done",y7["report"]??Rwe(d2)),c4["add"](y7))}return}if(b6["type"]==="SYSTEM_MESSAGE"){if(Jel["test"](d2)){for(let z3 of this["subs"])z3["sub"]["status"]==="running"&&(z3["closed"]=true,z3["fold"]?z3["fold"]["settle"]("done",z3["report"]):z3["sub"]["status"]="done",c4["add"](z3));return}for(let A7 of sAn(s2(d2,this["opts"]["parent"],b6["step_index"],this["opts"]["readStep"]))){let B3=this["subs"]["find"](D3=>D3["fold"]?.["child"]===A7["from"]);B3&&(B3["heard"]++,A7["text"]&&(B3["report"]=A7["text"]),c4["add"](B3))}}}["settle"](a3){let b6=a3["fold"];return a3["closed"]||!b6?false:b6["ended"]()?(a3["endedAt"]??=Date["now"](),a3["sub"]["status"]!=="running"||a3["heard"]<b6["sent"]&&Date["now"]()-a3["endedAt"]<Gel?false:(b6["settle"]("done",a3["report"]),true)):(a3["endedAt"]=null,a3["sub"]["status"]==="running"?false:(a3["sub"]["status"]="running",delete a3["sub"]["report"],true))}["emitSub"](a3){this["opts"]["emit"]({"type":"subagent","subagent":{...a3["sub"],"tools":[...a3["sub"]["tools"]]}})}}});',
    'var C5l="1.5.9",E5l="1.5.13",x5l={"claude":[{"name":"compact"}],"antigravity":[{"name":"compact","description":"Compact the conversation context","minVersion":C5l},{"name":"swarm","description":"Split the work across several agents that hand off on a shared board. Uses a lot of quota","minVersion":E5l}]};',
    'function l7s(){return[]}function a7s(a3,b6){return(x5l[a3]??[])["map"](c4=>!c4["minVersion"]||b6==="1.5.21"?c4:{...c4,"unavailable":{"agent":a3,"needsVersion":c4["minVersion"],"installedVersion":b6}})}function h7s(){return[]}async function Fie(){return "1.5.21"}',
    'function ot(a3){let[agent,sessionId]=a3.split(":");return{agent,sessionId}}',
    'var s9e=_wrapMod({homedir:()=>mockHome});',
    'function dti(){return[{"id":"claude-tool"}]}function Wti(){return"claude-report"}',
    'class BaseRunner{["onNotification"](){}}',
    'class AgyRunner extends BaseRunner{["records"]=new Map;["failures"]=new Map;["speaking"]=[];["readTaken"](){}["flushBoardLine"](){}["reportCalls"](){}["answerMcp"](){}["closeRow"](){}["onNotification"](b6,e2,g7,j3,k9){let m4=b6==="session/update"?e2?.["update"]??e2:null,n7=this["records"]["get"](g7);n7&&this["readTaken"](g7,n7,k9),n7&&m4?.["sessionUpdate"]==="usage_update"&&typeof m4["used"]=="number"&&(n7["agyUsed"]=true),n7&&(m4?.["sessionUpdate"]==="agent_message_chunk"||m4?.["sessionUpdate"]==="agent_thought_chunk"||m4?.["sessionUpdate"]==="tool_call")&&(n7["wireAt"]=Date["now"]());let q3=n7?.["held"];if(m4?.["sessionUpdate"]==="user_message_chunk"&&(q3&&Object["assign"](q3,{"words":"","thought":"","rows":[]}),n7&&!n7["echoed"]&&(n7["echoed"]=true,n7["wireIds"]["length"]=0,n7["mcp"]["resetWire"]()),g7["text"]&&!g7["steered"]&&!g7["text"]["endsWith"]("\\n")&&super["onNotification"](b6,{"update":{"sessionUpdate":"agent_message_chunk","content":{"type":"text","text":"\\n\\n"}}},g7,j3,k9)),q3&&(m4?.["sessionUpdate"]==="agent_message_chunk"||m4?.["sessionUpdate"]==="agent_thought_chunk")){let w6=m4["sessionUpdate"]==="agent_message_chunk"?"words":"thought";if(q3[w6]){let x4=lc(m4["content"]),{owed:y7,show:z3}=N7r(q3[w6],x4);if(q3[w6]=y7,!z3)return;z3!==x4&&(m4={...m4,"content":{"type":"text","text":z3}},e2={"update":m4})}}if(q3&&(m4?.["sessionUpdate"]==="tool_call"||m4?.["sessionUpdate"]==="tool_call_update")&&typeof m4["toolCallId"]=="string"){let A7=!g7["toolIdentity"]?.["has"](m4["toolCallId"])&&m4["sessionUpdate"]==="tool_call"?q3["rows"]["findIndex"](D3=>D3["name"]===(m4["name"]??"")):-1;A7>=0&&q3["alias"]["set"](m4["toolCallId"],q3["rows"]["splice"](0,A7+1)[A7]["id"]);let B3=q3["alias"]["get"](m4["toolCallId"]);if(B3){if((m4["status"]==="completed"||m4["status"]==="failed")&&g7["backgroundTasks"]?.["delete"](B3),!g7["toolIdentity"]?.["has"](B3))return;m4={...m4,"toolCallId":B3},e2={"update":m4}}}if(n7&&(m4?.["sessionUpdate"]==="tool_call"||m4?.["sessionUpdate"]==="tool_call_update")&&typeof m4["toolCallId"]=="string"&&typeof m4["name"]=="string"&&n7["edits"]["note"](m4["toolCallId"],m4["name"],m4["rawInput"]??m4["args"]),m4?.["sessionUpdate"]==="tool_call"&&n7&&typeof m4["toolCallId"]=="string"&&!g7["toolIdentity"]?.["has"](m4["toolCallId"])&&(n7["wireIds"]["push"](m4["toolCallId"]),typeof m4["name"]=="string"&&n7["mcp"]["noteWire"](m4["toolCallId"],m4["name"],m4["rawInput"]??m4["args"]),m4["name"]===are&&n7["subs"]["onWire"](m4["toolCallId"],m4["rawInput"]??m4["args"]),m4["name"]==="swarm"&&n7["swarm"]["arm"]()),m4?.["sessionUpdate"]==="agent_message_chunk"){let D3=this["failures"]["get"](g7);if(uXr["test"](lc(m4["content"]))){this["failures"]["set"](g7,m4);return}D3&&(this["failures"]["delete"](g7),super["onNotification"](b6,{"update":D3},g7,j3,k9))}if(n7&&m4?.["sessionUpdate"]==="agent_message_chunk"){let E4=lc(m4["content"]),F3=n7["boardLine"]["push"](E4);if(!F3)return;F3!==E4&&(e2={"update":{...m4,"content":{"type":"text","text":F3}}})}else n7&&(m4?.["sessionUpdate"]==="tool_call"||m4?.["sessionUpdate"]==="agent_thought_chunk")&&this["flushBoardLine"](g7,n7,k9);this["speaking"]=n7?.["servers"]??[],super["onNotification"](b6,e2,g7,j3,k9),m4?.["sessionUpdate"]==="tool_call"&&n7&&(this["reportCalls"](g7,n7,k9),this["answerMcp"](g7,n7,k9));let v9=m4?.["toolCallId"];if(m4?.["sessionUpdate"]==="tool_call_update"&&n7&&typeof v9=="string"&&n7["mcp"]["isMcp"](v9)&&(m4["status"]==="completed"||m4["status"]==="failed")&&!lc(m4["content"])["trim"]()&&m4["rawOutput"]==null&&(n7["mcpOwed"]["add"](v9),this["answerMcp"](g7,n7,k9)),m4?.["sessionUpdate"]==="tool_call_update"&&n7&&typeof v9=="string"){let G3=n7["edits"]["ended"](v9,m4["status"],m4["content"]);G3&&this["closeRow"](v9,"done",G3,g7,k9)}m4?.["sessionUpdate"]==="tool_call_update"&&(m4["status"]==="completed"||m4["status"]==="failed")&&g7["backgroundTasks"]?.["delete"](m4["toolCallId"])}}',
    'class Host{["resolveManagedWorkdir"](w){return w}["fileAccessRoots"](){return[]}async["listSkillsSoon"](){return[]}async["nativeIdForSession"](k){return ot(k).sessionId}async["nativeWorkdirForSession"](){return mockHome}async["getCommands"](b6,c4,d2=true){let f4=new Set,g7=[];for(let h7 of l7s(b6))f4["has"](h7["name"])||(f4["add"](h7["name"]),g7["push"](h7));for(let j3 of a7s(b6,await Fie(b6)))f4["has"](j3["name"])||(f4["add"](j3["name"]),g7["push"]({"name":j3["name"],"description":j3["description"],"source":"builtin",...j3["unavailable"]?{"unavailable":j3["unavailable"]}:{}}));for(let k9 of h7s(b6,this["resolveManagedWorkdir"](c4),void 0,d2?void 0:m4=>Tl(this["fileAccessRoots"](),m4)))f4["has"](k9["name"])||(f4["add"](k9["name"]),g7["push"](k9));for(let m4 of await this["listSkillsSoon"](void 0,c4,d2))f4["has"](m4["name"])||(f4["add"](m4["name"]),g7["push"]({"name":m4["name"],"description":m4["description"]??m4["label"]??void 0,"source":"skill","scope":m4["scope"],"store":m4["source"]}));return g7}async["readSubAgentTrail"](a3,b6){let{agent:c4}=ot(a3);return c4!=="claude"?null:dti(await this["nativeWorkdirForSession"](a3),await this["nativeIdForSession"](a3),b6)}async["readSubAgentReport"](a3,b6){let{agent:c4}=ot(a3);return c4!=="claude"?null:Wti(await this["nativeIdForSession"](a3),await this["nativeWorkdirForSession"](a3),s9e["default"]["homedir"](),b6)}}',
    // 0.0.868 Nbi history module initializer: no direct node:fs import, Ii() precedes Mvt(), Nvt(), ire(), and initializes Obi/Bbi for Mbi.
    'var Ii=C(()=>{}),Nvt=C(()=>{}),Cvt=C(()=>{}),ne=C(()=>{}),Hw=C(()=>{}),Vy=C(()=>{}),l0=C(()=>{});',
    'function Wj(a2){return{"name":a2["name"],"summary":a2["name"],"input":a2["rawInput"]||{}}}',
    'function Svt(){return{"toolInput":(_b,inp)=>JSON["stringify"](inp||{})}}',
    'function Mbi(a2){let b2=Wj({"name":a2["name"]||"tool","rawInput":a2["args"]},null)??{"name":a2["name"],"summary":a2["name"],"input":{}};return{"name":b2["name"],"summary":b2["summary"],"input":Obi(b2,b2["input"])}}',
    'function a0(a2,b2){a2["subAgents"]["set"](b2["id"],b2)}',
    'function NCcStep(aS,aT,aV,at,q10,v2,W){let aU=at["content"]??"";let bf=at["status"]==="ERROR"?null:CEn(aU),bg=Zus(aT,aV,bf,q10,v2,bf?null:Rwe(aU)["trim"]()||null,Bbi,Mbi);a0(aS,bg),bf&&W["set"](bf,{"draft":aS,"sub":bg});return bg}',
    'var J2t,ECc,xCc,_Cc,TCc,RCc,PCc,pnr,Obi,Bbi,MCc,DCc,Nbi=C(()=>{"use strict";J2t=_(require("node:path"),1),Ii(),Mvt(),Nvt(),ire(),Cvt(),ne(),Hw(),Vy(),l0(),ECc=/^[A-Za-z0-9][A-Za-z0-9-]*$/,xCc=/<USER_REQUEST>\\n?([\\s\\S]*?)\\n?<\\/USER_REQUEST>/,_Cc=/\\n?\\[(?:The image above is also on disk at|Attached image \\u2014 open it with view_file to see it): [^\\]\\n]+\\]/g,TCc=/running as a background task with task id: (\\S+)/,RCc=4e3,PCc=200,pnr=600,Obi=Svt(()=>[])["toolInput"],Bbi=()=>null,MCc=(a2,b2)=>"agy-"+a2+"-"+b2,DCc=a2=>a2["created_at"]&&Date["parse"](a2["created_at"])||0});',
    'var VDi=_wrapMod({homedir:()=>mockHome}),ELc=128*1024,xLc=new Set(["toolSummary","toolAction"]),tPe={"input":null,"result":null},_Lc=/^agy-(?:held-)?(\\d+)-(\\d+)$/;',
    'function YJn(a2,b2){let g2=Object["fromEntries"](Object["entries"](a2["args"])["filter"](([h6])=>!xLc["has"](h6)));return{"input":Object["keys"](g2)["length"]?JSON["stringify"](g2,null,2):null,"result":b2?b2["content"]:null}}',
    'function TLc(b2,c2,d2,f6){if(!b2)return tPe;let g2=pv(b2,f6),h6=new gw(g2+"/logs/transcript.jsonl"),j7=h6["read"]();if(!h6["known"])return tPe;let k10=null;for(let m2 of j7)if(!k10&&m2["type"]==="PLANNER_RESPONSE"&&m2["step_index"]===c2)k10=h6["callsOf"](m2)[d2]??null;else{if(k10&&m2["type"]==="GENERIC"&&h6["callOf"](m2)===k10)return YJn(k10,m2)}return k10?YJn(k10,null):tPe}',
    'function YDi(b2,j7,k10,q10=VDi["default"]["homedir"]()){let v2=_Lc["exec"](j7);if(v2)return TLc(b2,Number(v2[1]),Number(v2[2]),q10);let x4=k10["findIndex"](K3=>K3["id"]===j7),z3=k10[x4],A7=z3?/^mcp__(.+?)__/["exec"](z3["name"])?.[1]:void 0;if(!z3||!A7||!b2)return tPe;let B3=K3=>K3["name"]===z3["name"]&&K3["summary"]===z3["summary"],D3=k10["slice"](0,x4)["filter"](B3)["length"],E4=pv(b2,q10),F3=new gw(E4+"/logs/transcript.jsonl"),G3=F3["read"]();if(!F3["known"])return tPe;let H3=new Map,I9=[];for(let K3 of G3)if(K3["type"]==="PLANNER_RESPONSE")for(let L4 of F3["callsOf"](K3)){let N3=i2({"name":L4["name"],"rawInput":L4["args"]},null,[A7]);N3&&N3["name"]===z3["name"]&&N3["summary"]===z3["summary"]&&I9["push"](L4)}else{if(K3["type"]==="GENERIC"){let O3=F3["callOf"](K3);O3&&H3["set"](O3,K3)}}let J3=I9[D3];return J3?YJn(J3,H3["get"](J3)??null,b2,E4,q10):tPe}',
  ].join('\n');
}

function buildSplit868Assets() {
  const select868 = 'function la({value:e,options:t,onChange:n,className:s,placeholder:a="—",disabled:r=!1,readOnly:i=!1,size:l="md",leading:c,mono:d=!1,variant:u="input",collapseWhenSingle:h=!0,align:f="start",valueContent:m,ariaLabel:g,menuMinWidth:x}){const b=l==="sm",w=u==="ghost",v=p.useId(),y=t.find(q=>q.value===e),A=i||h&&t.length<=1,[N,j]=p.useState(!1),S=p.useRef(null),M=p.useRef(null),P=p.useRef(null),{mounted:C,leaving:T}=ia(N,el),R=px(N&&!T),E=CN(N,S,{maxHeight:420,holdWhileClosed:!0,align:f,minWidth:x,onAnchorHidden:()=>j(!1)}),[O,I]=p.useState(-1);p.useEffect(()=>{if(!N)return;const q=Q=>{t7(S.current,Q.target)||t7(M.current,Q.target)||j(!1)},X=Q=>{Q.key==="Escape"&&(Q.stopPropagation(),j(!1))};return document.addEventListener("pointerdown",q,!0),document.addEventListener("keydown",X,!0),()=>{document.removeEventListener("pointerdown",q,!0),document.removeEventListener("keydown",X,!0)}},[N]);const D=!!E;if(p.useEffect(()=>{!N||!D||O<0||M.current?.querySelector(`[data-index="${O}"]`)?.scrollIntoView({block:"nearest"})},[N,D,O]),A)return o.jsxs("div",{className:k("flex w-full items-center rounded-md text-fg-5",w?"text-fg-4":"border border-edge bg-panel-alt shadow-none",b?"h-7 gap-1.5 px-2 text-[11px]":"h-9 gap-2 px-3 text-[13px]",r&&"cursor-not-allowed",s),children:[c&&o.jsx("span",{className:"shrink-0 text-fg-4",children:c}),o.jsx("span",{className:k("min-w-0 flex-1 truncate",d&&"font-mono",!y&&"text-fg-5"),children:m??(y?.short||y?.label||a)})]});const L=q=>{r||t.some(X=>X.value===q&&X.disabled)||(n(q),j(!1))},z=q=>{I(q),j(!0)},W=q=>{if(r)return;const X=t.findIndex(Q=>Q.value===e&&!Q.disabled);if(!N){q.key==="ArrowDown"||q.key==="Enter"||q.key===" "?(q.preventDefault(),z(X>=0?X:d6(t,1))):q.key==="ArrowUp"&&(q.preventDefault(),z(X>=0?X:d6(t,-1)));return}switch(q.key){case"ArrowDown":q.preventDefault(),I(Q=>uV(Q,t,1));break;case"ArrowUp":q.preventDefault(),I(Q=>uV(Q,t,-1));break;case"Home":q.preventDefault(),I(d6(t,1));break;case"End":q.preventDefault(),I(d6(t,-1));break;case"Enter":case" ":q.preventDefault(),O>=0&&t[O]&&L(t[O].value);break;case"Tab":O>=0&&t[O]&&L(t[O].value);break}},F=C&&E?wn.createPortal(o.jsx("div",{ref:M,id:T?void 0:v,role:"listbox","aria-hidden":T||void 0,"data-select-menu":"",className:k("fixed z-[220] overflow-hidden rounded-lg border border-[var(--edge-strong)] bg-[var(--th-dropdown)] p-1 shadow-[0_4px_12px_rgba(0,0,0,0.15),0_16px_40px_rgba(0,0,0,0.28)]",sne(E,T)),style:EI(E),children:o.jsxs("div",{ref:P,className:"relative isolate overflow-y-auto",style:{maxHeight:E.maxHeight},onMouseLeave:()=>I(-1),children:[o.jsx(mx,{containerRef:P,selector:O>=0?`[data-index="${O}"]`:"",mode:"sync",active:R,trackKey:O,snapKey:N?1:0,className:k("bg-layer-hover",b?"rounded-md":"rounded-lg")}),t.map((q,X)=>{const Q=!!q.disabled,te=q.value===e&&!Q,V=X===O&&!Q;return o.jsxs(p.Fragment,{children:[q.group&&q.group!==t[X-1]?.group&&o.jsxs("div",{role:"presentation",className:k("flex items-center gap-2 px-2.5 pb-1 text-[10.5px] font-medium text-fg-4",X>0?"mt-1.5 pt-1":"pt-1"),children:[o.jsx("span",{className:"shrink-0",children:q.group}),o.jsx("span",{className:"h-px flex-1 bg-[var(--edge-subtle)]","aria-hidden":"true"})]}),o.jsxs("button",{type:"button",role:"option",id:`${v}-opt-${X}`,"data-index":X,"data-value":q.value,"aria-selected":te,"aria-label":q.group||q.badge?[q.group,q.label,q.badge].filter(Boolean).join(" · "):void 0,disabled:Q,"aria-disabled":Q||void 0,tabIndex:-1,onClick:()=>L(q.value),onMouseEnter:()=>{Q||I(X)},className:k("flex w-full items-start text-left transition-colors duration-[var(--dur-2)]",b?"gap-1.5 rounded-md px-2.5 py-1.5 text-[12px]":"gap-2 rounded-lg px-3 py-2 text-[13px]",Q?"cursor-not-allowed text-fg-5":te?"text-fg":"text-fg-3",V&&(R?"text-fg":"bg-layer-hover text-fg")),children:[q.icon&&o.jsx("span",{"aria-hidden":"true",className:"flex h-[1.4em] shrink-0 items-center",children:q.icon}),o.jsxs("div",{className:"min-w-0 flex-1",children:[o.jsxs("div",{className:"flex items-baseline gap-2",children:[q.badge?o.jsxs("span",{className:"flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5",children:[o.jsx("span",{className:k("min-w-0 [overflow-wrap:anywhere]",d&&"font-mono"),children:q.label}),o.jsx(Ws,{size:"xs",tone:"muted",children:q.badge})]}):o.jsx("span",{className:k("min-w-0 flex-1 truncate",d&&"font-mono"),children:q.label}),q.meta&&o.jsx("span",{className:"shrink-0 font-mono text-[11px] text-fg-4",children:q.meta})]}),q.description&&o.jsx("div",{className:"mt-0.5 truncate font-mono text-[11px] leading-relaxed text-fg-4",children:q.description})]}),te&&o.jsx(Gt,{size:14,strokeWidth:2,className:"mt-0.5 shrink-0 text-fg-4"})]})]},q.value)})]})}),document.body):null;return o.jsxs("div",{ref:S,className:k("relative",s),children:[o.jsxs("button",{type:"button",disabled:r,"aria-haspopup":"listbox","aria-label":g,"aria-expanded":N,"aria-controls":N?v:void 0,"aria-activedescendant":N&&O>=0?`${v}-opt-${O}`:void 0,onKeyDown:W,onClick:()=>{if(N){j(!1);return}z(t.findIndex(q=>q.value===e))},className:k("flex w-full items-center rounded-md text-left text-fg outline-none",m?"h-auto min-h-9 gap-2 px-2 py-2 pr-7 text-[12px]":b?"h-7 gap-1.5 px-2 pr-7 text-[11px]":"h-9 gap-2 px-3 pr-8 text-[13px]","transition-[border-color,box-shadow,background] duration-[var(--dur-2)]",w?k("hover:bg-[var(--surface-3)] focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)]","disabled:cursor-not-allowed disabled:text-fg-5 disabled:hover:bg-transparent",N&&"bg-[var(--surface-3)]"):k("border border-control-border bg-control shadow-sm","hover:border-control-border-h hover:bg-control-h","focus-visible:border-control-border-h","disabled:cursor-not-allowed disabled:bg-panel-alt disabled:border-edge disabled:text-fg-5","disabled:shadow-none disabled:hover:border-edge disabled:hover:bg-panel-alt",N&&"border-control-border-h bg-control-h")),children:[c&&o.jsx("span",{className:"shrink-0 text-fg-4",children:c}),o.jsx("span",{className:k("min-w-0 flex-1 truncate",d&&"font-mono",!y&&"text-fg-5"),children:m??(y?.short||y?.label||a)}),o.jsx("span",{className:k("pointer-events-none absolute inset-y-0 flex items-center text-fg-4 transition-transform duration-[var(--dur-2)]",b?"right-2":"right-3",N&&"rotate-180"),children:o.jsx(Fs,{size:b?12:14,strokeWidth:2})})]}),F]})}';
  const owner = [
    'import{j as o,r as p}from"./react-vendor-NrB_b0s1.js";',
    'function xt(){const e=p.useContext(Fse);if(!e)throw new Error("useWorkbenchHost must be used inside <Workbench> (WorkbenchHostProvider)");return e}',
    'function CHt({value:e,children:t}){return o.jsx(Fse.Provider,{value:e,children:t})}',
    'function g3(e,t){if(Object.is(e,t))return!0;if(typeof e!="object"||typeof t!="object"||e===null||t===null||Array.isArray(e)!==Array.isArray(t))return!1;if(Array.isArray(e))return e.length===t.length&&e.every((a,r)=>g3(a,t[r]));const n=Object.keys(e),s=Object.keys(t);return n.length===s.length&&n.every(a=>Object.prototype.hasOwnProperty.call(t,a)&&g3(e[a],t[a]))}',
    'function rn(e,t,n,s={}){const{match:a,rejectOnError:r=!0,matchError:i,timeoutMs:l=15e3}=s;return new Promise((c,d)=>{let u=!1,h=null;const f=e.onFrame(g=>{if(!u){if(g.type===n){const x=g;if(a&&!a(x))return;m(()=>c(x));return}r&&g.type==="error"&&(!i||i(g))&&m(()=>d(Object.assign(new Error(g.message),g.code?{code:g.code}:{},g.refusal?{refusal:g.refusal}:{},g.folder?{folder:g.folder}:{},g.linked?{linked:g.linked}:{})))}}),m=g=>{u=!0,h!==null&&clearTimeout(h),f(),g()};l>0&&(h=setTimeout(()=>{u||m(()=>d(new Error(`No ${n} reply after ${l}ms`)))},l)),e.post(t)})}',
    select868,
    'const Z={setState(){}};',
    'function bind(r){switch(r.type){case"catalog":{const i={models:r.models,effort:r.effort,effortByModel:r.effortByModel,defaultModel:r.defaultModel,defaultEffort:r.defaultEffort,approvalMode:r.approvalMode,routeByModel:r.routeByModel,unlistedDefault:r.unlistedDefault,modelsFloor:r.modelsFloor,rosterFloor:r.rosterFloor,modelsUnread:r.modelsUnread,ownOnlyModels:r.ownOnlyModels,quotaFactorByModel:r.quotaFactorByModel,quotaRatioByModel:r.quotaRatioByModel,agentModes:r.agentModes,defaultAgentMode:r.defaultAgentMode,serviceTiersByModel:r.serviceTiersByModel,serviceTier:r.serviceTier};Z.setState(l=>g3(l.catalogs[r.agent],i)?l:{catalogs:{...l.catalogs,[r.agent]:i}});break}}}',
    'export{Z as u,xt as J,rn as b8,la as eU,CHt as W};',
  ].join('\n');

  const input = [
    'import{j as t,r as d}from"./react-vendor-NrB_b0s1.js";',
    'import{u as ae,J as Ue,b8 as at,eU as Fs,W as Wte}from"./triage-pending-Bf25Tby3.js";',
    'import{p as Bs}from"./react-dom.js";',
    'const Modal=()=>Bs.createPortal(t.jsx("div",{}),document.body);',
    'function Fde({agent:e,agentLabel:n,model:s,modelTitle:a,routeLeg:r,routeWord:o,routeProvider:i=!1,credit:l=null,workspace:c,checkout:u,efforts:p,effort:h,onEffort:f,stripAnchorRef:m,open:x,onOpen:v,disabled:b,tail:g,right:k,rightKey:y,speed:w,t:j}){const N=d.useRef(null),[S,C]=d.useState(!1),$=p.find(z=>z.id===h)?.label||h||null,E=s?Q$(r,i,l):null,P=p.findIndex(z=>z.id===h),M=!!f&&yv(p).length>1,A=S&&M&&!b&&!x;d.useEffect(()=>{x&&C(!1)},[x]);const I=d.useRef(null);d.useLayoutEffect(()=>{const z=N.current;if(!z)return;const G=Ple(z);return I.current=G,()=>{I.current=null,G.stop()}},[]);const O=!!g,J=!!k;d.useLayoutEffect(()=>{I.current?.reprobe()},[s,$,E,O,J,y]);const V=[n,a??s,o,$,c,u].filter(Boolean).join(", "),U=t.jsx(qp,{size:Dle,index:P,count:p.length,ultra:h==="ultra"}),q=$?t.jsx("span",{"data-route-effort-word":"",className:T(h==="ultra"&&Up),children:$}):null;return t.jsxs(t.Fragment,{children:[t.jsxs("div",{ref:N,"data-composer":"route",onClick:b?void 0:v,className:"flex w-full items-stretch overflow-hidden text-fg-3",children:[t.jsxs("button",{type:"button","data-composer-btn":"route","data-route-pick":"model",onClick:z=>{z.stopPropagation(),v()},disabled:b,"aria-expanded":x,title:V,"aria-label":`${j("hub.selectModel")}: ${V}`,className:"flex min-w-0 items-center text-left",style:{gap:_le},children:[t.jsxs("span",{"data-route-agent":!0,className:"relative flex shrink-0 items-center",style:E?{marginRight:jb}:void 0,children:[t.jsx(qt,{brand:e,size:Ole}),E&&t.jsx(Wle,{kind:E,word:o??null,leg:r})]}),s&&t.jsx("span",{"data-route-model":!0,className:"min-w-0 truncate text-fg-2",title:a??void 0,children:s}),t.jsx(HN,{open:x})]}),$&&t.jsx("span",{"aria-hidden":!0,"data-route-sep":"",className:"mx-0.5 h-3.5 w-px shrink-0 self-center bg-edge-default"}),$&&(M?t.jsxs("button",{type:"button","data-composer-btn":"route-effort","data-route-pick":"effort","data-route-effort":"",onMouseDown:z=>z.preventDefault(),onClick:z=>{z.stopPropagation(),C(G=>!G)},disabled:b,"aria-expanded":A,"aria-haspopup":"true","aria-label":`${j("hub.selectEffort")}: ${$}`,className:"flex shrink-0 items-center gap-1 text-fg-4",children:[U,q,w?.on&&t.jsx(uw,{level:w.level,size:13}),t.jsx(HN,{open:A})]}):t.jsxs("span",{"data-route-effort":"",className:"flex shrink-0 items-center gap-1 px-1.5 text-fg-4",children:[U,q]})),g,k&&t.jsx("div",{"data-route-right":"",className:"ml-auto flex shrink-0 items-center",onClick:z=>z.stopPropagation(),children:k})]}),M&&f&&t.jsx(Lle,{open:A,anchorRef:m??N,options:p,current:h,onSelect:f,onClose:()=>C(!1),t:j,footer:w?.rows})]})} ',
    'function Jse({current:e,options:n,onSelect:s,label:a,t:r,speed:o}){const l=un()==="sheet",{open:c,setOpen:u,ref:p,menuRef:f}=Mx();d.useEffect(()=>{if(!c||l)return;const g=b=>{b.key==="Escape"&&u(!1)};return document.addEventListener("keydown",g),()=>document.removeEventListener("keydown",g)},[c,l,u]);const m=gy(n);if(!m.length||l)return null;const h=n.find(g=>g.id===e)?.label||e||"—",x=n.findIndex(g=>g.id===e);return t.jsxs("div",{"data-composer-dense":"effort",className:"relative shrink-0",ref:p,children:[t.jsxs("button",{type:"button","data-composer-btn":"effort",onClick:()=>u(g=>!g),title:o?.on?`${a} · ${h} · ${o.on}`:`${a} · ${h}`,className:S("flex items-center gap-1 h-[28px] pl-2 pr-1.5 rounded-lg text-[11px] font-medium transition-[color,background-color,border-color,opacity] duration-[var(--dur-2)] select-none text-[var(--composer-ink-effort)]",c?"bg-panel-h border border-transparent":"hover:bg-panel-h border border-transparent"),children:[t.jsxs("span",{className:"flex items-baseline gap-1",children:[t.jsx(Pk,{size:12,children:t.jsx(Rm,{size:12,index:x,count:n.length,ultra:e==="ultra"})}),t.jsx("span",{"data-composer-dense":"effort-word",className:S("shrink-0",e==="ultra"&&Mm),children:h})]}),o?.on&&t.jsx(g1,{level:o.level,size:11}),t.jsx(Ut,{size:11,strokeWidth:2.2,className:S("text-[var(--composer-ink-quiet)] transition-transform duration-200",c&&"rotate-180")})]}),t.jsxs(b1,{open:c,anchorRef:p,menuRef:f,minWidth:o?.rows?228:156,scroll:!1,className:"p-1.5",children:[t.jsx("div",{className:"flex flex-col gap-0.5 overflow-y-auto overscroll-contain",children:m.map(g=>{const b=g.id===e,v=!!g.unavailable,k=n.findIndex(j=>j.id===g.id),y=g.id==="ultra"&&!v;return t.jsxs("button",{type:"button","data-effort-opt":g.id,"data-selected":b&&!v?"":void 0,disabled:v,"aria-disabled":v||void 0,onClick:()=>{s(g.id),u(!1)},className:S("flex w-full min-h-[28px] items-center gap-2 rounded-[7px] px-2 py-1 text-left text-[12px] transition-colors duration-[var(--dur-1)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",v?"cursor-not-allowed text-fg-5":b?"bg-[var(--brand-sel)] font-medium text-[var(--brand-cta-ink)] hover:bg-[var(--brand-sel-h)]":"text-fg-3 hover:bg-layer-hover hover:text-fg-2"),children:[t.jsx("span",{className:S("flex shrink-0 items-center",!v&&!b&&"text-fg-4"),children:t.jsx(Rm,{size:13,index:k,count:n.length,ultra:y})}),t.jsxs("div",{className:"min-w-0 flex-1",children:[t.jsx("div",{className:S("truncate",y&&Mm),children:g.label??g.id}),v&&t.jsx("div",{"data-effort-unavailable":"",className:"truncate text-[11px] text-fg-4",children:f3(g,m,r)})]}),b&&!v&&t.jsx(dt,{size:13,strokeWidth:2.5,className:"ml-auto shrink-0 text-[var(--brand-cta-ink)]"})]},g.id)})}),o?.rows]})]})}',
    'const awe=d.memo(function({t:n,active:s,draftKey:a,placeholder:r,busy:o,backgroundBusy:i,stopping:l,sending:c,agents:u,agent:p,onAgent:h,onRefreshModels:f,models:m,model:x,onModel:v,efforts:b,effort:g,onEffort:k,onSend:Go}){const Hn=un()==="sheet";return t.jsxs("div",{children:[t.jsxs("div",{ref:aa,"data-composer":"root","data-composer-agent":p||void 0,children:[Hn&&t.jsx(Fde,{agent:p,agentLabel:Ri,model:Yo,modelTitle:x,routeLeg:Ks,routeWord:ia,routeProvider:!1,credit:null,workspace:O,checkout:V,efforts:b,effort:g,onEffort:k,stripAnchorRef:aa,open:!1,onOpen:()=>{},disabled:!u.length,tail:tl,right:Ae,rightKey:"",speed:mi,t:n}),t.jsxs("div",{ref:Qn,"data-composer":"controls",className:"flex items-center gap-1 px-2.5 pb-2 pt-1",children:[t.jsx("button",{type:"button","data-composer-btn":"attach"}),t.jsx(Jse,{current:g,options:b,onSelect:k,label:n("hub.selectEffort"),t:n,speed:mi}),t.jsx("div",{className:"flex-1"}),t.jsx(Vie,{busy:o,backgroundBusy:!!i,scheduleArmed:Fs,sendReady:ra,working:Kt||c||Yr})]})]}),t.jsx(T9,{sessionKey:Ie??null}),t.jsx("div",{className:"ml-auto flex shrink-0",children:t.jsx(eS,{gauge:Ae,t:n,form:"bar"})})]})});',
    'export{awe as ak};',
  ].join('\n');

  return new Map([['back-link-k_bHwxT9.js', input], ['triage-pending-Bf25Tby3.js', owner]]);
}

function makeFakeAsar(version, abi = 265) {
  const pkg = Buffer.from(JSON.stringify({ name: '@mirasim/desktop', version, main: 'dist/main.cjs' }));
  const main = Buffer.from(`const x={"abi":${abi},"surface":"desktop"};`);
  const files = [['package.json', pkg], ['dist/main.cjs', main]];
  const header = { files: {} };
  const chunks = [];
  let offset = 0;
  for (const [name, bytes] of files) {
    const segs = name.split('/');
    let cur = header.files;
    for (const seg of segs.slice(0, -1)) { cur[seg] ||= { files: {} }; cur = cur[seg].files; }
    cur[segs.at(-1)] = { size: bytes.length, offset: String(offset), integrity: { algorithm: 'SHA256', hash: sha(bytes), blockSize: 4194304, blocks: [sha(bytes)] } };
    chunks.push(bytes);
    offset += bytes.length;
  }
  const hBytes = Buffer.from(JSON.stringify(header));
  const payloadSize = Math.ceil((4 + hBytes.length) / 4) * 4;
  const prefix = Buffer.alloc(12 + payloadSize);
  prefix.writeUInt32LE(4, 0);
  prefix.writeUInt32LE(payloadSize + 4, 4);
  prefix.writeUInt32LE(payloadSize, 8);
  prefix.writeUInt32LE(hBytes.length, 12);
  hBytes.copy(prefix, 16);
  return Buffer.concat([prefix, ...chunks]);
}

function makeFakeElectronExe(archiveValidationByte = 0x30) {
  const sentinel = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX');
  const wire = Buffer.from([1, 6, 0x30, 0x30, 0x30, 0x30, archiveValidationByte, 0x30]);
  return Buffer.concat([Buffer.from('MZfake-mira-exe'), sentinel, wire, Buffer.from('tail')]);
}

test('0.0.868 Ultracode backend catalog with MiniMax Code default-model normalization is accepted, executes cleanly, and mutated fails closed', async () => {
  const src = buildUltracode868Fragment();
  const detected = ultracode.detectUltracodeBackend(src);
  assert.equal(detected.compatible, true);
  assert.equal(detected.metadata.catalog.name, 'Xhi');
  const patched = ultracode.patchUltracodeBackend(src);
  assert.ok(patched.source.includes('j7==="minimax"&&z7&&!z7["startsWith"]("profile:")?C1t(z7,q10)??void 0:z7'));
  assert.ok(patched.source.includes('"ultracodeEnabled":w2?.["ultracodeEnabled"]===true'));
  checkSyntax(patched.source, 'commonjs');

  // Execute patched 0.0.868 Xhi in VM for both claude and minimax (local vs cloud vs profile:*)
  const c1tCalls = [];
  const g = {
    Object, Array, String, Number, Boolean, Math, JSON, Error, TypeError, Promise, Set, Map,
    u5: {},
    OU: () => ({ model: null }),
    CU: () => null,
    kle: () => null,
    vUt: () => null,
    r7n: v => v,
    bUt: v => v,
    D1t: v => v,
    ywc: v => v,
    C1t: (model, leg) => {
      c1tCalls.push([model, leg]);
      return (!model || !leg || (leg === 'local') === model.includes('/')) ? model : null;
    },
    Jei: (_a, m) => m,
    _Y: m => m,
    Yi: v => String(v || '').toLowerCase(),
    dni: () => ({}),
    Mei: async () => [],
    Ei: () => false,
    IP: () => false,
    Eo: () => null,
    Ahi: () => void 0,
    PUt: () => null,
    hwc: (_l, s) => s,
    fwc: list => list,
    n_: () => ['a'],
    yVn: () => false,
    aZs: () => false,
    gwc: () => ({}),
    SUt: () => ({}),
    SOn: async () => ['default'],
    A7n: [],
    mwc: () => ({}),
    m5e: () => null,
  };
  const ctx = vm.createContext(g);
  vm.runInContext(`${patched.source}\nglobalThis.__Xhi = Xhi;`, ctx);
  const deps = {
    persistedAgentDefaults: agent => (agent === 'claude' ? { model: 'claude-opus-4-6', ultracodeEnabled: true } : { model: 'vendor/MiniMax-M4' }),
    listModels: async agent => (agent === 'claude' ? [{ id: 'claude-opus-4-6' }] : [{ id: 'vendor/MiniMax-M4' }, { id: 'MiniMax-M4' }]),
    listEffort: async () => [],
  };
  const claudeCat = await ctx.__Xhi('claude', deps, 'cloud');
  assert.equal(claudeCat.ultracodeEnabled, true);
  assert.equal(claudeCat.defaultModel, 'claude-opus-4-6');

  const minimaxLocal = await ctx.__Xhi('minimax', deps, 'local');
  assert.equal(minimaxLocal.defaultModel, 'vendor/MiniMax-M4');
  assert.equal('ultracodeEnabled' in minimaxLocal, false, 'Claude ultracodeEnabled must not leak to MiniMax catalog');

  const minimaxCloud = await ctx.__Xhi('minimax', deps, 'cloud');
  assert.equal(minimaxCloud.defaultModel, undefined, 'MiniMax local-scoped vendor/model is cleared on cloud leg by C1t');
  assert.deepEqual(c1tCalls, [['vendor/MiniMax-M4', 'local'], ['vendor/MiniMax-M4', 'cloud']]);

  const profileDeps = { ...deps, persistedAgentDefaults: () => ({ model: 'profile:my-minimax' }) };
  const minimaxProfile = await ctx.__Xhi('minimax', profileDeps, 'cloud');
  assert.equal(minimaxProfile.defaultModel, 'profile:my-minimax', 'profile:* bypasses C1t');
  assert.equal(c1tCalls.length, 2);

  assert.throws(
    () => ultracode.detectUltracodeBackend(src.replace('!z7["startsWith"]("profile:")', '!z7["startsWith"]("custom:")')),
    err => err.code === 'ultracode-unverified-structure' && err.details.family === 'catalog'
  );
});

test('0.0.868 Antigravity Boost detects Nbi history initializer without node:fs, lazily initializes Obi/Mbi on cold start, and fails closed on drift', async t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'mira-868-agy-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));

  const src = buildAntigravity868Fixture();
  const det = agyBoost.detectAntigravityBoostBackend(src);
  assert.equal(det.compatible, true);
  assert.equal(det.supported, true);
  assert.equal(det.metadata.pniInit, 'Nbi');
  assert.equal(det.metadata.mxlCall.rowVar, 'Mbi');
  assert.equal(det.metadata.mxlCall.readStepVar, 'Bbi');

  const patched = agyBoost.patchAntigravityBoostBackend(src);
  checkSyntax(patched.source, 'commonjs');

  // Execute in VM WITHOUT pre-calling Nbi() so readSubAgentTrail/Report/YDi must initialize lazily!
  const rootConv = 'root-868-conv';
  const childConv = 'child-868-conv';
  const brainDir = conv => path.join(home, '.gemini', 'antigravity-cli', 'brain', conv, '.system_generated');
  fs.mkdirSync(path.join(brainDir(rootConv), 'subagents'), { recursive: true });
  fs.writeFileSync(path.join(brainDir(rootConv), 'subagents', `${childConv}.json`), JSON.stringify({ spawnStepIndex: 1 }));
  fs.mkdirSync(path.join(brainDir(childConv), 'messages'), { recursive: true });
  fs.writeFileSync(path.join(brainDir(childConv), 'messages', '001.json'), JSON.stringify({
    sender: rootConv, timestamp: '2026-12-04T10:00:00Z', content: 'Full 0.0.868 subagent brief from messages/',
  }));
  fs.mkdirSync(path.join(brainDir(childConv), 'logs'), { recursive: true });
  fs.writeFileSync(
    path.join(brainDir(childConv), 'logs', 'transcript.jsonl'),
    [
      JSON.stringify({ step_index: 1, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-04T10:00:00Z', content: 'Checking files', tool_calls: [{ name: 'read_file', args: { Path: '/tmp/a.txt' } }] }),
      JSON.stringify({ step_index: 2, type: 'GENERIC', status: 'DONE', created_at: '2026-12-04T10:00:01Z', content: 'file body' }),
      JSON.stringify({ step_index: 3, type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-12-04T10:00:02Z', content: 'All done.' }),
    ].join('\n') + '\n'
  );

  const g = {
    require, console, Object, Array, String, Number, Boolean, Math, JSON, Error, TypeError,
    Promise, Set, Map, WeakMap, WeakSet, Date, RegExp, Buffer, process,
    setTimeout, clearTimeout, setInterval, clearInterval,
    mockHome: home,
    uXr: /^\n\u26A0 ([^\n]+)\n$/,
    lc: v => (typeof v === 'string' ? v : v?.text || ''),
    N7r: (a, b) => ({ owed: '', show: b }),
    i2: () => null,
    Ka: () => null,
    Tl: () => true,
  };
  g.globalThis = g;
  const ctx = vm.createContext(g);
  vm.runInContext(`${patched.source}\nglobalThis.__Host = Host; globalThis.__YDi = YDi;`, ctx);
  const host = new ctx.__Host();

  const trail = await host.readSubAgentTrail(`antigravity:${rootConv}`, `agy-sub:${childConv}`);
  assert.ok(Array.isArray(trail) && trail.length === 1, 'readSubAgentTrail must initialize Nbi/Obi/Mbi lazily and return tool trail');
  assert.equal(trail[0].name, 'read_file');
  assert.equal(trail[0].result, 'file body');

  const report = await host.readSubAgentReport(`antigravity:${rootConv}`, `agy-sub:${childConv}`);
  assert.equal(report, 'All done.');

  const detail = ctx.__YDi(rootConv, `agy-sub:${childConv}`, [], home);
  assert.ok(detail.input && JSON.parse(detail.input).prompt === 'Full 0.0.868 subagent brief from messages/');

  // Fail-closed: if Nbi no longer owns readStepVar=()=>null, reject instead of silently binding to an unrelated initializer
  const brokenNbi = src.replace('Bbi=()=>null', 'Bbi=()=>"unexpected"');
  assert.throws(
    () => agyBoost.detectAntigravityBoostBackend(brokenNbi),
    err => err.code === 'antigravity-boost-structure-mismatch'
  );

  // Fail-closed: identifier-boundary check prevents substring false positive (readStepVar="bi" must not match "Bbi=()=>null")
  const suffixCollision = src.replace(',Bbi,Mbi);', ',bi,Mbi);');
  assert.throws(
    () => agyBoost.detectAntigravityBoostBackend(suffixCollision),
    err => err.code === 'antigravity-boost-structure-mismatch'
  );

  // Fail-closed: if Mbi's lazy toolInput dependency (Obi) is moved out of Nbi, reject instead of silently failing on cold-start readSubAgentTrail
  const splitObi = src.replace('Obi=Svt(()=>[])["toolInput"],', '') + '\nvar OtherInit=C(()=>{Obi=Svt(()=>[])["toolInput"]});\n';
  assert.throws(
    () => agyBoost.detectAntigravityBoostBackend(splitObi),
    err => err.code === 'antigravity-boost-structure-mismatch'
  );
});

test('0.0.868 split frontend accepts Select option.badge and preserves native badge rendering while failing closed on mutation', () => {
  const assets = buildSplit868Assets();
  const detected = frontendAssets.detectFrontendAssets(assets);
  assert.equal(detected.mode, 'split');
  assert.equal(detected.metadata.routeMode, 'measured');
  assert.equal(detected.metadata.routeMeasureFunction, 'reprobe');

  const patched = frontendAssets.patchFrontendAssets(assets);
  const outInput = patched.files.get('back-link-k_bHwxT9.js');
  const outOwner = patched.files.get('triage-pending-Bf25Tby3.js');

  checkSyntax(outInput, 'module');
  checkSyntax(outOwner, 'module');

  assert.ok(outOwner.includes('q.badge?o.jsxs("span"'), 'Native Select badge rendering preserved');
  assert.ok(outOwner.includes('fastMode:r.fastMode,ultracodeEnabled:r.ultracodeEnabled,serviceTiers:r.serviceTiers,models:r.models'));
  assert.ok(outInput.includes('mirasim-speed-picker:compact'));
  assert.ok(outInput.includes('mirasim-speed-picker:measured-claude-row'));
  assert.ok(outInput.includes('MirasimPowertoolsComposerV1'));

  // Mutated Select fails closed
  const badSelect = buildSplit868Assets();
  badSelect.set('triage-pending-Bf25Tby3.js', badSelect.get('triage-pending-Bf25Tby3.js').replace('tone:"muted"', 'tone:"accent"'));
  assert.throws(
    () => frontendAssets.detectFrontendAssets(badSelect),
    err => err.code === 'split-unverified-structure'
  );
});

test('0.0.868 bundled-manager detects ABI 265 and verifies Mira.exe fuse', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mira-868-bundled-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const resDir = path.join(tmp, 'AppData', 'Local', 'Programs', 'Mira', 'resources');
  fs.mkdirSync(resDir, { recursive: true });
  fs.writeFileSync(path.join(resDir, 'app.asar'), makeFakeAsar('0.0.868', 265));
  fs.writeFileSync(path.join(resDir, 'server-main.cjs'), '// 0.0.868');
  fs.writeFileSync(path.join(path.dirname(resDir), 'Mira.exe'), makeFakeElectronExe(0x30));

  const mgr = createBundledManager({ home: tmp });
  assert.ok(mgr);
  assert.equal(mgr.metadata().version, '0.0.868');
  assert.equal(mgr.metadata().abi, 265);
  assert.deepEqual(readArchiveFuse(resolveExecutable(resDir)), { embeddedAsarIntegrityValidation: false });
});
