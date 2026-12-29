with fixture_cases(id,scope,horizon_shift,forecast_status,obligation_status,due_shift,mode,has_calibration) as (
  values
    ('private-wait','company',-5,'expired','OPEN',2,'private',false),
    ('public-wait','market',-5,'expired','OPEN',2,'uncertain',false),
    ('due-now','market',-5,'expired','OPEN',-1,'uncertain',false),
    ('missing','person',-5,'expired',null::text,2,'missing',false),
    ('bad-revision','technology',-5,'expired','OPEN',2,'wrong-revision',false),
    ('bad-key','company',-5,'expired','OPEN',2,'wrong-key',false),
    ('closed-no-cal','market',-5,'expired','CLOSED',2,'uncertain',false),
    ('due-unknown','company',-5,'expired','OPEN',null::int,'private',false),
    ('no-evidence','company',-5,'expired','OPEN',2,'wrong-contract',false),
    ('no-attempt','market',-5,'expired','OPEN',2,'no-attempt',false),
    ('terminal-excluded','market',-40,'invalidated','CLOSED',2,'uncertain',false),
    ('calibrated-excluded','market',-5,'expired','CLOSED',2,'uncertain',true),
    ('horizon-today','market',0,'active','OPEN',2,'uncertain',false),
    ('future-horizon','market',2,'active','OPEN',2,'uncertain',false),
    ('older30','market',-35,'expired','OPEN',2,'uncertain',false)
), fixtures_forecasts as (
  select id as forecast_id,'key:'||id as forecast_key,scope,'example'::text as scope_key,
    'test-topic'::text as topic_key,'test-event'::text as predicted_event,'problem'::text as predicted_problem,
    'question'::text as predicted_question,'intent'::text as predicted_search_intent,
    0.45::numeric as probability,timestamptz '2026-10-17 12:31:45.123456+00' as created_at,
    (now() at time zone 'Europe/Amsterdam')::date + horizon_shift - 7 as horizon_start,
    (now() at time zone 'Europe/Amsterdam')::date + horizon_shift as horizon_end,
    (now() at time zone 'Europe/Amsterdam')::date + horizon_shift as expected_by,
    array['test-signal']::text[] as evidence_signal_ids,forecast_status as status
  from fixture_cases
), fixtures_obligations as (
  select 'canonical'::text as tenant_id,'FORECAST_CALIBRATION'::text as type,
    'forecast-calibration:'||f.forecast_id as obligation_id,c.obligation_status as status,
    now()+c.due_shift*interval '1 day' as due_at,
    jsonb_build_object('forecast_id',f.forecast_id,
      'forecast_key',case when mode='wrong-key' then 'other-key' else f.forecast_key end,
      'forecast_revision',case when mode='wrong-revision' then 'bad-revision' else
      md5(jsonb_build_array(f.forecast_id,f.forecast_key,f.scope,f.scope_key,f.topic_key,
      f.predicted_event,f.predicted_problem,f.predicted_question,f.predicted_search_intent,
      f.probability,(to_jsonb(f.created_at at time zone 'UTC')#>>'{}')||'+00:00',
      f.horizon_start,f.horizon_end,f.expected_by,f.evidence_signal_ids)::text) end)
      || case when mode in ('private','wrong-key','wrong-contract') then
        jsonb_build_object('private_review',jsonb_build_object('verdict','WAITING',
          'contract',case when mode='wrong-contract' then 'invalid-contract' else 'powerhouse-private-forecast-review-v1' end))
      when mode='uncertain' then jsonb_build_object('last_result','uncertain',
        'last_attempt_at','2026-12-29T12:00:00Z','requeue',jsonb_build_object('reason','fixture'))
      when mode='no-attempt' then jsonb_build_object('last_result','uncertain')
      else '{}'::jsonb end as payload
  from fixture_cases c join fixtures_forecasts f on f.forecast_id=c.id
  where c.obligation_status is not null
), fixtures_calibration as (
  select id as forecast_id from fixture_cases where has_calibration
),
forecast_debt_rows as materialized (
  select f.forecast_id, f.scope, f.horizon_end,
    o.obligation_id, o.status as obligation_status, o.due_at, o.payload,
    coalesce(
      o.payload->>'forecast_id'=f.forecast_id::text
      and o.payload->>'forecast_key'=f.forecast_key
      and o.payload->>'forecast_revision'=md5(jsonb_build_array(
        f.forecast_id,f.forecast_key,f.scope,f.scope_key,f.topic_key,
        f.predicted_event,f.predicted_problem,f.predicted_question,
        f.predicted_search_intent,f.probability,
        (to_jsonb(f.created_at at time zone 'UTC') #>> '{}') || '+00:00',
        f.horizon_start,f.horizon_end,f.expected_by,f.evidence_signal_ids
      )::text),false
    ) as exact_lineage
  from fixtures_forecasts f
  left join fixtures_obligations o
    on o.tenant_id='canonical' and o.type='FORECAST_CALIBRATION'
    and o.obligation_id='forecast-calibration:'||f.forecast_id::text
  where f.horizon_end < (now() at time zone 'Europe/Amsterdam')::date
    and coalesce(f.status,'') <> 'invalidated'
    and not exists (
      select 1 from fixtures_calibration c
      where c.forecast_id=f.forecast_id
    )
), forecast_debt_classified as (
  select *,
    case
      when obligation_id is null or not exact_lineage then 'LINEAGE_UNVERIFIED'
      when obligation_status is distinct from 'OPEN' then 'OBLIGATION_NOT_OPEN'
      when due_at is null then 'DEADLINE_UNKNOWN'
      when due_at<=now() then 'DEADLINE_DUE'
      when scope in ('company','person')
        and payload#>>'{private_review,verdict}'='WAITING'
        and payload#>>'{private_review,contract}'='powerhouse-private-forecast-review-v1'
        then 'PRIVATE_REVIEW_WAITING'
      when scope in ('segment','market','technology','regulation','behavior')
        and payload->>'last_result'='uncertain'
        and nullif(payload->>'last_attempt_at','') is not null
        then 'PUBLIC_REPORTED_UNCERTAIN'
      else 'NO_REVIEW_EVIDENCE'
    end as debt_class
  from forecast_debt_rows
), forecast_debt as (
  select jsonb_build_object(
    'contract','forecast-calibration-lineage-projection-v1',
    'horizon_uncalibrated',count(*),
    'exact_lineage',count(*) filter(where exact_lineage),
    'lineage_unverified',count(*) filter(where debt_class='LINEAGE_UNVERIFIED'),
    'obligation_not_open',count(*) filter(where debt_class='OBLIGATION_NOT_OPEN'),
    'deadline_unknown',count(*) filter(where debt_class='DEADLINE_UNKNOWN'),
    'deadline_due',count(*) filter(where debt_class='DEADLINE_DUE'),
    'private_review_waiting',count(*) filter(where debt_class='PRIVATE_REVIEW_WAITING'),
    'public_reported_uncertain',count(*) filter(where debt_class='PUBLIC_REPORTED_UNCERTAIN'),
    'no_review_evidence',count(*) filter(where debt_class='NO_REVIEW_EVIDENCE'),
    'requeue_marker_present',count(*) filter(where payload ? 'requeue'),
    'horizon_older_than_30_days',count(*) filter(where horizon_end < (now() at time zone 'Europe/Amsterdam')::date-30),
    'next_verified_deadline',min(due_at) filter(where exact_lineage and obligation_status='OPEN'),
    'promotion_permitted',false
  ) as evidence
  from forecast_debt_classified
)

select evidence, (select jsonb_object_agg(forecast_id,debt_class order by forecast_id) from forecast_debt_classified) as cases from forecast_debt;