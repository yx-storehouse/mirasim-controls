'use strict';

const fs = require('node:fs');
const path = require('node:path');
const compat = require('./compat.cjs');

const MARKER = '/* mirasim-powertools:frontend-v1 */';
const ID = '[$A-Z_a-z][$\\w]*';

function regex(pattern, flags = 'g') {
  return new RegExp(pattern.replaceAll('@ID', ID), flags);
}

function fail(code, message, detail) {
  throw new compat.CompatibilityError(code, message, detail);
}

function only(source, re, label) {
  const matches = [...source.matchAll(re)];
  if (matches.length !== 1) {
    fail('powertools-frontend-anchor', `${label}: expected 1 match, found ${matches.length}`);
  }
  return matches[0];
}

function readTemplate() {
  return fs.readFileSync(path.join(__dirname, 'powertools-ui.template.js'), 'utf8');
}

function detectPowertoolsFrontend(source) {
  if (typeof source !== 'string') throw new TypeError('Frontend source must be a string');
  if (source.includes(MARKER)) {
    fail('already-patched', 'Existing powertools frontend patch detected; use original backup');
  }

  const rootMatch = only(
    source,
    regex(String.raw`ref:(?<composerRef>@ID),"data-composer":"root","data-composer-agent":(?<agent>@ID)\|\|void 0`),
    'Composer root ref anchor'
  );
  const busyMatch = only(
    source,
    regex(String.raw`busy:(?<busy>@ID),backgroundBusy:!!(?<bgBusy>@ID),scheduleArmed:@ID,sendReady:`),
    'Composer busy state anchor'
  );
  const busyTail = source.slice(busyMatch.index, Math.min(source.length, busyMatch.index + 320));
  const workMatch = busyTail.match(regex(String.raw`working:(?<submitting>@ID)\|\|(?<sending>@ID)\|\|@ID`, ''));
  const barMatch = only(
    source,
    regex(String.raw`sessionKey:(?<sessionKey>@ID)\?\?null\}\)(?:,@ID\.jsx\("div",\{className:"ml-auto flex shrink-0",children:@ID\.jsx\(@ID,\{gauge:(?<gaugeOld>@ID),t:@ID,form:"bar"\}\)\}\)|\]\}\),(?<gaugeNew>@ID)&&@ID\.jsx\("div",\{className:"flex shrink-0","data-composer":"session-git-right",children:@ID\.jsx\(@ID,\{gauge:\k<gaugeNew>,t:@ID,form:"bar"\}\)\}\))`),
    'Composer sessionKey and context gauge anchor'
  );

  if (!(rootMatch.index < busyMatch.index && busyMatch.index < barMatch.index)) {
    fail('powertools-frontend-order', 'Composer anchors appeared in an unexpected order');
  }

  const region = source.slice(rootMatch.index, busyMatch.index);
  const ctrlIdx = region.indexOf('"data-composer":"controls"');
  if (ctrlIdx < 0) fail('powertools-frontend-anchor', 'Composer controls bar anchor missing inside composer region');
  const controlsTail = region.slice(ctrlIdx);
  const spacerMatches = [...controlsTail.matchAll(regex(String.raw`(?<spacer>(?:!@ID&&)?@ID\.jsx\("div",\{className:"flex-1"\}\))`))];
  if (spacerMatches.length !== 1) {
    fail('powertools-frontend-anchor', `Composer controls flex spacer: expected 1 match, found ${spacerMatches.length}`);
  }
  const spacerMatch = spacerMatches[0];
  const spacerAbsIndex = rootMatch.index + ctrlIdx + spacerMatch.index;

  const portalMatch = source.match(regex(String.raw`(?<portal>@ID)\.createPortal\(`, ''));
  const portalObj = portalMatch?.groups?.portal || 'null';

  return {
    compatible: true,
    evidence: [
      { family: 'powertools-composer-root', index: rootMatch.index },
      { family: 'powertools-composer-busy', index: busyMatch.index },
      { family: 'powertools-composer-bar', index: barMatch.index },
      { family: 'powertools-composer-spacer', index: spacerAbsIndex },
    ],
    metadata: {
      composerRef: rootMatch.groups.composerRef,
      agentVar: rootMatch.groups.agent,
      busyVar: busyMatch.groups.busy,
      bgBusyVar: busyMatch.groups.bgBusy,
      submittingVar: workMatch?.groups?.submitting || null,
      sendingVar: workMatch?.groups?.sending || null,
      sessionKeyVar: barMatch.groups.sessionKey,
      gaugeVar: barMatch.groups.gaugeOld || barMatch.groups.gaugeNew,
      spacerIndex: spacerAbsIndex,
      spacerText: spacerMatch.groups.spacer,
      portalObj,
    },
  };
}

function renderPowertoolsUi(symbols, portalObj, template = readTemplate()) {
  if (typeof template !== 'string' || !template.includes(MARKER)) {
    throw new TypeError('A complete Powertools UI template is required');
  }
  let out = template;
  const bindings = {
    REACT: symbols?.REACT,
    JSX: symbols?.JSX,
    CONTEXT: symbols?.CONTEXT,
    REQUEST: symbols?.REQUEST,
    PORTAL: portalObj || 'null',
  };
  for (const [k, v] of Object.entries(bindings)) {
    if (typeof v !== 'string' || !v || v === 'undefined') {
      fail('invalid-template', `Powertools UI template binding ${k} is missing or invalid`);
    }
    out = out.replaceAll(`__${k}__`, v);
  }
  if (/__[A-Z]+__/.test(out)) {
    fail('invalid-template', 'Unresolved Powertools UI template binding');
  }
  return out;
}

function patchPowertoolsFrontend(source, { symbols, routeFunction, template } = {}) {
  const detected = detectPowertoolsFrontend(source);
  const m = detected.metadata;
  const uiSource = renderPowertoolsUi(symbols, m.portalObj, template);
  const jsx = symbols.JSX;
  const sendingExpr = m.submittingVar && m.sendingVar
    ? `!!(${m.submittingVar}||${m.sendingVar})`
    : (m.sendingVar ? `!!${m.sendingVar}` : '!1');
  const mountCall = `${jsx}.jsx(MirasimPowertoolsComposerV1,{composerRef:${m.composerRef},sessionKey:${m.sessionKeyVar}??null,agent:${m.agentVar},busy:!!(${m.busyVar}||${m.bgBusyVar}),sending:${sendingExpr},gauge:${m.gaugeVar}}),`;

  const routeAnchor = `function ${routeFunction}(`;
  const routeIdx = source.indexOf(routeAnchor);
  if (routeIdx < 0 || source.indexOf(routeAnchor, routeIdx + routeAnchor.length) >= 0) {
    fail('powertools-frontend-anchor', 'Route function definition anchor missing or ambiguous');
  }

  const ops = [
    { start: m.spacerIndex, end: m.spacerIndex, text: mountCall },
    { start: routeIdx, end: routeIdx, text: `${uiSource}\n` },
  ].sort((a, b) => b.start - a.start);

  let out = source;
  for (const op of ops) {
    out = out.slice(0, op.start) + op.text + out.slice(op.end);
  }

  return {
    source: out,
    evidence: detected.evidence,
    metadata: m,
    changes: [
      'Add composer running border glow beam (composerWorkingBeam) with customizable palettes and speed',
      'Add inline composer context ring and live tok/s TPS pill with telemetry hover popover',
      'Add built-in Powertools Usage Dashboard modal (overview KPIs, heatmap, model health timeline, token/cost donuts, events, errors, quota, pricing, settings)',
    ],
  };
}

module.exports = {
  MARKER,
  detectPowertoolsFrontend,
  patchPowertoolsFrontend,
  renderPowertoolsUi,
};
