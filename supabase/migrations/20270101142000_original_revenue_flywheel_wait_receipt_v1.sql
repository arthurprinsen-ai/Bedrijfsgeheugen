-- REVIEW ONLY proposed filename; original owner must revalidate/assign migration version.
BEGIN;
DO $source_guard$
BEGIN
  IF md5(pg_get_functiondef('public.powerhouse_record_flywheel_health_v1()'::regprocedure))
       IS DISTINCT FROM 'd6a759b289d503dcaf07cfaf11d62a63'
     OR md5(pg_get_functiondef('public.powerhouse_loop_wait_evidence_v1(text,timestamptz)'::regprocedure))
       IS DISTINCT FROM 'f9a5c2bc9ecbfe972e853bdd8557172a'
     OR EXISTS (
       SELECT 1 FROM pg_proc p
       WHERE p.oid IN ('public.powerhouse_record_flywheel_health_v1()'::regprocedure,
         'public.powerhouse_loop_wait_evidence_v1(text,timestamptz)'::regprocedure)
         AND (pg_get_userbyid(p.proowner) <> 'postgres'
           OR p.proacl::text IS DISTINCT FROM '{postgres=X/postgres,service_role=X/postgres}'
           OR NOT p.prosecdef)
     )
  THEN
    RAISE EXCEPTION 'ORIGINAL_REVENUE_FLYWHEEL_WAIT_SOURCE_DRIFT';
  END IF;
END;
$source_guard$;
CREATE OR REPLACE FUNCTION public.powerhouse_record_flywheel_health_v1()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_id uuid; v_wait jsonb;
begin
  -- Same STABLE source contract, same transaction timestamp. Never treat a wait as learning success.
  begin
    v_wait := public.powerhouse_loop_wait_evidence_v1('revenue-flywheel',now());
  exception when others then
    v_wait := jsonb_build_object('contract','powerhouse-loop-wait-evidence-v1',
      'waiting',false,'is_not_success',true,'reason','WAIT_EVIDENCE_UNAVAILABLE',
      'checked_at',now(),'sqlstate',sqlstate);
  end;
  insert into public.powerhouse_runtime_events(
    dedupe_key,event_type,source,subject_key,occurred_at,evidence,context,state,data_quality,confidence
  )
  select
    'revenue-flywheel-health-'||to_char(now() at time zone 'UTC','YYYYMMDDHH24'),
    'revenue_flywheel_health','powerhouse_revenue_flywheel_v1','powerhouse',now(),
    jsonb_build_object(
      'open_opportunities',open_opportunities,
      'weighted_pipeline_eur',weighted_pipeline_eur,
      'expected_value_eur',expected_value_eur,
      'pending_actions',pending_actions,
      'pending_external_outcomes',pending_external_outcomes,
      'unmanaged_outcome_gaps',executed_without_outcome,
      'realized_revenue_eur',realized_revenue_eur,
      'forecast_count',forecast_count,
      'open_forecasts',open_forecasts,
      'due_uncalibrated_forecasts',due_uncalibrated_forecasts,
      'calibration_count',calibration_count,
      'forecast_calibration_evidence',forecast_calibration_evidence,
      'active_experiments',active_experiments,
      'experiments_awaiting_decision',experiments_awaiting_decision
    ),
    jsonb_build_object(
      'outcome_gap',outcome_gap,
      'calibration_gap',calibration_gap,
      'experiment_decision_gap',experiment_decision_gap,
      'wait_evidence',v_wait,
      'guard_pass',not (coalesce(outcome_gap,true) or coalesce(calibration_gap,true) or coalesce(experiment_decision_gap,true)),
      'runtime_disposition',case when w.wait_proven then 'WAITING_EVIDENCE_NOT_SUCCESS'
        when coalesce(outcome_gap,true) or coalesce(calibration_gap,true) or coalesce(experiment_decision_gap,true) then 'ERROR'
        else 'NO_GAP_OBSERVED' end,
      'truth_boundary','pending external outcome is not a structural gap when an explicit readback obligation exists'
    ),
    case when coalesce(outcome_gap,true) or coalesce(experiment_decision_gap,true) or (coalesce(calibration_gap,true) and not w.wait_proven)
      then 'error' else 'observed' end,
    'verified',1
  from public.powerhouse_revenue_flywheel_v1 f
  cross join lateral (select coalesce(
      f.calibration_gap and not f.outcome_gap and not f.experiment_decision_gap
      and v_wait->>'contract'='powerhouse-loop-wait-evidence-v1'
      and v_wait->'waiting'='true'::jsonb
      and v_wait->'is_not_success'='true'::jsonb
      and v_wait->>'reason'='FORECAST_REVIEWS_SCHEDULED'
      and v_wait->'checked_at'=to_jsonb(now())
      and v_wait#>'{facts,forecast_evidence}'=f.forecast_calibration_evidence
      and v_wait#>'{facts,outcome_gap}'='false'::jsonb
      and v_wait#>'{facts,experiment_decision_gap}'='false'::jsonb
      and f.forecast_calibration_evidence->'promotion_permitted'='false'::jsonb,
      false) as wait_proven) w
  on conflict (dedupe_key) do update
    set evidence=excluded.evidence,context=excluded.context,state=excluded.state,data_quality=excluded.data_quality,updated_at=now()
  returning event_id into v_id;
  return v_id;
end $function$
;
REVOKE ALL ON FUNCTION public.powerhouse_record_flywheel_health_v1() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_record_flywheel_health_v1() TO service_role;
DO $acl_guard$
BEGIN
 IF has_function_privilege('anon','public.powerhouse_record_flywheel_health_v1()','EXECUTE')
    OR has_function_privilege('authenticated','public.powerhouse_record_flywheel_health_v1()','EXECUTE')
    OR NOT has_function_privilege('service_role','public.powerhouse_record_flywheel_health_v1()','EXECUTE')
 THEN RAISE EXCEPTION 'ORIGINAL_REVENUE_FLYWHEEL_WAIT_ACL_DRIFT';
 END IF;
END;
$acl_guard$;
COMMIT;
