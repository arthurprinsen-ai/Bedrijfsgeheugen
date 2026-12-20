BEGIN;
-- 2026-12-20, owner read-only production observation (#6563): the current
-- intern.bg_experimenten_beoordelen() reads ACTIVE rows with meetpunt and
-- onderdeel, comparing basislijn to tijdens without a holdout. Keep controlled
-- proposals out of its input, including direct writes and legacy approvals.
-- Validate existing rows too. A conflict aborts this migration without rewriting data.
ALTER TABLE public.social_experiments ADD CONSTRAINT cro_controlled_proposal_only
CHECK (comparison_scope->>'evaluation' IS DISTINCT FROM 'controlled_only' OR (
  status IN ('PLANNED','INSUFFICIENT_EVIDENCE','ROLLED_BACK')
  AND basislijn IS NULL AND resultaat IS NULL AND advies IS NULL AND learning_id IS NULL
  AND (besluit IS NULL OR (status='ROLLED_BACK' AND besluit='afgewezen'))
));

CREATE FUNCTION intern.bg_keep_controlled_scope() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $guard$
BEGIN
  IF OLD.comparison_scope->>'evaluation'='controlled_only' AND
     (NEW.comparison_scope IS DISTINCT FROM OLD.comparison_scope OR
      NEW.experiment_id IS DISTINCT FROM OLD.experiment_id OR
      NEW.tenant_id IS DISTINCT FROM OLD.tenant_id) THEN
    RAISE EXCEPTION 'CRO_CONTROLLED_SCOPE_IMMUTABLE';
  END IF;
  RETURN NEW;
END;
$guard$;
REVOKE ALL ON FUNCTION intern.bg_keep_controlled_scope() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER bg_keep_controlled_scope BEFORE UPDATE ON public.social_experiments
FOR EACH ROW WHEN (OLD.comparison_scope->>'evaluation'='controlled_only')
EXECUTE FUNCTION intern.bg_keep_controlled_scope();

COMMIT;
