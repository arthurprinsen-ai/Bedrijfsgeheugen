-- Parent #4198. Second part of rebuild completeness: production-only functions, views and indexes,
-- plus definitions where a rebuild from Git returned an older version than production.
-- Missing objects are created only when absent. Older definitions are replaced only when the exact
-- outdated definition is found. Production matches neither condition, so it does not change.
-- Two reporting functions are deliberately left out; restore those from the backup.
set local check_function_bodies = off;
set local search_path = "$user", public, extensions;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_linkedin_oauth_resume_reconcile_v1(timestamp with time zone)') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_linkedin_oauth_resume_reconcile_v1(p_now timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_record record;
  v_recent_dispatch timestamptz;
  v_request_id bigint;
begin
  select status,result,updated_at
    into v_record
  from public.brain_records
  where tenant_id='canonical'
    and record_id='linkedin-runtime-repair-link-v1'
  limit 1;

  if not found then
    return jsonb_build_object('ok',true,'action','NOT_TRIGGERED','reason','NO_REPAIR_RECORD');
  end if;

  if coalesce(v_record.status,'') not in ('AUTH_LINK_READY','RESUME_FAILED','AUTH_COMPLETE_PENDING_RESUME') then
    return jsonb_build_object('ok',true,'action','NOT_TRIGGERED','reason','NO_RESUMABLE_AUTH_STATE','status',v_record.status);
  end if;

  select max(occurred_at)
    into v_recent_dispatch
  from public.powerhouse_runtime_events
  where event_type='linkedin_oauth_resume_dispatched'
    and subject_key='linkedin_company'
    and occurred_at > p_now - interval '5 minutes';

  if v_recent_dispatch is not null then
    return jsonb_build_object('ok',true,'action','NOT_TRIGGERED','reason','COOLDOWN_ACTIVE','last_dispatch_at',v_recent_dispatch);
  end if;

  select net.http_post(
    url := 'https://adhjwmvyoixzjtmiroln.supabase.co/functions/v1/powerhouse-composio-linkedin-setup',
    headers := jsonb_build_object(
      'content-type','application/json',
      'x-powerhouse-token', public.bg_geheim('powerhouse_daily_scheduler_token')
    ),
    body := jsonb_build_object('action','resume'),
    timeout_milliseconds := 120000
  ) into v_request_id;

  insert into public.powerhouse_runtime_events(
    dedupe_key,event_type,source,subject_key,state,evidence,context,occurred_at,updated_at,data_quality,confidence
  )
  values(
    'linkedin-oauth-resume:'||to_char(p_now at time zone 'UTC','YYYYMMDDHH24MI'),
    'linkedin_oauth_resume_dispatched',
    'powerhouse-one-brain-reconcile',
    'linkedin_company',
    'actioned',
    jsonb_build_object(
      'request_id',v_request_id,
      'repair_record','linkedin-runtime-repair-link-v1',
      'same_lineage',true,
      'parallel_publisher_forbidden',true,
      'resume_function','powerhouse-composio-linkedin-setup',
      'resume_action','resume'
    ),
    '{}'::jsonb,p_now,p_now,'OBSERVED',1
  )
  on conflict(dedupe_key) do nothing;

  return jsonb_build_object('ok',true,'action','RESUME_DISPATCHED','request_id',v_request_id);
end;
$function$$ddl$;
revoke all on function public.powerhouse_linkedin_oauth_resume_reconcile_v1(timestamp with time zone) from public,anon,authenticated;
grant execute on function public.powerhouse_linkedin_oauth_resume_reconcile_v1(timestamp with time zone) to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_sync_identity_graph_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_sync_identity_graph_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_contacts int:=0;
  v_opps int:=0;
  v_events int:=0;
  v_now timestamptz:=now();
begin
  with raw as (
    select
      coalesce(nullif(trim(sleutel),''),'person:'||md5(coalesce(nullif(lower(trim(linkedin_url)),''),nullif(lower(trim(email)),''),nullif(lower(trim(naam)),''),'unknown'))) entity_key,
      nullif(trim(sleutel),'') person_key,
      nullif(lower(regexp_replace(trim(coalesce(bedrijf,'')),'\s+',' ','g')),'') company_key,
      x.identifier_type,
      md5(lower(trim(x.identifier_value))) identifier_hash,
      greatest(0.50::numeric,least(1::numeric,coalesce(prioriteit,0)/100.0)) confidence,
      jsonb_build_object('relationship_status',status,'segment',segment,'source',coalesce(bron,'bg_connecties')) evidence,
      bijgewerkt_op source_updated_at
    from public.bg_connecties
    cross join lateral (values
      ('linkedin_url',nullif(linkedin_url,'')),
      ('email',nullif(email,'')),
      ('connection_key',nullif(sleutel,''))
    ) x(identifier_type,identifier_value)
    where x.identifier_value is not null
  ), src as (
    select distinct on(identifier_type,identifier_hash)
      entity_key,person_key,company_key,identifier_type,identifier_hash,confidence,evidence
    from raw
    order by identifier_type,identifier_hash,source_updated_at desc nulls last,confidence desc
  )
  insert into public.powerhouse_identity_graph_v1(entity_type,entity_key,person_key,company_key,identifier_type,identifier_hash,source,confidence,first_seen_at,last_seen_at,evidence)
  select 'person',entity_key,person_key,company_key,identifier_type,identifier_hash,'bg_connecties',confidence,v_now,v_now,evidence
  from src
  on conflict(entity_type,identifier_type,identifier_hash) do update set
    entity_key=excluded.entity_key,
    person_key=coalesce(excluded.person_key,public.powerhouse_identity_graph_v1.person_key),
    company_key=coalesce(excluded.company_key,public.powerhouse_identity_graph_v1.company_key),
    confidence=greatest(public.powerhouse_identity_graph_v1.confidence,excluded.confidence),
    last_seen_at=v_now,
    evidence=public.powerhouse_identity_graph_v1.evidence||excluded.evidence;
  get diagnostics v_contacts=row_count;

  with raw as (
    select
      case when nullif(trim(person_key),'') is not null then 'person' else 'company' end entity_type,
      coalesce(nullif(trim(person_key),''),nullif(trim(company_key),''),nullif(trim(subject_key),'')) entity_key,
      nullif(trim(person_key),'') person_key,
      nullif(trim(company_key),'') company_key,
      case when nullif(trim(person_key),'') is not null then 'person_key' else 'company_key' end identifier_type,
      md5(lower(trim(coalesce(nullif(person_key,''),nullif(company_key,''),subject_key)))) identifier_hash,
      least(1::numeric,greatest(0.25::numeric,coalesce(confidence,0.5))) confidence,
      jsonb_build_object('opportunity_key',opportunity_key,'stage',stage,'status',status) evidence,
      updated_at source_updated_at
    from public.powerhouse_opportunities
    where coalesce(nullif(trim(person_key),''),nullif(trim(company_key),''),nullif(trim(subject_key),'')) is not null
  ), src as (
    select distinct on(entity_type,identifier_type,identifier_hash)
      entity_type,entity_key,person_key,company_key,identifier_type,identifier_hash,confidence,evidence
    from raw
    order by entity_type,identifier_type,identifier_hash,source_updated_at desc nulls last,confidence desc
  )
  insert into public.powerhouse_identity_graph_v1(entity_type,entity_key,person_key,company_key,identifier_type,identifier_hash,source,confidence,first_seen_at,last_seen_at,evidence)
  select entity_type,entity_key,person_key,company_key,identifier_type,identifier_hash,'powerhouse_opportunities',confidence,v_now,v_now,evidence
  from src
  on conflict(entity_type,identifier_type,identifier_hash) do update set
    entity_key=excluded.entity_key,
    person_key=coalesce(excluded.person_key,public.powerhouse_identity_graph_v1.person_key),
    company_key=coalesce(excluded.company_key,public.powerhouse_identity_graph_v1.company_key),
    confidence=greatest(public.powerhouse_identity_graph_v1.confidence,excluded.confidence),
    last_seen_at=v_now,
    evidence=public.powerhouse_identity_graph_v1.evidence||excluded.evidence;
  get diagnostics v_opps=row_count;

  with raw as (
    select
      case when nullif(trim(payload->>'person_key'),'') is not null then 'person' else 'company' end entity_type,
      coalesce(nullif(trim(payload->>'person_key'),''),nullif(trim(payload->>'company_key'),''),nullif(trim(canonical),''),nullif(trim(attribution_root_key),'')) entity_key,
      nullif(trim(payload->>'person_key'),'') person_key,
      nullif(trim(payload->>'company_key'),'') company_key,
      case when nullif(trim(payload->>'person_key'),'') is not null then 'event_person_key'
           when nullif(trim(payload->>'company_key'),'') is not null then 'event_company_key'
           else 'attribution_root_key' end identifier_type,
      md5(lower(trim(coalesce(nullif(payload->>'person_key',''),nullif(payload->>'company_key',''),nullif(canonical,''),attribution_root_key)))) identifier_hash,
      occurred_at,
      jsonb_build_object('source','growth_events','event_type',event_type) evidence
    from public.growth_events
    where is_robot is not true
      and occurred_at>=v_now-interval '180 days'
      and coalesce(nullif(trim(payload->>'person_key'),''),nullif(trim(payload->>'company_key'),''),nullif(trim(canonical),''),nullif(trim(attribution_root_key),'')) is not null
  ), src as (
    select distinct on(entity_type,identifier_type,identifier_hash)
      entity_type,entity_key,person_key,company_key,identifier_type,identifier_hash,occurred_at last_seen,evidence
    from raw
    order by entity_type,identifier_type,identifier_hash,occurred_at desc
  )
  insert into public.powerhouse_identity_graph_v1(entity_type,entity_key,person_key,company_key,identifier_type,identifier_hash,source,confidence,first_seen_at,last_seen_at,evidence)
  select entity_type,entity_key,person_key,company_key,identifier_type,identifier_hash,'growth_events',0.60,v_now,last_seen,evidence
  from src
  on conflict(entity_type,identifier_type,identifier_hash) do update set
    entity_key=excluded.entity_key,
    person_key=coalesce(excluded.person_key,public.powerhouse_identity_graph_v1.person_key),
    company_key=coalesce(excluded.company_key,public.powerhouse_identity_graph_v1.company_key),
    confidence=greatest(public.powerhouse_identity_graph_v1.confidence,excluded.confidence),
    last_seen_at=greatest(public.powerhouse_identity_graph_v1.last_seen_at,excluded.last_seen_at),
    evidence=public.powerhouse_identity_graph_v1.evidence||excluded.evidence;
  get diagnostics v_events=row_count;

  return jsonb_build_object(
    'contract','powerhouse-identity-graph-v1',
    'contacts_touched',v_contacts,
    'opportunities_touched',v_opps,
    'events_touched',v_events,
    'nodes',(select count(distinct entity_type||':'||entity_key) from public.powerhouse_identity_graph_v1),
    'identifiers',(select count(*) from public.powerhouse_identity_graph_v1),
    'privacy_boundary','identifier values are not duplicated; only normalized hashes plus canonical person/company keys are stored',
    'executed_at',v_now
  );
end $function$$ddl$;
revoke all on function public.powerhouse_sync_identity_graph_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_sync_identity_graph_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_refresh_predictive_commercial_brief_cache_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_refresh_predictive_commercial_brief_cache_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_total int; v_hot int; v_warm int;
begin
 refresh materialized view public.powerhouse_predictive_commercial_brief_cache_v1;
 select count(*),count(*) filter(where commercial_state in ('HOT_TRIGGER','PREDICTIVE_TRIGGER')),
 count(*) filter(where commercial_state='WARM_SIGNAL')
 into v_total,v_hot,v_warm from public.powerhouse_predictive_commercial_brief_cache_v1;
 return jsonb_build_object('contract','powerhouse-predictive-commercial-brief-cache-v1',
 'refreshed_at',now(),'total',v_total,'hot',v_hot,'warm',v_warm,'healthy',true);
end $function$$ddl$;
revoke all on function public.powerhouse_refresh_predictive_commercial_brief_cache_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_refresh_predictive_commercial_brief_cache_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_normalize_sales_channel_v1(text)') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_normalize_sales_channel_v1(p_channel text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
 select case lower(trim(coalesce(p_channel,'')))
  when 'linkedin dm' then 'linkedin_dm'
  when 'linkedin_dm' then 'linkedin_dm'
  when 'e-mail' then 'email'
  when 'email' then 'email'
  when 'linkedin personal' then 'linkedin_personal'
  when 'linkedin_personal' then 'linkedin_personal'
  else lower(trim(coalesce(p_channel,''))) end
$function$$ddl$;
revoke all on function public.powerhouse_normalize_sales_channel_v1(text) from public,anon,authenticated;
grant execute on function public.powerhouse_normalize_sales_channel_v1(text) to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_sales_machine_core_v1(date)') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_sales_machine_core_v1(p_run_date date DEFAULT ((now() AT TIME ZONE 'Europe/Amsterdam'::text))::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_cache jsonb; v_relationship jsonb; v_activation jsonb; v_daily jsonb; v_li jsonb; v_cap jsonb;
begin
 v_cache:=public.powerhouse_refresh_predictive_commercial_brief_cache_v1();
 v_relationship:=public.powerhouse_refresh_relationship_revenue_v1(p_run_date);
 v_activation:=public.powerhouse_prepare_connection_activation_v1(p_run_date);
 v_li:=public.powerhouse_prepare_linkedin_sales_machine_v1(p_run_date);
 v_daily:=public.powerhouse_reconcile_daily_sales_action_set_v1(p_run_date);
 v_cap:=public.powerhouse_linkedin_dm_capability_v1();
 return jsonb_build_object('contract','powerhouse-sales-machine-core-v1','run_date',p_run_date,
 'healthy',coalesce((v_cache->>'healthy')::boolean,false) and coalesce((v_daily->>'healthy')::boolean,false),
 'predictive_cache',v_cache,'relationship_revenue',v_relationship,'predictive_activation',v_activation,
 'linkedin_preparation',v_li,'linkedin_dm_capability',v_cap,'daily_action_set',v_daily,
 'execution_policy',jsonb_build_object('prepare_automatically',true,'provider_readback_required',true,'dedupe_required',true,'pressure_control_required',true));
end $function$$ddl$;
revoke all on function public.powerhouse_sales_machine_core_v1(date) from public,anon,authenticated;
grant execute on function public.powerhouse_sales_machine_core_v1(date) to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_linkedin_sales_machine_status_v1(date)') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_linkedin_sales_machine_status_v1(p_run_date date DEFAULT ((now() AT TIME ZONE 'Europe/Amsterdam'::text))::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_cap jsonb; v_prepared int; v_suggested int;
begin
 v_cap:=public.powerhouse_linkedin_dm_capability_v1();
 select count(*) filter(where status='prepared'),count(*) filter(where status='suggested')
 into v_prepared,v_suggested
 from public.powerhouse_sales_actions
 where public.powerhouse_normalize_sales_channel_v1(channel)='linkedin_dm'
 and action_type in ('activate_connection','reply_dm','follow_up')
 and created_at>=p_run_date::timestamptz;
 return jsonb_build_object('contract','powerhouse-linkedin-sales-machine-status-v1','run_date',p_run_date,
 'dm_capability',v_cap->>'status','routing',v_cap->>'routing','provider',v_cap->>'provider',
 'fresh',coalesce((v_cap->>'fresh')::boolean,false),'prepared',v_prepared,'suggested',v_suggested,
 'email_is_automatic_fallback',false);
end $function$$ddl$;
revoke all on function public.powerhouse_linkedin_sales_machine_status_v1(date) from public,anon,authenticated;
grant execute on function public.powerhouse_linkedin_sales_machine_status_v1(date) to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_refresh_message_plans_v1(integer)') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_refresh_message_plans_v1(p_limit integer DEFAULT 100)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_id uuid;
  v_n int:=0;
begin
  for v_id in
    select a.action_id
    from public.powerhouse_sales_actions a
    where a.status in ('prepared','suggested','waiting')
      and lower(replace(a.channel,' ','_')) in ('email','e-mail','linkedin_dm','linkedin_personal','linkedin_comment','reply_email','reply_dm')
    order by a.priority desc,a.action_id
    limit greatest(1,least(coalesce(p_limit,100),500))
  loop
    perform public.powerhouse_apply_message_plan_v1(v_id);
    v_n:=v_n+1;
  end loop;

  return jsonb_build_object(
    'contract','powerhouse-human-commercial-message-plan-v5',
    'planned_actions',v_n,
    'executed_at',now()
  );
end $function$$ddl$;
revoke all on function public.powerhouse_refresh_message_plans_v1(integer) from public,anon,authenticated;
grant execute on function public.powerhouse_refresh_message_plans_v1(integer) to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_intelligence_fabric_assurance_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_intelligence_fabric_assurance_v1()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
with h as (
 select jsonb_object_agg(domain,jsonb_build_object('items',item_count,'latest',latest_observed_at)) domains,
        count(*) filter(where domain in ('runtime','forecast','learning','outcome','seo','email_reply','social_metric','content','external_signal','experiment')) covered
 from public.powerhouse_intelligence_fabric_health_v1
)
select jsonb_build_object('contract','powerhouse-intelligence-fabric-v1','healthy',covered=10,'covered_domains',covered,'required_domains',10,'domains',domains,'storage_policy','federated_read_only_no_duplicate_store','checked_at',now()) from h;
$function$$ddl$;
revoke all on function public.powerhouse_intelligence_fabric_assurance_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_intelligence_fabric_assurance_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_sales_intelligence_depth_assurance_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_sales_intelligence_depth_assurance_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_play int; v_plan int; v_account int; v_strategy int; v_persuasion int; v_models int; v_pending bigint; v_planned bigint; v_drafts_without_quality bigint; v_without_strategy bigint;
begin
 select count(*) into v_play from public.powerhouse_sales_playbook_v1 where active;
 select count(*) into v_plan from public.powerhouse_commercial_message_plan_v1;
 select count(*) into v_account from public.powerhouse_account_strategy_v1;
 select count(*) into v_strategy from public.powerhouse_sales_strategy_performance_v1;
 select count(*) into v_persuasion from public.powerhouse_persuasion_strategy_performance_v1;
 select count(*) into v_models from public.powerhouse_model_health_v1;
 select pending_commercial_actions,planned_actions,drafts_without_quality,actions_without_strategy
 into v_pending,v_planned,v_drafts_without_quality,v_without_strategy
 from public.powerhouse_human_sales_message_health_v1 limit 1;
 return jsonb_build_object('contract','powerhouse-sales-intelligence-depth-v1',
 'healthy',v_play>0 and v_account>0 and v_models>0 and coalesce(v_without_strategy,0)=0 and coalesce(v_drafts_without_quality,0)=0,
 'active_playbooks',v_play,'message_plans',v_plan,'account_strategies',v_account,'strategy_performance_rows',v_strategy,
 'persuasion_performance_rows',v_persuasion,'model_health_rows',v_models,'pending_actions',v_pending,'planned_actions',v_planned,
 'actions_without_strategy',v_without_strategy,'drafts_without_quality',v_drafts_without_quality,
 'required_flow','account_strategy+model_health+prediction->message_plan(play+psychology+structure+cta+tone)->quality->execution->outcome->strategy/persuasion/revenue learning',
 'checked_at',now());
end $function$$ddl$;
revoke all on function public.powerhouse_sales_intelligence_depth_assurance_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_sales_intelligence_depth_assurance_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_sales_provenance_assurance_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_sales_provenance_assurance_v1()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
with x as (
 select count(*) total,
 count(*) filter(where action_provenance is not null) action_linked,
 count(*) filter(where action_provenance#>'{commercial_intelligence}' is not null) strategy_linked,
 count(*) filter(where provenance_truth_class='PRE_SEND_QUALITY_PROVEN') quality_proven,
 count(*) filter(where provenance_truth_class like 'LEGACY%') legacy
 from public.powerhouse_revenue_learning_provenance_v1
), future_guard as (
 select count(*) n from information_schema.triggers where event_object_schema='public' and event_object_table='powerhouse_sales_actions'
 and trigger_name='trg_powerhouse_sales_message_execution_guard_v1'
)
select jsonb_build_object('contract','powerhouse-sales-provenance-assurance-v1',
 'healthy',action_linked=total and (select n from future_guard)=1,
 'outcomes_with_action',action_linked,'linked_outcomes',total,'with_strategy_provenance',strategy_linked,
 'with_pre_send_quality_proof',quality_proven,'legacy_truth_labeled',legacy,
 'future_execution_guard_present',(select n from future_guard)=1,
 'truth_policy','legacy missing quality is never rewritten as pre-send proof',
 'checked_at',now()) from x;
$function$$ddl$;
revoke all on function public.powerhouse_sales_provenance_assurance_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_sales_provenance_assurance_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_one_brain_completeness_assurance_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_one_brain_completeness_assurance_v1()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
with i as (
 select count(*) filter(where required_for_autonomous_learning) required_layers,
 count(*) filter(where required_for_autonomous_learning and wiring_state='WIRED') wired_required_layers,
 count(*) filter(where required_for_autonomous_learning and evidence_state='OBSERVED' and evidence_rows>0) evidenced_required_layers
 from public.powerhouse_one_brain_intelligence_inventory_v1
), c as (
 select count(*) capabilities,
 count(*) filter(where connection_state='CONNECTED_TO_ONE_BRAIN') connected_capabilities,
 count(*) filter(where evidence_rows>0) evidenced_capabilities,
 coalesce(jsonb_agg(jsonb_build_object('capability_key',capability_key,'domain',domain,'state','CONNECTED_NO_EVIDENCE_YET'))
 filter(where connection_state='CONNECTED_TO_ONE_BRAIN' and evidence_rows=0),'[]'::jsonb) connected_without_evidence
 from public.powerhouse_one_brain_capability_inventory_v1
)
select jsonb_build_object('contract','powerhouse-one-brain-completeness-v1',
 'healthy',wired_required_layers=required_layers and connected_capabilities=capabilities,
 'required_intelligence_layers',required_layers,'wired_required_intelligence_layers',wired_required_layers,
 'evidenced_required_intelligence_layers',evidenced_required_layers,
 'registered_capabilities',capabilities,'connected_capabilities',connected_capabilities,'evidenced_capabilities',evidenced_capabilities,
 'connected_without_evidence',connected_without_evidence,
 'policy','new required intelligence/capabilities must join the same One Brain; missing observations remain explicit and are never fabricated',
 'checked_at',now()) from i cross join c;
$function$$ddl$;
revoke all on function public.powerhouse_one_brain_completeness_assurance_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_one_brain_completeness_assurance_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_resolve_company_person_signals_v1(date)') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_resolve_company_person_signals_v1(p_run_date date DEFAULT ((now() AT TIME ZONE 'Europe/Amsterdam'::text))::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare v_company int:=0; v_person int:=0; v_now timestamptz:=now();
begin
 with src as (
  select distinct on(company_key,coalesce(source_ref,''),observed_at) *
  from public.powerhouse_company_signal_resolution_v1
  where observed_at>=v_now-interval '14 days'
  order by company_key,coalesce(source_ref,''),observed_at,confidence desc
 )
 insert into public.powerhouse_predictive_signals(signal_key,observed_at,source_type,source_ref,entity_scope,entity_key,topic_key,signal_type,direction,strength,novelty,lead_time_days,evidence)
 select 'resolved-company:'||md5(company_key||'|'||coalesce(source_ref,'')||'|'||coalesce(observed_at::text,'')),
 observed_at,source_type,source_ref,'company',company_key,coalesce(nullif(signal_type,''),'external_context'),
 coalesce(nullif(signal_type,''),'external_context'),'emerging',confidence,0.5,null,
 jsonb_build_object('contract','powerhouse-company-person-signal-resolution-v1','company_name',company_name,'headline',headline,'summary',summary,
 'resolution_method',resolution_method,'resolution_confidence',confidence,'fact_boundary','source evidence; downstream hypotheses must remain explicitly probabilistic')
 from src on conflict(signal_key) do update set observed_at=excluded.observed_at,strength=excluded.strength,evidence=excluded.evidence;
 get diagnostics v_company=row_count;

 with src as (
  select distinct on(person_key,company_key,coalesce(source_ref,''),observed_at) *
  from public.powerhouse_company_signal_people_v1
  where observed_at>=v_now-interval '14 days'
  order by person_key,company_key,coalesce(source_ref,''),observed_at,confidence desc
 )
 insert into public.powerhouse_predictive_signals(signal_key,observed_at,source_type,source_ref,entity_scope,entity_key,topic_key,signal_type,direction,strength,novelty,lead_time_days,evidence)
 select 'resolved-person:'||md5(person_key||'|'||company_key||'|'||coalesce(source_ref,'')||'|'||coalesce(observed_at::text,'')),
 observed_at,source_type,source_ref,'person',person_key,coalesce(nullif(signal_type,''),'external_context'),
 coalesce(nullif(signal_type,''),'company_context'),'emerging',least(1,confidence*(case when likely_decision_maker=1 then 1 else 0.85 end)),0.5,null,
 jsonb_build_object('contract','powerhouse-company-person-signal-resolution-v1','company_key',company_key,'company_name',company_name,
 'person_name',person_name,'role',role,'linkedin_url',linkedin_url,'headline',headline,'summary',summary,'resolution_method',resolution_method,
 'possible_decision_maker_role',likely_decision_maker=1,'fact_boundary','company signal propagated as context; it is not proof the person owns the issue or buying decision')
 from src on conflict(signal_key) do update set observed_at=excluded.observed_at,strength=excluded.strength,evidence=excluded.evidence;
 get diagnostics v_person=row_count;
 return jsonb_build_object('contract','powerhouse-company-person-signal-resolution-v1','run_date',p_run_date,
 'company_signal_rows_touched',v_company,'person_context_rows_touched',v_person,'window_days',14,'external_outreach_executed',false,'executed_at',v_now);
end $function$$ddl$;
revoke all on function public.powerhouse_resolve_company_person_signals_v1(date) from public,anon,authenticated;
grant execute on function public.powerhouse_resolve_company_person_signals_v1(date) to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_dispatch_human_sales_composer_v2(integer)') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_dispatch_human_sales_composer_v2(p_limit integer DEFAULT 5)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_token text;
  v_request_id bigint;
  v_pending int:=0;
begin
  select count(*)::int into v_pending
  from public.powerhouse_commercial_message_candidates_v1(greatest(1,least(coalesce(p_limit,5),20)),null,null);

  if v_pending=0 then
    return jsonb_build_object('contract','powerhouse-human-sales-composer-dispatch-v2','dispatched',false,'reason','NO_PENDING_CANDIDATES');
  end if;

  select decrypted_secret into v_token
  from vault.decrypted_secrets
  where name='powerhouse_daily_scheduler_token'
  order by created_at desc limit 1;

  if nullif(v_token,'') is null then
    return jsonb_build_object('contract','powerhouse-human-sales-composer-dispatch-v2','dispatched',false,'reason','SCHEDULER_TOKEN_MISSING');
  end if;

  select net.http_post(
    url := 'https://adhjwmvyoixzjtmiroln.supabase.co/functions/v1/powerhouse-commercial-message-composer',
    headers := jsonb_build_object('content-type','application/json','x-powerhouse-token',v_token),
    body := jsonb_build_object('limit',greatest(1,least(coalesce(p_limit,5),20))),
    timeout_milliseconds := 90000
  ) into v_request_id;

  return jsonb_build_object(
    'contract','powerhouse-human-sales-composer-dispatch-v2',
    'dispatched',true,
    'pending_candidates',v_pending,
    'request_id',v_request_id,
    'limit',greatest(1,least(coalesce(p_limit,5),20)),
    'executed_at',now()
  );
end $function$$ddl$;
revoke all on function public.powerhouse_dispatch_human_sales_composer_v2(integer) from public,anon,authenticated;
grant execute on function public.powerhouse_dispatch_human_sales_composer_v2(integer) to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_revenue_attribution_v2') is null then
execute $ddl$create view public.powerhouse_revenue_attribution_v2 with (security_invoker=true) as
WITH outcomes AS (
         SELECT powerhouse_sales_outcomes.outcome_id,
            powerhouse_sales_outcomes.action_id,
            powerhouse_sales_outcomes.dedupe_key,
            powerhouse_sales_outcomes.outcome_type,
            powerhouse_sales_outcomes.subject_key,
            powerhouse_sales_outcomes.person_key,
            powerhouse_sales_outcomes.company_key,
            powerhouse_sales_outcomes.revenue_eur,
            powerhouse_sales_outcomes.evidence,
            powerhouse_sales_outcomes.occurred_at,
            powerhouse_sales_outcomes.created_at,
            powerhouse_sales_outcomes.content_key,
            powerhouse_sales_outcomes.topic_key,
            powerhouse_sales_outcomes.campaign_key,
            powerhouse_sales_outcomes.opportunity_key,
            powerhouse_sales_outcomes.channel
           FROM powerhouse_sales_outcomes
          WHERE (powerhouse_sales_outcomes.occurred_at IS NOT NULL)
        ), touches AS (
         SELECT o.outcome_id,
            o.revenue_eur,
            o.occurred_at AS conversion_at,
            'sales_action'::text AS touch_type,
            (a.action_id)::text AS touch_id,
            COALESCE(a.executed_at, a.created_at) AS touch_at,
            a.channel,
            a.campaign_key,
            a.content_key,
            a.opportunity_key,
            a.person_key,
            a.company_key,
            a.evidence AS touch_evidence
           FROM (outcomes o
             JOIN powerhouse_sales_actions a ON (((a.executed_at IS NOT NULL) AND (a.executed_at <= o.occurred_at) AND (a.executed_at >= (o.occurred_at - '180 days'::interval)) AND (((o.opportunity_key IS NOT NULL) AND (a.opportunity_key = o.opportunity_key)) OR ((o.person_key IS NOT NULL) AND (a.person_key = o.person_key)) OR ((o.company_key IS NOT NULL) AND (a.company_key = o.company_key))))))
        UNION ALL
         SELECT o.outcome_id,
            o.revenue_eur,
            o.occurred_at,
            'growth_event'::text,
            g.event_id,
            g.occurred_at,
            COALESCE((g.payload ->> 'channel'::text), g.medium, g.source) AS "coalesce",
            g.campaign,
            (g.payload ->> 'content_key'::text),
            g.attribution_root_key,
            (g.payload ->> 'person_key'::text),
            (g.payload ->> 'company_key'::text),
            g.payload
           FROM ((outcomes o
             JOIN growth_events g ON (((g.is_robot IS NOT TRUE) AND (g.occurred_at <= o.occurred_at) AND (g.occurred_at >= (o.occurred_at - '180 days'::interval)) AND (((o.company_key IS NOT NULL) AND (NULLIF((g.payload ->> 'company_key'::text), ''::text) = o.company_key)) OR ((o.person_key IS NOT NULL) AND (NULLIF((g.payload ->> 'person_key'::text), ''::text) = o.person_key)) OR ((o.opportunity_key IS NOT NULL) AND (g.attribution_root_key = o.opportunity_key))))))
             JOIN powerhouse_revenue_event_types_v1 et ON (((et.event_type = g.event_type) AND et.active AND (et.intent_weight >= 0.12))))
        ), ranked AS (
         SELECT t.outcome_id,
            t.revenue_eur,
            t.conversion_at,
            t.touch_type,
            t.touch_id,
            t.touch_at,
            t.channel,
            t.campaign_key,
            t.content_key,
            t.opportunity_key,
            t.person_key,
            t.company_key,
            t.touch_evidence,
            row_number() OVER (PARTITION BY t.outcome_id ORDER BY t.touch_at, t.touch_type, t.touch_id) AS rn_first,
            row_number() OVER (PARTITION BY t.outcome_id ORDER BY t.touch_at DESC, t.touch_type, t.touch_id) AS rn_last,
            count(*) OVER (PARTITION BY t.outcome_id) AS touch_count
           FROM touches t
        ), weighted AS (
         SELECT r.outcome_id,
            r.revenue_eur,
            r.conversion_at,
            r.touch_type,
            r.touch_id,
            r.touch_at,
            r.channel,
            r.campaign_key,
            r.content_key,
            r.opportunity_key,
            r.person_key,
            r.company_key,
            r.touch_evidence,
            r.rn_first,
            r.rn_last,
            r.touch_count,
                CASE
                    WHEN (r.touch_count = 1) THEN 1.0
                    WHEN (r.touch_count = 2) THEN 0.5
                    WHEN (r.rn_first = 1) THEN 0.20
                    WHEN (r.rn_last = 1) THEN 0.40
                    ELSE (0.40 / (NULLIF((r.touch_count - 2), 0))::numeric)
                END AS attribution_weight,
                CASE
                    WHEN (r.rn_first = 1) THEN true
                    ELSE false
                END AS is_first_touch,
                CASE
                    WHEN (r.rn_last = 1) THEN true
                    ELSE false
                END AS is_conversion_touch
           FROM ranked r
        )
 SELECT outcome_id,
    touch_type,
    touch_id,
    touch_at,
    conversion_at,
    channel,
    campaign_key,
    content_key,
    opportunity_key,
    person_key,
    company_key,
    revenue_eur,
    round(attribution_weight, 6) AS attribution_weight,
    round((revenue_eur * attribution_weight), 2) AS attributed_revenue_eur,
    is_first_touch,
    is_conversion_touch,
    'position_based_20_40_40'::text AS attribution_model,
    0.70 AS attribution_confidence,
    jsonb_build_object('truth_boundary', 'multi-touch attribution allocates observed revenue across observed touches; it is not causal proof', 'touch_count', touch_count, 'touch_evidence', touch_evidence) AS evidence
   FROM weighted$ddl$;
revoke all on public.powerhouse_revenue_attribution_v2 from public,anon,authenticated;
grant all on public.powerhouse_revenue_attribution_v2 to service_role;
comment on view public.powerhouse_revenue_attribution_v2 is 'Observed position-based first/middle/conversion multi-touch revenue allocation. Attribution is not causal proof.';
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_revenue_event_spine_health_v1') is null then
execute $ddl$create view public.powerhouse_revenue_event_spine_health_v1 with (security_invoker=true) as
WITH ids AS (
         SELECT count(*) AS identifier_count,
            count(DISTINCT ((powerhouse_identity_graph_v1.entity_type || ':'::text) || powerhouse_identity_graph_v1.entity_key)) AS entity_count
           FROM powerhouse_identity_graph_v1
        ), attrib AS (
         SELECT count(*) AS touch_count,
            COALESCE(sum(powerhouse_revenue_attribution_snapshot_v1.attributed_revenue_eur), (0)::numeric) AS attributed_revenue_eur,
            max(powerhouse_revenue_attribution_snapshot_v1.refreshed_at) AS attribution_refreshed_at
           FROM powerhouse_revenue_attribution_snapshot_v1
        ), outcome_attributed AS (
         SELECT COALESCE(sum(o.revenue_eur), (0)::numeric) AS attributable_realized
           FROM powerhouse_sales_outcomes o
          WHERE (EXISTS ( SELECT 1
                   FROM powerhouse_revenue_attribution_snapshot_v1 a
                  WHERE (a.outcome_id = o.outcome_id)))
        ), gaps AS (
         SELECT count(*) AS outcome_gaps
           FROM powerhouse_sales_outcomes o
          WHERE ((o.revenue_eur <> (0)::numeric) AND (NOT (EXISTS ( SELECT 1
                   FROM powerhouse_revenue_attribution_snapshot_v1 a
                  WHERE (a.outcome_id = o.outcome_id)))))
        )
 SELECT now() AS measured_at,
    ( SELECT count(*) AS count
           FROM powerhouse_revenue_event_types_v1
          WHERE powerhouse_revenue_event_types_v1.active) AS event_types,
    ids.identifier_count AS identity_identifiers,
    ids.entity_count AS identity_entities,
    ids.entity_count AS scored_prospects,
    ( SELECT count(*) AS count
           FROM powerhouse_revenue_command_center_snapshot_v1) AS next_best_actions,
    attrib.touch_count AS attribution_touches,
    attrib.attributed_revenue_eur,
    ( SELECT COALESCE(sum(powerhouse_sales_outcomes.revenue_eur), (0)::numeric) AS "coalesce"
           FROM powerhouse_sales_outcomes) AS realized_revenue_eur,
    (abs((attrib.attributed_revenue_eur - outcome_attributed.attributable_realized)) <= 0.05) AS attribution_balanced,
    gaps.outcome_gaps AS revenue_outcomes_without_touches,
    attrib.attribution_refreshed_at
   FROM (((ids
     CROSS JOIN attrib)
     CROSS JOIN outcome_attributed)
     CROSS JOIN gaps)$ddl$;
revoke all on public.powerhouse_revenue_event_spine_health_v1 from public,anon,authenticated;
grant all on public.powerhouse_revenue_event_spine_health_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_predictive_commercial_brief_v1') is null then
execute $ddl$create view public.powerhouse_predictive_commercial_brief_v1 with (security_invoker=true) as
WITH rel AS (
         SELECT powerhouse_relationship_revenue_intelligence_v1.person_key,
            powerhouse_relationship_revenue_intelligence_v1.person_name,
            powerhouse_relationship_revenue_intelligence_v1.company_name,
            powerhouse_relationship_revenue_intelligence_v1.company_key,
            powerhouse_relationship_revenue_intelligence_v1.role,
            powerhouse_relationship_revenue_intelligence_v1.linkedin_url,
            powerhouse_relationship_revenue_intelligence_v1.email,
            powerhouse_relationship_revenue_intelligence_v1.available_channels,
            powerhouse_relationship_revenue_intelligence_v1.relationship_status,
            powerhouse_relationship_revenue_intelligence_v1.prioriteit,
            powerhouse_relationship_revenue_intelligence_v1.aanleiding,
            powerhouse_relationship_revenue_intelligence_v1.relationship_warmth,
            powerhouse_relationship_revenue_intelligence_v1.decision_influence,
            powerhouse_relationship_revenue_intelligence_v1.events_30d,
            powerhouse_relationship_revenue_intelligence_v1.actions_30d,
            powerhouse_relationship_revenue_intelligence_v1.actions_90d,
            powerhouse_relationship_revenue_intelligence_v1.positive_outcomes,
            powerhouse_relationship_revenue_intelligence_v1.meetings,
            powerhouse_relationship_revenue_intelligence_v1.proposals,
            powerhouse_relationship_revenue_intelligence_v1.won_outcomes,
            powerhouse_relationship_revenue_intelligence_v1.realized_revenue_eur,
            powerhouse_relationship_revenue_intelligence_v1.last_relevant_at,
            powerhouse_relationship_revenue_intelligence_v1.company_intent_score,
            powerhouse_relationship_revenue_intelligence_v1.predictive_signals_30d,
            powerhouse_relationship_revenue_intelligence_v1.external_signal_score,
            powerhouse_relationship_revenue_intelligence_v1.signal_topics,
            powerhouse_relationship_revenue_intelligence_v1.open_opportunities,
            powerhouse_relationship_revenue_intelligence_v1.max_expected_value_eur,
            powerhouse_relationship_revenue_intelligence_v1.max_expected_revenue_value,
            powerhouse_relationship_revenue_intelligence_v1.last_opportunity_evidence_at,
            powerhouse_relationship_revenue_intelligence_v1.recent_relationship_evidence,
            powerhouse_relationship_revenue_intelligence_v1.channel_ready,
            powerhouse_relationship_revenue_intelligence_v1.relationship_revenue_score_raw,
            powerhouse_relationship_revenue_intelligence_v1.first_party_evidence_score_raw,
            powerhouse_relationship_revenue_intelligence_v1.relationship_revenue_score,
            powerhouse_relationship_revenue_intelligence_v1.first_party_evidence_score,
            powerhouse_relationship_revenue_intelligence_v1.research_need,
            powerhouse_relationship_revenue_intelligence_v1.enrichment_mode,
            powerhouse_relationship_revenue_intelligence_v1.apollo_required,
            powerhouse_relationship_revenue_intelligence_v1.vendor_enrichment_optional,
            powerhouse_relationship_revenue_intelligence_v1.activation_review_ready,
            powerhouse_relationship_revenue_intelligence_v1.revenue_intelligence
           FROM powerhouse_relationship_revenue_intelligence_v1
        ), trig AS (
         SELECT t_1.trigger_key,
            t_1.company_key,
            t_1.person_key,
            t_1.topic_key,
            t_1.source_kind,
            t_1.source_id,
            t_1.trigger_evidence_ref,
            t_1.observed_at,
            t_1.trigger_type,
            t_1.confidence,
            t_1.freshness_days,
            t_1.problem_hypothesis,
            t_1.economic_impact_hypothesis,
            t_1.decision_maker_role,
            t_1.buyer_stage,
            t_1.recommended_next_action,
            t_1.recommended_content_angle,
            t_1.partner_route,
            t_1.do_not_contact_reason,
            t_1.evidence,
            row_number() OVER (PARTITION BY COALESCE(t_1.person_key, ''::text), t_1.company_key ORDER BY t_1.observed_at DESC, t_1.confidence DESC) AS rn
           FROM powerhouse_mkb_trigger_intelligence_v1 t_1
          WHERE ((t_1.do_not_contact_reason IS NULL) AND (t_1.observed_at >= (now() - '45 days'::interval)))
        ), fc AS (
         SELECT f_1.forecast_id,
            f_1.forecast_key,
            f_1.created_at,
            f_1.horizon_start,
            f_1.horizon_end,
            f_1.scope,
            f_1.scope_key,
            f_1.topic_key,
            f_1.predicted_event,
            f_1.predicted_problem,
            f_1.predicted_question,
            f_1.predicted_search_intent,
            f_1.predicted_buying_trigger,
            f_1.probability,
            f_1.confidence,
            f_1.expected_lead_days,
            f_1.first_mover_score,
            f_1.strategic_fit,
            f_1.revenue_potential,
            f_1.evidence_signal_ids,
            f_1.evidence,
            f_1.status,
            f_1.claimed_at,
            f_1.materialized_at,
            f_1.outcome,
            f_1.updated_at,
            f_1.expected_by,
            f_1.signal_acceleration,
            f_1.market_saturation,
            f_1.whitespace_score,
            f_1.prediction_mode,
            f_1.last_scored_at,
            row_number() OVER (PARTITION BY f_1.scope_key ORDER BY f_1.confidence DESC, f_1.probability DESC, f_1.last_scored_at DESC NULLS LAST) AS rn
           FROM powerhouse_forecasts f_1
          WHERE ((f_1.status = 'active'::text) AND (COALESCE(f_1.horizon_end, CURRENT_DATE) >= CURRENT_DATE))
        )
 SELECT r.person_key,
    r.person_name,
    r.company_key,
    r.company_name,
    r.role,
    r.linkedin_url,
    r.email,
    r.available_channels,
    r.relationship_revenue_score,
    r.first_party_evidence_score,
    r.company_intent_score,
    r.external_signal_score,
    r.predictive_signals_30d,
    r.events_30d,
    r.actions_30d,
    r.channel_ready,
    t.trigger_key,
    t.trigger_type,
    t.observed_at AS trigger_observed_at,
    t.confidence AS trigger_confidence,
    t.problem_hypothesis,
    t.economic_impact_hypothesis,
    t.buyer_stage,
    t.decision_maker_role,
    t.recommended_next_action,
    t.recommended_content_angle,
    t.trigger_evidence_ref,
    f.forecast_key,
    f.predicted_event,
    f.predicted_problem,
    f.predicted_question,
    f.predicted_buying_trigger,
    f.probability AS forecast_probability,
    f.confidence AS forecast_confidence,
    f.expected_lead_days,
    f.expected_by,
    GREATEST(COALESCE(t.confidence, (0)::numeric), COALESCE(f.confidence, (0)::numeric), COALESCE(r.company_intent_score, (0)::numeric)) AS intelligence_confidence,
    LEAST((1)::numeric, GREATEST((0)::numeric, ((((((0.30 * r.relationship_revenue_score) + (0.20 * r.first_party_evidence_score)) + (0.20 * COALESCE(t.confidence, (0)::numeric))) + (0.15 * COALESCE(f.confidence, (0)::numeric))) + (0.10 * COALESCE(r.company_intent_score, (0)::numeric))) + (0.05 * COALESCE(r.external_signal_score, (0)::numeric))))) AS commercial_heat,
        CASE
            WHEN (r.actions_30d >= 3) THEN 'HOLD_FATIGUE'::text
            WHEN (r.channel_ready <> 1) THEN 'RESEARCH_CHANNEL'::text
            WHEN ((t.trigger_key IS NOT NULL) AND (COALESCE(t.confidence, (0)::numeric) >= 0.65) AND (r.relationship_revenue_score >= 0.50)) THEN 'HOT_TRIGGER'::text
            WHEN ((f.forecast_key IS NOT NULL) AND (COALESCE(f.confidence, (0)::numeric) >= 0.65) AND (r.relationship_revenue_score >= 0.50)) THEN 'PREDICTIVE_TRIGGER'::text
            WHEN ((r.predictive_signals_30d > 0) OR (r.events_30d > 0)) THEN 'WARM_SIGNAL'::text
            ELSE 'RESEARCH'::text
        END AS commercial_state,
    jsonb_build_object('contract', 'powerhouse-predictive-commercial-brief-v1', 'observed_fact', jsonb_build_object('trigger_type', t.trigger_type, 'observed_at', t.observed_at, 'evidence_ref', t.trigger_evidence_ref), 'hypothesis', jsonb_build_object('problem', t.problem_hypothesis, 'economic_impact', t.economic_impact_hypothesis), 'prediction', jsonb_build_object('event', f.predicted_event, 'problem', f.predicted_problem, 'buying_trigger', f.predicted_buying_trigger, 'expected_by', f.expected_by, 'probability', f.probability, 'confidence', f.confidence), 'message_rule', 'Use observed facts as facts; label hypotheses/predictions as expectations; lead with the most relevant insight, not a generic pitch.', 'truth_boundary', 'Never invent monetary impact, private facts, or certainty.') AS predictive_brief
   FROM ((rel r
     LEFT JOIN trig t ON (((t.rn = 1) AND ((t.person_key = r.person_key) OR ((t.person_key IS NULL) AND (t.company_key = r.company_key))))))
     LEFT JOIN fc f ON (((f.rn = 1) AND (f.scope_key = r.company_key))))$ddl$;
revoke all on public.powerhouse_predictive_commercial_brief_v1 from public,anon,authenticated;
grant all on public.powerhouse_predictive_commercial_brief_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_predictive_commercial_brief_cache_v1') is null then
execute $ddl$create materialized view public.powerhouse_predictive_commercial_brief_cache_v1 as
SELECT DISTINCT ON (person_key) person_key,
    person_name,
    company_key,
    company_name,
    role,
    linkedin_url,
    email,
    available_channels,
    relationship_revenue_score,
    first_party_evidence_score,
    company_intent_score,
    external_signal_score,
    predictive_signals_30d,
    events_30d,
    actions_30d,
    channel_ready,
    trigger_key,
    trigger_type,
    trigger_observed_at,
    trigger_confidence,
    problem_hypothesis,
    economic_impact_hypothesis,
    buyer_stage,
    decision_maker_role,
    recommended_next_action,
    recommended_content_angle,
    trigger_evidence_ref,
    forecast_key,
    predicted_event,
    predicted_problem,
    predicted_question,
    predicted_buying_trigger,
    forecast_probability,
    forecast_confidence,
    expected_lead_days,
    expected_by,
    intelligence_confidence,
    commercial_heat,
    commercial_state,
    predictive_brief,
    now() AS refreshed_at
   FROM powerhouse_predictive_commercial_brief_v1
  WHERE (person_key IS NOT NULL)
  ORDER BY person_key, commercial_heat DESC$ddl$;
revoke all on public.powerhouse_predictive_commercial_brief_cache_v1 from public,anon,authenticated;
grant select on public.powerhouse_predictive_commercial_brief_cache_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_commercial_message_plan_v1') is null then
execute $ddl$create view public.powerhouse_commercial_message_plan_v1 with (security_invoker=true) as
WITH b AS (
         SELECT a.action_id,
            a.event_id,
            a.dedupe_key,
            a.subject_key,
            a.person_key,
            a.company_key,
            a.action_type,
            a.channel,
            a.priority,
            a.reason,
            a.evidence,
            a.message_draft,
            a.source_url,
            a.status,
            a.due_at,
            a.executed_at,
            a.outcome_id,
            a.created_at,
            a.updated_at,
            a.content_key,
            a.topic_key,
            a.campaign_key,
            a.opportunity_key,
            a.expected_value_eur,
            a.person_name,
            a.company_name,
            a.role,
            lower(replace(a.channel, ' '::text, '_'::text)) AS channel_norm,
            COALESCE((a.evidence #>> '{commercial_intelligence,stage}'::text[]), (a.evidence ->> 'stage'::text), ''::text) AS stage_hint,
            COALESCE((a.evidence #>> '{commercial_intelligence,buying_window_state}'::text[]), (a.evidence ->> 'commercial_state'::text), ''::text) AS buying_state_hint,
            COALESCE((a.evidence #>> '{predictive_brief,hypothesis,problem}'::text[]), (a.evidence ->> 'predicted_problem'::text)) AS predicted_problem,
            COALESCE((a.evidence #>> '{predictive_brief,prediction,buying_trigger}'::text[]), (a.evidence ->> 'trigger_type'::text), (a.evidence ->> 'trigger_key'::text)) AS predicted_buying_trigger,
            COALESCE((a.evidence ->> 'observed_objection'::text), (a.evidence #>> '{inbound,objection}'::text[]),
                CASE
                    WHEN (a.action_type ~* 'objection'::text) THEN (a.evidence ->> 'predicted_objection'::text)
                    ELSE NULL::text
                END) AS predicted_objection,
            COALESCE(((a.evidence ->> 'commercial_heat'::text))::numeric, ((a.evidence #>> '{predictive_brief,prediction,probability}'::text[]))::numeric, (0)::numeric) AS intent_hint,
            ((a.evidence ? 'predictive_brief'::text) OR (a.evidence ? 'trigger_key'::text) OR (a.evidence ? 'trigger_type'::text)) AS has_verified_trigger,
            COALESCE(((a.evidence #>> '{relationship_evidence,relationship_warmth}'::text[]))::numeric, (0)::numeric) AS warmth_hint,
            ((NULLIF(TRIM(BOTH FROM COALESCE((a.evidence ->> 'headline'::text), ''::text)), ''::text) IS NOT NULL) OR (NULLIF(TRIM(BOTH FROM COALESCE((a.evidence ->> 'summary'::text), ''::text)), ''::text) IS NOT NULL) OR (NULLIF(TRIM(BOTH FROM COALESCE((a.evidence #>> '{public_source_evidence,evidence,headline}'::text[]), ''::text)), ''::text) IS NOT NULL) OR (NULLIF(TRIM(BOTH FROM COALESCE((a.evidence #>> '{public_source_evidence,evidence,summary}'::text[]), ''::text)), ''::text) IS NOT NULL) OR (NULLIF(TRIM(BOTH FROM COALESCE((a.evidence #>> '{inbound,message}'::text[]), ''::text)), ''::text) IS NOT NULL) OR (NULLIF(TRIM(BOTH FROM COALESCE((a.evidence ->> 'reply_text'::text), ''::text)), ''::text) IS NOT NULL)) AS human_readable_context,
            lower(COALESCE((a.evidence #>> '{public_source_evidence,evidence,headline}'::text[]), (a.evidence ->> 'headline'::text), ''::text)) AS source_headline,
            lower(COALESCE((a.evidence #>> '{public_source_evidence,evidence,summary}'::text[]), (a.evidence ->> 'summary'::text), ''::text)) AS source_summary
           FROM powerhouse_sales_actions a
          WHERE (lower(replace(a.channel, ' '::text, '_'::text)) = ANY (ARRAY['email'::text, 'e-mail'::text, 'linkedin_dm'::text, 'linkedin_personal'::text, 'linkedin_comment'::text, 'reply_email'::text, 'reply_dm'::text]))
        ), b2 AS (
         SELECT b.action_id,
            b.event_id,
            b.dedupe_key,
            b.subject_key,
            b.person_key,
            b.company_key,
            b.action_type,
            b.channel,
            b.priority,
            b.reason,
            b.evidence,
            b.message_draft,
            b.source_url,
            b.status,
            b.due_at,
            b.executed_at,
            b.outcome_id,
            b.created_at,
            b.updated_at,
            b.content_key,
            b.topic_key,
            b.campaign_key,
            b.opportunity_key,
            b.expected_value_eur,
            b.person_name,
            b.company_name,
            b.role,
            b.channel_norm,
            b.stage_hint,
            b.buying_state_hint,
            b.predicted_problem,
            b.predicted_buying_trigger,
            b.predicted_objection,
            b.intent_hint,
            b.has_verified_trigger,
            b.warmth_hint,
            b.human_readable_context,
            b.source_headline,
            b.source_summary,
                CASE
                    WHEN (COALESCE(b.predicted_buying_trigger, ''::text) ~* 'buy_sell_ma'::text) THEN (((b.source_headline ~* '(overname|overnemen|bedrijf verkopen|verkooptraject|m&a|merger|acquisition|investment|investeerder|holland capital|growth partnership)'::text) OR (b.source_summary ~* '(overname|overnemen|bedrijf verkopen|verkooptraject|m&a|merger|investment|investeerder|holland capital|growth partnership)'::text)) AND (NOT ((((b.source_headline || ' '::text) || b.source_summary) ~* '(talent acquisition|volume recruitment|recruitment|recruiter)'::text) AND (((b.source_headline || ' '::text) || b.source_summary) !~* '(overname|overnemen|bedrijf verkopen|verkooptraject|m&a|merger|investment|investeerder|holland capital|growth partnership)'::text))))
                    WHEN (COALESCE(b.predicted_buying_trigger, ''::text) ~* 'ai_data_digitalisation'::text) THEN ((b.source_headline !~* '(suppliers?|manufacturers?|directory|sitemap)'::text) AND ((b.source_headline ~* '(^|[^a-z])(ai|artificial intelligence|data|digital|digitalis|automation|machine learning|smart)'::text) OR ((b.source_summary ~* '(^|[^a-z])(ai|artificial intelligence|data|digital|digitalis|automation|machine learning|smart)'::text) AND (b.source_summary !~* '(supplier_country_detail|suppliers from|chinese manufacturers)'::text) AND ((lower(b.source_summary) ~~ (('%'::text || lower(split_part(COALESCE(b.company_name, ''::text), ' '::text, 1))) || '%'::text)) OR (lower(b.source_summary) ~~ (('%'::text || lower(split_part(COALESCE(b.person_name, ''::text), ' '::text, 1))) || '%'::text))))))
                    WHEN (COALESCE(b.predicted_buying_trigger, ''::text) ~* 'erp_afas_change'::text) THEN (((b.source_headline || ' '::text) || b.source_summary) ~* '(afas|erp|enterprise resource|software migration|systeemmigratie|implementatie)'::text)
                    ELSE false
                END AS source_trigger_relevance
           FROM b
        ), c AS (
         SELECT b2.action_id,
            b2.event_id,
            b2.dedupe_key,
            b2.subject_key,
            b2.person_key,
            b2.company_key,
            b2.action_type,
            b2.channel,
            b2.priority,
            b2.reason,
            b2.evidence,
            b2.message_draft,
            b2.source_url,
            b2.status,
            b2.due_at,
            b2.executed_at,
            b2.outcome_id,
            b2.created_at,
            b2.updated_at,
            b2.content_key,
            b2.topic_key,
            b2.campaign_key,
            b2.opportunity_key,
            b2.expected_value_eur,
            b2.person_name,
            b2.company_name,
            b2.role,
            b2.channel_norm,
            b2.stage_hint,
            b2.buying_state_hint,
            b2.predicted_problem,
            b2.predicted_buying_trigger,
            b2.predicted_objection,
            b2.intent_hint,
            b2.has_verified_trigger,
            b2.warmth_hint,
            b2.human_readable_context,
            b2.source_headline,
            b2.source_summary,
            b2.source_trigger_relevance,
                CASE
                    WHEN ((b2.action_type = 'reply_post'::text) OR (b2.channel_norm = ANY (ARRAY['linkedin_personal'::text, 'linkedin_comment'::text]))) THEN 'value_comment'::text
                    WHEN ((b2.predicted_objection IS NOT NULL) OR (b2.action_type ~* 'objection'::text)) THEN 'objection_response'::text
                    WHEN ((b2.action_type ~* '(follow|reminder|breakup)'::text) AND (COALESCE(((b2.evidence ->> 'touch_number'::text))::integer, 0) >= 5)) THEN 'graceful_close'::text
                    WHEN (b2.action_type ~* '(follow|reminder)'::text) THEN 'followup_new_angle'::text
                    WHEN ((COALESCE(b2.stage_hint, ''::text) ~* '(decision|proposal|qualified|meeting)'::text) OR (b2.action_type ~* '(proposal|close)'::text)) THEN 'commitment_close'::text
                    WHEN (b2.has_verified_trigger AND b2.human_readable_context AND b2.source_trigger_relevance AND (b2.intent_hint >= 0.40)) THEN 'trigger_outreach'::text
                    WHEN (b2.human_readable_context AND (b2.intent_hint >= 0.65) AND ((NOT b2.has_verified_trigger) OR b2.source_trigger_relevance)) THEN 'challenger_insight'::text
                    WHEN ((b2.warmth_hint >= 0.45) OR (b2.action_type ~* '(reply|conversation)'::text)) THEN 'spin_diagnose'::text
                    ELSE 'value_first'::text
                END AS play_key
           FROM b2
        )
 SELECT c.action_id,
    c.dedupe_key,
    c.subject_key,
    c.person_key,
    c.company_key,
    c.person_name,
    c.company_name,
    c.role,
    c.action_type,
    c.channel,
    c.channel_norm,
    c.status,
    c.priority,
    c.reason,
    c.message_draft,
    c.source_url,
    c.evidence,
    c.opportunity_key,
    c.content_key,
    c.topic_key,
    c.campaign_key,
    c.expected_value_eur,
    c.stage_hint,
    c.buying_state_hint,
    c.predicted_problem,
    c.predicted_buying_trigger,
    c.predicted_objection,
    c.intent_hint,
    c.warmth_hint,
    c.has_verified_trigger,
    p.play_key,
    p.play_name,
    p.objective,
    p.psychology,
    p.message_structure,
    p.cta_style,
    p.tone_rules,
    p.prohibited,
    COALESCE(((p.max_words ->> c.channel_norm))::integer, ((p.max_words ->> 'linkedin_dm'::text))::integer, ((p.max_words ->> 'email'::text))::integer, 100) AS max_words,
    jsonb_build_object('contract', 'powerhouse-human-commercial-message-plan-v5', 'message_strategy', p.play_key, 'play_key', p.play_key, 'play_name', p.play_name, 'objective', p.objective, 'psychology', p.psychology, 'message_structure', p.message_structure, 'cta_style', p.cta_style, 'tone_rules', p.tone_rules, 'prohibited', p.prohibited, 'max_words', COALESCE(((p.max_words ->> c.channel_norm))::integer, ((p.max_words ->> 'linkedin_dm'::text))::integer, ((p.max_words ->> 'email'::text))::integer, 100), 'human_readable_context', c.human_readable_context, 'source_trigger_relevance', c.source_trigger_relevance, 'brand_voice', jsonb_build_object('jij_vorm', true, 'short_sentences', true, 'human', true, 'concrete', true, 'humor', 'light and situational only when natural; never at prospect expense', 'positioning', 'Uit hoofden, in je bedrijf. En dan werkend.', 'sales_style', 'help first; smallest logical commitment; no meeting push', 'avoid', jsonb_build_array('corporate jargon', 'AI hype', 'generic compliment', 'fake urgency', 'pressure', 'service catalogue')), 'quality_contract', jsonb_build_object('one_primary_problem', true, 'one_cta_max', true, 'generic_opening_forbidden', true, 'facts_only', true, 'hypotheses_labeled', true, 'humanity_required', true, 'generic_compliment_forbidden', true, 'reply_guilt_forbidden', true, 'machine_taxonomy_as_personalization_forbidden', true, 'trigger_requires_human_readable_context', true, 'trigger_requires_semantic_source_match', true, 'directories_are_not_trigger_evidence', true), 'learning_key', ((((p.play_key || ':'::text) || c.channel_norm) || ':'::text) || COALESCE(NULLIF(c.stage_hint, ''::text), 'unknown'::text))) AS message_plan
   FROM (c
     JOIN powerhouse_sales_playbook_v1 p ON (((p.play_key = c.play_key) AND p.active)))$ddl$;
revoke all on public.powerhouse_commercial_message_plan_v1 from public,anon,authenticated;
grant all on public.powerhouse_commercial_message_plan_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_commercial_memory_v1') is null then
execute $ddl$create view public.powerhouse_commercial_memory_v1 with (security_invoker=true) as
SELECT r.person_key,
    r.company_key,
    r.person_name,
    r.company_name,
    r.available_channels,
    r.company_intent_score,
    r.relationship_revenue_score,
    r.realized_revenue_eur,
    r.positive_outcomes,
    r.won_outcomes,
    r.recent_relationship_evidence,
    p.commercial_state,
    p.commercial_heat,
    p.predictive_brief,
    COALESCE(a.touch_count, (0)::bigint) AS touch_count,
    a.last_touch_at,
    a.last_channel,
    a.last_message,
    a.last_action_evidence,
    COALESCE(o.outcome_count, (0)::bigint) AS outcome_count,
    o.last_outcome_at,
    o.last_outcome_type,
    o.last_outcome_evidence,
    COALESCE(x.experiment_count, (0)::bigint) AS experiment_count,
    x.last_model_version,
    COALESCE(l.learning_count, (0)::bigint) AS applicable_learning_count,
    l.learning_evidence,
    COALESCE(e.runtime_evidence_90d, 0) AS runtime_events_90d,
    e.company_news_120d,
    e.source_snapshot,
    now() AS assembled_at
   FROM ((((((powerhouse_relationship_revenue_intelligence_v1 r
     LEFT JOIN powerhouse_predictive_commercial_brief_cache_v1 p ON ((p.person_key = r.person_key)))
     LEFT JOIN LATERAL ( SELECT count(*) AS touch_count,
            max(COALESCE(a_1.executed_at, a_1.created_at)) AS last_touch_at,
            (array_agg(a_1.channel ORDER BY COALESCE(a_1.executed_at, a_1.created_at) DESC))[1] AS last_channel,
            (array_agg(a_1.message_draft ORDER BY COALESCE(a_1.executed_at, a_1.created_at) DESC))[1] AS last_message,
            (array_agg(a_1.evidence ORDER BY COALESCE(a_1.executed_at, a_1.created_at) DESC))[1] AS last_action_evidence
           FROM powerhouse_sales_actions a_1
          WHERE (a_1.person_key = r.person_key)) a ON (true))
     LEFT JOIN LATERAL ( SELECT count(*) AS outcome_count,
            max(o_1.created_at) AS last_outcome_at,
            (array_agg(o_1.outcome_type ORDER BY o_1.created_at DESC))[1] AS last_outcome_type,
            (array_agg(o_1.evidence ORDER BY o_1.created_at DESC))[1] AS last_outcome_evidence
           FROM powerhouse_sales_outcomes o_1
          WHERE (o_1.person_key = r.person_key)) o ON (true))
     LEFT JOIN LATERAL ( SELECT count(*) AS experiment_count,
            (array_agg(x_1.model_version ORDER BY x_1.assigned_at DESC))[1] AS last_model_version
           FROM powerhouse_experiment_assignments x_1
          WHERE (x_1.subject_key = r.person_key)) x ON (true))
     LEFT JOIN LATERAL ( SELECT count(*) AS learning_count,
            jsonb_agg(jsonb_build_object('fingerprint', l_1.fingerprint, 'hypothesis', l_1.hypothesis, 'effect', l_1.effect, 'confidence', l_1.confidence) ORDER BY l_1.confidence DESC) AS learning_evidence
           FROM powerhouse_sales_learnings l_1
          WHERE ((l_1.status = ANY (ARRAY['proven'::text, 'testing'::text])) AND ((l_1.subject_key = r.person_key) OR (l_1.scope = ANY (ARRAY['system'::text, 'channel'::text]))))) l ON (true))
     LEFT JOIN powerhouse_connection_enrichment_state_v1 e ON ((e.person_key = r.person_key)))$ddl$;
revoke all on public.powerhouse_commercial_memory_v1 from public,anon,authenticated;
grant all on public.powerhouse_commercial_memory_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_sales_machine_decision_context_v1') is null then
execute $ddl$create view public.powerhouse_sales_machine_decision_context_v1 with (security_invoker=true) as
SELECT person_key,
    company_key,
    person_name,
    company_name,
    available_channels,
    company_intent_score,
    relationship_revenue_score,
    realized_revenue_eur,
    positive_outcomes,
    won_outcomes,
    recent_relationship_evidence,
    commercial_state,
    commercial_heat,
    predictive_brief,
    touch_count,
    last_touch_at,
    last_channel,
    last_message,
    last_action_evidence,
    outcome_count,
    last_outcome_at,
    last_outcome_type,
    last_outcome_evidence,
    experiment_count,
    last_model_version,
    applicable_learning_count,
    learning_evidence,
    runtime_events_90d,
    company_news_120d,
    source_snapshot,
    assembled_at,
        CASE
            WHEN (last_outcome_type IS NOT NULL) THEN 'OUTCOME_AWARE'::text
            WHEN (touch_count > 0) THEN 'HISTORY_AWARE'::text
            WHEN ((runtime_events_90d > 0) OR (company_news_120d > 0)) THEN 'EVIDENCE_AWARE'::text
            ELSE 'PREDICTIVE_BASELINE'::text
        END AS memory_state,
    jsonb_build_object('predictive', jsonb_build_object('state', commercial_state, 'heat', commercial_heat, 'brief', predictive_brief), 'relationship', jsonb_build_object('intent', company_intent_score, 'revenue_score', relationship_revenue_score, 'realized_revenue_eur', realized_revenue_eur), 'touch_history', jsonb_build_object('count', touch_count, 'last_at', last_touch_at, 'channel', last_channel, 'message', last_message, 'evidence', last_action_evidence), 'outcomes', jsonb_build_object('count', outcome_count, 'last_at', last_outcome_at, 'type', last_outcome_type, 'evidence', last_outcome_evidence), 'experiments', jsonb_build_object('count', experiment_count, 'last_model_version', last_model_version), 'learning', jsonb_build_object('count', applicable_learning_count, 'evidence', learning_evidence), 'enrichment', jsonb_build_object('runtime_events_90d', runtime_events_90d, 'company_news_120d', company_news_120d, 'sources', source_snapshot)) AS decision_context
   FROM powerhouse_commercial_memory_v1 m$ddl$;
revoke all on public.powerhouse_sales_machine_decision_context_v1 from public,anon,authenticated;
grant all on public.powerhouse_sales_machine_decision_context_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_intelligence_fabric_v1') is null then
execute $ddl$create view public.powerhouse_intelligence_fabric_v1 with (security_invoker=true) as
SELECT 'runtime'::text AS domain,
    COALESCE(powerhouse_runtime_events.person_key, powerhouse_runtime_events.company_key, powerhouse_runtime_events.subject_key, powerhouse_runtime_events.topic_key, powerhouse_runtime_events.content_key, powerhouse_runtime_events.opportunity_key, powerhouse_runtime_events.dedupe_key) AS entity_key,
    powerhouse_runtime_events.occurred_at AS observed_at,
    powerhouse_runtime_events.confidence,
    powerhouse_runtime_events.source,
    powerhouse_runtime_events.event_type AS signal_type,
    powerhouse_runtime_events.evidence
   FROM powerhouse_runtime_events
UNION ALL
 SELECT 'forecast'::text AS domain,
    COALESCE(powerhouse_forecasts.topic_key, powerhouse_forecasts.forecast_key) AS entity_key,
    COALESCE(powerhouse_forecasts.updated_at, powerhouse_forecasts.created_at) AS observed_at,
    powerhouse_forecasts.confidence,
    'powerhouse_forecasts'::text AS source,
    powerhouse_forecasts.status AS signal_type,
    powerhouse_forecasts.evidence
   FROM powerhouse_forecasts
UNION ALL
 SELECT 'learning'::text AS domain,
    COALESCE(powerhouse_sales_learnings.subject_key, powerhouse_sales_learnings.topic_key, powerhouse_sales_learnings.content_key, powerhouse_sales_learnings.fingerprint) AS entity_key,
    COALESCE(powerhouse_sales_learnings.updated_at, powerhouse_sales_learnings.created_at) AS observed_at,
    powerhouse_sales_learnings.confidence,
    'powerhouse_sales_learnings'::text AS source,
    powerhouse_sales_learnings.status AS signal_type,
    powerhouse_sales_learnings.evidence
   FROM powerhouse_sales_learnings
UNION ALL
 SELECT 'outcome'::text AS domain,
    COALESCE(powerhouse_sales_outcomes.person_key, powerhouse_sales_outcomes.company_key, powerhouse_sales_outcomes.subject_key, powerhouse_sales_outcomes.topic_key, powerhouse_sales_outcomes.content_key, powerhouse_sales_outcomes.opportunity_key, powerhouse_sales_outcomes.dedupe_key) AS entity_key,
    powerhouse_sales_outcomes.occurred_at AS observed_at,
    (1)::numeric AS confidence,
    'powerhouse_sales_outcomes'::text AS source,
    powerhouse_sales_outcomes.outcome_type AS signal_type,
    powerhouse_sales_outcomes.evidence
   FROM powerhouse_sales_outcomes
UNION ALL
 SELECT 'seo'::text AS domain,
    powerhouse_seo_keyword_revenue_priority_v1.keyword AS entity_key,
    now() AS observed_at,
    NULL::numeric AS confidence,
    powerhouse_seo_keyword_revenue_priority_v1.source,
    'seo_keyword_revenue_priority'::text AS signal_type,
    powerhouse_seo_keyword_revenue_priority_v1.evidence
   FROM powerhouse_seo_keyword_revenue_priority_v1
UNION ALL
 SELECT 'email_reply'::text AS domain,
    COALESCE(a.person_key, a.company_key, e.sender_email, (e.reply_event_id)::text) AS entity_key,
    e.occurred_at AS observed_at,
    e.intent_score AS confidence,
    e.provider AS source,
    e.reply_class AS signal_type,
    jsonb_build_object('action_id', e.action_id, 'thread_id', e.provider_thread_id, 'objection_code', e.objection_code, 'next_action', e.next_action, 'classification', e.classification_evidence) AS evidence
   FROM (powerhouse_email_reply_events e
     LEFT JOIN powerhouse_sales_actions a ON ((a.action_id = e.action_id)))
UNION ALL
 SELECT 'social_metric'::text AS domain,
    s.post_id AS entity_key,
    s.observed_at,
    NULL::numeric AS confidence,
    s.source,
    'social_metric_snapshot'::text AS signal_type,
    (s.metrics || jsonb_build_object('data_quality', s.data_quality, 'source_event_id', s.source_event_id)) AS evidence
   FROM social_metric_snapshots s
UNION ALL
 SELECT 'content'::text AS domain,
    COALESCE((a.generation_evidence ->> 'content_key'::text), a.title, ((a.channel || ':'::text) || (a.run_date)::text)) AS entity_key,
    COALESCE(a.updated_at, a.created_at) AS observed_at,
    NULL::numeric AS confidence,
    a.channel AS source,
    a.artifact_type AS signal_type,
    (COALESCE(a.generation_evidence, '{}'::jsonb) || jsonb_build_object('status', a.status, 'title', a.title, 'cta', a.cta)) AS evidence
   FROM powerhouse_content_artifacts a
UNION ALL
 SELECT 'external_signal'::text AS domain,
    COALESCE(e.url, e.onderwerp, e.titel) AS entity_key,
    COALESCE(e.gepubliceerd_op, e.opgehaald_op) AS observed_at,
    e.vertrouwen AS confidence,
    'bg_externe_signalen'::text AS source,
    e.domein AS signal_type,
    jsonb_build_object('title', e.titel, 'summary', e.samenvatting, 'relevance', e.relevantie, 'freshness', e.versheid, 'allowed', e.toegestaan, 'deadline', e.deadline) AS evidence
   FROM bg_externe_signalen e
UNION ALL
 SELECT 'experiment'::text AS domain,
    COALESCE(e.opportunity_key, e.subject_key, e.experiment_key) AS entity_key,
    COALESCE(e.updated_at, e.assigned_at) AS observed_at,
    NULL::numeric AS confidence,
    'powerhouse_experiment_assignments'::text AS source,
    e.state AS signal_type,
    (COALESCE(e.eligibility_snapshot, '{}'::jsonb) || jsonb_build_object('experiment_key', e.experiment_key, 'arm', e.assignment_arm, 'model_version', e.model_version, 'treatment_action_id', e.treatment_action_id)) AS evidence
   FROM powerhouse_experiment_assignments e$ddl$;
revoke all on public.powerhouse_intelligence_fabric_v1 from public,anon,authenticated;
grant all on public.powerhouse_intelligence_fabric_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_intelligence_fabric_health_v1') is null then
execute $ddl$create view public.powerhouse_intelligence_fabric_health_v1 with (security_invoker=true) as
SELECT domain,
    count(*) AS item_count,
    max(observed_at) AS latest_observed_at
   FROM powerhouse_intelligence_fabric_v1
  GROUP BY domain$ddl$;
revoke all on public.powerhouse_intelligence_fabric_health_v1 from public,anon,authenticated;
grant all on public.powerhouse_intelligence_fabric_health_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_revenue_learning_provenance_v1') is null then
execute $ddl$create view public.powerhouse_revenue_learning_provenance_v1 with (security_invoker=true) as
SELECT outcome_id,
    action_id,
    opportunity_key,
    outcome_type,
    channel,
    occurred_at,
    revenue_eur,
    powerhouse_action_provenance_v1(action_id) AS action_provenance,
    evidence AS outcome_evidence,
        CASE
            WHEN ((powerhouse_action_provenance_v1(action_id) #>> '{quality,passed}'::text[]) = 'true'::text) THEN 'PRE_SEND_QUALITY_PROVEN'::text
            WHEN ((powerhouse_action_provenance_v1(action_id) #> '{commercial_intelligence}'::text[]) IS NOT NULL) THEN 'LEGACY_STRATEGY_PROVEN_QUALITY_NOT_RECORDED'::text
            ELSE 'LEGACY_PARTIAL_PROVENANCE'::text
        END AS provenance_truth_class
   FROM powerhouse_sales_outcomes o
  WHERE (action_id IS NOT NULL)$ddl$;
revoke all on public.powerhouse_revenue_learning_provenance_v1 from public,anon,authenticated;
grant all on public.powerhouse_revenue_learning_provenance_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_company_signal_people_v1') is null then
execute $ddl$create view public.powerhouse_company_signal_people_v1 with (security_invoker=true) as
SELECT r.company_key,
    r.company_name,
    r.source_type,
    r.source_ref,
    r.headline,
    r.summary,
    r.signal_type,
    r.observed_at,
    r.confidence,
    r.resolution_method,
    COALESCE(NULLIF(TRIM(BOTH FROM c.sleutel), ''::text), NULLIF(TRIM(BOTH FROM c.linkedin_url), ''::text)) AS person_key,
    c.naam AS person_name,
    c.rol AS role,
    c.linkedin_url,
        CASE
            WHEN (lower(COALESCE(c.rol, ''::text)) ~ '(ceo|cfo|cio|cto|cmo|direct|owner|eigenaar|founder|manager|hoofd|head|lead)'::text) THEN 1
            ELSE 0
        END AS likely_decision_maker
   FROM (powerhouse_company_signal_resolution_v1 r
     JOIN bg_connecties c ON ((lower(regexp_replace(TRIM(BOTH FROM c.bedrijf), '\s+'::text, ' '::text, 'g'::text)) = r.company_key)))
  WHERE (COALESCE(NULLIF(TRIM(BOTH FROM c.sleutel), ''::text), NULLIF(TRIM(BOTH FROM c.linkedin_url), ''::text)) IS NOT NULL)$ddl$;
revoke all on public.powerhouse_company_signal_people_v1 from public,anon,authenticated;
grant all on public.powerhouse_company_signal_people_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_commercial_message_candidates_v1(integer,text[],uuid[])') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_commercial_message_candidates_v1(p_limit integer DEFAULT 10, p_channels text[] DEFAULT NULL::text[], p_action_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS SETOF powerhouse_commercial_message_plan_v1
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  WITH cheap_eligible AS MATERIALIZED (
    SELECT a.action_id,a.status,a.priority,
      lower(replace(a.channel,' ','_')) AS channel_norm
    FROM public.powerhouse_sales_actions a
    WHERE a.status IN ('prepared','suggested','waiting')
      AND lower(replace(a.channel,' ','_')) =
        ANY(ARRAY['email','e-mail','linkedin_dm','linkedin_personal',
                  'linkedin_comment','reply_email','reply_dm']::text[])
      AND (p_channels IS NULL OR cardinality(p_channels)=0
           OR lower(replace(a.channel,' ','_'))=ANY(p_channels))
      AND (p_action_ids IS NULL OR cardinality(p_action_ids)=0
           OR a.action_id=ANY(p_action_ids))
      AND (
        coalesce(a.evidence#>>'{commercial_intelligence,composer,contract}','')
          <> 'powerhouse-human-commercial-message-composer-v2'
        OR coalesce(a.evidence#>>'{commercial_intelligence,quality_passed}','false')
          <> 'true'
        OR coalesce(a.message_draft,'')=''
      )
  ), ranked AS (
    SELECT e.*,
      row_number() OVER (
        PARTITION BY CASE WHEN e.channel_norm IN ('email','e-mail')
          THEN 'email' ELSE 'other' END
        ORDER BY
          CASE WHEN e.status='prepared' THEN 0
               WHEN e.status='waiting' THEN 1 ELSE 2 END,
          e.priority DESC,e.action_id
      ) AS lane_rank
    FROM cheap_eligible e
  ), picked AS MATERIALIZED (
    -- Preserve 2/5 email fairness. Overfetch bounded candidate IDs to avoid
    -- losing slots if a playbook is inactive: 4x batch, max 200 IDs.
    SELECT e.*,
      CASE WHEN e.channel_norm IN ('email','e-mail')
        AND e.lane_rank<=LEAST(2,GREATEST(1,
          CEIL(GREATEST(1,LEAST(coalesce(p_limit,10),50))::numeric*0.4)::integer))
        THEN 0 ELSE 1 END AS lane_priority
    FROM ranked e
    ORDER BY
      CASE WHEN e.channel_norm IN ('email','e-mail')
        AND e.lane_rank<=LEAST(2,GREATEST(1,
          CEIL(GREATEST(1,LEAST(coalesce(p_limit,10),50))::numeric*0.4)::integer))
        THEN 0 ELSE 1 END,
      e.priority DESC,e.action_id
    LIMIT GREATEST(8,LEAST(200,4*GREATEST(1,LEAST(coalesce(p_limit,10),50))))
  )
  SELECT plan.*
  FROM picked k
  CROSS JOIN LATERAL (
    -- Deliberate optimization fence: hydrate only the selected original
    -- action IDs, not the full expensive commercial message-plan view.
    SELECT v.* FROM public.powerhouse_commercial_message_plan_v1 v
    WHERE v.action_id=k.action_id
    OFFSET 0
  ) plan
  ORDER BY k.lane_priority,k.priority DESC,k.action_id
  LIMIT GREATEST(1,LEAST(coalesce(p_limit,10),50));
$function$$ddl$;
revoke all on function public.powerhouse_commercial_message_candidates_v1(integer,text[],uuid[]) from public,anon,authenticated;
grant execute on function public.powerhouse_commercial_message_candidates_v1(integer,text[],uuid[]) to service_role;
comment on function public.powerhouse_commercial_message_candidates_v1(integer,text[],uuid[]) is 'Original composer #4198: cheap indexed action-ID fairness then bounded correlated LATERAL view hydration; no sender, policy or scheduler change.';
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.bg_connecties_linkedin_url_idx') is null then
CREATE INDEX bg_connecties_linkedin_url_idx ON public.bg_connecties USING btree (linkedin_url) WHERE (linkedin_url IS NOT NULL);
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.idx_growth_events_attribution_occurred_v1') is null then
CREATE INDEX idx_growth_events_attribution_occurred_v1 ON public.growth_events USING btree (attribution_root_key, occurred_at DESC) WHERE ((is_robot IS NOT TRUE) AND (attribution_root_key IS NOT NULL));
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.idx_growth_events_company_occurred_v1') is null then
CREATE INDEX idx_growth_events_company_occurred_v1 ON public.growth_events USING btree (NULLIF((payload ->> 'company_key'::text), ''::text), occurred_at DESC) WHERE ((is_robot IS NOT TRUE) AND (NULLIF((payload ->> 'company_key'::text), ''::text) IS NOT NULL));
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.idx_growth_events_person_occurred_v1') is null then
CREATE INDEX idx_growth_events_person_occurred_v1 ON public.growth_events USING btree (NULLIF((payload ->> 'person_key'::text), ''::text), occurred_at DESC) WHERE ((is_robot IS NOT TRUE) AND (NULLIF((payload ->> 'person_key'::text), ''::text) IS NOT NULL));
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.idx_sales_actions_company_executed_v1') is null then
CREATE INDEX idx_sales_actions_company_executed_v1 ON public.powerhouse_sales_actions USING btree (company_key, executed_at DESC) WHERE (executed_at IS NOT NULL);
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.idx_sales_actions_message_plan_pending_v1') is null then
CREATE INDEX idx_sales_actions_message_plan_pending_v1 ON public.powerhouse_sales_actions USING btree (status, priority DESC) WHERE (status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text]));
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.idx_sales_actions_opp_executed_v1') is null then
CREATE INDEX idx_sales_actions_opp_executed_v1 ON public.powerhouse_sales_actions USING btree (opportunity_key, executed_at DESC) WHERE (executed_at IS NOT NULL);
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.idx_sales_actions_person_executed_v1') is null then
CREATE INDEX idx_sales_actions_person_executed_v1 ON public.powerhouse_sales_actions USING btree (person_key, executed_at DESC) WHERE (executed_at IS NOT NULL);
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_predictive_brief_cache_person_uq') is null then
CREATE UNIQUE INDEX powerhouse_predictive_brief_cache_person_uq ON public.powerhouse_predictive_commercial_brief_cache_v1 USING btree (person_key);
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_predictive_brief_cache_state_heat_idx') is null then
CREATE INDEX powerhouse_predictive_brief_cache_state_heat_idx ON public.powerhouse_predictive_commercial_brief_cache_v1 USING btree (commercial_state, commercial_heat DESC);
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_functiondef(to_regprocedure('public.brain_run_due_value_evaluations(timestamp with time zone,integer)'))) = 'fece61b7ce323f5133f7d4366f865f41' then
execute $ddl$CREATE OR REPLACE FUNCTION public.brain_run_due_value_evaluations(p_now timestamp with time zone DEFAULT now(), p_limit integer DEFAULT 100)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  r public.brain_value_evaluations%rowtype;
  v_owner text;
  v_processed integer := 0;
  v_verified integer := 0;
  v_waiting integer := 0;
  v_limit integer := greatest(1, least(coalesce(p_limit,100),500));
  v_payload_sha text;
begin
  for r in
    select *
    from public.brain_value_evaluations
    where due_at <= p_now
      and (
        status='PENDING'
        or (status='DUE' and updated_at <= p_now - interval '23 hours')
      )
    order by due_at,tenant_id,outcome_id,horizon_days
    limit v_limit
    for update skip locked
  loop
    v_processed := v_processed + 1;

    select coalesce(nullif(owner_id,''),'Outcome Evaluation Runtime')
      into v_owner
    from public.brain_records
    where tenant_id=r.tenant_id
      and (record_id=r.outcome_id or subject_id=r.outcome_id)
    order by observed_at desc
    limit 1;
    v_owner := coalesce(v_owner,'Outcome Evaluation Runtime');

    if r.result is not null and cardinality(coalesce(r.evidence_ids,'{}'::text[])) > 0 then
      update public.brain_value_evaluations
      set status='COMPLETED',verified=true,verified_at=p_now,updated_at=p_now
      where tenant_id=r.tenant_id and outcome_id=r.outcome_id and horizon_days=r.horizon_days;

      perform public.brain_append_record(
        r.tenant_id,
        'value:'||r.tenant_id||':'||r.outcome_id||':'||r.horizon_days::text,
        'Value','value',r.outcome_id,
        'outcome-horizon:'||r.tenant_id||':'||r.outcome_id,
        array[r.outcome_id],v_owner,'REALISED',p_now,true,true,r.result,
        coalesce(r.evidence_ids,'{}'::text[]),
        jsonb_build_object('source','brain_run_due_value_evaluations','dueAt',r.due_at,'evaluatedAt',p_now),
        jsonb_build_object('realised',true,'horizonDays',r.horizon_days,'dueAt',r.due_at,'evaluatedAt',p_now),
        'outcome-horizon:'||r.tenant_id||':'||r.outcome_id||':'||r.horizon_days::text,
        null
      );
      v_verified := v_verified + 1;
    else
      update public.brain_value_evaluations
      set status='DUE',verified=false,updated_at=p_now
      where tenant_id=r.tenant_id and outcome_id=r.outcome_id and horizon_days=r.horizon_days;

      v_payload_sha := encode(digest(convert_to(r.tenant_id||'|'||r.outcome_id||'|'||r.horizon_days::text,'UTF8'),'sha256'),'hex');
      insert into public.brain_obligations(
        obligation_type,capability_id,business_entity,business_period,business_timezone,
        payload_sha256,owner,state,evidence
      ) values (
        'OUTCOME_HORIZON_EVIDENCE','outcome-horizon-evaluator',r.outcome_id,
        r.horizon_days::text,'UTC',v_payload_sha,v_owner,'OPEN',
        jsonb_build_object('tenantId',r.tenant_id,'outcomeId',r.outcome_id,'horizonDays',r.horizon_days,'dueAt',r.due_at,'lastEvaluatedAt',p_now,'reason','current evidence and result required')
      )
      on conflict (obligation_type,capability_id,business_entity,business_period,business_timezone) do update
      set payload_sha256=excluded.payload_sha256,
          owner=excluded.owner,
          state=case when public.brain_obligations.state='FULFILLED' then public.brain_obligations.state else 'OPEN' end,
          evidence=excluded.evidence,
          updated_at=now(),
          version=public.brain_obligations.version+1;
      v_waiting := v_waiting + 1;
    end if;
  end loop;

  return jsonb_build_object(
    'processed',v_processed,
    'verified',v_verified,
    'waitingForEvidence',v_waiting,
    'evaluatedAt',p_now
  );
end;
$function$$ddl$;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_functiondef(to_regprocedure('public.bg_content_lessen()'))) = '93eabd753983abbbd4e076c2a7cbdbb4' then
execute $ddl$CREATE OR REPLACE FUNCTION public.bg_content_lessen()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
 v_n integer; v_reacties numeric; v_impressies numeric; v_geclassificeerd integer; v_geschreven integer:=0;
 v_personal_n integer; v_personal_impr numeric; v_personal_react numeric; v_company_n integer; v_company_impr numeric; v_company_react numeric;
begin
 select count(*),coalesce(sum(reacties),0),coalesce(sum(impressies),0),count(*) filter(where hook_type is not null)
 into v_n,v_reacties,v_impressies,v_geclassificeerd from public.bg_post_prestatie where impressies>0;

 if v_n>=8 then
  insert into public.bg_schrijfregels(regel_id,onderwerp,regel,onderbouwing,bewijs_n,vertrouwen,status)
  values('slotvraag','Slotvraag',
   case when v_reacties=0 then 'De huidige slotvraag levert geen reacties op. Vraag niet om een mening maar om een concreet voorbeeld uit hun eigen week, en stel de vraag aan één type lezer.'
        when v_impressies>0 and (100.0*v_reacties/v_impressies)<0.10 then 'Slotvragen leveren wel reacties op, maar de respons is zeer laag. Behandel dit niet als winnaar: test concretere, smallere vragen en vergelijk reactie per 1.000 impressies.'
        else 'De slotvraag levert aantoonbaar respons op; behoud de best presterende vraagvorm en blijf tegen alternatieven testen.' end,
   format('%s posts met bereik, samen %s reacties op %s impressies (%s%% reacties per impressie).',v_n,v_reacties,v_impressies,case when v_impressies>0 then round(100.0*v_reacties/v_impressies,3)::text else '0' end),
   v_n,least(0.9,0.4+v_n*0.03),'actief')
  on conflict(regel_id) do update set regel=excluded.regel,onderbouwing=excluded.onderbouwing,bewijs_n=excluded.bewijs_n,vertrouwen=excluded.vertrouwen,status=excluded.status,bijgewerkt_op=now();
  v_geschreven:=v_geschreven+1;
 end if;

 insert into public.bg_schrijfregels(regel_id,onderwerp,regel,onderbouwing,bewijs_n,vertrouwen,status)
 select 'kanaalkeuze','Kanaalkeuze',format('Zet het zwaartepunt op %s: daar staat het gemiddelde bereik op %s per post.',platform,round(avg(impressies))),
 format('%s posts gemeten op dit kanaal.',count(*)),count(*)::int,least(0.85,0.35+count(*)*0.03),case when count(*)>=5 then 'actief' else 'te weinig bewijs' end
 from public.bg_post_prestatie where impressies>0 group by platform order by avg(impressies) desc limit 1
 on conflict(regel_id) do update set regel=excluded.regel,onderbouwing=excluded.onderbouwing,bewijs_n=excluded.bewijs_n,vertrouwen=excluded.vertrouwen,status=excluded.status,bijgewerkt_op=now();
 v_geschreven:=v_geschreven+1;

 if v_geclassificeerd>=6 then
  insert into public.bg_schrijfregels(regel_id,onderwerp,regel,onderbouwing,bewijs_n,vertrouwen,status)
  select 'haaktype','Haaktype',format('Gebruik het haaktype "%s": gemiddeld %s%% interactie tegen %s%% over alle posts.',hook_type,round(avg(interactie_pct),2),(select round(avg(interactie_pct),2) from public.bg_post_prestatie where impressies>0)),
  format('%s posts met dit haaktype.',count(*)),count(*)::int,least(0.85,0.35+count(*)*0.05),case when count(*)>=3 then 'actief' else 'te weinig bewijs' end
  from public.bg_post_prestatie where impressies>0 and hook_type is not null group by hook_type order by avg(interactie_pct) desc nulls last limit 1
  on conflict(regel_id) do update set regel=excluded.regel,onderbouwing=excluded.onderbouwing,bewijs_n=excluded.bewijs_n,vertrouwen=excluded.vertrouwen,status=excluded.status,bijgewerkt_op=now();
  v_geschreven:=v_geschreven+1;
 end if;

 insert into public.bg_schrijfregels(regel_id,onderwerp,regel,onderbouwing,bewijs_n,vertrouwen,status)
 select 'doorklik','Doorklik naar de site',
 case when sum(kliks)=0 then 'Geen enkele gemeten post levert een klik naar de site op. Zet op zakelijke kanalen een meetbare, relevante route naar een concrete volgende stap; persoonlijk LinkedIn blijft vrij van zakelijke CTA''s.'
      when sum(kliks)<greatest(3,count(*)/20.0) then 'Er zijn enkele kliks, maar te weinig bewijs om de huidige verwijsvorm als winnaar te behandelen. Test zakelijke CTA en landingsroute verder op gekwalificeerde bezoeken en orders.'
      else format('Posts leveren kliks op (%s gemeten); behoud de best presterende zakelijke verwijsvorm en optimaliseer verder op leads en omzet.',sum(kliks)) end,
 format('%s posts gemeten, %s kliks in totaal.',count(*),sum(kliks)),count(*)::int,least(0.9,0.4+count(*)*0.03),case when count(*)>=5 then 'actief' else 'te weinig bewijs' end
 from public.bg_post_prestatie where impressies>0
 on conflict(regel_id) do update set regel=excluded.regel,onderbouwing=excluded.onderbouwing,bewijs_n=excluded.bewijs_n,vertrouwen=excluded.vertrouwen,status=excluded.status,bijgewerkt_op=now();
 v_geschreven:=v_geschreven+1;

 select count(*),coalesce(sum(p.impressies),0),coalesce(sum(p.reacties),0) into v_personal_n,v_personal_impr,v_personal_react
 from public.bg_post_prestatie p join public.social_posts s on s.post_id=p.post_id where p.impressies>0 and s.channel_kind='linkedin_personal';
 select count(*),coalesce(sum(p.impressies),0),coalesce(sum(p.reacties),0) into v_company_n,v_company_impr,v_company_react
 from public.bg_post_prestatie p join public.social_posts s on s.post_id=p.post_id where p.impressies>0 and s.channel_kind='linkedin_company';

 insert into public.bg_schrijfregels(regel_id,onderwerp,regel,onderbouwing,bewijs_n,vertrouwen,status,bron)
 values('linkedin-channel-role-evidence-v1','LinkedIn kanaalrollen',
 case when v_personal_n>=3 and v_company_n>=3 and v_personal_impr/greatest(v_personal_n,1)>3*(v_company_impr/greatest(v_company_n,1))
      then 'Behandel Arthur persoonlijk en de bedrijfspagina niet als dezelfde contentmachine. Persoonlijk LinkedIn optimaliseert op menselijke herkenning, bereik en echte conversatie zonder zakelijke leadbrug. LinkedIn bedrijf optimaliseert op MKB-probleemherkenning, bewijs, concrete waarde, meetbare vervolgstap en omzet. Cross-posten of dezelfde copy hergebruiken is verboden.'
      else 'Behandel Arthur persoonlijk en de bedrijfspagina als afzonderlijke experimentarmen met eigen doel en copy. Hergebruik geen identieke copy; leer per kanaal op genormaliseerde uitkomsten.' end,
 format('Observed: personal %s posts/%s impressies/%s reacties; company %s posts/%s impressies/%s reacties. Vergelijking gebruikt alleen posts met gemeten impressies en expliciete channel_kind.',v_personal_n,v_personal_impr,v_personal_react,v_company_n,v_company_impr,v_company_react),
 least(v_personal_n,v_company_n),0.95,case when v_personal_n>=3 and v_company_n>=3 then 'actief' else 'te weinig bewijs' end,'metingen+channel_identity')
 on conflict(regel_id) do update set regel=excluded.regel,onderbouwing=excluded.onderbouwing,bewijs_n=excluded.bewijs_n,vertrouwen=excluded.vertrouwen,status=excluded.status,bron=excluded.bron,bijgewerkt_op=now();
 v_geschreven:=v_geschreven+1;

 return jsonb_build_object('regels',v_geschreven,'posts_gemeten',v_n,'posts_geclassificeerd',v_geclassificeerd,'linkedin_personal_posts',v_personal_n,'linkedin_company_posts',v_company_n,'op',now());
end;$function$$ddl$;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_functiondef(to_regprocedure('intern.bg_experimenten_beoordelen()'))) = 'c77309c455df5ff01687511463ba533c' then
execute $ddl$CREATE OR REPLACE FUNCTION intern.bg_experimenten_beoordelen()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e record; b jsonb; t jsonb; p1 numeric; p2 numeric; n1 int; n2 int; pp numeric; z numeric; pwaarde numeric; uplift numeric; v_advies text; n int := 0;
begin
  for e in select * from public.social_experiments where status = 'ACTIVE' and meetpunt is not null and onderdeel is not null loop
    b := coalesce(e.basislijn, intern.bg_experiment_meet(e.pagina, e.meetpunt, e.started_at - make_interval(days => coalesce(e.looptijd_dagen, 21)), e.started_at));
    t := intern.bg_experiment_meet(e.pagina, e.meetpunt, e.started_at, now());
    n1 := (b->>'sessies')::int; n2 := (t->>'sessies')::int;
    p1 := case when n1 > 0 then (b->>'conversies')::numeric / n1 end; p2 := case when n2 > 0 then (t->>'conversies')::numeric / n2 end;
    if n1 > 0 and n2 > 0 then
      pp := ((b->>'conversies')::numeric + (t->>'conversies')::numeric) / (n1 + n2);
      z := case when pp > 0 and pp < 1 then (p2 - p1) / sqrt(pp * (1 - pp) * (1.0 / n1 + 1.0 / n2)) end;
      pwaarde := case when z is not null then round((2 / (1 + exp(least(700, 2 * 0.7988 * abs(z) * (1 + 0.04417 * z * z)))))::numeric, 4) end;
      uplift := case when p1 > 0 then round((p2 - p1) / p1, 4) end;
    end if;
    v_advies := case
      when n2 < coalesce(e.min_steekproef, 50) and current_date < coalesce(e.beslisdatum, current_date) then null
      when n2 < coalesce(e.min_steekproef, 50) then 'verlengen'
      when pwaarde is not null and pwaarde < 0.10 and p2 > p1 then 'behouden'
      when pwaarde is not null and pwaarde < 0.10 and p2 < p1 then 'verwerpen'
      when current_date >= coalesce(e.beslisdatum, current_date) then 'verwerpen'
      else null end;
    update public.social_experiments set basislijn = b,
      resultaat = jsonb_build_object('basislijn', b, 'tijdens', t, 'uplift_relatief', uplift, 'p_waarde', pwaarde, 'beoordeeld_op', now()),
      advies = v_advies, updated_at = now()
    where tenant_id = e.tenant_id and experiment_id = e.experiment_id;
    n := n + 1;
  end loop;
  return jsonb_build_object('beoordeeld', n);
end $function$$ddl$;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_functiondef(to_regprocedure('intern.bg_salescyclus_cijfers(integer)'))) = '5ba0c846ace691d80deb58774fd3eca6' then
execute $ddl$CREATE OR REPLACE FUNCTION intern.bg_salescyclus_cijfers(p_dagen integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with raw as materialized (select * from public.bg_interacties where not is_robot and sessie is not null and coalesce(gebeurd_op, ontvangen_op) >= now() - make_interval(days => greatest(1, least(coalesce(p_dagen, 30), 365)))),
  human_sessions as materialized (select sessie from raw group by sessie
    having bool_or(gebeurtenis in ('scroll','formulier_start','formulier_verzonden') or (gebeurtenis='tijd_op_pagina' and seconden>=10) or toestemming) or count(distinct pad)>1),
  m as materialized (select raw.* from raw join human_sessions using (sessie)),
  sess as (
    select sessie,
      (array_agg(pad order by coalesce(gebeurd_op, ontvangen_op)) filter (where gebeurtenis = 'pagina'))[1] as landing,
      coalesce(max(herkomst), max(nullif(bron_domein, '')), '(direct)') as herkomst,
      bool_or(gebeurtenis = 'klik' and (element_doel like 'extern:calendly.com%' or element_doel like 'extern:%calendly%' or element_doel in ('mailto', 'tel') or element_doel in ('/offerte', '/frisse-blik', '/zelfscan', '/aanmelden', '/start', '/contact', '/ai-scan'))) as intentie
    from m group by sessie),
  uit as materialized (select attribution_root_key sessie, stage, revenue_eur from public.growth_outcomes where attribution_root_key in (select sessie from human_sessions)),
  per_sessie as (
    select s.*,
      exists (select 1 from uit u where u.sessie = s.sessie and u.stage in ('lead','qualified_lead','appointment','proposal','won_order')) as lead,
      exists (select 1 from uit u where u.sessie = s.sessie and u.stage in ('appointment','proposal','won_order')) as gesprek,
      exists (select 1 from uit u where u.sessie = s.sessie and u.stage in ('proposal','won_order')) as offerte,
      exists (select 1 from uit u where u.sessie = s.sessie and u.stage = 'won_order') as order_,
      coalesce((select sum(revenue_eur) from uit u where u.sessie = s.sessie and u.stage in ('won_order','revenue')), 0) as omzet
    from sess s),
  agg as (
    select 'herkomst' as dimensie, herkomst as waarde, count(*) bezoekers, count(*) filter (where intentie) intentie, count(*) filter (where lead) leads, count(*) filter (where gesprek) gesprekken, count(*) filter (where offerte) offertes, count(*) filter (where order_) orders, sum(omzet) omzet from per_sessie group by herkomst
    union all
    select 'landing', coalesce(landing, '(onbekend)'), count(*), count(*) filter (where intentie), count(*) filter (where lead), count(*) filter (where gesprek), count(*) filter (where offerte), count(*) filter (where order_), sum(omzet) from per_sessie group by landing)
  select jsonb_build_object(
    'trechter_totaal', (select jsonb_build_object('bezoekers', count(*), 'intentie', count(*) filter (where intentie), 'leads', count(*) filter (where lead), 'gesprekken', count(*) filter (where gesprek), 'offertes', count(*) filter (where offerte), 'orders', count(*) filter (where order_), 'omzet', sum(omzet)) from per_sessie),
    'trechter', coalesce((select jsonb_agg(to_jsonb(a) order by a.dimensie, a.bezoekers desc) from (select * from agg order by bezoekers desc limit 80) a), '[]'::jsonb),
    'uitkomsten_zonder_sessie', coalesce((select jsonb_agg(jsonb_build_object('bron', source, 'fase', stage, 'aantal', n, 'omzet', omzet)) from (
        select coalesce(o.source, '?') source, o.stage, count(*) n, sum(o.revenue_eur) omzet from public.growth_outcomes o
        where o.occurred_at >= now() - make_interval(days => greatest(1, least(coalesce(p_dagen, 30), 365)))
          and not exists (select 1 from public.bg_interacties i where i.sessie = o.attribution_root_key) group by 1, 2) x), '[]'::jsonb),
    'experimenten', coalesce((select jsonb_agg(jsonb_build_object('id', experiment_id, 'status', status, 'hypothese', hypothesis, 'onderdeel', onderdeel, 'pagina', pagina, 'controle', controle, 'variant', variant,
        'meetpunt', meetpunt, 'min_steekproef', min_steekproef, 'looptijd_dagen', looptijd_dagen, 'beslisdatum', beslisdatum, 'resultaat', resultaat, 'advies', advies, 'besluit', besluit, 'onderbouwing', onderbouwing, 'voorgesteld_door', voorgesteld_door, 'aangemaakt', created_at)
        order by case status when 'ACTIVE' then 0 when 'PLANNED' then 1 else 2 end, created_at desc) from public.social_experiments where tenant_id = 'bedrijfsgeheugen' and onderdeel is not null), '[]'::jsonb),
    'contentexperimenten', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from public.social_experiments where tenant_id = 'bedrijfsgeheugen' and onderdeel is null group by status) c), '{}'::jsonb),
    'lessen', coalesce((select jsonb_agg(jsonb_build_object('claim', claim, 'status', status, 'effect', effect_size, 'steekproef', sample_size, 'betrouwbaarheid', confidence, 'bijgewerkt', last_validated_at) order by last_validated_at desc nulls last) from (select * from public.revenue_learnings where tenant_id = 'bedrijfsgeheugen' order by last_validated_at desc nulls last limit 20) l), '[]'::jsonb)
  );
$function$$ddl$;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_functiondef(to_regprocedure('public.powerhouse_publication_proof_health(date)'))) = '0d586560eaacbc1dd02a16a5f6ab70bf' then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_publication_proof_health(p_run_date date DEFAULT ((now() AT TIME ZONE 'Europe/Amsterdam'::text))::date)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
with o as (
  select
    count(*) filter (where channel in ('linkedin_personal','linkedin_company','instagram','blog'))::int as expected_count,
    count(*) filter (
      where channel in ('linkedin_personal','linkedin_company','instagram','blog')
        and (
          status in ('LIVE_PROVEN','MEASURED','LEARNED','SKIPPED')
          or (
            status='PUBLISHED'
            and external_id is not null
            and coalesce((evidence->>'terminal_provider_side_effect')::boolean,false)=true
            and coalesce((evidence->>'provider_publication_ack_verified')::boolean,false)=true
            and (
              coalesce((evidence->>'provider_truth_verified')::boolean,false)=true
              or (
                coalesce((evidence->>'provider_create_success')::boolean,false)=true
                and coalesce((evidence->>'readback_permission_limited')::boolean,false)=true
                and coalesce((evidence->>'republish_forbidden')::boolean,false)=true
              )
            )
          )
        )
    )::int as terminal_count,
    count(*) filter (
      where channel in ('linkedin_personal','linkedin_company','instagram','blog')
        and not (
          status in ('LIVE_PROVEN','MEASURED','LEARNED','SKIPPED')
          or (
            status='PUBLISHED'
            and external_id is not null
            and coalesce((evidence->>'terminal_provider_side_effect')::boolean,false)=true
            and coalesce((evidence->>'provider_publication_ack_verified')::boolean,false)=true
            and (
              coalesce((evidence->>'provider_truth_verified')::boolean,false)=true
              or (
                coalesce((evidence->>'provider_create_success')::boolean,false)=true
                and coalesce((evidence->>'readback_permission_limited')::boolean,false)=true
                and coalesce((evidence->>'republish_forbidden')::boolean,false)=true
              )
            )
          )
        )
    )::int as blocking_count,
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'channel',channel,
          'status',status,
          'content_id',content_id,
          'canonical_url',canonical_url,
          'external_id',external_id,
          'last_error',last_error,
          'next_action',next_action
        ) order by channel
      ) filter (
        where channel in ('linkedin_personal','linkedin_company','instagram','blog')
          and not (
            status in ('LIVE_PROVEN','MEASURED','LEARNED','SKIPPED')
            or (
              status='PUBLISHED'
              and external_id is not null
              and coalesce((evidence->>'terminal_provider_side_effect')::boolean,false)=true
              and coalesce((evidence->>'provider_publication_ack_verified')::boolean,false)=true
              and (
                coalesce((evidence->>'provider_truth_verified')::boolean,false)=true
                or (
                  coalesce((evidence->>'provider_create_success')::boolean,false)=true
                  and coalesce((evidence->>'readback_permission_limited')::boolean,false)=true
                  and coalesce((evidence->>'republish_forbidden')::boolean,false)=true
                )
              )
            )
          )
      ),
      '[]'::jsonb
    ) as blocking
  from public.content_publication_obligations
  where tenant_id='canonical'
    and publication_date=p_run_date
)
select jsonb_build_object(
  'contract','publication-terminal-provider-proof-v3',
  'run_date',p_run_date,
  'expected_count',expected_count,
  'terminal_count',terminal_count,
  'blocking_count',blocking_count,
  'blocking',blocking,
  'healthy',expected_count=4 and terminal_count=4 and blocking_count=0,
  'truth_boundary','Provider truth is preferred; when later readback is permission-limited, an immutable provider-create acknowledgement with republish-forbidden may establish terminal side-effect existence without claiming provider_truth_verified.'
)
from o;
$function$$ddl$;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_functiondef(to_regprocedure('public.powerhouse_attach_treatment_action_v1(uuid,uuid)'))) = 'eabb018f391dd98a903cd2daf0bc5eff' then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_attach_treatment_action_v1(p_assignment_id uuid, p_action_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare a public.powerhouse_experiment_assignments%rowtype; s public.powerhouse_sales_actions%rowtype;
begin
  select * into a from public.powerhouse_experiment_assignments where assignment_id=p_assignment_id for update;
  if not found then raise exception 'assignment not found'; end if;
  if a.assignment_arm<>'treatment' then raise exception 'holdout assignment cannot receive treatment action'; end if;
  select * into s from public.powerhouse_sales_actions where action_id=p_action_id;
  if not found then raise exception 'action not found'; end if;
  if s.created_at<a.assigned_at then raise exception 'treatment action predates prospective assignment'; end if;
  if a.subject_key<>s.subject_key then raise exception 'subject mismatch between assignment and action'; end if;
  if a.opportunity_key is not null and s.opportunity_key is distinct from a.opportunity_key then raise exception 'opportunity mismatch between assignment and action'; end if;
  update public.powerhouse_experiment_assignments set treatment_action_id=p_action_id,state=case when s.status='done' then 'treated' else state end,updated_at=now() where assignment_id=p_assignment_id;
  return jsonb_build_object('ok',true,'assignment_id',p_assignment_id,'action_id',p_action_id,'state',case when s.status='done' then 'treated' else a.state end);
end;$function$$ddl$;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_functiondef(to_regprocedure('public.powerhouse_reconcile_daily_sales_action_set_v1(date)'))) = '347ed5b2a9758f7290f184252e14afc5' then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_reconcile_daily_sales_action_set_v1(p_run_date date DEFAULT ((now() AT TIME ZONE 'Europe/Amsterdam'::text))::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_ids uuid[]:=array[]::uuid[]; v_active int:=0; v_total int:=0; v_demoted int:=0; v_reactivated int:=0;
begin
 select coalesce(array_agg(action_id order by updated_at desc,priority desc,action_id),array[]::uuid[]) into v_ids
 from (select action_id,updated_at,priority from public.powerhouse_sales_actions where dedupe_key like 'autonomy:'||p_run_date::text||':%' order by updated_at desc,priority desc,action_id limit 20) x;
 update public.powerhouse_sales_actions set status='expired' where dedupe_key like 'autonomy:'||p_run_date::text||':%' and status='suggested' and not(action_id=any(v_ids));
 get diagnostics v_demoted=row_count;
 update public.powerhouse_sales_actions set status='suggested' where action_id=any(v_ids) and status='expired';
 get diagnostics v_reactivated=row_count;
 select count(*) into v_active from public.powerhouse_sales_actions where dedupe_key like 'autonomy:'||p_run_date::text||':%' and status='suggested';
 select count(*) into v_total from public.powerhouse_sales_actions where dedupe_key like 'autonomy:'||p_run_date::text||':%';
 return jsonb_build_object('contract','powerhouse-daily-action-set-v2','healthy',true,'run_date',p_run_date,'active_count',v_active,'total_day_identities',v_total,'demoted_count',v_demoted,'reactivated_count',v_reactivated,'duplicate_intelligence_refresh_forbidden',true);
end $function$$ddl$;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_functiondef(to_regprocedure('public.powerhouse_linkedin_company_daily_guard_v1(timestamp with time zone)'))) = '66017b1e797fb160127330352431d968' then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_linkedin_company_daily_guard_v1(p_now timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_date date:=(p_now at time zone 'Europe/Amsterdam')::date; v_ob public.content_publication_obligations%rowtype;
declare v_boundary boolean:=false; v_reason text;
begin
 perform public.powerhouse_reconcile_content_outcomes_v1(v_date);
 select * into v_ob from public.content_publication_obligations
 where tenant_id='canonical' and publication_date=v_date and channel='linkedin_company';
 if not found then return jsonb_build_object('ok',true,'operational_state','NO_OBLIGATION','publication_date',v_date); end if;

 v_reason:=coalesce(v_ob.evidence->>'human_boundary_reason',v_ob.last_error,'');
 v_boundary:=coalesce((v_ob.evidence->>'human_boundary')::boolean,false)
   or v_reason ilike '%r_organization_admin%'
   or v_reason ilike '%organization ACL%'
   or v_reason ilike '%ORG_SCOPE%';

 if v_boundary then
   return jsonb_build_object(
    'ok',true,'operational_state','HUMAN_BOUNDARY_STABLE','retry_allowed',false,
    'other_channels_blocked',false,'publication_status',v_ob.status,
    'reason','LINKEDIN_COMPANY_ORG_AUTHORIZATION_REQUIRED',
    'resume_condition','OAUTH_CONNECTION_CHANGED_AND_ORG_SCOPE_VERIFIED',
    'publication_date',v_date);
 end if;

 return jsonb_build_object(
  'ok',v_ob.status not in ('FAILED'),
  'operational_state',case when v_ob.status in ('LIVE_PROVEN','MEASURED','LEARNED','SKIPPED') then 'TERMINAL'
    when v_ob.status='DISPATCHED' then 'AWAIT_PROVIDER_RECONCILIATION'
    else 'CANONICAL_LOOP_REQUIRED' end,
  'retry_allowed',v_ob.status<>'DISPATCHED','other_channels_blocked',false,
  'publication_status',v_ob.status,'publication_date',v_date,
  'provider_truth_verified',public.powerhouse_jsonb_true(v_ob.evidence,'provider_truth_verified'));
end $function$$ddl$;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_functiondef(to_regprocedure('public.powerhouse_supabase_migration_readback_v1(jsonb)'))) = '0fe4e4c6f1b7d936b9a604c43f215601' then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_supabase_migration_readback_v1(p_expected jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_total integer := 0;
  v_matched integer := 0;
  v_rows jsonb := '[]'::jsonb;
begin
  if p_expected is null or jsonb_typeof(p_expected)<>'array' then
    raise exception 'VALIDATION_ERROR';
  end if;

  with expected as (
    select nullif(btrim(x.version),'') as expected_version,
           nullif(btrim(x.name),'') as name
    from jsonb_to_recordset(p_expected) as x(version text,name text)
  ),
  candidates as (
    select
      e.expected_version,
      e.name,
      sm.version as applied_version,
      count(sm.version) over (partition by e.expected_version,e.name) as same_name_count,
      bool_or(sm.version=e.expected_version) over (partition by e.expected_version,e.name) as exact_present
    from expected e
    left join supabase_migrations.schema_migrations sm
      on sm.name=e.name
    where e.expected_version is not null and e.name is not null
  ),
  resolved as (
    select distinct on (expected_version,name)
      expected_version,
      name,
      case
        when exact_present then expected_version
        when same_name_count=1 then applied_version
        else null
      end as applied_version,
      case
        when exact_present then 'EXACT_VERSION_AND_NAME'
        when same_name_count=1 and applied_version is not null then 'UNIQUE_NAME_RECONCILED'
        when same_name_count>1 then 'AMBIGUOUS_NAME'
        else 'NOT_FOUND'
      end as match_mode,
      case
        when exact_present then true
        when same_name_count=1 and applied_version is not null then true
        else false
      end as matched
    from candidates
    order by expected_version,name,
      case when applied_version=expected_version then 0 else 1 end,
      applied_version
  )
  select count(*),
         count(*) filter (where matched),
         coalesce(jsonb_agg(
           jsonb_build_object(
             'version',expected_version,
             'expected_version',expected_version,
             'applied_version',applied_version,
             'name',name,
             'matched',matched,
             'match_mode',match_mode
           )
           order by expected_version,name
         ),'[]'::jsonb)
    into v_total,v_matched,v_rows
  from resolved;

  return jsonb_build_object(
    'contract','powerhouse-supabase-migration-readback-v2',
    'expected_count',v_total,
    'matched_count',v_matched,
    'all_matched',v_total>0 and v_total=v_matched,
    'migrations',v_rows,
    'verified_at',clock_timestamp()
  );
end;
$function$$ddl$;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_functiondef(to_regprocedure('public.powerhouse_reserve_unique_publication_v1(date,text,text,numeric,text)'))) = '0fe473c2c77fa78e57d5b8b543811903' then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_reserve_unique_publication_v1(p_publication_date date, p_channel text, p_body text, p_similarity_threshold numeric DEFAULT 0.62, p_story_fingerprint text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  v_norm text;
  v_raw_hash text;
  v_norm_hash text;
  v_key text;
  v_existing public.powerhouse_publication_uniqueness_v1%rowtype;
  v_row public.powerhouse_publication_uniqueness_v1%rowtype;
  v_candidate text[];
  v_other text[];
  v_keywords text[];
  v_other_keywords text[];
  v_intersection integer;
  v_union integer;
  v_similarity numeric;
  v_keyword_intersection integer;
  v_keyword_union integer;
  v_keyword_similarity numeric;
  v_keyword_overlap numeric;
  v_keyword_count integer;
  v_other_keyword_count integer;
  v_best_similarity numeric := 0;
  v_best_keyword_similarity numeric := 0;
  v_best_key text := null;
begin
  perform pg_advisory_xact_lock(hashtext('powerhouse-global-post-uniqueness-v1'));

  v_norm := public.powerhouse_normalize_publication_text_v1(p_body);
  if length(v_norm) < 12 then
    return jsonb_build_object('allowed',false,'reason','CONTENT_TOO_SHORT_FOR_UNIQUENESS');
  end if;

  v_raw_hash := encode(extensions.digest(trim(coalesce(p_body,'')),'sha256'),'hex');
  v_norm_hash := encode(extensions.digest(v_norm,'sha256'),'hex');
  v_key := 'claim:' || p_publication_date::text || ':' || p_channel;

  select * into v_existing
  from public.powerhouse_publication_uniqueness_v1
  where tenant_id='canonical' and reservation_key=v_key;

  if found then
    if v_existing.normalized_hash=v_norm_hash then
      return jsonb_build_object(
        'allowed',true,'reason','CLAIM_ALREADY_RESERVED_SAME_CONTENT',
        'reservation_key',v_key,'raw_hash',v_raw_hash,'normalized_hash',v_norm_hash,
        'story_fingerprint',p_story_fingerprint
      );
    end if;
    return jsonb_build_object(
      'allowed',false,'reason','CLAIM_ALREADY_RESERVED_DIFFERENT_CONTENT',
      'reservation_key',v_key,'matched_reservation_key',v_existing.reservation_key
    );
  end if;

  if nullif(trim(coalesce(p_story_fingerprint,'')),'') is not null then
    select * into v_row
    from public.powerhouse_publication_uniqueness_v1
    where tenant_id='canonical'
      and story_fingerprint=p_story_fingerprint
    order by created_at asc
    limit 1;

    if found then
      return jsonb_build_object(
        'allowed',false,'reason','STORY_FINGERPRINT_DUPLICATE',
        'matched_reservation_key',v_row.reservation_key,
        'matched_channel',v_row.channel,
        'matched_publication_date',v_row.publication_date,
        'story_fingerprint',p_story_fingerprint
      );
    end if;
  end if;

  select * into v_row
  from public.powerhouse_publication_uniqueness_v1
  where tenant_id='canonical'
    and (raw_hash=v_raw_hash or normalized_hash=v_norm_hash)
  order by created_at asc
  limit 1;

  if found then
    return jsonb_build_object(
      'allowed',false,'reason','EXACT_DUPLICATE',
      'matched_reservation_key',v_row.reservation_key,
      'matched_channel',v_row.channel,
      'matched_publication_date',v_row.publication_date,
      'raw_hash',v_raw_hash,'normalized_hash',v_norm_hash
    );
  end if;

  v_candidate := public.powerhouse_publication_shingles_v1(v_norm);
  v_keywords := public.powerhouse_publication_keywords_v1(v_norm);
  v_keyword_count := coalesce(array_length(v_keywords,1),0);

  for v_row in
    select *
    from public.powerhouse_publication_uniqueness_v1
    where tenant_id='canonical'
      and normalized_text is not null
      and length(normalized_text) >= 12
    order by publication_date desc nulls last, created_at desc
    limit 2000
  loop
    v_other := public.powerhouse_publication_shingles_v1(v_row.normalized_text);
    v_other_keywords := public.powerhouse_publication_keywords_v1(v_row.normalized_text);
    v_other_keyword_count := coalesce(array_length(v_other_keywords,1),0);

    if coalesce(array_length(v_candidate,1),0) > 0 and coalesce(array_length(v_other,1),0) > 0 then
      select count(*) into v_intersection
      from (
        select distinct unnest(v_candidate) as x
        intersect
        select distinct unnest(v_other) as x
      ) s;

      select count(*) into v_union
      from (
        select distinct unnest(v_candidate) as x
        union
        select distinct unnest(v_other) as x
      ) s;

      v_similarity := case when v_union=0 then 0 else v_intersection::numeric/v_union::numeric end;

      if v_similarity > v_best_similarity then
        v_best_similarity := v_similarity;
        v_best_key := v_row.reservation_key;
      end if;

      if v_similarity >= p_similarity_threshold then
        return jsonb_build_object(
          'allowed',false,'reason','NEAR_DUPLICATE',
          'similarity',round(v_similarity,4),
          'threshold',p_similarity_threshold,
          'matched_reservation_key',v_row.reservation_key,
          'matched_channel',v_row.channel,
          'matched_publication_date',v_row.publication_date
        );
      end if;
    end if;

    if v_keyword_count > 0 and v_other_keyword_count > 0 then
      select count(*) into v_keyword_intersection
      from (
        select distinct unnest(v_keywords) as x
        intersect
        select distinct unnest(v_other_keywords) as x
      ) s;

      select count(*) into v_keyword_union
      from (
        select distinct unnest(v_keywords) as x
        union
        select distinct unnest(v_other_keywords) as x
      ) s;

      v_keyword_similarity := case when v_keyword_union=0 then 0 else v_keyword_intersection::numeric/v_keyword_union::numeric end;
      v_keyword_overlap := case
        when least(v_keyword_count,v_other_keyword_count)=0 then 0
        else v_keyword_intersection::numeric/least(v_keyword_count,v_other_keyword_count)::numeric
      end;

      if v_keyword_similarity > v_best_keyword_similarity then
        v_best_keyword_similarity := v_keyword_similarity;
        v_best_key := v_row.reservation_key;
      end if;

      if (v_keyword_intersection >= 8 and v_keyword_similarity >= 0.30)
         or (v_keyword_intersection >= 10 and v_keyword_overlap >= 0.30) then
        return jsonb_build_object(
          'allowed',false,'reason','STORY_FAMILY_DUPLICATE',
          'keyword_similarity',round(v_keyword_similarity,4),
          'keyword_overlap',round(v_keyword_overlap,4),
          'shared_keywords',v_keyword_intersection,
          'jaccard_threshold',0.30,
          'overlap_threshold',0.30,
          'matched_reservation_key',v_row.reservation_key,
          'matched_channel',v_row.channel,
          'matched_publication_date',v_row.publication_date
        );
      end if;
    end if;
  end loop;

  insert into public.powerhouse_publication_uniqueness_v1(
    tenant_id,reservation_key,publication_date,channel,raw_hash,normalized_hash,
    normalized_text,story_fingerprint,source_kind,source_ref,state
  ) values (
    'canonical',v_key,p_publication_date,p_channel,v_raw_hash,v_norm_hash,
    v_norm,nullif(trim(coalesce(p_story_fingerprint,'')),''),
    'publication_claim',v_key,'reserved'
  );

  return jsonb_build_object(
    'allowed',true,'reason','UNIQUE_RESERVED',
    'reservation_key',v_key,'raw_hash',v_raw_hash,'normalized_hash',v_norm_hash,
    'story_fingerprint',p_story_fingerprint,
    'best_historical_similarity',round(v_best_similarity,4),
    'best_keyword_similarity',round(v_best_keyword_similarity,4),
    'best_historical_match',v_best_key
  );
end;
$function$$ddl$;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_functiondef(to_regprocedure('public.powerhouse_refresh_regression_stage_evidence_v1(timestamp with time zone)'))) = '6e9e0be6ba2249ba3056742c637c0826' then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_refresh_regression_stage_evidence_v1(p_now timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_date date := (p_now at time zone 'Europe/Amsterdam')::date;
  v_e jsonb;
  v_pass boolean;
  v_state text;
  v_count bigint;
  v_written integer := 0;
  s text;
begin
  -- daily compound learning: actual runtime result is the evidence.
  select e.evidence into v_e
  from public.powerhouse_runtime_events e
  where e.source='powerhouse-daily-compound-learning-v1'
    and e.occurred_at >= p_now-interval '48 hours'
  order by e.occurred_at desc limit 1;
  if v_e is not null then
    v_pass := coalesce((v_e#>>'{control,forecast_resolution_debt}')::int,0)=0;
    foreach s in array array['outcome','learning','guard'] loop
      perform public.powerhouse_record_loop_stage_v1('daily-compound-learning',s,
        jsonb_build_object('contract','powerhouse-daily-compound-learning-v1','pass',case when s='guard' then v_pass else null end,'runtime_evidence',v_e),p_now);
      v_written:=v_written+1;
    end loop;
  end if;

  -- self improvement: evidence-backed control result, no invented learning.
  select e.evidence into v_e
  from public.powerhouse_runtime_events e
  where e.source='powerhouse-self-improvement-layer.v1'
    and e.occurred_at >= p_now-interval '48 hours'
  order by e.occurred_at desc limit 1;
  if v_e is not null then
    v_pass := coalesce((v_e#>>'{self_improvement_control,model_health_unknown}')::int,0)=0
      and coalesce((v_e#>>'{self_improvement_control,compiler_regression_pending}')::int,0)=0
      and coalesce((v_e#>>'{self_improvement_control,escaped_defects_without_regression}')::int,0)=0;
    foreach s in array array['outcome','learning','guard'] loop
      perform public.powerhouse_record_loop_stage_v1('self-improvement-layer',s,
        jsonb_build_object('contract','powerhouse-self-improvement-layer.v1','pass',case when s='guard' then v_pass else null end,'runtime_evidence',v_e),p_now);
      v_written:=v_written+1;
    end loop;
  end if;

  -- data spine: verified no-op is a valid action when no repair is required.
  select count(*) into v_count
  from public.powerhouse_data_spine_health_v1
  where operational_state<>'HEALTHY';
  v_pass := v_count=0;
  foreach s in array array['action','outcome','learning','guard'] loop
    perform public.powerhouse_record_loop_stage_v1('data-spine-watchdog',s,
      jsonb_build_object('contract','powerhouse-unified-data-intelligence-spine-v1',
        'pass',case when s='guard' then v_pass else null end,
        'unhealthy_sources',v_count,
        'action_kind',case when s='action' and v_pass then 'VERIFIED_NO_OP' else 'OBSERVED' end),p_now);
    v_written:=v_written+1;
  end loop;

  -- execution resilience: only green when no stale unreconciled operation remains.
  select count(*) into v_count
  from public.brain_operations o
  where o.status in ('PLANNED','DISPATCHED','RESULT_UNKNOWN')
    and o.evidence ? 'execution_resilience'
    and coalesce((o.evidence->'execution_resilience'->>'recovery_required')::boolean,false)=false
    and coalesce((o.evidence->>'selftest')::boolean,false)=false
    and coalesce(o.evidence->>'fixture_classification','') <> 'historical_selftest'
    and coalesce(nullif(o.evidence->'execution_resilience'->>'last_heartbeat_at','')::timestamptz,o.updated_at) < p_now-interval '120 seconds';
  v_pass := v_count=0;
  foreach s in array array['action','readback','outcome','measurement','learning','guard'] loop
    perform public.powerhouse_record_loop_stage_v1('execution-resilience',s,
      jsonb_build_object('contract','powerhouse-execution-resilience-v1',
        'pass',case when s='guard' then v_pass else null end,
        'stale_unreconciled_operations',v_count,
        'action_kind',case when s='action' and v_pass then 'VERIFIED_NO_OP' else 'RECOVERY_REQUIRED' end),p_now);
    v_written:=v_written+1;
  end loop;

  -- full cycle: result itself determines guard truth.
  select e.evidence into v_e
  from public.powerhouse_runtime_events e
  where e.source='powerhouse_full_cycle_production_proof'
    and e.subject_key=v_date::text
  order by e.occurred_at desc limit 1;
  if v_e is not null then
    v_pass := coalesce((v_e->>'healthy')::boolean,false);
    foreach s in array array['action','outcome','learning','guard'] loop
      perform public.powerhouse_record_loop_stage_v1('full-cycle-production-proof',s,
        jsonb_build_object('contract','powerhouse-full-cycle-production-proof-v1','pass',case when s='guard' then v_pass else null end,'proof',v_e),p_now);
      v_written:=v_written+1;
    end loop;
  end if;

  -- one brain: actual health projection controls truth.
  select to_jsonb(h),h.architecture_state into v_e,v_state
  from public.powerhouse_one_brain_runtime_health_v1 h limit 1;
  if v_e is not null then
    v_pass := v_state='GREEN' and coalesce(v_e->>'learning_state','')='EVIDENCE_CURRENT';
    foreach s in array array['action','readback','outcome','measurement','learning','guard'] loop
      perform public.powerhouse_record_loop_stage_v1('one-brain-reconcile',s,
        jsonb_build_object('contract','powerhouse-one-brain-runtime-v1','pass',case when s='guard' then v_pass else null end,'health',v_e),p_now);
      v_written:=v_written+1;
    end loop;
  end if;

  -- revenue flywheel.
  select to_jsonb(f) into v_e from public.powerhouse_revenue_flywheel_v1 f limit 1;
  if v_e is not null then
    v_pass := not coalesce((v_e->>'outcome_gap')::boolean,false)
      and not coalesce((v_e->>'calibration_gap')::boolean,false)
      and not coalesce((v_e->>'experiment_decision_gap')::boolean,false);
    foreach s in array array['action','outcome','learning','guard'] loop
      perform public.powerhouse_record_loop_stage_v1('revenue-flywheel',s,
        jsonb_build_object('contract','powerhouse-revenue-flywheel-v1','pass',case when s='guard' then v_pass else null end,'health',v_e),p_now);
      v_written:=v_written+1;
    end loop;
  end if;

  -- content closed-loop. IN_PROGRESS/BLOCKED is explicitly not green.
  select jsonb_build_object('status',b.status,'verified',b.verified,'result',b.result),b.status
  into v_e,v_state
  from public.brain_records b
  where b.tenant_id='canonical' and b.record_id='content-closed-loop:'||v_date::text
  order by b.updated_at desc limit 1;
  if v_e is not null then
    v_pass := v_state='VERIFIED' and coalesce((v_e->>'verified')::boolean,false);
    foreach s in array array['action','readback','outcome','measurement','learning','guard'] loop
      perform public.powerhouse_record_loop_stage_v1('content-closed-loop',s,
        jsonb_build_object('contract','powerhouse-content-closed-loop-v1','pass',case when s='guard' then v_pass else null end,'state',v_e),p_now);
      v_written:=v_written+1;
    end loop;
  end if;

  -- SEO resolver: only use fresh canonical intelligence written today.
  select count(*) into v_count
  from public.powerhouse_seo_keyword_intelligence_v1
  where observed_at >= date_trunc('day',p_now at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam';
  v_pass := v_count>0;
  foreach s in array array['action','readback','outcome','measurement','learning','guard'] loop
    perform public.powerhouse_record_loop_stage_v1('seo-opportunity-resolver',s,
      jsonb_build_object('contract','powerhouse-seo-opportunity-resolver-v1',
        'pass',case when s='guard' then v_pass else null end,'fresh_keyword_rows',v_count),p_now);
    v_written:=v_written+1;
  end loop;

  -- Mira problem radar: fresh observed source signals are the canonical output.
  select count(*) into v_count
  from public.powerhouse_mira_problem_signals_v1
  where observed_at >= p_now-interval '24 hours'
    and eligible = true
    and evidence_score >= 0.40
    and total_score >= 0.75;
  v_pass := v_count>0;
  foreach s in array array['action','readback','outcome','measurement','learning','guard'] loop
    perform public.powerhouse_record_loop_stage_v1('mira-problem-loop',s,
      jsonb_build_object('contract','powerhouse-mira-problem-radar-v1',
        'pass',case when s='guard' then v_pass else null end,'fresh_problem_rows',v_count),p_now);
    v_written:=v_written+1;
  end loop;

  return jsonb_build_object('ok',true,'written',v_written,'refreshed_at',p_now,'truth','evidence-backed stages only; no synthetic outcome or revenue');
end;
$function$$ddl$;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_viewdef(to_regclass('intern.bg_brein_status'))) = '4d5272cb7ab0378bec579f5751e63fd3' then
execute $ddl$create or replace view intern.bg_brein_status as
WITH cron_last AS (
         SELECT j.jobname,
            max(d.start_time) FILTER (WHERE (d.status = 'succeeded'::text)) AS laatst_gelukt,
            max(d.start_time) AS laatste_run,
            (array_agg(d.status ORDER BY d.start_time DESC))[1] AS laatste_status,
            (array_agg("left"(d.return_message, 160) ORDER BY d.start_time DESC))[1] AS laatste_melding
           FROM (cron.job j
             LEFT JOIN cron.job_run_details d ON (((d.jobid = j.jobid) AND (d.start_time > (now() - '7 days'::interval)))))
          WHERE j.active
          GROUP BY j.jobname
        ), ev AS (
         SELECT brain_delivery_evidence.component_id,
            max(brain_delivery_evidence.created_at) FILTER (WHERE (brain_delivery_evidence.status = 'GREEN'::text)) AS laatst_groen,
            max(brain_delivery_evidence.created_at) FILTER (WHERE (brain_delivery_evidence.status = 'RED'::text)) AS laatst_rood
           FROM brain_delivery_evidence
          WHERE (brain_delivery_evidence.created_at > (now() - '14 days'::interval))
          GROUP BY brain_delivery_evidence.component_id
        )
 SELECT onderdeel,
    bron,
    laatst_bewezen,
    max_uren,
    extra_ok,
    toelichting
   FROM ( VALUES ('Nachtelijke jobs (alle)'::text,'pg_cron'::text,( SELECT min(cron_last.laatst_gelukt) AS min
                   FROM cron_last
                  WHERE (cron_last.laatste_run IS NOT NULL)),26,(( SELECT count(*) AS count
                   FROM cron_last
                  WHERE ((cron_last.laatste_status IS DISTINCT FROM 'succeeded'::text) AND (cron_last.laatste_run IS NOT NULL))) = 0),( SELECT string_agg(((cron_last.jobname || ': '::text) || COALESCE(cron_last.laatste_melding, cron_last.laatste_status)), ' | '::text) AS string_agg
                   FROM cron_last
                  WHERE ((cron_last.laatste_status IS DISTINCT FROM 'succeeded'::text) AND (cron_last.laatste_run IS NOT NULL)))), ('Posts en metrics (Buffer)'::text,'bg-buffer-sync'::text,( SELECT max(social_posts.updated_at) AS max
                   FROM social_posts),36,NULL::boolean,NULL::text), ('Postkenmerken uit Notion'::text,'bg-notion-sync'::text,( SELECT ev.laatst_groen
                   FROM ev
                  WHERE (ev.component_id = 'bg-notion-sync'::text)),36,NULL::boolean,NULL::text), ('Search Console'::text,'bg-gsc-sync'::text,( SELECT max(bg_zoekprestaties.opgehaald_op) AS max
                   FROM bg_zoekprestaties),36,NULL::boolean,NULL::text), ('Zoekwoordkansen (DataForSEO)'::text,'bg-zoekwoordkansen'::text,( SELECT ev.laatst_groen
                   FROM ev
                  WHERE (ev.component_id = 'bg-zoekwoordkansen'::text)),192,NULL::boolean,NULL::text), ('Externe signalen (Tavily)'::text,'bg-externe-signalen'::text,( SELECT ev.laatst_groen
                   FROM ev
                  WHERE (ev.component_id = 'bg-externe-signalen'::text)),36,NULL::boolean,NULL::text), ('Kansenradar'::text,'bg-kansenradar'::text,( SELECT ev.laatst_groen
                   FROM ev
                  WHERE (ev.component_id = 'bg-kansenradar'::text)),36,NULL::boolean,NULL::text), ('Bedrijfsnieuws connecties'::text,'bg-bedrijfsnieuws'::text,( SELECT ev.laatst_groen
                   FROM ev
                  WHERE (ev.component_id = 'bg-bedrijfsnieuws'::text)),96,NULL::boolean,NULL::text), ('Schrijfregels'::text,'bg_content_lessen'::text,( SELECT max(bg_schrijfregels.bijgewerkt_op) AS max
                   FROM bg_schrijfregels),96,NULL::boolean,NULL::text), ('Kanaalteksten genereren'::text,'bg-native-content-generate'::text,( SELECT ev.laatst_groen
                   FROM ev
                  WHERE (ev.component_id = 'bg-native-content-generate'::text)),72,NULL::boolean,NULL::text), ('Website-events (mensen)'::text,'growth-datahub-ingest'::text,( SELECT max(growth_events.created_at) AS max
                   FROM growth_events
                  WHERE (NOT COALESCE(growth_events.is_robot, false))),12,NULL::boolean,NULL::text), ('Connectie-dagselectie'::text,'bg_connecties_dagselectie'::text,( SELECT max(bg_connecties.bijgewerkt_op) AS max
                   FROM bg_connecties),96,NULL::boolean,NULL::text), ('Waardehorizons'::text,'brain_run_due_value_evaluations'::text,( SELECT cron_last.laatst_gelukt
                   FROM cron_last
                  WHERE (cron_last.jobname = 'brain-outcome-horizon-hourly-v1'::text)),3,NULL::boolean,NULL::text), ('Omzet-leerlaag'::text,'powerhouse-runtime'::text,( SELECT cron_last.laatst_gelukt
                   FROM cron_last
                  WHERE (cron_last.jobname = 'powerhouse-daily-revenue-growth'::text)),26,NULL::boolean,NULL::text), ('Calendly-gesprekken'::text,'bg-calendly-sync'::text,( SELECT ev.laatst_groen
                   FROM ev
                  WHERE (ev.component_id = 'bg-calendly-sync'::text)),3,NULL::boolean,NULL::text), ('Eigen meting (bezoekers)'::text,'bg-interactie'::text,( SELECT max(bg_interacties.ontvangen_op) AS max
                   FROM bg_interacties),6,NULL::boolean,NULL::text), ('Experimentcyclus'::text,'bg-experimentcyclus'::text,( SELECT ev.laatst_groen
                   FROM ev
                  WHERE (ev.component_id = 'bg-experimentcyclus'::text)),192,NULL::boolean,NULL::text)) t(onderdeel, bron, laatst_bewezen, max_uren, extra_ok, toelichting)$ddl$;
revoke all on intern.bg_brein_status from public,anon,authenticated;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_viewdef(to_regclass('public.powerhouse_revenue_flywheel_v1'))) = '414264baf9df4432569a5ac719be863d' then
execute $ddl$create or replace view public.powerhouse_revenue_flywheel_v1 with (security_invoker=true) as
WITH opp AS (
         SELECT (count(*) FILTER (WHERE (COALESCE(powerhouse_opportunities.status, ''::text) <> ALL (ARRAY['closed'::text, 'won'::text, 'lost'::text]))))::integer AS open_opportunities,
            COALESCE(sum(powerhouse_opportunities.expected_revenue_value) FILTER (WHERE (COALESCE(powerhouse_opportunities.status, ''::text) <> ALL (ARRAY['closed'::text, 'won'::text, 'lost'::text]))), (0)::numeric) AS weighted_pipeline_eur,
            COALESCE(sum((powerhouse_opportunities.expected_value_eur * powerhouse_opportunities.probability)) FILTER (WHERE (COALESCE(powerhouse_opportunities.status, ''::text) <> ALL (ARRAY['closed'::text, 'won'::text, 'lost'::text]))), (0)::numeric) AS expected_value_eur
           FROM powerhouse_opportunities
        ), actions AS (
         SELECT (count(*) FILTER (WHERE (powerhouse_sales_actions.status = ANY (ARRAY['pending'::text, 'queued'::text, 'ready'::text, 'suggested'::text, 'waiting'::text]))))::integer AS pending_actions,
            (count(*) FILTER (WHERE (powerhouse_sales_actions.executed_at IS NOT NULL)))::integer AS executed_actions,
            (count(*) FILTER (WHERE ((powerhouse_sales_actions.executed_at IS NOT NULL) AND (lower(COALESCE(powerhouse_sales_actions.channel, ''::text)) <> 'internal'::text) AND (powerhouse_sales_actions.outcome_id IS NULL) AND (NOT (EXISTS ( SELECT 1
                   FROM powerhouse_sales_outcomes so
                  WHERE (so.action_id = powerhouse_sales_actions.action_id)))) AND (NOT (EXISTS ( SELECT 1
                   FROM powerhouse_runtime_events e
                  WHERE (e.dedupe_key ~~ (('gap:outcome-readback:'::text || (powerhouse_sales_actions.action_id)::text) || ':%'::text))))))))::integer AS executed_without_outcome,
            COALESCE(sum(powerhouse_sales_actions.expected_value_eur) FILTER (WHERE (powerhouse_sales_actions.status = ANY (ARRAY['pending'::text, 'queued'::text, 'ready'::text, 'suggested'::text, 'waiting'::text]))), (0)::numeric) AS pending_action_value_eur,
            (count(*) FILTER (WHERE ((powerhouse_sales_actions.executed_at IS NOT NULL) AND (lower(COALESCE(powerhouse_sales_actions.channel, ''::text)) <> 'internal'::text) AND (powerhouse_sales_actions.outcome_id IS NULL) AND (NOT (EXISTS ( SELECT 1
                   FROM powerhouse_sales_outcomes so
                  WHERE (so.action_id = powerhouse_sales_actions.action_id)))))))::integer AS pending_external_outcomes
           FROM powerhouse_sales_actions
        ), outcomes AS (
         SELECT (count(*))::integer AS outcome_count,
            (count(*) FILTER (WHERE (COALESCE(powerhouse_sales_outcomes.revenue_eur, (0)::numeric) > (0)::numeric)))::integer AS revenue_outcomes,
            COALESCE(sum(powerhouse_sales_outcomes.revenue_eur), (0)::numeric) AS realized_revenue_eur
           FROM powerhouse_sales_outcomes
        ), forecasts AS (
         SELECT (count(*))::integer AS forecast_count,
            (count(*) FILTER (WHERE ((lower(COALESCE(powerhouse_forecasts.status, ''::text)) = ANY (ARRAY['active'::text, 'open'::text, 'predicted'::text, 'claimed'::text])) OR (powerhouse_forecasts.status IS NULL))))::integer AS open_forecasts,
            (count(*) FILTER (WHERE ((powerhouse_forecasts.horizon_end < ((now() AT TIME ZONE 'Europe/Amsterdam'::text))::date) AND (COALESCE(powerhouse_forecasts.status, ''::text) <> 'invalidated'::text) AND (NOT (EXISTS ( SELECT 1
                   FROM powerhouse_forecast_calibration c
                  WHERE (c.forecast_id = powerhouse_forecasts.forecast_id)))))))::integer AS due_uncalibrated_forecasts
           FROM powerhouse_forecasts
        ), forecast_debt_rows AS MATERIALIZED (
         SELECT f.forecast_id,
            f.scope,
            f.horizon_end,
            o.obligation_id,
            o.status AS obligation_status,
            o.due_at,
            o.payload,
            COALESCE((((o.payload ->> 'forecast_id'::text) = (f.forecast_id)::text) AND ((o.payload ->> 'forecast_key'::text) = f.forecast_key) AND ((o.payload ->> 'forecast_revision'::text) = md5((jsonb_build_array(f.forecast_id, f.forecast_key, f.scope, f.scope_key, f.topic_key, f.predicted_event, f.predicted_problem, f.predicted_question, f.predicted_search_intent, f.probability, ((to_jsonb((f.created_at AT TIME ZONE 'UTC'::text)) #>> '{}'::text[]) || '+00:00'::text), f.horizon_start, f.horizon_end, f.expected_by, f.evidence_signal_ids))::text))), false) AS exact_lineage
           FROM (powerhouse_forecasts f
             LEFT JOIN revenue_learning_obligations o ON (((o.tenant_id = 'canonical'::text) AND (o.type = 'FORECAST_CALIBRATION'::text) AND (o.obligation_id = ('forecast-calibration:'::text || (f.forecast_id)::text)))))
          WHERE ((f.horizon_end < ((now() AT TIME ZONE 'Europe/Amsterdam'::text))::date) AND (COALESCE(f.status, ''::text) <> 'invalidated'::text) AND (NOT (EXISTS ( SELECT 1
                   FROM powerhouse_forecast_calibration c
                  WHERE (c.forecast_id = f.forecast_id)))))
        ), forecast_debt_classified AS (
         SELECT forecast_debt_rows.forecast_id,
            forecast_debt_rows.scope,
            forecast_debt_rows.horizon_end,
            forecast_debt_rows.obligation_id,
            forecast_debt_rows.obligation_status,
            forecast_debt_rows.due_at,
            forecast_debt_rows.payload,
            forecast_debt_rows.exact_lineage,
                CASE
                    WHEN ((forecast_debt_rows.obligation_id IS NULL) OR (NOT forecast_debt_rows.exact_lineage)) THEN 'LINEAGE_UNVERIFIED'::text
                    WHEN (forecast_debt_rows.obligation_status IS DISTINCT FROM 'OPEN'::text) THEN 'OBLIGATION_NOT_OPEN'::text
                    WHEN (forecast_debt_rows.due_at IS NULL) THEN 'DEADLINE_UNKNOWN'::text
                    WHEN (forecast_debt_rows.due_at <= now()) THEN 'DEADLINE_DUE'::text
                    WHEN ((forecast_debt_rows.scope = ANY (ARRAY['company'::text, 'person'::text])) AND ((forecast_debt_rows.payload #>> '{private_review,verdict}'::text[]) = 'WAITING'::text) AND ((forecast_debt_rows.payload #>> '{private_review,contract}'::text[]) = 'powerhouse-private-forecast-review-v1'::text)) THEN 'PRIVATE_REVIEW_WAITING'::text
                    WHEN ((forecast_debt_rows.scope = ANY (ARRAY['segment'::text, 'market'::text, 'technology'::text, 'regulation'::text, 'behavior'::text])) AND ((forecast_debt_rows.payload ->> 'last_result'::text) = 'uncertain'::text) AND (NULLIF((forecast_debt_rows.payload ->> 'last_attempt_at'::text), ''::text) IS NOT NULL)) THEN 'PUBLIC_REPORTED_UNCERTAIN'::text
                    ELSE 'NO_REVIEW_EVIDENCE'::text
                END AS debt_class
           FROM forecast_debt_rows
        ), forecast_debt AS (
         SELECT jsonb_build_object('contract', 'forecast-calibration-lineage-projection-v1', 'horizon_uncalibrated', count(*), 'exact_lineage', count(*) FILTER (WHERE forecast_debt_classified.exact_lineage), 'lineage_unverified', count(*) FILTER (WHERE (forecast_debt_classified.debt_class = 'LINEAGE_UNVERIFIED'::text)), 'obligation_not_open', count(*) FILTER (WHERE (forecast_debt_classified.debt_class = 'OBLIGATION_NOT_OPEN'::text)), 'deadline_unknown', count(*) FILTER (WHERE (forecast_debt_classified.debt_class = 'DEADLINE_UNKNOWN'::text)), 'deadline_due', count(*) FILTER (WHERE (forecast_debt_classified.debt_class = 'DEADLINE_DUE'::text)), 'private_review_waiting', count(*) FILTER (WHERE (forecast_debt_classified.debt_class = 'PRIVATE_REVIEW_WAITING'::text)), 'public_reported_uncertain', count(*) FILTER (WHERE (forecast_debt_classified.debt_class = 'PUBLIC_REPORTED_UNCERTAIN'::text)), 'no_review_evidence', count(*) FILTER (WHERE (forecast_debt_classified.debt_class = 'NO_REVIEW_EVIDENCE'::text)), 'requeue_marker_present', count(*) FILTER (WHERE (forecast_debt_classified.payload ? 'requeue'::text)), 'horizon_older_than_30_days', count(*) FILTER (WHERE (forecast_debt_classified.horizon_end < (((now() AT TIME ZONE 'Europe/Amsterdam'::text))::date - 30))), 'next_verified_deadline', min(forecast_debt_classified.due_at) FILTER (WHERE (forecast_debt_classified.exact_lineage AND (forecast_debt_classified.obligation_status = 'OPEN'::text))), 'promotion_permitted', false) AS evidence
           FROM forecast_debt_classified
        ), calibration AS (
         SELECT (count(*))::integer AS calibration_count,
            COALESCE(avg(powerhouse_forecast_calibration.brier_component), (0)::numeric) AS avg_brier_component,
            COALESCE(avg(powerhouse_forecast_calibration.attribution_confidence), (0)::numeric) AS avg_attribution_confidence
           FROM powerhouse_forecast_calibration
        ), experiments AS (
         SELECT (count(*) FILTER (WHERE (upper(COALESCE(social_experiments.status, ''::text)) = ANY (ARRAY['ACTIVE'::text, 'PLANNED'::text]))))::integer AS active_experiments,
            (count(*) FILTER (WHERE ((social_experiments.ended_at IS NOT NULL) AND (social_experiments.besluit IS NULL) AND (upper(COALESCE(social_experiments.status, ''::text)) = ANY (ARRAY['COMPLETE'::text, 'INSUFFICIENT_EVIDENCE'::text])))))::integer AS experiments_awaiting_decision
           FROM social_experiments
        )
 SELECT now() AS measured_at,
    opp.open_opportunities,
    opp.weighted_pipeline_eur,
    opp.expected_value_eur,
    actions.pending_actions,
    actions.executed_actions,
    actions.executed_without_outcome,
    actions.pending_action_value_eur,
    outcomes.outcome_count,
    outcomes.revenue_outcomes,
    outcomes.realized_revenue_eur,
    forecasts.forecast_count,
    forecasts.open_forecasts,
    calibration.calibration_count,
    calibration.avg_brier_component,
    calibration.avg_attribution_confidence,
    experiments.active_experiments,
    experiments.experiments_awaiting_decision,
    (actions.executed_without_outcome > 0) AS outcome_gap,
    (forecasts.due_uncalibrated_forecasts > 0) AS calibration_gap,
    (experiments.experiments_awaiting_decision > 0) AS experiment_decision_gap,
    actions.pending_external_outcomes,
    forecasts.due_uncalibrated_forecasts,
    forecast_debt.evidence AS forecast_calibration_evidence
   FROM opp,
    actions,
    outcomes,
    forecasts,
    calibration,
    experiments,
    forecast_debt$ddl$;
revoke all on public.powerhouse_revenue_flywheel_v1 from public,anon,authenticated;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_viewdef(to_regclass('public.powerhouse_calibration_actionability_v1'))) = '5ac5de76435dab3042a408a7242defe4' then
execute $ddl$create or replace view public.powerhouse_calibration_actionability_v1 with (security_invoker=true) as
WITH calibration_experiments AS (
         SELECT DISTINCT a.experiment_key
           FROM powerhouse_experiment_assignments a
          WHERE ((a.eligibility_snapshot ->> 'experiment_class'::text) = 'calibration_policy'::text)
        ), economics_by_experiment AS (
         SELECT a.experiment_key,
            count(*) FILTER (WHERE ((a.assignment_arm = 'treatment'::text) AND (sa.status = 'done'::text) AND (sa.executed_at IS NOT NULL))) AS executed_treatment_actions,
            count(*) FILTER (WHERE ((a.assignment_arm = 'treatment'::text) AND (sa.status = 'done'::text) AND (sa.executed_at IS NOT NULL) AND (ae.economics_id IS NOT NULL) AND ((ae.provider_cost_eur IS NOT NULL) OR (ae.external_cost_eur IS NOT NULL) OR (ae.human_minutes IS NOT NULL)) AND (COALESCE(ae.evidence, '{}'::jsonb) <> '{}'::jsonb))) AS economics_complete_actions
           FROM ((powerhouse_experiment_assignments a
             LEFT JOIN powerhouse_sales_actions sa ON ((sa.action_id = a.treatment_action_id)))
             LEFT JOIN powerhouse_action_economics ae ON ((ae.action_id = a.treatment_action_id)))
          GROUP BY a.experiment_key
        )
 SELECT r.experiment_key,
    r.matured_treatment,
    r.matured_holdout,
    r.treatment_outcomes,
    r.holdout_outcomes,
    COALESCE(r.treatment_revenue_eur, (0)::numeric) AS treatment_revenue_eur,
    COALESCE(r.holdout_revenue_eur, (0)::numeric) AS holdout_revenue_eur,
        CASE
            WHEN (r.matured_treatment > 0) THEN (COALESCE(r.treatment_revenue_eur, (0)::numeric) / (r.matured_treatment)::numeric)
            ELSE NULL::numeric
        END AS treatment_revenue_per_assignment,
        CASE
            WHEN (r.matured_holdout > 0) THEN (COALESCE(r.holdout_revenue_eur, (0)::numeric) / (r.matured_holdout)::numeric)
            ELSE NULL::numeric
        END AS holdout_revenue_per_assignment,
    r.assignment_before_treatment,
    r.causal_status,
    r.readiness_reason,
    COALESCE(e.executed_treatment_actions, (0)::bigint) AS executed_treatment_actions,
    COALESCE(e.economics_complete_actions, (0)::bigint) AS economics_complete_actions,
        CASE
            WHEN (r.causal_status <> 'ready_for_estimation'::text) THEN false
            WHEN (COALESCE(e.executed_treatment_actions, (0)::bigint) = 0) THEN false
            WHEN (COALESCE(e.executed_treatment_actions, (0)::bigint) <> COALESCE(e.economics_complete_actions, (0)::bigint)) THEN false
            WHEN (COALESCE(r.treatment_revenue_eur, (0)::numeric) <= COALESCE(r.holdout_revenue_eur, (0)::numeric)) THEN false
            WHEN ((COALESCE(r.treatment_revenue_eur, (0)::numeric) / (NULLIF(r.matured_treatment, 0))::numeric) <= (COALESCE(r.holdout_revenue_eur, (0)::numeric) / (NULLIF(r.matured_holdout, 0))::numeric)) THEN false
            ELSE true
        END AS calibration_may_influence_next_actions,
        CASE
            WHEN (r.causal_status <> 'ready_for_estimation'::text) THEN 'insufficient_matured_prospective_evidence'::text
            WHEN (COALESCE(e.executed_treatment_actions, (0)::bigint) = 0) THEN 'no_executed_treatment_actions'::text
            WHEN (COALESCE(e.executed_treatment_actions, (0)::bigint) <> COALESCE(e.economics_complete_actions, (0)::bigint)) THEN 'execution_economics_incomplete'::text
            WHEN (COALESCE(r.treatment_revenue_eur, (0)::numeric) <= COALESCE(r.holdout_revenue_eur, (0)::numeric)) THEN 'no_observed_revenue_improvement'::text
            WHEN ((COALESCE(r.treatment_revenue_eur, (0)::numeric) / (NULLIF(r.matured_treatment, 0))::numeric) <= (COALESCE(r.holdout_revenue_eur, (0)::numeric) / (NULLIF(r.matured_holdout, 0))::numeric)) THEN 'no_per_assignment_revenue_improvement'::text
            ELSE 'observed_better_than_holdout'::text
        END AS actionability_reason
   FROM ((calibration_experiments c
     JOIN powerhouse_causal_experiment_readiness_v1 r ON ((r.experiment_key = c.experiment_key)))
     LEFT JOIN economics_by_experiment e ON ((e.experiment_key = c.experiment_key)))$ddl$;
revoke all on public.powerhouse_calibration_actionability_v1 from public,anon,authenticated;
end if;
end $rebuild$;

do $rebuild$ begin
if md5(pg_get_viewdef(to_regclass('public.powerhouse_relationship_revenue_intelligence_v1'))) = '59f9709461a55bb93ee81d6663a32fe1' then
execute $ddl$create or replace view public.powerhouse_relationship_revenue_intelligence_v1 with (security_invoker=true) as
WITH open_opp AS (
         SELECT powerhouse_opportunities.person_key,
            powerhouse_opportunities.company_key,
            (count(*) FILTER (WHERE (COALESCE(powerhouse_opportunities.status, ''::text) <> ALL (ARRAY['closed'::text, 'won'::text, 'lost'::text]))))::integer AS open_opportunities,
            max(COALESCE(powerhouse_opportunities.expected_value_eur, (0)::numeric)) AS max_expected_value_eur,
            max(COALESCE(powerhouse_opportunities.expected_revenue_value, (0)::numeric)) AS max_expected_revenue_value,
            max(powerhouse_opportunities.last_evidence_at) AS last_opportunity_evidence_at
           FROM powerhouse_opportunities
          GROUP BY powerhouse_opportunities.person_key, powerhouse_opportunities.company_key
        ), base AS (
         SELECT p.person_key,
            p.person_name,
            p.company_name,
            p.company_key_normalized AS company_key,
            p.role,
            p.linkedin_url,
            p.email,
            p.available_channels,
            p.relationship_status,
            p.prioriteit,
            p.aanleiding,
            p.relationship_warmth,
            p.decision_influence,
            p.events_30d,
            p.actions_30d,
            p.actions_90d,
            p.positive_outcomes,
            p.meetings,
            p.proposals,
            p.won_outcomes,
            p.realized_revenue_eur,
            p.last_relevant_at,
            COALESCE(c.company_intent_score, (0)::numeric) AS company_intent_score,
            COALESCE(c.predictive_signals_30d, 0) AS predictive_signals_30d,
            COALESCE(c.external_signal_score, (0)::numeric) AS external_signal_score,
            c.signal_topics,
            COALESCE(o.open_opportunities, 0) AS open_opportunities,
            COALESCE(o.max_expected_value_eur, (0)::numeric) AS max_expected_value_eur,
            COALESCE(o.max_expected_revenue_value, (0)::numeric) AS max_expected_revenue_value,
            o.last_opportunity_evidence_at,
                CASE
                    WHEN (p.last_relevant_at >= (now() - '90 days'::interval)) THEN 1
                    ELSE 0
                END AS recent_relationship_evidence,
                CASE
                    WHEN (cardinality(COALESCE(p.available_channels, ARRAY[]::text[])) > 0) THEN 1
                    ELSE 0
                END AS channel_ready
           FROM ((powerhouse_person_intelligence_v1 p
             LEFT JOIN powerhouse_company_intelligence_v1 c ON ((c.company_key = p.company_key_normalized)))
             LEFT JOIN open_opp o ON (((o.person_key = p.person_key) OR ((o.person_key IS NULL) AND (o.company_key = p.company_key_normalized)))))
        ), scored AS (
         SELECT b.person_key,
            b.person_name,
            b.company_name,
            b.company_key,
            b.role,
            b.linkedin_url,
            b.email,
            b.available_channels,
            b.relationship_status,
            b.prioriteit,
            b.aanleiding,
            b.relationship_warmth,
            b.decision_influence,
            b.events_30d,
            b.actions_30d,
            b.actions_90d,
            b.positive_outcomes,
            b.meetings,
            b.proposals,
            b.won_outcomes,
            b.realized_revenue_eur,
            b.last_relevant_at,
            b.company_intent_score,
            b.predictive_signals_30d,
            b.external_signal_score,
            b.signal_topics,
            b.open_opportunities,
            b.max_expected_value_eur,
            b.max_expected_revenue_value,
            b.last_opportunity_evidence_at,
            b.recent_relationship_evidence,
            b.channel_ready,
            LEAST((1)::numeric, GREATEST((0)::numeric, ((((((0.35 * COALESCE(b.relationship_warmth, (0)::numeric)) + (0.25 * COALESCE(b.decision_influence, (0)::numeric))) + (0.15 * COALESCE(b.company_intent_score, (0)::numeric))) + (0.10 * COALESCE(b.external_signal_score, (0)::numeric))) + (0.08 * (b.recent_relationship_evidence)::numeric)) + (0.07 * (b.channel_ready)::numeric)))) AS relationship_revenue_score_raw,
            LEAST((1)::numeric, GREATEST((0)::numeric, ((((((0.30 * (
                CASE
                    WHEN (b.linkedin_url IS NOT NULL) THEN 1
                    ELSE 0
                END)::numeric) + (0.15 * (
                CASE
                    WHEN (b.email IS NOT NULL) THEN 1
                    ELSE 0
                END)::numeric)) + (0.20 * (
                CASE
                    WHEN ((b.company_key IS NOT NULL) AND (b.company_key <> ''::text)) THEN 1
                    ELSE 0
                END)::numeric)) + (0.15 * (
                CASE
                    WHEN ((b.role IS NOT NULL) AND (b.role <> ''::text)) THEN 1
                    ELSE 0
                END)::numeric)) + (0.10 * (
                CASE
                    WHEN (b.last_relevant_at IS NOT NULL) THEN 1
                    ELSE 0
                END)::numeric)) + (0.10 * (
                CASE
                    WHEN ((b.predictive_signals_30d > 0) OR (b.events_30d > 0)) THEN 1
                    ELSE 0
                END)::numeric)))) AS first_party_evidence_score_raw
           FROM base b
        )
 SELECT person_key,
    person_name,
    company_name,
    company_key,
    role,
    linkedin_url,
    email,
    available_channels,
    relationship_status,
    prioriteit,
    aanleiding,
    relationship_warmth,
    decision_influence,
    events_30d,
    actions_30d,
    actions_90d,
    positive_outcomes,
    meetings,
    proposals,
    won_outcomes,
    realized_revenue_eur,
    last_relevant_at,
    company_intent_score,
    predictive_signals_30d,
    external_signal_score,
    signal_topics,
    open_opportunities,
    max_expected_value_eur,
    max_expected_revenue_value,
    last_opportunity_evidence_at,
    recent_relationship_evidence,
    channel_ready,
    relationship_revenue_score_raw,
    first_party_evidence_score_raw,
    round(relationship_revenue_score_raw, 4) AS relationship_revenue_score,
    round(first_party_evidence_score_raw, 4) AS first_party_evidence_score,
        CASE
            WHEN (actions_30d >= 3) THEN 'fatigue_hold'::text
            WHEN ((company_key IS NULL) OR (company_key = ''::text)) THEN 'company_identity_research'::text
            WHEN (COALESCE(decision_influence, (0)::numeric) < 0.60) THEN 'decision_role_research'::text
            WHEN ((last_relevant_at IS NULL) OR (last_relevant_at < (now() - '120 days'::interval))) THEN 'freshness_research'::text
            WHEN ((predictive_signals_30d = 0) AND (events_30d = 0) AND (open_opportunities = 0)) THEN 'public_web_signal_research'::text
            ELSE 'powerhouse_self_sufficient'::text
        END AS research_need,
        CASE
            WHEN ((first_party_evidence_score_raw >= 0.75) AND ((predictive_signals_30d > 0) OR (events_30d > 0) OR (open_opportunities > 0))) THEN 'POWERHOUSE_FIRST_PARTY'::text
            ELSE 'POWERHOUSE_PLUS_PUBLIC_WEB'::text
        END AS enrichment_mode,
    false AS apollo_required,
    true AS vendor_enrichment_optional,
        CASE
            WHEN ((max_expected_value_eur > (0)::numeric) AND (open_opportunities > 0) AND (relationship_revenue_score_raw >= 0.55)) THEN true
            ELSE false
        END AS activation_review_ready,
    jsonb_build_object('contract', 'powerhouse-relationship-revenue-engine-v1', 'source_priority', jsonb_build_array('powerhouse_first_party', 'public_web', 'optional_vendor_fallback'), 'vendor_policy', 'Apollo/Lusha/ZoomInfo/other vendors are optional fallback only; never canonical truth or required dependency.', 'truth_boundary', 'relationship strength is not a buying trigger; external outreach remains human-authorized unless a separately approved consent-based workflow applies', 'score_components', jsonb_build_object('relationship_warmth', relationship_warmth, 'decision_influence', decision_influence, 'company_intent_score', company_intent_score, 'external_signal_score', external_signal_score, 'recent_relationship_evidence', recent_relationship_evidence, 'channel_ready', channel_ready)) AS revenue_intelligence
   FROM scored s$ddl$;
revoke all on public.powerhouse_relationship_revenue_intelligence_v1 from public,anon,authenticated;
end if;
end $rebuild$;

do $rebuild$ begin
if has_function_privilege('anon','public.powerhouse_prepare_connection_activation_v1(date)','EXECUTE') then
revoke all on function public.powerhouse_prepare_connection_activation_v1(date) from public,anon,authenticated;
grant execute on function public.powerhouse_prepare_connection_activation_v1(date) to service_role;
end if;
end $rebuild$;
