import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts', 'utf8');

test('the problem-signal ledger is on the orchestrator direct-table allowlist', () => {
  const allowlist = source.match(/const DIRECT_TABLES=new Set\((\[[^\n]*\])\)/);
  assert.ok(allowlist);
  assert.ok(JSON.parse(allowlist[1]).includes('powerhouse_mira_problem_signals_v1'));
});

test('the ledger read does not use gte, which the direct client scopes to measurement snapshots', () => {
  const at = source.indexOf(".from('powerhouse_mira_problem_signals_v1')");
  assert.ok(at > -1);
  const read = source.slice(at, at + 1400);
  assert.ok(!/\.gte\(/.test(read));
  assert.match(read, /observedFloor=Date\.now\(\)-75\*86400000/);
});

test('the ledger stays read-only in the orchestrator', () => {
  assert.ok(!/powerhouse_mira_problem_signals_v1'\)\s*\.(insert|update|upsert|delete)/.test(source));
});
