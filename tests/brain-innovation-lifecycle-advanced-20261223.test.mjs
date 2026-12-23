import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {evaluateOriginalOwnerHandoff,isAdvancedCandidate,countAdvancedCandidates,
  ADVANCED_CANDIDATE_STATUSES} from '../scripts/brain/innovation-original-owner-readback.mjs';
import {planOriginalOwnerDecisions} from '../scripts/brain/innovation-original-owner-decision.mjs';
import {planOriginalInnovationEvidence} from '../scripts/brain/innovation-original-evidence-reconciliation.mjs';
import {selectOriginalCodeCandidate} from '../scripts/brain/innovation-original-code-delivery.mjs';

const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const agent='agent:agent-integration-engineer';
const now='2026-12-23T12:00:00.000Z',revision='2026-10-29T12:40:00.000Z';
function row(n,{status='candidate',component='powerhouse-sales-cycle-truth'}={}){
  const id=`${n}a2b3c4d-abcd-4abc-8abc-123456789012`,sha=String(n).repeat(64);
  const c={candidate_id:id,component_id:component,source_key:'learning-'+n,owner_agent:'engineering',
    safety_class:'review_required',status,created_at:'2026-10-29T12:37:55.000Z',
    baseline:{observed:1},expected_impact:{target:0},
    proposed_action:{action:'Require a completed action with an execution time before an execution stage is written'},
    rollback_plan:{rollback:'protected source-only revert'}};
  const ob={business_entity:id,change_id:c.source_key,owner:'original-agent:engineering',state:'OPEN',
    payload_sha256:sha,evidence:{source_revision:revision}};
  const pre={original_owner:agent,source_revision:revision,source_sha256:sha,
    source_and_rollback_examined:true,consumer_ack_verified:false,external_side_effect:false,
    production_mutation_authorized:false,exact_source_action_digest:digest(c.proposed_action),
    exact_source_rollback_digest:digest(c.rollback_plan),fingerprint:'b'.repeat(64)};
  const op={id:`${n}fcc8bca-10c0-4e70-b19f-d85f551141a0`,operation_type:'INNOVATION_INTAKE',
    capability_id:agent,status:'PLANNED',remote_ref:null,version:5,payload_sha256:sha,change_id:c.source_key,
    correlation_id:'innovation-delivery:'+id,idempotency_key:'innovation-delivery:'+id+':'+sha.slice(0,16),
    evidence:{original_agent_pre_review:pre}};
  return {c,ob,op,sha};
}
const withDecision=r=>{r.op.evidence.original_owner_decision={source_revision:revision,source_sha256:r.sha,
  original_owner:agent,fingerprint:'c'.repeat(64),consumer_ack_verified:false,
  production_mutation_authorized:false,decision:'CONCRETE_PROTECTED_CHANGE_PROPOSAL_DUE'};return r;};
const snap=rows=>({candidates:rows.map(r=>r.c),obligations:rows.map(r=>r.ob),intakes:rows.map(r=>r.op)});
const decide=rows=>{const snapshot=snap(rows);
  return planOriginalOwnerDecisions({snapshot,report:evaluateOriginalOwnerHandoff(snapshot,{now}),observedAt:now});};
const reconcile=rows=>{const snapshot=snap(rows);
  return planOriginalInnovationEvidence({snapshot,report:evaluateOriginalOwnerHandoff(snapshot,{now}),qualityRows:[],observedAt:now});};

test('a candidate that is already being measured does not stop the others',()=>{
  const d=decide([row(1,{status:'measuring'}),row(2)]);
  assert.equal(d.work.length,1);
  assert.equal(d.work[0].decision.source_key,'learning-2');
  assert.deepEqual(d.held,[{reason:'CANDIDATE_LIFECYCLE_ADVANCED',status:'measuring'}]);
  const e=reconcile([withDecision(row(1,{status:'measuring'})),withDecision(row(2))]);
  assert.equal(e.work.length,1);
  assert.equal(e.held[0].reason,'CANDIDATE_LIFECYCLE_ADVANCED');
});
test('every later database status is held and never written, approved or called finished',()=>{
  for(const status of ADVANCED_CANDIDATE_STATUSES){
    assert.equal(isAdvancedCandidate({status}),true);
    assert.equal(decide([row(1,{status})]).work.length,0,status);
    const e=reconcile([withDecision(row(1,{status}))]);
    assert.equal(e.work.length,0,status);
    assert.equal(e.terminal_success,0);
    assert.equal(e.consumer_ack_verified,0);
  }
  assert.deepEqual(countAdvancedCandidates([{status:'measuring'},{status:'measuring'},{status:'candidate'}]),{measuring:2});
});
test('an unknown status still fails closed in every step',()=>{
  for(const status of ['done','MEASURING','',null,undefined]){
    const r=()=>{const x=withDecision(row(1));x.c.status=status;return x;};
    assert.throws(()=>decide([r()]),/POLICY_OR_ROLLBACK_NOT_PROVEN/);
    assert.throws(()=>reconcile([r()]),/SOURCE_OWNER_POLICY_OR_REVISION_DRIFT/);
  }
});
test('a later status is no way around identity, safety or rollback checks',()=>{
  const cases=[r=>{r.c.safety_class='auto';},r=>{r.c.rollback_plan=null;}];
  for(const change of cases){
    const a=withDecision(row(1,{status:'measuring'}));change(a);
    assert.throws(()=>decide([a]),/POLICY_OR_ROLLBACK_NOT_PROVEN/);
    assert.throws(()=>reconcile([a]),/SOURCE_OWNER_POLICY_OR_REVISION_DRIFT/);
  }
  const b=withDecision(row(1,{status:'measuring'}));
  b.op.evidence.original_owner_decision.source_sha256='f'.repeat(64);
  assert.throws(()=>reconcile([b]),/SOURCE_OWNER_POLICY_OR_REVISION_DRIFT/);
});
test('no second implementation is generated for a candidate past the build stage',()=>{
  const build=status=>{const r=withDecision(row(1,{status,component:'powerhouse-decision-cycle-evidence'}));
    const snapshot=snap([r]);
    return selectOriginalCodeCandidate({snapshot,report:evaluateOriginalOwnerHandoff(snapshot,{now})});};
  const held=build('measuring');
  assert.equal(held.held,1);
  assert.equal(held.eligible,0);
  assert.throws(()=>build('done'),/SOURCE_BINDING_INCOMPLETE/);
});
test('the mail quality source becomes guarded on its registered guard, never verified',()=>{
  const sql=readFileSync('supabase/migrations/20261223130000_commercial_copy_quality_source_guarded_v1.sql','utf8')
    .replace(/--.*$/gm,'');
  assert.match(sql,/set status = 'guarded'/);
  assert.doesNotMatch(sql,/status = 'verified'/);
  assert.match(sql,/where fingerprint = 'powerhouse-commercial-email-human-intent-leak-20261121-v1'\s+and status = 'guard_required'/);
  assert.match(sql,/'live_effect_verified', false/);
  assert.equal((sql.match(/\bupdate public\./g)||[]).length,1);
});
