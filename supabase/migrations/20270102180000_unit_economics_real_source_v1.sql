-- powerhouse_unit_economics_v1 was always empty: it filtered on status 'executed',
-- which the status check on powerhouse_sales_actions does not allow. Finished work is 'done'.
-- It also read costs from the action evidence while costs are recorded in
-- powerhouse_action_economics, and it showed an unknown cost as 0.
-- No cost is added here. Unknown stays NULL.
BEGIN;
CREATE OR REPLACE VIEW public.powerhouse_unit_economics_v1
WITH (security_invoker=true) AS
WITH economics AS (
  SELECT e.action_id,
         CASE WHEN count(e.provider_cost_eur)+count(e.external_cost_eur)>0
              THEN coalesce(sum(e.provider_cost_eur),0)+coalesce(sum(e.external_cost_eur),0) END AS observed_cost_eur,
         sum(e.human_minutes) AS human_minutes
  FROM public.powerhouse_action_economics e
  GROUP BY e.action_id
), outcome AS (
  SELECT o.action_id, count(*) AS outcome_count, coalesce(sum(o.revenue_eur),0)::numeric AS realized_revenue_eur
  FROM public.powerhouse_sales_outcomes o
  GROUP BY o.action_id
)
SELECT
  a.channel,
  a.action_type,
  count(*) AS executed_actions,
  count(*) FILTER (WHERE o.outcome_count>0) AS actions_with_outcome,
  sum(e.observed_cost_eur)::numeric AS observed_cost_eur,
  sum(e.human_minutes)::numeric AS observed_human_minutes,
  coalesce(sum(o.realized_revenue_eur),0)::numeric AS realized_revenue_eur,
  CASE WHEN count(e.observed_cost_eur)=count(*) AND sum(e.observed_cost_eur)>0
       THEN round(coalesce(sum(o.realized_revenue_eur),0)/sum(e.observed_cost_eur),4) END AS revenue_per_cost_eur,
  CASE WHEN count(e.observed_cost_eur)=0 THEN 'insufficient_evidence'
       WHEN count(e.observed_cost_eur)<count(*) THEN 'partial'
       ELSE 'observed' END AS cost_data_state,
  max(a.executed_at) AS last_action_at
FROM public.powerhouse_sales_actions a
LEFT JOIN economics e ON e.action_id=a.action_id
LEFT JOIN outcome o ON o.action_id=a.action_id
WHERE a.status='done'
GROUP BY a.channel,a.action_type;

REVOKE ALL ON public.powerhouse_unit_economics_v1 FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.powerhouse_unit_economics_v1 TO service_role;

-- The cfo handoff promises cost per channel. Rows without any cost must not turn it PRODUCING.
DO $do$
DECLARE
  v_def text := pg_get_viewdef('public.powerhouse_agent_handoff_status_v1'::regclass);
  c_old constant text := 'FROM powerhouse_unit_economics_v1';
  c_new constant text := 'FROM powerhouse_unit_economics_v1 WHERE powerhouse_unit_economics_v1.observed_cost_eur IS NOT NULL';
BEGIN
  IF (length(v_def)-length(replace(v_def,c_old,'')))/length(c_old)<>1 THEN
    RAISE EXCEPTION 'UNIT_ECONOMICS_HANDOFF_ANCHOR_NOT_UNIQUE';
  END IF;
  EXECUTE 'CREATE OR REPLACE VIEW public.powerhouse_agent_handoff_status_v1 WITH (security_invoker=true) AS '
    ||replace(v_def,c_old,c_new);
END
$do$;
REVOKE ALL ON public.powerhouse_agent_handoff_status_v1 FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.powerhouse_agent_handoff_status_v1 TO service_role;
COMMIT;
