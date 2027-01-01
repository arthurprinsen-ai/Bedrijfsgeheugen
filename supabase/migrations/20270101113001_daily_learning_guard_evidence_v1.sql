-- Original projection owner: powerhouse-runtime-scheduler-mux-v1. No new writer or job.
-- Exact original function body is a deployment prerequisite. Do not repair drift implicitly.
BEGIN;
DO $guard$
DECLARE v_body text;
BEGIN
  SELECT pg_catalog.md5(p.prosrc) INTO v_body FROM pg_catalog.pg_proc p
  WHERE p.oid='public.powerhouse_refresh_regression_stage_evidence_v1(timestamp with time zone)'::regprocedure;
  IF v_body IS DISTINCT FROM 'bcbd3f1ae8f7aeb54f88398517102529' THEN
    RAISE EXCEPTION 'daily learning guard source drift: expected reviewed projection function';
  END IF;
END $guard$;
CREATE OR REPLACE FUNCTION public.powerhouse_refresh_regression_stage_evidence_v1(p_now timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_date date := (p_now at time zone 'Europe/Amsterdam')::date;
  v_e jsonb;
  v_daily record;
  v_daily_source_valid boolean;
  v_pass boolean;
  v_state text;
  v_count bigint;
  v_written integer := 0;
  s text;
begin
  -- daily compound learning: only exact, fresh, typed canonical evidence.
  -- Select latest source receipt before validation: no fallback to older zero debt.
  SELECT e.event_id,e.dedupe_key,e.event_type,e.subject_key,e.state,e.data_quality,
         e.occurred_at,e.evidence INTO v_daily
  FROM public.powerhouse_runtime_events e
  WHERE e.source='powerhouse-daily-compound-learning-v1'
    AND e.occurred_at >= p_now-interval '48 hours'
  ORDER BY e.occurred_at DESC,e.updated_at DESC,e.event_id DESC LIMIT 1;
  v_daily_source_valid := coalesce(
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
    false);
  v_pass := v_daily_source_valid AND coalesce(v_daily.evidence#>'{control,forecast_resolution_debt}'='0'::jsonb,false);
  -- Reproject only valid source-backed stages, keeping the real source time.
  -- Projection does not itself produce a business outcome or applied learning.
  IF v_daily_source_valid THEN
    FOREACH s IN ARRAY ARRAY['outcome','learning'] LOOP
      PERFORM public.powerhouse_record_loop_stage_v1('daily-compound-learning',s,
        jsonb_build_object('contract','powerhouse-daily-compound-learning-v1',
          'pass',null,'runtime_evidence',v_daily.evidence,
          'source_event_id',v_daily.event_id,'source_observed_at',v_daily.occurred_at,
          'source_valid',true),v_daily.occurred_at);
      v_written:=v_written+1;
    END LOOP;
  END IF;
  -- Guard evaluation is a new observation, not a new source receipt. Missing,
  -- stale, future, malformed or non-zero-debt evidence never passes.
  PERFORM public.powerhouse_record_loop_stage_v1('daily-compound-learning','guard',
    jsonb_build_object('contract','powerhouse-daily-compound-learning-v1',
      'pass',v_pass,'runtime_evidence',v_daily.evidence,
      'source_event_id',v_daily.event_id,'source_observed_at',v_daily.occurred_at,
      'source_valid',v_daily_source_valid,'guard_evaluated_at',p_now,
      'guard_reason',CASE WHEN NOT v_daily_source_valid THEN 'SOURCE_INVALID_OR_ABSENT'
                          WHEN NOT v_pass THEN 'FORECAST_RESOLUTION_DEBT'
                          ELSE 'ZERO_DEBT_FROM_VALID_SOURCE' END),p_now);
  v_written:=v_written+1;

  -- self improvement: evidence-backed control result, no invented learning.
  select e.evidence into v_e
  from public.powerhouse_runtime_events e
  where e.source='powerhouse-self-improvement-layer.v1'
    and e.occurred_at >= p_now-interval '48 hours'
  order by e.occurred_at desc limit 1;
  if v_e is not null then
    v_pass := coalesce((v_e#>>'{self_improvement_control,model_health_unknown}')::int,0)=0
      and coalesce((v_e#>>'{self_improvement_control,compiler_regression_pending}')::int,0)=0
      and coalesce((v_e#>>'{self_improvement_control,escaped_defects_without_regression}')::int,0)=0;
    foreach s in array array['outcome','learning','guard'] loop
      perform public.powerhouse_record_loop_stage_v1('self-improvement-layer',s,
        jsonb_build_object('contract','powerhouse-self-improvement-layer.v1','pass',case when s='guard' then v_pass else null end,'runtime_evidence',v_e),p_now);
      v_written:=v_written+1;
    end loop;
  end if;

  -- data spine: verified no-op is a valid action when no repair is required.
  select count(*) into v_count
  from public.powerhouse_data_spine_health_v1
  where operational_state<>'HEALTHY';
  v_pass := v_count=0;
  foreach s in array array['action','outcome','learning','guard'] loop
    perform public.powerhouse_record_loop_stage_v1('data-spine-watchdog',s,
      jsonb_build_object('contract','powerhouse-unified-data-intelligence-spine-v1',
        'pass',case when s='guard' then v_pass else null end,
        'unhealthy_sources',v_count,
        'action_kind',case when s='action' and v_pass then 'VERIFIED_NO_OP' else 'OBSERVED' end),p_now);
    v_written:=v_written+1;
  end loop;

  -- execution resilience: only green when no stale unreconciled operation remains.
  select count(*) into v_count
  from public.brain_operations o
  where o.status in ('PLANNED','DISPATCHED','RESULT_UNKNOWN')
    and o.evidence ? 'execution_resilience'
    and coalesce((o.evidence->'execution_resilience'->>'recovery_required')::boolean,false)=false
    and coalesce((o.evidence->>'selftest')::boolean,false)=false
    and coalesce(o.evidence->>'fixture_classification','') <> 'historical_selftest'
    and coalesce(nullif(o.evidence->'execution_resilience'->>'last_heartbeat_at','')::timestamptz,o.updated_at) < p_now-interval '120 seconds';
  v_pass := v_count=0;
  foreach s in array array['action','readback','outcome','measurement','learning','guard'] loop
    perform public.powerhouse_record_loop_stage_v1('execution-resilience',s,
      jsonb_build_object('contract','powerhouse-execution-resilience-v1',
        'pass',case when s='guard' then v_pass else null end,
        'stale_unreconciled_operations',v_count,
        'action_kind',case when s='action' and v_pass then 'VERIFIED_NO_OP' else 'RECOVERY_REQUIRED' end),p_now);
    v_written:=v_written+1;
  end loop;

  -- full cycle: result itself determines guard truth.
  select e.evidence into v_e
  from public.powerhouse_runtime_events e
  where e.source='powerhouse_full_cycle_production_proof'
    and e.subject_key=v_date::text
  order by e.occurred_at desc limit 1;
  if v_e is not null then
    v_pass := coalesce((v_e->>'healthy')::boolean,false);
    foreach s in array array['action','outcome','learning','guard'] loop
      perform public.powerhouse_record_loop_stage_v1('full-cycle-production-proof',s,
        jsonb_build_object('contract','powerhouse-full-cycle-production-proof-v1','pass',case when s='guard' then v_pass else null end,'proof',v_e),p_now);
      v_written:=v_written+1;
    end loop;
  end if;

  -- one brain: actual health projection controls truth.
  select to_jsonb(h),h.architecture_state into v_e,v_state
  from public.powerhouse_one_brain_runtime_health_v1 h limit 1;
  if v_e is not null then
    v_pass := v_state='GREEN' and coalesce(v_e->>'learning_state','')='EVIDENCE_CURRENT';
    foreach s in array array['action','readback','outcome','measurement','learning','guard'] loop
      perform public.powerhouse_record_loop_stage_v1('one-brain-reconcile',s,
        jsonb_build_object('contract','powerhouse-one-brain-runtime-v1','pass',case when s='guard' then v_pass else null end,'health',v_e),p_now);
      v_written:=v_written+1;
    end loop;
  end if;

  -- revenue flywheel.
  select to_jsonb(f) into v_e from public.powerhouse_revenue_flywheel_v1 f limit 1;
  if v_e is not null then
    v_pass := not coalesce((v_e->>'outcome_gap')::boolean,false)
      and not coalesce((v_e->>'calibration_gap')::boolean,false)
      and not coalesce((v_e->>'experiment_decision_gap')::boolean,false);
    foreach s in array array['action','outcome','learning','guard'] loop
      perform public.powerhouse_record_loop_stage_v1('revenue-flywheel',s,
        jsonb_build_object('contract','powerhouse-revenue-flywheel-v1','pass',case when s='guard' then v_pass else null end,'health',v_e),p_now);
      v_written:=v_written+1;
    end loop;
  end if;

  -- content closed-loop. IN_PROGRESS/BLOCKED is explicitly not green.
  select jsonb_build_object('status',b.status,'verified',b.verified,'result',b.result),b.status
  into v_e,v_state
  from public.brain_records b
  where b.tenant_id='canonical' and b.record_id='content-closed-loop:'||v_date::text
  order by b.updated_at desc limit 1;
  if v_e is not null then
    v_pass := v_state='VERIFIED' and coalesce((v_e->>'verified')::boolean,false);
    foreach s in array array['action','readback','outcome','measurement','learning','guard'] loop
      perform public.powerhouse_record_loop_stage_v1('content-closed-loop',s,
        jsonb_build_object('contract','powerhouse-content-closed-loop-v1','pass',case when s='guard' then v_pass else null end,'state',v_e),p_now);
      v_written:=v_written+1;
    end loop;
  end if;

  -- SEO resolver: only use fresh canonical intelligence written today.
  select count(*) into v_count
  from public.powerhouse_seo_keyword_intelligence_v1
  where observed_at >= date_trunc('day',p_now at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam';
  v_pass := v_count>0;
  foreach s in array array['action','readback','outcome','measurement','learning','guard'] loop
    perform public.powerhouse_record_loop_stage_v1('seo-opportunity-resolver',s,
      jsonb_build_object('contract','powerhouse-seo-opportunity-resolver-v1',
        'pass',case when s='guard' then v_pass else null end,'fresh_keyword_rows',v_count),p_now);
    v_written:=v_written+1;
  end loop;

  -- Mira problem radar: fresh observed source signals are the canonical output.
  select count(*) into v_count
  from public.powerhouse_mira_problem_signals_v1
  where observed_at >= p_now-interval '24 hours'
    and eligible = true
    and evidence_score >= 0.40
    and total_score >= 0.75;
  v_pass := v_count>0;
  foreach s in array array['action','readback','outcome','measurement','learning','guard'] loop
    perform public.powerhouse_record_loop_stage_v1('mira-problem-loop',s,
      jsonb_build_object('contract','powerhouse-mira-problem-radar-v1',
        'pass',case when s='guard' then v_pass else null end,'fresh_problem_rows',v_count),p_now);
    v_written:=v_written+1;
  end loop;

  return jsonb_build_object('ok',true,'written',v_written,'refreshed_at',p_now,'truth','evidence-backed stages only; no synthetic outcome or revenue');
end;
$function$;
-- Reassert the already-private browser/PUBLIC ACL explicitly; do not grant any new authority.
REVOKE EXECUTE ON FUNCTION public.powerhouse_refresh_regression_stage_evidence_v1(timestamp with time zone) FROM PUBLIC, anon, authenticated;
DO $guard$
DECLARE v_body text; v_private boolean;
BEGIN
  SELECT pg_catalog.md5(p.prosrc),p.prosecdef
    AND pg_catalog.pg_get_userbyid(p.proowner)='postgres'
    AND NOT pg_catalog.has_function_privilege('anon',p.oid,'EXECUTE')
    AND NOT pg_catalog.has_function_privilege('authenticated',p.oid,'EXECUTE')
    AND pg_catalog.has_function_privilege('service_role',p.oid,'EXECUTE')
    AND p.proconfig @> ARRAY['search_path=public, pg_catalog']
    INTO v_body,v_private
  FROM pg_catalog.pg_proc p
  WHERE p.oid='public.powerhouse_refresh_regression_stage_evidence_v1(timestamp with time zone)'::regprocedure;
  IF v_body IS DISTINCT FROM '47c507550028342b6c0a649fdb74b8e8' OR v_private IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'daily learning guard postcheck failed: source or existing authority mismatch';
  END IF;
END $guard$;
COMMIT;
