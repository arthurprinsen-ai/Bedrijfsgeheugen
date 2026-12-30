import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSkillExecutionEvidence, summarizeAgentCoverage, sha256 } from '../tools/brain/agent-skill-execution-evidence.mjs';

const hash = sha256('pinned real skill text');
const manifest = { requiredSkills: [{ id: 'powerhouse-continuity', version: 'v1', contentSha256: hash }] };
const good = () => ({
  runId: 'run-123', agentId: 'growth-agent',
  loaderReceipts: [{ runId: 'run-123', agentId: 'growth-agent', skillId: 'powerhouse-continuity',
    version: 'v1', contentSha256: hash, loaded: true, loaderId: 'trusted-skill-loader', loadedAt: '2026-10-25T15:00:00Z' }],
  applications: [{ runId: 'run-123', agentId: 'growth-agent', skillId: 'powerhouse-continuity',
    assertions: [{ id: 'provider-readback', passed: true, evidenceRef: 'artifact/verified-readback' }] }],
  verifier: { runId: 'run-123', agentId: 'growth-agent', independent: true, passed: true,
    verifierId: 'separate-evaluation-gate', evidenceRef: 'artifact/evaluation-result' }
});
test('hash is stable', () => assert.match(hash, /^[0-9a-f]{64}$/));
test('complete run evidence is accepted as evidence, not proof of production', () =>
  assert.equal(validateSkillExecutionEvidence(good(), manifest).status, 'VERIFIED_EVIDENCE'));
test('missing skill load is not green', () => {
  const x = good(); x.loaderReceipts = [];
  assert.equal(validateSkillExecutionEvidence(x, manifest).status, 'UNPROVEN');
});
test('wrong skill content is not green', () => {
  const x = good(); x.loaderReceipts[0].contentSha256 = sha256('other');
  assert.equal(validateSkillExecutionEvidence(x, manifest).status, 'UNPROVEN');
});
test('claim without independently checked application is not green', () => {
  const x = good(); x.applications[0].assertions[0].passed = false;
  assert.equal(validateSkillExecutionEvidence(x, manifest).status, 'UNPROVEN');
});
test('agent cannot self verify', () => {
  const x = good(); x.verifier.verifierId = x.agentId;
  assert.equal(validateSkillExecutionEvidence(x, manifest).status, 'UNPROVEN');
});
test('new skills cannot self-activate', () => {
  const x = good(); x.innovation = { activationRequested: true, reviewApproved: false };
  assert.ok(validateSkillExecutionEvidence(x, manifest).errors.includes('INNOVATION_APPROVAL_REQUIRED'));
});
test('every run is required', () => {
  const x = good(), y = good(); y.runId = 'run-124';
  assert.equal(summarizeAgentCoverage([x,y], {'growth-agent':manifest}).status, 'UNPROVEN');
});
test('no runs is unknown, not green', () =>
  assert.equal(summarizeAgentCoverage([], {'growth-agent':manifest}).status, 'UNPROVEN'));

test('run-bound receipt cannot be reused for another execution', () => {
  const x = good(); x.runId = 'run-999';
  assert.equal(validateSkillExecutionEvidence(x, manifest).status, 'UNPROVEN');
});

test('known active roster cannot be green with only a subset observed', () => {
  const result = summarizeAgentCoverage([good()], { 'growth-agent': manifest, 'security-agent': manifest });
  assert.equal(result.status, 'UNPROVEN');
  assert.deepEqual(result.missingAgentIds, ['security-agent']);
});

test('one received run per expected agent reconciles the supplied roster, not production', () => {
  const x = good(), y = good();
  y.agentId = 'security-agent'; y.runId = 'run-124';
  y.loaderReceipts[0].agentId = y.agentId;
  y.applications[0].agentId = y.verifier.agentId = y.agentId;
  y.loaderReceipts[0].runId = y.applications[0].runId = y.verifier.runId = y.runId;
  const result = summarizeAgentCoverage([x,y], { 'growth-agent': manifest, 'security-agent': manifest });
  assert.equal(result.status, 'VERIFIED_EVIDENCE');
  assert.equal(result.verifiedRuns, 2);
  assert.deepEqual(result.missingAgentIds, []);
});

test('replayed agent/run receipts cannot inflate coverage', () => {
  const result = summarizeAgentCoverage([good(),good()], { 'growth-agent': manifest });
  assert.equal(result.status, 'UNPROVEN');
  assert.equal(result.verifiedRuns, 0);
  assert.ok(result.errors.includes('DUPLICATE_AGENT_RUN_IDENTITY'));
});

test('agent may neither issue its own loader receipt nor be evaluated by its loader', () => {
  const a = good(); a.loaderReceipts[0].loaderId = a.agentId;
  assert.equal(validateSkillExecutionEvidence(a, manifest).status, 'UNPROVEN');
  const b = good(); b.verifier.verifierId = b.loaderReceipts[0].loaderId;
  assert.equal(validateSkillExecutionEvidence(b, manifest).status, 'UNPROVEN');
});

test('application and evaluator must explicitly target this actor, not only the run ID', () => {
  const a = good(); a.applications[0].agentId = 'another-agent';
  assert.equal(validateSkillExecutionEvidence(a, manifest).status, 'UNPROVEN');
  const b = good(); delete b.verifier.agentId;
  assert.equal(validateSkillExecutionEvidence(b, manifest).status, 'UNPROVEN');
  const c = good(); c.verifier.agentId = 'another-agent';
  assert.equal(validateSkillExecutionEvidence(c, manifest).status, 'UNPROVEN');
});

test('unexpected actor cannot substitute for an unobserved roster member', () => {
  const r = summarizeAgentCoverage([good()], { 'security-agent':manifest });
  assert.equal(r.status, 'UNPROVEN');
  assert.deepEqual(r.missingAgentIds, ['security-agent']);
  assert.deepEqual(r.unexpectedAgentIds, ['growth-agent']);
  assert.equal(r.verifiedRuns, 0);
});

test('malformed entries and timestamps fail closed rather than throwing or turning green', () => {
  const a = good(); a.loaderReceipts.push(null);
  assert.equal(validateSkillExecutionEvidence(a, manifest).status, 'UNPROVEN');
  const b = good(); b.applications[0].assertions.push(null);
  assert.equal(validateSkillExecutionEvidence(b, manifest).status, 'UNPROVEN');
  const c = good(); c.loaderReceipts[0].loadedAt = 'not-a-timestamp';
  assert.equal(validateSkillExecutionEvidence(c, manifest).status, 'UNPROVEN');
  assert.equal(validateSkillExecutionEvidence(good(), { requiredSkills:[null] }).status, 'UNPROVEN');
  assert.equal(summarizeAgentCoverage(null, { 'growth-agent':manifest }).status, 'UNPROVEN');
});
