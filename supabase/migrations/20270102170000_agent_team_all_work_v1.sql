-- All registered agents work at the same time: one task in progress per agent
-- instead of three for the whole team, and a result goes to a named colleague.
-- Extends the existing guard; no new table, queue or scheduler. Live proof, a
-- lesson, an outcome and an independent check stay required.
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
    IF NOT EXISTS (SELECT 1 FROM public.powerhouse_agent_objective_registry_v1 r WHERE r.agent_id=NEW.owner) THEN
      RAISE EXCEPTION 'AGENT_TASK_UNKNOWN_AGENT: owner must be a registered agent' USING ERRCODE='23514';
    END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended('powerhouse_agent_task_limit',0));
    -- A replay of an existing task must reach its own ON CONFLICT clause.
    IF NOT EXISTS (SELECT 1 FROM public.brain_obligations
         WHERE obligation_type='AGENT_TASK' AND capability_id=NEW.capability_id
           AND business_entity=NEW.business_entity AND business_period=NEW.business_period
           AND business_timezone=NEW.business_timezone) THEN
      -- Every agent works on one thing at a time. Work that waits for a check or
      -- a person does not stop the agent, but may not pile up either.
      IF (SELECT count(*) FROM public.brain_obligations
           WHERE obligation_type='AGENT_TASK' AND owner=NEW.owner AND state IN ('OPEN','RUNNING'))>=1
         OR (SELECT count(*) FROM public.brain_obligations
           WHERE obligation_type='AGENT_TASK' AND owner=NEW.owner AND state=ANY(c_active))>=3 THEN
        RAISE EXCEPTION 'AGENT_TASK_LIMIT_REACHED: % finishes its current task first',NEW.owner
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
  -- Working together: a result goes to a named colleague, never into the void.
  IF NEW.state='READY' AND OLD.state<>'READY'
     AND (nullif(btrim(coalesce(e->>'handoff','')),'') IS NULL
       OR e->>'handoff_to' IS NOT DISTINCT FROM NEW.owner
       OR NOT EXISTS (SELECT 1 FROM public.powerhouse_agent_objective_registry_v1 r WHERE r.agent_id=e->>'handoff_to')) THEN
    RAISE EXCEPTION 'AGENT_TASK_HANDOFF_REQUIRED: name another registered agent in handoff_to and what it can use in handoff'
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

CREATE VIEW public.powerhouse_agent_inbox_v1 WITH (security_invoker=true) AS
SELECT o.id AS task_id,o.evidence->>'handoff_to' AS agent_id,o.owner AS from_agent,o.business_entity AS task,
  o.evidence->>'handoff' AS handoff,o.evidence->>'live_proof' AS live_proof,o.state,o.updated_at
FROM public.brain_obligations o
WHERE o.obligation_type='AGENT_TASK' AND o.state IN ('READY','FULFILLED') AND o.evidence->>'handoff_to' IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.brain_obligations n
    WHERE n.obligation_type='AGENT_TASK' AND n.owner=o.evidence->>'handoff_to' AND n.evidence->>'input_from'=o.id::text);
REVOKE ALL ON public.powerhouse_agent_inbox_v1 FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.powerhouse_agent_inbox_v1 TO service_role;
COMMENT ON VIEW public.powerhouse_agent_inbox_v1 IS 'Results handed to an agent that it has not used yet. Using one means: put its task_id in evidence.input_from of the next task.';

CREATE VIEW public.powerhouse_agent_work_v1 WITH (security_invoker=true) AS
SELECT r.agent_id,cur.task AS current_task,cur.state,cur.next_action,t.last_movement_at,
  coalesce(t.waiting,0) AS waiting,coalesce(t.finished_14d,0) AS finished_14d,coalesce(t.handed_over_14d,0) AS handed_over_14d,
  (SELECT count(*)::int FROM public.powerhouse_agent_inbox_v1 i WHERE i.agent_id=r.agent_id) AS unused_handoffs,
  CASE WHEN t.last_movement_at IS NULL THEN 'NEVER_WORKED'
    WHEN t.last_movement_at>now()-interval '48 hours' THEN 'WORKING' ELSE 'IDLE' END AS work_state
FROM public.powerhouse_agent_objective_registry_v1 r
LEFT JOIN LATERAL (
  -- A task that is only OPEN was given, not worked on.
  SELECT max(o.updated_at) FILTER (WHERE o.state<>'OPEN') AS last_movement_at,
    count(*) FILTER (WHERE o.state IN ('READY','BLOCKED'))::int AS waiting,
    count(*) FILTER (WHERE o.state='FULFILLED' AND o.updated_at>now()-interval '14 days')::int AS finished_14d,
    count(*) FILTER (WHERE o.state IN ('READY','FULFILLED') AND o.evidence->>'handoff_to' IS NOT NULL
      AND o.updated_at>now()-interval '14 days')::int AS handed_over_14d
  FROM public.brain_obligations o WHERE o.obligation_type='AGENT_TASK' AND o.owner=r.agent_id) t ON true
LEFT JOIN LATERAL (
  SELECT o.business_entity AS task,o.state,o.evidence->>'next_action' AS next_action
  FROM public.brain_obligations o
  WHERE o.obligation_type='AGENT_TASK' AND o.owner=r.agent_id AND o.state IN ('OPEN','RUNNING','READY','BLOCKED')
  ORDER BY CASE o.state WHEN 'RUNNING' THEN 1 WHEN 'OPEN' THEN 2 WHEN 'READY' THEN 3 ELSE 4 END,o.updated_at DESC LIMIT 1) cur ON true;
REVOKE ALL ON public.powerhouse_agent_work_v1 FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.powerhouse_agent_work_v1 TO service_role;
COMMENT ON VIEW public.powerhouse_agent_work_v1 IS 'Does every agent really work? WORKING means a task moved in 48 hours. It says nothing about results; finished_14d does.';
COMMIT;
