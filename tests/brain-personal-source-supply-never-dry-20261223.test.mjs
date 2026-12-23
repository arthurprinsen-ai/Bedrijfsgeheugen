import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planMissingPersonalSourceRetry} from '../supabase/functions/_shared/held-personal-duplicate-rebootstrap.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sql=read('supabase/migrations/20261223110000_personal_source_supply_never_dry_v1.sql');
const loop=read('supabase/functions/powerhouse-content-loop/index.ts');

const runDate='2026-12-23',now='2026-12-23T10:30:00Z';
const decision=(o={})=>({channel:'linkedin_personal',decision:'hold',state:'blocked',delivery_ref:null,
  updated_at:'2026-12-23T07:09:16Z',delivery_evidence:{capability_reason:'PERSONAL_TRUTH_SOURCE_UNVERIFIED'},...o});
const obligation=(o={})=>({channel:'linkedin_personal',status:'PLANNED',external_id:null,evidence:{},...o});
const plan=(o={})=>planMissingPersonalSourceRetry({decision:decision(),obligation:obligation(),runDate,now,...o});

test('replay 23 December: a day held for a missing source is retried',()=>{
  assert.deepEqual(plan(),{eligible:true,reason:'MISSING_SOURCE_HOURLY_RETRY'});
});
test('retry is hourly and only for the current Amsterdam day',()=>{
  assert.equal(plan({decision:decision({updated_at:'2026-12-23T10:00:00Z'})}).reason,'RETRY_COOLDOWN');
  assert.equal(plan({decision:decision({updated_at:undefined})}).reason,'DECISION_TIMESTAMP_UNPROVEN');
  assert.equal(plan({now:'2026-12-23T23:30:00Z'}).reason,'NOT_CURRENT_DAY');
});
test('never retry after a possible send or for another block reason',()=>{
  for(const o of [
    {capabilityConsumed:true},
    {decision:decision({delivery_ref:'urn:li:share:1'})},
    {decision:decision({delivery_evidence:{capability_reason:'NO_AUTHORIZED_EXECUTOR'}})},
    {decision:decision({state:'published'})},
    {obligation:obligation({external_id:'urn:li:share:1'})},
    {obligation:obligation({status:'LIVE_PROVEN'})},
    {obligation:obligation({status:'FAILED'})},
    ...['possible_provider_side_effect','provider_create_success','provider_truth_verified','republish_forbidden']
      .map(k=>({obligation:obligation({evidence:{[k]:true}})})),
  ])assert.equal(plan(o).eligible,false,JSON.stringify(o));
});
test('loop reads updated_at and wakes the existing orchestrator',()=>{
  assert.match(loop,/select\('channel,state,decision,delivery_ref,delivery_evidence,updated_at'\)/);
  assert.match(loop,/retryableMissingPersonalSource=retry\.eligible/);
  assert.match(loop,/\|\| retryableMissingPersonalSource \|\|/);
});
test('an unused runner-up no longer locks its source or its topic',()=>{
  assert.match(sql,/a\.generation_evidence->>'recommendation_id' = r\.recommendation_id::text/);
  assert.match(sql,/r\.recommendation_id::text = ANY \(v_rejected\)/);
  assert.match(sql,/ORDER BY pick\.tier, pick\.total_score DESC/);
  assert.match(sql,/LIMIT 3\$b\$/);
});
test('selector change is guarded and supply is reported before it runs dry',()=>{
  assert.match(sql,/db51e77c13dcc9a45d45ddb84d38ba2d/);
  assert.match(sql,/no longer matches exactly once/);
  assert.match(sql,/powerhouse-personal-source-supply/);
  assert.match(sql,/REVOKE ALL .* FROM PUBLIC,anon,authenticated/);
});
