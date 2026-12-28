import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {selectCooledDownActionIds} from '../supabase/functions/_shared/composer-failure-cooldown.mjs';

const NOW = Date.parse('2026-12-28T08:00:00Z');
const at = (h) => new Date(NOW - h * 3600e3).toISOString();
const row = (id, h, passed = false) => ({action_id: id, passed, evaluated_at: at(h)});

test('three failed evaluations in 24h cool an action down', () => {
  const set = selectCooledDownActionIds([row('a', 1), row('a', 2), row('a', 3)], NOW);
  assert.deepEqual([...set], ['a']);
});
test('two failures, old failures and passed actions do not cool down', () => {
  const rows = [row('b', 1), row('b', 2), row('c', 30), row('c', 31), row('c', 32), row('d', 1), row('d', 2), row('d', 3), row('d', 4, true)];
  assert.equal(selectCooledDownActionIds(rows, NOW).size, 0);
});
test('malformed rows and future timestamps are ignored', () => {
  const rows = [{action_id: '', passed: false, evaluated_at: at(1)}, {action_id: 'e', passed: false, evaluated_at: 'x'}, {action_id: 'e', passed: false, evaluated_at: at(-5)}, null];
  assert.equal(selectCooledDownActionIds(rows, NOW).size, 0);
  assert.equal(selectCooledDownActionIds(undefined, NOW).size, 0);
});
test('composer uses the cooldown without touching the quality gate or explicit action ids', () => {
  const src = readFileSync(new URL('../supabase/functions/powerhouse-commercial-message-composer/index.ts', import.meta.url), 'utf8');
  assert.match(src, /composer-failure-cooldown\.mjs/);
  assert.match(src, /REPEATED_QUALITY_FAILURE_COOLDOWN/);
  assert.match(src, /actionIds\.length\s*\?\s*new Set|actionIds\.length===0/);
  assert.match(src, /model_generated:false/);
  assert.match(src, /const vals=\[checks\.source_specific_evidence_ok/);
});
