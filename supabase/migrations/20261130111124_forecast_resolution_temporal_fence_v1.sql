-- Preserve the existing first-party resolution view, columns, scope and grants.
-- An observed outcome must strictly follow the forecast creation instant.
-- Historical calibrations and forecast rows are not modified.
create or replace view public.powerhouse_forecast_resolution_candidates_v3
with (security_invoker = true) as
SELECT DISTINCT ON (f.forecast_id) f.forecast_id,
    f.probability,
    f.expected_lead_days,
    f.horizon_start,
    f.horizon_end,
    o.outcome_id,
    o.outcome_type,
    o.occurred_at AS actual_event_at,
    1 AS outcome_value,
    jsonb_build_object('resolution_source', 'powerhouse_sales_outcomes', 'outcome_id', o.outcome_id, 'outcome_type', o.outcome_type, 'outcome_dedupe_key', o.dedupe_key, 'outcome_evidence', o.evidence) AS resolution_evidence
   FROM public.powerhouse_forecasts f
     JOIN public.powerhouse_sales_outcomes o ON f.scope = 'person'::text AND NULLIF(f.scope_key, ''::text) IS NOT NULL AND o.person_key = f.scope_key OR f.scope = 'company'::text AND NULLIF(f.scope_key, ''::text) IS NOT NULL AND lower(o.company_key) = lower(f.scope_key)
  WHERE f.topic_key = 'commercial_progression'::text AND o.occurred_at > f.created_at AND o.occurred_at::date >= f.horizon_start AND o.occurred_at::date <= f.horizon_end AND (o.outcome_type = ANY (ARRAY['reply'::text, 'meeting_booked'::text, 'proposal_accepted'::text, 'order_created'::text, 'payment_received'::text, 'opportunity_won'::text])) AND NOT (EXISTS ( SELECT 1
           FROM public.powerhouse_forecast_calibration c
          WHERE c.forecast_id = f.forecast_id AND c.outcome_value IS NOT NULL))
  ORDER BY f.forecast_id, o.occurred_at;

-- Reassert the existing internal-only privileges on the replaced view.
revoke all on public.powerhouse_forecast_resolution_candidates_v3 from public, anon, authenticated;
grant select on public.powerhouse_forecast_resolution_candidates_v3 to service_role;
