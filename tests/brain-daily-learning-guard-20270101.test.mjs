import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
// Keep the exact synthetic SELECT-only fixture in the classified test path.
const fixture = String.raw`WITH origin AS (
  SELECT '00000000-0000-4000-8000-000000000001'::uuid AS event_id,
   'daily-compound-learning:2026-12-30'::text AS dedupe_key,
   'daily_compound_learning_cycle'::text AS event_type,'company-intelligence'::text AS subject_key,
   'actioned'::text AS state,'VERIFIED'::text AS data_quality,
   '2026-12-30 06:41:00+00'::timestamptz AS occurred_at,
   '2026-12-30 06:41:00+00'::timestamptz AS updated_at,
   jsonb_build_object('contract','powerhouse-daily-compound-learning-v1','run_date','2026-12-30',
    'executed_at',to_jsonb('2026-12-30 06:41:00+00'::timestamptz),
    'control',jsonb_build_object('forecast_resolution_debt',485),
    'outcome_capture',jsonb_build_object('inserted_outcomes',0),
    'forecast_resolution',jsonb_build_object('resolved_forecasts',0)) AS evidence
), variants(name,expected_source,expected_pass,expected_projection) AS (VALUES
 ('valid_zero',true,true,true),('valid_positive',true,false,true),
 ('missing_debt',false,false,false),('null_debt',false,false,false),
 ('string_zero',false,false,false),('negative_debt',false,false,false),
 ('fractional_debt',false,false,false),('object_debt',false,false,false),
 ('missing_capture',false,false,false),('wrong_resolver_type',false,false,false),
 ('wrong_event_type',false,false,false),('wrong_subject',false,false,false),
 ('wrong_state',false,false,false),('wrong_quality',false,false,false),
 ('wrong_dedupe',false,false,false),('wrong_contract',false,false,false),
 ('wrong_run_date',false,false,false),('wrong_exec_timestamp',false,false,false),
 ('future_source',false,false,false),('stale_source',false,false,false),
 ('absent_source',false,false,false),('zero_with_decimal',false,false,false)
), fixture AS (
 SELECT v.*, CASE WHEN name='absent_source' THEN NULL ELSE o.event_id END AS event_id,
  CASE WHEN name='wrong_dedupe' THEN 'other' ELSE o.dedupe_key END AS dedupe_key,
  CASE WHEN name='wrong_event_type' THEN 'other' ELSE o.event_type END AS event_type,
  CASE WHEN name='wrong_subject' THEN 'other' ELSE o.subject_key END AS subject_key,
  CASE WHEN name='wrong_state' THEN 'error' ELSE o.state END AS state,
  CASE WHEN name='wrong_quality' THEN 'UNKNOWN' ELSE o.data_quality END AS data_quality,
  CASE WHEN name='absent_source' THEN NULL ELSE o.occurred_at END AS occurred_at,
  CASE WHEN name='future_source' THEN o.occurred_at-interval '1 second'
       WHEN name='stale_source' THEN o.occurred_at+interval '48 hours 1 second'
       ELSE o.occurred_at+interval '1 hour' END AS p_now,
  CASE name
   WHEN 'valid_positive' THEN o.evidence
   WHEN 'missing_debt' THEN o.evidence #- '{control,forecast_resolution_debt}'
   WHEN 'null_debt' THEN jsonb_set(o.evidence,'{control,forecast_resolution_debt}','null'::jsonb)
   WHEN 'string_zero' THEN jsonb_set(o.evidence,'{control,forecast_resolution_debt}','"0"'::jsonb)
   WHEN 'negative_debt' THEN jsonb_set(o.evidence,'{control,forecast_resolution_debt}','-1'::jsonb)
   WHEN 'fractional_debt' THEN jsonb_set(o.evidence,'{control,forecast_resolution_debt}','0.5'::jsonb)
   WHEN 'object_debt' THEN jsonb_set(o.evidence,'{control,forecast_resolution_debt}','{}'::jsonb)
   WHEN 'missing_capture' THEN (o.evidence - 'outcome_capture')
   WHEN 'wrong_resolver_type' THEN jsonb_set(o.evidence,'{forecast_resolution}','[]'::jsonb)
   WHEN 'wrong_contract' THEN jsonb_set(o.evidence,'{contract}','"other"'::jsonb)
   WHEN 'wrong_run_date' THEN jsonb_set(o.evidence,'{run_date}','"2026-01-01"'::jsonb)
   WHEN 'wrong_exec_timestamp' THEN jsonb_set(o.evidence,'{executed_at}','"bad"'::jsonb)
   WHEN 'absent_source' THEN NULL
   WHEN 'zero_with_decimal' THEN jsonb_set(o.evidence,'{control,forecast_resolution_debt}','0.0'::jsonb)
   ELSE jsonb_set(o.evidence,'{control,forecast_resolution_debt}','0'::jsonb)
  END AS evidence
 FROM variants v CROSS JOIN origin o
), evaluated AS (
 SELECT v_daily.*,coalesce(
    v_daily.event_id IS NOT NULL
    AND v_daily.event_type='daily_compound_learning_cycle'
    AND v_daily.subject_key='company-intelligence'
    AND v_daily.state='actioned'
    AND v_daily.data_quality='VERIFIED'
    AND v_daily.occurred_at >= p_now-interval '48 hours'
    AND v_daily.occurred_at <= p_now
    AND v_daily.dedupe_key='daily-compound-learning:'||(v_daily.occurred_at AT TIME ZONE 'Europe/Amsterdam')::date::text
    AND v_daily.evidence->>'contract'='powerhouse-daily-compound-learning-v1'
    AND v_daily.evidence->>'run_date'=(v_daily.occurred_at AT TIME ZONE 'Europe/Amsterdam')::date::text
    AND v_daily.evidence->'executed_at'=to_jsonb(v_daily.occurred_at)
    AND jsonb_typeof(v_daily.evidence->'control')='object'
    AND jsonb_typeof(v_daily.evidence->'outcome_capture')='object'
    AND jsonb_typeof(v_daily.evidence->'forecast_resolution')='object'
    AND jsonb_typeof(v_daily.evidence#>'{control,forecast_resolution_debt}')='number'
    AND (v_daily.evidence#>>'{control,forecast_resolution_debt}') ~ '^(0|[1-9][0-9]*)$',
    false) AS source_valid
 FROM fixture v_daily
), decision AS (
 SELECT *,source_valid AND coalesce(evidence#>'{control,forecast_resolution_debt}'='0'::jsonb,false) AS guard_pass,
 CASE WHEN source_valid THEN occurred_at END AS projected_source_at
 FROM evaluated
)
SELECT name,source_valid,guard_pass,(projected_source_at IS NOT NULL) AS projected,
 source_valid=expected_source AND guard_pass=expected_pass AND (projected_source_at IS NOT NULL)=expected_projection AS passed
FROM decision ORDER BY name;

WITH origin AS (
  SELECT '00000000-0000-4000-8000-000000000001'::uuid AS event_id,
   'daily-compound-learning:2026-12-30'::text AS dedupe_key,
   'daily_compound_learning_cycle'::text AS event_type,'company-intelligence'::text AS subject_key,
   'actioned'::text AS state,'VERIFIED'::text AS data_quality,
   '2026-12-30 06:41:00+00'::timestamptz AS occurred_at,
   '2026-12-30 06:41:00+00'::timestamptz AS updated_at,
   jsonb_build_object('contract','powerhouse-daily-compound-learning-v1','run_date','2026-12-30',
    'executed_at',to_jsonb('2026-12-30 06:41:00+00'::timestamptz),
    'control',jsonb_build_object('forecast_resolution_debt',485),
    'outcome_capture',jsonb_build_object('inserted_outcomes',0),
    'forecast_resolution',jsonb_build_object('resolved_forecasts',0)) AS evidence
), variants(name,offset_interval,new_type,expected_selected,expected_pass) AS (VALUES
 ('newer_missing_debt',interval '1 minute','missing','new',false),
 ('newer_positive_debt',interval '1 minute','positive','new',false),
 ('newer_future',interval '3 hours','future','new',false),
 ('newer_zero_valid',interval '1 minute','zero','new',true)
), rows AS (
 SELECT v.name,v.expected_selected,v.expected_pass,'old'::text as selected,
 o.event_id,o.dedupe_key,o.event_type,o.subject_key,o.state,o.data_quality,o.occurred_at,o.updated_at,
 jsonb_set(o.evidence,'{control,forecast_resolution_debt}','0'::jsonb) AS evidence,
 o.occurred_at+interval '2 hours' AS p_now FROM variants v CROSS JOIN origin o
 UNION ALL
 SELECT v.name,v.expected_selected,v.expected_pass,'new'::text,
 o.event_id,o.dedupe_key,o.event_type,o.subject_key,o.state,o.data_quality,
 o.occurred_at+v.offset_interval,o.updated_at+v.offset_interval,
 jsonb_set(CASE v.new_type
    WHEN 'missing' THEN o.evidence #- '{control,forecast_resolution_debt}'
    WHEN 'positive' THEN o.evidence
    ELSE jsonb_set(o.evidence,'{control,forecast_resolution_debt}','0'::jsonb) END,
   '{executed_at}',to_jsonb(o.occurred_at+v.offset_interval)),
 o.occurred_at+interval '2 hours' FROM variants v CROSS JOIN origin o
), selected AS (
 SELECT DISTINCT ON (name) * FROM rows WHERE occurred_at>=p_now-interval '48 hours'
 ORDER BY name,occurred_at DESC,updated_at DESC,event_id DESC
), tested AS (
 SELECT *,coalesce(
    v_daily.event_id IS NOT NULL
    AND v_daily.event_type='daily_compound_learning_cycle'
    AND v_daily.subject_key='company-intelligence'
    AND v_daily.state='actioned'
    AND v_daily.data_quality='VERIFIED'
    AND v_daily.occurred_at >= p_now-interval '48 hours'
    AND v_daily.occurred_at <= p_now
    AND v_daily.dedupe_key='daily-compound-learning:'||(v_daily.occurred_at AT TIME ZONE 'Europe/Amsterdam')::date::text
    AND v_daily.evidence->>'contract'='powerhouse-daily-compound-learning-v1'
    AND v_daily.evidence->>'run_date'=(v_daily.occurred_at AT TIME ZONE 'Europe/Amsterdam')::date::text
    AND v_daily.evidence->'executed_at'=to_jsonb(v_daily.occurred_at)
    AND jsonb_typeof(v_daily.evidence->'control')='object'
    AND jsonb_typeof(v_daily.evidence->'outcome_capture')='object'
    AND jsonb_typeof(v_daily.evidence->'forecast_resolution')='object'
    AND jsonb_typeof(v_daily.evidence#>'{control,forecast_resolution_debt}')='number'
    AND (v_daily.evidence#>>'{control,forecast_resolution_debt}') ~ '^(0|[1-9][0-9]*)$',
    false) AS source_valid FROM selected v_daily
), decision AS (
 SELECT name,selected,expected_selected,expected_pass,
 source_valid AND coalesce(evidence#>'{control,forecast_resolution_debt}'='0'::jsonb,false) AS guard_pass FROM tested
)
SELECT name,selected,guard_pass,selected=expected_selected AND guard_pass=expected_pass AS passed FROM decision ORDER BY name;
`;
if (process.argv.includes('--fixture-sql')) {
  process.stdout.write(fixture);
} else {
  const dir = 'supabase/migrations';
  const names = fs.readdirSync(dir).filter(n => n.endsWith('_daily_learning_guard_evidence_v1.sql'));
  assert.equal(names.length, 1, 'exactly one original-owner guard migration');
  const sql = fs.readFileSync(`${dir}/${names[0]}`, 'utf8');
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
  test('explicit browser and PUBLIC execute revocation precedes the final private ACL guard', () => {
    const revoke = 'REVOKE EXECUTE ON FUNCTION public.powerhouse_refresh_regression_stage_evidence_v1(timestamp with time zone) FROM PUBLIC, anon, authenticated;';
    assert.ok(sql.includes(revoke));
    assert.ok(sql.indexOf(revoke) > sql.lastIndexOf('$function$;'));
    assert.ok(sql.indexOf(revoke) < sql.indexOf('DECLARE v_body text; v_private boolean;'));
    assert.doesNotMatch(sql,/POWERHOUSE_SECURITY_EXCEPTION: PUBLIC_INTENTIONAL/);
  });
  test('synthetic SQL contains negative and latest-selection regressions, no writes', () => {
    for(const name of ['missing_debt','string_zero','future_source','stale_source','absent_source','newer_missing_debt','newer_future','newer_zero_valid']) assert.ok(fixture.includes(name),name);
    assert.doesNotMatch(fixture,/\b(?:INSERT INTO|UPDATE\s+public\.|DELETE FROM|CREATE FUNCTION)\b/i);
  });

  test('synthetic SQL fixture stays byte-identical to the independently replayed fixture', () => {
    assert.equal(createHash('sha256').update(fixture).digest('hex'), 'cb99559dd5a5b81ffdadfb114e35072e73e41afb7f5de2819b4a2edbc9350020');
  });
}
