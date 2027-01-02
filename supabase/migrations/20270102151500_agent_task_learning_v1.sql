-- A handoff keeps its context and a finished task leaves a lesson the next
-- builder reads first. Extends the existing agent task guard; no new table,
-- queue or scheduler. Every earlier requirement stays.
BEGIN;
CREATE OR REPLACE FUNCTION public.powerhouse_agent_task_guard_v1()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'pg_catalog', 'public'
AS $guard$
DECLARE
  c_active constant text[] := ARRAY['OPEN','RUNNING','READY','BLOCKED'];
  e jsonb := coalesce(NEW.evidence,'{}'::jsonb);
BEGIN
  IF nullif(btrim(coalesce(NEW.owner,'')),'') IS NULL THEN
    RAISE EXCEPTION 'AGENT_TASK_OWNER_REQUIRED' USING ERRCODE='23514';
  END IF;

  IF TG_OP='INSERT' THEN
    IF NEW.state<>'OPEN' THEN
      RAISE EXCEPTION 'AGENT_TASK_STARTS_OPEN' USING ERRCODE='23514';
    END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended('powerhouse_agent_task_limit',0));
    IF (SELECT count(*) FROM public.brain_obligations
         WHERE obligation_type='AGENT_TASK' AND state=ANY(c_active))>=3 THEN
      -- A replay of an existing task must reach its own ON CONFLICT clause.
      IF NOT EXISTS (SELECT 1 FROM public.brain_obligations
         WHERE obligation_type='AGENT_TASK' AND capability_id=NEW.capability_id
           AND business_entity=NEW.business_entity AND business_period=NEW.business_period
           AND business_timezone=NEW.business_timezone) THEN
        RAISE EXCEPTION 'AGENT_TASK_LIMIT_REACHED: finish or cancel one of the three open tasks first'
          USING ERRCODE='23514';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF NOT OLD.state=ANY(c_active) AND NEW.state IS DISTINCT FROM OLD.state THEN
    RAISE EXCEPTION 'AGENT_TASK_TERMINAL' USING ERRCODE='23514';
  END IF;

  -- The transition function replaces evidence as a whole. A receiver that sends
  -- only its own fields must not erase what the sender handed over.
  e := coalesce(OLD.evidence,'{}'::jsonb) || e;
  IF NEW.state<>'FULFILLED' THEN
    e := e - 'verified_by';
  END IF;

  IF OLD.state='READY' AND NEW.state='RUNNING' THEN
    IF nullif(btrim(coalesce(NEW.evidence->>'reason','')),'') IS NULL
       OR nullif(btrim(coalesce(NEW.evidence->>'next_action','')),'') IS NULL THEN
      RAISE EXCEPTION 'AGENT_TASK_RETURN_NEEDS_REASON_AND_NEXT_ACTION' USING ERRCODE='23514';
    END IF;
    -- Keep the rejected proof as history; it may not serve as proof again.
    e := jsonb_set(e - 'live_proof' - 'outcome','{returns}',
      coalesce(OLD.evidence->'returns','[]'::jsonb) || jsonb_build_object(
        'at',now(),'reason',NEW.evidence->>'reason','rejected_proof',OLD.evidence->>'live_proof'));
  END IF;
  NEW.evidence := e;

  IF NEW.state IN ('CANCELLED','BLOCKED','BREACHED')
     AND nullif(btrim(coalesce(e->>'reason','')),'') IS NULL THEN
    RAISE EXCEPTION 'AGENT_TASK_REASON_REQUIRED' USING ERRCODE='23514';
  END IF;
  IF NEW.state IN ('READY','FULFILLED')
     AND (nullif(btrim(coalesce(e->>'built_by','')),'') IS NULL
       OR nullif(btrim(coalesce(e->>'live_proof','')),'') IS NULL) THEN
    RAISE EXCEPTION 'AGENT_TASK_LIVE_PROOF_REQUIRED' USING ERRCODE='23514';
  END IF;
  IF NEW.state IN ('READY','FULFILLED') AND OLD.state<>'FULFILLED'
     AND (nullif(btrim(coalesce(e->>'lesson','')),'') IS NULL
       OR nullif(btrim(coalesce(e->>'lesson_ref','')),'') IS NULL) THEN
    RAISE EXCEPTION 'AGENT_TASK_LESSON_REQUIRED: say what the next builder does differently and where it is recorded'
      USING ERRCODE='23514';
  END IF;
  IF NEW.state='FULFILLED' AND OLD.state<>'FULFILLED' THEN
    IF OLD.state<>'READY' THEN
      RAISE EXCEPTION 'AGENT_TASK_MUST_BE_READY_FIRST' USING ERRCODE='23514';
    END IF;
    IF e->>'built_by' IS DISTINCT FROM OLD.evidence->>'built_by'
       OR nullif(btrim(coalesce(e->>'verified_by','')),'') IS NULL
       OR e->>'verified_by'=e->>'built_by' THEN
      RAISE EXCEPTION 'AGENT_TASK_INDEPENDENT_CHECK_REQUIRED' USING ERRCODE='23514';
    END IF;
    IF nullif(btrim(coalesce(e->>'outcome','')),'') IS NULL THEN
      RAISE EXCEPTION 'AGENT_TASK_OUTCOME_REQUIRED' USING ERRCODE='23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$guard$;
REVOKE ALL ON FUNCTION public.powerhouse_agent_task_guard_v1() FROM PUBLIC,anon,authenticated;

CREATE VIEW public.powerhouse_agent_lessons_v1 WITH (security_invoker=true) AS
SELECT id,business_entity AS task,state,
  evidence->>'lesson' AS lesson,evidence->>'lesson_ref' AS lesson_ref,
  evidence->>'outcome' AS outcome,evidence->>'reason' AS reason,
  coalesce(jsonb_array_length(evidence->'returns'),0) AS times_returned,
  evidence->'returns' AS returns,
  round((extract(epoch FROM updated_at-created_at)/86400)::numeric,1) AS days_to_close,
  updated_at AS closed_at
FROM public.brain_obligations
WHERE obligation_type='AGENT_TASK'
  AND (state IN ('FULFILLED','CANCELLED') OR jsonb_array_length(coalesce(evidence->'returns','[]'::jsonb))>0);
REVOKE ALL ON public.powerhouse_agent_lessons_v1 FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.powerhouse_agent_lessons_v1 TO service_role;
COMMENT ON VIEW public.powerhouse_agent_lessons_v1 IS 'What finished, cancelled and returned agent tasks taught. A builder reads this before choosing a task.';
COMMIT;
