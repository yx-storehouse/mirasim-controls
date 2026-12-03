'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const ultracode = require('../runtime/ultracode-backend.cjs');
const frontendAssets = require('../runtime/frontend-assets.cjs');
const powertoolsFrontend = require('../runtime/powertools-frontend.cjs');
const { createBundledManager, readArchiveFuse, resolveExecutable, selectBundledResources } = require('../runtime/bundled-manager.cjs');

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

function buildUltracode864Fragment() {
  return [
    'u5={"claude":{"model":"claudeModel","effort":"claudeEffort"},"codex":{"model":"codexModel","effort":"codexEffort"}};',
    'function XVn(b2,c5){if(!u4e["has"](b2))throw new Error("agent \'"+b2+"\' has no persistable native defaults");if(b2!=="claude"&&c5["accessMode"]!==void 0)throw new Error("accessMode applies to claude only");if(c5["approvalMode"]!==void 0&&!xSt(b2))throw new Error("approvalMode does not apply to "+b2);if(b2!=="claude"&&(c5["askTool"]!==void 0||c5["planMode"]!==void 0))throw new Error("askTool / planMode apply to claude only");if(c5["thinkingDisplay"]!==void 0&&!L8[b2])throw new Error("agent \'"+b2+"\' has no thinking-display knob");if(c5["outputStyle"]!==void 0&&!U8[b2])throw new Error("agent \'"+b2+"\' has no output-style knob");if(c5["autoCompactPercent"]!==void 0&&!Mie[b2])throw new Error("agent \'"+b2+"\' has no auto-compact knob");if(c5["defaultSubAgent"]!==void 0&&!Oie[b2])throw new Error("agent \'"+b2+"\' has no default-subagent knob");if(c5["effort"]!=null&&c5["effort"]["trim"]()){let j3=c5["model"]?.["trim"]()||P5e(b2)?.["model"],k9=b2==="codex"&&j3?cRt()[j3]:void 0,m4=k9?.["length"]?k9:b2==="qwen"?(q4e(j3)?.["rungs"]??[])["map"](p2=>({"id":p2})):b2==="opencode"?xGs(j3)??[{"id":c5["effort"]["trim"]()["toLowerCase"]()}]:yd(b2,j3);if(!m4["length"])c5={...c5,"effort":void 0};else{if(!m4["some"](p2=>p2["id"]===c5["effort"]["trim"]()["toLowerCase"]()))throw new Error("invalid effort \'"+c5["effort"]+"\' for "+b2)}}let d2={...me()},{model:f4,effort:g7}=u5[b2];if(c5["model"]!==void 0&&(d2[f4]=c5["model"]?.["trim"]()||void 0),c5["effort"]!==void 0&&g7&&(d2[g7]=c5["effort"]?.["trim"]()["toLowerCase"]()||void 0),c5["accessMode"]!==void 0&&(d2["claudeAccessMode"]=c5["accessMode"]),c5["approvalMode"]!==void 0){let p2=Bne[b2];p2&&(d2[p2]=c5["approvalMode"])}if(c5["thinkingDisplay"]!==void 0&&(d2["showThinkingByAgent"]=Mje(d2,{[b2]:c5["thinkingDisplay"]==="summarized"})),c5["askTool"]!==void 0&&(d2["claudeAskTool"]=c5["askTool"]||void 0),c5["planMode"]!==void 0&&(d2["claudePlanMode"]=c5["planMode"]||void 0),c5["serviceTier"]!==void 0){if(b2!=="codex")throw new Error("serviceTier applies to codex only");let q3=c5["serviceTier"]["trim"]();d2["codexServiceTier"]=q3&&q3["toLowerCase"]()!=="default"?q3:void 0}if(c5["contextWindow"]!==void 0){if(b2!=="codex")throw new Error("contextWindow applies to codex only");d2["codexContextWindow"]=f9s(c5["contextWindow"])}if(c5["autoCompactPercent"]!==void 0&&(d2[Mie[b2]]=S9s(c5["autoCompactPercent"])),c5["defaultSubAgent"]!==void 0&&(d2[Oie[b2]]=E9s(c5["defaultSubAgent"])),c5["outputStyle"]!==void 0){let u2=c5["outputStyle"]["trim"]();d2[U8[b2]]=u2&&u2["toLowerCase"]()!==zN?u2:void 0}Mi(d2),my(me()),c5["model"]!==void 0&&YTn(b2,d2[f4]??""),c5["effort"]!==void 0&&g7&&JTn(b2,d2[g7]??""),b2==="claude"&&c5["accessMode"]!==void 0&&HTn(c5["accessMode"]);let h7=P5e(b2);return{"agent":b2,...h7,...h7["approvalMode"]?iBt(b2):{}}}',
    'function P5e(a3){if(!u4e["has"](a3))return null;let b6=me(),c4=KTn(b6,a3),d2=VTn(b6,a3),f4=a3==="claude"?W4n():null;return{"model":Mne(b6,a3),"effort":$Tn(b6,a3),...c4?{"thinkingDisplay":c4}:{},...d2?{"outputStyle":d2}:{},...a3==="codex"?{"serviceTier":z4n(b6)??"default"}:{},...a3==="codex"?{"contextWindow":USe(b6)}:{},...Mie[a3]?{"autoCompactPercent":Bie(b6,a3)}:{},...Oie[a3]?{"defaultSubAgent":QSe(b6,a3)}:{},...a3==="claude"?{"accessMode":jTn(b6)}:{},...xSt(a3)?{"approvalMode":Uk(a3)}:{},...f4?{"askTool":f4["ask"],"planMode":f4["plan"]}:{}}}',
    'async function iai(b2,j10,k2=null){let q9=XF(b2),v2=j10["persistedAgentDefaults"](b2),x5=await j10["listModels"](b2)["catch"](()=>[]),z7=$F(b2)??wae(b2,k2)??(v2?.["model"]||q9["model"]||(b2==="opencode"?b8e()??void 0:void 0)),B6=mNt(b2,z7??null,k2),D6=B6||(b2==="codex"?kVn(fNt(z7??null,k2),x5)??void 0:b2==="claude"?YBt(z7??null)??void 0:b2==="kimi"?Tlc(z7,x5):z7),F9=WYs(b2,FV(D6,x5),x5),G10=U=>!x5["some"](V=>ji(V["id"])===ji(U)),H10=!B6&&b2==="codex"&&z7&&D6&&ji(z7)!==ji(D6)&&G10(z7)?z7:void 0,J5=await Promise["all"](x5["map"](async U=>[U["id"],await j10["listEffort"](b2,U["id"])["catch"](()=>[])])),K5=Object["fromEntries"](J5),L10=F9&&K5[F9]?.["length"]?K5[F9]:await j10["listEffort"](b2,F9)["catch"](()=>[]),M6=s9s(b2,x5),N9=(await xYs(b2,x5))["filter"](U=>!M6[U]),P10=ki(b2)?x5["filter"](U=>YF(b2,U["id"])):[],Q8=Object["fromEntries"](P10["flatMap"](U=>{let V=Lo(b2,U["id"])?.["quotaFactor"];return V!==void 0?[[U["id"],V]]:[]})),R10=Object["fromEntries"](P10["flatMap"](U=>{let V=Lo(b2,U["id"]),W=ioi(V?.["pricing"],V?.["quotaFactor"]);return W!==void 0?[[U["id"],W]]:[]})),S2=CNt(b2,v2)??(F9?K5[F9]?.["find"](U=>U["default"]&&!U["unavailable"])?.["id"]:void 0)??void 0,T10=B6&&F9?Clc(K5[F9],S2):S2;return{"models":Elc(x5),"effort":L10,...J5["length"]?{"effortByModel":K5}:{},...Object["keys"](M6)["length"]?{"routeByModel":M6}:{},...N9["length"]?{"ownOnlyModels":N9}:{},...Object["keys"](Q8)["length"]?{"quotaFactorByModel":Q8}:{},...Object["keys"](R10)["length"]?{"quotaRatioByModel":R10}:{},...H10?{"unlistedDefault":H10}:{},...b2==="antigravity"&&!Bx()?.["length"]?{"modelsFloor":true}:{},...b2==="codebuddy"&&d6n()?{"modelsUnread":d6n()}:{},...ki(b2)&&iVs()?{"rosterFloor":true}:{},...b2==="opencode"?_lc():{},"defaultModel":F9,"defaultEffort":T10,...v2?.["accessMode"]?{"accessMode":v2["accessMode"]}:{},...v2?.["approvalMode"]?yNt(b2):{},...v2?.["askTool"]!==void 0?{"askTool":v2["askTool"]}:{},...v2?.["planMode"]!==void 0?{"planMode":v2["planMode"]}:{},...v2?.["thinkingDisplay"]?{"thinkingDisplay":v2["thinkingDisplay"]}:{},...v2?.["outputStyle"]?{"outputStyle":v2["outputStyle"]}:{},...b2==="claude"?{"outputStyles":await qRn()}:{},...b2==="codex"?{"outputStyles":[...LVn]}:{},...b2==="codex"?xlc():{},...v2?.["serviceTier"]?{"serviceTier":v2["serviceTier"]}:{},...v2?.["contextWindow"]!==void 0?{"contextWindow":v2["contextWindow"]}:{},...v2?.["autoCompactPercent"]!==void 0?{"autoCompactPercent":v2["autoCompactPercent"]}:{},...v2?.["defaultSubAgent"]!==void 0?{"defaultSubAgent":v2["defaultSubAgent"]}:{}}}',
    'class RouterHost{handle(d2,c4){switch(d2["type"]){case"setAgentDefaults":{let T=this["host"]["setAgentDefaults"](d2["agent"],{"model":d2["model"],"effort":d2["effort"],"accessMode":d2["accessMode"],"approvalMode":d2["approvalMode"],"askTool":d2["askTool"],"planMode":d2["planMode"],"thinkingDisplay":d2["thinkingDisplay"],"outputStyle":d2["outputStyle"],"serviceTier":d2["serviceTier"],"contextWindow":d2["contextWindow"],"autoCompactPercent":d2["autoCompactPercent"],"defaultSubAgent":d2["defaultSubAgent"]});c4["client"]["send"]({"type":"agentDefaults",...T}),d2["thinkingDisplay"]!==void 0&&this["fanDisplayPrefs"]();break}}}}',
    'function Hqi(a3){return{"id":"mirasim-claude-workflow","contributeSpawn":async({agent:b6,mode:c4,effort:d2})=>b6!=="claude"||c4!=="run"?null:await a3(d2??null)?{"env":{"CLAUDE_WORKFLOW":"1"}}:null}}',
    'function Iwn(a3,b6){let c4=b6["runAs"]&&b6["runAs"]["refuse"]===void 0?b6["runAs"]:null,d2=YWa(b6["launchVolatile"]);return JSON["stringify"]([c4?c4["bin"]+" "+c4["uid"]+":"+c4["gid"]+" "+c4["cwd"]+(c4["wrap"]?.["length"]?" "+JSON["stringify"](c4["wrap"]):""):a3,b6["workdir"],b6["model"]??null,b6["effort"]??null,b6["modelFallback"]==="forbid"?"forbid":null,oXr(b6["mcpConfigPath"],d2),b6["permissionMode"]??null,!!b6["steerable"],JWa(b6["extraArgs"],d2),Object["entries"](b6["env"]??{})["map"](([f4,g7])=>[f4,d2(g7)])["sort"](([f4],[g7])=>f4<g7?-1:f4>g7?1:0)])}',
    'function JWa(a3,b6){let c4=a3??[],d2=[];for(let f4=0;f4<c4["length"];f4++){if(c4[f4]==="--session-id"){f4++;continue}if(c4[f4]==="--mcp-config"&&f4+1<c4["length"]){d2["push"](c4[f4],oXr(c4[f4+1],b6)??""),f4++;continue}d2["push"](b6(c4[f4]))}return d2}',
    'function Hgt(b6){let f4,g7=[],j3=[],k9=[],m4=[],q3=null,v9=null,w6=null,x4=new Set,y7=[],z3=[];for(let A7 of b6)if(A7){A7["env"]&&Object["keys"](A7["env"])["length"]&&(f4={...f4||{},...A7["env"]}),A7["extraArgs"]?.["length"]&&g7["push"](...A7["extraArgs"]),A7["configOverrides"]?.["length"]&&j3["push"](...A7["configOverrides"]);for(let B3 of A7["skillRoots"]??[])k9["includes"](B3)||k9["push"](B3);for(let D3 of A7["pathPrepend"]??[])D3&&!m4["includes"](D3)&&m4["push"](D3);if(A7["liveness"]&&(q3=A7["liveness"]),A7["runAs"]&&(v9=A7["runAs"]),A7["actor"]&&(w6=A7["actor"]),A7["actorEnv"]){for(let E4 of Object["keys"](A7["env"]??{}))x4["add"](E4)}if(A7["actorEnv"]){for(let F3 of A7["pathPrepend"]??[])F3&&!y7["includes"](F3)&&y7["push"](F3)}for(let G3 of A7["volatile"]??[])G3&&!z3["includes"](G3)&&z3["push"](G3)}if(m4["length"]){let H3=f4?.["PATH"]??process["env"]["PATH"]??"";f4={...f4||{},"PATH":[...m4,H3]["filter"](Boolean)["join"](D8r["default"]["delimiter"])}}return{"env":f4,"extraArgs":g7["length"]?g7:void 0,"configOverrides":j3["length"]?j3:void 0,"skillRoots":k9["length"]?k9:void 0,"liveness":q3,"runAs":v9,"actor":w6?{"id":w6,...x4["size"]?{"envKeys":[...x4]}:{},...y7["length"]?{"path":y7}:{}}:null,...z3["length"]?{"volatile":z3}:{}}}',
    'var SBa=16,kBa="<boot-secret>";',
    'function YWa(a3){let b6=(a3??[])["filter"](c4=>typeof c4=="string"&&c4["length"]>=SBa);return b6["length"]?c4=>b6["reduce"]((d2,f4)=>d2["includes"](f4)?d2["split"](f4)["join"](kBa):d2,c4):c4=>c4}',
    'function oXr(a3,b6){if(!a3)return null;try{return(0,M6r["createHash"])("sha1")["update"](b6(P6r["default"]["readFileSync"](a3,"utf8")))["digest"]("hex")["slice"](0,16)}catch{return a3}}',
    'async function lht(b6,g7){let{agent:j3,workdir:k9,workspacePath:m4,sessionId:q3,effort:v9}=g7,w6=await b6["modelResolver"]["resolve"](j3,{"model":g7["model"],"profileId":null,"sessionId":q3}),x4=w6?.["model"]??g7["model"]??null,y7=await uDa(b6,j3,k9,m4,q3),z3=await Yfn(b6,j3,k9,"run",q3,x4,v9,w6?.["contextWindow"]??null),A7=Hgt([{"env":w6?.["env"],"extraArgs":w6?.["extraArgs"],"configOverrides":w6?.["configOverrides"]},{"env":y7["env"]},...z3]),B3=await dDa(b6,{"agent":j3,"workdir":k9,"sessionId":q3},{...A7,"mcpServers":y7["servers"]}),{mcpServers:D3,...E4}=B3;return{"injection":w6,"model":x4,"tools":{...y7,"servers":D3??y7["servers"]},"spawn":E4}}',
  ].join('\n');
}

function buildSplit864Assets() {
  const select859 = 'function Sa({value:e,options:t,onChange:n,className:s,placeholder:a="—",disabled:r=!1,readOnly:i=!1,size:l="md",leading:c,mono:d=!1,variant:u="input",collapseWhenSingle:h=!0,align:f="start",valueContent:m,ariaLabel:g,menuMinWidth:x}){const b=l==="sm",w=u==="ghost",v=p.useId(),y=t.find(q=>q.value===e),j=i||h&&t.length<=1,[A,S]=p.useState(!1),N=p.useRef(null),C=p.useRef(null),M=p.useRef(null),{mounted:T,leaving:E}=ta(A,Zi),R=Hy(A&&!E),P=GS(A,N,{maxHeight:420,holdWhileClosed:!0,align:f,minWidth:x,onAnchorHidden:()=>S(!1)}),[O,D]=p.useState(-1);p.useEffect(()=>{if(!A)return;const q=J=>{ET(N.current,J.target)||ET(C.current,J.target)||S(!1)},X=J=>{J.key==="Escape"&&(J.stopPropagation(),S(!1))};return document.addEventListener("pointerdown",q,!0),document.addEventListener("keydown",X,!0),()=>{document.removeEventListener("pointerdown",q,!0),document.removeEventListener("keydown",X,!0)}},[A]);const L=!!P;if(p.useEffect(()=>{!A||!L||O<0||C.current?.querySelector(`[data-index="${O}"]`)?.scrollIntoView({block:"nearest"})},[A,L,O]),j)return o.jsxs("div",{className:k("flex w-full items-center rounded-md text-fg-5",w?"text-fg-4":"border border-edge bg-panel-alt shadow-none",b?"h-7 gap-1.5 px-2 text-[11px]":"h-9 gap-2 px-3 text-[13px]",r&&"cursor-not-allowed",s),children:[c&&o.jsx("span",{className:"shrink-0 text-fg-4",children:c}),o.jsx("span",{className:k("min-w-0 flex-1 truncate",d&&"font-mono",!y&&"text-fg-5"),children:m??(y?.short||y?.label||a)})]});const F=q=>{r||t.some(X=>X.value===q&&X.disabled)||(n(q),S(!1))},z=q=>{D(q),S(!0)},G=q=>{if(r)return;const X=t.findIndex(J=>J.value===e&&!J.disabled);if(!A){q.key==="ArrowDown"||q.key==="Enter"||q.key===" "?(q.preventDefault(),z(X>=0?X:f3(t,1))):q.key==="ArrowUp"&&(q.preventDefault(),z(X>=0?X:f3(t,-1)));return}switch(q.key){case"ArrowDown":q.preventDefault(),D(J=>VH(J,t,1));break;case"ArrowUp":q.preventDefault(),D(J=>VH(J,t,-1));break;case"Home":q.preventDefault(),D(f3(t,1));break;case"End":q.preventDefault(),D(f3(t,-1));break;case"Enter":case" ":q.preventDefault(),O>=0&&t[O]&&F(t[O].value);break;case"Tab":O>=0&&t[O]&&F(t[O].value);break}},H=T&&P?un.createPortal(o.jsx("div",{ref:C,id:E?void 0:v,role:"listbox","aria-hidden":E||void 0,"data-select-menu":"",className:k("fixed z-[220] overflow-hidden rounded-lg border border-[var(--edge-strong)] bg-[var(--th-dropdown)] p-1 shadow-[0_4px_12px_rgba(0,0,0,0.15),0_16px_40px_rgba(0,0,0,0.28)]",EX(P,E)),style:FP(P),children:o.jsxs("div",{ref:M,className:"relative isolate overflow-y-auto",style:{maxHeight:P.maxHeight},onMouseLeave:()=>D(-1),children:[o.jsx(qy,{containerRef:M,selector:O>=0?`[data-index="${O}"]`:"",mode:"sync",active:R,trackKey:O,snapKey:A?1:0,className:k("bg-layer-hover",b?"rounded-md":"rounded-lg")}),t.map((q,X)=>{const J=!!q.disabled,$=q.value===e&&!J,I=X===O&&!J;return o.jsxs(p.Fragment,{children:[q.group&&q.group!==t[X-1]?.group&&o.jsxs("div",{role:"presentation",className:k("flex items-center gap-2 px-2.5 pb-1 text-[10.5px] font-medium text-fg-4",X>0?"mt-1.5 pt-1":"pt-1"),children:[o.jsx("span",{className:"shrink-0",children:q.group}),o.jsx("span",{className:"h-px flex-1 bg-[var(--edge-subtle)]","aria-hidden":"true"})]}),o.jsxs("button",{type:"button",role:"option",id:`${v}-opt-${X}`,"data-index":X,"data-value":q.value,"aria-selected":$,"aria-label":q.group?`${q.group} · ${q.label}`:void 0,disabled:J,"aria-disabled":J||void 0,tabIndex:-1,onClick:()=>F(q.value),onMouseEnter:()=>{J||D(X)},className:k("flex w-full items-start text-left transition-colors duration-[var(--dur-2)]",b?"gap-1.5 rounded-md px-2.5 py-1.5 text-[12px]":"gap-2 rounded-lg px-3 py-2 text-[13px]",J?"cursor-not-allowed text-fg-5":$?"text-fg":"text-fg-3",I&&(R?"text-fg":"bg-layer-hover text-fg")),children:[q.icon&&o.jsx("span",{"aria-hidden":"true",className:"flex h-[1.4em] shrink-0 items-center",children:q.icon}),o.jsxs("div",{className:"min-w-0 flex-1",children:[o.jsxs("div",{className:"flex items-baseline gap-2",children:[o.jsx("span",{className:k("min-w-0 flex-1 truncate",d&&"font-mono"),children:q.label}),q.meta&&o.jsx("span",{className:"shrink-0 font-mono text-[11px] text-fg-4",children:q.meta})]}),q.description&&o.jsx("div",{className:"mt-0.5 truncate font-mono text-[11px] leading-relaxed text-fg-4",children:q.description})]}),$&&o.jsx(Jt,{size:14,strokeWidth:2,className:"mt-0.5 shrink-0 text-fg-4"})]})]},q.value)})]})}),document.body):null;return o.jsxs("div",{ref:N,className:k("relative",s),children:[o.jsxs("button",{type:"button",disabled:r,"aria-haspopup":"listbox","aria-label":g,"aria-expanded":A,"aria-controls":A?v:void 0,"aria-activedescendant":A&&O>=0?`${v}-opt-${O}`:void 0,onKeyDown:G,onClick:()=>{if(A){S(!1);return}z(t.findIndex(q=>q.value===e))},className:k("flex w-full items-center rounded-md text-left text-fg outline-none",m?"h-auto min-h-9 gap-2 px-2 py-2 pr-7 text-[12px]":b?"h-7 gap-1.5 px-2 pr-7 text-[11px]":"h-9 gap-2 px-3 pr-8 text-[13px]","transition-[border-color,box-shadow,background] duration-[var(--dur-2)]",w?k("hover:bg-[var(--surface-3)] focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)]","disabled:cursor-not-allowed disabled:text-fg-5 disabled:hover:bg-transparent",A&&"bg-[var(--surface-3)]"):k("border border-control-border bg-control shadow-sm","hover:border-control-border-h hover:bg-control-h","focus-visible:border-control-border-h","disabled:cursor-not-allowed disabled:bg-panel-alt disabled:border-edge disabled:text-fg-5","disabled:shadow-none disabled:hover:border-edge disabled:hover:bg-panel-alt",A&&"border-control-border-h bg-control-h")),children:[c&&o.jsx("span",{className:"shrink-0 text-fg-4",children:c}),o.jsx("span",{className:k("min-w-0 flex-1 truncate",d&&"font-mono",!y&&"text-fg-5"),children:m??(y?.short||y?.label||a)}),o.jsx("span",{className:k("pointer-events-none absolute inset-y-0 flex items-center text-fg-4 transition-transform duration-[var(--dur-2)]",b?"right-2":"right-3",A&&"rotate-180"),children:o.jsx(_s,{size:b?12:14,strokeWidth:2})})]}),H]})}';
  const owner = [
    'import{j as o,r as p}from"./react-vendor-NrB_b0s1.js";',
    'function gt(){const e=p.useContext(t$);if(!e)throw new Error("useWorkbenchHost must be used inside <Workbench> (WorkbenchHostProvider)");return e}',
    'function SFt({value:e,children:t}){return o.jsx(t$.Provider,{value:e,children:t})}',
    'function Z3(e,t){if(Object.is(e,t))return!0;if(typeof e!="object"||typeof t!="object"||e===null||t===null||Array.isArray(e)!==Array.isArray(t))return!1;if(Array.isArray(e))return e.length===t.length&&e.every((a,r)=>Z3(a,t[r]));const n=Object.keys(e),s=Object.keys(t);return n.length===s.length&&n.every(a=>Object.prototype.hasOwnProperty.call(t,a)&&Z3(e[a],t[a]))}',
    'function tn(e,t,n,s={}){const{match:a,rejectOnError:r=!0,matchError:i,timeoutMs:l=15e3}=s;return new Promise((c,d)=>{let u=!1,h=null;const f=e.onFrame(g=>{if(!u){if(g.type===n){const x=g;if(a&&!a(x))return;m(()=>c(x));return}r&&g.type==="error"&&(!i||i(g))&&m(()=>d(Object.assign(new Error(g.message),g.code?{code:g.code}:{},g.refusal?{refusal:g.refusal}:{},g.folder?{folder:g.folder}:{},g.linked?{linked:g.linked}:{})))}}),m=g=>{u=!0,h!==null&&clearTimeout(h),f(),g()};l>0&&(h=setTimeout(()=>{u||m(()=>d(new Error(`No ${n} reply after ${l}ms`)))},l)),e.post(t)})}',
    select859,
    'const Z={setState(){}};',
    'function bind(r){switch(r.type){case"catalog":{const i={models:r.models,effort:r.effort,effortByModel:r.effortByModel,defaultModel:r.defaultModel,defaultEffort:r.defaultEffort,approvalMode:r.approvalMode,routeByModel:r.routeByModel,unlistedDefault:r.unlistedDefault,modelsFloor:r.modelsFloor,rosterFloor:r.rosterFloor,modelsUnread:r.modelsUnread,ownOnlyModels:r.ownOnlyModels,quotaFactorByModel:r.quotaFactorByModel,quotaRatioByModel:r.quotaRatioByModel,agentModes:r.agentModes,defaultAgentMode:r.defaultAgentMode,serviceTiersByModel:r.serviceTiersByModel,serviceTier:r.serviceTier};Z.setState(l=>Z3(l.catalogs[r.agent],i)?l:{catalogs:{...l.catalogs,[r.agent]:i}});break}}}',
    'export{Z as u,gt as J,tn as b8,Sa as eU,SFt as W};',
  ].join('\n');

  const input = [
    'import{j as t,r as d}from"./react-vendor-NrB_b0s1.js";',
    'import{u as ae,J as Ue,b8 as at,eU as Fs,W as Wte}from"./triage-pending-z-ymM0Q5.js";',
    'import{p as ys}from"./react-dom.js";',
    'const Modal=()=>ys.createPortal(t.jsx("div",{}),document.body);',
    'function Hle({agent:e,agentLabel:n,model:s,modelTitle:a,routeLeg:r,routeWord:o,routeProvider:i=!1,credit:l=null,workspace:c,checkout:u,efforts:p,effort:h,onEffort:f,stripAnchorRef:m,open:x,onOpen:v,disabled:b,tail:g,right:k,rightKey:y,speed:w,t:j}){const N=d.useRef(null),[S,C]=d.useState(!1),$=p.find(z=>z.id===h)?.label||h||null,E=s?Q$(r,i,l):null,P=p.findIndex(z=>z.id===h),M=!!f&&yv(p).length>1,A=S&&M&&!b&&!x;d.useEffect(()=>{x&&C(!1)},[x]);const I=d.useRef(null);d.useLayoutEffect(()=>{const z=N.current;if(!z)return;const G=Ple(z);return I.current=G,()=>{I.current=null,G.stop()}},[]);const O=!!g,J=!!k;d.useLayoutEffect(()=>{I.current?.reprobe()},[s,$,E,O,J,y]);const V=[n,a??s,o,$,c,u].filter(Boolean).join(", "),U=t.jsx(qp,{size:Dle,index:P,count:p.length,ultra:h==="ultra"}),q=$?t.jsx("span",{"data-route-effort-word":"",className:T(h==="ultra"&&Up),children:$}):null;return t.jsxs(t.Fragment,{children:[t.jsxs("div",{ref:N,"data-composer":"route",onClick:b?void 0:v,className:"flex min-w-0 flex-1 items-stretch overflow-hidden text-fg-3",children:[t.jsxs("button",{type:"button","data-composer-btn":"route","data-route-pick":"model",onClick:z=>{z.stopPropagation(),v()},disabled:b,"aria-expanded":x,title:V,"aria-label":`${j("hub.selectModel")}: ${V}`,className:"flex min-w-0 items-center text-left",style:{gap:_le},children:[t.jsxs("span",{"data-route-agent":!0,className:"relative flex shrink-0 items-center",style:E?{marginRight:jb}:void 0,children:[t.jsx(qt,{brand:e,size:Ole}),E&&t.jsx(Wle,{kind:E,word:o??null,leg:r})]}),s&&t.jsx("span",{"data-route-model":!0,className:"min-w-0 truncate text-fg-2",title:a??void 0,children:s}),t.jsx(HN,{open:x})]}),$&&t.jsx("span",{"aria-hidden":!0,"data-route-sep":"",className:"mx-0.5 h-3.5 w-px shrink-0 self-center bg-edge-default"}),$&&(M?t.jsxs("button",{type:"button","data-composer-btn":"route-effort","data-route-pick":"effort","data-route-effort":"",onMouseDown:z=>z.preventDefault(),onClick:z=>{z.stopPropagation(),C(G=>!G)},disabled:b,"aria-expanded":A,"aria-haspopup":"true","aria-label":`${j("hub.selectEffort")}: ${$}`,className:"flex shrink-0 items-center gap-1 text-fg-4",children:[U,q,w?.on&&t.jsx(uw,{level:w.level,size:13}),t.jsx(HN,{open:A})]}):t.jsxs("span",{"data-route-effort":"",className:"flex shrink-0 items-center gap-1 px-1.5 text-fg-4",children:[U,q]})),g,k&&t.jsx("div",{"data-route-right":"",className:"ml-auto flex shrink-0 items-center",onClick:z=>z.stopPropagation(),children:k})]}),M&&f&&t.jsx(Lle,{open:A,anchorRef:m??N,options:p,current:h,onSelect:f,onClose:()=>C(!1),t:j,footer:w?.rows})]})} ',
    'function pne({current:e,options:n,onSelect:s,label:a,t:r,speed:o}){const l=un()==="sheet",{open:c,setOpen:u,ref:p,menuRef:f}=Mx();d.useEffect(()=>{if(!c||l)return;const g=b=>{b.key==="Escape"&&u(!1)};return document.addEventListener("keydown",g),()=>document.removeEventListener("keydown",g)},[c,l,u]);const m=gy(n);if(!m.length||l)return null;const h=n.find(g=>g.id===e)?.label||e||"—",x=n.findIndex(g=>g.id===e);return t.jsxs("div",{"data-composer-dense":"effort",className:"relative shrink-0",ref:p,children:[t.jsxs("button",{type:"button","data-composer-btn":"effort",onClick:()=>u(g=>!g),title:o?.on?`${a} · ${h} · ${o.on}`:`${a} · ${h}`,className:S("flex items-center gap-1 h-[28px] pl-2 pr-1.5 rounded-lg text-[11px] font-medium transition-[color,background-color,border-color,opacity] duration-[var(--dur-2)] select-none text-[var(--composer-ink-effort)]",c?"bg-panel-h border border-transparent":"hover:bg-panel-h border border-transparent"),children:[t.jsxs("span",{className:"flex items-baseline gap-1",children:[t.jsx(Pk,{size:12,children:t.jsx(Rm,{size:12,index:x,count:n.length,ultra:e==="ultra"})}),t.jsx("span",{"data-composer-dense":"effort-word",className:S("shrink-0",e==="ultra"&&Mm),children:h})]}),o?.on&&t.jsx(g1,{level:o.level,size:11}),t.jsx(Ut,{size:11,strokeWidth:2.2,className:S("text-[var(--composer-ink-quiet)] transition-transform duration-200",c&&"rotate-180")})]}),t.jsxs(b1,{open:c,anchorRef:p,menuRef:f,minWidth:o?.rows?228:156,scroll:!1,className:"p-1.5",children:[t.jsx("div",{className:"flex flex-col gap-0.5 overflow-y-auto overscroll-contain",children:m.map(g=>{const b=g.id===e,v=!!g.unavailable,k=n.findIndex(j=>j.id===g.id),y=g.id==="ultra"&&!v;return t.jsxs("button",{type:"button","data-effort-opt":g.id,"data-selected":b&&!v?"":void 0,disabled:v,"aria-disabled":v||void 0,onClick:()=>{s(g.id),u(!1)},className:S("flex w-full min-h-[28px] items-center gap-2 rounded-[7px] px-2 py-1 text-left text-[12px] transition-colors duration-[var(--dur-1)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",v?"cursor-not-allowed text-fg-5":b?"bg-[var(--brand-sel)] font-medium text-[var(--brand-cta-ink)] hover:bg-[var(--brand-sel-h)]":"text-fg-3 hover:bg-layer-hover hover:text-fg-2"),children:[t.jsx("span",{className:S("flex shrink-0 items-center",!v&&!b&&"text-fg-4"),children:t.jsx(Rm,{size:13,index:k,count:n.length,ultra:y})}),t.jsxs("div",{className:"min-w-0 flex-1",children:[t.jsx("div",{className:S("truncate",y&&Mm),children:g.label??g.id}),v&&t.jsx("div",{"data-effort-unavailable":"",className:"truncate text-[11px] text-fg-4",children:f3(g,m,r)})]}),b&&!v&&t.jsx(dt,{size:13,strokeWidth:2.5,className:"ml-auto shrink-0 text-[var(--brand-cta-ink)]"})]},g.id)})}),o?.rows]})]})}',
    'const awe=d.memo(function({t:n,active:s,draftKey:a,placeholder:r,busy:o,backgroundBusy:i,stopping:l,sending:c,agents:u,agent:p,onAgent:h,onRefreshModels:f,models:m,model:x,onModel:v,efforts:b,effort:g,onEffort:k,onSend:Go}){const bn=un()==="sheet";return t.jsxs("div",{children:[t.jsxs("div",{ref:Ba,"data-composer":"root","data-composer-agent":p||void 0,children:[t.jsxs("div",{ref:$n,"data-composer":"controls",className:"flex items-center gap-1 px-2.5 pb-2 pt-1",children:[t.jsx("button",{type:"button","data-composer-btn":"attach"}),bn&&t.jsx(Hle,{agent:p,agentLabel:Ri,model:Yo,modelTitle:x,routeLeg:Ks,routeWord:ia,routeProvider:!1,credit:null,workspace:O,checkout:V,efforts:b,effort:g,onEffort:k,stripAnchorRef:Ba,open:!1,onOpen:()=>{},disabled:!u.length,tail:tl,right:we,rightKey:"",speed:Bs,t:n}),t.jsx(pne,{current:g,options:b,onSelect:k,label:n("hub.selectEffort"),t:n,speed:Bs}),!bn&&t.jsx("div",{className:"flex-1"}),t.jsx(Vie,{busy:o,backgroundBusy:!!i,scheduleArmed:Fs,sendReady:ra,working:ht||c||Yr})]}),bn&&t.jsx("div",{"data-composer-route-override-mobile":""})]}),t.jsx(T9,{sessionKey:je??null}),t.jsx("div",{className:"ml-auto flex shrink-0",children:t.jsx(eS,{gauge:we,t:n,form:"bar"})})]})});',
    'export{awe as ak};',
  ].join('\n');

  return new Map([['back-link-tOSMvEUW.js', input], ['triage-pending-z-ymM0Q5.js', owner]]);
}

function makeFakeAsar(version) {
  const pkg = Buffer.from(JSON.stringify({ name: '@mirasim/desktop', version, main: 'dist/main.cjs' }));
  const main = Buffer.from('const x={"abi":263,"surface":"desktop"};');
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

test('0.0.863/0.0.864 Ultracode backend catalog with CodeBuddy modelsUnread is accepted and mutated fails closed', () => {
  const src = buildUltracode864Fragment();
  const detected = ultracode.detectUltracodeBackend(src);
  assert.equal(detected.compatible, true);
  assert.equal(detected.metadata.catalog.name, 'iai');
  const patched = ultracode.patchUltracodeBackend(src);
  assert.ok(patched.source.includes('"modelsUnread":d6n()'));
  assert.ok(patched.source.includes('"ultracodeEnabled":v2?.["ultracodeEnabled"]===true'));
  checkSyntax(patched.source, 'commonjs');

  assert.throws(
    () => ultracode.detectUltracodeBackend(src.replace('"modelsUnread":d6n()', '"modelsUnread":true')),
    err => err.code === 'ultracode-unverified-structure' && err.details.family === 'catalog'
  );
});

test('0.0.863/0.0.864 split frontend handles modelsUnread, inline sheet Hle, external Claude sheet row, and guarded !bn flex-1 spacer', () => {
  const assets = buildSplit864Assets();
  const detected = frontendAssets.detectFrontendAssets(assets);
  assert.equal(detected.mode, 'split');
  assert.equal(detected.metadata.routeMode, 'measured');
  assert.equal(detected.metadata.routeMeasureFunction, 'reprobe');

  const patched = frontendAssets.patchFrontendAssets(assets);
  const outInput = patched.files.get('back-link-tOSMvEUW.js');
  const outOwner = patched.files.get('triage-pending-z-ymM0Q5.js');

  checkSyntax(outInput, 'module');
  checkSyntax(outOwner, 'module');

  // 1. Catalog preserves native modelsUnread and serviceTier without duplication
  const catStart = outOwner.indexOf('case"catalog":');
  const catCase = outOwner.slice(catStart, outOwner.indexOf(';break}', catStart) + 7);
  assert.ok(catCase.includes('modelsUnread:r.modelsUnread'));
  assert.ok(catCase.includes('fastMode:r.fastMode,ultracodeEnabled:r.ultracodeEnabled,serviceTiers:r.serviceTiers,models:r.models'));
  assert.equal((catCase.match(/serviceTier:/g) || []).length, 1);

  // 2. Powertools must mount BEFORE `!bn&&t.jsx("div",{className:"flex-1"})`, preserving `!bn&&` on the spacer
  assert.match(outInput, /MirasimPowertoolsComposerV1,\{[^}]+\}\),!bn&&t\.jsx\("div",\{className:"flex-1"\}\)/);
  assert.doesNotMatch(outInput, /!bn&&t\.jsx\(MirasimPowertoolsComposerV1/);

  // 3. Claude sheet row must be placed OUTSIDE data-composer="controls" (not inside Hle Fragment)
  const hleStart = outInput.indexOf('function Hle(');
  const hleEnd = outInput.indexOf('function pne(');
  const hleSlice = outInput.slice(hleStart, hleEnd);
  assert.ok(hleSlice.includes('mirasim-speed-picker:compact'), 'Codex inline compact control stays inside Hle');
  assert.ok(!hleSlice.includes('mirasim-speed-picker:measured-claude-row'), 'Claude separate row must not sit inside inline Hle');
  assert.match(
    outInput,
    /working:ht\|\|c\|\|Yr\}\)\]\}\),\/\* mirasim-speed-picker:measured-claude-row \*\/bn&&p==="claude"&&t\.jsx\("div",\{className:"flex items-center gap-1 px-2\.5 pb-2 pt-0",children:t\.jsx\(MirasimSpeedPickerV1,\{agent:p,disabled:!u\.length,compact:true,separateRow:true\}\)\}\),bn&&t\.jsx\("div",\{"data-composer-route-override-mobile":""\}\)/
  );

  // 4. Fail-closed checks on mutated modelsUnread and mutated Hle
  const badCat = buildSplit864Assets();
  badCat.set('triage-pending-z-ymM0Q5.js', badCat.get('triage-pending-z-ymM0Q5.js').replace('modelsUnread:r.modelsUnread', 'modelsUnread:r.other'));
  assert.throws(() => frontendAssets.detectFrontendAssets(badCat), err => err.code === 'split-unverified-structure');

  const badRoute = buildSplit864Assets();
  badRoute.set('back-link-tOSMvEUW.js', badRoute.get('back-link-tOSMvEUW.js').replace('min-w-0 flex-1 items-stretch', 'min-w-0 flex-2 items-stretch'));
  assert.throws(() => frontendAssets.detectFrontendAssets(badRoute), err => err.code === 'split-unverified-structure');
});

test('powertools-frontend handles guarded !bn&&t.jsx("div",{className:"flex-1"}) without breaking layout guard', () => {
  const src = buildSplit864Assets().get('back-link-tOSMvEUW.js');
  const det = powertoolsFrontend.detectPowertoolsFrontend(src);
  assert.equal(det.metadata.spacerText, '!bn&&t.jsx("div",{className:"flex-1"})');
  const patched = powertoolsFrontend.patchPowertoolsFrontend(src, {
    symbols: { REACT: 'd', JSX: 't', CONTEXT: 'Ue', REQUEST: 'at' },
    routeFunction: 'Hle',
  });
  checkSyntax(patched.source, 'module');
  assert.match(patched.source, /t\.jsx\(MirasimPowertoolsComposerV1,\{[^}]+\}\),!bn&&t\.jsx\("div",\{className:"flex-1"\}\)/);
});

test('bundled-manager resolves Mira.exe / Mirasim.exe fuses and selects newest Mira install directory', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mira-864-bundled-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const oldRes = path.join(tmp, 'AppData', 'Local', 'Programs', 'Mirasim', 'resources');
  const newRes = path.join(tmp, 'AppData', 'Local', 'Programs', 'Mira', 'resources');
  fs.mkdirSync(oldRes, { recursive: true });
  fs.mkdirSync(newRes, { recursive: true });
  fs.writeFileSync(path.join(oldRes, 'app.asar'), makeFakeAsar('0.0.859'));
  fs.writeFileSync(path.join(oldRes, 'server-main.cjs'), '// old');
  fs.writeFileSync(path.join(path.dirname(oldRes), 'Mirasim.exe'), makeFakeElectronExe(0x30));

  fs.writeFileSync(path.join(newRes, 'app.asar'), makeFakeAsar('0.0.864'));
  fs.writeFileSync(path.join(newRes, 'server-main.cjs'), '// new');
  fs.writeFileSync(path.join(path.dirname(newRes), 'Mira.exe'), makeFakeElectronExe(0x30));

  // Highest version wins when both legacy Mirasim and renamed Mira exist
  assert.equal(selectBundledResources([oldRes, newRes]), newRes);
  assert.equal(resolveExecutable(newRes), path.join(path.dirname(newRes), 'Mira.exe'));
  assert.equal(resolveExecutable(oldRes), path.join(path.dirname(oldRes), 'Mirasim.exe'));
  assert.deepEqual(readArchiveFuse(resolveExecutable(newRes)), { embeddedAsarIntegrityValidation: false });

  // Auto-discovery from home finds Programs\Mira\resources (0.0.864) over Programs\Mirasim\resources (0.0.859)
  const mgr = createBundledManager({ home: tmp });
  assert.ok(mgr);
  assert.equal(mgr.metadata().version, '0.0.864');
  assert.equal(mgr.metadata().abi, 263);

  // Protected Mira.exe fuse still fails closed
  const protectedExe = path.join(tmp, 'ProtectedMira.exe');
  fs.writeFileSync(protectedExe, makeFakeElectronExe(0x31));
  assert.throws(() => readArchiveFuse(protectedExe), err => err.code === 'PROTECTED_ASAR');

  // Missing exe fails closed cleanly
  assert.throws(() => readArchiveFuse(path.join(tmp, 'Missing.exe')), err => err.code === 'EXECUTABLE_NOT_FOUND');
});
