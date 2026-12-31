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
