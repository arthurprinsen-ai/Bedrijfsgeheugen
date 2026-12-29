-- Parent #4198. Add exact-revision calibration debt classification to the existing
-- revenue health projection. No forecast/obligation mutation; do not lower any gate.
do $lineage_projection$
declare
  v_def text;
  r record;
begin
  perform set_config('search_path','public,pg_catalog',true);
  v_def:=pg_get_viewdef('public.powerhouse_revenue_flywheel_v1'::regclass,true);
  for r in select * from (values
    ($old$), calibration AS ($old$,
     $new$), forecast_debt_rows as materialized (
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
  from public.powerhouse_forecasts f
  left join public.revenue_learning_obligations o
    on o.tenant_id='canonical' and o.type='FORECAST_CALIBRATION'
    and o.obligation_id='forecast-calibration:'||f.forecast_id::text
  where f.horizon_end < (now() at time zone 'Europe/Amsterdam')::date
    and coalesce(f.status,'') <> 'invalidated'
    and not exists (
      select 1 from public.powerhouse_forecast_calibration c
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
), calibration AS ($new$),
    ($old$forecasts.due_uncalibrated_forecasts
   FROM opp,$old$,
     $new$forecasts.due_uncalibrated_forecasts,
    forecast_debt.evidence AS forecast_calibration_evidence
   FROM opp,$new$),
    ($old$calibration,
    experiments;$old$,
     $new$calibration,
    experiments,
    forecast_debt;$new$)
  ) p(old_text,new_text)
  loop
    if v_def is null or length(v_def)-length(replace(v_def,r.old_text,''))<>length(r.old_text) then
      raise exception 'FORECAST_LINEAGE_VIEW_ANCHOR_DRIFT';
    end if;
    v_def:=replace(v_def,r.old_text,r.new_text);
  end loop;
  execute 'create or replace view public.powerhouse_revenue_flywheel_v1 with (security_invoker=true) as '||v_def;

  v_def:=pg_get_functiondef('public.powerhouse_record_flywheel_health_v1()'::regprocedure);
  if v_def is null or length(v_def)-length(replace(v_def,$old$'calibration_count',calibration_count,$old$,''))<>length($old$'calibration_count',calibration_count,$old$) then
    raise exception 'FORECAST_LINEAGE_HEALTH_ANCHOR_DRIFT';
  end if;
  execute replace(v_def,$old$'calibration_count',calibration_count,$old$,$new$'calibration_count',calibration_count,
      'forecast_calibration_evidence',forecast_calibration_evidence,$new$);
end
$lineage_projection$;
revoke all on public.powerhouse_revenue_flywheel_v1 from public,anon,authenticated;
grant select on public.powerhouse_revenue_flywheel_v1 to service_role;
