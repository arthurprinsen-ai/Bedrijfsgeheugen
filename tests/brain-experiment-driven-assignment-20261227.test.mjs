import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql=readFileSync('supabase/migrations/20261227200000_assignment_only_when_experiment_driven_v1.sql','utf8');
const previous=readFileSync('supabase/migrations/20260915194309_powerhouse_evidence_coverage_reconciliation_v1.sql','utf8');
const states=text=>[...text.slice(text.indexOf("then 'action_not_executed'"),text.indexOf('end as proof_state')).matchAll(/then '(\w+)'/g)].map(m=>m[1]);
const columns=text=>[...text.slice(text.indexOf('powerhouse_evidence_operating_health_v3 as'),text.indexOf('alter view public.powerhouse_evidence_operating_health_v3')).matchAll(/ as (\w+)[,;\n]/g)].map(m=>m[1]);

test('an experiment-driven action without assignment stays a gap and is judged first',()=>{
  const order=states(sql);
  assert.ok(order.indexOf('missing_assignment')<order.indexOf('not_experiment_driven'));
  assert.match(sql,/assignment_id is null and coalesce\(d\.experiment_driven,false\) then 'missing_assignment'/);
  for(const key of ["'experiment_key'","'assignment_id'","'experiment_assignment'","'action_id'","'source_action_dedupe_key'"]) assert.ok(sql.includes(key),key);
});

test('contact inside an experiment window counts for either arm, internal research does not',()=>{
  const window=sql.slice(sql.indexOf('g.subject_key=a.subject_key'),sql.indexOf('as experiment_driven'));
  assert.match(window,/channel is distinct from 'internal'/);
  assert.match(window,/between g\.assigned_at and g\.measurement_horizon_end/);
  assert.doesNotMatch(window,/assignment_arm/);
});

test('every earlier state still exists and a win without revenue is no longer masked',()=>{
  for(const state of states(previous)) assert.ok(states(sql).includes(state),state);
  const order=states(sql);
  assert.ok(order.indexOf('win_without_realized_revenue')<order.indexOf('not_experiment_driven'));
});

test('the health rule is unchanged, columns only grow and access stays closed',()=>{
  const rule="where proof_state in ('missing_assignment','missing_economics','win_without_realized_revenue')) then 'lineage_incomplete'";
  assert.ok(sql.includes(rule)&&previous.includes(rule));
  const before=columns(previous);
  assert.deepEqual(columns(sql).slice(0,before.length),before);
  assert.equal((sql.match(/security_invoker = true/g)||[]).length,2);
  assert.equal((sql.match(/from public, anon, authenticated/g)||[]).length,2);
  assert.doesNotMatch(sql,/\b(insert|update|delete)\b\s+(into|public|from)/i);
});
