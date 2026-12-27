-- Parent #4198. The calibrator stored every rejected verdict as "uncertain", also when the
-- model found the event proven and a source or date rule stopped it. The hourly closure then
-- ended those forecasts as not_testable. From now on the reason is stored (last_rejection).

-- 1. Close only when the evidence is missing or the model itself did not find proof.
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
        or o.payload->>'last_rejection' in ('INSUFFICIENT_EVIDENCE','MODEL_UNCERTAIN','MODEL_MISSED_UNPROVEN'))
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

-- 2. One-time: judge again what was judged without a stored reason. Closed ones reopen.
-- The half hour lets the new calibrator version go live first. Nothing counts as hit or miss.
with unexplained as materialized (
  select o.obligation_id,f.forecast_id,o.status as previous_status,o.due_at as previous_due_at
    from public.revenue_learning_obligations o
    join public.powerhouse_forecasts f
      on o.obligation_id='forecast-calibration:'||f.forecast_id::text
   where o.tenant_id='canonical' and o.type='FORECAST_CALIBRATION'
     and f.scope in ('segment','market','technology','regulation','behavior')
     and o.payload->>'last_result'='uncertain'
     and o.payload->>'last_reason'<>'INSUFFICIENT_IN_HORIZON_EVIDENCE'
     and not (o.payload ? 'last_rejection')
     and (o.payload->>'last_attempt_at')::timestamptz >= timestamptz '2026-12-26 09:34:22+00'
     and not exists (select 1 from public.powerhouse_forecast_calibration c where c.forecast_id=f.forecast_id)
     and ((o.status='OPEN' and f.status='expired')
       or (o.status='CLOSED' and f.status='invalidated'
         and o.payload->>'contract_closure'='powerhouse-unprovable-public-forecast-closure-v1'))
), reopened as (
  update public.revenue_learning_obligations o
     set status='OPEN',
         due_at=now()+interval '30 minutes',
         updated_at=now(),
         payload=(o.payload-'outcome'-'reason'-'contract_closure'-'closed_at')||jsonb_build_object(
           'rejudge',jsonb_build_object(
             'contract','powerhouse-calibration-rejection-reason-v1',
             'reason','VERDICT_STORED_WITHOUT_REJECTION_REASON',
             'previous_status',u.previous_status,'previous_due_at',u.previous_due_at,'reopened_at',now()))
    from unexplained u
   where o.tenant_id='canonical' and o.obligation_id=u.obligation_id
  returning u.forecast_id
)
update public.powerhouse_forecasts f
   set status='expired',
       outcome=coalesce(f.outcome,'{}'::jsonb)-'outcome'-'reason'-'contract',
       updated_at=now()
  from reopened r
 where f.forecast_id=r.forecast_id and f.status='invalidated';
