-- Two gaps in the agent task guard, both seen on 2 January 2027.
-- 1. Only a new task needed a registered owner; a later update could write any text there.
-- 2. The check on approving your own work compared with the last builder name only.
-- Every earlier requirement stays. No task is closed, approved or moved by this migration.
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

  -- The owner is the agent that does the work, also after a transfer. On 2 January 2027 a
  -- status text landed in the owner argument and the security agent lost its own task.
  IF NEW.owner IS DISTINCT FROM OLD.owner
     AND NOT EXISTS (SELECT 1 FROM public.powerhouse_agent_objective_registry_v1 r WHERE r.agent_id=NEW.owner) THEN
    RAISE EXCEPTION 'AGENT_TASK_UNKNOWN_AGENT: owner must be a registered agent' USING ERRCODE='23514';
  END IF;

  -- The transition function replaces evidence as a whole. A receiver that sends
  -- only its own fields must not erase what the sender handed over.
  e := coalesce(OLD.evidence,'{}'::jsonb) || e;
  -- Everybody who ever built this task stays known, so a change of name cannot open
  -- the way to approving your own work. The list itself cannot be written by a caller.
  e := e - 'builders';
  IF nullif(btrim(coalesce(e->>'built_by','')),'') IS NOT NULL OR OLD.evidence ? 'builders' THEN
    e := e || jsonb_build_object('builders',(
      SELECT coalesce(jsonb_agg(DISTINCT b.name),'[]'::jsonb) FROM (
        SELECT jsonb_array_elements_text(coalesce(OLD.evidence->'builders','[]'::jsonb)) AS name
        UNION SELECT OLD.evidence->>'built_by'
        UNION SELECT e->>'built_by') b
      WHERE nullif(btrim(coalesce(b.name,'')),'') IS NOT NULL));
  END IF;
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
       OR e->'builders' ? btrim(e->>'verified_by') THEN
      RAISE EXCEPTION 'AGENT_TASK_INDEPENDENT_CHECK_REQUIRED' USING ERRCODE='23514';
    END IF;
    IF nullif(btrim(coalesce(e->>'outcome','')),'') IS NULL THEN
      RAISE EXCEPTION 'AGENT_TASK_OUTCOME_REQUIRED' USING ERRCODE='23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$guard$;
COMMIT;
