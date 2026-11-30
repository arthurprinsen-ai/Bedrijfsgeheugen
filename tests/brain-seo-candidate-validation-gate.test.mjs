import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

test('canonical replay executes the original locale contract and parsed metadata suite', {timeout:30_000},()=>{
  const result=spawnSync(process.execPath,['--test','tests/seo-order-locale-revenue-v1.test.mjs','tests/brain-seo-locale-metadata-parser.test.mjs'],{encoding:'utf8',timeout:25_000});
  assert.equal(result.error,undefined,result.error?.message);
  assert.equal(result.status,0,(result.stdout||'')+'\n'+(result.stderr||''));
});
