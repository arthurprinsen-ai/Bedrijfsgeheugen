import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts', 'utf8');

test('a generated artifact writes an ok health row before the success response', () => {
  const okAt = src.indexOf("status:'ok',detail:`artifact-generated:");
  const successAt = src.indexOf('return json({ok:true,runDate,generated:true');
  assert.ok(okAt > 0, 'ok health row missing');
  assert.ok(okAt < successAt, 'ok row must precede the success response');
});

test('the failure path still writes a fout health row', () => {
  assert.ok(src.includes("onderdeel:'powerhouse-content-orchestrator',soort:'edge-function',status:'fout'"));
});

test('writing the ok row can never fail the run', () => {
  assert.ok(src.includes('ORCHESTRATOR_OK_HEALTH_WRITE_FAILED'));
});
