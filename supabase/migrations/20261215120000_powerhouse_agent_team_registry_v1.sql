-- Powerhouse agent team registry v1.
-- Extends the existing agent objective registry (one source of truth, no parallel store) with the
-- roles that were doing work without an owner: CRO, SEO, data science/ML, innovation, sales, marketing.
-- Adds an explicit handoff contract and a health view that reads the real heartbeat (bg_gezondheid),
-- so every agent has a metric, owner components, producers/consumers and an observable status.

create or replace view public.powerhouse_agent_objective_registry_v1
with (security_invoker=true) as
select *
from (values
  ('revenue'::text,'realized_revenue_eur'::text,'max'::text,'["permission","brand","margin","contact_pressure"]'::jsonb,
    'Turns verified demand into paid customers.'::text,
    array['powerhouse-autonomous-growth-revenue','revenue-learning']::text[]),
  ('operations','verified_cycle_time_improvement','max','["quality","security","customer_impact"]'::jsonb,
    'Keeps recurring work fast and reliable.',
    array['powerhouse-cron-history-retention-v1']),
  ('cfo','verified_economic_value_eur','max','["cash_truth","margin_truth","forecast_calibration"]'::jsonb,
    'Guards cash, margin and forecast truth.',
    array['powerhouse-forecast-expiry-v1']),
  ('content','verified_pipeline_contribution_eur','max','["semantic_uniqueness","brand","consent"]'::jsonb,
    'Makes website, blog and post content from verified SEO and learning input.',
    array['powerhouse-content-orchestrator','bg-native-content-generate-daily','bg-content-lessen']),
  ('customer','verified_retention_or_expansion_value','max','["service_quality","privacy","contact_pressure"]'::jsonb,
    'Protects retention and expansion.',
    array[]::text[]),
  ('engineering','verified_quality_velocity_score','max','["security","regression","architecture_health","cost"]'::jsonb,
    'Ships fixes and features safely through CI/CD and keeps the machine green.',
    array['powerhouse-autonomous-gap-closer-v1']),
  ('cro','verified_conversion_lift_pct','max','["statistical_validity","brand","consent","traffic_quality"]'::jsonb,
    'Designs and reads landing page and funnel experiments; hands winners to content and engineering.',
    array['bg-experimentcyclus-wekelijks','powerhouse-calendar-experiment-closure-daily-v1']),
  ('seo','verified_qualified_organic_visits','max','["semantic_uniqueness","brand","search_quality_rules"]'::jsonb,
    'Finds keyword and landing page opportunities from search and external data.',
    array['powerhouse-seo-opportunity-resolver-daily','seo-opportunity-resolver','dataforseo-intelligence']),
  ('data_science_ml','verified_forecast_resolution_rate','max','["calibration","no_leakage","cost","verified_outcomes_only"]'::jsonb,
    'Builds, calibrates and resolves forecasts from website, SEO, post, portal and external data.',
    array['powerhouse-predictive-engine','powerhouse-forecast-calibrator','powerhouse-daily-compound-learning-v1']),
  ('innovation','verified_adopted_improvements','max','["security","cost","brand","reversibility"]'::jsonb,
    'Scouts new techniques in every domain and proposes small, reversible experiments.',
    array['powerhouse-autonomous-improvement-cycle-v1']),
  ('sales','verified_meetings_and_replies','max','["permission","contact_pressure","brand","consent"]'::jsonb,
    'Approaches connections from Notion with sales and content actions and learns from replies.',
    array['powerhouse-autonomous-outreach-prepare-daily','powerhouse-autonomous-outreach-dispatch-daily']),
  ('marketing','verified_social_to_site_visits','max','["brand","platform_rules","consent"]'::jsonb,
    'Distributes content over LinkedIn and Instagram and measures what brings visitors.',
    array['social-learning','powerhouse-daily-revenue-growth'])
) v(agent_id,primary_metric,direction,guardrails,role_description,owner_components);

revoke all on public.powerhouse_agent_objective_registry_v1 from public,anon,authenticated;
grant select on public.powerhouse_agent_objective_registry_v1 to service_role;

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
  ('cro','content','winning variants to apply','powerhouse_experiment_decision_queue_v1'),
  ('cro','engineering','winning variants that need site changes','powerhouse_experiment_decision_queue_v1'),
  ('innovation','engineering','small reversible technique proposals','revenue_learning_decisions'),
  ('sales','content','connection context that needs content','powerhouse_sales_learnings'),
  ('content','sales','content to use in outreach','powerhouse_content_artifacts'),
  ('engineering','seo','site and CI/CD health that affects crawling and speed','bg_gezondheid')
) v(producer_agent_id,consumer_agent_id,artifact,evidence_relation);

revoke all on public.powerhouse_agent_handoff_contract_v1 from public,anon,authenticated;
grant select on public.powerhouse_agent_handoff_contract_v1 to service_role;

create or replace view public.powerhouse_agent_team_health_v1
with (security_invoker=true) as
with owners as (
  select r.agent_id, c.component
  from public.powerhouse_agent_objective_registry_v1 r
  left join lateral unnest(r.owner_components) as c(component) on true
), last_signal as (
  select o.agent_id, o.component, g.status, g.gemeten_op
  from owners o
  left join lateral (
    select status, gemeten_op
    from public.bg_gezondheid
    where onderdeel = o.component and gemeten_op > now() - interval '2 days'
    order by gemeten_op desc
    limit 1
  ) g on o.component is not null
)
select
  agent_id,
  count(component)::int as owner_components,
  count(*) filter (where status = 'ok')::int as ok_components,
  count(*) filter (where status = 'waarschuwing')::int as warning_components,
  count(*) filter (where status = 'fout')::int as failing_components,
  count(*) filter (where component is not null and status is null)::int as silent_components,
  max(gemeten_op) as last_signal_at,
  case
    when count(component) = 0 then 'no_owner'
    when count(*) filter (where status = 'fout') > 0 then 'fout'
    when count(*) filter (where component is not null and status is null) = count(component) then 'no_signal'
    when count(*) filter (where status = 'waarschuwing') > 0
      or count(*) filter (where component is not null and status is null) > 0 then 'waarschuwing'
    else 'ok'
  end as agent_health
from last_signal
group by agent_id;

revoke all on public.powerhouse_agent_team_health_v1 from public,anon,authenticated;
grant select on public.powerhouse_agent_team_health_v1 to service_role;

comment on view public.powerhouse_agent_team_health_v1 is
  'Per agent: owner components and their latest bg_gezondheid status. no_owner means the role has no component doing its work yet.';
comment on view public.powerhouse_agent_handoff_contract_v1 is
  'Who hands which artifact to whom. A handoff only counts when the evidence relation holds a verified row.';
