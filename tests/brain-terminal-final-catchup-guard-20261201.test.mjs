import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {evaluateFinalEpochCatchup,REQUIRED_FINAL_CHECKS} from '../tools/delivery/terminal-final-catchup-guard.mjs';
const base='d'.repeat(40),head='7'.repeat(40),epoch='2'.repeat(40),nextEpoch='3'.repeat(40);
const checks=REQUIRED_FINAL_CHECKS.map((name,i)=>({name,head_sha:head,status:'completed',conclusion:'success',completed_at:new Date(1000+i).toISOString()}));
function fixture(overrides={}) {
  return {
    prNumber:6279,obligationId:'obligation-1',headSha:head,baseSha:base,currentMainSha:epoch,activeRunCount:0,
    lease:{state:'TERMINAL_DELIVERY',owner:'powerhouse-terminal-delivery',head,obligation:'obligation-1',mainEpoch:base,driftRefreshes:2,finalCatchup:'NONE'},
    mainDiff:{status:'ahead',ahead_by:1,total_commits:1,commits:[{sha:epoch,parents:[{sha:base}]}],behind_by:0,merge_base_commit:{sha:base},files:[{filename:'tools/delivery/recovery-supervisor-owner.mjs'}]},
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

test('supervisor YAML literal blocks retain complete valid shell scripts',()=>{
  const lines=readFileSync('.github/workflows/powerhouse-delivery-recovery-supervisor.yml','utf8').split(/\r?\n/);
  const scripts=[];
  for(let i=0;i<lines.length;i++){
    const header=lines[i].match(/^(\s*)run:\s*\|[-+]?\s*$/);
    if(!header) continue;
    let first=i+1;
    while(first<lines.length&&!lines[first].trim()) first++;
    const indentation=lines[first]?.match(/^ */)[0].length;
    assert.ok(indentation>header[1].length,'Literal run block needs indented content');
    const content=[];
    for(let j=i+1;j<lines.length;j++){
      if(lines[j].trim()&&lines[j].match(/^ */)[0].length<indentation) break;
      content.push(lines[j].slice(indentation));
    }
    scripts.push({line:i+1,content:content.join('\n')+'\n'});
  }
  assert.ok(scripts.length>0,'Expected supervisor literal shell blocks');
  for(const script of scripts){
    const shell=spawnSync('bash',['-n'],{input:script.content,encoding:'utf8'});
    assert.equal(shell.status,0,`Supervisor run block at line ${script.line} must be complete shell after YAML indentation removal: ${shell.stderr || shell.error || ''}`);
  }
});


test('supervisor deduplicates native PR and exact-head workflow dispatches independently',()=>{
 const w=readFileSync('.github/workflows/powerhouse-delivery-recovery-supervisor.yml','utf8');
 assert.ok(w.includes('(.head_sha==$head and .event=="pull_request") or'));
 assert.ok(w.includes('(.head_sha==$head and .event=="workflow_dispatch") or'));
 assert.ok(w.includes('contains("PR #"+$pr+" "+$head)'));
});

test('accepts a later lease epoch only when the exact bounded protected main chain proves it',()=>{
 const x=fixture();
 const later={...x.lease,mainEpoch:epoch};
 assert.equal(evaluateFinalEpochCatchup({...x,lease:later}).allowed,true);
 const next={...x.mainDiff,ahead_by:2,total_commits:2,commits:[...x.mainDiff.commits,{sha:nextEpoch,parents:[{sha:epoch}]}]};
 assert.equal(evaluateFinalEpochCatchup({...x,lease:later,mainDiff:next,currentMainSha:nextEpoch}).allowed,true);
 const unknown={...later,mainEpoch:'9'.repeat(40)};
 assert.ok(evaluateFinalEpochCatchup({...x,lease:unknown}).reasons.includes('LEASE_MAIN_EPOCH_MISMATCH'));
 assert.ok(evaluateFinalEpochCatchup({...x,lease:later,mainDiff:{...x.mainDiff,commits:[]}}).reasons.includes('MAIN_EPOCH_CHAIN_UNPROVEN'));
 assert.ok(evaluateFinalEpochCatchup({...x,lease:later,mainDiff:{...x.mainDiff,commits:[{sha:epoch,parents:[{sha:'9'.repeat(40)}]}]}}).reasons.includes('MAIN_EPOCH_CHAIN_UNPROVEN'));
 assert.ok(evaluateFinalEpochCatchup({...x,lease:later,currentMainSha:nextEpoch}).reasons.includes('MAIN_EPOCH_CHAIN_UNPROVEN'));
});

test('supervisor transports large raw compare and check evidence via files and stdin, preserving fail-closed decisions',()=>{
 const w=readFileSync('.github/workflows/powerhouse-delivery-recovery-supervisor.yml','utf8');
 const lines=w.split('\n');
 const start=lines.findIndex(x=>x.includes('final_guard_input="$(jq -n'));
 const finish=lines.findIndex((x,i)=>i>start&&x.trim()==='then');
 assert.ok(start>=0&&finish>start);
 const fragment=lines.slice(start,finish).join('\n');
 assert.ok(!fragment.includes('FINAL_CATCHUP_INPUT='));
 const setup="set -euo pipefail\npayload=\"$(cat)\"\nmain_diff=\"$(jq -c .mainDiff <<<\"$payload\")\"\ncandidate_diff=\"$(jq -c .candidateDiff <<<\"$payload\")\"\nfinal_check_runs=\"$(jq -c '{check_runs:.checkRuns}' <<<\"$payload\")\"\nlease_state=\"$(jq -r .lease.state <<<\"$payload\")\"\nlease_owner=\"$(jq -r .lease.owner <<<\"$payload\")\"\nlease_head=\"$(jq -r .lease.head <<<\"$payload\")\"\nlease_obligation=\"$(jq -r .lease.obligation <<<\"$payload\")\"\nhead=\"$(jq -r .headSha <<<\"$payload\")\"\nbase=\"$(jq -r .baseSha <<<\"$payload\")\"\nrefresh_main_sha=\"$(jq -r .currentMainSha <<<\"$payload\")\"\nnumber=\"$(jq -r .prNumber <<<\"$payload\")\"\ndrift_count=\"$(jq -r .lease.driftRefreshes <<<\"$payload\")\"\nactive_delivery_runs=\"$(jq -r .activeRunCount <<<\"$payload\")\"\npath_overlap=\"\"\ncontract_overlap=\"$(jq -c .contractOverlap <<<\"$payload\")\"\nbody=\"$(jq -r '\"Obligation-ID: \"+.obligationId+\"\\nWriter-Lease-Main-Epoch: \"+.lease.mainEpoch+\"\\nWriter-Lease-Final-Catchup: \"+.lease.finalCatchup' <<<\"$payload\")\"";
 const run=x=>spawnSync('bash',['-c',setup+'\n'+fragment+'\nthen exit 0; else exit 1; fi'],{input:JSON.stringify(x),encoding:'utf8',maxBuffer:2*1024*1024});
 const x=fixture();x.mainDiff.files[0].patch='x'.repeat(280000);x.candidateDiff.files[0].patch='y'.repeat(140000);
 x.checkRuns=x.checkRuns.map(c=>({...c,output:{text:'z'.repeat(20000)}}));
 const ok=run(x);assert.equal(ok.status,0,ok.stderr||ok.stdout);assert.match(ok.stdout,/"allowed":true/);
 const bad=run({...x,lease:{...x.lease,finalCatchup:'USED'}});assert.equal(bad.status,1,bad.stderr||bad.stdout);assert.match(bad.stdout,/FINAL_CATCHUP_ALREADY_USED/);
 const third=run({...x,mainDiff:{...x.mainDiff,ahead_by:3}});assert.equal(third.status,1);assert.match(third.stdout,/MAIN_EPOCH_DELTA_NOT_BOUNDED_ONE_OR_TWO/);
});
