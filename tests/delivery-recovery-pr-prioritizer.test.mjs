import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {classifyRecovery,latestCriticalWorkflowRuns} from '../tools/delivery/predictive-controller.mjs';
import {rankRecoveryCandidates,mergeExactRecoveryHistory,evaluateMetadataAdmissionRetry} from '../tools/delivery/recovery-pr-prioritizer.mjs';
const A='a'.repeat(40),B='b'.repeat(40),C='c'.repeat(40);
const repo='arthurprinsen-ai/Bedrijfsgeheugen';
const now=Date.parse('2026-10-23T14:00:00Z');
function pr(number,{state='TERMINAL_DELIVERY',epoch=B,drift=0,head=A,fork=false,body=''}={}){
  return {number,state:'open',draft:false,updated_at:'2026-10-23T13:30:00Z',
    head:{sha:head,repo:{full_name:fork?'someone/fork':repo}},
    base:{repo:{full_name:repo}},
    body:['Writer-Lease-State: '+state,'Writer-Lease-Owner: owner-'+number,
      'Writer-Lease-Obligation: id-'+number,'Writer-Lease-Head: '+head,
      'Writer-Lease-Main-Epoch: '+epoch,'Writer-Lease-Drift-Refreshes: '+drift,
      'Base-SHA: '+epoch,body].join('\n')};
}
function run(number,{id=1,status='completed',conclusion='success',event='pull_request',head=A}={}){
  return {id,status,conclusion,event,head_sha:head,
    name:'Required test PR #'+number+' '+head,
    created_at:'2026-10-23T13:00:00Z',updated_at:'2026-10-23T13:02:00Z'};
}
const rank=(prs,runs=[])=>rankRecoveryCandidates({prs,requiredRuns:runs,repo,mainSha:C,now});
test('prioritizes only terminal-lease candidates and existing MAIN_SYNC',()=>{
  const prs=[pr(1,{state:'ACTIVE'}),pr(2),pr(3,{state:'MAIN_SYNC'}),pr(4,{epoch:C})];
  const before=structuredClone(prs),result=rank(prs);
  assert.deepEqual(result.ordered_prs.map(x=>x.number),[3,2,1,4]);
  assert.deepEqual(prs,before);
  assert.equal(result.safety.mutation_authority,false);
  assert.equal(result.safety.skip_required_or_codeql,false);
});
test('live exact-head Required run makes an idle PR higher priority',()=>{
  const result=rank([pr(15),pr(16)],[run(15,{status:'in_progress',conclusion:null})]);
  assert.deepEqual(result.ordered_prs.map(x=>x.number),[16,15]);
});
test('repeat same-head completed Required is diagnostic and cannot be skipped',()=>{
  const result=rank([pr(15)],[run(15),run(15,{id:2})]);
  assert.equal(result.potential_same_head_repeats,1);
  assert.equal(result.rankings[0].required_success_median_seconds,120);
  assert.equal(result.safety.can_claim_duplicate_runner_savings,false);
});
test('provider duplicate run ID cannot inflate apparent repeat waste',()=>{
  const result=rank([pr(15)],[run(15),run(15)]);
  assert.equal(result.potential_same_head_repeats,0);
});
test('fork, duplicate lease, exhausted drift and invalid head fail closed',()=>{
  const result=rank([pr(1,{fork:true}),pr(2,{body:'Writer-Lease-Obligation: duplicated'}),
    pr(3,{drift:2}),pr(4,{head:'invalid'}),pr(5)]);
  assert.equal(result.rankings[0].number,5);
  assert.ok(result.rankings.slice(1).every(x=>!x.lease_valid));
});
test('dispatch event and stale head do not prove same-head Required execution',()=>{
  const result=rank([pr(15)],[run(15,{event:'workflow_dispatch'}),run(15,{id:2,head:B})]);
  assert.equal(result.potential_same_head_repeats,0);
  assert.equal(result.rankings[0].required_success_median_seconds,null);
});
test('invalid snapshot or duplicate PR identity fails closed',()=>{
  assert.throws(()=>rank([pr(1),pr(1)]),/UNTRUSTED/);
  assert.throws(()=>rankRecoveryCandidates({prs:[],repo,mainSha:'bad'}),/UNTRUSTED/);
});
test('unrankable PRs preserve original default recovery order',()=>{
  assert.deepEqual(rank([pr(10,{state:'ACTIVE'}),pr(11,{state:'ACTIVE'})])
    .ordered_prs.map(p=>p.number),[10,11]);
});

test('MAIN_SYNC with the second bounded drift attempt still ranks for reconciliation',()=>{
  const x=rank([pr(10),pr(11,{state:'MAIN_SYNC',drift:2})]);
  assert.deepEqual(x.ordered_prs.map(p=>p.number),[11,10]);
  assert.equal(x.rankings[0].lease_valid,true);
  assert.equal(x.rankings[0].advisory_stage,'RECONCILE_EXISTING_MAIN_SYNC');
  assert.equal(x.safety.max_drift_refreshes,2);
  const excessive=rank([pr(11,{state:'MAIN_SYNC',drift:3}),pr(10)]);
  assert.equal(excessive.rankings.at(-1).lease_valid,false);
});
test('fresh exact-head Required success is advisory priority over old unobserved PR',()=>{
  const old={...pr(3120),updated_at:'2026-10-01T08:00:00Z'};
  const x=rank([old,pr(4789)],[run(4789),run(3120,{id:22,event:'workflow_dispatch'})]);
  assert.deepEqual(x.ordered_prs.map(p=>p.number),[4789,3120]);
  assert.equal(x.rankings[0].observed_completed_exact_head_required_success,true);
  assert.equal(x.rankings[1].observed_completed_exact_head_required_success,false);
  assert.equal(x.safety.skip_required_or_codeql,false);
});
test('unknown bounded Required evidence is not treated as failed; recent PRs get priority',()=>{
  const old={...pr(3120),updated_at:'2026-09-01T00:00:00Z'};
  const x=rank([old,pr(4789)],[]);
  assert.deepEqual(x.ordered_prs.map(p=>p.number),[4789,3120]);
  assert.equal(x.sample,'BOUNDED_GITHUB_REQUIRED_RUNS_NOT_FULL_CI_HISTORY');
  assert.ok(x.rankings.every(r=>r.observed_completed_exact_head_required_success===false));
});
test('an active exact-head Required check defers even after a previous successful run',()=>{
  const x=rank([pr(4789),pr(4798)],
    [run(4789),run(4789,{id:2,status:'queued',conclusion:null})]);
  assert.deepEqual(x.ordered_prs.map(p=>p.number),[4798,4789]);
  assert.equal(x.rankings[1].observed_active_required,true);
});

test('oldest valid terminal owner outranks a newer dependent even with one prior drift refresh',()=>{
  const oldest=pr(6279,{drift:1});oldest.created_at='2026-11-30T19:52:20Z';oldest.updated_at='2026-11-30T20:13:17Z';
  const newer=pr(6288,{drift:0});newer.created_at='2026-11-30T21:19:17Z';newer.updated_at='2026-12-01T06:40:19Z';
  const x=rank([newer,oldest]);
  assert.deepEqual(x.ordered_prs.map(p=>p.number),[6279,6288]);
  assert.equal(x.rankings[0].prior_drift_refreshes,1);
  assert.equal(x.rankings[0].lease_valid,true);
});
test('regulatory source observations do not enter terminal delivery recovery ordering',()=>{
  const regulatory=pr(6264);regulatory.created_at='2026-11-30T13:27:42Z';regulatory.body+='\nRegulatory-Candidate-Type: source-observation';
  const seo=pr(6279,{drift:1});seo.created_at='2026-11-30T19:52:20Z';
  const x=rank([regulatory,seo]);
  assert.deepEqual(x.ordered_prs.map(p=>p.number),[6279,6264]);
  assert.equal(x.rankings[1].advisory_stage,'UNCHANGED_OTHER_RECOVERY');
});

function dispatch(number=6370,head=A,overrides={}){
  return {id:49045706123,event:'workflow_dispatch',name:'Required test',display_title:'Required test PR #'+number+' '+head,
    path:'.github/workflows/required-test.yml',head_branch:'main',head_sha:C,status:'completed',conclusion:'failure',
    created_at:'2026-12-13T00:27:12Z',updated_at:'2026-12-13T00:27:48Z',...overrides};
}
function history(rows){return {workflow_runs:rows,total_count:rows.length};}
test('exact dispatched failure is visible even though workflow execution SHA is protected main',()=>{
  const native=[{id:2,name:'Required test',status:'completed',conclusion:'action_required',
    created_at:'2026-12-12T23:00:00Z',updated_at:'2026-12-12T23:01:00Z'}];
  const merged=mergeExactRecoveryHistory({nativeRuns:native,requiredHistory:history([dispatch()]),prNumber:6370,headSha:A});
  assert.equal(merged.length,2);
  assert.equal(latestCriticalWorkflowRuns(merged).required.id,49045706123);
  assert.equal(classifyRecovery({workflowRuns:merged,mergeable:true,behindBy:0}).state,'FAILED_GATE_RECOVERY');
});
test('foreign PR, different candidate head and non-dispatch titles cannot supply a recovery run',()=>{
  const rows=[dispatch(6299),dispatch(6370,B),dispatch(6370,A,{display_title:'Required test PR #6370 '+A+' extra'}),
    dispatch(6370,A,{event:'pull_request'})];
  assert.deepEqual(mergeExactRecoveryHistory({nativeRuns:[],requiredHistory:history(rows),prNumber:6370,headSha:A}),[]);
  for(const wrong of [{head_branch:'feature'},{path:'.github/workflows/other.yml'},{head_sha:'bad'}])
    assert.throws(()=>mergeExactRecoveryHistory({nativeRuns:[],requiredHistory:history([dispatch(6370,A,wrong)]),prNumber:6370,headSha:A}),/DISPATCH_IDENTITY_UNPROVEN/);
});
test('same provider identity is deduplicated and an active observation is retained on conflicting samples',()=>{
  const native=[{id:49045706123,name:'Required test',status:'in_progress',conclusion:null,created_at:'2026-12-13T00:27:12Z',updated_at:'2026-12-13T00:27:24Z'}];
  const merged=mergeExactRecoveryHistory({nativeRuns:native,requiredHistory:history([dispatch()]),prNumber:6370,headSha:A});
  assert.equal(merged.length,1);assert.equal(merged[0].status,'in_progress');
  assert.throws(()=>mergeExactRecoveryHistory({nativeRuns:[],requiredHistory:{workflow_runs:[dispatch()],total_count:0},prNumber:6370,headSha:A}),/HISTORY_UNPROVEN/);
});
function retry(overrides={}){
  return evaluateMetadataAdmissionRetry({headSha:A,baseSha:C,currentMainSha:C,mergeBaseSha:C,behindBy:0,
    leaseState:'TERMINAL_DELIVERY',leaseHead:A,leaseEpoch:C,admissionFailed:true,
    prUpdatedAt:'2026-12-13T00:27:08Z',requiredUpdatedAt:'2026-12-12T23:01:00Z',...overrides});
}
test('historical #6370 stale lease is not retried just because a PR was updated',()=>{
  const old='6d991c11df58f94a30a7d475153df4a733c047cc';
  const main='c39fda0f11140f9b170dfda2f162daaa29e83247';
  const head='51c2a216f3e644bccc2fa6f4af20a771c5dc1ae2';
  assert.deepEqual(retry({headSha:head,leaseHead:head,baseSha:old,leaseEpoch:old,currentMainSha:main,mergeBaseSha:old,behindBy:0}),
    {allowed:false,reason:'CURRENT_MAIN_EPOCH_UNPROVEN'});
  for(const change of [{behindBy:-1},{behindBy:1},{mergeBaseSha:''},{leaseEpoch:B},{baseSha:B},{mergeBaseSha:B}])
    assert.equal(retry(change).allowed,false);
});
test('current exact terminal owner may request one metadata retry; no stale or missing timestamp qualifies',()=>{
  assert.equal(retry().allowed,true);
  for(const change of [{leaseState:'MAIN_SYNC'},{leaseHead:B},{admissionFailed:false},{requiredUpdatedAt:'2026-12-13T00:27:08Z'},{prUpdatedAt:'bad'}])
    assert.equal(retry(change).allowed,false);
});
test('existing supervisor connects both guards without altering dispatch or protected merge authority',()=>{
  const workflow=fs.readFileSync('.github/workflows/powerhouse-delivery-recovery-supervisor.yml','utf8');
  assert.ok(workflow.includes('mergeExactRecoveryHistory'));
  assert.ok(workflow.includes('evaluateMetadataAdmissionRetry'));
  assert.ok(workflow.includes('EXACT_REQUIRED_RECOVERY_HISTORY_UNPROVEN'));
  assert.ok(workflow.includes('RECOVERY_PR_BUDGET'));
  assert.doesNotMatch(workflow,/gh pr merge|merge_pull_request|--admin/);
});
