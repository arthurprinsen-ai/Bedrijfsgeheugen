import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rebindAcceptedGrowthSource } from '../scripts/brain/innovation-growth-source-rebind.mjs';

const day = '2026-12-03';
const now = new Date(day + 'T20:00:00Z');
const owner = 'agent:agent-growth-market';
const oldRevision = 'a'.repeat(64);
const currentRevision = 'b'.repeat(64);
const decisionFingerprint = 'c'.repeat(64);
const operationId = 'c0000000-0000-0000-0000-000000000001';
const brainId = 'c0000000-0000-0000-0000-000000000002';
const eventId = 'c0000000-0000-0000-0000-000000000003';
const previousId = 'c0000000-0000-0000-0000-000000000004';
const stage = 'ORIGINAL_BRAIN_INPUT_ACCEPTED_WAIT_CRO_OUTCOME';
const taskKey = 'cro_current_source_measurement_followup_v1';

function fixture({ afterWrite, casStatus } = {}) {
  const operation = {
    id: operationId, version: 13, status: 'PLANNED', remote_ref: null, operation_type: 'INNOVATION_INTAKE',
    change_id: 'growth:cro-measurement-reconciliation:20261029', capability_id: owner,
    evidence: {
      original_owner_decision: { fingerprint: decisionFingerprint, decision: 'CRO_MEASUREMENT_AND_HOLDOUT_DESIGN_REQUIRED' },
      prior_review: { stable: true },
      [taskKey]: {
        original_cro_operation_id: operationId, original_owner: owner,
        original_decision_fingerprint: decisionFingerprint, tenant_id: 'bedrijfsgeheugen',
        status: 'EVIDENCE_ATTACHED_AWAIT_ORIGINAL_OWNER', latest_daily_obligation_id: previousId,
        latest_daily_source_revision: oldRevision, consumer_ack_verified: false,
        assignment_verified: false, customer_outcome_verified: false
      }
    }
  };
  const brain = {
    id: brainId, state: 'OPEN', business_period: day,
    evidence: {
      tenant_id: 'bedrijfsgeheugen', contract: 'original-daily-growth-source-one-loop-v1',
      stage, source_revision: currentRevision, source_count: 31,
      consumer_ack: {
        consumer: 'original powerhouse-content-orchestrator-140', accepted: true,
        consumed_revision: currentRevision, consumed_at: day + 'T18:05:25Z'
      }
    }
  };
  const heartbeat = {
    event_id: eventId, source: 'powerhouse-commercial-intelligence-heartbeat-v5',
    dedupe_key: 'commercial-intelligence-heartbeat:' + day, occurred_at: day + 'T18:09:00Z',
    evidence: {
      daily_source_brain_ack_verified: true, daily_source_current_raw_manifest_sha256: currentRevision,
      daily_source_current_source_count: 31, daily_source_brain_stage: stage
    }
  };
  const requests = [];
  let written;
  const response = body => ({ ok: true, json: async () => body });
  const fetchImpl = async (target, options) => {
    const { pathname, searchParams } = new URL(target);
    requests.push({ pathname, searchParams, options });
    if (pathname.endsWith('/brain_obligations')) return response([brain]);
    if (pathname.endsWith('/powerhouse_runtime_events')) return response([heartbeat]);
    if (pathname.endsWith('/rpc/brain_transition_operation')) {
      if (casStatus) return { ok: false, status: casStatus };
      const body = JSON.parse(options.body);
      assert.equal(body.p_operation_id, operationId);
      assert.equal(body.p_expected_version, 13);
      assert.equal(body.p_status, 'PLANNED');
      assert.equal(body.p_dispatch_generation, null);
      written = { ...operation, version: 14, evidence: body.p_evidence };
      afterWrite?.({ brain, written });
      return response({ id: written.id, version: written.version });
    }
    if (pathname.endsWith('/brain_operations')) return response([written]);
    throw Error('Unexpected request');
  };
  const run = () => rebindAcceptedGrowthSource({
    config: { origin: 'https://fixture.supabase.co', key: 'unused-fixture' }, operation, fetchImpl, now
  });
  return { operation, brain, heartbeat, requests, run };
}

test('rebinds the existing task with CAS and independent readback when the exact new source was accepted', async () => {
  const { operation, requests, run } = fixture();
  const result = await run();
  assert.equal(result.status, 'GROWTH_SOURCE_REBOUND_OWNER_ACK_DUE');
  assert.equal(result.operation.version, 14);
  assert.deepEqual(result.operation.evidence.prior_review, operation.evidence.prior_review);
  assert.deepEqual(result.operation.evidence.original_owner_decision, operation.evidence.original_owner_decision);
  assert.equal(result.operation.evidence[taskKey].latest_daily_obligation_id, brainId);
  assert.equal(result.operation.evidence[taskKey].latest_daily_source_revision, currentRevision);
  assert.equal(result.operation.evidence[taskKey].prior_source.source_revision, oldRevision);
  assert.equal(result.operation.evidence[taskKey].heartbeat_event_id, eventId);
  assert.equal(result.operation.evidence[taskKey].consumer_ack_verified, false);
  assert.equal(result.operation.evidence[taskKey].assignment_verified, false);
  assert.equal(result.operation.evidence[taskKey].customer_outcome_verified, false);
  assert.equal(requests.filter(r => r.options.method === 'POST').length, 1);
  assert.equal(requests.at(-1).searchParams.get('id'), 'eq.' + operationId);
});

test('wrong tenant, stale SHA, absent consumer ACK, changed count and earlier Heartbeat never write', async () => {
  const changes = [
    ({ brain }) => { brain.evidence.tenant_id = 'other'; },
    ({ heartbeat }) => { heartbeat.evidence.daily_source_current_raw_manifest_sha256 = oldRevision; },
    ({ brain }) => { delete brain.evidence.consumer_ack; },
    ({ heartbeat }) => { heartbeat.evidence.daily_source_current_source_count = 30; },
    ({ heartbeat }) => { heartbeat.occurred_at = day + 'T18:00:00Z'; }
  ];
  for (const change of changes) {
    const f = fixture();
    change(f);
    assert.equal((await f.run()).status, 'EXACT_GROWTH_SOURCE_ACK_DUE');
    assert.equal(f.requests.filter(r => r.options.method === 'POST').length, 0);
  }
});

test('an unchanged source or a task with owner proof does not get rewritten', async () => {
  const f = fixture();
  f.operation.evidence[taskKey].latest_daily_source_revision = currentRevision;
  f.operation.evidence[taskKey].latest_daily_obligation_id = brainId;
  assert.equal((await f.run()).status, 'GROWTH_SOURCE_ALREADY_LINKED');
  assert.equal(f.requests.filter(r => r.options.method === 'POST').length, 0);
  const completed = fixture();
  completed.operation.evidence[taskKey].consumer_ack_verified = true;
  assert.equal((await completed.run()).status, 'NO_ELIGIBLE_ORIGINAL_GROWTH_TASK');
  assert.equal(completed.requests.length, 0);
});

test('the original workflow entry point invokes the rebinding check before planning existing work', () => {
  const runner = readFileSync(new URL('../scripts/brain/innovation-original-delivery-continuity.mjs', import.meta.url), 'utf8');
  assert.match(runner, /const growthSource=await rebindAcceptedGrowthSource[\s\S]+const plans=planOriginalContinuity/);
  const workflow = readFileSync(new URL('../.github/workflows/powerhouse-daily-self-evolution.yml', import.meta.url), 'utf8');
  assert.match(workflow, /node scripts\/brain\/innovation-original-delivery-continuity\.mjs --reconcile/);
});

test('a concurrent operation edit is left to the original owner without a blind retry', async () => {
  const f = fixture({ casStatus: 409 });
  await assert.rejects(f.run(), /GROWTH_SOURCE_CAS_HTTP_409/);
  assert.equal(f.requests.filter(r => r.options.method === 'POST').length, 1);
});

test('a source change during the CAS is reported and never confirmed', async () => {
  const f = fixture({ afterWrite: ({ brain }) => { brain.evidence.source_revision = 'd'.repeat(64); } });
  await assert.rejects(f.run(), /GROWTH_SOURCE_CHANGED_DURING_REBIND/);
  assert.equal(f.requests.filter(r => r.options.method === 'POST').length, 1);
});
