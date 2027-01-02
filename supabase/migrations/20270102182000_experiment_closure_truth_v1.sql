-- The daily experiment closure told an untruth and missed one group.
-- Measured on 2 January 2027: 170 expired calendar rows carried the decision
-- 'verlopen_zonder_uitvoering' (not carried out). 111 of them were the second copy
-- of a canonical row and 49 had published work. Only 10 calendar days had none.
-- Planned experiments outside the calendar had no end at all: four had passed
-- their whole planned period without ever starting.
-- The function keeps its name, schedule and grants. No closure is a win or a loss.
-- The previous decision of every corrected row stays in resultaat.closure_truth_v1.
BEGIN;
CREATE OR REPLACE FUNCTION public.powerhouse_close_stale_calendar_experiments_v1(p_now timestamptz DEFAULT now())
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE v_planned int; v_active int; v_corrected int; v_unstarted int;
BEGIN
  -- Calendar rows: expired and never activated, or closed earlier as not carried out.
  -- The second group is checked again because publication proof can arrive late.
  WITH expired AS (
    SELECT e.tenant_id, e.experiment_id, e.status, e.besluit,
      CASE
        WHEN e.tenant_id <> 'canonical' AND EXISTS (
          SELECT 1 FROM public.social_experiments c
          WHERE c.tenant_id = 'canonical' AND c.experiment_id = e.experiment_id)
          THEN 'dubbele_kalenderregel'
        WHEN EXISTS (
          SELECT 1 FROM public.bg_post_kenmerken k
          JOIN public.social_posts p ON p.post_id = k.post_key
          WHERE k.experiment_id = e.experiment_id AND p.published_at IS NOT NULL)
          OR EXISTS (
          SELECT 1 FROM public.content_publication_obligations o
          WHERE o.experiment_id = e.experiment_id AND o.published_at IS NOT NULL
            AND o.status IN ('PUBLISHED', 'LIVE_PROVEN', 'MEASURED', 'LEARNED'))
          THEN 'uitgevoerd_zonder_meetpunt'
        ELSE 'verlopen_zonder_uitvoering'
      END AS waarheid
    FROM public.social_experiments e
    WHERE e.experiment_id LIKE 'rci-%'
      AND e.calendar_date < (p_now AT TIME ZONE 'Europe/Amsterdam')::date - 1
      AND (e.status = 'PLANNED'
        OR (e.status = 'INSUFFICIENT_EVIDENCE' AND e.besluit = 'verlopen_zonder_uitvoering'))
  ), c AS (
    UPDATE public.social_experiments e
       SET status = 'INSUFFICIENT_EVIDENCE', besluit = x.waarheid,
           besloten_op = coalesce(e.besloten_op, p_now), ended_at = coalesce(e.ended_at, p_now),
           resultaat = CASE WHEN x.status = 'PLANNED' THEN e.resultaat
             ELSE coalesce(e.resultaat, '{}'::jsonb) || jsonb_build_object('closure_truth_v1',
               jsonb_build_object('previous_besluit', x.besluit, 'previous_updated_at', e.updated_at, 'corrected_at', p_now)) END,
           updated_at = p_now
      FROM expired x
     WHERE e.tenant_id = x.tenant_id AND e.experiment_id = x.experiment_id
       AND (x.status = 'PLANNED' OR x.besluit IS DISTINCT FROM x.waarheid)
    RETURNING x.status AS oude_status)
  SELECT count(*) FILTER (WHERE oude_status = 'PLANNED'), count(*) FILTER (WHERE oude_status <> 'PLANNED')
    INTO v_planned, v_corrected FROM c;

  WITH c AS (
    UPDATE public.social_experiments
       SET status = 'INSUFFICIENT_EVIDENCE', besluit = 'geen_meetpunt_na_14_dagen',
           besloten_op = p_now, ended_at = p_now, updated_at = p_now
     WHERE experiment_id LIKE 'rci-%' AND status = 'ACTIVE' AND meetpunt IS NULL
       AND coalesce(started_at, created_at) < p_now - interval '14 days'
    RETURNING 1)
  SELECT count(*) INTO v_active FROM c;

  -- Other experiments: nobody approved or started them and the whole planned period
  -- is over. This never starts, approves or judges one; a new proposal stays possible.
  -- Approved, running, price-controlled and already published ones are left alone.
  WITH c AS (
    UPDATE public.social_experiments e
       SET status = 'INSUFFICIENT_EVIDENCE', besluit = 'verlopen_zonder_uitvoering',
           besloten_op = p_now, ended_at = p_now,
           resultaat = coalesce(e.resultaat, '{}'::jsonb) || jsonb_build_object('closure_truth_v1',
             jsonb_build_object('previous_status', e.status, 'previous_besluit', e.besluit,
               'previous_updated_at', e.updated_at, 'carried_out', false, 'closed_at', p_now)),
           updated_at = p_now
     WHERE e.experiment_id NOT LIKE 'rci-%' AND e.status = 'PLANNED' AND e.besluit IS NULL
       AND (e.comparison_scope->>'evaluation') IS DISTINCT FROM 'controlled_only'
       AND e.looptijd_dagen > 0
       AND coalesce(e.started_at, e.created_at) + make_interval(days => e.looptijd_dagen) < p_now
       AND NOT EXISTS (
         SELECT 1 FROM public.bg_post_kenmerken k
         JOIN public.social_posts p ON p.post_id = k.post_key
         WHERE k.experiment_id = e.experiment_id AND p.published_at IS NOT NULL)
    RETURNING 1)
  SELECT count(*) INTO v_unstarted FROM c;

  RETURN jsonb_build_object('closed_planned', v_planned, 'closed_active', v_active,
    'corrected_decision', v_corrected, 'closed_unstarted', v_unstarted, 'at', p_now);
END $$;
REVOKE ALL ON FUNCTION public.powerhouse_close_stale_calendar_experiments_v1(timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_close_stale_calendar_experiments_v1(timestamptz) TO service_role;

-- Same two columns first; the new ones make the missed groups visible.
CREATE OR REPLACE VIEW public.powerhouse_calendar_experiment_staleness_v1 WITH (security_invoker = true) AS
SELECT count(*) FILTER (WHERE experiment_id LIKE 'rci-%' AND status = 'PLANNED' AND calendar_date < current_date - 1) AS stale_planned,
       count(*) FILTER (WHERE experiment_id LIKE 'rci-%' AND status = 'ACTIVE' AND meetpunt IS NULL AND coalesce(started_at, created_at) < now() - interval '14 days') AS stale_active,
       count(*) FILTER (WHERE experiment_id NOT LIKE 'rci-%' AND status = 'PLANNED' AND besluit IS NULL
         AND (comparison_scope->>'evaluation') IS DISTINCT FROM 'controlled_only' AND looptijd_dagen > 0
         AND coalesce(started_at, created_at) + make_interval(days => looptijd_dagen) < now() - interval '1 day') AS stale_unstarted,
       count(*) FILTER (WHERE besluit = 'verlopen_zonder_uitvoering') AS not_carried_out,
       count(*) FILTER (WHERE besluit = 'dubbele_kalenderregel') AS duplicate_rows
  FROM public.social_experiments;
REVOKE ALL ON public.powerhouse_calendar_experiment_staleness_v1 FROM public, anon, authenticated;
GRANT SELECT ON public.powerhouse_calendar_experiment_staleness_v1 TO service_role;

SELECT public.powerhouse_close_stale_calendar_experiments_v1();
COMMIT;
