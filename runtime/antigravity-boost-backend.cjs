'use strict';

const crypto = require('node:crypto');

const MARKER = 'mirasim-antigravity-boost:backend-v1';
const ID = '[$A-Z_a-z][$\\w]*';

// Native built-in Antigravity slash commands observed from `agy acp` (1.5.21+)
// `available_commands_update`, excluding `compact` and `swarm` which Mirasim
// already declares natively in x5l["antigravity"].
const ANTIGRAVITY_BUILTIN_COMMANDS = Object.freeze([
  { name: 'boost', description: 'Invoke the Boost multi-agent orchestrator for complex tasks.' },
  { name: 'goal', description: 'Run until the specified goal is completely finished.' },
  { name: 'plan', description: 'Plan carefully before executing a task.' },
  { name: 'grill-me', description: 'Interview me to align on a plan.' },
  { name: 'teamwork', description: 'Invoke a team of agents to autonomously tackle large projects.' },
  { name: 'schedule', description: 'Run an instruction on a recurring schedule or as a one-time timer.' },
  { name: 'browser', description: 'Invoke a browser agent for web tasks.' },
  { name: 'learn', description: 'Reflect on recent successes or corrections to capture reusable skills or rules.' },
]);

const TRUSTED = Object.freeze({
  agyCommandsTable: [
    // 0.0.842–0.0.877: compact + swarm
    '9fcb7d7f0685e4d5047a1a08f71dc0ade74e7c5f288745b9586714979a8d1c9e',
    // 0.0.881+: compact + native boost + swarm
    '22c964bd44496a2da0b129669e30776fdff14b74d533c5297443278596a22dc4',
  ],
  hostGetCommands: [
    'a78469b6a6b4d46b97d1ac207a3462256554324fbbbf3b8c75cdf17e30896e6f',
    // 0.0.887 fetches builtin/live commands and skills in parallel and lets
    // local commands/skills take precedence over live-discovered commands.
    '880c52e6fc659b4d0fb8cf4d730e11f38d018e5dca649f6bc4e88f035eb4023c',
  ],
  agyNotification: [
    // 0.0.842
    'f8c43af22ba54d40d4bd9578800e319959a68955d7989253a4bff30c4492c2ba',
    // 0.0.854+
    'e97899b9802031ade7d6dafd26744370c1e28c9416e4e32e0b4e281474d98404',
    // 0.0.907 extracts the failure-message regex check into a dedicated helper call
    'f066ab598492f430fbf535a42d5a2c220888b173820f42097d18bf2bc738c797',
    // 0.0.919 adds retryWatch progress tracking, spoke flag, and steers.roundFailed
    '52d82d9b8b61d25372922e5d1c9c71936b114e1e8ac2d41ded1c651927a4bced',
    // 0.0.937 resets stepProse on user_message_chunk and adds tool_call_update handler
    '40f517b0e2151f0d53a2c0a6ea96049df0c9c1f8d6a5671d50abbc53fb096094',
    // 0.0.940 filters narration resets via helper predicate on tool_call
    '2e4ccf57e43bbdf2055f199382bf4be5f61ed99eba80be25421b153840ccaed1',
  ],
  agyActivityProbe: ['5a41384354537fc119d2258461d7f1d6ced98afafb575fbcecc8e7307c42f6fa'],
  agySubagentFold: [
    '3194139faf3743bab9f948a2df3000007def3305d980155fddc809df1ee7d591',
    // 0.0.940 tracks refused/canceled generic tool errors on subagent fold
    'ce182af1b9771b6b85778d50abd0cd610c0ec3f88c0526583fc2341ba27ae158',
  ],
  agySubagentWatch: [
    '52e278dfe227391db8589b5cc9bfdd82b581f074f286b7ee711d08a088b7c02e',
    // 0.0.940 settles refused subagent folds as "failed" instead of "done"
    '72c8321cb6240d2d179e3f1f24bf439c90fc4c77190f8f4e33fcc89a00f0684f',
  ],
  agySubagentHistory: ['fbb654344aa59e515c4436f22c78b7811bad0cdeefe995f3742c0495d94397f1'],
  hostSubagentReaders: [
    'd314fe546f9f5f4b44280757c8360fed3c0c67104df5f479c5bb4d7d789141ec',
    // 0.0.896 adds native snapByKey/composeHistory trail fallback for non-Claude agents
    'e90e89633caf772c5502ab1054c4f9f4beca7fef2c49356eaf3962d21b2a188a',
  ],
  agyToolDetailReader: ['5482a00bbe890803134f33757fbaa4079e4d46ffe2ba663cc69fb11850e70d29'],
  agyTailStatus: [
    '63dfd38fb4aa7890fb21e04d81b280d055693a964ba99c7dfa214aadca68f579',
    // 0.0.896 natively marks GENERIC+CANCELED steps as idle; patch replacement stays a strict superset
    'f970864e33f7ef04db5c7e697e0289a3ca07ab129b1c026f53f8d8d5dabeb04b',
  ],
  agyNativeDbCache: [
    // 0.0.875–0.0.877 inline Map cache
    '7e54ad9348db18137bb0ee9c5e0d473ec9a8a30b5c346f5654db6a76b7c3a10f',
    // 0.0.881+ delegates to shared SQLite file cache helper
    '4536ad689c5cc3f79f69852078f85f3bb173bc3983e919b8830a880c29829907',
    // 0.0.931/0.0.933 delegates to async-refreshing shared SQLite cache helper
    '9034bbca04acc9cfb32b17c82a864f79efb90bacb8242195e03aeb48bb7309ba',
  ],
  agySharedDbCache: [
    // 0.0.881+ shared signature-keyed SQLite cache (S5)
    '00b3aff342c458a3f50116fddbf8e7f949e9832b6af25047595283293cfc4a15',
    // 0.0.931/0.0.933 async-refresh wrapper (c9s) over sync cache helper (one)
    'e815660b2ca7f6eb42be5a4229d9276eb77d1f985e33d79a1348e275ecdee81b',
  ],
  agySyncDbCache: [
    // 0.0.931/0.0.933 underlying sync signature-keyed SQLite cache (one)
    '14f9ac9f99dd8c587abe2ff345fbc94eac2ea4257c21a716be35b2d0e4062b51',
  ],
  agyListNativeSessions: [
    '2466f3f868e1f7de29efc31d7515f7270f67640c370e8152d5d8d5d097ee1d9b',
    // 0.0.896 extracts the shared status mapper called by both sync and async session listers
    '2990770e777bad9814aefc93ad78a0da99eb265210383e6e2530b642bfb17fa9',
  ],
  agyByokGateway: [
    // 0.0.857–0.0.883 Antigravity BYOK gateway spawn contributor
    '9b9aef9e9bab34734bbced2bacc653de0f287da96cb15fe2fc06f9a6caa5454e',
    // 0.0.886–0.0.911 normalizes `models/` prefix on genai wire before modelOverride
    '86445a5e3e9c78a1f0427f8797af42fe5ffd503502573696f3d16b24b3587b55',
    // 0.0.919 adds Responses bridge wire support alongside genai/openai direct gateway
    '6cac20fe3ecc18ad6fbab4d8f7039f29051e4a7c1ec92cd1f98d6b53a55af0c1',
  ],
});

const RESPONSIBILITIES = Object.freeze({
  agyCommandsTable: 'Antigravity built-in slash command table',
  hostGetCommands: 'Host slash command list assembly',
  agyNotification: 'Antigravity ACP notification dispatch',
  agyActivityProbe: 'Antigravity background activity mtime probe',
  agySubagentFold: 'Antigravity subagent transcript folder',
  agySubagentWatch: 'Antigravity live subagent coordinator',
  agySubagentHistory: 'Antigravity historical subagent loader',
  hostSubagentReaders: 'Host subagent trail and report readers',
  agyToolDetailReader: 'Antigravity lazy tool detail reader',
  agyTailStatus: 'Antigravity transcript tail running-state classifier',
  agyNativeDbCache: 'Antigravity conversation summaries SQLite WAL cache',
  agySharedDbCache: 'Shared SQLite signature-keyed cache helper',
  agySyncDbCache: 'Shared synchronous SQLite signature-keyed cache helper',
  agyListNativeSessions: 'Antigravity external Desktop/CLI session status mapper',
  agyByokGateway: 'Antigravity BYOK gateway spawn contributor',
});

const KEYWORDS = new Set(('function const let var if else return throw new typeof void null true false for of in while do break continue switch case default try catch finally async await yield class extends static get set delete this super instanceof import export from as with debugger').split(' '));
const BUILTINS = new Set(('Object Array String Number Boolean Math JSON Error TypeError Promise Set Map WeakMap WeakSet Date RegExp Symbol Intl BigInt Infinity NaN undefined window document globalThis console setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame getComputedStyle Buffer process').split(' '));
const REGEX_PREV_KEYWORDS = new Set(['return', 'case', 'throw', 'typeof', 'void', 'delete', 'in', 'instanceof', 'of', 'new', 'else', 'do', 'await', 'yield']);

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
  if (matches.length !== 1) fail('antigravity-boost-structure-mismatch', `${label}: expected one match, found ${matches.length}`);
  return matches[0];
}
function replaceOnce(source, before, after, label) {
  const first = source.indexOf(before);
  if (first < 0 || source.indexOf(before, first + before.length) >= 0) {
    fail('antigravity-boost-structure-mismatch', `${label}: missing or ambiguous anchor`);
  }
  return source.slice(0, first) + after + source.slice(first + before.length);
}

function balancedJsEnd(source, start, open = '{', close = '}') {
  let depth = 0, lastToken = '', lastChar = '';
  for (let i = start; i < source.length; i++) {
    const c = source[i];
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n') continue;
    if (source.startsWith('/*', i)) {
      const end = source.indexOf('*/', i + 2);
      if (end < 0) fail('invalid-source', 'Unterminated block comment');
      i = end + 1;
      continue;
    }
    if (source.startsWith('//', i)) {
      const end = source.indexOf('\n', i + 2);
      if (end < 0) break;
      i = end;
      continue;
    }
    if (c === '"' || c === "'") {
      i++;
      for (; i < source.length; i++) {
        if (source[i] === '\\') { i++; continue; }
        if (source[i] === c) break;
      }
      lastToken = ''; lastChar = 'S';
      continue;
    }
    if (c === '`') {
      i++;
      for (; i < source.length; i++) {
        if (source[i] === '\\') { i++; continue; }
        if (source[i] === '$' && source[i + 1] === '{') {
          i = balancedJsEnd(source, i + 1, '{', '}') - 1;
          continue;
        }
        if (source[i] === '`') break;
      }
      lastToken = ''; lastChar = 'S';
      continue;
    }
    if (c === '/' && (lastChar === '' || '([{:;,=!?&|+-*%^~<>'.includes(lastChar) || REGEX_PREV_KEYWORDS.has(lastToken))) {
      i++;
      let inClass = false;
      for (; i < source.length; i++) {
        if (source[i] === '\\') { i++; continue; }
        if (source[i] === '[') { inClass = true; continue; }
        if (source[i] === ']') { inClass = false; continue; }
        if (!inClass && source[i] === '/') break;
      }
      while (i + 1 < source.length && /[a-z]/i.test(source[i + 1])) i++;
      lastToken = ''; lastChar = 'R';
      continue;
    }
    if (c === open) depth++;
    if (c === close && --depth === 0) return i + 1;
    if (/[$A-Z_a-z]/.test(c)) {
      let j = i + 1;
      while (j < source.length && /[$\w]/.test(source[j])) j++;
      lastToken = source.slice(i, j); lastChar = 'I'; i = j - 1;
      continue;
    }
    if (/\d/.test(c)) {
      let j = i + 1;
      while (j < source.length && /[\d.eExXa-fA-F_]/.test(source[j])) j++;
      lastToken = ''; lastChar = 'N'; i = j - 1;
      continue;
    }
    lastToken = ''; lastChar = c;
  }
  fail('invalid-source', `Unbalanced ${open}${close} expression`);
}

function tokenizeJs(source) {
  const result = [];
  let i = 0;
  const push = (type, value) => result.push({ type, value });
  function quoted(quote) {
    const start = i++;
    while (i < source.length) {
      if (source[i] === '\\') { i += 2; continue; }
      if (source[i] === quote) { i++; push('literal', source.slice(start, i)); return; }
      i++;
    }
    fail('invalid-source', 'Unterminated quoted literal');
  }
  function template() {
    let start = i++;
    while (i < source.length) {
      if (source[i] === '\\') { i += 2; continue; }
      if (source[i] === '`') { i++; push('literal', source.slice(start, i)); return; }
      if (source[i] === '$' && source[i + 1] === '{') {
        push('literal', source.slice(start, i));
        push('punct', '${');
        i += 2;
        code(true);
        start = i;
        continue;
      }
      i++;
    }
    fail('invalid-source', 'Unterminated template literal');
  }
  function regexLiteral() {
    const start = i++;
    let inClass = false;
    while (i < source.length) {
      if (source[i] === '\\') { i += 2; continue; }
      if (source[i] === '[') { inClass = true; i++; continue; }
      if (source[i] === ']') { inClass = false; i++; continue; }
      if (!inClass && source[i] === '/') {
        i++;
        while (i < source.length && /[a-z]/i.test(source[i])) i++;
        push('literal', source.slice(start, i));
        return;
      }
      i++;
    }
    fail('invalid-source', 'Unterminated regex literal');
  }
  function canStartRegex() {
    const prev = result[result.length - 1];
    if (!prev) return true;
    if (prev.type === 'id') return REGEX_PREV_KEYWORDS.has(prev.value);
    if (prev.type === 'punct') return ![']', ')', '++', '--'].includes(prev.value);
    return false;
  }
  function code(interpolation = false) {
    let braces = 0;
    while (i < source.length) {
      const c = source[i];
      if (/\s/.test(c)) { i++; continue; }
      if (source.startsWith('//', i)) { const end = source.indexOf('\n', i + 2); i = end < 0 ? source.length : end + 1; continue; }
      if (source.startsWith('/*', i)) { const end = source.indexOf('*/', i + 2); if (end < 0) fail('invalid-source', 'Unterminated comment'); i = end + 2; continue; }
      if (c === '"' || c === "'") { quoted(c); continue; }
      if (c === '`') { template(); continue; }
      if (c === '/' && canStartRegex()) { regexLiteral(); continue; }
      if (interpolation && c === '}' && braces === 0) { push('punct', '}'); i++; return; }
      if (c === '{') braces++;
      if (c === '}') braces--;
      const identifier = /^[$A-Z_a-z][$\w]*/.exec(source.slice(i));
      if (identifier) { push('id', identifier[0]); i += identifier[0].length; continue; }
      const number = /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i.exec(source.slice(i));
      if (number) { push('literal', number[0]); i += number[0].length; continue; }
      const operator = /^(?:===|!==|>>>|\*\*|=>|==|!=|<=|>=|&&|\|\||\?\?|\?\.|\+\+|--|\+=|-=|\*=|\/=|\.\.\.|<<|>>)/.exec(source.slice(i));
      push('punct', operator ? operator[0] : c); i += operator ? operator[0].length : 1;
    }
    if (interpolation) fail('invalid-source', 'Unterminated template expression');
  }
  code();
  return result;
}

function structuralFingerprintRegexSafe(source) {
  const list = tokenizeJs(source), names = new Map();
  const normalized = list.map((token, i) => {
    if (token.type !== 'id') return `${token.type}:${token.value}`;
    const previous = list[i - 1]?.value, next = list[i + 1]?.value;
    const property = previous === '.' || previous === '?.' || next === ':' && ['{', ','].includes(previous);
    if (property || KEYWORDS.has(token.value) || BUILTINS.has(token.value)) return `id:${token.value}`;
    if (!names.has(token.value)) names.set(token.value, `v${names.size}`);
    return `binding:${names.get(token.value)}`;
  });
  return crypto.createHash('sha256').update(normalized.join('\n')).digest('hex');
}

function extractBlockAt(source, startIdx, bodyStartSearchFrom = startIdx) {
  const brace = source.indexOf('{', bodyStartSearchFrom);
  if (brace < 0) fail('antigravity-boost-structure-mismatch', 'Missing opening brace for target block');
  const end = balancedJsEnd(source, brace, '{', '}');
  return source.slice(startIdx, end);
}

function detectAgyNativeStatusWatch(source, evidence) {
  const hasNativeStatus = source.includes('CASCADE_RUN_STATUS_RUNNING') || source.includes('"agy-tail-state-v1"');
  if (!hasNativeStatus) return null;

  const tailMatch = only(
    source,
    regex(String.raw`function (?<name>@ID)\((?<arg>@ID)\)\{if\(\k<arg>\["type"\]==="PLANNER_RESPONSE"\)\{if\(\k<arg>\["status"\]==="CANCELED"\)return"idle";`),
    'Antigravity transcript tail classifier'
  );
  const agyTailStatus = {
    ...tailMatch.groups,
    body: extractBlockAt(source, tailMatch.index),
  };

  const inlineDbCacheMatches = [
    ...source.matchAll(
      regex(String.raw`function (?<name>@ID)\((?<homeArg>@ID),(?<storeArg>@ID)="cli"\)\{let (?<dbVar>@ID)=(?<pathMod>@ID)\["default"\]\["join"\]\((?<rootFn>@ID)\(\k<storeArg>,\k<homeArg>\),"conversation_summaries\.db"\),\{exists:(?<existsVar>@ID),signature:(?<sigVar>@ID)\}=(?<oilFn>@ID)\(\k<dbVar>\);if\(!\k<existsVar>\)return (?<mapVar>@ID)\["delete"\]\(\k<dbVar>\),null;let (?<hitVar>@ID)=\k<mapVar>\["get"\]\(\k<dbVar>\);if\(\k<hitVar>&&\k<hitVar>\["signature"\]===\k<sigVar>\)return \k<hitVar>;try\{let (?<resVar>@ID)=(?<lilFn>@ID)\(\k<dbVar>,\k<sigVar>,\k<storeArg>\);return \k<resVar>\?\(\k<mapVar>\["set"\]\(\k<dbVar>,\k<resVar>\),\k<resVar>\):\k<hitVar>\?\?null\}catch\{return \k<hitVar>\?\?null\}\}`)
    ),
  ];
  const sharedDbCacheMatches = [
    ...source.matchAll(
      regex(String.raw`function (?<name>@ID)\((?<homeArg>@ID),(?<storeArg>@ID)="cli"\)\{let (?<dbVar>@ID)=(?<pathMod>@ID)\["default"\]\["join"\]\((?<rootFn>@ID)\(\k<storeArg>,\k<homeArg>\),"conversation_summaries\.db"\);return (?<cacheFn>@ID)\("antigravity-catalog",\k<dbVar>,(?<rowArg>@ID)=>(?<readerFn>@ID)\(\k<rowArg>,\k<storeArg>\),\{"keepLastGood":true\}\)\}`)
    ),
  ];
  const sharedAsyncDbCacheMatches = [
    ...source.matchAll(
      regex(String.raw`function (?<name>@ID)\((?<homeArg>@ID),(?<storeArg>@ID)="cli"\)\{return (?<cacheFn>@ID)\("antigravity-catalog",(?<dbPathFn>@ID)\(\k<storeArg>,\k<homeArg>\),(?<specMap>@ID)\[\k<storeArg>\]\)\}`)
    ),
  ];
  let agyNativeDbCache;
  let agySharedDbCache = null;
  let agySyncDbCache = null;
  if (inlineDbCacheMatches.length === 1 && sharedDbCacheMatches.length === 0 && sharedAsyncDbCacheMatches.length === 0) {
    const dbCacheMatch = inlineDbCacheMatches[0];
    agyNativeDbCache = {
      mode: 'inline',
      ...dbCacheMatch.groups,
      body: extractBlockAt(source, dbCacheMatch.index),
    };
  } else if (sharedDbCacheMatches.length === 1 && inlineDbCacheMatches.length === 0 && sharedAsyncDbCacheMatches.length === 0) {
    const dbCacheMatch = sharedDbCacheMatches[0];
    const cacheFn = dbCacheMatch.groups.cacheFn;
    const sharedMatch = only(
      source,
      regex(String.raw`function ${escape(cacheFn)}\((?<nsArg>@ID),(?<pathArg>@ID),(?<fnArg>@ID),(?<optArg>@ID)=\{\}\)\{let (?<keyVar>@ID)=\k<nsArg>\+"\\0"\+\k<pathArg>,(?<sigVar>@ID)=(?<sigFn>@ID)\(\k<pathArg>\);if\(\k<sigVar>\["startsWith"\]\("-\|"\)\)return (?<mapVar>@ID)\["delete"\]\(\k<keyVar>\),null;`),
      'Shared SQLite signature-keyed cache helper'
    );
    const sharedBrace = source.indexOf('){', sharedMatch.index);
    agySharedDbCache = {
      name: cacheFn,
      ...sharedMatch.groups,
      body: extractBlockAt(source, sharedMatch.index, sharedBrace < 0 ? sharedMatch.index : sharedBrace + 1),
    };
    agyNativeDbCache = {
      mode: 'shared',
      ...dbCacheMatch.groups,
      sigFn: sharedMatch.groups.sigFn,
      mapVar: sharedMatch.groups.mapVar,
      body: extractBlockAt(source, dbCacheMatch.index),
    };
  } else if (sharedAsyncDbCacheMatches.length === 1 && inlineDbCacheMatches.length === 0 && sharedDbCacheMatches.length === 0) {
    const dbCacheMatch = sharedAsyncDbCacheMatches[0];
    const cacheFn = dbCacheMatch.groups.cacheFn;
    const sharedMatch = only(
      source,
      regex(String.raw`function ${escape(cacheFn)}\((?<nsArg>@ID),(?<pathArg>@ID),(?<specArg>@ID)\)\{let (?<hitVar>@ID)=(?<mapVar>@ID)\["get"\]\(\k<nsArg>\+"\\0"\+\k<pathArg>\);if\(\k<hitVar>&&!@ID\(\)&&!@ID\(\)\)\{let (?<sigVar>@ID)=(?<sigFn>@ID)\(\k<pathArg>\);if\(\k<sigVar>===\k<hitVar>\["signature"\]\)return \k<hitVar>\["value"\];if\(!\k<sigVar>\["startsWith"\]\("-\|"\)\)return @ID\(\k<nsArg>,\k<pathArg>,\k<specArg>\),\k<hitVar>\["value"\]\}return (?<syncFn>@ID)\(\k<nsArg>,\k<pathArg>,(?<dbArg>@ID)=>\k<specArg>\["build"\]\((?<rowsFn>@ID)\(\k<dbArg>,\k<specArg>\)\),\{"keepLastGood":true\}\)\}`),
      'Shared async SQLite signature-keyed cache helper'
    );
    const sharedBrace = source.indexOf('){', sharedMatch.index);
    agySharedDbCache = {
      name: cacheFn,
      ...sharedMatch.groups,
      body: extractBlockAt(source, sharedMatch.index, sharedBrace < 0 ? sharedMatch.index : sharedBrace + 1),
    };
    const syncFn = sharedMatch.groups.syncFn;
    const syncMatch = only(
      source,
      regex(String.raw`function ${escape(syncFn)}\((?<nsArg>@ID),(?<pathArg>@ID),(?<fnArg>@ID),(?<optArg>@ID)=\{\}\)\{let (?<keyVar>@ID)=\k<nsArg>\+"\\0"\+\k<pathArg>,(?<sigVar>@ID)=${escape(sharedMatch.groups.sigFn)}\(\k<pathArg>\);if\(\k<sigVar>\["startsWith"\]\("-\|"\)\)return ${escape(sharedMatch.groups.mapVar)}\["delete"\]\(\k<keyVar>\),null;`),
      'Shared synchronous SQLite signature-keyed cache helper'
    );
    const syncBrace = source.indexOf('){', syncMatch.index);
    agySyncDbCache = {
      name: syncFn,
      ...syncMatch.groups,
      body: extractBlockAt(source, syncMatch.index, syncBrace < 0 ? syncMatch.index : syncBrace + 1),
    };
    agyNativeDbCache = {
      mode: 'shared-async',
      ...dbCacheMatch.groups,
      sigFn: sharedMatch.groups.sigFn,
      mapVar: sharedMatch.groups.mapVar,
      syncFn,
      rowsFn: sharedMatch.groups.rowsFn,
      body: extractBlockAt(source, dbCacheMatch.index),
    };
  } else {
    fail(
      'antigravity-boost-structure-mismatch',
      `Antigravity conversation summaries DB cache reader: expected one match, found ${inlineDbCacheMatches.length + sharedDbCacheMatches.length + sharedAsyncDbCacheMatches.length}`
    );
  }

  const inlineListMatches = [
    ...source.matchAll(
      regex(String.raw`function (?<name>@ID)\((?<dirArg>@ID),(?<optArg>@ID)=\{\}\)\{let @ID=@ID\(\k<optArg>\["home"\]\);@ID\(@ID\);let @ID=@ID\(\k<dirArg>\),@ID=new Set,@ID=\[\];for\(let @ID of @ID\)for\(let @ID of ${escape(agyNativeDbCache.name)}\(@ID,@ID\)\?\.\["byWorkdir"\]\["get"\]\(@ID\)\?\?\[\]\)`)
    ),
  ];
  const mapperMatches = [
    ...source.matchAll(
      regex(String.raw`function (?<name>@ID)\(\{meta:(?<metaVar>@ID),trStat:(?<trStatVar>@ID),updatedMs:(?<updVar>@ID)\},(?<dilVar>@ID),(?<nowVar>@ID)\)\{let (?<dbRunVar>@ID)=\k<metaVar>\["status"\]==="CASCADE_RUN_STATUS_RUNNING"\|\|\k<metaVar>\["notFullyIdle"\],(?<runVar>@ID)=false,(?<srcVar>@ID)="transcript",(?<staleVar>@ID);`)
    ),
  ];
  let agyListNativeSessions;
  if (inlineListMatches.length === 1 && mapperMatches.length === 0) {
    const listMatch = inlineListMatches[0];
    const bodyBrace = source.indexOf('){', listMatch.index);
    agyListNativeSessions = {
      mode: 'inline',
      ...listMatch.groups,
      body: extractBlockAt(source, listMatch.index, bodyBrace < 0 ? listMatch.index : bodyBrace + 1),
    };
    const tailEvalMatch = only(
      agyListNativeSessions.body,
      regex(String.raw`let (?<dilVar>@ID)=(?<trFileVar>@ID)&&(?<trStatVar>@ID)\?(?<dilFn>@ID)\(\k<trFileVar>,\k<trStatVar>\):null,(?<dbRunVar>@ID)=(?<metaVar>@ID)\["status"\]==="CASCADE_RUN_STATUS_RUNNING"\|\|\k<metaVar>\["notFullyIdle"\],(?<runVar>@ID)=false,(?<srcVar>@ID)="transcript",(?<staleVar>@ID);\k<dilVar>&&\k<trStatVar>\?\k<dilVar>\["tailState"\]==="running"\?(?<nowVar>@ID)-\k<trStatVar>\["mtimeMs"\]<(?<quVar>@ID)\?\(\k<runVar>=true,\k<staleVar>=\k<trStatVar>\["mtimeMs"\]\+\k<quVar>\):\k<srcVar>="mtime":\k<dilVar>\["tailState"\]===null&&\k<dbRunVar>&&\k<nowVar>-(?<updVar>@ID)<\k<quVar>&&\(\k<runVar>=true,\k<staleVar>=\k<updVar>\+\k<quVar>\):\k<dbRunVar>&&\k<nowVar>-\k<updVar><\k<quVar>&&\(\k<runVar>=true,\k<staleVar>=\k<updVar>\+\k<quVar>\);`),
      'Antigravity native sessions running status check'
    );
    agyListNativeSessions.tailAnchor = tailEvalMatch[0];
    agyListNativeSessions.tailGroups = tailEvalMatch.groups;
  } else if (mapperMatches.length === 1 && inlineListMatches.length === 0) {
    const mapperMatch = mapperMatches[0];
    const bodyBrace = source.indexOf('){', mapperMatch.index);
    agyListNativeSessions = {
      mode: 'mapper',
      ...mapperMatch.groups,
      body: extractBlockAt(source, mapperMatch.index, bodyBrace < 0 ? mapperMatch.index : bodyBrace + 1),
    };
    const tailEvalMatch = only(
      agyListNativeSessions.body,
      regex(String.raw`let (?<dbRunVar>@ID)=${escape(mapperMatch.groups.metaVar)}\["status"\]==="CASCADE_RUN_STATUS_RUNNING"\|\|${escape(mapperMatch.groups.metaVar)}\["notFullyIdle"\],(?<runVar>@ID)=false,(?<srcVar>@ID)="transcript",(?<staleVar>@ID);${escape(mapperMatch.groups.dilVar)}&&${escape(mapperMatch.groups.trStatVar)}\?${escape(mapperMatch.groups.dilVar)}\["tailState"\]==="running"\?${escape(mapperMatch.groups.nowVar)}-${escape(mapperMatch.groups.trStatVar)}\["mtimeMs"\]<(?<quVar>@ID)\?\(\k<runVar>=true,\k<staleVar>=${escape(mapperMatch.groups.trStatVar)}\["mtimeMs"\]\+\k<quVar>\):\k<srcVar>="mtime":${escape(mapperMatch.groups.dilVar)}\["tailState"\]===null&&\k<dbRunVar>&&${escape(mapperMatch.groups.nowVar)}-${escape(mapperMatch.groups.updVar)}<\k<quVar>&&\(\k<runVar>=true,\k<staleVar>=${escape(mapperMatch.groups.updVar)}\+\k<quVar>\):\k<dbRunVar>&&${escape(mapperMatch.groups.nowVar)}-${escape(mapperMatch.groups.updVar)}<\k<quVar>&&\(\k<runVar>=true,\k<staleVar>=${escape(mapperMatch.groups.updVar)}\+\k<quVar>\);`),
      'Antigravity native sessions mapper running status check'
    );
    agyListNativeSessions.tailAnchor = tailEvalMatch[0];
    agyListNativeSessions.tailGroups = {
      ...mapperMatch.groups,
      ...tailEvalMatch.groups,
    };
  } else {
    fail(
      'antigravity-boost-structure-mismatch',
      `Antigravity native sessions lister: expected one match, found ${inlineListMatches.length + mapperMatches.length}`
    );
  }

  const nativeChecked = {
    agyTailStatus,
    agyNativeDbCache,
    ...(agySharedDbCache ? { agySharedDbCache } : {}),
    ...(agySyncDbCache ? { agySyncDbCache } : {}),
    agyListNativeSessions,
  };
  for (const [family, item] of Object.entries(nativeChecked)) {
    const fingerprint = structuralFingerprintRegexSafe(item.body);
    evidence.push({ family, function: item.name, fingerprint });
    if (!TRUSTED[family]?.includes(fingerprint)) {
      const responsibility = RESPONSIBILITIES[family];
      fail(
        'antigravity-boost-unverified-structure',
        `${responsibility} (${family}, ${item.name}) logic changed; manual adaptation is required`,
        {
          family,
          responsibility,
          function: item.name,
          fingerprint,
          expectedFingerprints: [...(TRUSTED[family] || [])],
          actualFingerprint: fingerprint,
        }
      );
    }
  }

  return { agyTailStatus, agyNativeDbCache, agySharedDbCache, agyListNativeSessions };
}

function detectAgyByokGateway(source, evidence) {
  if (!source.includes('Antigravity BYOK needs a Gemini API')) return null;
  const legacyMatches = [
    ...source.matchAll(
      regex(String.raw`(?<name>@ID)=async\((?<prov>@ID),(?<entry>@ID),(?<auth>@ID)\)=>\{let (?<wire>@ID)=(?<resolveWire>@ID)\(\k<prov>\);if\(!\k<wire>\)return\{\.\.\.(?<errObj>@ID),"detail":"Antigravity BYOK needs a Gemini API \(Google type\) endpoint, or an OpenAI-compatible one whose base ends in \/v1; "\+\k<prov>\["name"\]\+" \("\+\k<prov>\["kind"\]\+"\) is neither\."\};let (?<hdrs>@ID)=\{\.\.\.(?<hdrFn>@ID)\(\k<prov>,\k<entry>\)\};(?:return \k<wire>\["wire"\]==="genai"&&\(\k<hdrs>\["x-goog-api-key"\]=\k<auth>\["value"\]\),(?<emitFnOld>@ID)\(\k<wire>\["wire"\],!\k<auth>\["plain"\]\),\{"env":\{\.\.\.(?<gwFnOld>@ID)\(await \k<auth>\["direct"\]\(\k<wire>\["base"\]\),\k<wire>\["wire"\]==="genai"\?"":\k<auth>\["value"\],\{"wire":\k<wire>\["wire"\],"headers":\k<hdrs>\}\)\},"argvAppend":\[\],"modelOverride":\k<entry>\["modelId"\],"detail":"Antigravity BYOK \\u2192 "\+\k<prov>\["name"\]\+" \/ "\+\k<entry>\["modelId"\]\+" \("\+(?<labelFnOld>@ID)\(\k<prov>\)\+", gateway wire "\+\k<wire>\["wire"\]\+"\)"\}|\k<wire>\["wire"\]==="genai"&&\(\k<hdrs>\["x-goog-api-key"\]=\k<auth>\["value"\]\),(?<emitFnNew>@ID)\(\k<wire>\["wire"\],!\k<auth>\["plain"\]\);let (?<modelVar>@ID)=\k<wire>\["wire"\]==="genai"\?(?<normFn>@ID)\(\k<entry>\["modelId"\]\):\k<entry>\["modelId"\];return\{"env":\{\.\.\.(?<gwFnNew>@ID)\(await \k<auth>\["direct"\]\(\k<wire>\["base"\]\),\k<wire>\["wire"\]==="genai"\?"":\k<auth>\["value"\],\{"wire":\k<wire>\["wire"\],"headers":\k<hdrs>\}\)\},"argvAppend":\[\],"modelOverride":\k<modelVar>,"detail":"Antigravity BYOK \\u2192 "\+\k<prov>\["name"\]\+" \/ "\+\k<modelVar>\+" \("\+(?<labelFnNew>@ID)\(\k<prov>\)\+", gateway wire "\+\k<wire>\["wire"\]\+"\)"\})\}`)
    ),
  ];
  const respMatches = [
    ...source.matchAll(
      regex(String.raw`(?<name>@ID)=async\((?<prov>@ID),(?<entry>@ID),(?<auth>@ID),(?<opts>@ID)\)=>\{let (?<wire>@ID)=(?<resolveWire>@ID)\(\k<prov>\);if\(!\k<wire>\)return\{\.\.\.(?<errObj>@ID),"detail":"Antigravity BYOK needs a Gemini API \(Google type\) endpoint, or an OpenAI-compatible one whose base ends in \/v1 or that is declared as Responses; "\+\k<prov>\["name"\]\+" \("\+\k<prov>\["kind"\]\+"\) is neither\."\};let (?<isResp>@ID)=\k<wire>\["wire"\]==="responses",(?<baseVar>@ID)=\k<isResp>\?\(await @ID\(\k<auth>\["bridgeToken"\]\(\k<wire>\["base"\]\),"responses",\k<opts>\["sessionId"\]\?@ID\("antigravity",\k<opts>\["sessionId"\]\):void 0\)\)\["replace"\]\(\/\\\/v1\$\/,""\):await \k<auth>\["direct"\]\(\k<wire>\["base"\]\),(?<hdrs>@ID)=\k<isResp>\?\{\}:\{\.\.\.(?<hdrFn>@ID)\(\k<prov>,\k<entry>\)\};\k<wire>\["wire"\]==="genai"&&\(\k<hdrs>\["x-goog-api-key"\]=\k<auth>\["value"\]\),(?<emitFn>@ID)\(\k<wire>\["wire"\],!\k<auth>\["plain"\]\);let (?<modelVar>@ID)=\k<wire>\["wire"\]==="genai"\?(?<normFn>@ID)\(\k<entry>\["modelId"\]\):\k<entry>\["modelId"\];return\{"env":\{\.\.\.(?<gwFn>@ID)\(\k<baseVar>,\k<wire>\["wire"\]==="genai"\?"":\k<auth>\["value"\],\{"wire":\k<wire>\["wire"\]==="genai"\?"genai":"openai","headers":\k<hdrs>\}\)\},"argvAppend":\[\],"modelOverride":\k<modelVar>,"detail":"Antigravity BYOK \\u2192 "\+\k<prov>\["name"\]\+" \/ "\+\k<modelVar>\+" \("\+(?<labelFn>@ID)\(\k<prov>\)\+", "\+\(\k<isResp>\?"via Chat\\u2194Responses bridge":"gateway wire "\+\k<wire>\["wire"\]\)\+"\)"\}\}`)
    ),
  ];
  if (legacyMatches.length + respMatches.length !== 1) {
    fail('antigravity-boost-structure-mismatch', `Antigravity BYOK gateway spawn contributor: expected one match, found ${legacyMatches.length + respMatches.length}`);
  }
  const match = legacyMatches[0] || respMatches[0];
  const isResponsesBridge = respMatches.length === 1;
  const body = match[0];
  const fingerprint = structuralFingerprintRegexSafe(body);
  evidence.push({ family: 'agyByokGateway', function: match.groups.name, fingerprint });
  if (!TRUSTED.agyByokGateway.includes(fingerprint)) {
    const responsibility = RESPONSIBILITIES.agyByokGateway;
    fail(
      'antigravity-boost-unverified-structure',
      `${responsibility} (agyByokGateway, ${match.groups.name}) logic changed; manual adaptation is required`,
      {
        family: 'agyByokGateway',
        responsibility,
        function: match.groups.name,
        fingerprint,
        expectedFingerprints: [...TRUSTED.agyByokGateway],
        actualFingerprint: fingerprint,
      }
    );
  }
  return {
    ...match.groups,
    mode: isResponsesBridge ? 'responses-bridge' : 'direct',
    emitFn: match.groups.emitFn || match.groups.emitFnOld || match.groups.emitFnNew,
    gwFn: match.groups.gwFn || match.groups.gwFnOld || match.groups.gwFnNew,
    labelFn: match.groups.labelFn || match.groups.labelFnOld || match.groups.labelFnNew,
    modelVar: match.groups.modelVar || null,
    baseVar: match.groups.baseVar || null,
    isResp: match.groups.isResp || null,
    body,
  };
}

function detectAntigravityBoostBackend(source) {
  if (typeof source !== 'string') throw new TypeError('Backend source must be a string');
  if (source.includes(MARKER)) {
    fail('antigravity-boost-already-present', 'Antigravity /boost support patch is already present; prepare from the verified original backup.');
  }
  // Pre-Antigravity Mirasim builds or isolated Codex/Claude unit fixtures do not
  // contain Antigravity command/subagent plumbing. Keep them cleanly unaffected.
  const hasAgyCommands = source.includes('"antigravity":[{"name":"compact"');
  const hasAgySubagents = source.includes('Created the following subagent');
  if (!hasAgyCommands && !hasAgySubagents) {
    return {
      compatible: true,
      supported: false,
      evidence: [{ family: 'antigravity-boost', status: 'not-applicable' }],
      metadata: null,
    };
  }

  // 1. x5l["antigravity"] built-in command array (0.0.842–0.0.877: compact+swarm; 0.0.881+: compact+boost+swarm)
  const cmdsMatch = only(
    source,
    regex(String.raw`"antigravity":\[\{"name":"compact","description":"Compact the conversation context","minVersion":(?<compactMin>@ID)\}(?:,\{"name":"boost","description":"[^"]+","minVersion":(?<boostMin>@ID)\})?,\{"name":"swarm","description":"[^"]+","minVersion":(?<swarmMin>@ID)\}\](?=\})`),
    'Antigravity built-in slash command table'
  );
  const agyCommandsTable = {
    name: 'antigravityCommands',
    body: cmdsMatch[0],
    compactMin: cmdsMatch.groups.compactMin,
    hasNativeBoost: Boolean(cmdsMatch.groups.boostMin),
    swarmMin: cmdsMatch.groups.swarmMin,
  };

  // 2. host["getCommands"]
  const getCmdMatch = only(
    source,
    regex(String.raw`async\["getCommands"\]\((?<agent>@ID),(?<workdir>@ID),(?<all>@ID)=true\)\{let (?<seen>@ID)=new Set,(?<out>@ID)=\[\];for\(let @ID of @ID\(\k<agent>\)\)`),
    'Host getCommands method'
  );
  const hostGetCommands = {
    name: 'getCommands',
    ...getCmdMatch.groups,
    body: extractBlockAt(source, getCmdMatch.index),
  };

  // 3. rge["onNotification"]
  const notifMatch = only(
    source,
    regex(String.raw`\["onNotification"\]\((?<method>@ID),(?<params>@ID),(?<state>@ID),(?<seen>@ID),(?<ctx>@ID)\)\{let (?<upd>@ID)=\k<method>==="session/update"\?\k<params>\?\.\["update"\]\?\?\k<params>:null,(?<rec>@ID)=this\["records"\]\["get"\]\(\k<state>\);`),
    'Antigravity ACP onNotification'
  );
  const agyNotification = {
    name: 'onNotification',
    ...notifMatch.groups,
    body: extractBlockAt(source, notifMatch.index),
  };

  // 4. Zyn(brain, since) background activity mtime probe
  const zynMatch = only(
    source,
    regex(String.raw`function (?<name>@ID)\((?<brain>@ID),(?<since>@ID)\)\{try\{let @ID=(?<pathMod>@ID)\["default"\]\["join"\]\(\k<brain>,"tasks"\);for\(let @ID of (?<fsMod>@ID)\["default"\]\["readdirSync"\]\(@ID\)\)`),
    'Antigravity background activity probe'
  );
  const agyActivityProbe = {
    ...zynMatch.groups,
    body: extractBlockAt(source, zynMatch.index),
  };

  // 5. Oee class (subagent transcript folder)
  const oeeMatch = only(
    source,
    regex(String.raw`(?<name>@ID)=class\{constructor\((?<subArg>@ID),(?<childArg>@ID),(?<parentArg>@ID),(?<fileArg>@ID),(?<readArg>@ID),(?<rowArg>@ID),(?<tellsArg>@ID)=\(@ID,@ID\)=>@ID\["name"\]==="send_message"&&@ID\["args"\]\["Recipient"\]===@ID\?(?<trimFn>@ID)\(@ID\["args"\]\["Message"\]\):null\)\{this\["sub"\]=\k<subArg>,this\["child"\]=\k<childArg>,this\["parent"\]=\k<parentArg>,this\["readStep"\]=\k<readArg>,this\["row"\]=\k<rowArg>,this\["tells"\]=\k<tellsArg>,this\["log"\]=new (?<gw>@ID)\(\k<fileArg>\)\}`),
    'Antigravity subagent folder class'
  );
  const agySubagentFold = {
    ...oeeMatch.groups,
    body: extractBlockAt(source, oeeMatch.index),
  };

  // Extract helper bindings used inside Oee
  const oeeInternals = {
    refusedRe: agySubagentFold.body.includes('["refused"]=false;')
      ? only(agySubagentFold.body, regex(String.raw`this\["refused"\]=@ID\["type"\]==="GENERIC"&&\(@ID\["status"\]==="CANCELED"\|\|@ID\["status"\]==="ERROR"&&(?<refusedRe>@ID)\["test"\]\(@ID\["error"\]\?\?@ID\["content"\]\?\?""\)\);`), 'Oee refused regex').groups.refusedRe
      : null,
    tsFn: only(agySubagentFold.body, regex(String.raw`\["step"\]\((?<sArg>@ID)\)\{(?:this\["refused"\]=@ID\["type"\]==="GENERIC"&&\(@ID\["status"\]==="CANCELED"\|\|@ID\["status"\]==="ERROR"&&@ID\["test"\]\(@ID\["error"\]\?\?@ID\["content"\]\?\?""\)\);)?let @ID=(?<tsFn>@ID)\(\k<sArg>\);`), 'Oee timestamp helper').groups.tsFn,
    unwrapFn: only(agySubagentFold.body, regex(String.raw`=(?<unwrapFn>@ID)\(@ID\["content"\]\?\?"",this\["child"\],@ID\["step_index"\],this\["readStep"\]\)\["trim"\]\(\)`), 'Oee step unwrap helper').groups.unwrapFn,
    capCall: only(agySubagentFold.body, regex(String.raw`"input":(?<capFn>@ID)\(@ID\["input"\],(?<toolCap>@ID)\)`), 'Oee tool cap helper').groups,
    textCap: only(agySubagentFold.body, regex(String.raw`\["text"\]=@ID\(@ID,(?<textCap>@ID)\)`), 'Oee text cap constant').groups.textCap,
    cleanOut: only(agySubagentFold.body, regex(String.raw`=(?<cleanFn>@ID)\(@ID\(@ID\["content"\]\?\?"",this\["child"\],@ID\["step_index"\],this\["readStep"\]\)\)`), 'Oee output cleaner').groups.cleanFn,
    sentRe: only(agySubagentFold.body, regex(String.raw`(?<sentRe>@ID)\["test"\]\(@ID\)&&this\["sent"\]\+\+`), 'Oee sent regex').groups.sentRe,
  };

  // 6. Bmt class (live subagent coordinator)
  const bmtMatch = only(
    source,
    regex(String.raw`(?<name>@ID)=class\{constructor\((?<opts>@ID)\)\{this\["opts"\]=\k<opts>,this\["parentLog"\]=new (?<gw>@ID)\((?<pathMod>@ID)\["default"\]\["join"\]\(\k<opts>\["brain"\],"logs","transcript\.jsonl"\)\),this\["parentLog"\]\["skipToEnd"\]\(\)\}`),
    'Antigravity live subagent watch class'
  );
  const agySubagentWatch = {
    ...bmtMatch.groups,
    body: extractBlockAt(source, bmtMatch.index),
  };

  const bmtInternals = {
    pendingGrace: only(agySubagentWatch.body, regex(String.raw`this\["candidates"\]\["some"\]\(@ID=>@ID-@ID\["at"\]<(?<pendingGrace>@ID)\)`), 'Bmt pending grace').groups.pendingGrace,
    pollInterval: only(agySubagentWatch.body, regex(String.raw`setInterval\(\(\)=>this\["poll"\]\(\),(?<pollInterval>@ID)\)`), 'Bmt poll interval').groups.pollInterval,
    makeSub: only(agySubagentWatch.body, regex(String.raw`\{\.\.\.(?<makeSub>@ID)\(@ID,@ID\),"startedAt":Date\["now"\]\(\)\}`), 'Bmt Dmt helper').groups.makeSub,
    childPathFn: only(agySubagentWatch.body, regex(String.raw`new ${escape(agySubagentFold.name)}\(@ID\["sub"\],@ID,this\["opts"\]\["parent"\],(?<childPathFn>@ID)\(@ID,this\["opts"\]\["home"\],false\)`), 'Bmt q7r helper').groups.childPathFn,
    invokeName: only(agySubagentWatch.body, regex(String.raw`if\(@ID\["name"\]!==(?<invokeName>@ID)\)continue;let @ID=(?<keyFn>@ID)\(@ID\);`), 'Bmt invoke_subagent name').groups,
    argsMatchFn: (() => {
      const ms = [...agySubagentWatch.body.matchAll(regex(String.raw`\["findIndex"\]\(@ID=>(?<argsMatchFn>@ID)\(@ID\["args"\],@ID\["args"\]\)\)`))];
      const names = [...new Set(ms.map(x => x.groups.argsMatchFn))];
      if (ms.length !== 2 || names.length !== 1) fail('antigravity-boost-structure-mismatch', `Bmt args matcher: expected 2 consistent matches, found ${ms.length}`);
      return names[0];
    })(),
    extractChildFn: only(agySubagentWatch.body, regex(String.raw`if\(@ID\["name"\]===${escape(only(agySubagentWatch.body, regex(String.raw`if\(@ID\["name"\]!==(?<invokeName>@ID)\)continue;`), 'invokeName').groups.invokeName)}\)\{let @ID=(?<extractChildFn>@ID)\(@ID\),@ID=@ID\?null:(?<cleanFn>@ID)\(@ID\)\|\|"invoke_subagent failed"`), 'Bmt child extractor').groups.extractChildFn,
    stopAllRe: only(agySubagentWatch.body, regex(String.raw`if\(@ID\["type"\]==="SYSTEM_MESSAGE"\)\{if\((?<stopAllRe>@ID)\["test"\]\(@ID\)\)`), 'Bmt stop-all regex').groups.stopAllRe,
    parseMsgsFn: only(agySubagentWatch.body, regex(String.raw`for\(let @ID of (?<parseMsgsFn>@ID)\(@ID\(@ID,this\["opts"\]\["parent"\],@ID\["step_index"\],this\["opts"\]\["readStep"\]\)\)\)`), 'Bmt message parser').groups.parseMsgsFn,
    settleGrace: only(agySubagentWatch.body, regex(String.raw`Date\["now"\]\(\)-@ID\["endedAt"\]<(?<settleGrace>@ID)\?false:`), 'Bmt settle grace').groups.settleGrace,
  };

  // Module init thunk for Omt (containing Oee & Bmt) + fsMod / sizeCap
  const omtInitMatch = only(
    source,
    regex(String.raw`,(?<omtInit>@ID)=@ID\(\(\)=>\{(?:"use strict";)?(?<fsMod>@ID)=@ID\(require\("node:fs"\),1\),${escape(agySubagentWatch.pathMod)}=@ID\(require\("node:path"\),1\),(?<meeInit>@ID)\(\),${escape(bmtInternals.invokeName.invokeName)}="invoke_subagent",${escape(oeeInternals.textCap)}=600,${escape(oeeInternals.capCall.toolCap)}=2e3,${escape(bmtInternals.pollInterval)}=process\["platform"\]==="win32"\?1e3:500,${escape(bmtInternals.settleGrace)}=15e3,${escape(bmtInternals.pendingGrace)}=5e3,(?<sizeCap>@ID)=4\*1024\*1024,`),
    'Antigravity subagent module initializer'
  );

  // 7. j7r (history subagent loader) + its call site inside mXl
  const j7rMatch = only(
    source,
    regex(String.raw`function (?<name>@ID)\((?<id>@ID),(?<args>@ID),(?<child>@ID),(?<parent>@ID),(?<home>@ID),(?<failMsg>@ID),(?<readStep>@ID),(?<row>@ID)\)\{let (?<subObj>@ID)=${escape(bmtInternals.makeSub)}\(\k<id>,\k<args>\);if\(!\k<child>\)return `),
    'Antigravity historical subagent loader'
  );
  const agySubagentHistory = {
    ...j7rMatch.groups,
    body: extractBlockAt(source, j7rMatch.index),
  };

  const mxlCallMatch = only(
    source,
    regex(String.raw`(?<subVar>@ID)=${escape(agySubagentHistory.name)}\((?<idVar>@ID),(?<argsVar>@ID),(?<childVar>@ID),(?<convVar>@ID),(?<homeVar>@ID),\k<childVar>\?null:@ID\(@ID\)\["trim"\]\(\)\|\|null,(?<readStepVar>@ID),(?<rowVar>@ID)\);(?<gkFn>@ID)\((?<draftVar>@ID),\k<subVar>\),\k<childVar>&&(?<subMap>@ID)\["set"\]\(\k<childVar>,\{"draft":\k<draftVar>,"sub":\k<subVar>\}\)`),
    'Antigravity history parser j7r call site'
  );

  // Find brainDir helper `yw`, sqlite step reader `Smt`, and Pni module initializer (for Eni)
  const brainHelperMatch = only(
    source,
    regex(String.raw`function (?<name>@ID)\((?<conv>@ID),(?<home>@ID)=@ID\["default"\]\["homedir"\]\(\)\)\{return @ID\["default"\]\["join"\]\((?:\k<home>,"\.gemini","antigravity-cli"|(?<rootFn>@ID)\(\k<conv>,\k<home>\)),"brain",\k<conv>,"\.system_generated"\)\}`),
    'Antigravity brain path helper'
  );
  if (brainHelperMatch.groups.rootFn) {
    only(
      source,
      regex(String.raw`function ${escape(brainHelperMatch.groups.rootFn)}\((?<conv>@ID),(?<home>@ID)\)\{let (?<cli>@ID)=@ID\["default"\]\["join"\]\(\k<home>,"\.gemini","antigravity-cli"\),(?<desk>@ID)=@ID\["default"\]\["join"\]\(\k<home>,"\.gemini","antigravity"\),`),
      'Antigravity root directory resolver'
    );
  }
  const brainHelper = brainHelperMatch.groups.name;

  const sqliteStepFactory = only(
    source,
    regex(String.raw`function (?<name>@ID)\(@ID=@ID\["default"\]\["homedir"\]\(\)\)\{return\(@ID,@ID\)=>\{let @ID=[^;]{4,140};return @ID\["default"\]\["existsSync"\]\(@ID\)\?@ID\(@ID,@ID=>\{let @ID=@ID\["prepare"\]\("SELECT step_payload FROM steps WHERE idx = \?"\)\["get"\]\(@ID\);`),
    'Antigravity sqlite step reader factory'
  ).groups.name;

  const pniInitMatch = only(
    source,
    regex(String.raw`,(?<pniInit>@ID)=@ID\(\(\)=>\{(?:"use strict";)?(?:@ID=@ID\(require\("node:fs"\),1\),)?@ID=@ID\(require\("node:path"\),1\),(?:@ID\(\),){0,4}${escape(omtInitMatch.groups.omtInit)}\(\),(?:@ID\(\),){0,4}${escape(omtInitMatch.groups.meeInit)}\(\)`),
    'Antigravity history module initializer'
  );
  const pniInitBody = extractBlockAt(source, pniInitMatch.index);
  const readStepRe = new RegExp(`(?<![$\\w])${escape(mxlCallMatch.groups.readStepVar)}=\\(\\)=>null(?=[,;}])`);
  if (!readStepRe.test(pniInitBody)) {
    fail('antigravity-boost-structure-mismatch', 'Antigravity history module initializer does not own history readStep binding');
  }
  const rowVar = mxlCallMatch.groups.rowVar;
  const rowFnMatches = [...source.matchAll(new RegExp(`(?<![$\\w])function ${escape(rowVar)}\\(`, 'g'))];
  if (rowFnMatches.length > 1) {
    fail('antigravity-boost-structure-mismatch', `Antigravity history row formatter (${rowVar}): expected at most one declaration, found ${rowFnMatches.length}`);
  }
  if (rowFnMatches.length === 1) {
    const rowFnBody = extractBlockAt(source, rowFnMatches[0].index);
    const toolInputMatch = only(
      rowFnBody,
      regex(String.raw`"input":(?<toolInputVar>@ID)\((?<rowTmp>@ID),\k<rowTmp>\["input"\]\)`),
      'Antigravity history row formatter toolInput binding'
    );
    const toolInputRe = new RegExp(`(?<![$\\w])${escape(toolInputMatch.groups.toolInputVar)}=${ID}\\(\\(\\)=>\\[\\]\\)\\["toolInput"\\](?=[,;}])`);
    if (!toolInputRe.test(pniInitBody)) {
      fail('antigravity-boost-structure-mismatch', 'Antigravity history module initializer does not initialize history row toolInput binding');
    }
  } else {
    const inlineRowRe = new RegExp(`(?<![$\\w])${escape(rowVar)}=(?!=)`);
    if (!inlineRowRe.test(pniInitBody)) {
      fail('antigravity-boost-structure-mismatch', 'Antigravity history module initializer does not initialize history row formatter');
    }
  }

  // 8. host["readSubAgentTrail"] & host["readSubAgentReport"]
  const readersMatch = only(
    source,
    regex(String.raw`async\["readSubAgentTrail"\]\((?<s1>@ID),(?<a1>@ID)\)\{let\{agent:(?<ag1>@ID)\}=(?<parseKey>@ID)\(\k<s1>\);(?:return \k<ag1>!=="claude"\?null:(?<claudeTrail>@ID)\(await this\["nativeWorkdirForSession"\]\(\k<s1>\),await this\["nativeIdForSession"\]\(\k<s1>\),\k<a1>\)|if\(\k<ag1>==="claude"\)\{let (?<trRes>@ID)=(?<claudeTrail2>@ID)\(await this\["nativeWorkdirForSession"\]\(\k<s1>\),await this\["nativeIdForSession"\]\(\k<s1>\),\k<a1>\);if\(\k<trRes>\)return \k<trRes>\}let (?<snapHit>@ID)=this\["snapByKey"\]\["get"\]\(\k<s1>\)\?\.\["snap"\]\["subAgents"\]\?\.\["find"\]\(@ID=>@ID\["id"\]===\k<a1>\);if\(\k<snapHit>\?\.\["tools"\]\["length"\]\)return \k<snapHit>\["tools"\];let\{turns:(?<turnsVar>@ID)\}=await this\["composeHistory"\]\(\k<s1>\);for\(let (?<ti>@ID)=\k<turnsVar>\["length"\]-1;\k<ti>>=0;\k<ti>-=1\)\{let (?<histHit>@ID)=\k<turnsVar>\[\k<ti>\]\["subAgents"\]\?\.\["find"\]\(@ID=>@ID\["id"\]===\k<a1>\);if\(\k<histHit>\?\.\["tools"\]\["length"\]\)return \k<histHit>\["tools"\]\}return null)\}async\["readSubAgentReport"\]\((?<s2>@ID),(?<c2>@ID)\)\{let\{agent:(?<ag2>@ID)\}=\k<parseKey>\(\k<s2>\);return \k<ag2>!=="claude"\?null:(?<claudeReport>@ID)\(await this\["nativeIdForSession"\]\(\k<s2>\),await this\["nativeWorkdirForSession"\]\(\k<s2>\),(?<osMod>@ID)\["default"\]\["homedir"\]\(\),\k<c2>\)\}`),
    'Host subagent trail and report readers'
  );
  const hostSubagentReaders = {
    name: 'readSubAgentTrail/Report',
    ...readersMatch.groups,
    claudeTrail: readersMatch.groups.claudeTrail || readersMatch.groups.claudeTrail2,
    body: readersMatch[0],
  };

  // 9. Lyi (Antigravity readToolDetail)
  const lyiMatch = only(
    source,
    regex(String.raw`function (?<name>@ID)\((?<conv>@ID),(?<callId>@ID),(?<calls>@ID),(?<home>@ID)=(?<osMod>@ID)\["default"\]\["homedir"\]\(\)\)\{let (?<m>@ID)=(?<re>@ID)\["exec"\]\(\k<callId>\);if\(\k<m>\)return (?<ldcFn>@ID)\(\k<conv>,Number\(\k<m>\[1\]\),Number\(\k<m>\[2\]\),\k<home>\);`),
    'Antigravity lazy tool detail reader'
  );
  const agyToolDetailReader = {
    ...lyiMatch.groups,
    body: extractBlockAt(source, lyiMatch.index),
  };
  const lyiEmpty = only(
    agyToolDetailReader.body,
    regex(String.raw`if\(!@ID\|\|!@ID\|\|!${escape(agyToolDetailReader.conv)}\)return (?<empty>@ID);`),
    'Lyi empty detail constant'
  ).groups.empty;
  const ldcBody = extractBlockAt(
    source,
    only(source, new RegExp(`function ${escape(agyToolDetailReader.ldcFn)}\\(`, 'g'), 'Lyi step detail helper').index
  );
  const lyiDropKeys = only(
    source,
    regex(String.raw`(?<dropKeys>@ID)=new Set\(\["toolSummary","toolAction"\]\),(?<emptyCheck>${escape(lyiEmpty)})=\{"input":null,"result":null\}`),
    'Lyi metadata keys set'
  ).groups.dropKeys;

  // Verify onWire anchor inside rge.onNotification
  const onWireAnchor = only(
    agyNotification.body,
    regex(String.raw`${escape(agyNotification.upd)}\["name"\]===${escape(bmtInternals.invokeName.invokeName)}&&${escape(agyNotification.rec)}\["subs"\]\["onWire"\]\(${escape(agyNotification.upd)}\["toolCallId"\],${escape(agyNotification.upd)}\["rawInput"\]\?\?${escape(agyNotification.upd)}\["args"\]\)`),
    'Antigravity onNotification onWire hook'
  )[0];

  // Structural fingerprint verification (strict fail-closed)
  const checkedItems = {
    agyCommandsTable,
    hostGetCommands,
    agyNotification,
    agyActivityProbe,
    agySubagentFold,
    agySubagentWatch,
    agySubagentHistory,
    hostSubagentReaders,
    agyToolDetailReader,
  };
  const evidence = [];
  for (const [family, item] of Object.entries(checkedItems)) {
    const fingerprint = structuralFingerprintRegexSafe(item.body);
    evidence.push({ family, function: item.name, fingerprint });
    if (!TRUSTED[family]?.includes(fingerprint)) {
      const responsibility = RESPONSIBILITIES[family];
      fail(
        'antigravity-boost-unverified-structure',
        `${responsibility} (${family}, ${item.name}) logic changed; manual adaptation is required`,
        {
          family,
          responsibility,
          function: item.name,
          fingerprint,
          expectedFingerprints: [...(TRUSTED[family] || [])],
          actualFingerprint: fingerprint,
        }
      );
    }
  }

  const nativeStatusEvidence = [];
  const nativeStatus = detectAgyNativeStatusWatch(source, nativeStatusEvidence);
  if (nativeStatus) {
    evidence.push(...nativeStatusEvidence);
  }

  const byokEvidence = [];
  const byokGateway = detectAgyByokGateway(source, byokEvidence);
  if (byokGateway) {
    evidence.push(...byokEvidence);
  }

  return {
    compatible: true,
    supported: true,
    evidence,
    metadata: {
      agyCommandsTable,
      hostGetCommands,
      agyNotification,
      onWireAnchor,
      agyActivityProbe,
      agySubagentFold,
      oeeInternals,
      agySubagentWatch,
      bmtInternals,
      omtInit: omtInitMatch.groups.omtInit,
      meeInit: omtInitMatch.groups.meeInit,
      pniInit: pniInitMatch.groups.pniInit,
      omtFsMod: omtInitMatch.groups.fsMod,
      omtSizeCap: omtInitMatch.groups.sizeCap,
      agySubagentHistory,
      mxlCall: { match: mxlCallMatch[0], ...mxlCallMatch.groups },
      brainHelper,
      sqliteStepFactory,
      hostSubagentReaders,
      agyToolDetailReader,
      lyiEmpty,
      lyiDropKeys,
      ldcBody,
      nativeStatus,
      byokGateway,
    },
  };
}

function buildTailStatusReplacement(s) {
  return (
    `function ${s.name}(${s.arg}){` +
    `/* ${MARKER}:tail-status */` +
    `if(${s.arg}["type"]==="PLANNER_RESPONSE"){` +
    `let _st=${s.arg}["status"];` +
    `if(_st==="CANCELED"||_st==="CANCELLED"||_st==="ERROR"||_st==="FAILED")return"idle";` +
    `let _tc=Array["isArray"](${s.arg}["tool_calls"])&&${s.arg}["tool_calls"]["length"]>0;` +
    `return _st==="DONE"&&!_tc?"idle":"running"` +
    `}` +
    `if(${s.arg}["type"]==="ERROR_MESSAGE")return"idle";` +
    `if(${s.arg}["type"]==="GENERIC"||${s.arg}["type"]==="SYSTEM_MESSAGE"){` +
    `let _st=${s.arg}["status"];` +
    `return _st==="CANCELED"||_st==="CANCELLED"?"idle":"running"` +
    `}` +
    `return ${s.arg}["type"]==="USER_INPUT"?"running":null` +
    `}`
  );
}

function buildNativeDbCacheReplacement(c) {
  if (c.mode === 'shared-async') {
    return (
      `function ${c.name}(${c.homeArg},${c.storeArg}="cli"){` +
      `/* ${MARKER}:wal-db-cache */` +
      `let _db=${c.dbPathFn}(${c.storeArg},${c.homeArg}),` +
      `_key="antigravity-catalog\\0"+_db,_sig=${c.sigFn}(_db);` +
      `if(_sig["startsWith"]("-|"))return ${c.mapVar}["delete"](_key),null;` +
      `let _hit=${c.mapVar}["get"](_key),_now=Date["now"](),_hasWal=!_sig["endsWith"]("|-"),_expired=false;` +
      `if(_hit&&_hit["signature"]===_sig){` +
      `if(!(_hasWal||_hit["_mirasimHasRunning"])||_now-(_hit["_mirasimReadAt"]||0)<2e3)return _hit["value"];` +
      `_expired=true;${c.mapVar}["delete"](_key)` +
      `}` +
      `let _spec=${c.specMap}[${c.storeArg}],` +
      `_res=${c.syncFn}("antigravity-catalog",_db,_g=>_spec["build"](${c.rowsFn}(_g,_spec)),{"keepLastGood":true});` +
      `if(!_res&&_expired&&_hit){${c.mapVar}["set"](_key,_hit);return _hit["value"]}` +
      `let _cur=${c.mapVar}["get"](_key);` +
      `if(_cur&&_res){` +
      `let _live=false;` +
      `for(let _r of _res["byId"]["values"]()){if(_r["status"]==="CASCADE_RUN_STATUS_RUNNING"||_r["notFullyIdle"]){_live=true;break}}` +
      `_cur["_mirasimReadAt"]=_now,_cur["_mirasimHasRunning"]=_live` +
      `}` +
      `return _res` +
      `}`
    );
  }
  if (c.mode === 'shared') {
    return (
      `function ${c.name}(${c.homeArg},${c.storeArg}="cli"){` +
      `/* ${MARKER}:wal-db-cache */` +
      `let ${c.dbVar}=${c.pathMod}["default"]["join"](${c.rootFn}(${c.storeArg},${c.homeArg}),"conversation_summaries.db"),` +
      `_key="antigravity-catalog\\0"+${c.dbVar},_sig=${c.sigFn}(${c.dbVar});` +
      `if(_sig["startsWith"]("-|"))return ${c.mapVar}["delete"](_key),null;` +
      `let _hit=${c.mapVar}["get"](_key),_now=Date["now"](),_hasWal=!_sig["endsWith"]("|-"),_expired=false;` +
      `if(_hit&&_hit["signature"]===_sig){` +
      `if(!(_hasWal||_hit["_mirasimHasRunning"])||_now-(_hit["_mirasimReadAt"]||0)<2e3)return _hit["value"];` +
      `_expired=true;${c.mapVar}["delete"](_key)` +
      `}` +
      `let _res=${c.cacheFn}("antigravity-catalog",${c.dbVar},${c.rowArg}=>${c.readerFn}(${c.rowArg},${c.storeArg}),{"keepLastGood":true});` +
      `if(!_res&&_expired&&_hit){${c.mapVar}["set"](_key,_hit);return _hit["value"]}` +
      `let _cur=${c.mapVar}["get"](_key);` +
      `if(_cur&&_res){` +
      `let _live=false;` +
      `for(let _r of _res["byId"]["values"]()){if(_r["status"]==="CASCADE_RUN_STATUS_RUNNING"||_r["notFullyIdle"]){_live=true;break}}` +
      `_cur["_mirasimReadAt"]=_now,_cur["_mirasimHasRunning"]=_live` +
      `}` +
      `return _res` +
      `}`
    );
  }
  return (
    `function ${c.name}(${c.homeArg},${c.storeArg}="cli"){` +
    `/* ${MARKER}:wal-db-cache */` +
    `let ${c.dbVar}=${c.pathMod}["default"]["join"](${c.rootFn}(${c.storeArg},${c.homeArg}),"conversation_summaries.db"),` +
    `{exists:${c.existsVar},signature:${c.sigVar}}=${c.oilFn}(${c.dbVar});` +
    `if(!${c.existsVar})return ${c.mapVar}["delete"](${c.dbVar}),null;` +
    `let ${c.hitVar}=${c.mapVar}["get"](${c.dbVar}),_now=Date["now"](),_hasWal=!${c.sigVar}["endsWith"]("|-");` +
    `if(${c.hitVar}&&${c.hitVar}["signature"]===${c.sigVar}&&(!(_hasWal||${c.hitVar}["_mirasimHasRunning"])||_now-(${c.hitVar}["_mirasimReadAt"]||0)<2e3))return ${c.hitVar};` +
    `try{` +
    `let ${c.resVar}=${c.lilFn}(${c.dbVar},${c.sigVar},${c.storeArg});` +
    `if(${c.resVar}){` +
    `let _live=false;` +
    `for(let _r of ${c.resVar}["byId"]["values"]()){if(_r["status"]==="CASCADE_RUN_STATUS_RUNNING"||_r["notFullyIdle"]){_live=true;break}}` +
    `${c.resVar}["_mirasimReadAt"]=_now,${c.resVar}["_mirasimHasRunning"]=_live,` +
    `${c.mapVar}["set"](${c.dbVar},${c.resVar});` +
    `return ${c.resVar}` +
    `}` +
    `return ${c.hitVar}??null` +
    `}catch{return ${c.hitVar}??null}` +
    `}`
  );
}

function buildListNativeSessionsReplacement(l) {
  const g = l.tailGroups;
  const header = l.mode === 'mapper'
    ? `let ${g.dbRunVar}=${g.metaVar}["status"]==="CASCADE_RUN_STATUS_RUNNING"||${g.metaVar}["notFullyIdle"],${g.runVar}=false,${g.srcVar}="transcript",${g.staleVar};`
    : `let ${g.dilVar}=${g.trFileVar}&&${g.trStatVar}?${g.dilFn}(${g.trFileVar},${g.trStatVar}):null,${g.dbRunVar}=${g.metaVar}["status"]==="CASCADE_RUN_STATUS_RUNNING"||${g.metaVar}["notFullyIdle"],${g.runVar}=false,${g.srcVar}="transcript",${g.staleVar};`;
  const fixedBlock =
    `/* ${MARKER}:native-idle */` +
    header +
    `let _mirasimDbIdle=${g.metaVar}["status"]==="CASCADE_RUN_STATUS_IDLE"&&!${g.metaVar}["notFullyIdle"];` +
    `if(${g.dilVar}&&${g.trStatVar}){` +
    `if(${g.dilVar}["tailState"]==="running"){` +
    `if(_mirasimDbIdle&&(!${g.metaVar}["updatedMs"]||${g.trStatVar}["mtimeMs"]<=${g.metaVar}["updatedMs"]+5e3)){}` +
    `else if(${g.nowVar}-${g.trStatVar}["mtimeMs"]<${g.quVar}){${g.runVar}=true,${g.staleVar}=${g.trStatVar}["mtimeMs"]+${g.quVar}}` +
    `else ${g.srcVar}="mtime"` +
    `}else ${g.dilVar}["tailState"]===null&&${g.dbRunVar}&&${g.nowVar}-${g.updVar}<${g.quVar}&&(${g.runVar}=true,${g.staleVar}=${g.updVar}+${g.quVar})` +
    `}else ${g.dbRunVar}&&${g.nowVar}-${g.updVar}<${g.quVar}&&(${g.runVar}=true,${g.staleVar}=${g.updVar}+${g.quVar});`;
  return replaceOnce(l.body, l.tailAnchor, fixedBlock, 'Respect CASCADE_RUN_STATUS_IDLE when listing Antigravity Desktop/CLI sessions');
}

function buildCommandsReplacement(m) {
  const swarmMin = m.agyCommandsTable.swarmMin;
  const hasNativeBoost = Boolean(m.agyCommandsTable.hasNativeBoost);
  const extra = ANTIGRAVITY_BUILTIN_COMMANDS
    .filter(cmd => !(hasNativeBoost && cmd.name === 'boost'))
    .map(cmd => `,{"name":${JSON.stringify(cmd.name)},"description":${JSON.stringify(cmd.description)},"minVersion":${swarmMin}}`)
    .join('');
  return m.agyCommandsTable.body.slice(0, -1) + extra + ']';
}

function buildAgyByokGatewayRuntime() {
  return `
/* ${MARKER}:byok-gateway-pin */
(() => {
  "use strict";
  if (typeof globalThis.__mirasimAgyByokPin === "function") return;
  const http = require("node:http");
  const https = require("node:https");
  const fs = require("node:fs");
  const os = require("node:os");
  const path = require("node:path");
  const crypto = require("node:crypto");
  const zlib = require("node:zlib");

  const MAX_ROUTES = 256;
  const MAX_MODELS_BYTES = 16 * 1024 * 1024;
  const HOP_HEADERS = new Set([
    "connection", "keep-alive", "proxy-connection", "transfer-encoding",
    "upgrade", "te", "trailer", "host",
  ]);
  const NON_CHAT_RE = /(?:^|[-_/.:])(embedding|embeddings|embed|tts|whisper|moderation|omni-moderation|text-moderation|rerank|reranker|dall-e|gpt-image|chatgpt-image|imagen|flux|stable-diffusion|sdxl|midjourney|sora|veo|transcribe|transcription|speech|audio-preview|realtime|babbage|davinci)(?:$|[-_/.:])/i;
  const OPENAI_MODELS_PATH_RE = /^\\/(?:v1\\/)?models\\/?$/i;
  const GENAI_MODELS_PATH_RE = /^\\/(?:v1(?:beta|alpha)?\\/)?models\\/?$/i;

  const secret = crypto.randomBytes(24).toString("base64url");
  const secretBuf = Buffer.from(secret);
  const routeByKey = new Map();
  const routeById = new Map();
  let server = null;
  let port = 0;
  let starting = null;
  let settingsCache = { path: "", stamp: "", byProvider: new Map() };

  function readProviderProfileModels(providerId) {
    if (!providerId || typeof providerId !== "string") return [];
    const baseHome = String(process.env.MIRASIM_HOME || "").trim() || path.join(os.homedir(), ".mirasim");
    const file = path.join(baseHome, "setting.json");
    try {
      const st = fs.statSync(file);
      const stamp = st.mtimeMs + ":" + st.size;
      if (settingsCache.path === file && settingsCache.stamp === stamp) {
        return settingsCache.byProvider.get(providerId) || [];
      }
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      const rawProfiles = parsed?.models?.profiles;
      const list = Array.isArray(rawProfiles)
        ? rawProfiles
        : (rawProfiles && typeof rawProfiles === "object" ? Object.values(rawProfiles) : []);
      const byProvider = new Map();
      const sorted = list.slice().sort((a, b) => String(a?.createdAt || "").localeCompare(String(b?.createdAt || "")));
      for (const p of sorted) {
        if (!p || typeof p !== "object") continue;
        const pid = typeof p.providerId === "string" ? p.providerId : "";
        const mid = typeof p.modelId === "string" ? p.modelId.trim() : "";
        if (!pid || !mid) continue;
        if (Array.isArray(p.agents) && p.agents.length > 0 && !p.agents.includes("antigravity")) continue;
        let arr = byProvider.get(pid);
        if (!arr) { arr = []; byProvider.set(pid, arr); }
        if (!arr.includes(mid)) arr.push(mid);
      }
      settingsCache = { path: file, stamp, byProvider };
      return byProvider.get(providerId) || [];
    } catch {
      return [];
    }
  }

  function normModelId(item, isGenai) {
    if (typeof item === "string") {
      const s = item.trim();
      return isGenai ? s.replace(/^models\\//i, "") : s;
    }
    if (!item || typeof item !== "object") return "";
    if (isGenai) {
      const raw = typeof item.name === "string" ? item.name.trim() : (typeof item.id === "string" ? item.id.trim() : "");
      return raw.replace(/^models\\//i, "");
    }
    return typeof item.id === "string" ? item.id.trim() : "";
  }

  function reorderModelsPayload(rawText, pinnedModelId, wire, extraModelIds, isFirstPage) {
    let parsed;
    try { parsed = JSON.parse(rawText); } catch { return null; }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const isGenai = wire === "genai";
    let field = null;
    if (isGenai && Array.isArray(parsed.models)) field = "models";
    else if (Array.isArray(parsed.data)) field = "data";
    else return null;

    const items = parsed[field];
    const cleanTarget = String(pinnedModelId || "").trim();
    const targetNorm = isGenai ? cleanTarget.replace(/^models\\//i, "") : cleanTarget;
    const targetLower = targetNorm.toLowerCase();
    const extraNorms = [];
    const extraSeen = new Set();
    for (const raw of Array.isArray(extraModelIds) ? extraModelIds : []) {
      const s = String(raw || "").trim();
      const n = isGenai ? s.replace(/^models\\//i, "") : s;
      if (!n || n === targetNorm || extraSeen.has(n)) continue;
      extraSeen.add(n);
      extraNorms.push(n);
    }

    const usedIndices = new Set();
    const seenIds = new Set();
    const takeIndex = idx => {
      usedIndices.add(idx);
      const id = normModelId(items[idx], isGenai);
      if (id) seenIds.add(id);
      return items[idx];
    };

    // 1. Pinned active model first (exact match, then case-insensitive fallback, then minimal synthetic entry on page 1)
    const bucketPinned = [];
    if (targetNorm) {
      let hit = items.findIndex(it => normModelId(it, isGenai) === targetNorm);
      if (hit < 0) hit = items.findIndex(it => normModelId(it, isGenai).toLowerCase() === targetLower);
      if (hit >= 0) {
        bucketPinned.push(takeIndex(hit));
      } else if (isFirstPage) {
        bucketPinned.push(
          isGenai
            ? { name: "models/" + targetNorm, displayName: targetNorm, supportedGenerationMethods: ["generateContent"] }
            : { id: targetNorm, object: "model", created: 0, owned_by: "byok" }
        );
        seenIds.add(targetNorm);
      }
    }

    // 2. Other configured Antigravity profiles on the same provider (keeps mid-session switches inside the 32-slot budget)
    const bucketProfiles = [];
    for (const eid of extraNorms) {
      if (seenIds.has(eid)) continue;
      let hit = items.findIndex((it, idx) => !usedIndices.has(idx) && normModelId(it, isGenai) === eid);
      if (hit < 0) {
        const el = eid.toLowerCase();
        hit = items.findIndex((it, idx) => !usedIndices.has(idx) && normModelId(it, isGenai).toLowerCase() === el);
      }
      if (hit >= 0) bucketProfiles.push(takeIndex(hit));
    }

    // 3. Remaining chat models in original upstream order; 4. Non-chat aux models (image/embedding/tts/etc.) moved to tail
    const bucketChat = [];
    const bucketAux = [];
    for (let i = 0; i < items.length; i++) {
      if (usedIndices.has(i)) continue;
      const item = items[i];
      const id = normModelId(item, isGenai);
      if (id && seenIds.has(id)) continue;
      if (id) seenIds.add(id);
      if (id && NON_CHAT_RE.test(id)) bucketAux.push(item);
      else bucketChat.push(item);
    }

    const reordered = [...bucketPinned, ...bucketProfiles, ...bucketChat, ...bucketAux];
    return Buffer.from(JSON.stringify({ ...parsed, [field]: reordered }), "utf8");
  }

  function decodeBody(buf, encoding) {
    const enc = String(encoding || "").trim().toLowerCase();
    if (!enc || enc === "identity") return buf;
    if (enc === "gzip" || enc === "x-gzip") return zlib.gunzipSync(buf);
    if (enc === "deflate") return zlib.inflateSync(buf);
    if (enc === "br") return zlib.brotliDecompressSync(buf);
    return null;
  }

  function safeSecretEqual(candidate) {
    if (typeof candidate !== "string") return false;
    const candBuf = Buffer.from(candidate);
    return candBuf.length === secretBuf.length && crypto.timingSafeEqual(candBuf, secretBuf);
  }

  function filterHeaders(rawHeaders, extraDrop) {
    const out = {};
    for (const [k, v] of Object.entries(rawHeaders || {})) {
      if (v === undefined) continue;
      const lk = k.toLowerCase();
      if (HOP_HEADERS.has(lk)) continue;
      if (extraDrop && extraDrop.has(lk)) continue;
      out[k] = v;
    }
    return out;
  }

  function handleRequest(req, res) {
    let reqUrl;
    try { reqUrl = new URL(req.url || "/", "http://127.0.0.1"); } catch { res.writeHead(400).end("bad url"); return; }
    const m = /^\\/m\\/([^/]+)\\/([^/]+)(\\/.*)?$/.exec(reqUrl.pathname);
    if (!m || !safeSecretEqual(m[1])) { res.writeHead(404).end("not found"); return; }
    const route = routeById.get(m[2]);
    if (!route) { res.writeHead(404).end("not found"); return; }

    const suffix = m[3] || "";
    let upUrl;
    try {
      const baseObj = new URL(route.upstreamBase);
      const basePathNorm = baseObj.pathname.replace(/\\/+$/, "");
      upUrl = new URL(basePathNorm + suffix, baseObj.origin);
      if (
        upUrl.origin !== baseObj.origin ||
        (basePathNorm && upUrl.pathname !== basePathNorm && !upUrl.pathname.startsWith(basePathNorm + "/"))
      ) {
        res.writeHead(400).end("bad path");
        return;
      }
      for (const [k, v] of baseObj.searchParams) upUrl.searchParams.append(k, v);
      for (const [k, v] of reqUrl.searchParams) upUrl.searchParams.append(k, v);
    } catch {
      res.writeHead(400).end("bad path");
      return;
    }

    const method = String(req.method || "GET").toUpperCase();
    const isModelsDiscovery =
      method === "GET" &&
      (route.wire === "genai" ? GENAI_MODELS_PATH_RE.test(suffix) : OPENAI_MODELS_PATH_RE.test(suffix));
    const isFirstPage = !reqUrl.searchParams.get("pageToken") && !reqUrl.searchParams.get("after");
    const dropReq = isModelsDiscovery ? new Set(["accept-encoding"]) : null;
    const reqHeaders = filterHeaders(req.headers, dropReq);
    reqHeaders.host = upUrl.host;
    if (isModelsDiscovery) reqHeaders["accept-encoding"] = "identity";

    const transport = upUrl.protocol === "https:" ? https : http;
    const upReq = transport.request(
      {
        protocol: upUrl.protocol,
        hostname: upUrl.hostname,
        port: upUrl.port || (upUrl.protocol === "https:" ? 443 : 80),
        method,
        path: upUrl.pathname + upUrl.search,
        headers: reqHeaders,
      },
      upRes => {
        const status = upRes.statusCode || 502;
        if (!isModelsDiscovery || status !== 200) {
          res.writeHead(status, filterHeaders(upRes.headers, null));
          if (typeof res.flushHeaders === "function") res.flushHeaders();
          upRes.pipe(res);
          return;
        }
        const chunks = [];
        let total = 0;
        let streamedRaw = false;
        const startRaw = () => {
          streamedRaw = true;
          res.writeHead(status, filterHeaders(upRes.headers, null));
          if (typeof res.flushHeaders === "function") res.flushHeaders();
          for (const c of chunks.splice(0)) res.write(c);
        };
        upRes.on("data", chunk => {
          if (streamedRaw) { res.write(chunk); return; }
          total += chunk.length;
          if (total > MAX_MODELS_BYTES) {
            chunks.push(chunk);
            startRaw();
            return;
          }
          chunks.push(chunk);
        });
        upRes.on("end", () => {
          if (streamedRaw) { res.end(); return; }
          const rawBuf = Buffer.concat(chunks);
          let outBuf = null;
          try {
            const plain = decodeBody(rawBuf, upRes.headers["content-encoding"]);
            if (plain) {
              const extraModels = readProviderProfileModels(route.providerId);
              outBuf = reorderModelsPayload(plain.toString("utf8"), route.pinnedModelId, route.wire, extraModels, isFirstPage);
            }
          } catch { outBuf = null; }
          if (outBuf) {
            const outHeaders = filterHeaders(
              upRes.headers,
              new Set(["content-length", "content-encoding", "etag", "content-type"])
            );
            outHeaders["content-type"] = "application/json; charset=utf-8";
            outHeaders["content-length"] = String(outBuf.length);
            res.writeHead(200, outHeaders);
            res.end(outBuf);
          } else {
            res.writeHead(status, filterHeaders(upRes.headers, null));
            res.end(rawBuf);
          }
        });
        upRes.on("error", () => {
          if (!res.headersSent) res.writeHead(502).end("upstream stream error");
          else res.destroy();
        });
      }
    );

    const abortUpstream = () => { try { upReq.destroy(); } catch {} };
    req.on("aborted", abortUpstream);
    res.on("close", () => { if (!res.writableEnded) abortUpstream(); });
    upReq.on("error", () => {
      if (req.destroyed || res.writableEnded) return;
      if (!res.headersSent) {
        res.writeHead(502, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: { type: "upstream_unreachable", message: "mirasim could not reach the model provider" } }));
      } else {
        res.destroy();
      }
    });

    if (method === "GET" || method === "HEAD") upReq.end();
    else req.pipe(upReq);
  }

  async function ensureServer() {
    if (server && port > 0) return port;
    if (starting) return starting;
    starting = new Promise((resolve, reject) => {
      const srv = http.createServer(handleRequest);
      srv.on("error", reject);
      srv.listen(0, "127.0.0.1", () => {
        if (typeof srv.unref === "function") srv.unref();
        const addr = srv.address();
        server = srv;
        port = typeof addr === "object" && addr ? addr.port : 0;
        resolve(port);
      });
    });
    try { return await starting; } finally { starting = null; }
  }

  function mergeLoopbackNoProxy(raw) {
    const parts = String(raw || "").split(",").map(s => s.trim()).filter(Boolean);
    const have = new Set(parts.map(s => s.toLowerCase()));
    for (const h of ["127.0.0.1", "localhost"]) {
      if (!have.has(h)) { parts.push(h); have.add(h); }
    }
    return parts.join(",");
  }

  async function pinGatewayUrl(upstreamBase, pinnedModelId, wire, providerId) {
    const cleanBase = String(upstreamBase || "").trim().replace(/\\/+$/, "");
    const cleanModel = String(pinnedModelId || "").trim();
    if (!cleanBase || !cleanModel) return upstreamBase;
    try {
      const parsed = new URL(cleanBase);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return upstreamBase;
    } catch {
      return upstreamBase;
    }
    try {
      const p = await ensureServer();
      if (!(p > 0)) return upstreamBase;
      const w = wire === "genai" ? "genai" : "openai";
      const pid = typeof providerId === "string" ? providerId : "";
      const key = cleanBase + "\\0" + cleanModel + "\\0" + w + "\\0" + pid;
      let id = routeByKey.get(key);
      if (!id) {
        id = crypto.randomBytes(16).toString("base64url");
        routeByKey.set(key, id);
        routeById.set(id, { key, upstreamBase: cleanBase, pinnedModelId: cleanModel, wire: w, providerId: pid });
        while (routeByKey.size > MAX_ROUTES) {
          const oldestKey = routeByKey.keys().next().value;
          const oldestId = routeByKey.get(oldestKey);
          routeByKey.delete(oldestKey);
          if (oldestId) routeById.delete(oldestId);
        }
      }
      return "http://127.0.0.1:" + p + "/m/" + secret + "/" + id;
    } catch {
      return upstreamBase;
    }
  }

  pinGatewayUrl.reorderModelsPayload = reorderModelsPayload;
  pinGatewayUrl.mergeLoopbackNoProxy = mergeLoopbackNoProxy;
  pinGatewayUrl.close = () => {
    try { server?.close(); } catch {}
    server = null;
    port = 0;
  };
  globalThis.__mirasimAgyByokPin = pinGatewayUrl;
})();
`;
}

function buildAgyByokGatewayReplacement(g) {
  if (g.mode === 'responses-bridge') {
    const wireExpr = `${g.wire}["wire"]==="genai"?"genai":"openai"`;
    const pinnedExpr = `await globalThis.__mirasimAgyByokPin(${g.baseVar},${g.modelVar},${wireExpr},${g.prov}["id"])`;
    const noProxySpread = `...(${g.auth}["plain"]||${g.isResp})?(()=>{let _np=globalThis.__mirasimAgyByokPin["mergeLoopbackNoProxy"](process["env"]["NO_PROXY"]??process["env"]["no_proxy"]);return{"NO_PROXY":_np,"no_proxy":_np}})():{}`;
    const envTarget = `{"env":{...${g.gwFn}(${g.baseVar},${g.wire}["wire"]==="genai"?"":${g.auth}["value"],{"wire":${wireExpr},"headers":${g.hdrs}})},"argvAppend":[]`;
    const envReplace = `{"env":{/* ${MARKER}:byok-pin */...${g.gwFn}(${pinnedExpr},${g.wire}["wire"]==="genai"?"":${g.auth}["value"],{"wire":${wireExpr},"headers":${g.hdrs}}),${noProxySpread}},"argvAppend":[]`;
    return replaceOnce(g.body, envTarget, envReplace, 'Pin selected Antigravity BYOK model in gateway /models discovery (responses-bridge)');
  }
  const directExpr = `await ${g.auth}["direct"](${g.wire}["base"])`;
  const modelExpr = g.modelVar || `${g.entry}["modelId"]`;
  const pinnedExpr = `await globalThis.__mirasimAgyByokPin(${directExpr},${modelExpr},${g.wire}["wire"],${g.prov}["id"])`;
  const noProxySpread = `...${g.auth}["plain"]?(()=>{let _np=globalThis.__mirasimAgyByokPin["mergeLoopbackNoProxy"](process["env"]["NO_PROXY"]??process["env"]["no_proxy"]);return{"NO_PROXY":_np,"no_proxy":_np}})():{}`;
  const envTarget = `{"env":{...${g.gwFn}(${directExpr},${g.wire}["wire"]==="genai"?"":${g.auth}["value"],{"wire":${g.wire}["wire"],"headers":${g.hdrs}})},"argvAppend":[]`;
  const envReplace = `{"env":{/* ${MARKER}:byok-pin */...${g.gwFn}(${pinnedExpr},${g.wire}["wire"]==="genai"?"":${g.auth}["value"],{"wire":${g.wire}["wire"],"headers":${g.hdrs}}),${noProxySpread}},"argvAppend":[]`;
  return replaceOnce(g.body, envTarget, envReplace, 'Pin selected Antigravity BYOK model in gateway /models discovery');
}

function buildGetCommandsReplacement(m) {
  const g = m.hostGetCommands;
  const retAnchor = `return ${g.out}}`;
  const mergeSnippet = `if(${g.agent}==="antigravity"&&globalThis.__mirasimAgyAcpCommands){for(let _mc of globalThis.__mirasimAgyAcpCommands.values()){if(!${g.seen}["has"](_mc["name"])){${g.seen}["add"](_mc["name"]);${g.out}["push"]({"name":_mc["name"],"description":_mc["description"],"source":"builtin"});}}}return ${g.out}}`;
  return replaceOnce(g.body, retAnchor, mergeSnippet, 'Merge dynamic Antigravity ACP commands into getCommands');
}

function buildOnNotificationReplacement(m) {
  const n = m.agyNotification;
  const upd = n.upd, rec = n.rec;
  const headerAnchor = `let ${upd}=${n.method}==="session/update"?${n.params}?.["update"]??${n.params}:null,${rec}=this["records"]["get"](${n.state});`;
  const acpCapture =
    `${headerAnchor}/* ${MARKER}:acp-commands */` +
    `if(${upd}?.["sessionUpdate"]==="available_commands_update"&&Array["isArray"](${upd}["availableCommands"])){` +
    `let _map=globalThis.__mirasimAgyAcpCommands||(globalThis.__mirasimAgyAcpCommands=new Map);` +
    `for(let _c of ${upd}["availableCommands"]["slice"](0,128)){` +
    `let _n=typeof _c?.["name"]=="string"?_c["name"]["trim"]():"";` +
    `if(!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/["test"](_n))continue;` +
    `let _d=typeof _c?.["description"]=="string"&&_c["description"]["trim"]()?_c["description"]["trim"]()["slice"](0,400):void 0;` +
    `_map["set"](_n,{"name":_n,..._d?{"description":_d}:{}});` +
    `}}` +
    `if(${rec}&&${upd}?.["sessionUpdate"]==="tool_call_update"&&typeof ${upd}["toolCallId"]=="string"&&(${upd}["rawInput"]!=null||${upd}["args"]!=null)){` +
    `${rec}["subs"]?.["onWireUpdate"]?.(${upd}["toolCallId"],${upd}["rawInput"]??${upd}["args"]);` +
    `}`;
  return replaceOnce(n.body, headerAnchor, acpCapture, 'Capture ACP available_commands_update and late invoke_subagent rawInput');
}

function buildActivityProbeReplacement(m) {
  const z = m.agyActivityProbe;
  return (
    `function ${z.name}(${z.brain},${z.since}){` +
    `/* ${MARKER}:recursive-activity */` +
    `let _seen=new Set,_walk=(_b,_d)=>{` +
    `if(!_b||_d>6||_seen["has"](_b))return false;_seen["add"](_b);` +
    `try{let _t=${z.pathMod}["default"]["join"](_b,"tasks");for(let _f of ${z.fsMod}["default"]["readdirSync"](_t))if(${z.fsMod}["default"]["statSync"](${z.pathMod}["default"]["join"](_t,_f))["mtimeMs"]>${z.since})return true}catch{}` +
    `if(_d>0){try{let _l=${z.pathMod}["default"]["join"](_b,"logs","transcript.jsonl");if(${z.fsMod}["default"]["statSync"](_l)["mtimeMs"]>${z.since})return true}catch{}}` +
    `try{let _r=${z.pathMod}["default"]["dirname"](${z.pathMod}["default"]["dirname"](_b));` +
    `for(let _g of ${z.fsMod}["default"]["readdirSync"](${z.pathMod}["default"]["join"](_b,"subagents"))){` +
    `if(!_g["endsWith"](".json"))continue;` +
    `let _cid=_g["slice"](0,-5);if(!/^[A-Za-z0-9][A-Za-z0-9-]*$/["test"](_cid))continue;` +
    `let _cb=${z.pathMod}["default"]["join"](_r,_cid,".system_generated");` +
    `if(_walk(_cb,_d+1))return true;` +
    `}}catch{}` +
    `return false;};` +
    `return _walk(${z.brain},0)}`
  );
}

function buildOeeReplacement(m) {
  const o = m.agySubagentFold;
  const oi = m.oeeInternals;
  const bi = m.bmtInternals;
  const fsMod = m.omtFsMod;
  const pathMod = m.agySubagentWatch.pathMod;
  const capFn = oi.capCall.capFn;
  const toolCap = oi.capCall.toolCap;
  const textCap = oi.textCap;
  const invokeName = bi.invokeName.invokeName;
  const sizeCap = m.omtSizeCap;
  const yw = m.brainHelper;

  // Helpers are self-contained inside Oee methods so no extra top-level declarations are needed.
  return (
    `${o.name}=class{` +
    `/* ${MARKER}:recursive-fold */` +
    `constructor(${o.subArg},${o.childArg},${o.parentArg},${o.fileArg},${o.readArg},${o.rowArg},${o.tellsArg}=(_c,_p)=>_c["name"]==="send_message"&&_c["args"]["Recipient"]===_p?${o.trimFn}(_c["args"]["Message"]):null,_tree=null){` +
    `this["sub"]=${o.subArg},this["child"]=${o.childArg},this["parent"]=${o.parentArg},this["readStep"]=${o.readArg},this["row"]=${o.rowArg},this["tells"]=${o.tellsArg},this["log"]=new ${o.gw}(${o.fileArg}),this["_tree"]=_tree` +
    `}` +
    `["log"];["calls"]=new Map;["sent"]=0;["told"]=null;["words"]=null;${oi.refusedRe ? '["refused"]=false;' : ''}["spent"]={"input":0,"output":0,"cached":0};["outputSum"]=0;["contextPeak"]=0;["firstAt"]=null;["lastAt"]=null;` +
    `["_pendingInvokes"]=new Map;["_children"]=[];["_childByConv"]=new Map;["_childSettledAt"]=0;["_childSettledStep"]=-1;["_ownText"]=null;["_ownTextIsLatest"]=false;` +
    `["_pickFile"](_cid,_full){` +
    `let _dir=${pathMod}["default"]["join"](${yw}(_cid,this["_tree"]["home"]),"logs"),_f=${pathMod}["default"]["join"](_dir,"transcript_full.jsonl"),_c=${pathMod}["default"]["join"](_dir,"transcript.jsonl");` +
    `if(!_full)return _c;` +
    `try{if(${fsMod}["default"]["existsSync"](_f)&&${fsMod}["default"]["statSync"](_f)["size"]<=12*1024*1024)return _f}catch{}` +
    `return _c` +
    `}` +
    `["_settleChild"](_entry){` +
    `let _f=_entry["fold"];if(_entry["closed"]||!_f)return false;` +
    `if(_f["ended"]()){` +
    `_entry["endedAt"]??=Date["now"]();` +
    `if(_entry["sub"]["status"]!=="running"||_entry["heard"]<_f["sent"]&&Date["now"]()-_entry["endedAt"]<${bi.settleGrace})return false;` +
    `_f["settle"](${oi.refusedRe ? '_f["refused"]?"failed":"done"' : '"done"'},_entry["report"]);` +
    `this["_childSettledAt"]=Date["now"]();` +
    `this["_childSettledStep"]=this["log"]["lastIndex"]()??-1;` +
    `return true` +
    `}` +
    `_entry["endedAt"]=null;` +
    `if(_entry["sub"]["status"]==="running")return false;` +
    `_entry["sub"]["status"]="running",delete _entry["sub"]["report"];return true` +
    `}` +
    `["hasRunningDescendant"](){` +
    `for(let _c of this["_children"]){if(_c["closed"])continue;if(_c["sub"]["status"]==="running"||_c["fold"]?.["hasRunningDescendant"]?.())return true}return false` +
    `}` +
    `["leaveRunningDescendant"](_emit){` +
    `let _ids=[];` +
    `for(let _c of this["_children"]){` +
    `if(_c["fold"]?.["leaveRunningDescendant"])_ids["push"](..._c["fold"]["leaveRunningDescendant"](_emit));` +
    `if(_c["sub"]["status"]==="running"){_ids["push"](_c["sub"]["id"]),_c["closed"]=true,_c["sub"]["status"]="done",_c["sub"]["report"]="(still running in the background)",delete _c["sub"]["text"],delete _c["sub"]["textIsLatest"],_emit?.(_c)}` +
    `}return _ids` +
    `}` +
    `["collectHistorySubs"](){` +
    `let _out=[];` +
    `for(let _c of this["_children"]){_out["push"](_c["sub"]);if(_c["fold"]?.["collectHistorySubs"])_out["push"](..._c["fold"]["collectHistorySubs"]())}return _out` +
    `}` +
    `["read"](){` +
    `let _steps=this["log"]["read"](),_changed=_steps["length"]>0;` +
    `for(let _s of _steps)this["step"](_s);` +
    `_steps["length"]&&this["stamp"]();` +
    `if(this["_tree"]&&this["_children"]["length"]){` +
    `let _isFull=!!this["_tree"]["full"];` +
    `for(let _c of this["_children"]){` +
    `let _cDirty=!!_c["dirty"];_c["dirty"]=false;` +
    `if(_c["fold"]){` +
    `if(_isFull){try{let _sz=${fsMod}["default"]["statSync"](_c["fold"]["log"]["file"])["size"];if(_sz<=Math["max"](${sizeCap},16*1024*1024))_c["fold"]["read"]()}catch{}_c["fold"]["settle"]("done",_c["report"]);_c["closed"]=true}` +
    `else{if(_c["fold"]["read"]())_cDirty=true;if(this["_settleChild"](_c))_cDirty=true}` +
    `}` +
    `if(!_isFull&&_cDirty){_changed=true;this["_tree"]["emitChild"]?.(_c)}` +
    `}` +
    `if(!_isFull&&this["sub"]["status"]==="running"){` +
    `let _running=this["_children"]["filter"](_k=>!_k["closed"]&&_k["sub"]["status"]==="running");` +
    `if(_running["length"]&&this["log"]["answered"]()){` +
    `let _act=_running[_running["length"]-1],_nm=(_act["sub"]["description"]||_act["sub"]["kind"]||"Worker")["replace"](/^(?:\u21B3\\s*)+/,""),_tl=_act["sub"]["tools"],_last=_tl["length"]?_tl[_tl["length"]-1]:null,` +
    `_det=_act["sub"]["textIsLatest"]&&_act["sub"]["text"]?_act["sub"]["text"]:_last?(_last["summary"]||_last["name"]):null,` +
    `_done=this["_children"]["filter"](_k=>_k["sub"]["status"]!=="running")["length"],_tot=this["_children"]["length"],` +
    `_line=(_tot>1?"["+_done+"/"+_tot+"] ":"")+_nm+(_det?" \u00B7 "+_det:"")+(_tl["length"]?" ("+_tl["length"]+" calls)":"");` +
    `let _cap=${capFn}(_line,${textCap});` +
    `if(this["sub"]["text"]!==_cap||!this["sub"]["textIsLatest"]){this["sub"]["text"]=_cap,this["sub"]["textIsLatest"]=true,_changed=true}` +
    `}else if(!_running["length"]&&this["_ownText"]&&this["sub"]["text"]!==this["_ownText"]){this["sub"]["text"]=this["_ownText"],this["sub"]["textIsLatest"]=this["_ownTextIsLatest"]}` +
    `}` +
    `}` +
    `return _changed` +
    `}` +
    `["ended"](){` +
    (oi.refusedRe ? `if(this["refused"])return true;` : '') +
    `if(!this["log"]["answered"]())return false;` +
    `if(this["log"]["waiting"]())return false;` +
    `if(this["_pendingInvokes"]["size"]>0)return false;` +
    `if(this["_children"]["length"]>0){` +
    `let _now=Date["now"]();` +
    `for(let _c of this["_children"]){` +
    `if(_c["closed"])continue;` +
    `if(_c["sub"]["status"]==="running")return false;` +
    `if(_c["fold"]&&!_c["fold"]["ended"]())return false;` +
    `if(_c["fold"]&&_c["fold"]["sent"]>_c["heard"]&&_c["endedAt"]&&_now-_c["endedAt"]<${bi.settleGrace})return false;` +
    `}` +
    `if(this["_childSettledAt"]&&_now-this["_childSettledAt"]<${bi.settleGrace}&&(this["log"]["lastIndex"]()??-1)<=this["_childSettledStep"]&&this["sent"]===0)return false;` +
    `}` +
    `return true` +
    `}` +
    `["stamp"](){let _s=this["sub"];this["firstAt"]!=null&&this["lastAt"]!=null&&(_s["durationMs"]=this["lastAt"]-this["firstAt"]),(this["outputSum"]||this["contextPeak"])&&(_s["totalTokens"]=this["outputSum"]+this["contextPeak"])}` +
    `["step"](_st){` +
    (oi.refusedRe ? `this["refused"]=_st["type"]==="GENERIC"&&(_st["status"]==="CANCELED"||_st["status"]==="ERROR"&&${oi.refusedRe}["test"](_st["error"]??_st["content"]??""));` : '') +
    `let _ts=${oi.tsFn}(_st);_ts!=null&&(this["firstAt"]??=_ts,this["lastAt"]=_ts);` +
    `let _sub=this["sub"];` +
    `if(_st["type"]==="PLANNER_RESPONSE"){` +
    `typeof _st["model"]=="string"&&_st["model"]&&(_sub["model"]=_st["model"]);` +
    `let _num=_v=>typeof _v=="number"&&Number["isFinite"](_v)&&_v>=0?_v:0;` +
    `this["spent"]["input"]+=_num(_st["input_tokens"]),this["spent"]["output"]+=_num(_st["output_tokens"]),this["spent"]["cached"]+=_num(_st["cache_read_tokens"]),this["outputSum"]+=_num(_st["output_tokens"]),this["contextPeak"]=Math["max"](this["contextPeak"],_num(_st["input_tokens"])+_num(_st["cache_read_tokens"])+_num(_st["output_tokens"]));` +
    `let _txt=${oi.unwrapFn}(_st["content"]??"",this["child"],_st["step_index"],this["readStep"])["trim"](),_calls=this["log"]["callsOf"](_st);` +
    `for(let _cl of _calls){` +
    `let _rw=this["row"](_cl),_ck=_cl["step"]+":"+_cl["index"];` +
    `this["calls"]["set"](_ck,_sub["tools"]["length"]),_sub["tools"]["push"]({"id":this["child"]+":"+_ck,"name":_rw["name"],"summary":_rw["summary"],..._rw["input"]?{"input":${capFn}(_rw["input"],${toolCap})}:{}}),this["told"]=this["tells"](_cl,this["parent"])??this["told"];` +
    `_cl["name"]===${invokeName}&&this["_pendingInvokes"]["set"](_ck,_cl)` +
    `}` +
    `_txt&&(this["words"]=_txt,this["_ownText"]=${capFn}(_txt,${textCap}),_sub["text"]=this["_ownText"]),(_txt||_calls["length"])&&(this["_ownTextIsLatest"]=!!_txt&&!_calls["length"],_sub["textIsLatest"]=this["_ownTextIsLatest"]);return` +
    `}` +
    `if(_st["type"]==="GENERIC"){` +
    `let _cl=this["log"]["callOf"](_st),_ck=_cl?_cl["step"]+":"+_cl["index"]:null,_idx=_ck?this["calls"]["get"](_ck):void 0,_raw=${oi.unwrapFn}(_st["content"]??"",this["child"],_st["step_index"],this["readStep"]),_out=${oi.cleanOut}(_raw);` +
    `_idx!=null&&_out&&(_sub["tools"][_idx]={..._sub["tools"][_idx],"result":${capFn}(_out,${toolCap})});` +
    `_cl?.["name"]==="send_message"&&_cl["args"]["Recipient"]===this["parent"]&&${oi.sentRe}["test"](_out)&&this["sent"]++;` +
    `if(_cl?.["name"]===${invokeName}){` +
    `_ck&&this["_pendingInvokes"]["delete"](_ck);` +
    `let _cid=_st["status"]==="ERROR"?null:${bi.extractChildFn}(_raw),_fail=_cid?null:_out||"invoke_subagent failed";` +
    `if(this["_tree"]&&this["_tree"]["depth"]<this["_tree"]["maxDepth"]){` +
    `let _sid=_cid?"agy-sub:"+_cid:"agy-sub-err:"+this["child"]+":"+_cl["step"]+":"+_cl["index"],_cs=${bi.makeSub}(_sid,_cl["args"]),_pfx="\u21B3 "["repeat"](this["_tree"]["depth"]);` +
    `_cs["description"]=_pfx+(_cs["description"]||_cs["kind"]||"Subagent");` +
    `!this["_tree"]["full"]&&(_cs["startedAt"]=_ts??Date["now"]());` +
    `let _entry={"sub":_cs,"child":_cid,"key":_ck,"args":_cl["args"],"fold":null,"heard":0,"report":null,"endedAt":null,"closed":false,"dirty":true};` +
    `this["_tree"]["register"]?.(_sid,{"child":_cid,"parent":this["child"],"root":this["_tree"]["rootConv"],"step":_cl["step"],"index":_cl["index"],"args":_cl["args"],"home":this["_tree"]["home"]});` +
    `if(!_cid){_entry["closed"]=true,_cs["status"]="failed",_fail&&(_cs["report"]=${capFn}(_fail,${textCap})),this["_children"]["push"](_entry)}` +
    `else if(!this["_tree"]["seen"]["has"](_cid)){` +
    `this["_tree"]["seen"]["add"](_cid);` +
    `let _cf=this["_pickFile"](_cid,!!this["_tree"]["full"]);` +
    `_entry["fold"]=new ${o.name}(_cs,_cid,this["child"],_cf,this["readStep"],this["row"],void 0,{...this["_tree"],"depth":this["_tree"]["depth"]+1});` +
    `this["_children"]["push"](_entry),this["_childByConv"]["set"](_cid,_entry)` +
    `}` +
    `}` +
    `}` +
    `if(_cl?.["name"]==="manage_subagents"&&_st["status"]!=="ERROR"){` +
    `let _act=String(_cl["args"]["Action"]??"")["toLowerCase"](),_ids=_act==="kill"&&Array["isArray"](_cl["args"]["ConversationIds"])?_cl["args"]["ConversationIds"]["map"](String):null;` +
    `if(_act==="kill"||_act==="kill_all"){for(let _c of this["_children"]){if(!_c["fold"]||_c["sub"]["status"]!=="running")continue;if(_act==="kill"&&(!_ids||!_ids["includes"](_c["fold"]["child"])))continue;_c["closed"]=true,_c["fold"]["leaveRunningDescendant"]?.(this["_tree"]?.["emitChild"]),_c["fold"]["settle"]("done",_c["report"]??_out),_c["dirty"]=true}}` +
    `}` +
    `return` +
    `}` +
    `if(_st["type"]==="SYSTEM_MESSAGE"&&this["_children"]["length"]){` +
    `let _raw=_st["content"]??"";` +
    `if(${bi.stopAllRe}["test"](_raw)){` +
    `for(let _c of this["_children"])if(_c["sub"]["status"]==="running"){_c["closed"]=true,_c["fold"]?(_c["fold"]["leaveRunningDescendant"]?.(this["_tree"]?.["emitChild"]),_c["fold"]["settle"]("done",_c["report"])):_c["sub"]["status"]="done",_c["dirty"]=true}return` +
    `}` +
    `for(let _msg of ${bi.parseMsgsFn}(${oi.unwrapFn}(_raw,this["child"],_st["step_index"],this["readStep"]))){` +
    `let _c=this["_childByConv"]["get"](_msg["from"]);_c&&(_c["heard"]++,_msg["text"]&&(_c["report"]=_msg["text"]),_c["dirty"]=true)` +
    `}` +
    `}` +
    `}` +
    `["settle"](_st,_rep){let _s=this["sub"];_s["status"]=_st;let _d=_rep??this["told"]??this["words"];_d&&(_s["report"]=${capFn}(_d,${textCap})),delete _s["text"],delete _s["textIsLatest"]}` +
    `}`
  );
}

function buildBmtReplacement(m) {
  const b = m.agySubagentWatch;
  const o = m.agySubagentFold;
  const oi = m.oeeInternals;
  const bi = m.bmtInternals;
  const capFn = oi.capCall.capFn;
  const textCap = oi.textCap;
  const invokeName = bi.invokeName.invokeName;
  const keyFn = bi.invokeName.keyFn;

  return (
    `${b.name}=class{` +
    `/* ${MARKER}:boost-watch */` +
    `constructor(${b.opts}){this["opts"]=${b.opts},this["parentLog"]=new ${b.gw}(${b.pathMod}["default"]["join"](${b.opts}["brain"],"logs","transcript.jsonl")),this["parentLog"]["skipToEnd"]()}` +
    `["parentLog"];["subs"]=[];["byCall"]=new Map;["candidates"]=[];["asked"]=new Map;["answered"]=new Map;["timer"]=null;` +
    `["_reg"](_id,_meta){let _r=globalThis.__mirasimAgySubRegistry||(globalThis.__mirasimAgySubRegistry=new Map);_r["delete"](_id),_r["set"](_id,_meta);if(_r["size"]>500)_r["delete"](_r["keys"]()["next"]()["value"])}` +
    `["_looseMatch"](_candArgs,_callArgs){` +
    `if(${bi.argsMatchFn}(_candArgs,_callArgs))return true;` +
    `let _r1=typeof _candArgs?.["Role"]=="string"?_candArgs["Role"]["trim"]():"",_r2=typeof _callArgs?.["Role"]=="string"?_callArgs["Role"]["trim"]():"";` +
    `let _t1=typeof _candArgs?.["TypeName"]=="string"?_candArgs["TypeName"]["trim"]():"",_t2=typeof _callArgs?.["TypeName"]=="string"?_callArgs["TypeName"]["trim"]():"";` +
    `if(_r1&&_r2&&_r1===_r2&&(!_t1||!_t2||_t1===_t2))return true;` +
    `return false` +
    `}` +
    `["onWire"](_id,_args){this["subs"]["some"](_s=>_s["sub"]["id"]===_id)||(this["candidates"]["push"]({"id":_id,"args":_args??{},"at":Date["now"]()}),this["arm"](),this["poll"]())}` +
    `["onWireUpdate"](_id,_args){let _c=this["candidates"]["find"](_x=>_x["id"]===_id);if(_c&&_args&&typeof _args=="object"){_c["args"]={..._c["args"],..._args};this["poll"]()}}` +
    `["onHeld"](_id,_call){let _k=${keyFn}(_call);this["byCall"]["has"](_k)||(this["asked"]["delete"](_k),this["start"](_id,_call["args"],_k),this["arm"]())}` +
    `["poll"](){let _moved=false,_dirty=new Set;try{for(let _st of this["parentLog"]["read"]())_moved=true,this["parentStep"](_st,_dirty);for(let _s of this["subs"])_s["fold"]?.["read"]()&&(_moved=true,_dirty["add"](_s))}catch{}for(let _s of this["subs"])this["settle"](_s)&&_dirty["add"](_s);for(let _s of _dirty)this["emitSub"](_s);return _moved}` +
    `["alive"](){let _now=Date["now"]();return this["subs"]["some"](_s=>_s["sub"]["status"]==="running"||_s["fold"]?.["hasRunningDescendant"]?.())||this["candidates"]["some"](_c=>_now-_c["at"]<${bi.pendingGrace})}` +
    `["leaveRunning"](){this["stop"]();let _ids=[];for(let _s of this["subs"]){if(_s["fold"]?.["leaveRunningDescendant"])_ids["push"](..._s["fold"]["leaveRunningDescendant"](_c=>this["emitSub"](_c)));_s["sub"]["status"]==="running"&&(_ids["push"](_s["sub"]["id"]),_s["sub"]["status"]="done",_s["sub"]["report"]="(still running in the background)",delete _s["sub"]["text"],delete _s["sub"]["textIsLatest"],this["emitSub"](_s))}return _ids}` +
    `["stop"](){this["timer"]&&clearInterval(this["timer"]),this["timer"]=null}` +
    `["arm"](){this["timer"]||(this["timer"]=setInterval(()=>this["poll"](),${bi.pollInterval}),this["timer"]["unref"]?.())}` +
    `["start"](_id,_args,_key){let _d={"sub":{...${bi.makeSub}(_id,_args),"startedAt":Date["now"]()},"key":_key,"args":_args,"fold":null,"heard":0,"report":null,"endedAt":null,"closed":false};this["subs"]["push"](_d),this["byCall"]["set"](_key,_d);let _ans=this["answered"]["get"](_key);return this["answered"]["delete"](_key),_ans&&this["bind"](_d,_ans["child"],_ans["failure"]),this["emitSub"](_d),_d}` +
    `["bind"](_entry,_child,_fail){` +
    `if(!_child){_entry["closed"]=true,_entry["sub"]["status"]="failed",_fail&&(_entry["sub"]["report"]=${capFn}(_fail,${textCap}));return}` +
    `let _parts=String(_entry["key"]||"")["split"](":"),_st=Number(_parts[0]),_ix=Number(_parts[1]);` +
    `this["_reg"](_entry["sub"]["id"],{"child":_child,"parent":this["opts"]["parent"],"root":this["opts"]["parent"],"step":Number["isInteger"](_st)?_st:null,"index":Number["isInteger"](_ix)?_ix:null,"args":_entry["args"],"home":this["opts"]["home"]});` +
    `let _seen=new Set([this["opts"]["parent"],_child]);` +
    `_entry["fold"]=new ${o.name}(_entry["sub"],_child,this["opts"]["parent"],${bi.childPathFn}(_child,this["opts"]["home"],false),this["opts"]["readStep"],this["opts"]["row"],void 0,{"home":this["opts"]["home"],"depth":1,"maxDepth":4,"full":false,"seen":_seen,"rootConv":this["opts"]["parent"],"emitChild":_c=>this["emitSub"](_c),"register":(_sid,_meta)=>this["_reg"](_sid,_meta)})` +
    `}` +
    `["parentStep"](_st,_dirty){` +
    `let _content=_st["content"]??"";` +
    `if(_st["type"]==="PLANNER_RESPONSE"){` +
    `for(let _cl of this["parentLog"]["callsOf"](_st)){if(_cl["name"]!==${invokeName})continue;let _k=${keyFn}(_cl);if(this["byCall"]["has"](_k))continue;let _hi=this["candidates"]["findIndex"](_c=>this["_looseMatch"](_c["args"],_cl["args"]));if(_hi<0){this["asked"]["set"](_k,_cl);continue}let[_m]=this["candidates"]["splice"](_hi,1);this["start"](_m["id"],Object["keys"](_m["args"]||{})["length"]?_m["args"]:_cl["args"],_k)}` +
    `for(let[_k,_cl]of this["asked"]){let _hi=this["candidates"]["findIndex"](_c=>this["_looseMatch"](_c["args"],_cl["args"]));if(_hi<0)continue;let[_m]=this["candidates"]["splice"](_hi,1);this["asked"]["delete"](_k),this["start"](_m["id"],Object["keys"](_m["args"]||{})["length"]?_m["args"]:_cl["args"],_k)}return` +
    `}` +
    `if(_st["type"]==="GENERIC"){` +
    `let _cl=this["parentLog"]["callOf"](_st);if(!_cl)return;` +
    `if(_cl["name"]===${invokeName}){` +
    `let _cid=${bi.extractChildFn}(_content),_fail=_cid?null:${oi.cleanOut}(_content)||"invoke_subagent failed",_k=${keyFn}(_cl),_w=this["byCall"]["get"](_k);` +
    `if(!_w){` +
    `let _ask=this["asked"]["get"](_k);` +
    `if(_ask){` +
    `let _ei=this["candidates"]["findIndex"](_c=>!Object["keys"](_c["args"]||{})["length"]);` +
    `let _wid=_ei>=0?this["candidates"]["splice"](_ei,1)[0]["id"]:"agy-held-"+_ask["step"]+"-"+_ask["index"];` +
    `this["asked"]["delete"](_k);_w=this["start"](_wid,_ask["args"],_k)` +
    `}else{this["answered"]["set"](_k,{"child":_cid,"failure":_fail});return}` +
    `}` +
    `this["bind"](_w,_cid,_fail),_dirty["add"](_w);return` +
    `}` +
    `if(_cl["name"]==="manage_subagents"&&_st["status"]!=="ERROR"){` +
    `let _act=String(_cl["args"]["Action"]??"")["toLowerCase"](),_ids=_act==="kill"&&Array["isArray"](_cl["args"]["ConversationIds"])?_cl["args"]["ConversationIds"]["map"](String):null;` +
    `if(_act==="kill"||_act==="kill_all"){for(let _s of this["subs"]){if(!_s["fold"]||_s["sub"]["status"]!=="running")continue;if(_act==="kill"&&(!_ids||!_ids["includes"](_s["fold"]["child"])))continue;_s["closed"]=true,_s["fold"]["leaveRunningDescendant"]?.(_c=>this["emitSub"](_c)),_s["fold"]["settle"]("done",_s["report"]??${oi.cleanOut}(_content)),_dirty["add"](_s)}}` +
    `}return` +
    `}` +
    `if(_st["type"]==="SYSTEM_MESSAGE"){` +
    `if(${bi.stopAllRe}["test"](_content)){for(let _s of this["subs"])_s["sub"]["status"]==="running"&&(_s["closed"]=true,_s["fold"]?(_s["fold"]["leaveRunningDescendant"]?.(_c=>this["emitSub"](_c)),_s["fold"]["settle"]("done",_s["report"])):_s["sub"]["status"]="done",_dirty["add"](_s));return}` +
    `for(let _m of ${bi.parseMsgsFn}(${oi.unwrapFn}(_content,this["opts"]["parent"],_st["step_index"],this["opts"]["readStep"]))){let _s=this["subs"]["find"](_x=>_x["fold"]?.["child"]===_m["from"]);_s&&(_s["heard"]++,_m["text"]&&(_s["report"]=_m["text"]),_dirty["add"](_s))}` +
    `}` +
    `}` +
    `["settle"](_entry){let _f=_entry["fold"];return _entry["closed"]||!_f?false:_f["ended"]()?(_entry["endedAt"]??=Date["now"](),_entry["sub"]["status"]!=="running"||_entry["heard"]<_f["sent"]&&Date["now"]()-_entry["endedAt"]<${bi.settleGrace}?false:(_f["settle"](${oi.refusedRe ? '_f["refused"]?"failed":"done"' : '"done"'},_entry["report"]),true)):(_entry["endedAt"]=null,_entry["sub"]["status"]==="running"?false:(_entry["sub"]["status"]="running",delete _entry["sub"]["report"],true))}` +
    `["emitSub"](_entry){this["opts"]["emit"]({"type":"subagent","subagent":{..._entry["sub"],"tools":[..._entry["sub"]["tools"]]}})}` +
    `}`
  );
}

function buildJ7rReplacement(m) {
  const j = m.agySubagentHistory;
  const o = m.agySubagentFold;
  const oi = m.oeeInternals;
  const bi = m.bmtInternals;
  const fsMod = m.omtFsMod;
  const pathMod = m.agySubagentWatch.pathMod;
  const sizeCap = m.omtSizeCap;
  const yw = m.brainHelper;

  return (
    `function ${j.name}(${j.id},${j.args},${j.child},${j.parent},${j.home},${j.failMsg},${j.readStep},${j.row}){` +
    `/* ${MARKER}:recursive-history */` +
    `let ${j.subObj}=${bi.makeSub}(${j.id},${j.args});` +
    `if(!${j.child})return ${j.subObj}["status"]="failed",${j.failMsg}&&(${j.subObj}["report"]=${oi.capCall.capFn}(${j.failMsg},${oi.textCap})),${j.subObj};` +
    `let _dir=${pathMod}["default"]["join"](${yw}(${j.child},${j.home}),"logs"),_full=${pathMod}["default"]["join"](_dir,"transcript_full.jsonl"),_cmp=${pathMod}["default"]["join"](_dir,"transcript.jsonl"),_pick=_cmp;` +
    `try{if(${fsMod}["default"]["existsSync"](_full)&&${fsMod}["default"]["statSync"](_full)["size"]<=12*1024*1024)_pick=_full}catch{}` +
    `let _seen=new Set([${j.parent},${j.child}]),_fold=new ${o.name}(${j.subObj},${j.child},${j.parent},_pick,${j.readStep},${j.row},void 0,{"home":${j.home},"depth":1,"maxDepth":4,"full":true,"seen":_seen,"rootConv":${j.parent}});` +
    `try{${fsMod}["default"]["statSync"](_pick)["size"]<=Math["max"](${sizeCap},16*1024*1024)&&_fold["read"]()}catch{}` +
    `_fold["settle"]("done",${j.failMsg});` +
    `let _kids=_fold["collectHistorySubs"]();` +
    `_kids["length"]&&Object["defineProperty"](${j.subObj},"__mirasimChildren",{"value":_kids,"enumerable":false});` +
    `return ${j.subObj}}`
  );
}

function buildMxlCallReplacement(m) {
  const c = m.mxlCall;
  const target = `${c.gkFn}(${c.draftVar},${c.subVar})`;
  const replacement = `${c.gkFn}(${c.draftVar},${c.subVar}),${c.subVar}?.["__mirasimChildren"]&&${c.subVar}["__mirasimChildren"]["forEach"](_mc=>${c.gkFn}(${c.draftVar},_mc))`;
  return replaceOnce(c.match, target, replacement, 'Emit recursive Antigravity history child subagents');
}

function buildAgySubResolverCode(m, rootVar, idVar, homeVar) {
  const fsMod = m.omtFsMod;
  const pathMod = m.agySubagentWatch.pathMod;
  const yw = m.brainHelper;
  const gw = m.agySubagentFold.gw;
  const invokeName = m.bmtInternals.invokeName.invokeName;
  const extractChildFn = m.bmtInternals.extractChildFn;

  // Inline IIFE returning { child, parent, step, index, args } or null, strictly verifying descendant containment.
  return (
    `((_root,_id,_home)=>{` +
    `if(!_root||!_id||typeof _root!=="string"||typeof _id!=="string")return null;` +
    `let _safe=/^[A-Za-z0-9][A-Za-z0-9-]*$/;` +
    `if(!_safe["test"](_root))return null;` +
    `${m.omtInit}();` +
    `let _reg=globalThis.__mirasimAgySubRegistry?.["get"](_id)??null;` +
    `if(_reg&&_reg["root"]===_root&&_reg["child"]&&_safe["test"](_reg["child"]))return _reg;` +
    `let _wantCid=_id["startsWith"]("agy-sub:")?_id["slice"](8):_safe["test"](_id)?_id:null;` +
    `let _stepM=/^agy-(?:held-)?(\\d+)-(\\d+)$/["exec"](_id);` +
    `if(_stepM){` +
    `let _st=Number(_stepM[1]),_ix=Number(_stepM[2]),_dir=${pathMod}["default"]["join"](${yw}(_root,_home),"logs");` +
    `let _pf=${fsMod}["default"]["existsSync"](${pathMod}["default"]["join"](_dir,"transcript_full.jsonl"))?${pathMod}["default"]["join"](_dir,"transcript_full.jsonl"):${pathMod}["default"]["join"](_dir,"transcript.jsonl");` +
    `try{let _sz=${fsMod}["default"]["statSync"](_pf)["size"];if(_sz>16*1024*1024)_pf=${pathMod}["default"]["join"](_dir,"transcript.jsonl")}catch{}` +
    `let _lg=new ${gw}(_pf),_rows=_lg["read"](),_ask=null;` +
    `for(let _r of _rows){` +
    `if(!_ask&&_r["type"]==="PLANNER_RESPONSE"&&_r["step_index"]===_st){let _c=_lg["callsOf"](_r)[_ix];if(_c?.["name"]===${invokeName})_ask=_c}` +
    `else if(_ask&&_r["type"]==="GENERIC"&&_lg["callOf"](_r)===_ask){let _cid=_r["status"]==="ERROR"?null:${extractChildFn}(_r["content"]??"");return _cid&&_safe["test"](_cid)?{"child":_cid,"parent":_root,"root":_root,"step":_st,"index":_ix,"args":_ask["args"]}:null}` +
    `}return null}` +
    `if(!_wantCid||!_safe["test"](_wantCid)||_wantCid===_root)return null;` +
    `let _vis=new Set([_root]),_q=[{"conv":_root,"depth":0}];` +
    `while(_q["length"]&&_vis["size"]<200){` +
    `let _cur=_q["shift"]();if(_cur["depth"]>=4)continue;` +
    `let _sd=${pathMod}["default"]["join"](${yw}(_cur["conv"],_home),"subagents");` +
    `try{for(let _f of ${fsMod}["default"]["readdirSync"](_sd)){` +
    `if(!_f["endsWith"](".json"))continue;let _cid=_f["slice"](0,-5);if(!_safe["test"](_cid))continue;` +
    `let _meta=null;try{_meta=JSON["parse"](${fsMod}["default"]["readFileSync"](${pathMod}["default"]["join"](_sd,_f),"utf8"))}catch{}` +
    `if(_cid===_wantCid)return{"child":_cid,"parent":_cur["conv"],"root":_root,"step":typeof _meta?.["spawnStepIndex"]=="number"?_meta["spawnStepIndex"]:null,"index":null,"args":null};` +
    `if(!_vis["has"](_cid)){_vis["add"](_cid),_q["push"]({"conv":_cid,"depth":_cur["depth"]+1})}` +
    `}}catch{}` +
    `}` +
    `return null` +
    `})(${rootVar},${idVar},${homeVar})`
  );
}

function buildReadersReplacement(m) {
  const r = m.hostSubagentReaders;
  const fsMod = m.omtFsMod;
  const pathMod = m.agySubagentWatch.pathMod;
  const yw = m.brainHelper;
  const o = m.agySubagentFold;
  const oi = m.oeeInternals;
  const bi = m.bmtInternals;
  const gw = o.gw;
  const smt = m.sqliteStepFactory;
  const eni = m.mxlCall.rowVar;

  const trailResolve = buildAgySubResolverCode(m, '_nid', r.a1, `${r.osMod}["default"]["homedir"]()`);
  const reportResolve = buildAgySubResolverCode(m, '_nid', r.c2, `${r.osMod}["default"]["homedir"]()`);

  const agyTrailBranch =
    `if(${r.ag1}==="antigravity"){` +
    `${m.pniInit}();let _nid=await this["nativeIdForSession"](${r.s1}),_hm=${r.osMod}["default"]["homedir"](),_res=${trailResolve};` +
    `if(_res?.["child"]){` +
    `let _dir=${pathMod}["default"]["join"](${yw}(_res["child"],_hm),"logs"),_f=${pathMod}["default"]["join"](_dir,"transcript_full.jsonl"),_c=${pathMod}["default"]["join"](_dir,"transcript.jsonl"),_pick=_c;` +
    `try{if(${fsMod}["default"]["existsSync"](_f)&&${fsMod}["default"]["statSync"](_f)["size"]<=12*1024*1024)_pick=_f}catch{}` +
    `let _sub=${bi.makeSub}(${r.a1},_res["args"]??{}),_fold=new ${o.name}(_sub,_res["child"],_res["parent"]??_nid,_pick,${smt}(_hm),${eni});` +
    `try{if(${fsMod}["default"]["statSync"](_pick)["size"]<=16*1024*1024)_fold["read"]()}catch{}` +
    `if(_sub["tools"]["length"])return _sub["tools"]}}` ;

  const agyReportBranch =
    `if(${r.ag2}==="antigravity"){` +
    `${m.omtInit}();let _nid=await this["nativeIdForSession"](${r.s2}),_hm=${r.osMod}["default"]["homedir"](),_res=${reportResolve};` +
    `if(!_res?.["child"])return null;` +
    `let _cap=128*1024,_trim=_v=>typeof _v=="string"&&_v["trim"]()?(_v["trim"]()["length"]<=_cap?_v["trim"]():_v["trim"]()["slice"](0,_cap)["trimEnd"]()+"\\n\\u2026 (truncated)"):null;` +
    `if(_res["parent"]){` +
    `let _md=${pathMod}["default"]["join"](${yw}(_res["parent"],_hm),"messages"),_best=null,_bestTs="";` +
    `try{for(let _f of ${fsMod}["default"]["readdirSync"](_md)){` +
    `if(!_f["endsWith"](".json")||_f==="read.json")continue;` +
    `try{let _m=JSON["parse"](${fsMod}["default"]["readFileSync"](${pathMod}["default"]["join"](_md,_f),"utf8"));` +
    `if(_m?.["sender"]===_res["child"]&&typeof _m["content"]=="string"&&_m["content"]["trim"]()){` +
    `let _ts=String(_m["timestamp"]??"");if(_best===null||_ts>=_bestTs){_best=_m["content"],_bestTs=_ts}` +
    `}}catch{}}}catch{}` +
    `if(_best)return _trim(_best);` +
    `}` +
    `let _dir=${pathMod}["default"]["join"](${yw}(_res["child"],_hm),"logs"),_f=${pathMod}["default"]["join"](_dir,"transcript_full.jsonl"),_c=${pathMod}["default"]["join"](_dir,"transcript.jsonl"),_pick=_c;` +
    `try{if(${fsMod}["default"]["existsSync"](_f)&&${fsMod}["default"]["statSync"](_f)["size"]<=12*1024*1024)_pick=_f}catch{}` +
    `let _lg=new ${gw}(_pick),_rs=${smt}(_hm),_told=null,_words=null;` +
    `try{if(${fsMod}["default"]["statSync"](_pick)["size"]<=16*1024*1024){for(let _st of _lg["read"]()){` +
    `if(_st["type"]!=="PLANNER_RESPONSE")continue;` +
    `for(let _cl of _lg["callsOf"](_st)){if(_cl["name"]==="send_message"&&(!_res["parent"]||_cl["args"]["Recipient"]===_res["parent"])&&typeof _cl["args"]["Message"]=="string"&&_cl["args"]["Message"]["trim"]())_told=_cl["args"]["Message"]}` +
    `let _tx=${oi.unwrapFn}(_st["content"]??"",_res["child"],_st["step_index"],_rs)["trim"]();_tx&&(_words=_tx)` +
    `}}}catch{}` +
    `return _trim(_told??_words)}` ;

  const trailHead = `async["readSubAgentTrail"](${r.s1},${r.a1}){let{agent:${r.ag1}}=${r.parseKey}(${r.s1});`;
  const reportHead = `async["readSubAgentReport"](${r.s2},${r.c2}){let{agent:${r.ag2}}=${r.parseKey}(${r.s2});`;
  let updated = replaceOnce(
    r.body,
    trailHead,
    `async["readSubAgentTrail"](${r.s1},${r.a1}){/* ${MARKER}:subagent-readers */let{agent:${r.ag1}}=${r.parseKey}(${r.s1});${agyTrailBranch}`,
    'Inject Antigravity subagent trail reader'
  );
  updated = replaceOnce(
    updated,
    reportHead,
    `async["readSubAgentReport"](${r.s2},${r.c2}){let{agent:${r.ag2}}=${r.parseKey}(${r.s2});${agyReportBranch}`,
    'Inject Antigravity subagent report reader'
  );
  return updated;
}

function buildLyiReplacement(m) {
  const l = m.agyToolDetailReader;
  const fsMod = m.omtFsMod;
  const pathMod = m.agySubagentWatch.pathMod;
  const yw = m.brainHelper;
  const gw = m.agySubagentFold.gw;
  const invokeName = m.bmtInternals.invokeName.invokeName;
  const dropKeys = m.lyiDropKeys;
  const resolveExpr = buildAgySubResolverCode(m, l.conv, l.callId, l.home);

  // Build helper that resolves full brief for any Antigravity subagent (L1 history, L1 live wire ID, or L2/L3 agy-sub:*)
  // and normalizes Prompt -> prompt so frontend I$e (E$e) renders the full untruncated Brief!
  const subDetailHelper =
    `let _mirasimSubDetail=(_base)=>{` +
    `let _res=${resolveExpr};` +
    `if(!_res)return _base;` +
    `let _args=_res["args"]&&typeof _res["args"]=="object"?{..._res["args"]}:{};` +
    `if(_base?.["input"]){try{let _p=JSON["parse"](_base["input"]);if(_p&&typeof _p=="object")_args={..._p,..._args}}catch{}}` +
    `let _prompt=typeof _args["prompt"]=="string"&&_args["prompt"]["trim"]()?_args["prompt"]:typeof _args["Prompt"]=="string"&&_args["Prompt"]["trim"]()?_args["Prompt"]:null;` +
    `if((!_prompt||/\\n<truncated \\d+ bytes>\\n/["test"](_prompt))&&_res["child"]){` +
    `let _md=${pathMod}["default"]["join"](${yw}(_res["child"],${l.home}),"messages"),_first=null,_firstTs=null;` +
    `try{for(let _f of ${fsMod}["default"]["readdirSync"](_md)){` +
    `if(!_f["endsWith"](".json")||_f==="read.json")continue;` +
    `try{let _msg=JSON["parse"](${fsMod}["default"]["readFileSync"](${pathMod}["default"]["join"](_md,_f),"utf8"));` +
    `if((!_res["parent"]||_msg?.["sender"]===_res["parent"])&&typeof _msg?.["content"]=="string"&&_msg["content"]["trim"]()){` +
    `let _ts=String(_msg["timestamp"]??"");if(_first===null||_ts<_firstTs){_first=_msg["content"],_firstTs=_ts}` +
    `}}catch{}}}catch{}` +
    `if(_first)_prompt=_first;` +
    `}` +
    `if(!_prompt&&_res["parent"]&&typeof _res["step"]=="number"){` +
    `let _dir=${pathMod}["default"]["join"](${yw}(_res["parent"],${l.home}),"logs"),_pf=${pathMod}["default"]["join"](_dir,"transcript_full.jsonl");` +
    `if(!${fsMod}["default"]["existsSync"](_pf))_pf=${pathMod}["default"]["join"](_dir,"transcript.jsonl");` +
    `try{if(${fsMod}["default"]["statSync"](_pf)["size"]<=16*1024*1024){let _lg=new ${gw}(_pf);for(let _r of _lg["read"]()){if(_r["type"]==="PLANNER_RESPONSE"&&_r["step_index"]===_res["step"]){let _cs=_lg["callsOf"](_r),_cl=_res["index"]!=null?_cs[_res["index"]]:_cs["find"](_x=>_x["name"]===${invokeName});if(_cl?.["args"]){_args={..._cl["args"],..._args};if(typeof _cl["args"]["Prompt"]=="string"&&_cl["args"]["Prompt"]["trim"]())_prompt=_cl["args"]["Prompt"]}}}}}catch{}` +
    `}` +
    `if(_prompt)_args["prompt"]=_prompt;` +
    `let _clean=Object["fromEntries"](Object["entries"](_args)["filter"](([_k])=>!${dropKeys}["has"](_k)));` +
    `return Object["keys"](_clean)["length"]?{"input":JSON["stringify"](_clean,null,2),"result":_base?.["result"]??null}:_base` +
    `};`;

  const matchAnchor = `if(${l.m})return ${l.ldcFn}(${l.conv},Number(${l.m}[1]),Number(${l.m}[2]),${l.home});`;
  let updated = replaceOnce(
    l.body,
    matchAnchor,
    `/* ${MARKER}:tool-detail */${subDetailHelper}if(${l.m})return _mirasimSubDetail(${l.ldcFn}(${l.conv},Number(${l.m}[1]),Number(${l.m}[2]),${l.home}));`,
    'Normalize and enrich Antigravity step-id subagent briefs in Lyi'
  );
  const emptyReturn = `return ${m.lyiEmpty};`;
  const idx = updated.indexOf(emptyReturn);
  if (idx < 0) fail('antigravity-boost-structure-mismatch', 'Lyi fallback return anchor missing');
  updated = updated.slice(0, idx) + `return _mirasimSubDetail(${m.lyiEmpty});` + updated.slice(idx + emptyReturn.length);
  return updated;
}

function patchAntigravityBoostBackend(source) {
  const detected = detectAntigravityBoostBackend(source);
  if (!detected.supported) {
    return { source, changes: [], evidence: detected.evidence, metadata: null };
  }
  const m = detected.metadata;
  const edits = [
    [m.agyCommandsTable.body, buildCommandsReplacement(m), 'Expose native Antigravity slash commands (/boost, /goal, /plan, /grill-me, /teamwork, /schedule, /browser, /learn)'],
    [m.hostGetCommands.body, buildGetCommandsReplacement(m), 'Merge live ACP available_commands_update commands into Antigravity getCommands'],
    [m.agyNotification.body, buildOnNotificationReplacement(m), 'Capture ACP available_commands_update and late invoke_subagent rawInput updates'],
    [m.agyActivityProbe.body, buildActivityProbeReplacement(m), 'Check Antigravity subagent and task activity recursively across nested workers'],
    [m.agySubagentFold.body, buildOeeReplacement(m), 'Track nested L2/L3 Antigravity subagents and prevent premature done state while waiting on children or background tasks'],
    [m.agySubagentWatch.body, buildBmtReplacement(m), 'Wire recursive /boost subagent monitoring, loose arg matching, and full-tree cleanup'],
    [m.agySubagentHistory.body, buildJ7rReplacement(m), 'Load nested /boost subagent trees in history with >4MB transcript fallback'],
    [m.mxlCall.match, buildMxlCallReplacement(m), 'Emit nested /boost child subagent cards in Antigravity conversation history'],
    [m.hostSubagentReaders.body, buildReadersReplacement(m), 'Enable lazy full report and tool trail loading for Antigravity subagents'],
    [m.agyToolDetailReader.body, buildLyiReplacement(m), 'Enable full untruncated Brief loading for L1 and nested Antigravity subagents'],
    ...(m.nativeStatus ? [
      [m.nativeStatus.agyTailStatus.body, buildTailStatusReplacement(m.nativeStatus.agyTailStatus), 'Recognize ERROR_MESSAGE and cancelled/failed Antigravity tail steps as idle'],
      [m.nativeStatus.agyNativeDbCache.body, buildNativeDbCacheReplacement(m.nativeStatus.agyNativeDbCache), 'Expire WAL-backed or active Antigravity summary DB cache entries on Windows NTFS'],
      [m.nativeStatus.agyListNativeSessions.body, buildListNativeSessionsReplacement(m.nativeStatus.agyListNativeSessions), 'Stop reporting Antigravity Desktop/CLI sessions as running once SQLite marks them CASCADE_RUN_STATUS_IDLE'],
    ] : []),
    ...(m.byokGateway ? [
      [m.byokGateway.body, buildAgyByokGatewayReplacement(m.byokGateway), 'Pin selected Antigravity BYOK model first in /models discovery to bypass agy.EXE 32-slot placeholder cap without lowering max_completion_tokens'],
    ] : []),
  ];
  for (const [before, after, label] of edits) {
    source = replaceOnce(source, before, after, label);
  }
  if (m.byokGateway) {
    source = source + '\n' + buildAgyByokGatewayRuntime() + '\n';
  }
  return {
    source,
    changes: edits.map(e => e[2]),
    evidence: detected.evidence,
    metadata: m,
  };
}

module.exports = {
  MARKER,
  ANTIGRAVITY_BUILTIN_COMMANDS,
  TRUSTED,
  balancedJsEnd,
  structuralFingerprintRegexSafe,
  buildAgyByokGatewayRuntime,
  detectAntigravityBoostBackend,
  patchAntigravityBoostBackend,
};
