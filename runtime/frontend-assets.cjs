'use strict';
const fs = require('node:fs');
const path = require('node:path');
const compat = require('./compat.cjs');
const controls = require('./claude-controls-frontend.cjs');
const unified = require('./ultracode-frontend.cjs');
const powertoolsUi = require('./powertools-frontend.cjs');

const ID = '[$A-Z_a-z][$\\w]*';
const TRUSTED = {
  route: [
    'ae2e02ce0b398c01f052551d70ea353c4c6c0d856b2a9377763cbbcdc6518d20',
    // 787 forwards an optional credit value to the native route badge.
    '438a769e3a73c362221abc0462c2c9d49c644eaacf00eafe1a8a5d8eca371214',
    // 840 measures route density in the DOM and adds a separate native right slot.
    '598f87852f075af623e57b4acdc7d50dfe405a059d21efffd760a8977d4520be',
    // 854/856 receives speed metadata and uses ResizeObserver reprobe() for density.
    '20443c62285e1e83c09aed760940fbccf2313ecdb5bec776813cdf2b4fbf0bb1',
    // 863/864 mounts the sheet route inline inside data-composer="controls"
    // using `flex min-w-0 flex-1` instead of `flex w-full`.
    'b0c87327f9eb2d9e3978be67dc315c45ba2c130e5b3b8098c8bce6fceeb0f59d',
    // 896 generalizes ultra styling to effort tone helper and ignores portal clicks bubbling onto the strip.
    'b147c0cbbb4376ccb000ae91a43a37e41fdf425aefa27bd56ce502f04331c8ea',
  ],
  select: [
    '56dcded26668cd0f3c848dd939c4eb4fac036435781fa340b42037976c27ff57',
    // 824 waits until menu geometry exists before scrolling the active row.
    '6f05ab0aa4590f951dbbaed6568b17d9bd0b97c12357da2ecfa201abe792473d',
    // 840 closes hidden anchors, uses captured pointer events and refines group headings.
    '8abef7bf34f095c2388dde363ae5b291385e7d5827ba2da3a3825fa7fe974ffb',
    // 856 adds an animated hover-highlight tracker inside the listbox.
    'fd91b78231eccd0d13cc70d07e92ba1ca7c97c6a6e5dd97994774671aedef1bc',
    // 859 adds optional `option.short` fallback before `option.label` in trigger text.
    '490bad5c0b482942ce667f961e5ba4a898b0cf082b9b664602ad192f86b673f3',
    // 868 adds optional `option.badge` pill rendering and includes it in option aria-label.
    '8f0c06bfa9b8fb99d280011d4c8812b11025276ba237c850933bdd3a91cf9b8d',
    // 886/887 widens the listbox and wraps option labels when any option has a description,
    // and extracts the description className into a shared constant.
    '4df7b1cf2983a6c295eab721fec387cd8760c63e494bd1eacb49697b8f756bfb',
    // 896 adds optional menuMaxHeight=420 prop and overflow-x-hidden on the listbox container.
    'fa8c0b05ba7a519b1955e8d93731518af1d3d60f2a5923efb9492de5b773176c',
  ],
  request: [
    '66d0ec3ae961168f24ef7d347baeb33c80007301593b096cbb099b23d72e4383',
    // 787 adds an optional error-frame predicate; the omitted-option contract is unchanged.
    '773bb323b6c1ffffd243a437544c6bc0996156c779fdc6b8795c88c9db23b186',
    // 824 additionally preserves the server's structured refusal on errors.
    '155fea55e37144c5f1afeca2ac66143346647a48df84dc93c69c7daed80db095',
    // 854/856 forwards folder/linked project metadata alongside settings writes.
    'eacbf011ed20f7c14ba94c0bf45ff7ab5072ca85cc2397f68fbd23db958f25dc',
  ],
  context: 'be1f7604ab036f01d4cf8c51e96901b28e7fa3764911ec8b87525fe0a5e2cfe4',
  provider: 'cf19e05db6c47c2a1d4b2f889a5294f24262cfc80df1c97311bf0046e54ae5a5',
  effort: [
    '7c278610ed316db60d4b7f8138b814c020e481f0c591beb3a5fc507621b59036',
    // 854/856 renders optional native speed status rows in the Effort menu footer.
    '1d09ffde2d65def2c7242e28018d558bbe00972297deccd808364af3dac59945',
    // 896 generalizes ultra effort tone styling to effort/muted props and tone helper.
    '8e912015e698af80ccf255b16eb220622d84b2b2fd882b057f0b509fe95276b1',
  ],
  catalogEquality: 'f75e1a9fdfcf11edd50a23f44f40d62c93efd53db6a72d8123f81109480c7d6e',
  deduplicatedCatalog: [
    'b277c157ff5c76544ac518a5761a54c826789f754d4e8552e2827d77d7fd873d',
    // 854/856 natively preserves serviceTiersByModel and serviceTier in catalogs.
    '1ec9a1fff1a5489959cf2ec042ec5eda632c6d846b280208d66e686117a704e3',
    // 863/864 additionally preserves CodeBuddy's modelsUnread flag.
    'f90e490283d20002b9232b343e1f469f5d50dfaf67a5e0fc4379e4b3f6735e36',
    // 907 additionally preserves modelsLoading in deduplicated catalogs.
    '214f4092c8c5030df7f830e85a0e9b0af9ea9733ed88b7a8a985b27b57ac90ba',
    // 911 additionally preserves modelDiscoveryError in deduplicated catalogs.
    '49e0ea8528db944cfdb2c6523f98c0efe6a315bdb40dc3cb5663d83fd3a69c47',
    // 919 additionally preserves modelsRead and antigravityOrchestrator fields.
    '862d35c753b247b405c5192ee454d55b1ce901cd8e785d835bbf2053ca2d2dfe',
    // 931/933 additionally preserves autoCompactPercent, autoCompactNative, and autoCompactOwn.
    '01927213632b12fb01328142bf89e496d1ad66b9eae4d1a0fa30cac31c81b66e',
  ],
};
const MARKERS = ['mirasim-speed-picker:', 'mirasim-unified-controls:', 'mirasim-claude-controls:', 'mirasim-ultracode-toggle:', 'mirasim-claude-fast-toggle:', 'mirasim-powertools:'];
function fail(code, message, details) { throw new compat.CompatibilityError(code, message, details); }
function escape(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function regex(pattern) { return new RegExp(pattern.replaceAll('@ID', ID), 'g'); }
function only(source, pattern, label) {
  const matches = [...source.matchAll(pattern)];
  if (matches.length !== 1) fail('split-structure-mismatch', `${label}: expected one match, found ${matches.length}`);
  return matches[0];
}
function replaceOnce(source, before, after, label) {
  const at = source.indexOf(before);
  if (at < 0 || source.indexOf(before, at + before.length) >= 0) fail('split-structure-mismatch', `${label}: missing or ambiguous anchor`);
  return source.slice(0, at) + after + source.slice(at + before.length);
}
function trusted(source, name, family, ownerPath, evidence) {
  const body = compat.extractFunction(source, name);
  const fingerprint = compat.structuralFingerprint(body);
  const accepted = Array.isArray(TRUSTED[family]) ? TRUSTED[family] : [TRUSTED[family]];
  if (!accepted.includes(fingerprint)) fail('split-unverified-structure', `${family} function changed; manual adaptation is required`, { ownerPath, name, fingerprint });
  evidence.push({ family, function: name, ownerPath, fingerprint });
  return body;
}
function imports(source) {
  return [...source.matchAll(/import\{([^}]+)\}from"([^"]+)"/g)].map(match => ({
    source: match[2], bindings: match[1].split(',').map(part => {
      const parsed = new RegExp(`^(${ID})(?: as (${ID}))?$`).exec(part.trim());
      if (!parsed) fail('split-import-format', 'Unsupported named import binding');
      return { imported: parsed[1], local: parsed[2] || parsed[1] };
    }),
  }));
}
function reactBindings(source) {
  const found = imports(source).filter(item => /(?:^|\/)react-vendor-[^/]+\.js$/.test(item.source));
  if (found.length !== 1) fail('split-import-format', 'Expected one React vendor import');
  const one = imported => {
    const bindings = found[0].bindings.filter(item => item.imported === imported);
    if (bindings.length !== 1) fail('split-import-format', `Expected one React ${imported} binding`);
    return bindings[0].local;
  };
  return { react: one('r'), jsx: one('j') };
}
function exportedBindings(source) {
  const matches = [...source.matchAll(/export\{([^}]+)\};?\s*$/g)];
  if (matches.length !== 1) fail('split-export-format', 'Expected one final named export block');
  return matches[0][1].split(',').map(part => {
    const parsed = new RegExp(`^(${ID})(?: as (${ID}))?$`).exec(part.trim());
    if (!parsed) fail('split-export-format', 'Unsupported named export binding');
    return { local: parsed[1], exported: parsed[2] || parsed[1] };
  });
}
function resolveImport(inputPath, specifier) {
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) return null;
  return path.posix.normalize(path.posix.join(path.posix.dirname(inputPath), specifier));
}
function linkedBinding(inputSource, inputPath, ownerSource, ownerPath, ownerLocal, evidence) {
  const exports = exportedBindings(ownerSource).filter(item => item.local === ownerLocal);
  if (exports.length !== 1) fail('split-link-mismatch', `Expected one export for ${ownerLocal}`);
  const candidates = imports(inputSource).filter(item => resolveImport(inputPath, item.source) === ownerPath)
    .flatMap(item => item.bindings).filter(item => item.imported === exports[0].exported);
  if (candidates.length !== 1) fail('split-link-mismatch', `Expected one import linked to ${ownerLocal}`);
  evidence.push({ family: 'module-link', ownerPath, ownerLocal, exported: exports[0].exported, inputPath, inputLocal: candidates[0].local });
  return candidates[0].local;
}
function balancedEnd(source, start, open, close) {
  let depth = 0, quote = null;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (source.startsWith('/*', i)) { i = source.indexOf('*/', i + 2); if (i < 0) break; i++; continue; }
    if (source.startsWith('//', i)) { i = source.indexOf('\n', i + 2); if (i < 0) break; continue; }
    if (ch === open) depth++;
    if (ch === close && --depth === 0) return i + 1;
  }
  fail('split-invalid-source', 'Unbalanced source expression');
}

function normalizeAssets(assets) {
  if (!(assets instanceof Map)) throw new TypeError('Frontend assets must be a Map of paths to source strings');
  for (const [name, source] of assets) {
    if (typeof name !== 'string' || typeof source !== 'string') throw new TypeError('Asset paths and sources must be strings');
  }
  return assets;
}

function detectFrontendAssets(assets) {
  normalizeAssets(assets);
  // A patched deduplicated catalog no longer starts with `models`; reject its
  // marker before locating native owners instead of misreporting it missing.
  if ([...assets.values()].some(source => MARKERS.some(marker => source.includes(marker)))) {
    fail('already-patched', 'Prepare controls from the verified original assets');
  }
  const inputCandidates = [...assets].filter(([,source]) => source.includes('data-route-pick') && source.includes('hub.selectEffort'));
  const catalogCandidates = [...assets].filter(([,source]) => /case"catalog":(?:[$\w]+\.setState\(|\{const [$\w]+=\{models:)/.test(source));
  if (inputCandidates.length !== 1 || catalogCandidates.length !== 1) fail('split-assets-ambiguous', 'Expected one input module and one catalog owner', { inputs: inputCandidates.map(x => x[0]), catalogs: catalogCandidates.map(x => x[0]) });
  const [inputPath, input] = inputCandidates[0], [catalogPath, owner] = catalogCandidates[0];
  if (inputPath === catalogPath) {
    const detected = compat.detectFrontend(input);
    return { compatible: true, paths: [inputPath], mode: 'single', metadata: { ...detected.metadata, inputPath, catalogPath }, evidence: detected.evidence };
  }

  const evidence = [], ui = reactBindings(input), shared = reactBindings(owner);
  const context = only(owner, regex(String.raw`function (?<hook>@ID)\(\)\{const (?<value>@ID)=${escape(shared.react)}\.useContext\((?<context>@ID)\);if\(!\k<value>\)throw new Error\("useWorkbenchHost must be used inside <Workbench> \(WorkbenchHostProvider\)"\);return \k<value>\}`), 'Shared Workbench context');
  trusted(owner, context.groups.hook, 'context', catalogPath, evidence);
  const provider = only(owner, regex(String.raw`function (?<provider>@ID)\(\{value:(?<value>@ID),children:(?<children>@ID)\}\)\{return ${escape(shared.jsx)}\.jsx\(${escape(context.groups.context)}\.Provider,\{value:\k<value>,children:\k<children>\}\)\}`), 'Shared Workbench provider');
  trusted(owner, provider.groups.provider, 'provider', catalogPath, evidence);
  const legacyCatalog = [...owner.matchAll(regex(String.raw`case"catalog":(?<store>@ID)\.setState\((?<state>@ID)=>\(\{catalogs:\{\.\.\.\k<state>\.catalogs,\[(?<frame>@ID)\.agent\]:\{models:\k<frame>\.models,`))];
  const deduplicatedCatalog = [...owner.matchAll(regex(String.raw`case"catalog":\{const (?<catalog>@ID)=\{models:(?<frame>@ID)\.models,[^{};]+\};(?<store>@ID)\.setState\((?<state>@ID)=>(?<equal>@ID)\(\k<state>\.catalogs\[\k<frame>\.agent\],\k<catalog>\)\?\k<state>:\{catalogs:\{\.\.\.\k<state>\.catalogs,\[\k<frame>\.agent\]:\k<catalog>\}\}\);break\}`))];
  if (legacyCatalog.length + deduplicatedCatalog.length !== 1) fail('split-structure-mismatch', 'Expected exactly one shared catalog reducer');
  const catalog = legacyCatalog[0] || deduplicatedCatalog[0];
  if (deduplicatedCatalog.length) {
    const fingerprint = compat.structuralFingerprint(catalog[0]);
    const accepted = Array.isArray(TRUSTED.deduplicatedCatalog) ? TRUSTED.deduplicatedCatalog : [TRUSTED.deduplicatedCatalog];
    if (!accepted.includes(fingerprint)) fail('split-unverified-structure', 'Deduplicated catalog reducer changed; manual adaptation is required', { ownerPath: catalogPath, fingerprint });
    evidence.push({ family: 'deduplicatedCatalog', ownerPath: catalogPath, fingerprint });
    trusted(owner, catalog.groups.equal, 'catalogEquality', catalogPath, evidence);
  }
  const request = only(owner, regex(String.raw`function (?<request>@ID)\((?<client>@ID),(?<frame>@ID),(?<expected>@ID),(?<options>@ID)=\{\}\)\{const\{match:@ID,rejectOnError:@ID=!0,(?:matchError:@ID,)?timeoutMs:@ID=15e3\}=\k<options>;return new Promise\(`), 'Shared acknowledged request');
  trusted(owner, request.groups.request, 'request', catalogPath, evidence);
  const select = only(owner, regex(String.raw`function (?<select>@ID)\(\{value:@ID,options:@ID,onChange:@ID,className:@ID,placeholder:@ID="—",disabled:@ID=!1,readOnly:@ID=!1,size:@ID="md",leading:@ID,mono:@ID=!1,variant:@ID="input",collapseWhenSingle:@ID=!0,align:@ID="start",valueContent:@ID,ariaLabel:@ID,menuMinWidth:@ID(?:,menuMaxHeight:@ID=\d+)?\}\)`), 'Shared Select');
  trusted(owner, select.groups.select, 'select', catalogPath, evidence);
  const linked = name => linkedBinding(input, inputPath, owner, catalogPath, name, evidence);
  const symbols = { REACT: ui.react, JSX: ui.jsx, STORE: linked(catalog.groups.store), CONTEXT: linked(context.groups.hook), REQUEST: linked(request.groups.request), SELECT: linked(select.groups.select) };
  const contextProvider = linked(provider.groups.provider);

  const route = only(input, regex(String.raw`function (?<route>@ID)\(\{agent:(?<agent>@ID),agentLabel:@ID,model:(?<model>@ID),modelTitle:@ID,routeLeg:@ID,routeWord:@ID,routeProvider:@ID=!1,(?:subscription:@ID=!1,)?(?:credit:@ID=null,)?workspace:(?<workspace>@ID),checkout:@ID,efforts:@ID,effort:@ID,onEffort:(?<onEffort>@ID),stripAnchorRef:@ID,open:@ID,onOpen:@ID,disabled:(?<disabled>@ID),tail:(?<tail>@ID),(?:right:(?<right>@ID),rightKey:@ID,)?(?:speed:@ID,)?t:@ID\}\)`), 'Split compact route');
  const routeBody = trusted(input, route.groups.route, 'route', inputPath, evidence);
  const measuredRoute = route.groups.right !== undefined;
  const inlineControlsRoute = measuredRoute && routeBody.includes('className:"flex min-w-0 flex-1 items-stretch overflow-hidden text-fg-3"');
  const compact = only(routeBody, regex(String.raw`children:\[@ID,@ID\]\}\)\),${escape(route.groups.tail)},${escape(measuredRoute ? route.groups.right : route.groups.workspace)}&&`), 'Split compact insertion');
  const budget = measuredRoute ? null : only(routeBody, regex(String.raw`(?<function>@ID)\(\{model:${escape(route.groups.model)},effort:@ID,budget:${escape(route.groups.tail)}\?(?<base>@ID)-(?<cost>@ID):\k<base>\}\)`), 'Split compact budget');
  // Keep Claude's second row outside the 840 measured route. Wrapping its flex
  // children would change the native max-content density measurement. For 864+
  // where the route itself lives inside the horizontal `data-composer="controls"`
  // row, place Claude's compact row right after that controls bar instead.
  const claudeRow = measuredRoute && !inlineControlsRoute ? only(routeBody, regex(String.raw`\}\)\]\}\),(?<available>@ID)&&${escape(route.groups.onEffort)}&&${escape(ui.jsx)}\.jsx\(@ID,\{open:`), 'Measured route second-row insertion') : null;
  let routeMeasure = null, routeObserver = null, measureProp = '';
  if (measuredRoute) {
    const legacyMeasure = [...routeBody.matchAll(regex(String.raw`${escape(ui.react)}\.useLayoutEffect\(\(\)=>\{const (?<node>@ID)=(?<ref>@ID)\.current;\k<node>&&(?<measure>@ID)\(\k<node>\)\},\[`))];
    const observerMeasure = [...routeBody.matchAll(regex(String.raw`const (?<controller>@ID)=${escape(ui.react)}\.useRef\(null\);${escape(ui.react)}\.useLayoutEffect\(\(\)=>\{const (?<node>@ID)=(?<ref>@ID)\.current;if\(!\k<node>\)return;const (?<instance>@ID)=@ID\(\k<node>\);return \k<controller>\.current=\k<instance>,\(\)=>\{\k<controller>\.current=null,\k<instance>\.stop\(\)\}\},\[\]\);[\s\S]{1,120}?${escape(ui.react)}\.useLayoutEffect\(\(\)=>\{\k<controller>\.current\?\.reprobe\(\)\},\[`))];
    if (legacyMeasure.length + observerMeasure.length !== 1) fail('split-structure-mismatch', `Native measured route refresh: expected one match, found ${legacyMeasure.length + observerMeasure.length}`);
    if (legacyMeasure.length) {
      routeMeasure = legacyMeasure[0];
      measureProp = `,measureRoute:()=>{const mirasimRouteNode=${routeMeasure.groups.ref}.current;if(mirasimRouteNode)${routeMeasure.groups.measure}(mirasimRouteNode)}`;
    } else {
      routeObserver = observerMeasure[0];
      measureProp = `,measureRoute:()=>{${routeObserver.groups.controller}.current?.reprobe()}`;
    }
  }
  const invocation = only(input, regex(String.raw`(?<sheet>@ID)&&${escape(ui.jsx)}\.jsx\(${escape(route.groups.route)},\{agent:(?<agent>@ID),agentLabel:[\s\S]{1,1800}?efforts:(?<efforts>@ID),effort:(?<effort>@ID),onEffort:(?<onEffort>@ID),[\s\S]{1,1800}?disabled:!(?<agents>@ID)\.length,`), 'Split compact invocation');
  const parent = invocation.groups;
  const layout = only(input, regex(measuredRoute
    ? String.raw`${escape(parent.sheet)}=(?<hook>@ID)\(\)==="sheet"`
    : String.raw`(?<layout>@ID)=(?<hook>@ID)\(\),${escape(parent.sheet)}=\k<layout>==="sheet"`), 'Split layout guard');
  const desktop = only(input, regex(String.raw`${escape(ui.jsx)}\.jsx\((?<effortControl>@ID),\{current:${escape(parent.effort)},options:${escape(parent.efforts)},onSelect:${escape(parent.onEffort)},label:(?<translate>@ID)\("hub.selectEffort"\),(?:t:\k<translate>|t)(?:,speed:@ID)?\}\)`), 'Split desktop effort');
  let effortBody;
  if (new RegExp(`(?<![$\\w])function ${escape(desktop.groups.effortControl)}\\(`).test(input)) {
    effortBody = trusted(input, desktop.groups.effortControl, 'effort', inputPath, evidence);
    if (!effortBody.includes(`${layout.groups.hook}()==="sheet"`)) fail('split-structure-mismatch', 'Desktop and compact layouts do not share their guard');
  } else {
    const effortImports = imports(input).flatMap(item => {
      const targetPath = resolveImport(inputPath, item.source);
      return targetPath && assets.has(targetPath)
        ? item.bindings.filter(b => b.local === desktop.groups.effortControl).map(b => ({ targetPath, imported: b.imported }))
        : [];
    });
    if (effortImports.length !== 1) fail('split-link-mismatch', `Expected one imported owner for effort control ${desktop.groups.effortControl}`);
    const effortOwnerPath = effortImports[0].targetPath;
    const effortOwnerSource = assets.get(effortOwnerPath);
    const effortExports = exportedBindings(effortOwnerSource).filter(item => item.exported === effortImports[0].imported);
    if (effortExports.length !== 1) fail('split-link-mismatch', `Expected one exported effort binding for ${effortImports[0].imported}`);
    const effortLocal = effortExports[0].local;
    evidence.push({ family: 'module-link', ownerPath: effortOwnerPath, ownerLocal: effortLocal, exported: effortExports[0].exported, inputPath, inputLocal: desktop.groups.effortControl });
    effortBody = trusted(effortOwnerSource, effortLocal, 'effort', effortOwnerPath, evidence);
    const effortSheet = only(effortBody, regex(String.raw`(?<hook>@ID)\(\)==="sheet"`), 'Shared effort layout guard');
    const linkedHook = linkedBinding(input, inputPath, effortOwnerSource, effortOwnerPath, effortSheet.groups.hook, evidence);
    if (linkedHook !== layout.groups.hook) fail('split-structure-mismatch', 'Desktop and compact layouts do not share their guard');
  }
  const composer = only(input, regex(String.raw`${escape(ui.react)}\.memo\(function\(\{t(?::${escape(desktop.groups.translate)})?,active:@ID,draftKey:@ID,placeholder:@ID,busy:@ID,backgroundBusy:@ID,stopping:@ID,sending:@ID,agents:${escape(parent.agents)},agent:${escape(parent.agent)},onAgent:@ID,onRefreshModels:@ID,models:@ID,model:@ID,onModel:@ID,efforts:${escape(parent.efforts)},effort:${escape(parent.effort)},onEffort:${escape(parent.onEffort)},`), 'Split input composer');
  const argsStart = input.indexOf('function(', composer.index) + 'function'.length;
  const argsEnd = balancedEnd(input, argsStart, '(', ')');
  if (input[argsEnd] !== '{') fail('split-structure-mismatch', 'Unexpected split composer body');
  const end = balancedEnd(input, argsEnd, '{', '}');
  if (![invocation.index, desktop.index].every(at => at > argsEnd && at < end)) fail('split-structure-mismatch', 'Both layouts must belong to the same input composer');
  let inlineControlsClaudeAnchor = null, inlineControlsClaudeReplacement = null;
  if (inlineControlsRoute) {
    const composerSlice = input.slice(argsEnd, end);
    const controlsCall = only(composerSlice, regex(String.raw`${escape(ui.jsx)}\.jsxs\("div",\{(?:ref:@ID,)?"data-composer":"controls",`), 'Inline sheet route controls container');
    const controlsStart = argsEnd + controlsCall.index;
    const controlsOpenParen = input.indexOf('(', controlsStart);
    const controlsEnd = balancedEnd(input, controlsOpenParen, '(', ')');
    if (!(invocation.index > controlsStart && invocation.index < controlsEnd)) {
      fail('split-structure-mismatch', 'Inline sheet route must belong to data-composer="controls"');
    }
    inlineControlsClaudeAnchor = input.slice(controlsStart, controlsEnd);
    inlineControlsClaudeReplacement = `${inlineControlsClaudeAnchor},/* mirasim-speed-picker:measured-claude-row */${parent.sheet}&&${parent.agent}==="claude"&&${ui.jsx}.jsx("div",{className:"flex items-center gap-1 px-2.5 pb-2 pt-0",children:${ui.jsx}.jsx(MirasimSpeedPickerV1,{agent:${parent.agent},disabled:!${parent.agents}.length,compact:true,separateRow:true})})`;
  }
  if (/serviceTier|service_tier|speedTier|fastMode|ultracodeEnabled|data-mirasim-/.test(routeBody + input.slice(argsEnd, end))) fail('native-speed-control', 'The split input composer already handles speed controls');
  const hasNativeServiceTier = catalog[0].includes(`serviceTier:${catalog.groups.frame}.serviceTier`);
  if ((catalog[0].includes('serviceTier:') && !hasNativeServiceTier) || catalog[0].includes('serviceTiers:') || catalog[0].includes('fastMode:') || catalog[0].includes('ultracodeEnabled:')) {
    fail('native-speed-control', 'The catalog reducer already handles custom control fields');
  }
  const catalogFields = hasNativeServiceTier
    ? `fastMode:${catalog.groups.frame}.fastMode,ultracodeEnabled:${catalog.groups.frame}.ultracodeEnabled,serviceTiers:${catalog.groups.frame}.serviceTiers,`
    : `fastMode:${catalog.groups.frame}.fastMode,ultracodeEnabled:${catalog.groups.frame}.ultracodeEnabled,serviceTier:${catalog.groups.frame}.serviceTier,serviceTiers:${catalog.groups.frame}.serviceTiers,`;
  const metadata = {
    inputPath, catalogPath, symbols, routeFunction: route.groups.route, routeMode: measuredRoute ? 'measured' : 'budgeted',
    routeMeasureFunction: routeMeasure?.groups.measure || (routeObserver ? 'reprobe' : null),
    routeRef: (routeMeasure || routeObserver)?.groups.ref || null,
    routeController: routeObserver?.groups.controller || null,
    catalogMode: deduplicatedCatalog.length ? 'deduplicated' : 'legacy',
    catalogEqualityFunction: catalog.groups.equal || null,
    catalogFrame: catalog.groups.frame, catalogStore: catalog.groups.store,
    contextProvider, contextProviderImported: contextProvider, contextVariable: null,
    contextOwner: { path: catalogPath, context: context.groups.context, provider: provider.groups.provider },
    routeAnchor: compact[0],
    routeReplacement: compact[0].replace(`,${route.groups.tail},`, () => `,/* mirasim-speed-picker:compact */${measuredRoute ? `${route.groups.agent}==="codex"&&` : ''}${ui.jsx}.jsx(MirasimSpeedPickerV1,{agent:${route.groups.agent},disabled:${route.groups.disabled},compact:true${measureProp}}),${route.groups.tail},`),
    claudeRowAnchor: inlineControlsClaudeAnchor || claudeRow?.[0] || null,
    claudeRowReplacement: inlineControlsClaudeReplacement || (claudeRow ? claudeRow[0].replace(`,${claudeRow.groups.available}&&`, () => `,/* mirasim-speed-picker:measured-claude-row */${route.groups.agent}==="claude"&&${ui.jsx}.jsx(MirasimSpeedPickerV1,{agent:${route.groups.agent},disabled:${route.groups.disabled},compact:true,separateRow:true}),${claudeRow.groups.available}&&`) : null),
    desktopAnchor: desktop[0],
    desktopReplacement: `${desktop[0]},/* mirasim-speed-picker:desktop */!${parent.sheet}&&${ui.jsx}.jsx(MirasimSpeedPickerV1,{agent:${parent.agent},disabled:!${parent.agents}.length})`,
    catalogAnchor: catalog[0],
    catalogReplacement: catalog[0].replace(`models:${catalog.groups.frame}.models,`, `/* mirasim-speed-picker:catalog */${catalogFields}models:${catalog.groups.frame}.models,`),
    budgetAnchor: budget?.[0] || null,
    budgetReplacement: budget ? budget[0].replace(`budget:${route.groups.tail}?${budget.groups.base}-${budget.groups.cost}:${budget.groups.base}`, `budget:Math.max(8,(${route.groups.tail}?${budget.groups.base}-${budget.groups.cost}:${budget.groups.base})-(${route.groups.agent}==="codex"?9:0))`) : null,
    compactAgent: route.groups.agent,
    controlFunction: 'MirasimSpeedPickerV1', speedFunction: 'MirasimCodexSpeedPickerV3', ultracodeFunction: 'MirasimUltracodeToggleV1', fastFunction: 'MirasimClaudeFastToggleV4', queueFunction: 'MirasimClaudeSettingsRequestV4', claudeControlsFunction: 'MirasimClaudeControlsV4',
    powertools: null,
  };
  const ptDet = powertoolsUi.detectPowertoolsFrontend(input);
  metadata.powertools = ptDet.metadata;
  evidence.push(...ptDet.evidence);
  return { compatible: true, mode: 'split', paths: [inputPath, catalogPath], metadata, evidence };
}

function readTemplate(name) { return fs.readFileSync(path.join(__dirname, name), 'utf8'); }
function resolvedTemplate(template, symbols) {
  for (const [key, value] of Object.entries(symbols)) template = template.replaceAll(`__${key}__`, value);
  if (/__[A-Z]+__/.test(template)) fail('invalid-template', 'Unresolved controls template binding');
  return template;
}
function patchFrontendAssets(assets, options = {}) {
  const detected = detectFrontendAssets(assets), m = detected.metadata;
  if (detected.mode === 'single') {
    const patched = controls.patchControlsFrontend(assets.get(m.inputPath), options);
    return { ...patched, mode: 'single', paths: detected.paths, metadata: { ...patched.metadata, inputPath: m.inputPath, catalogPath: m.catalogPath }, files: new Map([[m.inputPath, patched.source]]) };
  }
  let speed = resolvedTemplate(options.speedTemplate ?? readTemplate('speed-picker.template.js'), m.symbols);
  speed = replaceOnce(speed, 'function MirasimSpeedPickerV1(', 'function MirasimCodexSpeedPickerV3(', 'Name the preserved Codex component');
  if (m.routeMode === 'measured') {
    speed = replaceOnce(speed, 'function MirasimCodexSpeedPickerV3({ agent, disabled = false }) {',
      'function MirasimCodexSpeedPickerV3({ agent, disabled = false, measureRoute }) {', 'Pass native route measurement');
    speed = replaceOnce(speed, 'const value = pending ?? current;',
      `const value = pending ?? current;\n  ${m.symbols.REACT}.useLayoutEffect(() => { if (typeof measureRoute === "function") measureRoute(); }, [value, locale, measureRoute]);`,
      'Refresh native density when the speed label changes');
  }
  let uc = unified.createUltracodeSource(m, options.ultracodeTemplate ?? readTemplate('ultracode-toggle.template.js'));
  uc = replaceOnce(uc, `await ${m.symbols.REQUEST}(client,`, 'await MirasimClaudeSettingsRequestV4(client,', 'Use serialized Claude settings writes');
  uc = replaceOnce(uc, '{ match: frame => frame.agent === "claude" });', '{ match: frame => frame.agent === "claude" && typeof frame.ultracodeEnabled === "boolean" && frame.ultracodeEnabled === next });', 'Validate the Ultracode acknowledgement');
  const fast = controls.createFastSource(m, options.fastTemplate ?? readTemplate('claude-fast-toggle.template.js'));
  const jsx = m.symbols.JSX;
  const compactStyle = m.routeMode === 'measured'
    ? '...props.compact?props.separateRow?{width:"100%",marginTop:4}:{flexBasis:"100%",width:"100%",order:99}:{}'
    : '...props.compact?{flexBasis:"100%",width:"100%",order:99}:{}';
  const group = `/* mirasim-claude-controls:v4 */\nfunction MirasimClaudeControlsV4(props){return ${jsx}.jsxs("div",{"data-mirasim-claude-controls":"v4",style:{display:"flex",alignItems:"center",gap:2,flexShrink:0,${compactStyle}},children:[${jsx}.jsx(MirasimUltracodeToggleV1,props),${jsx}.jsx(MirasimClaudeFastToggleV4,props)]})}\n`;
  const wrapper = `/* mirasim-unified-controls:v3 */\nfunction MirasimSpeedPickerV1(props){return props.agent==="claude"?${jsx}.jsx(MirasimClaudeControlsV4,props):props.agent==="codex"?${jsx}.jsx(MirasimCodexSpeedPickerV3,props):null}\n`;
  let input = assets.get(m.inputPath);
  for (const [before, after, label] of [
    [m.routeAnchor, m.routeReplacement, 'Split compact control insertion'],
    [m.claudeRowAnchor, m.claudeRowReplacement, 'Measured compact Claude second row'],
    [m.desktopAnchor, m.desktopReplacement, 'Split desktop control insertion'],
    [m.budgetAnchor, m.budgetReplacement, 'Split compact Codex budget'],
    [`function ${m.routeFunction}(`, `${speed}\n${uc}\n${fast}\n${group}${wrapper}function ${m.routeFunction}(`, 'Add controls using verified imported helpers'],
  ].filter(([before]) => before !== null)) input = replaceOnce(input, before, after, label);
  const routeBefore = compat.extractFunction(input, m.routeFunction);
  const routeAfter = m.routeMode === 'measured' ? routeBefore : replaceOnce(routeBefore, 'className:"flex w-full items-stretch overflow-hidden text-fg-3",children:[', `className:"flex w-full items-stretch overflow-hidden text-fg-3",style:${m.compactAgent}==="claude"?{flexWrap:"wrap",rowGap:4}:void 0,children:[`, 'Split compact second control row');
  input = replaceOnce(input, routeBefore, routeAfter, 'Keep split compact Claude rows separate');
  const ptPatched = powertoolsUi.patchPowertoolsFrontend(input, { symbols: m.symbols, routeFunction: m.routeFunction, template: options.powertoolsTemplate });
  input = ptPatched.source;
  const owner = replaceOnce(assets.get(m.catalogPath), m.catalogAnchor, m.catalogReplacement, 'Preserve all control fields in shared catalog owner');
  return { mode: 'split', paths: detected.paths, files: new Map([[m.inputPath, input], [m.catalogPath, owner]]), metadata: m, evidence: detected.evidence, changes: ['Patch verified split input module using existing named imports', 'Retain control fields in the separate catalog module', 'Preserve independent Fast/Ultracode controls and Codex speed behavior', ...ptPatched.changes] };
}

module.exports = { detectFrontendAssets, patchFrontendAssets };
