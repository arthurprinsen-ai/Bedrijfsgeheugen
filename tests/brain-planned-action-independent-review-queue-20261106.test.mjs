import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPlannedActionEvidence } from '../brain/observability/planned-action-recall.mjs';
import { compileIndependentReviewQueue, verifyIndependentGithubAttestation, evaluateApprovedCanonicalReviews } from '../brain/observability/planned-action-review-queue.mjs';
import { runReadOnlyReviewAudit, trustedBrainReadConfig, readCanonicalReviewCorpus } from '../scripts/brain/planned-action-review-audit.mjs';
const SHA = '5f71b90ea09698f22a0407adeb285b3a59fd47ce';
const OBSERVED = '2026-11-06T22:31:20.000Z';
const NOW = '2026-11-06T23:00:00.000Z';
const key = 'local-test-hmac-only-not-a-real-provider-key-0123456789';

function decision(executionId,agentId,ruleIds=[],blocked=[]) {
  const item=buildPlannedActionEvidence({
    tenantId:'canonical',action:'An actual run step in original source '+executionId,
    result:{ok:blocked.length===0,matches:ruleIds.map(ruleId=>({ruleId})),unacknowledged:blocked.map(ruleId=>({ruleId}))},
    agentId,sourceRef:'github:run:42305308559',executionId,observedAt:OBSERVED,hmacKey:key,
  }).record;
  return {...item,sourceRevision:SHA};
}
const negative=decision('run-42305308559-attempt-1-test','production-release-readback');
const alsoNegative=decision('run-42305308687-attempt-1-test','main-write-integrity');
function reviewFor(origin,reviewerId='github:independent-reviewer'){
  return { tenantId:'canonical',type:'Verification',kind:'verification',
    id:'review:'+origin.id,observedAt:'2026-11-06T22:50:00.000Z',
    status:'REVIEWED',verified:true,
    payload:{contract:'PLANNED_ACTION_INDEPENDENT_REVIEW_V1',decisionRecordId:origin.id,
      expectedRuleIds:[],reviewerId,independent:true,
      evidenceRef:'https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/5515'}};
}
function githubFetch(origin,review,override={}) {
  const encoded=Buffer.from(JSON.stringify({
    contract:'PLANNED_ACTION_INDEPENDENT_REVIEW_V1',decisionRecordId:origin.id,
    expectedRuleIds:[],reviewerId:review.payload.reviewerId,sourceRef:origin.payload.sourceRef,
    actionHmacSha256:origin.payload.actionHmacSha256,sourceRevision:SHA,
    evidenceRef:review.payload.evidenceRef,
  })).toString('base64');
  const headSha='1234567890123456789012345678901234567890';
  const body={
    pulls:{ state:'closed',merged:true,base:{ref:'main'},head:{sha:headSha,repo:{full_name:'arthurprinsen-ai/Bedrijfsgeheugen'}},
      merge_commit_sha:'2222222222222222222222222222222222222222',user:{login:'author'}},
    reviews:[{user:{login:'independent-reviewer'},commit_id:headSha,state:'APPROVED',submitted_at:'2026-11-06T22:45:00Z'}],
    files:[{filename:'brain/independent-reviews/'+origin.id+'.json',status:'added'}],
    file:{type:'file',encoding:'base64',content:encoded},
    ...override,
  };
  const urls=[];
  return {urls, fetchImpl:async url=>{
    urls.push(url);
    let val=url.includes('/reviews?')?body.reviews:url.includes('/files?')?body.files
      :url.includes('/contents/')?body.file:body.pulls;
    return {ok:true,json:async()=>val};
  }};
}

test('real source records produce reviewable queue but never pretend to be independently reviewed',()=>{
  const result=compileIndependentReviewQueue([negative,alsoNegative],{now:NOW});
  assert.equal(result.counts.observed,2);
  assert.equal(result.counts.pending,2);
  assert.equal(result.counts.distinctAgents,2);
  assert.equal(result.counts.safeObserved,2);
  assert.equal(result.counts.blockedObserved,0);
  assert.equal(result.metrics.verdict,'NOT_MEASURED');
  assert.equal(result.metrics.metrics.recall,null);
  assert.equal(result.metrics.metrics.falseBlockRate,null);
  assert.equal(result.queue[0].sourceUrl,'https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/42305308559');
  assert.ok(!JSON.stringify(result).includes('An actual run step'),'raw plan never output to queue');
  assert.ok(result.queue[0].reviewerEvidencePath.startsWith('brain/independent-reviews/'));
});

test('missing/repeated/synthetic source rows are rejected from the actual corpus',()=>{
  const malformed={...negative,sourceRevision:null};
  const bad=compileIndependentReviewQueue([malformed,negative,negative,alsoNegative],{now:NOW});
  assert.equal(bad.counts.conflictingObservationIds,1);
  assert.equal(bad.counts.observed,1);
  assert.equal(bad.counts.invalidObservations,1);
});

test('self-declared BRAIN review cannot be counted without an actual provider-approved GitHub review', async()=>{
  const review=reviewFor(negative);
  const noToken=await verifyIndependentGithubAttestation(review,negative,{githubToken:''});
  assert.equal(noToken,false);
  const mocked=githubFetch(negative,review);
  assert.equal(await verifyIndependentGithubAttestation(review,negative,{githubToken:'FAKE-LOCAL-TOKEN',fetchImpl:mocked.fetchImpl}),true);
  assert.ok(mocked.urls.some(x=>x.includes('/reviews?')));
  const verdict=await evaluateApprovedCanonicalReviews([negative,review],{now:NOW,githubToken:'FAKE-LOCAL-TOKEN',fetchImpl:mocked.fetchImpl});
  assert.equal(verdict.independentAttestationsVerified,1);
  assert.equal(verdict.metrics.verdict,'INSUFFICIENT_EVIDENCE');
  assert.equal(verdict.metrics.metrics.recall,null);
  assert.equal(verdict.metrics.sample.reviewed,1);
  const wrongHead=githubFetch(negative,review,{reviews:[{user:{login:'independent-reviewer'},state:'APPROVED',commit_id:'0'.repeat(40),submitted_at:'2026-11-06T22:45:00Z'}]});
  assert.equal(await verifyIndependentGithubAttestation(review,negative,{githubToken:'FAKE',fetchImpl:wrongHead.fetchImpl}),false);
  const wrongSource=githubFetch(negative,review,{files:[]});
  assert.equal(await verifyIndependentGithubAttestation(review,negative,{githubToken:'FAKE',fetchImpl:wrongSource.fetchImpl}),false);
  const self=reviewFor(negative,'github:production-release-readback');
  assert.equal(await verifyIndependentGithubAttestation(self,negative,{githubToken:'FAKE',fetchImpl:mocked.fetchImpl}),false);
});

test('untrusted branch and unconfigured or foreign Supabase authority are rejected',()=>{
  const env={GITHUB_ACTIONS:'true',GITHUB_REF:'refs/pull/5515/merge',
    SUPABASE_URL:'https://real.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'fake-test-secret'};
  assert.throws(()=>trustedBrainReadConfig(env),/TRUSTED_MAIN_REQUIRED/);
  assert.throws(()=>trustedBrainReadConfig({...env,GITHUB_REF:'refs/heads/main',SUPABASE_URL:'http://real.supabase.co'}),/AUTH_UNAVAILABLE/);
  const config=trustedBrainReadConfig({...env,GITHUB_REF:'refs/heads/main'});
  assert.equal(config.origin,'https://real.supabase.co');
});

test('the ONLY runtime corpus source is original read-only BRAIN records, with bounded paging',async()=>{
  const calls=[];
  const fetchImpl=async(url,opts)=>{
    calls.push({url,method:opts.method||'GET'});
    const contract=new URL(url).searchParams.get('payload->>contract')?.slice(3);
    const rows=contract==='PLANNED_ACTION_GUARD_OBSERVATION_V1'
      ? [{tenant_id:'canonical',record_id:negative.id,record_type:'Evidence',record_kind:'evidence',
          observed_at:negative.observedAt,status:'OBSERVED',verified:false,source_revision:SHA,payload:negative.payload}]
      : [];
    return {ok:true,json:async()=>rows};
  };
  const config={origin:'https://example.supabase.co',key:'test-secret-only'};
  const rows=await readCanonicalReviewCorpus({config,fetchImpl,days:30,now:NOW});
  assert.equal(rows.length,1);
  assert.equal(rows[0].sourceRevision,SHA);
  assert.equal(calls.length,2);
  assert.ok(calls.every(x=>x.method==='GET'));
  assert.ok(calls.every(x=>x.url.includes('/rest/v1/brain_records?')));
  const output=await runReadOnlyReviewAudit({env:{SUPABASE_URL:config.origin,SUPABASE_SERVICE_ROLE_KEY:config.key},fetchImpl,now:NOW});
  assert.equal(output.publicStatus,'NOT_MEASURED');
  assert.equal(output.counts.pending,1);
  assert.equal(output.independentAttestationsVerified,0);
});

import { createCanonicalPlannedActionRecorder } from '../brain/observability/planned-action-live-recorder.mjs';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const PILOT_SKILL = '# Powerhouse Continuity\nRun the existing preflight before execution.\n';
const PILOT_RUN = '12345678999';
const PILOT_WORKFLOW = '.github/workflows/main-write-integrity.yml';
const PILOT_ENV = {
  GITHUB_ACTIONS:'true', GITHUB_REF:'refs/heads/main',
  GITHUB_REPOSITORY:'arthurprinsen-ai/Bedrijfsgeheugen',
  GITHUB_WORKFLOW_REF:'arthurprinsen-ai/Bedrijfsgeheugen/'+PILOT_WORKFLOW+'@refs/heads/main',
  GITHUB_SHA:SHA, GITHUB_RUN_ID:PILOT_RUN, GITHUB_RUN_ATTEMPT:'1',
  SUPABASE_URL:'https://example-project.supabase.co', SUPABASE_SERVICE_ROLE_KEY:'fake-local-role-only',
  POWERHOUSE_AGENT_ID:'main-write-integrity', POWERHOUSE_ACTION_RECALL_MODE:'required',
};
async function capturePilot({env=PILOT_ENV,missing=false,alter=false}={}) {
  const root=mkdtempSync(join(tmpdir(),'skillproof-'));
  const dir=join(root,'.agents','skills','powerhouse-continuity');
  mkdirSync(dir,{recursive:true});
  if(!missing)writeFileSync(join(dir,'SKILL.md'),PILOT_SKILL);
  let row;
  const calls=[];
  const fetchImpl=async(url,opts)=>{
    calls.push({url,method:opts.method||'GET'});
    if(opts.method==='POST') {
      const a=JSON.parse(opts.body);
      row={tenant_id:a.p_tenant_id,record_id:a.p_record_id,record_type:a.p_record_type,
        record_kind:a.p_record_kind,subject_id:a.p_subject_id,status:a.p_status,
        observed_at:a.p_observed_at,source_revision:a.p_source_revision,verified:a.p_verified,payload:a.p_payload};
      return {ok:true,json:async()=>[row]};
    }
    const result=structuredClone(row);
    if(alter && result.payload.skillObservation) result.payload.skillObservation.sourceRevision='0'.repeat(40);
    return {ok:true,json:async()=>[result]};
  };
  try {
    const recorder=createCanonicalPlannedActionRecorder({env,fetchImpl,repoRoot:root});
    await recorder.record({action:'Audit canonical main write integrity on protected branch',
      result:{ok:true,matches:[],unacknowledged:[]}});
    return {row,calls};
  } finally { rmSync(root,{recursive:true,force:true}); }
}
function pilotProvider({wrongSha=false,failedStep=false,wrongBytes=false,unavailable=false}={}) {
  const calls=[];
  const fetchImpl=async url=>{
    calls.push(url);
    if(unavailable)return {ok:false,status:403};
    const body=url.includes('/contents/')
      ? {type:'file',encoding:'base64',content:Buffer.from(wrongBytes?'other skill':PILOT_SKILL).toString('base64')}
      : url.includes('/jobs?')
      ? {total_count:1,jobs:[{name:'observe',run_id:Number(PILOT_RUN),run_attempt:1,head_sha:SHA,
        steps:[{name:'Observe genuine protected-main integrity action in canonical BRAIN',conclusion:failedStep?'failure':'success',status:'completed'}]}]}
      : {id:Number(PILOT_RUN),run_attempt:1,head_sha:wrongSha?'0'.repeat(40):SHA,
        head_branch:'main',event:'push',status:'completed',path:PILOT_WORKFLOW,
        repository:{full_name:PILOT_ENV.GITHUB_REPOSITORY}};
    return {ok:true,json:async()=>body};
  };
  return {calls,fetchImpl};
}

test('existing native integrity recorder reads real skill bytes before recording guard, with no second write or self-attestation',async()=>{
  const {row,calls}=await capturePilot();
  const o=row.payload.skillObservation;
  assert.equal(o.contract,'PLANNED_ACTION_SKILL_OBSERVATION_V1');
  assert.equal(o.state,'LOADED_GUARD_OBSERVED');
  assert.equal(o.sourceRevision,SHA);
  assert.equal(o.sourceRef,'github:run:'+PILOT_RUN);
  assert.equal(o.runId,'run-'+PILOT_RUN+'-attempt-1');
  assert.equal(o.agentId,'main-write-integrity');
  assert.equal(o.loaderReceipt.contentSha256,createHash('sha256').update(PILOT_SKILL).digest('hex'));
  assert.equal(o.loaderReceipt.loaderId,'trusted-skill-loader');
  assert.equal(o.evaluationState,'UNPROVEN');
  assert.equal(row.verified,false);
  assert.equal(calls.filter(x=>x.method==='POST').length,1);
  assert.equal(calls.filter(x=>x.method==='GET').length,1);
  assert.ok(!JSON.stringify(row).includes(PILOT_SKILL));
  assert.ok(!JSON.stringify(row).includes('Audit canonical main write integrity on protected branch'));
});
test('load failure is explicitly unproven, wrong workflow and arbitrary source override never receive a pilot receipt',async()=>{
  const {row}=await capturePilot({missing:true});
  assert.equal(row.payload.skillObservation.state,'LOAD_UNPROVEN');
  assert.equal(row.payload.skillObservation.evaluationState,'UNPROVEN');
  assert.equal((await capturePilot({env:{...PILOT_ENV,GITHUB_WORKFLOW_REF:'other/workflow'}})).row.payload.skillObservation,undefined);
  assert.equal((await capturePilot({env:{...PILOT_ENV,POWERHOUSE_ACTION_SOURCE_REF:'github:run:999'}})).row.payload.skillObservation,undefined);
  assert.equal((await capturePilot({env:{...PILOT_ENV,POWERHOUSE_AGENT_ID:'production-release-readback'}})).row.payload.skillObservation,undefined);
});
test('canonical readback rejects a tampered skill observation',async()=>{
  await assert.rejects(capturePilot({alter:true}),/PLANNED_ACTION_BRAIN_READBACK_MISMATCH/);
});
test('existing independently executed audit corroborates exact skill bytes and successful native guard step but never declares full skill evaluation',async()=>{
  const {row}=await capturePilot();
  const now=new Date(Date.parse(row.observed_at)+1000).toISOString();
  const provider=pilotProvider();
  const out=await evaluateApprovedCanonicalReviews([row],{now,githubToken:'fake-only',fetchImpl:provider.fetchImpl});
  assert.equal(out.skillPilot.observations,1);
  assert.equal(out.skillPilot.providerCorroborated,1);
  assert.equal(out.skillPilot.independentRuleReviews,0);
  assert.equal(out.skillPilot.endToEndEvaluation,'UNPROVEN');
  assert.equal(out.metrics.verdict,'NOT_MEASURED');
  assert.equal(provider.calls.length,3);
  assert.ok(provider.calls.some(x=>x.includes('/attempts/1/jobs?')));
  for(const opts of [{wrongSha:true},{failedStep:true},{wrongBytes:true},{unavailable:true}]){
    const p=pilotProvider(opts);
    const rejected=await evaluateApprovedCanonicalReviews([row],{now,githubToken:'fake-only',fetchImpl:p.fetchImpl});
    assert.equal(rejected.skillPilot.providerCorroborated,0);
    assert.equal(rejected.skillPilot.endToEndEvaluation,'UNPROVEN');
  }
  const bad=structuredClone(row);bad.payload.skillObservation.agentId='other-agent';
  const p=pilotProvider();
  const rejected=await evaluateApprovedCanonicalReviews([bad],{now,githubToken:'fake-only',fetchImpl:p.fetchImpl});
  assert.equal(rejected.skillPilot.providerCorroborated,0);
  assert.equal(p.calls.length,0);
});
test('duplicate native attempt fails closed; only two most recent distinct eligible attempts are checked',async()=>{
  const {row}=await capturePilot();
  const now=new Date(Date.parse(row.observed_at)+1000).toISOString();
  const duplicate=structuredClone(row);
  duplicate.payload.executionId=duplicate.payload.skillObservation.runId+'-'+'e'.repeat(20);
  duplicate.record_id='planned-action-decision:'+duplicate.payload.executionId;
  const p=pilotProvider({unavailable:true});
  const dup=await evaluateApprovedCanonicalReviews([row,duplicate],{now,githubToken:'fake-only',fetchImpl:p.fetchImpl});
  assert.equal(dup.skillPilot.duplicateNativeAttempts,1);
  assert.equal(dup.skillPilot.checked,0);
  assert.equal(p.calls.length,0);
  const next=[1,2].map(n=>{
    const cloned=structuredClone(row);
    const run=String(Number(PILOT_RUN)+n);
    const runId='run-'+run+'-attempt-1';
    cloned.payload.sourceRef=cloned.payload.skillObservation.sourceRef='github:run:'+run;
    cloned.payload.skillObservation.runId=cloned.payload.skillObservation.loaderReceipt.runId=runId;
    cloned.payload.executionId=runId+'-'+'d'.repeat(20);
    cloned.record_id='planned-action-decision:'+cloned.payload.executionId;
    return cloned;
  });
  const result=await evaluateApprovedCanonicalReviews([row,...next],{now,githubToken:'fake-only',fetchImpl:p.fetchImpl});
  assert.equal(result.skillPilot.observations,3);
  assert.equal(result.skillPilot.checked,2);
  assert.equal(result.skillPilot.providerCorroborated,0);
  assert.equal(p.calls.length,2);
});
