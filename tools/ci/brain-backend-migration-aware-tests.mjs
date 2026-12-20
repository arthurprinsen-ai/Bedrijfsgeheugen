// Reuse the native Required Test source-admission driver. Historical lock
// assertions inspect only their actual provider-applied population. Candidate
// SQL stays present for all other tests and hosted preview. Never modify lock.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const HISTORICAL = Object.freeze([
  "tests/brain-commercial-applied-provider-lock-20261110.test.mjs",
  "tests/brain-cro-production-migration-lock-20261029.test.mjs",
  "tests/brain-linkedin-tags-lock-close-20261105.test.mjs",
  "tests/brain-migration-parity-report-20261220.test.mjs",
  "tests/brain-original-native-871-source-lock-20261115.test.mjs",
  "tests/brain-original-native-872-source-lock-20261115.test.mjs",
  "tests/brain-original-native-873-company-os-source-lock-20261115.test.mjs",
  "tests/brain-original-provider-841-source-lock-20261113.test.mjs",
  "tests/brain-original-provider-842-cancelled-learning-source-lock-20261113.test.mjs",
  "tests/brain-original-provider-843-terminal-proof-source-lock-20261113.test.mjs",
  "tests/brain-original-supabase-800-provider-migration-lock-20261104.test.mjs",
  "tests/brain-portal-connector-afas-provider-migration-parity-v1.test.mjs",
  "tests/brain-production-supabase-790-provider-source-parity-20261102.test.mjs",
  "tests/brain-provider-808-migration-lock-source-close-20261105.test.mjs",
  "tests/brain-provider-819-migration-lock-parity-20261110.test.mjs",
  "tests/brain-supabase-migration-lock-provider-20261029.test.mjs",
  "tests/brain-verified-provider-818-history-reconciliation-20261109.test.mjs",
  "tests/supabase-migration-history-integrity.test.mjs"
]);
export function partitionBackendTests(files) {
  const full = [...new Set(files)].sort();
  assert.ok(full.length > HISTORICAL.length, 'Backend test inventory incomplete');
  assert.ok(full.every(f => /^tests\/[a-z0-9._/-]+\.test\.mjs$/i.test(f) && !f.includes('..')), 'Invalid backend test path');
  for (const f of HISTORICAL) assert.ok(full.includes(f), 'Historical regression missing: '+f);
  const history = full.filter(f => HISTORICAL.includes(f));
  const candidate = full.filter(f => !HISTORICAL.includes(f));
  assert.equal(history.length + candidate.length, full.length);
  return {history, candidate};
}

export function runBackendTests(files, {env=process.env, git, run}={}) {
  const {history,candidate}=partitionBackendTests(files);
  git ||= (...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
  run ||= (args,runEnv)=> {
    const result=spawnSync(process.execPath,args,{env:runEnv,stdio:'inherit'});
    assert.equal(result.status,0,result.error?.message||'Backend regression failed');
  };
  const base=env.CANDIDATE_BASE_SHA||'';
  const head=env.CANDIDATE_HEAD_SHA||'';
  const pr=env.CANDIDATE_PR_NUMBER||'';
  if (base || head || pr) {
    assert.match(base,/^[a-f0-9]{40}$/,'Immutable base required');
    assert.match(head,/^[a-f0-9]{40}$/,'Immutable head required');
    assert.match(pr,/^[1-9]\d*$/,'Identified PR required');
    assert.ok(['pull_request','workflow_dispatch','merge_group'].includes(env.CANDIDATE_EVENT_NAME),'Protected candidate event required');
    assert.equal(git('rev-parse','HEAD'),head,'Candidate HEAD mismatch');
    assert.equal(git('merge-base',base,head),base,'Candidate base is not an ancestor');
  }
  const watched=['supabase/migrations','supabase/migration-history.lock.json'];
  const snapshot=()=>git('status','--porcelain','--untracked-files=all','--',...watched);
  assert.equal(snapshot(),'','Migration workspace dirty before test');
  run(['tools/ci/protected-supabase-pr-migration-tests.mjs',...history],env);
  assert.equal(snapshot(),'','Migration workspace not exactly restored after historical replay');
  run(['--test',...candidate],env);
  assert.equal(snapshot(),'','Migration workspace dirty after candidate tests');
  console.log(JSON.stringify({contract:'brain-backend-migration-aware-tests-v1',history_files:history.length,candidate_files:candidate.length,total_files:history.length+candidate.length,provider_applied_claim:false}));
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  runBackendTests(process.argv.slice(2));
}
