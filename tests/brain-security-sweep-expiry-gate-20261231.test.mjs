import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const original = readFileSync('supabase/migrations/20261226200000_security_sweep_repair_loop_v1.sql','utf8');
const candidate = readFileSync('supabase/migrations/20261231154500_security_sweep_expiry_gate_v1.sql','utf8');
const exact = source => {
  const match=source.match(/create or replace function public\.powerhouse_security_sweep_v1\([\s\S]*?\$fn\$;\n?/i);
  assert.ok(match, 'original sweep must exist exactly once');
  return match[0].trimEnd();
};
const oldFn=exact(original), newFn=exact(candidate);
const md5 = content => createHash('md5').update(content).digest('hex');
const originalHash = '214418d3e7336b0ef5bb794bc8b74ce5';
test('append-only migration refuses differing source lineage', ()=>{
  assert.equal(md5(oldFn.split('$fn$')[1]),originalHash);
  assert.match(candidate,/SECURITY_SWEEP_EXPIRY_SOURCE_DRIFT/);
  assert.ok(candidate.includes(originalHash));
  assert.ok(candidate.indexOf('SECURITY_SWEEP_EXPIRY_SOURCE_DRIFT')<candidate.indexOf('create or replace function'));
});
test('one current observation, including its expiry, with one timestamp for all controls', ()=>{
  assert.match(newFn,/v_control_now := clock_timestamp\(\);[\s\S]+?for k in/);
  assert.equal((newFn.match(/v_control_now := clock_timestamp\(\)/g)||[]).length,1);
  assert.match(newFn,/o\.observed_at, o\.expires_at, o\.evidence/);
  assert.match(newFn,/select m\.status, m\.observed_at, m\.expires_at, m\.evidence[\s\S]+?order by m\.observed_at desc limit 1/);
  assert.doesNotMatch(newFn,/where[^;]*m\.expires_at\s*>\s*v_control_now/);
});
test('rejects invalid or expired proof before interpreting status', ()=>{
  const guard = newFn.match(/if k\.observed_at is null or k\.observed_at > v_control_now[\s\S]+?if k\.status = 'FAIL'/)?.[0];
  assert.ok(guard);
  assert.match(guard,/k\.expires_at is null or k\.expires_at <= k\.observed_at or k\.status is null/);
  assert.match(guard,/v_gap := v_gap \+ 1;[\s\S]*?=NO_CURRENT_EVIDENCE/);
  assert.match(guard,/elsif k\.expires_at <= v_control_now or k\.observed_at < v_control_now - interval '36 hours' then\s+v_gap := v_gap \+ 1;[\s\S]+?=STALE/);
  assert.match(newFn,/v_open := v_still_open \+ v_gap \+ v_fail;\s+v_sweep_status := case when v_open > 0 then 'fout'/);
});
test('retains the original writer, catalogue repair, independent reread, and failure/learning authority', ()=>{
  const start='  -- Evidence of the GitHub and website side.';
  const stop='  v_open := v_still_open + v_gap + v_fail;';
  const oldStart=oldFn.indexOf(start), newStart=newFn.indexOf(start);
  assert.ok(oldStart>0 && newStart>0);
  assert.equal(newFn.slice(0,newStart).replace('  v_control_now timestamptz;\n',''),oldFn.slice(0,oldStart));
  assert.equal(newFn.slice(newFn.indexOf(stop)),oldFn.slice(oldFn.indexOf(stop)));
  assert.match(newFn,/security definer\nset search_path to 'pg_catalog', 'public'/i);
  assert.doesNotMatch(candidate,/cron\.schedule|\bgrant\s+execute|\brevoke\s+all/i);
});

test('reasserts the existing browser-role execution prohibition explicitly', ()=>{
  assert.match(candidate,/revoke execute on function public\.powerhouse_security_sweep_v1\(boolean\) from public, anon, authenticated;/i);
  assert.doesNotMatch(candidate,/\bgrant\s+execute/i);
});
