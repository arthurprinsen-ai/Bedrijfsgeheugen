-- Parent #4198. Measured 2 January 2027: 126 of 186 judged forecasts carried a verdict that
-- the current evidence rules refuse. 85 misses were silence, 41 hits rested on an event from
-- before the forecast or on fewer than two sources. They kept steering hit rate and calibration.

-- 1. One rule for an admissible verdict. Null means admissible.
create or replace function public.powerhouse_calibration_fault_v1(
  p_outcome integer, p_event_at timestamptz, p_evidence jsonb, p_created_at timestamptz, p_horizon_end date)
returns text
language sql
stable
set search_path = pg_catalog, public
as $$
  select case
    when p_outcome is null then null
    -- A miss needs an observed refusal or a settled decision. Silence is never a miss.
    when p_outcome=0
      and not (jsonb_typeof(p_evidence->'refusal_outcome_ids') is not distinct from 'array'
        and p_evidence->'refusal_outcome_ids'<>'[]'::jsonb)
      and nullif(p_evidence->>'canonical_brain_record_id','') is null then 'MISS_WITHOUT_OBSERVED_REFUSAL'
    when p_outcome=1 and p_evidence->>'contract'='predictive-first-mover-intelligence-v1' then case
      when p_event_at is null then 'HIT_WITHOUT_EVENT_DATE'
      when p_event_at<p_created_at then 'EVENT_BEFORE_FORECAST'
      when p_horizon_end is not null and p_event_at>=((p_horizon_end+1)::timestamp at time zone 'UTC') then 'EVENT_AFTER_HORIZON'
      when (select count(distinct r.value) from jsonb_array_elements(
        case when jsonb_typeof(p_evidence->'evidence_refs')='array' then p_evidence->'evidence_refs' else '[]'::jsonb end) r)<2
        then 'TOO_FEW_REFERENCES' end
  end;
$$;
revoke all on function public.powerhouse_calibration_fault_v1(integer,timestamptz,jsonb,timestamptz,date) from public, anon, authenticated;
grant execute on function public.powerhouse_calibration_fault_v1(integer,timestamptz,jsonb,timestamptz,date) to service_role;

-- 2. One-time: withdraw the refused verdicts. The complete old rows and the old
-- forecast state stay on the obligation under withdrawn. The obligation reopens, so the existing hourly review (people and
-- companies) and the existing public calibrator give the verdict. This step decides nothing.
set local timezone='UTC';
with refused as materialized (
  select c.forecast_id,f.status as previous_status,
    jsonb_agg(to_jsonb(c)||jsonb_build_object('fault',
      public.powerhouse_calibration_fault_v1(c.outcome_value,c.actual_event_at,c.evidence,f.created_at,f.horizon_end))
      order by c.measured_at,c.calibration_id) as old_rows
    from public.powerhouse_forecast_calibration c
    join public.powerhouse_forecasts f using (forecast_id)
   group by c.forecast_id,f.status
  -- Only when no admissible verdict remains and the forecast can be offered again.
  having bool_and(public.powerhouse_calibration_fault_v1(c.outcome_value,c.actual_event_at,c.evidence,f.created_at,f.horizon_end) is not null)
     and exists (select 1 from public.revenue_learning_obligations o
       where o.tenant_id='canonical' and o.type='FORECAST_CALIBRATION'
         and o.obligation_id='forecast-calibration:'||c.forecast_id::text)
), reopened as (
  update public.revenue_learning_obligations o
     set status='OPEN',due_at=now(),updated_at=now(),
         payload=(o.payload-array['outcome','brier_component','evidence_refs','closed_at','reason','contract_closure',
             'last_attempt_at','last_result','last_reason','last_confidence','last_rejection','last_verdict','private_review'])
           ||jsonb_build_object(
             'forecast_revision',coalesce(nullif(o.payload->>'forecast_revision',''),
               md5(jsonb_build_array(f.forecast_id,f.forecast_key,f.scope,f.scope_key,f.topic_key,f.predicted_event,
                 f.predicted_problem,f.predicted_question,f.predicted_search_intent,f.probability,f.created_at,
                 f.horizon_start,f.horizon_end,f.expected_by,f.evidence_signal_ids)::text)),
             'withdrawn',jsonb_build_object('contract','powerhouse-forecast-verdict-evidence-v1',
               'previous_status',o.status,'previous_due_at',o.due_at,'previous_payload',o.payload,
               'previous_forecast',jsonb_build_object('status',r.previous_status,'materialized_at',f.materialized_at,'outcome',f.outcome),
               'rows',r.old_rows,'withdrawn_at',now()))
    from refused r join public.powerhouse_forecasts f using (forecast_id)
   where o.tenant_id='canonical' and o.obligation_id='forecast-calibration:'||r.forecast_id::text
  returning r.forecast_id
), kept as (
  update public.powerhouse_forecasts f
     set status='expired',materialized_at=null,updated_at=now(),
         outcome=jsonb_build_object('withdrawn_contract','powerhouse-forecast-verdict-evidence-v1')
    from reopened r
   where f.forecast_id=r.forecast_id
  returning f.forecast_id
)
delete from public.powerhouse_forecast_calibration c using kept k where c.forecast_id=k.forecast_id;

-- 3. The database refuses such a verdict from every writer from now on.
create or replace function public.powerhouse_guard_calibration_v1()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare v_fault text;
begin
  select public.powerhouse_calibration_fault_v1(new.outcome_value,new.actual_event_at,new.evidence,f.created_at,f.horizon_end)
    into v_fault from public.powerhouse_forecasts f where f.forecast_id=new.forecast_id;
  if v_fault is not null then
    raise exception 'FORECAST_VERDICT_REFUSED:%',v_fault using errcode='check_violation';
  end if;
  return new;
end;
$$;
revoke all on function public.powerhouse_guard_calibration_v1() from public, anon, authenticated;
drop trigger if exists trg_powerhouse_guard_calibration on public.powerhouse_forecast_calibration;
create trigger trg_powerhouse_guard_calibration
  before insert or update of forecast_id,outcome_value,actual_event_at,evidence on public.powerhouse_forecast_calibration
  for each row execute function public.powerhouse_guard_calibration_v1();

-- 4. A verdict refused on its evidence (one source, wrong date, low confidence) was retried
-- every week without an end. More than 30 days past the horizon it now ends as not_testable.
-- A technical refusal (date notation, unknown reference, unreadable window) still stays open.
create or replace function public.powerhouse_close_unprovable_public_forecasts_v1(
  p_today date default (now() at time zone 'Europe/Amsterdam')::date, p_limit integer default 500)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare v_count integer;
begin
  with unprovable as materialized (
    select f.forecast_id
    from public.powerhouse_forecasts f
    join public.revenue_learning_obligations o
      on o.tenant_id='canonical' and o.type='FORECAST_CALIBRATION' and o.status='OPEN'
     and o.obligation_id='forecast-calibration:'||f.forecast_id::text
    where f.scope in ('segment','market','technology','regulation','behavior')
      and f.status='expired'
      and f.horizon_end < p_today-30
      and o.payload->>'last_result'='uncertain'
      and (o.payload->>'last_reason'='INSUFFICIENT_IN_HORIZON_EVIDENCE'
        or o.payload->>'last_rejection' in ('INSUFFICIENT_EVIDENCE','MODEL_UNCERTAIN','MODEL_MISSED_UNPROVEN')
        -- The calibrator read the forecast window correctly since 27 December 12:00 UTC.
        or (o.payload->>'last_rejection' in ('TOO_FEW_REFERENCES','CONFIDENCE_TOO_LOW','EVENT_BEFORE_FORECAST','EVENT_AFTER_HORIZON')
          and (o.payload->>'last_attempt_at')::timestamptz >= timestamptz '2026-12-27 12:00:00+00'))
      and (o.payload->>'last_attempt_at')::timestamptz >= timestamptz '2026-12-26 09:34:22+00'
      and (o.payload->>'last_attempt_at')::timestamptz >= (f.horizon_end+30)::timestamptz
      and not exists (select 1 from public.powerhouse_forecast_calibration c where c.forecast_id=f.forecast_id)
    order by f.horizon_end,f.forecast_id
    limit greatest(1,least(coalesce(p_limit,500),500))
  ), closed_obligations as (
    update public.revenue_learning_obligations o
       set status='CLOSED',
           payload=o.payload||jsonb_build_object(
             'outcome','not_testable','reason','NO_PROOF_INSIDE_PUBLIC_HORIZON',
             'contract_closure','powerhouse-unprovable-public-forecast-closure-v1','closed_at',now()),
           updated_at=now()
      from unprovable u
     where o.tenant_id='canonical' and o.status='OPEN'
       and o.obligation_id='forecast-calibration:'||u.forecast_id::text
    returning u.forecast_id
  )
  update public.powerhouse_forecasts f
     set status='invalidated',
         outcome=coalesce(f.outcome,'{}'::jsonb)||jsonb_build_object(
           'outcome','not_testable','reason','NO_PROOF_INSIDE_PUBLIC_HORIZON',
           'contract','powerhouse-unprovable-public-forecast-closure-v1'),
         updated_at=now()
    from closed_obligations c
   where f.forecast_id=c.forecast_id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.powerhouse_close_unprovable_public_forecasts_v1(date,integer) from public, anon, authenticated;
grant execute on function public.powerhouse_close_unprovable_public_forecasts_v1(date,integer) to service_role;

-- 5. Hit rate never without its counts. A group that can only show hits or only misses has no
-- usable hit rate: hit_rate stays null and the counts say why.
create or replace view public.powerhouse_forecast_verdict_report_v1
with (security_invoker=true) as
with ended as (
  select case when f.scope in ('person','company') then 'people_and_companies' else 'public_market' end as audience,
    f.status,f.probability,f.horizon_end,
    (select c.outcome_value from public.powerhouse_forecast_calibration c
      where c.forecast_id=f.forecast_id and c.outcome_value is not null
      order by c.measured_at desc,c.calibration_id limit 1) as verdict
  from public.powerhouse_forecasts f
  where f.horizon_end < (now() at time zone 'Europe/Amsterdam')::date
), counted as (
  select audience,count(*)::integer as ended,
    count(*) filter (where verdict=1)::integer as hits,
    count(*) filter (where verdict=0)::integer as misses,
    count(*) filter (where verdict is null and status='invalidated')::integer as not_testable,
    -- 30 days of evidence time plus one weekly retry.
    count(*) filter (where verdict is null and status<>'invalidated'
      and horizon_end >= (now() at time zone 'Europe/Amsterdam')::date-37)::integer as within_review_time,
    count(*) filter (where verdict is null and status<>'invalidated'
      and horizon_end < (now() at time zone 'Europe/Amsterdam')::date-37)::integer as overdue,
    round(avg(probability) filter (where verdict is not null),4) as mean_probability,
    round(avg(power(probability-verdict,2)) filter (where verdict is not null),4) as brier_score
  from ended group by audience
)
select audience,ended,hits,misses,not_testable,within_review_time,overdue,
  round((hits+misses)::numeric/nullif(ended,0),4) as judged_share,mean_probability,brier_score,
  case when least(hits,misses)>=10 then round(hits::numeric/(hits+misses),4) end as hit_rate,
  case when least(hits,misses)>=10 then round(abs(mean_probability-hits::numeric/(hits+misses)),4) end as calibration_gap,
  case when hits+misses=0 then 'NO_VERDICTS'
    when misses=0 then 'ONLY_HITS_CAN_BE_PROVEN'
    when hits=0 then 'ONLY_MISSES_OBSERVED'
    when least(hits,misses)<10 then 'TOO_FEW_VERDICTS'
    else 'USABLE' end as reliability
from counted;
comment on view public.powerhouse_forecast_verdict_report_v1 is
  'Verdicts on ended forecasts with counts. not_testable is never a miss. hit_rate is null below 10 hits and 10 misses.';
revoke all on public.powerhouse_forecast_verdict_report_v1 from public, anon, authenticated;
grant select on public.powerhouse_forecast_verdict_report_v1 to service_role;
