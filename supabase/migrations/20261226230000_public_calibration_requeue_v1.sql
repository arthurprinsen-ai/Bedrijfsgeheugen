-- Parent #4198. Public forecasts were judged on 22-25 December with the old evidence
-- selection, came back "uncertain" and are parked for seven days. The repaired selection
-- (live since 26 December 09:34 UTC) therefore never sees them.

-- 1. One-time: offer those attempts to the repaired calibrator again. The old attempt stays on file.
update public.revenue_learning_obligations o
   set due_at=now(),
       updated_at=now(),
       payload=o.payload||jsonb_build_object('requeue',jsonb_build_object(
         'contract','powerhouse-public-calibration-requeue-v1',
         'reason','ATTEMPT_USED_EVIDENCE_OUTSIDE_TOPIC_AND_HORIZON',
         'previous_due_at',o.due_at,'requeued_at',now()))
  from public.powerhouse_forecasts f
 where o.tenant_id='canonical' and o.type='FORECAST_CALIBRATION' and o.status='OPEN'
   and o.obligation_id='forecast-calibration:'||f.forecast_id::text
   and f.scope in ('segment','market','technology','regulation','behavior')
   and f.status='expired'
   and o.due_at>now()
   and o.payload->>'last_result'='uncertain'
   and (o.payload->>'last_attempt_at')::timestamptz < timestamptz '2026-12-26 09:34:22+00'
   and not exists (select 1 from public.powerhouse_forecast_calibration c where c.forecast_id=f.forecast_id);

-- 2. A public forecast that the repaired selection judged, more than 30 days after its
-- horizon, cannot gain evidence from inside that horizon any more. It ends as not_testable:
-- never a hit, never a miss, no calibration row.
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

-- 3. Same existing hourly job, one extra closing step.
create or replace function public.powerhouse_expire_stale_forecasts_v1(p_today date default (now() at time zone 'Europe/Amsterdam')::date)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_count integer; v_closed integer; v_public integer;
begin
  update public.powerhouse_forecasts
     set status = 'expired',
         updated_at = now()
   where status in ('active', 'claimed')
     and coalesce(expected_by, horizon_end) is not null
     and coalesce(expected_by, horizon_end) < p_today;
  get diagnostics v_count = row_count;
  begin
    v_closed := public.powerhouse_close_untestable_forecasts_v1(p_today);
    v_public := public.powerhouse_close_unprovable_public_forecasts_v1(p_today);
    insert into public.bg_gezondheid(gemeten_op,onderdeel,soort,status,detail,gegevens)
    values(now(),'powerhouse-forecast-expiry-v1','forecast-closure','ok',
      'expired='||v_count||'; not_testable='||v_closed||'; public_not_testable='||v_public,
      jsonb_build_object('contract','powerhouse-untestable-forecast-closure-v1','expired',v_count,
        'not_testable',v_closed,'public_not_testable',v_public));
  exception when others then
    insert into public.bg_gezondheid(gemeten_op,onderdeel,soort,status,detail,gegevens)
    values(now(),'powerhouse-forecast-expiry-v1','forecast-closure','fout',left(sqlerrm,400),
      jsonb_build_object('contract','powerhouse-untestable-forecast-closure-v1','sqlstate',sqlstate));
  end;
  return v_count;
end;
$$;
revoke all on function public.powerhouse_expire_stale_forecasts_v1(date) from public, anon, authenticated;
grant execute on function public.powerhouse_expire_stale_forecasts_v1(date) to service_role;
