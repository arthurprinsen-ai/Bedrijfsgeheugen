import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('foresight tests that expect a forecast pass a fixed observation date',()=>{
  const source=fs.readFileSync('portal-v2/tests/foresight-scenario-studio.test.mjs','utf8');
  const calls=source.match(/buildForesightStudioModel\((?:state|alien),\{[^}]*\}/g)??[];
  assert.ok(calls.length>0);
  for(const call of calls) assert.match(call,/asOf/);
});
