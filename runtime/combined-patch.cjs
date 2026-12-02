'use strict';
const speed = require('./compat.cjs');
const claude = require('./claude-controls-backend.cjs');
const agyBoost = require('./antigravity-boost-backend.cjs');
const powertools = require('./powertools-backend.cjs');
const frontend = require('./claude-controls-frontend.cjs');
const assets = require('./frontend-assets.cjs');

function detectBackend(source) {
  const a = speed.detectBackend(source);
  const b = claude.detectClaudeControlsBackend(source);
  const c = agyBoost.detectAntigravityBoostBackend(source);
  const d = powertools.detectPowertoolsBackend(source);
  return {
    compatible: true,
    evidence: [...a.evidence, ...b.evidence, ...c.evidence, ...d.evidence],
    metadata: { speed: a.spec, claude: b.metadata, antigravityBoost: c.metadata, powertools: d.metadata },
  };
}

function detectFrontend(source) { return speed.detectFrontend(source); }

function patchBackend(source) {
  const a = speed.patchBackend(source);
  const b = claude.patchClaudeControlsBackend(a.source);
  const c = agyBoost.patchAntigravityBoostBackend(b.source);
  const d = powertools.patchPowertoolsBackend(c.source);
  return {
    source: d.source,
    changes: [...a.changes, ...b.changes, ...c.changes, ...d.changes],
    evidence: [...a.evidence, ...b.evidence, ...c.evidence, ...d.evidence],
    metadata: { speed: a.metadata, claude: b.metadata, antigravityBoost: c.metadata, powertools: d.metadata },
  };
}

function patchFrontend(source, speedTemplate) {
  return frontend.patchControlsFrontend(source, { speedTemplate });
}

module.exports = { detectBackend, detectFrontend, patchBackend, patchFrontend,
  detectFrontendAssets: assets.detectFrontendAssets, patchFrontendAssets: assets.patchFrontendAssets };
