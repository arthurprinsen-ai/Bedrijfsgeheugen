-- CRO winner handoffs were measured on the open decision queue, which by definition has no decided rows.
-- They now count completed experiments with a positive (exploratory) result.

create or replace view public.powerhouse_agent_handoff_contract_v1
with (security_invoker=true) as
select *
from (values
  ('seo'::text,'content'::text,'keyword and landing page opportunities'::text,'bg_zoekwoordkansen'::text),
  ('seo','cro','landing pages worth testing','bg_zoekwoordkansen'),
  ('content','marketing','blog and post drafts that passed the quality gate','powerhouse_content_artifacts'),
  ('marketing','data_science_ml','post and visit outcomes','social_learnings'),
  ('cro','data_science_ml','experiment effect estimates','powerhouse_experiment_effect_estimates_v1'),
  ('data_science_ml','seo','calibrated priority per keyword','powerhouse_forecast_calibration'),
  ('data_science_ml','content','calibrated topic and hook priority','powerhouse_forecast_calibration'),
  ('data_science_ml','sales','calibrated reply and meeting likelihood','powerhouse_forecast_calibration'),
  ('data_science_ml','cro','calibrated test priority','powerhouse_forecast_calibration'),
  ('cro','content','winning variants to apply','social_experiments'),
  ('cro','engineering','winning variants that need site changes','social_experiments'),
  ('innovation','engineering','small reversible technique proposals','powerhouse_optimization_candidate_v1'),
  ('sales','content','connection context that needs content','powerhouse_sales_learnings'),
  ('content','sales','content to use in outreach','powerhouse_content_artifacts'),
  ('engineering','seo','site and CI/CD health that affects crawling and speed','bg_gezondheid'),
  ('seo','data_science_ml','daily external signal features per topic','powerhouse_external_signal_daily_v1'),
  ('seo','content','fresh external signals as blog and post research brief','powerhouse_external_signal_brief_v1'),
  ('revenue','cfo','paid orders with evidence','powerhouse_sales_outcomes'),
  ('cfo','revenue','margin and cost per channel','powerhouse_unit_economics_v1'),
  ('operations','engineering','recurring failures to repair','brain_failure_registry'),
  ('customer','sales','expansion opportunities at paying customers','powerhouse_customer_expansion_v1')
) v(producer_agent_id,consumer_agent_id,artifact,evidence_relation);

revoke all on public.powerhouse_agent_handoff_contract_v1 from public,anon,authenticated;
grant select on public.powerhouse_agent_handoff_contract_v1 to service_role;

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
  -- the estimates carry no timestamp; their date comes from the assignments they are built from
  select 'powerhouse_experiment_effect_estimates_v1', count(*),
    (select max(updated_at) from public.powerhouse_experiment_assignments)
    from public.powerhouse_experiment_effect_estimates_v1
  union all
  select 'powerhouse_forecast_calibration', count(*), max(measured_at)
    from public.powerhouse_forecast_calibration where outcome_value is not null
  union all
  -- the decision queue only holds undecided experiments, so winners are read at the source
  select 'social_experiments', count(*), max(ended_at)::timestamptz
    from public.social_experiments where status = 'COMPLETE' and besluit = 'verkennend_positief'
  union all
  select 'revenue_learning_decisions', count(*), max(recorded_at) from public.revenue_learning_decisions
  union all
  select 'powerhouse_optimization_candidate_v1', count(*), max(created_at) from public.powerhouse_optimization_candidate_v1
  union all
  -- only rows with realised money count as revenue supply
  select 'powerhouse_sales_outcomes', count(*), max(occurred_at) from public.powerhouse_sales_outcomes where revenue_eur > 0
  union all
  select 'powerhouse_unit_economics_v1', count(*), max(last_action_at) from public.powerhouse_unit_economics_v1
  union all
  select 'brain_failure_registry', count(*), max(last_seen_at) from public.brain_failure_registry
  union all
  select 'powerhouse_customer_expansion_v1', count(*), max(last_revenue_at) from public.powerhouse_customer_expansion_v1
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
