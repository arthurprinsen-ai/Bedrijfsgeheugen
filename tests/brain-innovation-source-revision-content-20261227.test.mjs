import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateOriginalOwnerHandoff} from '../scripts/brain/innovation-original-owner-readback.mjs';
import {planOriginalAgentPreReviews} from '../scripts/brain/innovation-original-agent-pre-review.mjs';

const sql=readFileSync('supabase/migrations/20261227153000_innovation_source_revision_content_v1.sql','utf8');
const upsert=sql.slice(sql.indexOf('with source_candidates'),sql.indexOf('get diagnostics v_handoffs_changed'));
const repair=sql.slice(sql.indexOf('with pinned('));

const id='09687981-340d-4807-8f3a-089fc58bd7b0',sha='a'.repeat(64),key='quality-learning-v1:source-proof';
const reviewed='2026-10-10T03:02:00Z',touched='2026-12-22T05:34:47Z',now='2026-12-27T10:00:00Z';
const snapshot=()=>({
  candidates:[{candidate_id:id,source_key:key,owner_agent:'engineering',component_id:'c',
    created_at:'2026-10-10T03:02:00Z',status:'candidate',safety_class:'review_required',
    proposed_action:{kind:'followup'},rollback_plan:{required:true}}],
  obligations:[{business_entity:id,change_id:key,owner:'original-agent:engineering',
    state:'OPEN',payload_sha256:sha,evidence:{source_revision:reviewed}}],
  intakes:[{id:'ca50a66c-4f1b-4ec2-b630-487ba6ae5677',operation_type:'INNOVATION_INTAKE',
    capability_id:'agent:agent-integration-engineer',status:'PLANNED',
    correlation_id:'innovation-delivery:'+id,idempotency_key:'innovation-delivery:'+id+':'+sha.slice(0,16),
    payload_sha256:sha,change_id:key,version:3,remote_ref:null,evidence:{}}]
});
const plan=s=>planOriginalAgentPreReviews({snapshot:s,report:evaluateOriginalOwnerHandoff(s,{now}),observedAt:now});
const withReview=()=>{const s=snapshot();s.intakes[0].evidence.original_agent_pre_review=plan(s).work[0].review;return s;};

test('a moved revision on identical content is what stopped the daily run',()=>{
  const s=withReview();
  s.obligations[0].evidence.source_revision=touched;
  assert.throws(()=>plan(s),/PRIOR_REVIEW_CONFLICT/);
});

test('the kept revision makes the existing review valid without new work',()=>{
  const packet=plan(withReview());
  assert.equal(packet.work.length,0);
  assert.deepEqual(packet.held.map(x=>x.reason),['REVIEW_ALREADY_REGISTERED']);
});

test('changed content still fails closed, also on the kept revision',()=>{
  const s=withReview();
  s.candidates[0].proposed_action={kind:'something else'};
  assert.throws(()=>plan(s),/PRIOR_REVIEW_CONFLICT/);
});

test('the nightly writer compares content, not the row timestamp',()=>{
  for(const field of ['proposed_action','rollback_plan','safety_class','owner_agent'])
    assert.ok(upsert.includes(`'${field}',c.${field}`),field);
  const where=upsert.slice(upsert.lastIndexOf('where public.brain_obligations.state'));
  assert.match(where,/source_content_sha256'\s+is distinct from/);
  assert.doesNotMatch(where,/source_revision/);
  assert.doesNotMatch(upsert.slice(upsert.indexOf('do update set')),/payload_sha256\s*=|change_id\s*=/);
});

test('the repair only restores a pinned, reviewed revision on an open obligation',()=>{
  assert.match(repair,/join pinned p using \(content_sha256\)/);
  assert.match(repair,/reviewed_revision in \(b\.evidence->>'source_revision',b\.evidence->>'previous_source_revision'\)/);
  assert.match(repair,/state not in \('FULFILLED','CANCELLED','BREACHED'\)/);
  assert.doesNotMatch(repair,/set\s+state|update public\.brain_operations|consumer_ack/i);
});
