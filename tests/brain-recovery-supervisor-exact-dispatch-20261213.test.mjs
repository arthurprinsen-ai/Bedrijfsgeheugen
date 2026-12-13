import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {classifyRecovery,latestCriticalWorkflowRuns} from '../tools/delivery/predictive-controller.mjs';
import {mergeExactRecoveryHistory,evaluateMetadataAdmissionRetry} from '../tools/delivery/recovery-pr-prioritizer.mjs';
const A='a'.repeat(40),B='b'.repeat(40),C='c'.repeat(40);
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

test('original timestamp predicate remains a real first gate before the stricter epoch guard',()=>{
  const workflow=fs.readFileSync('.github/workflows/powerhouse-delivery-recovery-supervisor.yml','utf8');
  const section=workflow.slice(workflow.indexOf('FAILED_GATE_RECOVERY)'),workflow.indexOf('LONG_RUNNING_OBSERVE)'));
  const early=section.indexOf('[ "$pr_updated_epoch" -le "$required_updated_epoch" ]');
  const strict=section.indexOf('retry_guard="$(node');
  const dispatch=section.indexOf('if dispatch_required; then');
  assert.ok(early>=0&&strict>early&&dispatch>strict);
  assert.match(section,/required_updated_epoch" -le 0/);
  assert.match(section,/failed gate has no newer metadata-only correction; no automatic retry\./);
});

const nativeRepo='arthurprinsen-ai/Bedrijfsgeheugen';
const nativeFixtures=[
  {number:6416,id:48984924277,sha:'f6ff71dbe31eac909693900d636ae81d9b2393ee',branch:'brain/writer-certification-reconcile/48970256657-1',conclusion:'failure'},
  {number:6407,id:48808407106,sha:'33d52a56f0d94e8e202315201b035ceda942fa8b',branch:'automation/powerhouse-blog-2026-12-11',conclusion:'success'}
];
for(const f of nativeFixtures){
  const row=dispatch(f.number,f.sha,{id:f.id,head_branch:f.branch,head_sha:f.sha,
    name:'Required test PR #'+f.number+' '+f.sha,conclusion:f.conclusion,
    repository:{full_name:nativeRepo},head_repository:{full_name:nativeRepo}});
  const args={nativeRuns:[row],requiredHistory:history([row]),prNumber:f.number,
    headSha:f.sha,candidateBranch:f.branch,repo:nativeRepo};
  test('native candidate-branch dispatch exact identity '+f.number,()=>{
    const result=mergeExactRecoveryHistory(args);
    assert.equal(result.length,1);assert.equal(result[0].id,f.id);
    assert.equal(result[0].conclusion,f.conclusion);
  });
  test('candidate-branch dispatch rejects missing or mismatched native identity '+f.number,()=>{
    for(const override of [
      {nativeRuns:[]},{candidateBranch:'other'},
      {nativeRuns:[{...row,id:f.id+1}]},
      {nativeRuns:[{...row,head_sha:B}]},
      {nativeRuns:[{...row,head_branch:'other'}]},
      {nativeRuns:[{...row,display_title:'Required test PR #1 '+f.sha}]},
      {nativeRuns:[{...row,path:'.github/workflows/other.yml'}]},
      {nativeRuns:[{...row,head_repository:{full_name:'other/repo'}}]},
      {requiredHistory:history([{...row,head_repository:{full_name:'other/repo'}}])},
      {requiredHistory:history([row,row])}
    ])assert.throws(()=>mergeExactRecoveryHistory({...args,...override}),/DISPATCH_IDENTITY_UNPROVEN/);
  });
  test('candidate-branch active native observation wins over completed history '+f.number,()=>{
    assert.equal(mergeExactRecoveryHistory({...args,nativeRuns:[{...row,status:'in_progress',conclusion:null}]})[0].status,'in_progress');
  });
}
test('supervisor passes candidate branch, repo and native identity fields to recovery history',()=>{
  const workflow=fs.readFileSync('.github/workflows/powerhouse-delivery-recovery-supervisor.yml','utf8');
  assert.ok(workflow.includes('prNumber:Number(number),headSha:head,candidateBranch,repo'));
  assert.ok(workflow.includes('event,display_title,head_branch,head_sha,path,repository:'));
});
