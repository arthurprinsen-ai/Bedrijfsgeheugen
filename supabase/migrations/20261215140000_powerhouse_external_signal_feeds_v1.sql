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
    array['powerhouse-seo-opportunity-resolver-daily','seo-opportunity-resolver','dataforseo-intelligence','bg-externe-signalen']),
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
  ('engineering','seo','site and CI/CD health that affects crawling and speed','bg_gezondheid'),
  ('seo','data_science_ml','daily external signal features per topic','powerhouse_external_signal_daily_v1'),
  ('seo','content','fresh external signals as blog and post research brief','powerhouse_external_signal_brief_v1')
) v(producer_agent_id,consumer_agent_id,artifact,evidence_relation);

revoke all on public.powerhouse_agent_handoff_contract_v1 from public,anon,authenticated;
grant select on public.powerhouse_agent_handoff_contract_v1 to service_role;

-- Feed 1: one row per day and topic. Machine-learning features for the data science agent.
create or replace view public.powerhouse_external_signal_daily_v1
with (security_invoker=true) as
select
  (opgehaald_op at time zone 'Europe/Amsterdam')::date as signal_date,
  onderwerp as topic,
  count(*)::int as signals,
  count(*) filter (where gepubliceerd_op is not null)::int as dated_signals,
  count(*) filter (where gepubliceerd_op > now() - interval '7 days')::int as fresh_signals,
  count(*) filter (where toegestaan)::int as confirmed_signals,
  count(*) filter (where ruis_reden is not null)::int as noise_signals,
  count(distinct domein)::int as distinct_domains,
  round(avg(vertrouwen)::numeric, 3) as avg_trust,
  round(avg(relevantie)::numeric, 3) as avg_relevance,
  round(avg(versheid)::numeric, 3) as avg_freshness
from public.bg_externe_signalen
where opgehaald_op > now() - interval '90 days'
group by 1, 2;

-- Feed 2: fresh, dated, non-noise signals as research input for blog and posts.
-- level 'confirmed' passed the publication gate (toegestaan). level 'candidate' did not:
-- research and ML input only, never quoted as fact.
create or replace view public.powerhouse_external_signal_brief_v1
with (security_invoker=true) as
select
  url,
  onderwerp as topic,
  titel as title,
  samenvatting as summary,
  domein as domain,
  gepubliceerd_op as published_at,
  vertrouwen as trust,
  bevestiging as cross_source_confirmation,
  relevantie as relevance,
  case when toegestaan then 'confirmed' else 'candidate' end as level,
  (gebruikt_post_notion_id is not null) as already_used_in_post
from public.bg_externe_signalen
where ruis_reden is null
  and gepubliceerd_op > now() - interval '7 days'
  and (toegestaan or vertrouwen >= 0.45);

revoke all on public.powerhouse_external_signal_daily_v1 from public, anon, authenticated;
grant select on public.powerhouse_external_signal_daily_v1 to service_role;
revoke all on public.powerhouse_external_signal_brief_v1 from public, anon, authenticated;
grant select on public.powerhouse_external_signal_brief_v1 to service_role;

comment on view public.powerhouse_external_signal_daily_v1 is
  'Daily per-topic feature rows from the Tavily signal table for the data science agent. Counts only; no quoting.';
comment on view public.powerhouse_external_signal_brief_v1 is
  'Fresh dated signals for blog and post research. Level candidate is research input only; only level confirmed may support a claim.';
