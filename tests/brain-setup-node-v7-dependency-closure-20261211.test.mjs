import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Original PR #6306: exact batch-1 inventory; remaining paths are tracked in the canonical learning record.
const expected = {
  ".github/workflows/bg168-materiality-promotion-tests.yml": 1,
  ".github/workflows/bg184-stateful-blocker-dedupe-tests.yml": 1,
  ".github/workflows/brain-foundation-diagnostic.yml": 1,
  ".github/workflows/brain-foundation-verify.yml": 1,
  ".github/workflows/component-foundation-tdd.yml": 1,
  ".github/workflows/component-integration-tdd.yml": 1,
  ".github/workflows/homepage-hero-video-verify.yml": 1,
  ".github/workflows/homepage-pricing-boundary-regression.yml": 1,
  ".github/workflows/learning-contract-delivery-classifier-tests.yml": 1,
  ".github/workflows/linkedin-revenue-cockpit-tests.yml": 1,
  ".github/workflows/portal-native-regression-tests.yml": 1,
  ".github/workflows/portal-v2-tests.yml": 1,
  ".github/workflows/portal-visual-density.yml": 1,
  ".github/workflows/prijzen-hero-seo-regression.yml": 1,
  ".github/workflows/runtime-authority-governance-tests.yml": 1,
  ".github/workflows/shared-agent-memory-tests.yml": 1
};
function assertUpgraded(source, minimum, name) {
  const refs = [...source.matchAll(/^\s*(?:-\s*)?uses:\s*actions\/setup-node@v(\d+)\s*(?:#.*)?$/gm)].map(match=>Number(match[1]));
  assert.ok(refs.length >= minimum, name + ': expected setup-node references missing');
  assert.ok(refs.every(v=>v>=7), name + ': legacy setup-node version present');
}

test('first batch retains the reviewed setup-node minimum', () => {
  assert.equal(Object.keys(expected).length,16);
  assert.equal(Object.values(expected).reduce((a,b)=>a+b,0),16);
  for(const [name,minimum] of Object.entries(expected)) {
    assertUpgraded(readFileSync(new URL('../'+name,import.meta.url),'utf8'), minimum, name);
  }
});
test('version guard accepts v7 or later and rejects old, missing and mixed references',()=>{
  assert.doesNotThrow(()=>assertUpgraded('      - uses: actions/setup-node@v7\n        uses: actions/setup-node@v8',2,'positive'));
  for(const source of ['- uses: actions/setup-node@v4','- uses: actions/setup-node@v5','- uses: actions/setup-node@v6','', '- uses: actions/setup-node@v7\n- uses: actions/setup-node@v5']) {
    assert.throws(()=>assertUpgraded(source,1,'negative'));
  }
});

// Batch 2 is a separate bounded delivery of the original #6306 inventory.
const batch2Expected = {
  ".github/workflows/ai-model-intelligence.yml": 1,
  ".github/workflows/business-os-experience.yml": 1,
  ".github/workflows/business-os-foundation.yml": 1,
  ".github/workflows/business-os-intelligence.yml": 1,
  ".github/workflows/business-os-trust.yml": 1,
  ".github/workflows/canonical-brand-shell-test.yml": 1,
  ".github/workflows/chat-learning-preflight-pr.yml": 1,
  ".github/workflows/content-growth-ci.yml": 1,
  ".github/workflows/engineering-intelligence-trust.yml": 1,
  ".github/workflows/engineering-os-learning.yml": 1,
  ".github/workflows/engineering-supply-chain-trust.yml": 1,
  ".github/workflows/error-learning-contract.yml": 1
};
test('second batch upgrades exactly the reviewed workflow inventory',()=>{
  assert.equal(Object.keys(batch2Expected).length,12);
  for(const [name,minimum] of Object.entries(batch2Expected)) {
    assert.ok(!(name in expected), name + ': overlaps batch 1');
    assertUpgraded(readFileSync(new URL('../'+name,import.meta.url),'utf8'), minimum, name);
  }
});

// Batch 3 continues the original #6306 nonoverlapping inventory.
const batch3Expected = {
  ".github/workflows/autonomous-improvement-completion-gate.yml": 1,
  ".github/workflows/buffer-social-learning.yml": 1,
  ".github/workflows/business-os-migration.yml": 1,
  ".github/workflows/canonical-brand-shell-full-build.yml": 1,
  ".github/workflows/canonical-brand-shell-live-readback.yml": 3,
  ".github/workflows/completion-supervisor-backfill-shadow.yml": 1,
  ".github/workflows/component-preview.yml": 2,
  ".github/workflows/content-growth-learning.yml": 1,
  ".github/workflows/daily-blog-live-watchdog.yml": 1,
  ".github/workflows/fresh-device-autonomy-canary.yml": 1,
  ".github/workflows/historical-terminal-reconciliation.yml": 1,
  ".github/workflows/native-approved-blog-supply.yml": 1,
  ".github/workflows/paginacontrole-debug.yml": 1,
  ".github/workflows/paginacontrole.yml": 1,
  ".github/workflows/portal-parity.yml": 1,
  ".github/workflows/portal-v2-production-dom-readback.yml": 1
};
test('third batch upgrades the reviewed workflow inventory',()=>{
  assert.equal(Object.keys(batch3Expected).length,16);
  for(const [name,minimum] of Object.entries(batch3Expected)) {
    assert.ok(!(name in expected) && !(name in batch2Expected), name + ': overlaps earlier batch');
    assertUpgraded(readFileSync(new URL('../'+name,import.meta.url),'utf8'), minimum, name);
  }
});

// Batch 4 continues the original #6306 nonoverlapping inventory.
const batch4Expected = {
  ".github/workflows/revenue-content-intelligence.yml": 1,
  ".github/workflows/revenue-learning.yml": 1,
  ".github/workflows/seo-growth-intelligence.yml": 1,
  ".github/workflows/seo-order-engine.yml": 1,
  ".github/workflows/unified-content-operations.yml": 1,
  ".github/workflows/universal-closed-loop-learning.yml": 1,
  ".github/workflows/universal-event-retention-contract.yml": 1,
  ".github/workflows/regelgeving-actueel.yml": 1,
  ".github/workflows/regulatory-source-watch.yml": 1,
  ".github/workflows/v18-megamenu-production-readback.yml": 1,
  ".github/workflows/v18-production-promotion.yml": 1,
  ".github/workflows/website-cross-browser-screenshot-assurance.yml": 1,
  ".github/workflows/powerhouse-resource-intelligence.yml": 1,
  ".github/workflows/powerhouse-ci-intelligence.yml": 1,
  ".github/workflows/powerhouse-foresight-autonomy.yml": 1,
  ".github/workflows/powerhouse-quality-surface-gate.yml": 1
};
test('fourth batch upgrades the reviewed workflow inventory without overlapping previous batches',()=>{
  assert.equal(Object.keys(batch4Expected).length,16);
  assert.equal(Object.values(batch4Expected).reduce((a,b)=>a+b,0),16);
  for(const [name,minimum] of Object.entries(batch4Expected)) {
    assert.ok(!(name in expected) && !(name in batch2Expected) && !(name in batch3Expected), name + ': overlaps earlier batch');
    assertUpgraded(readFileSync(new URL('../'+name,import.meta.url),'utf8'), minimum, name);
  }
});

// Batch 5 continues the original #6306 nonoverlapping inventory.
const batch5Expected = {
  ".github/workflows/daily-blog-publisher.yml": 1,
  ".github/workflows/powerhouse-assurance.yml": 1,
  ".github/workflows/powerhouse-autonomous-engineering-optimizer.yml": 1,
  ".github/workflows/powerhouse-closure-a-f.yml": 1,
  ".github/workflows/powerhouse-public-rls-regression-guard.yml": 1,
  ".github/workflows/powerhouse-quality-intelligence.yml": 9,
  ".github/workflows/powerhouse-security-operations-closure.yml": 1,
  ".github/workflows/security-operations-proof.yml": 2,
  ".github/workflows/social-publication-recovery.yml": 1,
  ".github/workflows/powerhouse-repository-janitor.yml": 2,
  ".github/workflows/pr-janitor.yml": 1,
  ".github/workflows/outcome-obligation-sweep.yml": 1
};
test('fifth batch upgrades the reviewed workflow inventory without overlapping previous batches',()=>{
  assert.equal(Object.keys(batch5Expected).length,12);
  assert.equal(Object.values(batch5Expected).reduce((a,b)=>a+b,0),22);
  for(const [name,minimum] of Object.entries(batch5Expected)) {
    assert.ok(!(name in expected) && !(name in batch2Expected) && !(name in batch3Expected) && !(name in batch4Expected), name + ': overlaps earlier batch');
    assertUpgraded(readFileSync(new URL('../'+name,import.meta.url),'utf8'), minimum, name);
  }
});

// Batch 6 continues the original #6306 nonoverlapping inventory.
const batch6Expected = {
  ".github/workflows/main-protection-observation.yml": 1,
  ".github/workflows/main-write-integrity-regression.yml": 1,
  ".github/workflows/main-write-integrity.yml": 1,
  ".github/workflows/powerhouse-delivery-hygiene.yml": 1,
  ".github/workflows/powerhouse-delivery-recovery-supervisor.yml": 2,
  ".github/workflows/powerhouse-obligation-terminalizer.yml": 1,
  ".github/workflows/powerhouse-skill-projection.yml": 1,
  ".github/workflows/production-release-readback.yml": 1,
  ".github/workflows/production-source-snapshot.yml": 1,
  ".github/workflows/repo-writer-candidate-shadow.yml": 1,
  ".github/workflows/repo-writer-cheap-canary.yml": 1,
  ".github/workflows/repo-writer-gate-dispatch.yml": 3
};
test('sixth batch upgrades the reviewed workflow inventory without overlapping previous batches',()=>{
  assert.equal(Object.keys(batch6Expected).length,12);
  assert.equal(Object.values(batch6Expected).reduce((a,b)=>a+b,0),15);
  for(const [name,minimum] of Object.entries(batch6Expected)) {
    assert.ok(!(name in expected) && !(name in batch2Expected) && !(name in batch3Expected) && !(name in batch4Expected) && !(name in batch5Expected), name + ': overlaps earlier batch');
    assertUpgraded(readFileSync(new URL('../'+name,import.meta.url),'utf8'), minimum, name);
  }
});

// Batch 7 preserves the current delivery state machine rather than copying the old full candidate.
const batch7Expected = {
  ".github/workflows/lane-automation.yml": 1,
  ".github/workflows/lane-backend.yml": 1,
  ".github/workflows/lane-portal.yml": 1,
  ".github/workflows/lane-website.yml": 5,
  ".github/workflows/repo-writer-parity-rollback.yml": 1,
  ".github/workflows/repository-hygiene.yml": 2,
  ".github/workflows/required-gate-watchdog.yml": 1,
  ".github/workflows/required-test.yml": 4,
  ".github/workflows/unified-brain-delivery.yml": 3,
  ".github/workflows/whole-brain-canonical-loop-v2.yml": 1,
  ".github/workflows/writer-certification-reconcile.yml": 1
};
test('seventh batch upgrades the reviewed workflow inventory without overlapping previous batches',()=>{
  assert.equal(Object.keys(batch7Expected).length,11);
  assert.equal(Object.values(batch7Expected).reduce((a,b)=>a+b,0),21);
  for(const [name,minimum] of Object.entries(batch7Expected)) {
    assert.ok(!(name in expected) && !(name in batch2Expected) && !(name in batch3Expected) && !(name in batch4Expected) && !(name in batch5Expected) && !(name in batch6Expected), name + ': overlaps earlier batch');
    assertUpgraded(readFileSync(new URL('../'+name,import.meta.url),'utf8'), minimum, name);
  }
});
test('dependency migration retains the current BG169 idempotent lease and admission resume mechanisms',()=>{
  const source=readFileSync(new URL('../.github/workflows/unified-brain-delivery.yml',import.meta.url),'utf8');
  for(const marker of ['BG169_WRITER_LEASE_ALREADY_CURRENT','BG169-ADMISSION-RESUME-v1','bg169_admission_attempt','admission-checkpoint','bg169_guard_rc','mergeable:pr.mergeable===true?true:(pr.mergeable===false?false:null)']) {
    assert.ok(source.includes(marker),'current BG169 recovery mechanism missing: '+marker);
  }
});
