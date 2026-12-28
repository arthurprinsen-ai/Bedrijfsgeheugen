import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planLateInstagramProofRebootstrap as plan} from '../supabase/functions/_shared/instagram-late-proof-rebootstrap.mjs';

const read=n=>readFileSync(`supabase/functions/${n}/index.ts`,'utf8');
const orchestrator=read('powerhouse-content-orchestrator'),loop=read('powerhouse-content-loop');
const sha='e9df3e8ba452005e51921513e453323c72fb643f0974c1583c45656615acd342';
const fixture=()=>({
 decision:{channel:'instagram_company',state:'blocked',decision:'hold',delivery_ref:null,delivery_evidence:{capability_reason:'EXACT_FINAL_MEDIA_PROOF_REQUIRED'}},
 obligation:{external_id:null,evidence:{final_media_sha256:sha}},
 job:{status:'PROOF_VERIFIED',proof_manifest:{exact_final_media_proven:true,identity_gate_result:'PASS',final_media_sha256:sha,temporal_proof:{verified:true}}}
});
test('a video verified after midnight reopens the held decision',()=>{
 assert.deepEqual(plan(fixture()),{eligible:true,reason:'VERIFIED_MEDIA_ARRIVED_AFTER_DECISION'});
});
test('no proof, another file, or any possible earlier post keeps it closed',()=>{
 for(const [change,reason] of [
  [x=>{x.job.status='WAITING_PROOF';},'MEDIA_NOT_VERIFIED_YET'],
  [x=>{x.job.proof_manifest.temporal_proof.verified=false;},'MEDIA_NOT_VERIFIED_YET'],
  [x=>{x.obligation.evidence.final_media_sha256='0'.repeat(64);},'OBLIGATION_PROOF_NOT_BOUND'],
  [x=>{x.obligation.external_id='179';},'PROVIDER_EFFECT_POSSIBLE'],
  [x=>{x.capabilityConsumed=true;},'PROVIDER_EFFECT_POSSIBLE'],
  [x=>{x.decision.state='published';},'NOT_HELD_FOR_MEDIA_PROOF'],
  [x=>{x.decision.delivery_evidence.capability_reason='OTHER';},'NOT_HELD_FOR_MEDIA_PROOF']]){
  const x=fixture();change(x);assert.deepEqual(plan(x),{eligible:false,reason});
 }
 assert.equal(plan().eligible,false);
});
test('the hourly loop uses the plan to wake the original orchestrator',()=>{
 assert.match(loop,/retryableInstagramLateProof=arrival\.eligible/);
 assert.match(loop,/if \(requiredDecisionChannels[^\n]*\|\| retryableInstagramLateProof \|\|/);
});
test('every table that orchestrator and loop open is on their allowlist',()=>{
 for(const source of [orchestrator,loop]){
  const allowed=new Set([...source.match(/DIRECT_TABLES=new Set\(\[([\s\S]*?)\]\)/)[1].matchAll(/"([a-z0-9_]+)"/g)].map(m=>m[1]));
  const used=new Set([...source.matchAll(/\.from\(\s*'([a-z0-9_]+)'/g)].map(m=>m[1]));
  assert.deepEqual([...used].filter(t=>!allowed.has(t)),[]);
 }
});
test('Mira lineage is read-only and its date is compared as a calendar day',()=>{
 assert.match(orchestrator,/\['powerhouse_mira_problem_lineage_v1','powerhouse_instagram_media_jobs_v1'\]\.includes\(this\.table\)&&this\.op!=='select'\)throw/);
 assert.match(orchestrator,/table==='powerhouse_mira_problem_lineage_v1'\|\|table==='powerhouse_instagram_daily_winners_v1'\)&&row\.run_date instanceof Date/);
 assert.match(orchestrator,/'powerhouse_mira_problem_lineage_v1\.source_evidence'/);
});
