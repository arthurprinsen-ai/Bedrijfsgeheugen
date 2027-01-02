-- One owner from idea to measurement, at most three open tasks, and a receipt by
-- someone other than the builder. Uses the existing obligations store and its
-- versioned transition; there is no new queue, scheduler or writer.
BEGIN;
CREATE FUNCTION public.powerhouse_agent_task_guard_v1()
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
  IF NEW.state IN ('CANCELLED','BLOCKED','BREACHED')
     AND nullif(btrim(coalesce(e->>'reason','')),'') IS NULL THEN
    RAISE EXCEPTION 'AGENT_TASK_REASON_REQUIRED' USING ERRCODE='23514';
  END IF;
  IF NEW.state IN ('READY','FULFILLED')
     AND (nullif(btrim(coalesce(e->>'built_by','')),'') IS NULL
       OR nullif(btrim(coalesce(e->>'live_proof','')),'') IS NULL) THEN
    RAISE EXCEPTION 'AGENT_TASK_LIVE_PROOF_REQUIRED' USING ERRCODE='23514';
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

CREATE TRIGGER powerhouse_agent_task_guard_v1
BEFORE INSERT OR UPDATE ON public.brain_obligations
FOR EACH ROW WHEN (NEW.obligation_type='AGENT_TASK')
EXECUTE FUNCTION public.powerhouse_agent_task_guard_v1();

CREATE VIEW public.powerhouse_agent_tasks_v1 WITH (security_invoker=true) AS
SELECT id,version,business_entity AS task,owner,state,
  evidence->>'goal' AS goal,evidence->>'next_action' AS next_action,evidence->>'reason' AS reason,
  evidence->>'built_by' AS built_by,evidence->>'live_proof' AS live_proof,
  evidence->>'verified_by' AS verified_by,evidence->>'outcome' AS outcome,
  created_at,updated_at,
  state IN ('OPEN','RUNNING','READY','BLOCKED') AS is_open,
  state IN ('OPEN','RUNNING','READY','BLOCKED') AND updated_at<now()-interval '3 days' AS is_stalled
FROM public.brain_obligations WHERE obligation_type='AGENT_TASK';
REVOKE ALL ON public.powerhouse_agent_tasks_v1 FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.powerhouse_agent_tasks_v1 TO service_role;
COMMENT ON VIEW public.powerhouse_agent_tasks_v1 IS 'Agent tasks: one owner, at most three open, closed only after an independent check with live proof and an outcome.';
COMMIT;
