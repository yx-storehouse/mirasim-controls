'use strict';

const { extractFunction, structuralFingerprint } = require('./compat.cjs');
const MARKER = 'mirasim-ultracode:backend-v1';
const ID = '[$A-Z_a-z][$\\w]*';
const TRUSTED = {
  setter: ['a19b6ec7909b86d5f5033c99fd1de373c51d785267a901fd69dc423cbf0c63cd',
    // 0.0.824 derives Qwen's valid effort rungs from its selected model.
    'a16305ccf3f20c2b13f1ebd68ab8b3bd2cc571dab3c58579dee49d3903b5e51a',
    // 0.0.854+ resolves OpenCode effort options from the model's supported set.
    'f5e73090eda0a7184cdd1a42ac6680c9360b07133fcb04aba76d819c9f20a871',
    // 0.0.881+ adds Grok alongside Codex inside the contextWindow setter branch.
    // Removing only the grok branch yields f5e73090... verbatim.
    'c566ff3abc7ab8d8a86d3cd817f77cb133af9e8037fecfe7f8f2a4f589fcd9b4',
    // 0.0.883–0.0.896 resolves the active model override when model is omitted
    // and reads profile/BYOK effort lists before native defaults. Removing only
    // those two effort-lookup clauses yields c566ff3a... verbatim.
    'df2cdcf7a8d4a326f9142a9ca92bf82322dd2ab03972061cc160d3189d8ec575',
    // 0.0.898 adds only Antigravity's independent antigravityRunMode validation
    // and persistence branch; removing that branch yields df2cdcf7... verbatim.
    '385d5fb8a0f7bb8d491bd1c5843fbeaf2de58d78ae170e28375b92601c8b9340',
    // 0.0.907 adds Codex's memories boolean knob and optional effort prefix list.
    '6357debb8058af528255bb95d609a05009dec2214c589509969b69c34a322093',
    // 0.0.919 adds Codex platformLargeWindow and Antigravity antigravityOrchestrator;
    // removing those two branches yields 6357debb... verbatim.
    'aadddeeb72990ed7edd592b46109761eda472e50d0a860ecbbc18d5806dbfb2a',
    // 0.0.931/0.0.933 adds Claude's autoCompactNative boolean knob alongside autoCompactPercent.
    'b0112130c6c7409d7f6ece89f3fad596fa472f51faddb115448fb79066bbe6bd',
    // 0.0.940 removes Codex platformLargeWindow; removing it from 0.0.937 yields this hash verbatim.
    '800a3d2bffcdb8b65dff1836632f96a525084ec709ffd50dc9316b7cab7f2b23'],
  defaults: ['b2e434e59e439fd87e9d8c20e71473ce1736892e71d5d4f021e8ea8e0f623ed8',
    // 0.0.881+ reads Grok's persisted contextWindow alongside Codex's.
    // Removing only the grok branch yields b2e434e5... verbatim.
    'a35d82679d1534245b7634669c9e479d27f24e584cc6d5bd2bb882ea19245b7b',
    // 0.0.898 adds only Antigravity's antigravityRunMode default spread;
    // removing that spread yields a35d8267... verbatim.
    'd275f40d780d7ec49578864dc2758631f168b12053a3d6f841f22a91251fc0be',
    // 0.0.907 adds only Codex's persisted memories boolean spread.
    'ad8b0e47840dcac15d207351e5bf165a18c1be5faf90a379cba52ebc650bdd53',
    // 0.0.919 adds Codex platformLargeWindow and Antigravity antigravityOrchestrator.
    '9158c96cc83d808ae9081322c49f421f93ac3607bd3644320ff61a8a5a0e9522',
    // 0.0.931/0.0.933 adds Claude's autoCompactNative and autoCompactOwn fields.
    '4c1425ed8abe5ad684fc2fd8e395ef3979c92be22877a9d62027a764cdae6627',
    // 0.0.940 removes Codex platformLargeWindow; removing it from 0.0.937 yields this hash verbatim.
    '6eda89221a1d383903be4b4ad51e41381d7f230a8b27b4e6b5c722989897b4b5'],
  catalog: [
    '8a3fa6e0a68f47123303ddcec42528470c3ae77b2e7a3011e585b404f7a377b0',
    // 0.0.774 adds only Kimi default-model normalization. Removing that
    // independent branch yields the original catalog fingerprint above.
    '342ea10811ebf91914b99ded4857a75929b686c9be1f3acc659224e253ad7328',
    // 0.0.787 removes only the Antigravity thinkingText:"none" branch,
    // enabling its native thinking-display preference. Removing that branch
    // from 0.0.785 yields this exact hash; keep the native omission intact.
    '29112e6b013b3f9fb1d10910a1cc1fa14fe4e29f4a86b62ccf56c037ac5012d5',
    // 0.0.824 filters quota metadata to routed models, exposes native model
    // groups, and falls back to an available effort marked as the default.
    'cbebcae1a6110cc1c60a5608a253fb107915a4dd6724ad73cfbcebbe05baa621',
    // 0.0.854+ forwards optional route hints and native Codex service-tier maps.
    '24ce296650d6ae5affc523bffcb087c246e772d264330930a667a41fa4c8612a',
    // 0.0.863+ adds only CodeBuddy's optional modelsUnread flag; removing that
    // branch yields the 0.0.854+ catalog fingerprint above verbatim.
    '3f4c8fb5d38bacf494256eb7e4306e84d4a28c027b853d41d6b25fda0242133e',
    // 0.0.868+ adds only MiniMax Code default-model normalization; removing
    // that branch yields the 0.0.863+ catalog fingerprint above verbatim.
    '541fef632181ca3bf3b3a647f5a67052da3ce7812ae4ed71aeb8e4e01211c1f0',
    // 0.0.881+ adds only Grok's optional contextWindowOptions spread; removing
    // that branch yields the 0.0.868+ catalog fingerprint above verbatim.
    '95b49b71259e175d7ddfe0fa144dac9d95c0727b2b0fc203aa052cb997ba5787',
    // 0.0.883–0.0.887 drops only CodeBuddy's retired modelsUnread spread;
    // restoring that branch yields the 0.0.881 catalog fingerprint above verbatim.
    'cbc7eef6b381aa661b5fa876b627a57fe010bfcf83eac9c31bf4a67bd27ed795',
    // 0.0.896 adds agent default fallback, Antigravity model normalization, and
    // cloud-route defaultModel suppression; removing those three clauses yields
    // cbc7eef6... verbatim.
    '1bf05f137e5e5186a8792a047b06740964673f915e7dd55f16736189a7f6027c',
    // 0.0.898 adds only Antigravity's persisted antigravityRunMode spread;
    // removing that spread yields 1bf05f13... verbatim.
    'd6ec5939609cd5e5103f39767e5739db1ef707aba1c0ef80babb7a5a62bb2d9b',
    // 0.0.907 loads listModels before persistedAgentDefaults, filters by route,
    // reads sourceOptions effort, and spreads modelsLoading and Codex memories.
    'ad0c3fcc0490eaf01f7b57ae62eb54252a85466319351e43b58ca1aa5a61e89a',
    // 0.0.911 adds only Antigravity's modelDiscoveryError spread; removing that
    // spread yields the 0.0.907 catalog fingerprint above verbatim.
    'fea16444997f1efb7c2ef7c0b78d88fdc7c01057b69634da00107b3769054732',
    // 0.0.919 accepts optional route hint param and exposes modelsRead,
    // Codex platformLargeWindow, and Antigravity antigravityOrchestrator.
    'a8da43fdc00ea810527e7651efec893974d1fcab0d78c1034fd429758f623db5',
    // 0.0.931/0.0.933 adds Claude autoCompactNative/autoCompactOwn and default fallback.
    '0f80c89503eef54532cbd92e0e880face0f08a61457c5c7af78f80e2c7eeafa5',
    // 0.0.940 removes Codex platformLargeWindow; removing it from 0.0.937 yields this hash verbatim.
    '0694f5f55f4d24cb0f18d0b4c8444ac2eeaf0718763b3d4f820b6de968b7eb76',
  ],
  plugin: [
    '4e821bcbc2acaaba4188a75210005ccebd700bf4d8586f9c121e1e11211bf227',
    // 0.0.919 replaces async CLAUDE_WORKFLOW=1 with sync --settings {"ultracode":true}.
    '4319b47f4b5586ae60d8c5bb498ffadd2a3543783c99b11262996796a5da9b85',
  ],
  fingerprint: [
    '989148ceac68c71eed725ff959e26012269f725c3d898580c25b88df0d1e5411',
    // 0.0.785 also includes non-empty runAs.wrap in the executable identity.
    // Removing only that JSON-serialized wrapper suffix yields the old hash;
    // effort, extraArgs and sorted env remain unchanged. Keep it verbatim so
    // wrapped and unwrapped native runners cannot share a pooled process.
    '39b00d0525b0b079e45425abfceee4459d35ac985abfcf9bd997f2e9945bc53e',
    // 0.0.824 normalizes explicitly declared launch-volatile values for
    // reuse identity only. Actual spawn arguments/environment stay unchanged.
    '137d6e21a93b09ca4fa1af9fce96908f892615d2d18c9471bd4bcef33637b150',
  ],
  normalizer: ['a98958739e3a04b3055ed8411cc0e08098c54f32622352522744509f4d065280',
    '6e3967002b7ef55530903573dca5322470a48facfbcc84cc09ece860ad6eb4e6'],
  volatileNormalizer: ['bd89644756587ed3f14e6e514452144d52ba367c8d6a90cd9384dd9709964ebe'],
  mcpIdentityHasher: ['c6e2cc015480e1515ad4a596721422e74414139002bdd19843bf3bc9cfd2fce3'],
  // 0.0.771 adds actor/envKeys/path provenance to the return value. Its
  // environment and argument merge remain immutable, ordered, and unchanged.
  merge: ['b109e8c1023f6b376a3de8b0edb98902dc7483b0575ae9db5af4eca5cfe579c8',
    '9a1a677a0808c42ba20df2a7d6bdab4e4552fd92cddc5bdba6f984040cb8ef5d',
    // 0.0.824 adds ordered, deduplicated volatile-value propagation.
    '900312d990494f6a5ff3712c9f77546e350e2b1625af9f2b78adbe915cde70de',
    // 0.0.896 adds pathAppend alongside pathPrepend and Windows Path fallback;
    // env, extraArgs, configOverrides and volatile merging stay unchanged.
    '991e2529d48255b138a3cc78603430ef5ebe64b88efc5047f767f969d0b0caba'],
};
const RESPONSIBILITIES = {
  setter: 'Agent defaults validation and persistence',
  defaults: 'Persisted agent defaults reader',
  catalog: 'Model catalog and control fields',
  plugin: 'Claude Workflow spawn contribution',
  fingerprint: 'Claude runner reuse identity',
  normalizer: 'Runner identity argument normalization',
  merge: 'Per-turn spawn arguments and environment merge',
  volatileNormalizer: 'Declared volatile launch-value identity normalization',
  mcpIdentityHasher: 'MCP content identity normalization and hashing',
};

function fail(code, message, details = {}) {
  const error = new Error(message);
  error.code = code;
  error.details = details;
  throw error;
}
function escape(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function regex(pattern) { return new RegExp(pattern.replaceAll('@ID', ID), 'g'); }
function only(source, pattern, label) {
  const matches = [...source.matchAll(pattern)];
  if (matches.length !== 1) fail('ultracode-structure-mismatch', `${label}: expected one match, found ${matches.length}`);
  return matches[0];
}
function replaceOnce(source, before, after, label) {
  const first = source.indexOf(before);
  if (first < 0 || source.indexOf(before, first + before.length) !== -1) fail('ultracode-structure-mismatch', `${label}: missing or ambiguous anchor`);
  return source.slice(0, first) + after + source.slice(first + before.length);
}

function detectUltracodeBackend(source) {
  if (typeof source !== 'string') throw new TypeError('Backend source must be a string');
  if (source.includes(MARKER) || source.includes('claudeUltracodeEnabled') || source.includes('ultracodeEnabled')) {
    fail('ultracode-already-present', 'Ultracode handling is already present; restore the known original before applying this adapter.');
  }
  const point = source.indexOf('serviceTier applies to codex only');
  if (point < 0) fail('ultracode-structure-mismatch', 'Native settings setter was not found');
  const setterStart = source.lastIndexOf('function ', point);
  const setterHead = /^function ([$\w]+)\(([$\w]+),([$\w]+)\)\{/.exec(source.slice(setterStart));
  if (!setterHead) fail('ultracode-structure-mismatch', 'Unexpected settings setter signature');
  const setter = { name: setterHead[1], agent: setterHead[2], frame: setterHead[3] };
  setter.body = extractFunction(source, setter.name);
  if (!setter.body.includes('serviceTier applies to codex only')) fail('ultracode-structure-mismatch', 'Wrong settings setter owner');
  const config = only(setter.body, regex(String.raw`let (?<value>@ID)=\{\.\.\.(?<read>@ID)\(\)\},\{model:(?<model>@ID),effort:(?<effort>@ID)\}=(?<keys>@ID)\[${escape(setter.agent)}\];`), 'Settings configuration clone');
  const defaultsHead = only(source, regex(String.raw`function (?<name>@ID)\((?<agent>@ID)\)\{if\(!@ID\["has"\]\(\k<agent>\)\)return null;let (?<value>@ID)=${escape(config.groups.read)}\(\),`), 'Persisted defaults reader');
  const defaults = { ...defaultsHead.groups };
  defaults.body = extractFunction(source, defaults.name);
  const defaultsAccess = only(defaults.body, regex(String.raw`\.\.\.${escape(defaults.agent)}==="claude"\?\{"accessMode":(?<access>@ID)\(${escape(defaults.value)}\)\}:\{\}`), 'Claude persisted settings');
  const catalogHead = only(source, regex(String.raw`function (?<name>@ID)\((?<agent>@ID),(?<deps>@ID)(?:,@ID=null(?:,@ID)?)?\)\{let [^;]{0,240}(?<persisted>@ID)=\k<deps>\["persistedAgentDefaults"\]\(\k<agent>\),`), 'Model catalog reader');
  const catalog = { ...catalogHead.groups };
  catalog.body = extractFunction(source, catalog.name);
  const catalogAccess = only(catalog.body, regex(String.raw`\.\.\.${escape(catalog.agent)}==="claude"\?\{"outputStyles":await @ID\(\)\}:\{\}`), 'Claude catalog controls');
  const router = only(source, regex(String.raw`case"setAgentDefaults":\{let @ID=this\["host"\]\["setAgentDefaults"\]\((?<frame>@ID)\["agent"\],\{[^{}]{50,2400}?\}\);`), 'Native settings protocol forwarding');
  const routerAnchor = `"serviceTier":${router.groups.frame}["serviceTier"],`;
  only(router[0], new RegExp(escape(routerAnchor), 'g'), 'Settings service tier forwarding');
  const asyncPlugin = [...source.matchAll(regex(String.raw`function (?<name>@ID)\((?<enabled>@ID)\)\{return\{"id":"mirasim-claude-workflow","contributeSpawn":async\(\{agent:(?<agent>@ID),mode:(?<mode>@ID),effort:(?<effort>@ID)\}\)=>\k<agent>!=="claude"\|\|\k<mode>!=="run"\?null:await \k<enabled>\(\k<effort>\?\?null\)\?\{"env":\{"CLAUDE_WORKFLOW":"1"\}\}:null\}\}`))];
  const syncPlugin = [...source.matchAll(regex(String.raw`function (?<name>@ID)\(\)\{return\{"id":"mirasim-claude-workflow","contributeSpawn":\(\{agent:(?<agent>@ID),mode:(?<mode>@ID),effort:(?<effort>@ID)\}\)=>\k<agent>!=="claude"\|\|\k<mode>!=="run"\|\|!(?<syncCheck>@ID)\(\k<effort>\)\["workflow"\]\?null:\{"extraArgs":\["--settings",JSON\["stringify"\]\(\{"ultracode":true\}\)\]\}\}\}`))];
  if (asyncPlugin.length + syncPlugin.length !== 1) fail('ultracode-structure-mismatch', `Claude Workflow spawn plugin: expected one match, found ${asyncPlugin.length + syncPlugin.length}`);
  const pluginHead = asyncPlugin[0] || syncPlugin[0];
  const plugin = { ...pluginHead.groups, modeKind: syncPlugin.length ? 'sync-settings' : 'async-env', body: pluginHead[0] };
  const fingerprintHead = only(source, regex(String.raw`function (?<name>@ID)\((?<executable>@ID),(?<input>@ID)\)\{let @ID=\k<input>\["runAs"\]&&\k<input>\["runAs"\]\["refuse"\]===void 0\?\k<input>\["runAs"\]:null(?:,(?<volatileValue>@ID)=(?<volatileFactory>@ID)\(\k<input>\["launchVolatile"\]\))?;return JSON\["stringify"\]\(`), 'Claude runner fingerprint');
  const fingerprint = { ...fingerprintHead.groups };
  fingerprint.body = extractFunction(source, fingerprint.name);
  const volatileArgument = fingerprint.volatileValue ? ',' + escape(fingerprint.volatileValue) : '';
  const normalized = only(fingerprint.body, regex(String.raw`(?<name>@ID)\(${escape(fingerprint.input)}\["extraArgs"\]${volatileArgument}\),Object\["entries"\]\(${escape(fingerprint.input)}\["env"\]\?\?\{\}\)`), 'Runner arguments and environment identity');
  const normalizer = { name: normalized.groups.name, body: extractFunction(source, normalized.groups.name) };
  let identityNormalization = null;
  const identityDependencies = {};
  if (fingerprint.volatileFactory) {
    const factory = { name: fingerprint.volatileFactory, body: extractFunction(source, fingerprint.volatileFactory) };
    const minimum = only(factory.body, regex(String.raw`\["length"\]>=(?<name>@ID)`), 'Volatile-value minimum length');
    const replacement = only(factory.body, regex(String.raw`\["join"\]\((?<name>@ID)\)`), 'Volatile-value identity marker');
    // The factory fingerprint deliberately normalizes identifiers, so also
    // verify its external constants instead of trusting renamed bindings.
    const minimumValue = only(source, new RegExp(`(?:^|[^$\\w])${escape(minimum.groups.name)}=(\\d+)(?=[,;])`, 'g'), 'Volatile minimum constant');
    const markerValue = only(source, new RegExp(`(?:^|[^$\\w])${escape(replacement.groups.name)}=("(?:[^"\\\\]|\\\\.)*")(?=[,;])`, 'g'), 'Volatile marker constant');
    if (Number(minimumValue[1]) !== 16 || JSON.parse(markerValue[1]) !== '<boot-secret>') {
      fail('ultracode-unverified-structure', 'Declared volatile identity constants changed; manual adaptation is required', { family: 'volatileNormalizer', function: factory.name });
    }
    const hasherCall = only(fingerprint.body, regex(String.raw`(?<name>@ID)\(${escape(fingerprint.input)}\["mcpConfigPath"\],${escape(fingerprint.volatileValue)}\)`), 'Volatile MCP identity hashing');
    const hasher = { name: hasherCall.groups.name, body: extractFunction(source, hasherCall.groups.name) };
    identityNormalization = { factory, hasher, minimumName: minimum.groups.name, replacementName: replacement.groups.name, minimumLength: 16, marker: '<boot-secret>' };
    identityDependencies.volatileNormalizer = factory;
    identityDependencies.mcpIdentityHasher = hasher;
  }
  const mergeCall = only(source, regex(String.raw`(?<name>@ID)\(\[\{"env":(?<profile>@ID)\?\.\["env"\],"extraArgs":\k<profile>\?\.\["extraArgs"\],"configOverrides":\k<profile>\?\.\["configOverrides"\]\},\{"env":@ID\["env"\]\},\.\.\.@ID\]\)`), 'Fresh per-turn spawn merge');
  const merge = { name: mergeCall.groups.name, body: extractFunction(source, mergeCall.groups.name) };
  const evidence = [];
  for (const [family, item] of Object.entries({ setter, defaults, catalog, plugin, fingerprint, normalizer, merge, ...identityDependencies })) {
    const hash = structuralFingerprint(item.body);
    evidence.push({ family, function: item.name, fingerprint: hash });
    if (!TRUSTED[family]?.includes(hash)) {
      const responsibility = RESPONSIBILITIES[family];
      fail('ultracode-unverified-structure', `${responsibility} (${family}, ${item.name}) logic changed; manual adaptation is required`, {
        family, responsibility, function: item.name, fingerprint: hash,
        expectedFingerprints: [...(TRUSTED[family] || [])], actualFingerprint: hash,
      });
    }
  }
  return { compatible: true, evidence, metadata: { setter, config: config.groups, configAnchor: config[0], defaults, defaultsAnchor: defaultsAccess[0], catalog, catalogAnchor: catalogAccess[0], routerBody: router[0], routerAnchor, routerFrame: router.groups.frame, plugin, fingerprint, normalizer, merge, identityNormalization } };
}

function patchUltracodeBackend(source) {
  const detected = detectUltracodeBackend(source);
  const m = detected.metadata;
  const f = m.setter.frame, a = m.setter.agent;
  const validation = `if(${f}["ultracodeEnabled"]!==void 0){if(${a}!=="claude")throw new Error("ultracodeEnabled applies to claude only");if(typeof ${f}["ultracodeEnabled"]!=="boolean")throw new Error("ultracodeEnabled must be boolean");}`;
  let setter = m.setter.body.replace('{', `{/* ${MARKER} */${validation}`);
  setter = replaceOnce(setter, m.configAnchor, m.configAnchor + `if(${f}["ultracodeEnabled"]!==void 0)${m.config.value}["claudeUltracodeEnabled"]=${f}["ultracodeEnabled"];`, 'Persist independent Ultracode setting');
  const defaults = replaceOnce(m.defaults.body, m.defaultsAnchor, m.defaultsAnchor.replace('"accessMode":', `"ultracodeEnabled":${m.defaults.value}["claudeUltracodeEnabled"]===true,"accessMode":`), 'Expose persisted Ultracode setting');
  const catalog = replaceOnce(m.catalog.body, m.catalogAnchor, m.catalogAnchor.replace('"outputStyles":', `"ultracodeEnabled":${m.catalog.persisted}?.["ultracodeEnabled"]===true,"outputStyles":`), 'Expose Ultracode in Claude catalog');
  const router = replaceOnce(m.routerBody, m.routerAnchor, m.routerAnchor + `"ultracodeEnabled":${m.routerFrame}["ultracodeEnabled"],`, 'Forward independent Ultracode setting');
  const p = m.plugin;
  const plugin = p.syncCheck
    ? `function ${p.name}(){return{"id":"mirasim-claude-workflow","contributeSpawn":({agent:${p.agent},mode:${p.mode},effort:${p.effort}})=>{if(${p.agent}!=="claude"||${p.mode}!=="run")return null;const mirasimLegacyWorkflow=${p.syncCheck}(${p.effort})["workflow"];if(${m.config.read}()["claudeUltracodeEnabled"]!==true)return mirasimLegacyWorkflow?{"extraArgs":["--settings",JSON["stringify"]({"ultracode":true})]}:null;let mirasimSelectedEffort=typeof ${p.effort}==="string"?${p.effort}.trim().toLowerCase():"";if(mirasimSelectedEffort==="ultra")mirasimSelectedEffort="max";const mirasimUltracodeEnv={};if(["low","medium","high","xhigh","max"].includes(mirasimSelectedEffort))mirasimUltracodeEnv["CLAUDE_CODE_EFFORT_LEVEL"]=mirasimSelectedEffort;return{"extraArgs":["--effort","ultracode","--settings",JSON["stringify"]({"ultracode":true})],...(Object.keys(mirasimUltracodeEnv).length?{"env":mirasimUltracodeEnv}:{})}}}}`
    : `function ${p.name}(${p.enabled}){return{"id":"mirasim-claude-workflow","contributeSpawn":async({agent:${p.agent},mode:${p.mode},effort:${p.effort}})=>{if(${p.agent}!=="claude"||${p.mode}!=="run")return null;const mirasimLegacyWorkflow=await ${p.enabled}(${p.effort}??null);if(${m.config.read}()["claudeUltracodeEnabled"]!==true)return mirasimLegacyWorkflow?{"env":{"CLAUDE_WORKFLOW":"1"}}:null;let mirasimSelectedEffort=typeof ${p.effort}==="string"?${p.effort}.trim().toLowerCase():"";if(mirasimSelectedEffort==="ultra")mirasimSelectedEffort="max";const mirasimUltracodeEnv={"CLAUDE_WORKFLOW":"1"};if(["low","medium","high","xhigh","max"].includes(mirasimSelectedEffort))mirasimUltracodeEnv["CLAUDE_CODE_EFFORT_LEVEL"]=mirasimSelectedEffort;return{"extraArgs":["--effort","ultracode"],"env":mirasimUltracodeEnv}}}}`;
  const edits = [
    [m.setter.body, setter, 'Persist and validate independent Claude Ultracode boolean'],
    [m.defaults.body, defaults, 'Expose Ultracode state in settings acknowledgment'],
    [m.catalog.body, catalog, 'Expose Ultracode state in model catalog'],
    [m.routerBody, router, 'Forward Ultracode state from the UI protocol'],
    [m.plugin.body, plugin, 'Launch native Ultracode with the selected reasoning effort'],
  ];
  for (const [before, after, label] of edits) source = replaceOnce(source, before, after, label);
  return { source, changes: edits.map(item => item[2]), evidence: detected.evidence, metadata: m };
}

module.exports = { MARKER, detectUltracodeBackend, patchUltracodeBackend };
