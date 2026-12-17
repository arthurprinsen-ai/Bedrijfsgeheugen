-- Hourly guard on the agent handoffs. Deterministic database job, so it does not depend on an AI session.
-- 'fout'        : a line that produced in the last 14 days stopped producing, or the contract returns no lines.
-- 'waarschuwing': lines that are stale or empty but did not regress.
-- It only observes. It never creates evidence.

create or replace function public.powerhouse_handoff_watch_v1()
returns table(watch_status text, watch_detail text)
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_total integer;
  v_producing jsonb;
  v_idle jsonb;
  v_lost jsonb;
  v_status text;
  v_detail text;
begin
  select count(*),
         coalesce(jsonb_agg(s.producer_agent_id || '>' || s.consumer_agent_id) filter (where s.handoff_state = 'PRODUCING'), '[]'::jsonb),
         coalesce(jsonb_agg(s.producer_agent_id || '>' || s.consumer_agent_id || ':' || s.handoff_state) filter (where s.handoff_state <> 'PRODUCING'), '[]'::jsonb)
    into v_total, v_producing, v_idle
    from public.powerhouse_agent_handoff_status_v1 s;

  select coalesce(jsonb_agg(distinct seen.line), '[]'::jsonb)
    into v_lost
    from public.bg_gezondheid g
    cross join lateral jsonb_array_elements_text(g.gegevens -> 'producing') as seen(line)
   where g.onderdeel = 'powerhouse-handoff-watch-v1'
     and g.soort = 'handoff'
     and g.gemeten_op > now() - interval '14 days'
     and not (v_producing ? seen.line);

  v_status := case
    when v_total = 0 or jsonb_array_length(v_lost) > 0 then 'fout'
    when jsonb_array_length(v_idle) > 0 then 'waarschuwing'
    else 'ok'
  end;
  v_detail := format('%s of %s handoffs producing; stopped: %s; idle: %s',
    jsonb_array_length(v_producing), v_total, v_lost, v_idle);

  insert into public.bg_gezondheid(gemeten_op, onderdeel, soort, status, detail, gegevens)
  values (clock_timestamp(), 'powerhouse-handoff-watch-v1', 'handoff', v_status, left(v_detail, 1000),
          jsonb_build_object('producing', v_producing, 'idle', v_idle, 'stopped', v_lost));

  return query select v_status, v_detail;
end
$function$;

revoke all on function public.powerhouse_handoff_watch_v1() from public, anon, authenticated;
grant execute on function public.powerhouse_handoff_watch_v1() to service_role;

select cron.schedule('powerhouse-handoff-watch-hourly-v1', '23 * * * *', 'select count(*) from public.powerhouse_handoff_watch_v1();');
