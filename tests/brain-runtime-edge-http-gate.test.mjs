import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

test('existing backend lane invokes the pinned runtime replay', () => {
  const workflow=readFileSync('.github/workflows/lane-backend.yml','utf8');
  assert.match(workflow,/name: Verify Powerhouse Edge HTTP evidence binding[\s\S]*?run: bash tools\/ci\/verify-powerhouse-edge-http\.sh/);
  const script=readFileSync('tools/ci/verify-powerhouse-edge-http.sh','utf8');
  assert.match(script,/DENO_RUNTIME_INTEGRITY_MISMATCH/);
  assert.match(script,/--allow-net=127\.0\.0\.1/);
});
test('execute exact Deno typecheck and HTTP regression', {timeout: 120_000}, () => {
  const result=spawnSync('bash',['tools/ci/verify-powerhouse-edge-http.sh'],{encoding:'utf8',timeout:110_000,env:{PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR||'/tmp'}});
  assert.equal(result.error,undefined,result.error?.message);
  assert.equal(result.status,0,(result.stdout||'')+'\n'+(result.stderr||''));
});
