import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const dir = 'supabase/migrations';
const names = fs.readdirSync(dir).filter(n => n.endsWith('_daily_learning_guard_evidence_v1.sql'));
assert.equal(names.length, 1, 'exactly one original-owner guard migration');
const sql = fs.readFileSync(`${dir}/${names[0]}`, 'utf8');
const fixture = fs.readFileSync('tests/fixtures/daily-learning-guard-20270101.sql','utf8');
const daily = sql.slice(sql.indexOf('-- daily compound learning: only exact'),sql.indexOf('-- self improvement: evidence-backed'));
test('guard rejects missing or non-numeric debt without a default-zero cast', () => {
  assert.match(daily,/jsonb_typeof\(v_daily\.evidence#>'\{control,forecast_resolution_debt\}'\)='number'/);
  assert.match(daily,/forecast_resolution_debt\}'='0'::jsonb,false\)/);
  assert.doesNotMatch(daily,/::int\s*,\s*0|::int/);
  assert.match(daily,/v_pass := v_daily_source_valid AND/);
});
test('latest source selected before validation; identity, freshness and timestamp checked', () => {
  assert.match(daily,/ORDER BY e\.occurred_at DESC,e\.updated_at DESC,e\.event_id DESC LIMIT 1;/);
  assert.match(daily,/v_daily\.occurred_at <= p_now/);
  assert.match(daily,/v_daily\.occurred_at >= p_now-interval '48 hours'/);
  assert.match(daily,/v_daily\.evidence->'executed_at'=to_jsonb\(v_daily\.occurred_at\)/);
  assert.match(daily,/v_daily\.data_quality='VERIFIED'/);
});
test('missing source records failed guard, not fake outcome/learning', () => {
  assert.match(daily,/IF v_daily_source_valid THEN[\s\S]*ARRAY\['outcome','learning'\][\s\S]*v_daily\.occurred_at\);[\s\S]*END IF;/);
  assert.match(daily,/SOURCE_INVALID_OR_ABSENT/);
  assert.match(daily,/source_observed_at/);
  assert.match(daily,/guard_evaluated_at/);
});
test('exact body pre/post checks and original private function authority', () => {
  assert.match(sql,/bcbd3f1ae8f7aeb54f88398517102529/);
  assert.match(sql,/47c507550028342b6c0a649fdb74b8e8/);
  assert.match(sql,/NOT pg_catalog\.has_function_privilege\('anon',p\.oid,'EXECUTE'\)/);
  assert.match(sql,/NOT pg_catalog\.has_function_privilege\('authenticated',p\.oid,'EXECUTE'\)/);
  assert.match(sql,/pg_catalog\.has_function_privilege\('service_role',p\.oid,'EXECUTE'\)/);
  assert.doesNotMatch(sql,/CREATE\s+(?:TABLE|SCHEMA|TRIGGER)|cron\.schedule|GRANT\s+EXECUTE/i);
});
test('synthetic SQL contains negative and latest-selection regressions, no writes', () => {
  for(const name of ['missing_debt','string_zero','future_source','stale_source','absent_source','newer_missing_debt','newer_future','newer_zero_valid']) assert.ok(fixture.includes(name),name);
  assert.doesNotMatch(fixture,/\b(?:INSERT INTO|UPDATE\s+public\.|DELETE FROM|CREATE FUNCTION)\b/i);
});
