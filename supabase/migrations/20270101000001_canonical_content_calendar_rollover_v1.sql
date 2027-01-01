-- Roll over the original canonical daily calendar. No new scheduler, owner, publishing action, or learning claim.
-- Seed semantics: 20260911101107; four-channel contract: 20260914105642.
-- The static policy values reproduce the current original calendar, not prior content or outcomes.
do $preflight$
begin
  if (select md5(p.prosrc) from pg_catalog.pg_proc p
      where p.oid=pg_catalog.to_regprocedure('public.sync_content_publication_obligations(date,date)'))
    is distinct from 'd6c5580891a272dd8bb357a102ddce61' then
    raise exception 'CANONICAL_CONTENT_CALENDAR_SOURCE_DRIFT';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_proc p
    where p.oid=pg_catalog.to_regprocedure('public.sync_content_publication_obligations(date,date)')
      and pg_catalog.pg_get_userbyid(p.proowner)='postgres'
      and p.prosecdef and p.provolatile='v'
      and p.prorettype='integer'::regtype and p.pronargdefaults=2
      and p.proconfig=array['search_path=public']
      and p.proacl is not null
      and (select count(*) from pg_catalog.aclexplode(p.proacl))=2
      and (select count(distinct a.grantee) from pg_catalog.aclexplode(p.proacl) a
           where a.grantor=p.proowner and not a.is_grantable and a.privilege_type='EXECUTE'
             and pg_catalog.pg_get_userbyid(a.grantee) in ('postgres','service_role'))=2
  ) then
    raise exception 'CANONICAL_CONTENT_CALENDAR_AUTHORITY_DRIFT';
  end if;
end
$preflight$;

CREATE OR REPLACE FUNCTION public.sync_content_publication_obligations(p_from date DEFAULT (timezone('Europe/Amsterdam'::text, now()))::date, p_to date DEFAULT (timezone('Europe/Amsterdam'::text, now()))::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_count integer := 0;
 v_day date := (timezone('Europe/Amsterdam',now()))::date;
begin
 if p_from is null or p_to is null or p_to<p_from then raise exception 'INVALID_PUBLICATION_RANGE'; end if;
 -- Only today's missing canonical slot can be created. Historical and future calls retain the original behavior.
 if v_day >= date '2027-01-01' and v_day between p_from and p_to then
   insert into public.social_experiments(
     tenant_id,experiment_id,hypothesis,primary_metric,comparison_scope,started_at,status,
     recipe,source_signals,commercial_hypothesis,target_channels,calendar_date
   )
   select 'canonical',p.experiment_id,p.hypothesis,p.primary_metric,p.comparison_scope,
     p.calendar_date::timestamp at time zone 'Europe/Amsterdam','PLANNED',
     p.recipe,p.source_signals,p.commercial_hypothesis,p.target_channels,p.calendar_date
   from (
     -- BEGIN CANONICAL POLICY REPLAY
     with day_index as (
  select calendar_date,(calendar_date-date '2026-09-12')::integer as day_index
  from (select v_day as calendar_date) as calendar_days
), planned as (
  select calendar_date,
    (array['standup_recognition','latent_problem_activation','diagnostic_fomo','proof_case','carousel_practical','seo_opportunity','offer_ladder','authority_contrarian','category_entry_point','mental_availability','social_proof','loss_framing','friction_reduction','distinctive_asset'])[1+(day_index%14)] as family,
    case when day_index%5=0 then 'EXPLORE' else 'EXPLOIT' end as decision_mode
  from day_index
), policy as (
  select calendar_date,
    'rci-'||to_char(calendar_date,'YYYY-MM-DD') as experiment_id,
    'Test whether '||replace(family,'_',' ')||' creates more downstream commercial movement than the current baseline.' as hypothesis,
    'revenue'::text as primary_metric,
    '{"copy_policy":"generate_near_publish_from_latest_learning","awareness_stages":["UNAWARE","PROBLEM_AWARE","SOLUTION_AWARE","PRODUCT_AWARE","MOST_AWARE"],"behavioral_levers":["category_entry_point","mental_availability","salience_specificity","social_proof","authority","reciprocity_value_first","loss_aversion","contrast","commitment_consistency","unity_identity","friction_reduction","truthful_scarcity"],"timing_experiment":{"policy":"afternoon-bandit-v1","timezone":"Europe/Amsterdam","selection":"channel_specific_exploit_explore","window_end":"18:30","window_start":"13:00","outcome_inputs":["impressions","reactions","comments","shares","profile_views","conversation_starts","qualified_demand"],"same_day_recovery":true,"exploration_target":0.2,"provider_truth_required":true},"ethical_guardrails":["no_fake_scarcity","no_fake_social_proof","no_fabricated_authority","no_deceptive_dark_patterns","no_manufactured_fear","specific_verifiable_claims"],"exploration_target":0.2}'::jsonb || jsonb_build_object('family',family,'mode',decision_mode) as comparison_scope,
    jsonb_set(jsonb_set(jsonb_set(
      '{"blog":{"format":"seo_article","ctaType":"diagnostic_offer","emotion":"productive_discomfort","objective":"organic_qualified_demand","proofType":"benchmark_or_case","text_type":"search_demand_to_problem_activation","fomoTrigger":"competitor_or_cost_of_delay","painTrigger":"unpriced_problem","awarenessStage":"PROBLEM_AWARE","behavioralLever":"friction_reduction","persuasionGuardrails":["no_fake_scarcity","no_fake_social_proof","no_deceptive_dark_patterns"]},"timing":{"policy":"afternoon-bandit-v1","authority":"Powerhouse","choose_daily":true,"duplicate_guard":true,"idea_is_not_delivery":true,"provider_readback_required":true,"learning_writeback_required":true,"one_provider_post_per_required_social_channel":true},"company":{"format":"carousel","ctaType":"diagnostic_offer","emotion":"productive_discomfort","formats":["carousel","case_proof","diagnostic"],"objective":"qualified_demand","offerType":"frisse_blik_or_scan","proofType":"case_or_benchmark","fomoTrigger":"cost_of_inaction","painTrigger":"hidden_business_risk","awarenessStage":"PROBLEM_AWARE","behavioralLever":"contrast","persuasionGuardrails":["no_fake_scarcity","no_fake_social_proof","no_fabricated_authority","no_deceptive_dark_patterns"]},"personal":{"format":"text_story","ctaType":"conversation_question","emotion":"recognition_then_relief","objective":"commercial_conversation","offerType":"conversation_to_diagnostic","proofType":"lived_observation","text_type":"observational_business_standup","fomoTrigger":"hidden_cost_of_waiting","painTrigger":"hidden_operational_friction","awarenessStage":"UNAWARE","behavioralLever":"salience_specificity","categoryEntryPoint":"adapt_from_latest_signal","persuasionGuardrails":["no_fake_scarcity","no_fake_social_proof","no_deceptive_dark_patterns"]}}'::jsonb || jsonb_build_object('experiment_family',family,'mode',decision_mode),
      '{personal,behavioralLever}',to_jsonb(case family
        when 'category_entry_point' then 'category_entry_point'
        when 'mental_availability' then 'mental_availability'
        when 'social_proof' then 'social_proof'
        when 'loss_framing' then 'loss_aversion'
        when 'friction_reduction' then 'friction_reduction'
        else 'salience_specificity' end)),
      '{company,behavioralLever}',to_jsonb(case family
        when 'social_proof' then 'social_proof'
        when 'authority_contrarian' then 'authority'
        else 'contrast' end)),
      '{blog,behavioralLever}',to_jsonb(case family
        when 'seo_opportunity' then 'category_entry_point'
        else 'friction_reduction' end)) as recipe,
    '["social_learning","revenue_learning","seo_growth","site_analytics","network_relationships","sales_outcomes","powerhouse_opportunities"]'::jsonb as source_signals,
    'Generate measurable qualified conversations, leads, offers, orders or revenue while learning which mechanism works for this topic, audience and channel.'::text as commercial_hypothesis,
    '["linkedin_personal","linkedin_company","instagram","blog"]'::jsonb as target_channels
  from planned
)
select * from policy
     -- END CANONICAL POLICY REPLAY
   ) p
   where not exists (
     select 1 from public.social_experiments e where e.tenant_id='canonical' and e.calendar_date=v_day
   ) and not exists (
     select 1 from public.content_publication_obligations o
     where o.tenant_id='canonical' and o.publication_date=v_day
   )
   on conflict (tenant_id,experiment_id) do nothing;
   if not exists (
     select 1 from public.social_experiments e
     where e.tenant_id='canonical' and e.calendar_date=v_day
   ) then
     raise exception 'CANONICAL_CONTENT_CALENDAR_SOURCE_CONFLICT';
   end if;
 end if;
 insert into public.content_publication_obligations(
 tenant_id,publication_date,channel,experiment_id,content_kind,status,next_action,updated_at
 )
 select 'canonical', e.calendar_date,ch.channel,e.experiment_id,
   case when ch.channel='blog' then 'blog' else 'social' end,'PLANNED',
   case when ch.channel='blog' then
     'Selecteer exact één goedgekeurde due slug en lever via candidate PR → BG169 → live proof.'
   else 'Genereer/publiceer via de bestaande kanaallane en koppel live bewijs plus metrics terug.'
   end,now()
 from public.social_experiments e
 cross join lateral (select distinct value as channel
   from jsonb_array_elements_text(coalesce(e.target_channels,'[]'::jsonb)) as c(value)) ch
 where e.calendar_date between p_from and p_to and e.tenant_id='canonical'
   and ch.channel in ('linkedin_personal','linkedin_company','instagram','blog')
 on conflict (tenant_id,publication_date,channel) do update
 set experiment_id=excluded.experiment_id,
     content_kind=excluded.content_kind,
     updated_at=now()
 where (content_publication_obligations.experiment_id,
        content_publication_obligations.content_kind)
   is distinct from
       (excluded.experiment_id,excluded.content_kind);
 get diagnostics v_count=row_count;
 return v_count;
end;$function$;

revoke all on function public.sync_content_publication_obligations(date,date) from public, anon, authenticated;
grant execute on function public.sync_content_publication_obligations(date,date) to service_role;

-- Existing natural reconciliation will invoke this same function.
-- No direct calendar sync, publish, dispatch, or media generation at migration time.


do $postflight$
begin
  if (select md5(p.prosrc) from pg_catalog.pg_proc p
      where p.oid=pg_catalog.to_regprocedure('public.sync_content_publication_obligations(date,date)'))
    is distinct from 'dc60e3f7ebd7c4d09c475fd4d164d46b' then
    raise exception 'CANONICAL_CONTENT_CALENDAR_POSTFLIGHT_BODY_DRIFT';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_proc p
    where p.oid=pg_catalog.to_regprocedure('public.sync_content_publication_obligations(date,date)')
      and pg_catalog.pg_get_userbyid(p.proowner)='postgres'
      and p.prosecdef and p.provolatile='v'
      and p.prorettype='integer'::regtype and p.pronargdefaults=2
      and p.proconfig=array['search_path=public']
      and p.proacl is not null
      and (select count(*) from pg_catalog.aclexplode(p.proacl))=2
      and (select count(distinct a.grantee) from pg_catalog.aclexplode(p.proacl) a
           where a.grantor=p.proowner and not a.is_grantable and a.privilege_type='EXECUTE'
             and pg_catalog.pg_get_userbyid(a.grantee) in ('postgres','service_role'))=2
  ) then
    raise exception 'CANONICAL_CONTENT_CALENDAR_POSTFLIGHT_AUTHORITY_DRIFT';
  end if;
end
$postflight$;
