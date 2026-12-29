#!/usr/bin/env bash
set -euo pipefail
# Exact production view/function definitions, synthetic relations and data. Never connect outside the existing CI test service.
case "${DATABASE_URL:-}" in
  postgresql://postgres:test-only@localhost:5432/lease_integration) ;;
  *) echo FORECAST_LINEAGE_REQUIRES_DISPOSABLE_POSTGRES >&2; exit 78 ;;
esac
migration='supabase/migrations/20261229194500_forecast_calibration_lineage_projection_v1.sql'
test -s "$migration"
{
cat <<'SQL'
BEGIN;
SET LOCAL TIME ZONE 'UTC';
SET LOCAL search_path=public,pg_catalog;
DO $guard$ BEGIN
 IF current_database()<>'lease_integration' OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999 THEN RAISE EXCEPTION 'FORECAST_LINEAGE_WRONG_DATABASE'; END IF;
 IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ('powerhouse_opportunities','powerhouse_sales_actions','powerhouse_sales_outcomes','powerhouse_runtime_events','powerhouse_forecasts','powerhouse_forecast_calibration','revenue_learning_obligations','social_experiments','powerhouse_revenue_flywheel_v1')) OR to_regprocedure('public.powerhouse_record_flywheel_health_v1()') IS NOT NULL THEN RAISE EXCEPTION 'FORECAST_LINEAGE_NONEMPTY_FIXTURE'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
END $guard$;
CREATE TABLE public.powerhouse_opportunities(status text,expected_revenue_value numeric,expected_value_eur numeric,probability numeric);
CREATE TABLE public.powerhouse_sales_actions(action_id uuid, status text,executed_at timestamptz,channel text,outcome_id uuid,expected_value_eur numeric);
CREATE TABLE public.powerhouse_sales_outcomes(action_id uuid,revenue_eur numeric);
CREATE TABLE public.powerhouse_runtime_events(event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),dedupe_key text UNIQUE NOT NULL,event_type text,source text,subject_key text,occurred_at timestamptz,evidence jsonb,context jsonb,state text,data_quality text,confidence numeric,updated_at timestamptz);
CREATE TABLE public.powerhouse_forecasts(forecast_id uuid PRIMARY KEY,forecast_key text,scope text,scope_key text,topic_key text,predicted_event text,predicted_problem text,predicted_question text,predicted_search_intent text,probability numeric,created_at timestamptz,horizon_start date,horizon_end date,expected_by date,evidence_signal_ids uuid[],status text);
CREATE TABLE public.powerhouse_forecast_calibration(forecast_id uuid,brier_component numeric,attribution_confidence numeric);
CREATE TABLE public.revenue_learning_obligations(tenant_id text,obligation_id text,type text,status text,due_at timestamptz,payload jsonb,PRIMARY KEY(tenant_id,obligation_id));
CREATE TABLE public.social_experiments(status text,ended_at timestamptz,besluit text);
ALTER TABLE public.powerhouse_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.powerhouse_forecast_calibration ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revenue_learning_obligations ENABLE ROW LEVEL SECURITY;
CREATE POLICY replay_forecasts_service ON public.powerhouse_forecasts FOR SELECT TO service_role USING (true);
CREATE POLICY replay_calibration_service ON public.powerhouse_forecast_calibration FOR SELECT TO service_role USING (true);
CREATE POLICY replay_obligations_service ON public.revenue_learning_obligations FOR SELECT TO service_role USING (true);
GRANT SELECT ON public.powerhouse_opportunities,public.powerhouse_sales_actions,public.powerhouse_sales_outcomes,public.powerhouse_runtime_events,public.powerhouse_forecasts,public.powerhouse_forecast_calibration,public.revenue_learning_obligations,public.social_experiments TO service_role;
INSERT INTO public.powerhouse_forecasts SELECT ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'synthetic-'||n,CASE WHEN n=1 THEN 'company' ELSE 'market' END,'synthetic','topic','event','problem','question','intent',.45,'2026-10-17 12:31:45.123456+00'::timestamptz,(now() AT TIME ZONE 'Europe/Amsterdam')::date-12,(now() AT TIME ZONE 'Europe/Amsterdam')::date+CASE WHEN n=6 THEN 1 ELSE -5 END,(now() AT TIME ZONE 'Europe/Amsterdam')::date-5,ARRAY[]::uuid[],CASE WHEN n=5 THEN 'invalidated' ELSE 'expired' END FROM generate_series(1,7)n;
INSERT INTO public.powerhouse_forecast_calibration VALUES('00000000-0000-4000-8000-000000000007',.3,.8);
INSERT INTO public.revenue_learning_obligations SELECT 'canonical','forecast-calibration:'||f.forecast_id,'FORECAST_CALIBRATION','OPEN',now()+CASE WHEN f.forecast_key='synthetic-3' THEN interval '-1 day' ELSE interval '1 day' END,jsonb_build_object('forecast_id',f.forecast_id,'forecast_key',f.forecast_key,'forecast_revision',md5(jsonb_build_array(f.forecast_id,f.forecast_key,f.scope,f.scope_key,f.topic_key,f.predicted_event,f.predicted_problem,f.predicted_question,f.predicted_search_intent,f.probability,(to_jsonb(f.created_at AT TIME ZONE 'UTC')#>>'{}')||'+00:00',f.horizon_start,f.horizon_end,f.expected_by,f.evidence_signal_ids)::text)) || CASE WHEN f.forecast_key='synthetic-1' THEN jsonb_build_object('private_review',jsonb_build_object('verdict','WAITING','contract','powerhouse-private-forecast-review-v1')) ELSE jsonb_build_object('last_result','uncertain','last_attempt_at','2026-12-29T12:00:00Z') END FROM public.powerhouse_forecasts f WHERE f.forecast_key IN ('synthetic-1','synthetic-2','synthetic-3');
CREATE VIEW public.powerhouse_revenue_flywheel_v1 WITH (security_invoker=true) AS
WITH opp AS (
         SELECT count(*) FILTER (WHERE COALESCE(powerhouse_opportunities.status, ''::text) <> ALL (ARRAY['closed'::text, 'won'::text, 'lost'::text]))::integer AS open_opportunities,
            COALESCE(sum(powerhouse_opportunities.expected_revenue_value) FILTER (WHERE COALESCE(powerhouse_opportunities.status, ''::text) <> ALL (ARRAY['closed'::text, 'won'::text, 'lost'::text])), 0::numeric) AS weighted_pipeline_eur,
            COALESCE(sum(powerhouse_opportunities.expected_value_eur * powerhouse_opportunities.probability) FILTER (WHERE COALESCE(powerhouse_opportunities.status, ''::text) <> ALL (ARRAY['closed'::text, 'won'::text, 'lost'::text])), 0::numeric) AS expected_value_eur
           FROM powerhouse_opportunities
        ), actions AS (
         SELECT count(*) FILTER (WHERE powerhouse_sales_actions.status = ANY (ARRAY['pending'::text, 'queued'::text, 'ready'::text, 'suggested'::text, 'waiting'::text]))::integer AS pending_actions,
            count(*) FILTER (WHERE powerhouse_sales_actions.executed_at IS NOT NULL)::integer AS executed_actions,
            count(*) FILTER (WHERE powerhouse_sales_actions.executed_at IS NOT NULL AND lower(COALESCE(powerhouse_sales_actions.channel, ''::text)) <> 'internal'::text AND powerhouse_sales_actions.outcome_id IS NULL AND NOT (EXISTS ( SELECT 1
                   FROM powerhouse_sales_outcomes so
                  WHERE so.action_id = powerhouse_sales_actions.action_id)) AND NOT (EXISTS ( SELECT 1
                   FROM powerhouse_runtime_events e
                  WHERE e.dedupe_key ~~ (('gap:outcome-readback:'::text || powerhouse_sales_actions.action_id::text) || ':%'::text))))::integer AS executed_without_outcome,
            COALESCE(sum(powerhouse_sales_actions.expected_value_eur) FILTER (WHERE powerhouse_sales_actions.status = ANY (ARRAY['pending'::text, 'queued'::text, 'ready'::text, 'suggested'::text, 'waiting'::text])), 0::numeric) AS pending_action_value_eur,
            count(*) FILTER (WHERE powerhouse_sales_actions.executed_at IS NOT NULL AND lower(COALESCE(powerhouse_sales_actions.channel, ''::text)) <> 'internal'::text AND powerhouse_sales_actions.outcome_id IS NULL AND NOT (EXISTS ( SELECT 1
                   FROM powerhouse_sales_outcomes so
                  WHERE so.action_id = powerhouse_sales_actions.action_id)))::integer AS pending_external_outcomes
           FROM powerhouse_sales_actions
        ), outcomes AS (
         SELECT count(*)::integer AS outcome_count,
            count(*) FILTER (WHERE COALESCE(powerhouse_sales_outcomes.revenue_eur, 0::numeric) > 0::numeric)::integer AS revenue_outcomes,
            COALESCE(sum(powerhouse_sales_outcomes.revenue_eur), 0::numeric) AS realized_revenue_eur
           FROM powerhouse_sales_outcomes
        ), forecasts AS (
         SELECT count(*)::integer AS forecast_count,
            count(*) FILTER (WHERE (lower(COALESCE(powerhouse_forecasts.status, ''::text)) = ANY (ARRAY['active'::text, 'open'::text, 'predicted'::text, 'claimed'::text])) OR powerhouse_forecasts.status IS NULL)::integer AS open_forecasts,
            count(*) FILTER (WHERE powerhouse_forecasts.horizon_end < (now() AT TIME ZONE 'Europe/Amsterdam'::text)::date AND COALESCE(powerhouse_forecasts.status, ''::text) <> 'invalidated'::text AND NOT (EXISTS ( SELECT 1
                   FROM powerhouse_forecast_calibration c
                  WHERE c.forecast_id = powerhouse_forecasts.forecast_id)))::integer AS due_uncalibrated_forecasts
           FROM powerhouse_forecasts
        ), calibration AS (
         SELECT count(*)::integer AS calibration_count,
            COALESCE(avg(powerhouse_forecast_calibration.brier_component), 0::numeric) AS avg_brier_component,
            COALESCE(avg(powerhouse_forecast_calibration.attribution_confidence), 0::numeric) AS avg_attribution_confidence
           FROM powerhouse_forecast_calibration
        ), experiments AS (
         SELECT count(*) FILTER (WHERE upper(COALESCE(social_experiments.status, ''::text)) = ANY (ARRAY['ACTIVE'::text, 'PLANNED'::text]))::integer AS active_experiments,
            count(*) FILTER (WHERE social_experiments.ended_at IS NOT NULL AND social_experiments.besluit IS NULL AND (upper(COALESCE(social_experiments.status, ''::text)) = ANY (ARRAY['COMPLETE'::text, 'INSUFFICIENT_EVIDENCE'::text])))::integer AS experiments_awaiting_decision
           FROM social_experiments
        )
 SELECT now() AS measured_at,
    opp.open_opportunities,
    opp.weighted_pipeline_eur,
    opp.expected_value_eur,
    actions.pending_actions,
    actions.executed_actions,
    actions.executed_without_outcome,
    actions.pending_action_value_eur,
    outcomes.outcome_count,
    outcomes.revenue_outcomes,
    outcomes.realized_revenue_eur,
    forecasts.forecast_count,
    forecasts.open_forecasts,
    calibration.calibration_count,
    calibration.avg_brier_component,
    calibration.avg_attribution_confidence,
    experiments.active_experiments,
    experiments.experiments_awaiting_decision,
    actions.executed_without_outcome > 0 AS outcome_gap,
    forecasts.due_uncalibrated_forecasts > 0 AS calibration_gap,
    experiments.experiments_awaiting_decision > 0 AS experiment_decision_gap,
    actions.pending_external_outcomes,
    forecasts.due_uncalibrated_forecasts
   FROM opp,
    actions,
    outcomes,
    forecasts,
    calibration,
    experiments;
CREATE OR REPLACE FUNCTION public.powerhouse_record_flywheel_health_v1()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_id uuid;
begin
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
      'active_experiments',active_experiments,
      'experiments_awaiting_decision',experiments_awaiting_decision
    ),
    jsonb_build_object(
      'outcome_gap',outcome_gap,
      'calibration_gap',calibration_gap,
      'experiment_decision_gap',experiment_decision_gap,
      'truth_boundary','pending external outcome is not a structural gap when an explicit readback obligation exists'
    ),
    case when outcome_gap or calibration_gap or experiment_decision_gap then 'error' else 'observed' end,
    'verified',1
  from public.powerhouse_revenue_flywheel_v1
  on conflict (dedupe_key) do update
    set evidence=excluded.evidence,context=excluded.context,state=excluded.state,data_quality=excluded.data_quality,updated_at=now()
  returning event_id into v_id;
  return v_id;
end $function$;
REVOKE ALL ON public.powerhouse_revenue_flywheel_v1 FROM public,anon,authenticated;
GRANT SELECT ON public.powerhouse_revenue_flywheel_v1 TO service_role;
REVOKE ALL ON FUNCTION public.powerhouse_record_flywheel_health_v1() FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_record_flywheel_health_v1() TO service_role;
CREATE TEMP TABLE before_view AS SELECT to_jsonb(v) AS data FROM public.powerhouse_revenue_flywheel_v1 v;
CREATE TEMP TABLE before_acl AS SELECT c.relacl::text AS viewacl,p.proacl::text AS fnacl,p.prosecdef,p.proconfig,p.proowner FROM pg_class c,pg_proc p WHERE c.oid='public.powerhouse_revenue_flywheel_v1'::regclass AND p.oid='public.powerhouse_record_flywheel_health_v1()'::regprocedure;
CREATE TEMP TABLE before_columns AS SELECT attnum,attname,atttypid,atttypmod FROM pg_attribute WHERE attrelid='public.powerhouse_revenue_flywheel_v1'::regclass AND attnum>0 AND NOT attisdropped;
SELECT public.powerhouse_record_flywheel_health_v1();
CREATE TEMP TABLE before_event AS SELECT event_id,evidence,context,state FROM public.powerhouse_runtime_events;
SQL
cat "$migration"
cat <<'SQL'
DO $proof$ DECLARE e jsonb; actual jsonb; old jsonb; BEGIN
 SELECT to_jsonb(v)-'forecast_calibration_evidence',forecast_calibration_evidence INTO actual,e FROM public.powerhouse_revenue_flywheel_v1 v;
 SELECT data INTO old FROM before_view;
 IF actual IS DISTINCT FROM old THEN RAISE EXCEPTION 'FORECAST_LINEAGE_LEGACY_VIEW_CHANGED'; END IF;
 IF e->>'horizon_uncalibrated'<>'4' OR e->>'exact_lineage'<>'3' OR e->>'lineage_unverified'<>'1' OR e->>'deadline_due'<>'1' OR e->>'private_review_waiting'<>'1' OR e->>'public_reported_uncertain'<>'1' OR e->>'promotion_permitted'<>'false' THEN RAISE EXCEPTION 'FORECAST_LINEAGE_CLASSIFICATION_MISMATCH: %',e; END IF;
 IF EXISTS (SELECT 1 FROM before_columns b LEFT JOIN pg_attribute a ON a.attrelid='public.powerhouse_revenue_flywheel_v1'::regclass AND a.attnum=b.attnum WHERE a.attname IS DISTINCT FROM b.attname OR a.atttypid IS DISTINCT FROM b.atttypid OR a.atttypmod IS DISTINCT FROM b.atttypmod) OR (SELECT count(*) FROM pg_attribute WHERE attrelid='public.powerhouse_revenue_flywheel_v1'::regclass AND attnum>0 AND NOT attisdropped)<>(SELECT count(*)+1 FROM before_columns) THEN RAISE EXCEPTION 'FORECAST_LINEAGE_COLUMN_CONTRACT_CHANGED'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class c,pg_proc p,before_acl b WHERE c.oid='public.powerhouse_revenue_flywheel_v1'::regclass AND p.oid='public.powerhouse_record_flywheel_health_v1()'::regprocedure AND c.reloptions @> ARRAY['security_invoker=true'] AND c.relacl::text=b.viewacl AND p.proacl::text=b.fnacl AND p.prosecdef=b.prosecdef AND p.proconfig=b.proconfig AND p.proowner=b.proowner) THEN RAISE EXCEPTION 'FORECAST_LINEAGE_ACL_CHANGED'; END IF;
 IF has_table_privilege('anon','public.powerhouse_revenue_flywheel_v1','SELECT') OR has_table_privilege('authenticated','public.powerhouse_revenue_flywheel_v1','SELECT') OR NOT has_table_privilege('service_role','public.powerhouse_revenue_flywheel_v1','SELECT') OR has_function_privilege('anon','public.powerhouse_record_flywheel_health_v1()','EXECUTE') OR has_function_privilege('authenticated','public.powerhouse_record_flywheel_health_v1()','EXECUTE') THEN RAISE EXCEPTION 'FORECAST_LINEAGE_ACCESS_EXPANDED'; END IF;
END $proof$;
SET LOCAL ROLE service_role;
SELECT forecast_calibration_evidence FROM public.powerhouse_revenue_flywheel_v1;
SELECT public.powerhouse_record_flywheel_health_v1();
RESET ROLE;
DO $proof$ BEGIN
 IF (SELECT count(*) FROM public.powerhouse_runtime_events)<>1 OR NOT EXISTS(SELECT 1 FROM public.powerhouse_runtime_events a,before_event b WHERE a.event_id=b.event_id AND (a.evidence-'forecast_calibration_evidence')=b.evidence AND a.context=b.context AND a.state=b.state AND a.state='error' AND a.evidence->'forecast_calibration_evidence'=(SELECT forecast_calibration_evidence FROM public.powerhouse_revenue_flywheel_v1)) THEN RAISE EXCEPTION 'FORECAST_LINEAGE_ORIGINAL_EVENT_CHANGED'; END IF;
 IF (SELECT count(*) FROM public.powerhouse_forecasts)<>7 OR (SELECT count(*) FROM public.revenue_learning_obligations)<>3 OR (SELECT count(*) FROM public.powerhouse_forecast_calibration)<>1 THEN RAISE EXCEPTION 'FORECAST_LINEAGE_SOURCE_ROWS_CHANGED'; END IF;
END $proof$;
SET LOCAL TIME ZONE 'America/New_York';
DO $timezone$ BEGIN IF (SELECT forecast_calibration_evidence->>'exact_lineage' FROM public.powerhouse_revenue_flywheel_v1)<>'3' THEN RAISE EXCEPTION 'FORECAST_LINEAGE_TIMEZONE_DRIFT'; END IF; END $timezone$;
ROLLBACK;
SQL
} | psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1
echo FORECAST_CALIBRATION_LINEAGE_POSTGRES17_PROVEN
