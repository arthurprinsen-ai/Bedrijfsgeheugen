// BG169 admission race recovery (#4198, evidence PR #6394 / run 48014485052 job 147301736788).
// A fresh exact-head `hygiene / admission` check was in_progress when the BG169 terminal
// guard read required checks; the guard treated pending as failure (exit 78) and the
// obligation left the BG169 lineage. Pending must wait durably and resume the same
// exact-head obligation; failure stays a hard block; nothing here may fabricate green.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync,chmodSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {
  evaluateTerminalMergeGuard,createBg169AdmissionCheckpoint,isPendingCheckConclusion,
  BG169_ADMISSION_EXIT_PENDING,BG169_ADMISSION_RESUME_CONTRACT
} from '../tools/delivery/github-delivery-state-machine.mjs';
import policy from '../config/powerhouse-delivery-hygiene-v1.json' with {type:'json'};

const A='a'.repeat(40),B='b'.repeat(40);
const body=`Obligation-ID: content-publication:2026-12-08:blog
Delivery-Lane: website
Candidate-Type: implementation
Base-SHA: ${A}
Supersedes: none

Writer-Lease-State: TERMINAL_DELIVERY
Writer-Lease-Owner: powerhouse-terminal-delivery
Writer-Lease-Scope: content-publication:2026-12-08:blog
Writer-Lease-Head: ${B}
Writer-Lease-Main-Epoch: ${A}
Writer-Lease-Obligation: content-publication:2026-12-08:blog
Writer-Lease-NonOwner-Action: DEFER
Writer-Lease-Release: AFTER_TERMINAL_CLOSURE`;
const REQUIRED=['test','hygiene / admission','CodeQL javascript-typescript'];
const guard=(checks,extra={})=>evaluateTerminalMergeGuard({body,policy,candidateNumber:6394,candidateHeadSha:B,validatedHeadSha:B,currentMainSha:A,behindBy:0,mergeable:true,requiredChecks:checks,openCandidates:[],...extra});

test('#6394 replay: in_progress exact-head admission is a durable wait, not a failure and not green',()=>{
  const r=guard([{name:'test',conclusion:'success'},{name:'hygiene / admission',conclusion:'in_progress'},{name:'CodeQL javascript-typescript',conclusion:'success'}]);
  assert.equal(r.ok,false);
  assert.equal(r.pending,true);
  assert.equal(r.state,'TERMINAL_MERGE_ADMISSION_PENDING');
  assert.equal(r.action,'WAIT_DURABLY_AND_RESUME_EXACT_HEAD');
  assert.deepEqual(r.pendingChecks,['hygiene / admission']);
  assert.deepEqual(r.failedChecks,[]);
  assert.equal(r.identity.key,`content-publication:2026-12-08:blog:${B}:${A}`);
  for(const v of ['queued','in_progress','pending','waiting','requested','missing','',null,undefined])assert.equal(isPendingCheckConclusion(v),true,String(v));
  for(const v of ['success','failure','cancelled','timed_out','action_required','startup_failure','stale','error'])assert.equal(isPendingCheckConclusion(v),false,v);
});

test('successful admission resumes the same exact-head obligation with every required gate green',()=>{
  const r=guard(REQUIRED.map(name=>({name,conclusion:'success'})));
  assert.equal(r.ok,true);
  assert.equal(r.pending,false);
  assert.equal(r.state,'TERMINAL_MERGE_ADMITTED');
  assert.equal(r.identity.candidate_head_sha,B);
  assert.equal(r.identity.main_epoch_sha,A);
});

test('failed Required or CodeQL, conflict, drift or successor are never converted into a wait',()=>{
  for(const checks of [
    [{name:'test',conclusion:'failure'},{name:'hygiene / admission',conclusion:'in_progress'}],
    [{name:'test',conclusion:'success'},{name:'CodeQL javascript-typescript',conclusion:'cancelled'}],
  ]){const r=guard(checks);assert.equal(r.pending,false);assert.equal(r.state,'BLOCKED_TERMINAL_MERGE');assert.match(r.reasons.join(','),/REQUIRED_CHECKS_NOT_GREEN/);}
  const pendingPlusBehind=guard([{name:'test',conclusion:'queued'}],{behindBy:1});
  assert.equal(pendingPlusBehind.pending,false);
  assert.ok(pendingPlusBehind.reasons.includes('BEHIND_MAIN'));
  assert.equal(guard([{name:'test',conclusion:'success'}],{mergeable:false}).pending,false);
  assert.equal(guard([{name:'test',conclusion:'success'}],{mergeable:null}).pending,true);
  assert.equal(guard([{name:'test',conclusion:'queued'}],{validatedHeadSha:'c'.repeat(40)}).pending,false);
  assert.equal(guard([{name:'test',conclusion:'queued'}],{openCandidates:[{number:6400,body}]}).pending,false);
  assert.equal(guard([]).pending,false,'empty required set stays a hard block');
});

test('durable checkpoint routes to the existing Janitor continuation and grants nothing',()=>{
  const r=guard([{name:'test',conclusion:'success'},{name:'hygiene / admission',conclusion:'missing'}],{mergeable:null});
  const cp=createBg169AdmissionCheckpoint({guard:r,prNumber:6394,attempts:24,runId:'48014485052',observedAt:'2026-12-08T07:56:56Z'});
  assert.equal(cp.contract,BG169_ADMISSION_RESUME_CONTRACT);
  assert.equal(cp.checkpoint,'POWERHOUSE-ASYNC-CHECKPOINT-v1');
  assert.equal(cp.idempotency_key,r.identity.key);
  assert.deepEqual(cp.open_gates,['hygiene / admission','mergeability']);
  assert.equal(cp.recovery_owner,'powerhouse-repository-janitor/backlog-promotion-continuation');
  assert.equal(cp.terminal_verified,false);
  assert.equal(cp.green,false);
  assert.equal(cp.side_effects_proven.merge,false);
  assert.throws(()=>createBg169AdmissionCheckpoint({guard:guard(REQUIRED.map(name=>({name,conclusion:'success'})))}),/REQUIRES_PENDING_GUARD/);
  assert.throws(()=>createBg169AdmissionCheckpoint({guard:guard([{name:'test',conclusion:'failure'}])}),/REQUIRES_PENDING_GUARD/);
  assert.equal(BG169_ADMISSION_EXIT_PENDING,75);
});

// ---- Workflow replay: run the ORIGINAL BG169 transport step against a stubbed provider.
const workflow=readFileSync('.github/workflows/unified-brain-delivery.yml','utf8');
const stepStart=workflow.indexOf('      - name: BG169 GitHub-native production transport');
const runStart=workflow.indexOf('        run: |\n',stepStart)+'        run: |\n'.length;
const runEnd=workflow.indexOf('      - name: Publish BG169 production evidence',runStart);
const script=workflow.slice(runStart,runEnd).split('\n').map(l=>l.startsWith('          ')?l.slice(10):l).join('\n');

function replay({pendingRounds,maxAttempts=5,mergeableNull=false,leaseCurrent=true}){
  const dir=mkdtempSync(join(tmpdir(),'bg169-admission-'));
  try{
    const bin=join(dir,'bin');mkdirSync(bin);mkdirSync(join(dir,'artifacts'));
    const pr={number:6394,state:'open',draft:false,mergeable:mergeableNull?null:true,body:leaseCurrent?body:body.split('\n\nWriter-Lease')[0],
      head:{sha:B,ref:'automation/powerhouse-blog-2026-12-08',repo:{full_name:'o/r'}},base:{ref:'main',sha:A}};
    writeFileSync(join(dir,'pr.json'),JSON.stringify(pr));
    writeFileSync(join(dir,'pr-leased.json'),JSON.stringify({...pr,body}));
    writeFileSync(join(dir,'compare.json'),JSON.stringify({behind_by:0,status:'ahead',base_commit:{sha:A},merge_base_commit:{sha:A}}));
    writeFileSync(join(dir,'branch.json'),JSON.stringify({protection:{required_status_checks:{checks:REQUIRED.map(context=>({context}))}}}));
    writeFileSync(join(dir,'calls'),'');
    writeFileSync(join(bin,'gh'),`#!/usr/bin/env bash
D="${dir}"
echo "$*" >> "$D/calls"
case "$*" in
  *"--method PATCH"*) cp "$D/pr-leased.json" "$D/pr.json"; echo '{}';;
  *"--method PUT"*) echo '{"merged":false,"message":"STUB_STOP_BEFORE_IRREVERSIBLE_MERGE"}';;
  *"--jq .allow_squash_merge"*) echo true;;
  *"/compare/"*) cat "$D/compare.json";;
  *"/check-runs"*) n=$(grep -c check-runs "$D/calls"); if [ "$n" -le ${pendingRounds} ]; then c='{"check_runs":[{"name":"test","status":"completed","conclusion":"success"},{"name":"hygiene / admission","status":"in_progress","conclusion":null},{"name":"CodeQL javascript-typescript","status":"completed","conclusion":"success"}]}'; else c='{"check_runs":[{"name":"test","status":"completed","conclusion":"success"},{"name":"hygiene / admission","status":"completed","conclusion":"success"},{"name":"CodeQL javascript-typescript","status":"completed","conclusion":"success"}]}'; fi; echo "$c";;
  *"/status"*) echo '{"statuses":[]}';;
  *"pulls?state=open"*) echo '[]';;
  *"branches/main"*) cat "$D/branch.json";;
  *"/pulls/6394"*) cat "$D/pr.json";;
  *) echo "UNSTUBBED:$*" >&2; exit 9;;
esac
`);
    writeFileSync(join(bin,'git'),`#!/usr/bin/env bash\ncase "$1" in fetch) exit 0;; rev-parse) echo ${A};; *) echo "UNSTUBBED_GIT:$*" >&2; exit 9;; esac\n`);
    writeFileSync(join(bin,'sleep'),'#!/usr/bin/env bash\nexit 0\n');
    for(const f of ['gh','git','sleep'])chmodSync(join(bin,f),0o755);
    const code=script.replaceAll('/tmp/bg169-',dir+'/bg169-').replaceAll('.artifacts/',dir+'/artifacts/').replace(/^\s*mkdir -p \.artifacts\s*$/m,'');
    const r=spawnSync('bash',['-c',code],{encoding:'utf8',env:{...process.env,PATH:bin+':'+process.env.PATH,PR_NUMBER:'6394',BASE_SHA:A,HEAD_SHA:B,CANDIDATE_BRANCH:'automation/powerhouse-blog-2026-12-08',TRACE_ID:'t',UNIFIED_RUN_ID:'1',GITHUB_REPOSITORY:'o/r',GITHUB_RUN_ID:'48014485052',BG169_ADMISSION_MAX_ATTEMPTS:String(maxAttempts),BG169_ADMISSION_INTERVAL_SECONDS:'0'}});
    const calls=readFileSync(join(dir,'calls'),'utf8');
    const cpPath=join(dir,'artifacts','bg169-admission-checkpoint.json');
    return {status:r.status,out:r.stdout+r.stderr,calls,checkpoint:existsSync(cpPath)?JSON.parse(readFileSync(cpPath,'utf8')):null};
  }finally{rmSync(dir,{recursive:true,force:true});}
}

test('workflow replay: pending admission waits, then resumes the same exact-head obligation to the protected merge call',()=>{
  const r=replay({pendingRounds:2});
  assert.match(r.out,/BG169_ADMISSION_PENDING_WAIT:attempt=1\/5/);
  assert.match(r.out,/BG169_ADMISSION_PENDING_WAIT:attempt=2\/5/);
  assert.match(r.out,/BG169_GITHUB_NATIVE_MERGE_REJECTED:STUB_STOP_BEFORE_IRREVERSIBLE_MERGE/,'resume reaches the existing exact-sha merge transport');
  assert.equal((r.calls.match(/--method PUT/g)||[]).length,1,'exactly one merge attempt, idempotent');
  assert.match(r.calls,new RegExp(`sha=${B}`));
  assert.equal((r.calls.match(/--method PATCH/g)||[]).length,0,'unchanged lease body is never re-PATCHed (no self-triggered admission)');
  assert.equal(r.checkpoint,null);
});

test('workflow replay: admission still pending after bounded wait writes a durable checkpoint and exits 75 without merge',()=>{
  const r=replay({pendingRounds:99,maxAttempts:3});
  assert.equal(r.status,75);
  assert.match(r.out,/BG169_ADMISSION_PENDING_DURABLE_CHECKPOINT/);
  assert.equal((r.calls.match(/--method PUT/g)||[]).length,0);
  assert.equal(r.checkpoint?.state,'BG169_ADMISSION_PENDING_DURABLE_WAIT');
  assert.equal(r.checkpoint?.candidate_head_sha,B);
  assert.equal(r.checkpoint?.main_epoch_sha,A);
  assert.equal(r.checkpoint?.wait_attempts,3);
  assert.equal(r.checkpoint?.green,false);
});

test('workflow replay: null mergeability waits instead of being misread as a merge conflict; missing lease is written once',()=>{
  const r=replay({pendingRounds:0,maxAttempts:2,mergeableNull:true,leaseCurrent:false});
  assert.equal(r.status,75);
  assert.deepEqual(r.checkpoint?.open_gates,['mergeability']);
  assert.equal((r.calls.match(/--method PATCH/g)||[]).length,1);
});

test('Required and CodeQL stay mandatory and the checkpoint is published for the existing reconciler',()=>{
  assert.match(workflow,/bg169-admission-checkpoint-\$\{\{ github\.run_id \}\}/);
  assert.doesNotMatch(workflow,/BG169_ADMISSION_MAX_ATTEMPTS:-0/);
  assert.match(workflow,/BG169_MAIN_EPOCH_DRIFT_DURING_ADMISSION_WAIT/);
  assert.match(workflow,/BG169_HEAD_SHA_DRIFT_DURING_ADMISSION_WAIT/);
  assert.match(workflow,/BG169_PR_NOT_OPEN_DURING_ADMISSION_WAIT/);
  const cont=readFileSync('tools/delivery/backlog-promotion-continuation.mjs','utf8');
  assert.match(cont,/const GATES=\['test','hygiene \/ admission','CodeQL javascript-typescript'\]/);
});

// PR #6402: enforce the unchanged trusted learning gate's entry-point contract.
// Execute the unchanged original delivery suites during the required canary mode.
test('security-sensitive BG169 learning has valid historical, shadow and canary entry points',async()=>{
  const {compileLearningEvaluationPlan,validateEvaluationContract}=await import('../scripts/brain/learning-canonicalization-gate.mjs');
  const record=JSON.parse(readFileSync('brain/learning/2026-12-11-bg169-admission-race-resume-v1.json','utf8'));
  const plan=compileLearningEvaluationPlan(record);
  assert.equal(plan.security_sensitive,true);
  assert.equal(plan.shadow_required,true);
  assert.equal(plan.canary_required,true);
  const contract=validateEvaluationContract(record,plan);
  assert.deepEqual(contract.required_modes,['historical_replay','shadow','canary']);
  assert.ok(contract.tests_by_mode.canary.includes('tests/brain-bg169-admission-race-resume-20261211.test.mjs'));
  assert.ok(record.tests.includes('tests/github-delivery-state-machine.test.mjs'));
  assert.ok(record.tests.includes('tests/github-delivery-state-machine-workflow.test.mjs'));
});
if(process.env.POWERHOUSE_LEARNING_EVAL_MODE==='CANARY'){
  await import('./github-delivery-state-machine.test.mjs');
  await import('./github-delivery-state-machine-workflow.test.mjs');
}
