import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateFinalEpochCatchup,REQUIRED_FINAL_CHECKS} from '../tools/delivery/terminal-final-catchup-guard.mjs';
const base='d'.repeat(40),head='7'.repeat(40);
const checks=REQUIRED_FINAL_CHECKS.map((name,i)=>({name,head_sha:head,status:'completed',conclusion:'success',completed_at:new Date(1000+i).toISOString()}));
function fixture(overrides={}) {
  return {
    prNumber:6279,obligationId:'obligation-1',headSha:head,baseSha:base,activeRunCount:0,
    lease:{state:'TERMINAL_DELIVERY',owner:'powerhouse-terminal-delivery',head,obligation:'obligation-1',mainEpoch:base,driftRefreshes:2,finalCatchup:'NONE'},
    mainDiff:{status:'ahead',ahead_by:1,behind_by:0,merge_base_commit:{sha:base},files:[{filename:'tools/delivery/recovery-supervisor-owner.mjs'}]},
    candidateDiff:{status:'ahead',ahead_by:3,behind_by:0,merge_base_commit:{sha:base},files:[{filename:'netlify.toml'},{filename:'brain/learning/seo.json'}]},
    pathOverlap:[],contractOverlap:[],checkRuns:checks,...overrides
  };
}
test('allows one bounded final epoch catch-up for exact terminal owner with fully green checks',()=>{
 const r=evaluateFinalEpochCatchup(fixture());assert.equal(r.allowed,true);assert.equal(r.upstreamCommitCount,1);assert.equal(r.finalCatchupsAllowed,1);
});
test('rejects >2 upstream commits and non-ahead or behind candidate',()=>{
 assert.ok(evaluateFinalEpochCatchup(fixture({mainDiff:{...fixture().mainDiff,ahead_by:3}})).reasons.includes('MAIN_EPOCH_DELTA_NOT_BOUNDED_ONE_OR_TWO'));
 assert.ok(evaluateFinalEpochCatchup(fixture({candidateDiff:{...fixture().candidateDiff,behind_by:1}})).reasons.includes('CANDIDATE_DIFF_NOT_PROVEN'));
});
test('rejects path, rename-origin and shared contract overlap',()=>{
 const main={...fixture().mainDiff,files:[{filename:'supervisor.mjs',previous_filename:'netlify.toml'}]};
 assert.ok(evaluateFinalEpochCatchup(fixture({mainDiff:main})).reasons.includes('PATH_OVERLAP'));
 assert.ok(evaluateFinalEpochCatchup(fixture({contractOverlap:['redirect-contract']})).reasons.includes('CONTRACT_OVERLAP'));
});
test('rejects wrong PR, owner, lease, obligation, head, epoch, budget and used marker',()=>{
 const x=fixture();assert.ok(evaluateFinalEpochCatchup({...x,prNumber:6288}).reasons.includes('FINAL_CATCHUP_PR_NOT_AUTHORIZED'));
 assert.ok(evaluateFinalEpochCatchup({...x,lease:{...x.lease,owner:'other'}}).reasons.includes('LEASE_OWNER_MISMATCH'));
 assert.ok(evaluateFinalEpochCatchup({...x,lease:{...x.lease,finalCatchup:'USED'}}).reasons.includes('FINAL_CATCHUP_ALREADY_USED'));
 assert.ok(evaluateFinalEpochCatchup({...x,lease:{...x.lease,driftRefreshes:1}}).reasons.includes('NORMAL_DRIFT_BUDGET_NOT_EXHAUSTED_EXACTLY'));
 assert.ok(evaluateFinalEpochCatchup({...x,activeRunCount:1}).reasons.includes('ACTIVE_REQUIRED_OR_CODEQL_RUNS'));
 assert.ok(evaluateFinalEpochCatchup({...x,obligationId:'other'}).reasons.includes('LEASE_OBLIGATION_MISMATCH'));
 assert.ok(evaluateFinalEpochCatchup({...x,headSha:'8'.repeat(40)}).reasons.includes('LEASE_HEAD_MISMATCH'));
 assert.ok(evaluateFinalEpochCatchup({...x,baseSha:'e'.repeat(40)}).reasons.includes('LEASE_MAIN_EPOCH_MISMATCH'));
});
test('requires each exact-head Required, CodeQL, redirect, Netlify and browser check to be green',()=>{
 for(const name of REQUIRED_FINAL_CHECKS){const remaining=checks.filter(x=>x.name!==name);assert.ok(evaluateFinalEpochCatchup(fixture({checkRuns:remaining})).reasons.includes('REQUIRED_CHECK_NOT_GREEN:'+name),name);}
 const failed=checks.map(x=>x.name==='CodeQL javascript-typescript'?{...x,conclusion:'failure'}:x);
 assert.ok(evaluateFinalEpochCatchup(fixture({checkRuns:failed})).reasons.includes('REQUIRED_CHECK_NOT_GREEN:CodeQL javascript-typescript'));
});
test('supervisor preserves ordinary two-refresh limit and persists final catch-up USED before CAS',()=>{
 const w=readFileSync('.github/workflows/powerhouse-delivery-recovery-supervisor.yml','utf8');
 for(const s of ["MAX_MAIN_DRIFT_REFRESHES: '2'","terminal-final-catchup-guard.mjs","Writer-Lease-Final-Catchup: USED","FINAL_EPOCH_CATCHUP_APPROVED","FINAL_EPOCH_CATCHUP_MARKER_READBACK_FAILED","MAIN_SYNC_CONTRACT_OVERLAP"]) assert.ok(w.includes(s),s);
});
