import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {HISTORICAL,partitionBackendTests,runBackendTests} from '../tools/ci/brain-backend-migration-aware-tests.mjs';

const extra=['tests/brain-example-new-migration.test.mjs','tests/canonical-example.test.mjs'];
const inventory=[...HISTORICAL,...extra];
const env={CANDIDATE_BASE_SHA:'a'.repeat(40),CANDIDATE_HEAD_SHA:'b'.repeat(40),CANDIDATE_PR_NUMBER:'6260',CANDIDATE_EVENT_NAME:'workflow_dispatch'};
const git=(op,...args)=>op==='rev-parse'?env.CANDIDATE_HEAD_SHA:op==='merge-base'?env.CANDIDATE_BASE_SHA:'';
test('every existing backend test runs once in its intended population; historical import wrappers remain grouped',()=>{
  const {history,candidate}=partitionBackendTests([...inventory,...extra]);
  assert.deepEqual(history,[...HISTORICAL].sort());
  assert.deepEqual(candidate,extra);
  assert.ok(history.includes('tests/brain-migration-parity-report-20261220.test.mjs'));
  assert.ok(history.includes('tests/brain-provider-808-migration-lock-source-close-20261105.test.mjs'));
  assert.ok(history.includes('tests/supabase-migration-history-integrity.test.mjs'));
  assert.equal(new Set([...history,...candidate]).size,inventory.length);
  assert.throws(()=>partitionBackendTests(inventory.slice(1)),/Historical regression missing/);
  assert.throws(()=>partitionBackendTests([...inventory,'tests/../unsafe.test.mjs']),/Invalid backend test path/);
});
test('historical driver receives exact candidate identity, all proposed-source tests run after restoration',()=>{
  const calls=[];
  runBackendTests(inventory,{env,git,run:(args,e)=>calls.push({args,e})});
  assert.equal(calls.length,2);
  assert.deepEqual(calls[0],{args:['tools/ci/protected-supabase-pr-migration-tests.mjs',...HISTORICAL],e:env});
  assert.deepEqual(calls[1],{args:['--test',...extra],e:env});
});
test('identity drift, non-PR context and failed historical proof cannot silently proceed',()=>{
  let calls=0;
  const run=()=>{calls++};
  assert.throws(()=>runBackendTests(inventory,{env,git:(op)=>op==='rev-parse'?'c'.repeat(40):'',run}),/HEAD mismatch/);
  assert.throws(()=>runBackendTests(inventory,{env:{...env,CANDIDATE_PR_NUMBER:''},git,run}),/Identified PR required/);
  assert.throws(()=>runBackendTests(inventory,{env,git,run:()=>{throw new Error('historical failure')}}),/historical failure/);
  assert.equal(calls,0);
});
test('a dirty or unrestored migration workspace blocks full candidate tests',()=>{
  let checks=0,calls=0;
  assert.throws(()=>runBackendTests(inventory,{env,git:(op,...args)=>op==='status'?(++checks===1?'':' M supabase/migrations/f.sql'):git(op,...args),run:()=>{calls++}}),/not exactly restored/);
  assert.equal(calls,1);
});
test('BRAIN uses native source-admission driver without changing provider lock or hosted preview authority',()=>{
  const w=readFileSync(new URL('../.github/workflows/unified-brain-delivery.yml',import.meta.url),'utf8');
  assert.match(w,/local driver=tools\/ci\/brain-backend-migration-aware-tests\.mjs/);
  assert.match(w,/node "\$driver" tests\/canonical-\*\.test\.mjs/);
  assert.match(w,/CANDIDATE_BASE_SHA:/);
  assert.match(w,/CANDIDATE_HEAD_SHA:/);
  assert.match(w,/CANDIDATE_PR_NUMBER:/);
  assert.match(w,/node scripts\/brain\/test-all\.mjs/);
});

test('only a verified merged replay can load the missing dispatcher from its workflow revision',()=>{
  const workflow=readFileSync(new URL('../.github/workflows/unified-brain-delivery.yml',import.meta.url),'utf8');
  assert.match(workflow,/MERGED_CANDIDATE_READ_ONLY_VERIFIED[^\n]*\n\s*echo "merged_read_only=true" >> "\$GITHUB_OUTPUT"/);
  assert.match(workflow,/merged_read_only: \$\{\{ needs\.candidate-identity\.outputs\.merged_read_only \}\}/);
  assert.match(workflow,/MERGED_READ_ONLY: \$\{\{ needs\.plan\.outputs\.merged_read_only \}\}/);
  const script=workflow.match(/          backend_regressions\(\) \{\n[\s\S]*?\n          \}/)?.[0];
  assert.ok(script);
  const cwd=mkdtempSync(join(tmpdir(),'brain-replay-dispatcher-'));
  try {
    const run=(verified,workflowSha)=>spawnSync('bash',['-c',`
      git() { [[ "$*" == "show ${env.CANDIDATE_BASE_SHA}:tools/ci/brain-backend-migration-aware-tests.mjs" ]] && echo pinned-driver; }
      node() { [[ "$1" == "$RUNNER_TEMP/"* ]] && [[ "$(cat "$1")" == pinned-driver ]]; }
      ${script}
      backend_regressions
    `],{cwd,encoding:'utf8',env:{...process.env,RUNNER_TEMP:cwd,MERGED_READ_ONLY:verified,
      GITHUB_SHA:env.CANDIDATE_BASE_SHA,GITHUB_WORKFLOW_SHA:workflowSha}});
    assert.equal(run('true',env.CANDIDATE_BASE_SHA).status,0);
    assert.equal(run('false',env.CANDIDATE_BASE_SHA).status,1);
    assert.equal(run('true',env.CANDIDATE_HEAD_SHA).status,78);
  } finally {
    rmSync(cwd,{recursive:true,force:true});
  }
});
