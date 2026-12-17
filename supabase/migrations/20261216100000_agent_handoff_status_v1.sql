-- Powerhouse agent handoff status v1.
-- The handoff contract said who hands what to whom; nothing showed whether anything arrives.
-- This view reads the newest real row per evidence relation. It measures supply by the producer,
-- not consumption by the receiver, and never writes data.

create or replace view public.powerhouse_agent_handoff_status_v1
with (security_invoker=true) as
with evidence as (
  select 'bg_zoekwoordkansen'::text as evidence_relation, count(*) as evidence_rows, max(opgehaald_op) as last_evidence_at
    from public.bg_zoekwoordkansen
  union all
  select 'powerhouse_content_artifacts', count(*), max(updated_at) from public.powerhouse_content_artifacts
  union all
  select 'social_learnings', count(*), max(updated_at) from public.social_learnings
  union all
  -- this relation has no timestamp, so it can only show EMPTY or UNDATED
  select 'powerhouse_experiment_effect_estimates_v1', count(*), null::timestamptz
    from public.powerhouse_experiment_effect_estimates_v1
  union all
  select 'powerhouse_forecast_calibration', count(*), max(measured_at)
    from public.powerhouse_forecast_calibration where outcome_value is not null
  union all
  select 'powerhouse_experiment_decision_queue_v1', count(*), max(coalesce(ended_at, started_at))
    from public.powerhouse_experiment_decision_queue_v1 where besluit is not null
  union all
  select 'revenue_learning_decisions', count(*), max(recorded_at) from public.revenue_learning_decisions
  union all
  select 'powerhouse_sales_learnings', count(*), max(updated_at) from public.powerhouse_sales_learnings
  union all
  select 'bg_gezondheid', count(*), max(gemeten_op) from public.bg_gezondheid
  union all
  select 'powerhouse_external_signal_daily_v1', count(*), max(signal_date)::timestamptz
    from public.powerhouse_external_signal_daily_v1
  union all
  select 'powerhouse_external_signal_brief_v1', count(*), max(published_at) from public.powerhouse_external_signal_brief_v1
)
select
  c.producer_agent_id,
  c.consumer_agent_id,
  c.artifact,
  c.evidence_relation,
  e.evidence_rows,
  e.last_evidence_at,
  case
    when e.evidence_relation is null then 'UNMEASURED'
    when e.evidence_rows = 0 then 'EMPTY'
    when e.last_evidence_at is null then 'UNDATED'
    when e.last_evidence_at >= now() - interval '7 days' then 'PRODUCING'
    else 'STALE'
  end as handoff_state
from public.powerhouse_agent_handoff_contract_v1 c
left join evidence e using (evidence_relation);

revoke all on public.powerhouse_agent_handoff_status_v1 from public,anon,authenticated;
grant select on public.powerhouse_agent_handoff_status_v1 to service_role;

comment on view public.powerhouse_agent_handoff_status_v1 is
  'Per contracted handoff: newest producer evidence. PRODUCING means supply within 7 days; it does not prove the receiver used it.';
