-- Moves the daily security sweep from minute 34 to the quiet minute 48.
-- Measured over 4 days: minute 34 always reached the 30 second limit, minute 48 at most 0.2 seconds.
do $guard$
begin
  if (select md5(prosrc) from pg_proc where oid = 'public.powerhouse_runtime_scheduler_mux_v3(timestamptz)'::regprocedure)
     <> 'fb629f5d6d63ad675268ffae68670e50' then
    raise exception 'MUX_V3_SOURCE_DRIFT';
  end if;
end
$guard$;

CREATE OR REPLACE FUNCTION public.powerhouse_runtime_scheduler_mux_v3(p_now timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_base jsonb;
  v_infinity jsonb := '{}'::jsonb;
  v_local timestamp := p_now at time zone 'Europe/Amsterdam';
  v_utc_minute integer := extract(minute from (p_now at time zone 'UTC'))::integer;
  v_universe_task jsonb;
  v_security_task jsonb;
  v_existing_healthy boolean;
begin
  -- Reuse all existing v2 source/heartbeat actions, never replace them.
  v_base := public.powerhouse_runtime_scheduler_mux_v2(p_now);

  -- The 2026-10-07 Source Universe migration assigned this to minute 54.
  -- A subsequent v3 replacement accidentally removed it. Minute 54 is
  -- present in the canonical mux job's schedule (4-59/5) every hour.
  if v_utc_minute = 54 then
    v_existing_healthy := coalesce((v_base->>'healthy')::boolean, false);
    v_universe_task := public.powerhouse_runtime_mux_task_v1(
      'external-intelligence-universe',
      'select public.powerhouse_refresh_external_intelligence_universe_v1(''canonical'',200)',
      10000
    );
    v_base := jsonb_set(
      coalesce(v_base, '{}'::jsonb),
      '{tasks}',
      coalesce(v_base->'tasks','[]'::jsonb) || jsonb_build_array(v_universe_task),
      true
    );
    -- No green status when source refresh fails; retain all earlier tasks.
    v_base := jsonb_set(
      v_base,
      '{healthy}',
      to_jsonb(v_existing_healthy and coalesce((v_universe_task->>'ok')::boolean,false)),
      true
    );
  end if;

  -- Daily security sweep by the existing agent-security. Every hourly minute-48
  -- slot after 04:00 UTC catches up until one sweep of today is recorded, so a
  -- skipped slot never costs a day. The task isolates its own errors. Minute 48
  -- is a quiet slot; minutes 4, 19, 34 and 49 run up to the 30 second limit.
  if v_utc_minute = 48
     and extract(hour from (p_now at time zone 'UTC'))::integer >= 4
     and not exists (
       select 1 from public.bg_gezondheid g
       where g.onderdeel = 'powerhouse-security-sweep-v1'
         and g.gemeten_op >= (date_trunc('day', p_now at time zone 'UTC') at time zone 'UTC')
     ) then
    v_existing_healthy := coalesce((v_base->>'healthy')::boolean, false);
    v_security_task := public.powerhouse_runtime_mux_task_v1(
      'security-sweep-and-repair',
      'select public.powerhouse_security_sweep_v1()',
      15000
    );
    v_base := jsonb_set(coalesce(v_base, '{}'::jsonb), '{tasks}',
      coalesce(v_base->'tasks','[]'::jsonb) || jsonb_build_array(v_security_task), true);
    v_base := jsonb_set(v_base, '{healthy}',
      to_jsonb(v_existing_healthy and coalesce((v_security_task->>'ok')::boolean,false)), true);
  end if;

  -- Preserve the existing Infinity local-time trigger without changing
  -- execution boundaries or permitting any external customer action.
  if extract(hour from v_local)::integer=7
     and extract(minute from v_local)::integer=41 then
    -- A missing current external signal is a source-truth gap, not a reason
    -- to roll back already executed independent Heartbeat/ONE BRAIN stages.
    -- Catch ONLY the exact, known missing-signal precondition. All unexpected
    -- SQL exceptions continue to fail closed.
    begin
      v_infinity:=public.powerhouse_infinity_operating_loop_v1(null,v_local::date);
    exception when raise_exception then
      if SQLERRM <> 'POWERHOUSE_INFINITY_CURRENT_SIGNAL_REQUIRED' then
        raise;
      end if;
      v_infinity:=jsonb_build_object(
        'ok',false,
        'state','SOURCE_EVIDENCE_DUE',
        'reason','POWERHOUSE_INFINITY_CURRENT_SIGNAL_REQUIRED',
        'independent_provider_result_proven',false,
        'commercial_result_proven',false,
        'retry_policy','NEXT_NATURAL_ORIGINAL_RUN_AFTER_SOURCE_REFRESH',
        'contract','powerhouse-infinity-original-source-isolation-v1'
      );
      -- Preserve the original scheduler's completed source/Heartbeat tasks,
      -- append a failed task receipt, and explicitly keep the mux unhealthy.
      v_base:=jsonb_set(coalesce(v_base,'{}'::jsonb),'{tasks}',
        coalesce(v_base->'tasks','[]'::jsonb)||
          jsonb_build_array(jsonb_build_object(
            'task','powerhouse-infinity-current-signal',
            'ok',false,
            'state','SOURCE_EVIDENCE_DUE',
            'error','POWERHOUSE_INFINITY_CURRENT_SIGNAL_REQUIRED')),
        true);
      v_base:=jsonb_set(v_base,'{healthy}','false'::jsonb,true);
    end;
  end if;

  return coalesce(v_base,'{}'::jsonb) || jsonb_build_object(
    'powerhouse_infinity',v_infinity,
    'contract','powerhouse-runtime-scheduler-mux-v3'
  );
end
$function$;

revoke all on function public.powerhouse_runtime_scheduler_mux_v3(timestamptz) from public, anon, authenticated;
grant execute on function public.powerhouse_runtime_scheduler_mux_v3(timestamptz) to service_role;
