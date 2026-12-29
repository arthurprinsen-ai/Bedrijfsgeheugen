-- Parent #4198. Rebuild completeness: objects that exist in production but that no executable
-- migration creates. Every block first checks existence, so production is a strict no-op.
-- A rebuild from Git gets the production definition. No rows are inserted; data comes from the backup.
-- On a rebuild, functions are executable by service_role only (narrower than some production grants).
set local check_function_bodies = off;
create schema if not exists private;

do $rebuild$ begin
if to_regclass('public.cms_content_items') is null then
create table public.cms_content_items (
  id uuid not null default gen_random_uuid(), surface text not null, locale text not null default 'nl-NL',
  route text not null default '*', area text not null default 'content', element_key text not null,
  element_type text not null default 'text', selector text, content jsonb not null default '{}'::jsonb,
  status text not null default 'draft', sort_order integer not null default 0, version integer not null default 1,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  published_at timestamptz, updated_by text,
  constraint cms_content_items_pkey primary key (id),
  constraint cms_content_items_unique_key unique (surface,locale,route,element_key),
  constraint cms_content_items_element_type_check check (element_type in ('text','html','link','image','meta','attribute','toggle','structured')),
  constraint cms_content_items_status_check check (status in ('draft','published','archived')),
  constraint cms_content_items_surface_check check (surface in ('website','portal','shared')),
  constraint cms_content_items_version_check check (version > 0)
);
create index cms_content_items_public_lookup_idx on public.cms_content_items (status,locale,route,surface,sort_order);
create index cms_content_items_area_idx on public.cms_content_items (surface,area,route,locale);
comment on table public.cms_content_items is 'Canonical CMS authority for website, portal and shared presentation content. Browser clients never access this table directly.';
alter table public.cms_content_items enable row level security;
revoke all on public.cms_content_items from public,anon,authenticated;
grant all on public.cms_content_items to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.cms_content_revisions') is null then
create table public.cms_content_revisions (
  id uuid not null default gen_random_uuid(), item_id uuid not null, version integer not null, snapshot jsonb not null,
  change_kind text not null default 'save', changed_by text, created_at timestamptz not null default now(),
  constraint cms_content_revisions_pkey primary key (id),
  constraint cms_content_revisions_item_version unique (item_id,version),
  constraint cms_content_revisions_item_id_fkey foreign key (item_id) references public.cms_content_items(id) on delete cascade,
  constraint cms_content_revisions_change_kind_check check (change_kind in ('create','save','publish','archive','restore')),
  constraint cms_content_revisions_version_check check (version > 0)
);
create index cms_content_revisions_item_idx on public.cms_content_revisions (item_id,version desc);
comment on table public.cms_content_revisions is 'Append-only CMS revision evidence. One immutable snapshot per item version.';
alter table public.cms_content_revisions enable row level security;
revoke all on public.cms_content_revisions from public,anon,authenticated;
grant all on public.cms_content_revisions to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_execution_policies') is null then
create table public.powerhouse_execution_policies (
  policy_key text not null, enabled boolean not null default true, scope jsonb not null default '{}'::jsonb,
  granted_at timestamptz not null default now(), updated_at timestamptz not null default now(), note text,
  constraint powerhouse_execution_policies_pkey primary key (policy_key)
);
alter table public.powerhouse_execution_policies enable row level security;
revoke all on public.powerhouse_execution_policies from public,anon,authenticated;
grant all on public.powerhouse_execution_policies to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_revenue_event_types_v1') is null then
create table public.powerhouse_revenue_event_types_v1 (
  event_type text not null, funnel_stage text not null, intent_weight numeric(8,4) not null default 0,
  is_conversion boolean not null default false, is_revenue_signal boolean not null default false,
  active boolean not null default true, evidence jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint powerhouse_revenue_event_types_v1_pkey primary key (event_type),
  constraint powerhouse_revenue_event_types_v1_intent_weight_check check (intent_weight >= 0 and intent_weight <= 1)
);
create policy powerhouse_revenue_event_types_service_v1 on public.powerhouse_revenue_event_types_v1 for all to service_role using (true) with check (true);
alter table public.powerhouse_revenue_event_types_v1 enable row level security;
revoke all on public.powerhouse_revenue_event_types_v1 from public,anon,authenticated;
grant all on public.powerhouse_revenue_event_types_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_sales_playbook_v1') is null then
create table public.powerhouse_sales_playbook_v1 (
  play_key text not null, play_name text not null, objective text not null, psychology jsonb not null default '[]'::jsonb,
  message_structure jsonb not null default '[]'::jsonb, cta_style text not null, tone_rules jsonb not null default '{}'::jsonb,
  prohibited jsonb not null default '[]'::jsonb, max_words jsonb not null default '{}'::jsonb, priority integer not null default 50,
  active boolean not null default true, source_refs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint powerhouse_sales_playbook_v1_pkey primary key (play_key)
);
create policy powerhouse_sales_playbook_service_v1 on public.powerhouse_sales_playbook_v1 for all to service_role using (true) with check (true);
alter table public.powerhouse_sales_playbook_v1 enable row level security;
revoke all on public.powerhouse_sales_playbook_v1 from public,anon,authenticated;
grant all on public.powerhouse_sales_playbook_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_commercial_execution_policy_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_commercial_execution_policy_v1()
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO 'public', 'pg_catalog'
AS $function$
 select jsonb_build_object('policy_key',policy_key,'enabled',enabled,'scope',scope,'granted_at',granted_at,'updated_at',updated_at)
 from public.powerhouse_execution_policies where policy_key='commercial-autonomous-execution-v1' $function$$ddl$;
revoke all on function public.powerhouse_commercial_execution_policy_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_commercial_execution_policy_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_linkedin_dm_capability_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_linkedin_dm_capability_v1()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
 select jsonb_build_object(
   'capability_key','salesrobot.linkedin_dm',
   'status',coalesce(c.status,'UNAVAILABLE'),
   'provider',coalesce(c.provider,'salesrobot'),
   'fresh',coalesce(c.expires_at>now(),false),
   'checked_at',c.checked_at,
   'expires_at',c.expires_at,
   'routing',case when c.status='AVAILABLE' and c.expires_at>now()
                  then 'salesrobot' else 'RECHECK_REQUIRED' end
 )
 from (select 1) x
 left join lateral (
   select status,provider,checked_at,expires_at
   from public.powerhouse_channel_capabilities_v1
   where capability_key='salesrobot.linkedin_dm'
   order by checked_at desc limit 1
 ) c on true;
$function$$ddl$;
revoke all on function public.powerhouse_linkedin_dm_capability_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_linkedin_dm_capability_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_apply_message_plan_v1(uuid)') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_apply_message_plan_v1(p_action_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_plan jsonb;
  v_play text;
  v_company text;
  v_channel text;
  v_stage text;
  v_persuasion jsonb;
begin
  select message_plan,play_key,company_key,channel_norm,coalesce(nullif(stage_hint,''),'consideration')
    into v_plan,v_play,v_company,v_channel,v_stage
  from public.powerhouse_commercial_message_plan_v1
  where action_id=p_action_id;

  if v_plan is null then
    return jsonb_build_object('ok',false,'reason','MESSAGE_PLAN_NOT_ELIGIBLE','action_id',p_action_id);
  end if;

  select public.powerhouse_persuasion_revenue_optimizer_v1(
    coalesce(v_company,''),
    coalesce(v_play,'value_first'),
    coalesce(v_channel,'internal'),
    coalesce(v_stage,'consideration')
  ) into v_persuasion;

  update public.powerhouse_sales_actions
  set evidence=jsonb_set(
      coalesce(evidence,'{}'::jsonb),
      '{commercial_intelligence}',
      coalesce(evidence->'commercial_intelligence','{}'::jsonb)
        || v_plan
        || jsonb_build_object('persuasion_authority',v_persuasion),
      true
    ),
    updated_at=now()
  where action_id=p_action_id;

  return jsonb_build_object(
    'ok',true,
    'action_id',p_action_id,
    'play_key',v_play,
    'persuasion_authority',v_persuasion
  );
end $function$$ddl$;
revoke all on function public.powerhouse_apply_message_plan_v1(uuid) from public,anon,authenticated;
grant execute on function public.powerhouse_apply_message_plan_v1(uuid) to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_sales_message_execution_guard_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_sales_message_execution_guard_v1()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
begin
  if new.status='done'
     and old.status is distinct from 'done'
     and lower(replace(coalesce(new.channel,''),' ','_')) in ('email','e-mail','linkedin_dm','reply_email','reply_dm')
     and coalesce(new.message_draft,'') <> ''
  then
    if coalesce(new.evidence#>>'{commercial_intelligence,message_strategy}','')='' then
      raise exception 'COMMERCIAL_MESSAGE_STRATEGY_REQUIRED';
    end if;
    if coalesce((new.evidence#>>'{commercial_intelligence,composer,quality_passed}')::boolean,false) is not true then
      raise exception 'COMMERCIAL_MESSAGE_QUALITY_PROOF_REQUIRED';
    end if;
  end if;
  return new;
end $function$$ddl$;
revoke all on function public.powerhouse_sales_message_execution_guard_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_sales_message_execution_guard_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_sales_message_plan_after_insert_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_sales_message_plan_after_insert_v1()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
begin
  if lower(replace(coalesce(new.channel,''),' ','_')) in ('email','e-mail','linkedin_dm','linkedin_personal','linkedin_comment','reply_email','reply_dm') then
    perform public.powerhouse_apply_message_plan_v1(new.action_id);
  end if;
  return new;
end $function$$ddl$;
revoke all on function public.powerhouse_sales_message_plan_after_insert_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_sales_message_plan_after_insert_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_sales_outcome_message_lineage_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_sales_outcome_message_lineage_v1()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_ci jsonb;
begin
  if new.action_id is null then return new; end if;
  select coalesce(a.evidence->'commercial_intelligence','{}'::jsonb)
    into v_ci
  from public.powerhouse_sales_actions a
  where a.action_id=new.action_id;
  new.evidence:=coalesce(new.evidence,'{}'::jsonb) ||
    jsonb_build_object('message_intelligence',coalesce(v_ci,'{}'::jsonb));
  return new;
end $function$$ddl$;
revoke all on function public.powerhouse_sales_outcome_message_lineage_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_sales_outcome_message_lineage_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_sales_outcome_message_learning_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_sales_outcome_message_learning_v1()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_action public.powerhouse_sales_actions%rowtype;
begin
  if new.action_id is null then return new; end if;
  select * into v_action from public.powerhouse_sales_actions where action_id=new.action_id;
  if v_action.action_id is null then return new; end if;

  new.evidence := coalesce(new.evidence,'{}'::jsonb) || jsonb_build_object(
    'commercial_message_learning',
    jsonb_build_object(
      'contract','powerhouse-commercial-message-learning-v1',
      'message_strategy',v_action.evidence#>>'{commercial_intelligence,message_strategy}',
      'psychology',coalesce(v_action.evidence#>'{commercial_intelligence,psychology}','[]'::jsonb),
      'cta_style',v_action.evidence#>>'{commercial_intelligence,cta_style}',
      'predicted_objection',v_action.evidence#>>'{commercial_intelligence,predicted_objection}',
      'quality_score',v_action.evidence#>>'{commercial_intelligence,composer,quality_score}',
      'message_hash',v_action.evidence#>>'{commercial_intelligence,composer,message_hash}',
      'composer_contract',v_action.evidence#>>'{commercial_intelligence,composer,contract}',
      'learning_key',v_action.evidence#>>'{commercial_intelligence,learning_key}'
    )
  );
  return new;
end $function$$ddl$;
revoke all on function public.powerhouse_sales_outcome_message_learning_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_sales_outcome_message_learning_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_action_provenance_v1(uuid)') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_action_provenance_v1(p_action_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
select jsonb_strip_nulls(jsonb_build_object(
 'action_id',a.action_id,'dedupe_key',a.dedupe_key,'action_type',a.action_type,'channel',a.channel,
 'message_fingerprint',case when coalesce(a.message_draft,'')<>'' then md5(a.message_draft) end,
 'commercial_intelligence',a.evidence->'commercial_intelligence',
 'experiment',case when x.experiment_key is not null then jsonb_build_object('experiment_key',x.experiment_key,'arm',x.assignment_arm,'model_version',x.model_version) end,
 'quality',case when q.action_id is not null then jsonb_build_object('passed',q.passed,'score',q.score,'composer_version',q.composer_version,'play_key',q.play_key,'message_hash',q.message_hash) end
))
from public.powerhouse_sales_actions a
left join lateral (select * from public.powerhouse_experiment_assignments e where e.treatment_action_id=a.action_id order by e.updated_at desc limit 1) x on true
left join lateral (select * from public.powerhouse_message_quality_v1 mq where mq.action_id=a.action_id order by mq.evaluated_at desc limit 1) q on true
where a.action_id=p_action_id;
$function$$ddl$;
revoke all on function public.powerhouse_action_provenance_v1(uuid) from public,anon,authenticated;
grant execute on function public.powerhouse_action_provenance_v1(uuid) to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_identity_to_nba_assurance_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_identity_to_nba_assurance_v1()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_catalog'
AS $function$
with m as (
 select
 (select count(*) from public.powerhouse_predictive_signals where signal_key like 'resolved-company:%') resolved_company_signals,
 (select count(*) from public.powerhouse_predictive_signals where signal_key like 'resolved-person:%') resolved_person_signals,
 (select count(*) from public.powerhouse_predictive_commercial_brief_cache_v1 b where exists(
   select 1 from public.powerhouse_predictive_signals s where s.entity_scope='person' and s.signal_key like 'resolved-person:%' and s.entity_key=b.person_key)) briefs_with_resolved_context,
 (select count(*) from public.powerhouse_predictive_commercial_brief_cache_v1 b where b.commercial_state in ('HOT_TRIGGER','PREDICTIVE_TRIGGER') and exists(
   select 1 from public.powerhouse_predictive_signals s where s.entity_scope='person' and s.signal_key like 'resolved-person:%' and s.entity_key=b.person_key)) hot_briefs_with_resolved_context,
 (select count(*) from public.powerhouse_sales_actions a where a.dedupe_key like 'predictive-activation:'||((now() at time zone 'Europe/Amsterdam')::date)::text||':%' and exists(
   select 1 from public.powerhouse_predictive_signals s where s.entity_scope='person' and s.signal_key like 'resolved-person:%' and s.entity_key=a.person_key)) actions_with_resolved_context_today,
 (select count(*) from cron.job where active and jobname='powerhouse-company-person-signal-resolution-daily-v1') resolver_jobs,
 (select count(*) from cron.job where active and jobname='powerhouse-connection-enrichment-daily-v2') enrichment_jobs
)
select jsonb_build_object(
 'contract','powerhouse-identity-to-nba-assurance-v1',
 'healthy',resolved_company_signals>0 and resolved_person_signals>0 and briefs_with_resolved_context>0
   and hot_briefs_with_resolved_context>0 and resolver_jobs=1 and enrichment_jobs=1,
 'resolved_company_signals',resolved_company_signals,'resolved_person_signals',resolved_person_signals,
 'briefs_with_resolved_context',briefs_with_resolved_context,'hot_briefs_with_resolved_context',hot_briefs_with_resolved_context,
 'actions_with_resolved_context_today',actions_with_resolved_context_today,
 'daily_order',jsonb_build_array('05:45 company/person signal resolution','05:55 connection enrichment','06:10 LinkedIn sales intelligence','06:35 commercial One Brain'),
 'truth_boundary','company context may influence prediction/NBA but never proves an individual owns the issue or buying decision',
 'external_send_executed',false,'checked_at',now()) from m;
$function$$ddl$;
revoke all on function public.powerhouse_identity_to_nba_assurance_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_identity_to_nba_assurance_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_sales_machine_architecture_assurance_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_sales_machine_architecture_assurance_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public', 'pg_catalog', 'cron'
AS $function$
declare v_cap jsonb; v_status jsonb; v_duplicate_jobs int; v_action_dupes int; v_outcome_dupes int; v_outcome_loop int; v_action_learning int; v_outcome_learning int;
begin
 v_cap:=public.powerhouse_linkedin_dm_capability_v1();
 v_status:=public.powerhouse_linkedin_sales_machine_status_v1((now() at time zone 'Europe/Amsterdam')::date);
 select count(*) into v_duplicate_jobs from (
   select jobname from cron.job where active and jobname in (
    'powerhouse-predictive-engine-daily','powerhouse-forecast-calibrator-daily',
    'powerhouse-content-orchestrator-daily-v1','powerhouse-sales-machine-daily-v2')
   group by jobname having count(*)>1
 ) d;
 select count(*) into v_action_dupes from (select dedupe_key from public.powerhouse_sales_actions group by dedupe_key having count(*)>1)d;
 select count(*) into v_outcome_dupes from (select dedupe_key from public.powerhouse_sales_outcomes group by dedupe_key having count(*)>1)d;
 select count(*) into v_outcome_loop from information_schema.triggers where event_object_schema='public' and event_object_table='powerhouse_sales_outcomes' and trigger_name='powerhouse_sales_outcome_close_loop_trg';
 select count(*) into v_action_learning from information_schema.triggers where event_object_schema='public' and event_object_table='powerhouse_sales_actions' and trigger_name='powerhouse_sales_action_learning_obligation_v1';
 select count(*) into v_outcome_learning from information_schema.triggers where event_object_schema='public' and event_object_table='powerhouse_sales_outcomes' and trigger_name='powerhouse_sales_outcome_learning_obligation_v1';
 return jsonb_build_object(
  'contract','powerhouse-sales-machine-architecture-assurance-v1',
  'healthy',v_duplicate_jobs=0 and v_action_dupes=0 and v_outcome_dupes=0 and v_outcome_loop>0 and v_action_learning>0 and v_outcome_learning>0
    and (v_cap->>'status')=(v_status->>'dm_capability'),
  'single_owner_schedulers',v_duplicate_jobs=0,'duplicate_scheduler_groups',v_duplicate_jobs,
  'action_dedupe_clean',v_action_dupes=0,'action_duplicate_keys',v_action_dupes,
  'outcome_dedupe_clean',v_outcome_dupes=0,'outcome_duplicate_keys',v_outcome_dupes,
  'outcome_close_loop_connected',v_outcome_loop>0,'action_learning_connected',v_action_learning>0,'outcome_learning_connected',v_outcome_learning>0,
  'capability_consistent',(v_cap->>'status')=(v_status->>'dm_capability'),
  'linkedin_dm',v_status,'checked_at',now());
end $function$$ddl$;
revoke all on function public.powerhouse_sales_machine_architecture_assurance_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_sales_machine_architecture_assurance_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_refresh_sales_play_learnings_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_refresh_sales_play_learnings_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_n int:=0; v_total int:=0; v_mature int:=0;
begin
  insert into public.powerhouse_sales_learnings(
    fingerprint,subject_key,scope,hypothesis,evidence,effect,confidence,status,
    channel,sample_size,expires_at,updated_at
  )
  select
    'sales-play:'||md5(p.learning_key),
    'powerhouse','sales_play',
    'Sales play performance must be learned from observed provider/outcome/revenue evidence, never from copy preference alone.',
    jsonb_build_object(
      'contract','powerhouse-human-commercial-message-learning-v1',
      'play_key',p.play_key,'channel',p.channel,'learning_key',p.learning_key,
      'executed_actions',p.executed_actions,'observed_outcomes',p.observed_outcomes,
      'business_outcomes',p.business_outcomes,'replies',p.replies,'meetings',p.meetings,
      'proposals',p.proposals,'wins',p.wins,'realized_revenue_eur',p.realized_revenue_eur,
      'avg_quality_score',p.avg_quality_score,'positive_outcome_rate',p.positive_outcome_rate,
      'last_outcome_at',p.last_outcome_at
    ),
    jsonb_build_object(
      'primary_effect','message_strategy_to_business_outcome',
      'positive_outcome_rate',p.positive_outcome_rate,
      'realized_revenue_eur',p.realized_revenue_eur,
      'promotion_eligible',p.business_outcomes>=5,
      'truth_boundary','sent/delivered/queued do not count as business outcomes'
    ),
    case when p.business_outcomes>=20 then .90 when p.business_outcomes>=10 then .80 when p.business_outcomes>=5 then .70 else .35 end,
    case when p.business_outcomes>=5 then 'active' else 'hypothesis' end,
    p.channel,greatest(1,p.business_outcomes),now()+interval '30 days',now()
  from public.powerhouse_sales_play_performance_v1 p
  where p.play_key<>'unknown'
  on conflict(fingerprint) do update set
    evidence=excluded.evidence,effect=excluded.effect,confidence=excluded.confidence,
    status=excluded.status,channel=excluded.channel,sample_size=excluded.sample_size,
    expires_at=excluded.expires_at,updated_at=now();
  get diagnostics v_n=row_count;
  select count(*),count(*) filter(where business_outcomes>=5)
    into v_total,v_mature
  from public.powerhouse_sales_play_performance_v1 where play_key<>'unknown';
  return jsonb_build_object(
    'contract','powerhouse-human-commercial-message-learning-v1',
    'strategies_seen',v_total,'strategies_with_mature_business_outcomes',v_mature,
    'learning_rows_touched',v_n,'executed_at',now(),
    'truth_boundary','no strategy promotion from sends alone; >=5 business outcomes required'
  );
end $function$$ddl$;
revoke all on function public.powerhouse_refresh_sales_play_learnings_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_refresh_sales_play_learnings_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_outbound_copy_gate_assurance_v1()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_outbound_copy_gate_assurance_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_ready uuid; v_unready uuid; v_ready_ok boolean; v_unready_ok boolean;
begin
  select a.action_id into v_ready
  from public.powerhouse_sales_actions a
  where lower(replace(a.channel,' ','_')) in ('email','e-mail','linkedin_dm')
    and public.powerhouse_outbound_message_quality_ready_v1(a.action_id)
  order by a.updated_at desc limit 1;

  select a.action_id into v_unready
  from public.powerhouse_sales_actions a
  where lower(replace(a.channel,' ','_')) in ('email','e-mail','linkedin_dm')
    and a.status in ('prepared','suggested','waiting')
    and not public.powerhouse_outbound_message_quality_ready_v1(a.action_id)
  order by a.priority desc,a.updated_at desc limit 1;

  v_ready_ok:=case when v_ready is null then false else public.powerhouse_outbound_message_quality_ready_v1(v_ready) end;
  v_unready_ok:=case when v_unready is null then true else not public.powerhouse_outbound_message_quality_ready_v1(v_unready) end;

  return jsonb_build_object(
    'contract','powerhouse-outbound-copy-gate-assurance-v1',
    'healthy',v_ready_ok and v_unready_ok,
    'quality_ready_sample',v_ready,
    'quality_ready_sample_passed',v_ready_ok,
    'quality_unready_sample',v_unready,
    'quality_unready_sample_rejected',v_unready_ok,
    'gate','exact passed message_hash required before outbound waiting/done'
  );
end $function$$ddl$;
revoke all on function public.powerhouse_outbound_copy_gate_assurance_v1() from public,anon,authenticated;
grant execute on function public.powerhouse_outbound_copy_gate_assurance_v1() to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_sales_play_learning_v1(text,text)') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_sales_play_learning_v1(p_play_key text, p_channel text)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  with x as (
    select *
    from public.powerhouse_sales_play_performance_v2
    where play_key=p_play_key
      and channel=lower(replace(p_channel,' ','_'))
    limit 1
  )
  select coalesce(
    (
      select jsonb_build_object(
        'contract','powerhouse-sales-play-learning-v1',
        'play_key',play_key,
        'channel',channel,
        'executed_actions',executed_actions,
        'observed_outcomes',observed_outcomes,
        'positive_outcomes',positive_outcomes,
        'positive_outcome_rate',positive_outcome_rate,
        'realized_revenue_eur',realized_revenue_eur,
        'sample_sufficient',executed_actions>=5 and observed_outcomes>=5,
        'policy',
          case
            when executed_actions<5 or observed_outcomes<5 then 'OBSERVE_ONLY'
            when positive_outcome_rate>=0.20 then 'PREFER_WHEN_CONTEXT_MATCHES'
            when positive_outcome_rate<=0.05 then 'DEPRIORITIZE_AND_EXPERIMENT'
            else 'NEUTRAL'
          end
      ) from x
    ),
    jsonb_build_object(
      'contract','powerhouse-sales-play-learning-v1',
      'play_key',p_play_key,
      'channel',lower(replace(p_channel,' ','_')),
      'executed_actions',0,
      'observed_outcomes',0,
      'positive_outcomes',0,
      'positive_outcome_rate',0,
      'realized_revenue_eur',0,
      'sample_sufficient',false,
      'policy','OBSERVE_ONLY'
    )
  )
$function$$ddl$;
revoke all on function public.powerhouse_sales_play_learning_v1(text,text) from public,anon,authenticated;
grant execute on function public.powerhouse_sales_play_learning_v1(text,text) to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('public.powerhouse_ensure_personal_source_rotation_v1(date)') is null then
execute $ddl$CREATE OR REPLACE FUNCTION public.powerhouse_ensure_personal_source_rotation_v1(p_date date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_source record;
  v_evidence jsonb;
  v_last_used date;
begin
  if exists (
    select 1
    from public.powerhouse_content_recommendations r
    where r.run_date=p_date
      and r.target_channel='linkedin_personal'
      and r.status in ('suggested','accepted')
      and r.evidence->>'identity_contract'='arthur-personal-linkedin-identity-v4'
      and r.evidence->>'identity_gate_version'='channel-identity-hard-gate-v3'
      and public.powerhouse_jsonb_true(r.evidence,'personal_truth_verified')
      and public.powerhouse_jsonb_true(r.evidence,'arthur_anchor_verified')
      and public.powerhouse_jsonb_true(r.evidence,'first_person_claims_verified')
      and public.powerhouse_jsonb_true(r.evidence,'personal_life_topic')
      and coalesce((r.evidence->>'business_topic')::boolean,true)=false
      and coalesce((r.evidence->>'corporate_voice')::boolean,true)=false
      and coalesce((r.evidence->>'company_page_interchangeable')::boolean,true)=false
      and coalesce((r.evidence->>'forced_business_moral')::boolean,true)=false
  ) then
    return jsonb_build_object('ok',true,'action','already_has_verified_personal_source');
  end if;

  select a.*,
         case when jsonb_typeof(a.generation_evidence->'identity_gate_evidence')='object'
              then a.generation_evidence->'identity_gate_evidence'
              else coalesce(a.generation_evidence,'{}'::jsonb) end as verified_evidence,
         (
           select max(r.run_date)
           from public.powerhouse_content_recommendations r
           where r.target_channel='linkedin_personal'
             and coalesce(r.evidence->>'source_artifact_run_date','')=a.run_date::text
         ) as last_used_date
    into v_source
    from public.powerhouse_content_artifacts a
   where a.channel='linkedin_personal'
     and a.run_date < p_date
     and a.status not in ('blocked','failed')
     and public.powerhouse_jsonb_true(
           case when jsonb_typeof(a.generation_evidence->'identity_gate_evidence')='object'
                then a.generation_evidence->'identity_gate_evidence'
                else coalesce(a.generation_evidence,'{}'::jsonb) end,
           'personal_truth_verified')
     and public.powerhouse_jsonb_true(
           case when jsonb_typeof(a.generation_evidence->'identity_gate_evidence')='object'
                then a.generation_evidence->'identity_gate_evidence'
                else coalesce(a.generation_evidence,'{}'::jsonb) end,
           'arthur_anchor_verified')
     and coalesce((
           case when jsonb_typeof(a.generation_evidence->'identity_gate_evidence')='object'
                then a.generation_evidence->'identity_gate_evidence'
                else coalesce(a.generation_evidence,'{}'::jsonb) end
         ->>'sensitive_private_detail')::boolean,false)=false
   order by last_used_date asc nulls first, a.run_date asc, a.created_at asc
   limit 1;

  if not found then
    return jsonb_build_object('ok',false,'action','no_verified_personal_source_available');
  end if;

  v_last_used := v_source.last_used_date;
  v_evidence := v_source.verified_evidence || jsonb_build_object(
    'identity_contract','arthur-personal-linkedin-identity-v4',
    'identity_gate_version','channel-identity-hard-gate-v3',
    'personal_truth_verified',true,
    'arthur_anchor_verified',true,
    'first_person_claims_verified',true,
    'personal_life_topic',true,
    'personal_life_only_verified',true,
    'business_topic',false,
    'corporate_voice',false,
    'company_page_interchangeable',false,
    'forced_business_moral',false,
    'sensitive_private_detail',false,
    'source_text',v_source.body,
    'source_title',v_source.title,
    'source_artifact_run_date',v_source.run_date,
    'source_lineage',jsonb_build_array(
      'powerhouse_content_artifacts:'||v_source.run_date::text||':linkedin_personal',
      'rotating-no-gap-source:'||p_date::text
    ),
    'content_id','rotating-personal-source:'||v_source.run_date::text||':'||p_date::text,
    'source_rotation_fallback',true,
    'source_last_used_date',v_last_used,
    'verbatim_reuse_forbidden',true,
    'new_angle_required',true,
    'no_business_bridge',true
  );

  insert into public.powerhouse_content_recommendations
    (recommendation_id,dedupe_key,run_date,topic_key,content_key,target_channel,recommendation_type,priority,reason,evidence,status,created_at,updated_at)
  values
    (gen_random_uuid(),'rotating-no-gap-personal:'||p_date::text,p_date,'personal_daily_life',
     'rotating-no-gap-personal:'||p_date::text,'linkedin_personal','verified_personal_source_rotation',89,
     'Maak een volledig nieuwe persoonlijke Arthur-post op basis van uitsluitend source_text. Gebruik een andere invalshoek en nieuwe formuleringen; geen zinnen uit eerdere posts herhalen, geen nieuwe feiten, geen businessbrug en geen managementles.',
     v_evidence,'suggested',now(),now())
  on conflict (dedupe_key) do update
     set evidence=excluded.evidence, reason=excluded.reason, status='suggested', updated_at=now();

  return jsonb_build_object(
    'ok',true,
    'action','rotating_verified_personal_source_created',
    'source_artifact_run_date',v_source.run_date,
    'source_last_used_date',v_last_used
  );
end;
$function$$ddl$;
revoke all on function public.powerhouse_ensure_personal_source_rotation_v1(date) from public,anon,authenticated;
grant execute on function public.powerhouse_ensure_personal_source_rotation_v1(date) to service_role;
comment on function public.powerhouse_ensure_personal_source_rotation_v1(date) is 'No-gap fallback: when unused verified personal sources are exhausted, rotate the least-recently-used verified non-sensitive source and require a fully new angle/copy.';
end if;
end $rebuild$;

do $rebuild$ begin
if to_regprocedure('private.ai_model_supplier_receipts_keep_in_sync_20261014()') is null then
execute $ddl$CREATE OR REPLACE FUNCTION private.ai_model_supplier_receipts_keep_in_sync_20261014()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  e jsonb;
  result_receipts jsonb := '[]'::jsonb;
  source_receipts jsonb;
begin
  if new.catalog_record is null or jsonb_typeof(new.catalog_record) <> 'object' then
    raise exception 'CATALOG_RECORD_MUST_BE_OBJECT';
  end if;
  for source_receipts in
    select coalesce(new.claim_evidence,'[]'::jsonb)
    union all select coalesce(new.catalog_record #> '{verification_evidence,claim_evidence}','[]'::jsonb)
  loop
    if jsonb_typeof(source_receipts) <> 'array' then
      raise exception 'CLAIM_RECEIPTS_MUST_BE_ARRAY';
    end if;
    for e in select value from jsonb_array_elements(source_receipts)
    loop
      if not (result_receipts @> jsonb_build_array(e)) then
        result_receipts := result_receipts || jsonb_build_array(e);
      end if;
    end loop;
  end loop;

  if tg_op = 'UPDATE' then
    for source_receipts in
      select coalesce(old.claim_evidence,'[]'::jsonb)
      union all select coalesce(old.catalog_record #> '{verification_evidence,claim_evidence}','[]'::jsonb)
    loop
      if jsonb_typeof(source_receipts) <> 'array' then
        raise exception 'PREVIOUS_CLAIM_RECEIPTS_MUST_BE_ARRAY';
      end if;
      for e in select value from jsonb_array_elements(source_receipts)
      loop
        if not (result_receipts @> jsonb_build_array(e)) then
          result_receipts := result_receipts || jsonb_build_array(e);
        end if;
      end loop;
    end loop;
  end if;

  new.claim_evidence := result_receipts;
  new.catalog_record := jsonb_set(new.catalog_record,'{verification_evidence,claim_evidence}',result_receipts,true);
  return new;
end;
$function$$ddl$;
revoke all on function private.ai_model_supplier_receipts_keep_in_sync_20261014() from public,anon,authenticated,service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_revenue_event_spine_v1') is null then
execute $ddl$create view public.powerhouse_revenue_event_spine_v1 with (security_invoker=true) as
SELECT 'growth_event'::text AS record_class,
    g.event_id AS record_id,
    g.occurred_at,
    g.event_type,
    COALESCE(t.funnel_stage, g.funnel_stage, 'unknown'::text) AS funnel_stage,
    COALESCE(t.intent_weight, (0)::numeric) AS intent_weight,
    COALESCE((g.payload ->> 'subject_key'::text), g.intent_owner, g.canonical, g.attribution_root_key) AS subject_key,
    NULLIF((g.payload ->> 'person_key'::text), ''::text) AS person_key,
    NULLIF((g.payload ->> 'company_key'::text), ''::text) AS company_key,
    COALESCE((g.payload ->> 'channel'::text), g.medium, g.source) AS channel,
    g.source,
    g.medium,
    g.campaign AS campaign_key,
    NULLIF((g.payload ->> 'content_key'::text), ''::text) AS content_key,
    g.attribution_root_key,
    g.value AS event_value_eur,
    NULL::numeric AS realized_revenue_eur,
    g.payload AS evidence
   FROM (growth_events g
     LEFT JOIN powerhouse_revenue_event_types_v1 t ON (((t.event_type = g.event_type) AND t.active)))
  WHERE (g.is_robot IS NOT TRUE)
UNION ALL
 SELECT 'sales_action'::text AS record_class,
    (a.action_id)::text AS record_id,
    COALESCE(a.executed_at, a.created_at) AS occurred_at,
    ('sales_action_'::text || a.action_type) AS event_type,
    'action'::text AS funnel_stage,
    0.35 AS intent_weight,
    a.subject_key,
    a.person_key,
    a.company_key,
    a.channel,
    'powerhouse_sales_actions'::text AS source,
    NULL::text AS medium,
    a.campaign_key,
    a.content_key,
    a.opportunity_key AS attribution_root_key,
    a.expected_value_eur AS event_value_eur,
    NULL::numeric AS realized_revenue_eur,
    a.evidence
   FROM powerhouse_sales_actions a
UNION ALL
 SELECT 'sales_outcome'::text AS record_class,
    (o.outcome_id)::text AS record_id,
    o.occurred_at,
    ('sales_outcome_'::text || o.outcome_type) AS event_type,
    'outcome'::text AS funnel_stage,
        CASE
            WHEN (lower(o.outcome_type) ~ '(won|order|sale|revenue)'::text) THEN 1.0
            WHEN (lower(o.outcome_type) ~ '(meeting|proposal|qualified|reply|response)'::text) THEN 0.75
            ELSE 0.15
        END AS intent_weight,
    COALESCE(o.opportunity_key, o.person_key, o.company_key) AS subject_key,
    o.person_key,
    o.company_key,
    o.channel,
    'powerhouse_sales_outcomes'::text AS source,
    NULL::text AS medium,
    o.campaign_key,
    o.content_key,
    o.opportunity_key AS attribution_root_key,
    o.revenue_eur AS event_value_eur,
    o.revenue_eur AS realized_revenue_eur,
    o.evidence
   FROM powerhouse_sales_outcomes o$ddl$;
revoke all on public.powerhouse_revenue_event_spine_v1 from public,anon,authenticated;
grant all on public.powerhouse_revenue_event_spine_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_prospect_intent_score_v1') is null then
execute $ddl$create view public.powerhouse_prospect_intent_score_v1 with (security_invoker=true) as
WITH entities AS (
         SELECT DISTINCT powerhouse_identity_graph_v1.entity_type,
            powerhouse_identity_graph_v1.entity_key,
            powerhouse_identity_graph_v1.person_key,
            powerhouse_identity_graph_v1.company_key
           FROM powerhouse_identity_graph_v1
        ), ev AS (
         SELECT COALESCE(powerhouse_revenue_event_spine_v1.company_key, powerhouse_revenue_event_spine_v1.person_key, powerhouse_revenue_event_spine_v1.subject_key) AS entity_match,
            count(*) FILTER (WHERE (powerhouse_revenue_event_spine_v1.occurred_at >= (now() - '30 days'::interval))) AS events_30d,
            count(*) FILTER (WHERE (powerhouse_revenue_event_spine_v1.occurred_at >= (now() - '90 days'::interval))) AS events_90d,
            sum((powerhouse_revenue_event_spine_v1.intent_weight *
                CASE
                    WHEN (powerhouse_revenue_event_spine_v1.occurred_at >= (now() - '7 days'::interval)) THEN 1.0
                    WHEN (powerhouse_revenue_event_spine_v1.occurred_at >= (now() - '30 days'::interval)) THEN 0.65
                    ELSE 0.30
                END)) FILTER (WHERE (powerhouse_revenue_event_spine_v1.occurred_at >= (now() - '90 days'::interval))) AS weighted_intent,
            max(powerhouse_revenue_event_spine_v1.occurred_at) AS last_signal_at
           FROM powerhouse_revenue_event_spine_v1
          GROUP BY COALESCE(powerhouse_revenue_event_spine_v1.company_key, powerhouse_revenue_event_spine_v1.person_key, powerhouse_revenue_event_spine_v1.subject_key)
        ), opp AS (
         SELECT COALESCE(powerhouse_opportunities.company_key, powerhouse_opportunities.person_key, powerhouse_opportunities.subject_key) AS entity_match,
            max(COALESCE(powerhouse_opportunities.probability, (0)::numeric)) AS max_probability,
            max(COALESCE(powerhouse_opportunities.confidence, (0)::numeric)) AS max_confidence,
            max(COALESCE(powerhouse_opportunities.expected_value_eur, (0)::numeric)) AS max_expected_value_eur,
            count(*) FILTER (WHERE (COALESCE(powerhouse_opportunities.status, 'open'::text) <> ALL (ARRAY['closed'::text, 'won'::text, 'lost'::text]))) AS open_opportunities,
            max(powerhouse_opportunities.last_evidence_at) AS last_opportunity_at
           FROM powerhouse_opportunities
          GROUP BY COALESCE(powerhouse_opportunities.company_key, powerhouse_opportunities.person_key, powerhouse_opportunities.subject_key)
        ), scored AS (
         SELECT e.entity_type,
            e.entity_key,
            e.person_key,
            e.company_key,
            COALESCE(v.events_30d, (0)::bigint) AS events_30d,
            COALESCE(v.events_90d, (0)::bigint) AS events_90d,
            LEAST((1)::numeric, (COALESCE(v.weighted_intent, (0)::numeric) / 6.0)) AS event_intent,
            COALESCE(o.max_probability, (0)::numeric) AS opportunity_probability,
            COALESCE(o.max_confidence, (0)::numeric) AS opportunity_confidence,
            COALESCE(o.max_expected_value_eur, (0)::numeric) AS expected_value_eur,
            COALESCE(o.open_opportunities, (0)::bigint) AS open_opportunities,
            GREATEST(v.last_signal_at, o.last_opportunity_at) AS last_signal_at,
                CASE
                    WHEN (GREATEST(v.last_signal_at, o.last_opportunity_at) >= (now() - '7 days'::interval)) THEN 1.0
                    WHEN (GREATEST(v.last_signal_at, o.last_opportunity_at) >= (now() - '30 days'::interval)) THEN 0.65
                    WHEN (GREATEST(v.last_signal_at, o.last_opportunity_at) >= (now() - '90 days'::interval)) THEN 0.30
                    ELSE (0)::numeric
                END AS recency_score
           FROM ((entities e
             LEFT JOIN ev v ON ((v.entity_match = COALESCE(e.company_key, e.person_key, e.entity_key))))
             LEFT JOIN opp o ON ((o.entity_match = COALESCE(e.company_key, e.person_key, e.entity_key))))
        )
 SELECT entity_type,
    entity_key,
    person_key,
    company_key,
    events_30d,
    events_90d,
    event_intent,
    opportunity_probability,
    opportunity_confidence,
    expected_value_eur,
    open_opportunities,
    last_signal_at,
    recency_score,
    round(((100)::numeric * LEAST((1)::numeric, GREATEST((0)::numeric, ((((0.45 * event_intent) + (0.30 * opportunity_probability)) + (0.15 * opportunity_confidence)) + (0.10 * recency_score))))), 2) AS intent_score,
    round(LEAST((1)::numeric, (((0.20 + (0.08 * (LEAST(events_90d, (5)::bigint))::numeric)) + (0.20 * (((open_opportunities > 0))::integer)::numeric)) + (0.20 * (((last_signal_at IS NOT NULL))::integer)::numeric))), 4) AS intent_confidence,
        CASE
            WHEN (((100)::numeric * LEAST((1)::numeric, ((((0.45 * event_intent) + (0.30 * opportunity_probability)) + (0.15 * opportunity_confidence)) + (0.10 * recency_score)))) >= (75)::numeric) THEN 'hot'::text
            WHEN (((100)::numeric * LEAST((1)::numeric, ((((0.45 * event_intent) + (0.30 * opportunity_probability)) + (0.15 * opportunity_confidence)) + (0.10 * recency_score)))) >= (50)::numeric) THEN 'warm'::text
            WHEN (((100)::numeric * LEAST((1)::numeric, ((((0.45 * event_intent) + (0.30 * opportunity_probability)) + (0.15 * opportunity_confidence)) + (0.10 * recency_score)))) >= (25)::numeric) THEN 'nurture'::text
            ELSE 'observe'::text
        END AS intent_state,
    jsonb_build_object('event_intent', event_intent, 'opportunity_probability', opportunity_probability, 'opportunity_confidence', opportunity_confidence, 'recency_score', recency_score, 'events_30d', events_30d, 'events_90d', events_90d, 'open_opportunities', open_opportunities) AS score_components
   FROM scored$ddl$;
revoke all on public.powerhouse_prospect_intent_score_v1 from public,anon,authenticated;
grant all on public.powerhouse_prospect_intent_score_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_next_best_action_contract_v1') is null then
execute $ddl$create view public.powerhouse_next_best_action_contract_v1 with (security_invoker=true) as
SELECT n.opportunity_id,
    n.opportunity_key,
    n.subject_key,
    n.person_key,
    n.company_key,
    n.content_key,
    n.topic_key,
    n.campaign_key,
    n.stage,
    n.expected_value_eur,
    n.probability,
    n.confidence,
    n.expected_revenue_value,
    n.score_components,
    n.evidence,
    n.last_evidence_at,
    n.last_action_at,
    n.next_action_at,
    n.status,
    n.created_at,
    n.updated_at,
    n.person_name,
    n.person_company_name,
    n.role,
    n.linkedin_url,
    n.email,
    n.available_channels,
    n.relationship_warmth,
    n.decision_influence,
    n.aanleiding,
    n.company_intent_score,
    n.known_people,
    n.likely_decision_makers,
    n.forecast_id,
    n.forecast_probability,
    n.forecast_confidence,
    n.predicted_problem,
    n.predicted_buying_trigger,
    n.person_evidence,
    n.company_evidence,
    n.forecast_evidence,
    n.buying_window_score_raw,
    n.buying_window_confidence_raw,
    n.buying_window_score,
    n.buying_window_confidence,
    n.commercial_progression_probability,
    n.expected_commercial_value_eur,
    n.evidence_density,
    n.best_context,
    n.buying_window_state,
    n.recommended_channel,
    n.message_strategy,
    n.recommended_asset,
    n.recommended_cta,
    n.evidence_asset_title,
    n.evidence_asset_type,
    n.evidence_asset_channel,
    n.evidence_asset_run_date,
    n.asset_ready,
    n.recommended_asset_reference,
    n.action_confidence,
    n.commercial_intelligence,
    n.pressure_state,
    n.cooldown_until,
    n.next_follow_up_at,
    n.pending_response,
    n.account_thesis,
    n.recommended_account_move,
    n.committee_strength,
    n.economic_buyers,
    n.research_reason,
    n.missing_evidence,
    n.research_priority,
    n.prediction_sample_size,
    n.empirical_reply_rate,
    n.empirical_meeting_rate,
    n.empirical_proposal_rate,
    n.empirical_win_rate,
    n.recommended_action,
    n.next_follow_up_at_v3,
    n.verified_asset_reference,
    n.effective_recommended_asset,
    n.prediction_reply,
    n.prediction_meeting,
    n.prediction_proposal,
    n.prediction_win,
    n.prediction_model_version,
    n.prediction_confidence,
    n.business_evidence_actions,
    n.cost_observed_actions,
    n.revenue_observed_actions,
    n.historical_observed_cost_eur,
    n.historical_realized_revenue_eur,
    n.historical_environmental_factor_coverage,
    n.cost_efficiency_evidence,
    n.business_efficiency_evidence_status,
    n.minimum_comparable_outcomes,
    n.comparable_outcomes,
    n.calibration_eligible_actions,
    n.measured_resource_actions,
    n.measured_economics_actions,
    n.measured_outcome_actions,
    n.human_feedback_observations,
    n.cost_resource_efficiency_evidence,
    n.evidence_gated_business_efficiency_status,
    COALESCE(ci.intent_score, pi.intent_score, (0)::numeric) AS canonical_intent_score,
    COALESCE(ci.intent_confidence, pi.intent_confidence, (0)::numeric) AS canonical_intent_confidence,
    COALESCE(ci.intent_state, pi.intent_state, 'observe'::text) AS canonical_intent_state,
        CASE
            WHEN (EXISTS ( SELECT 1
               FROM powerhouse_channel_capabilities_v1 c
              WHERE ((lower(replace(c.channel, ' '::text, '_'::text)) = lower(replace(n.recommended_channel, ' '::text, '_'::text))) AND (upper(c.status) = ANY (ARRAY['AVAILABLE'::text, 'ACTIVE'::text, 'READY'::text, 'VERIFIED'::text])) AND ((c.expires_at IS NULL) OR (c.expires_at > now()))))) THEN 'verified_available'::text
            WHEN (EXISTS ( SELECT 1
               FROM powerhouse_channel_capabilities_v1 c
              WHERE (lower(replace(c.channel, ' '::text, '_'::text)) = lower(replace(n.recommended_channel, ' '::text, '_'::text))))) THEN 'known_not_ready'::text
            ELSE 'unverified'::text
        END AS channel_capability_state,
    jsonb_build_object('contract', 'powerhouse-next-best-action-contract-v1', 'uses_existing_nba', 'powerhouse_commercial_next_best_action_v5', 'intent_score', COALESCE(ci.intent_score, pi.intent_score, (0)::numeric), 'intent_state', COALESCE(ci.intent_state, pi.intent_state, 'observe'::text), 'execution_boundary', 'existing consent, pressure, identity, dedupe and provider gates remain authoritative') AS canonical_contract
   FROM ((powerhouse_commercial_next_best_action_v5 n
     LEFT JOIN powerhouse_prospect_intent_score_v1 ci ON (((ci.entity_type = 'company'::text) AND (ci.company_key = n.company_key))))
     LEFT JOIN powerhouse_prospect_intent_score_v1 pi ON (((pi.entity_type = 'person'::text) AND (pi.person_key = n.person_key))))$ddl$;
revoke all on public.powerhouse_next_best_action_contract_v1 from public,anon,authenticated;
grant all on public.powerhouse_next_best_action_contract_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_human_sales_message_health_v1') is null then
execute $ddl$create view public.powerhouse_human_sales_message_health_v1 with (security_invoker=true) as
SELECT now() AS measured_at,
    count(*) FILTER (WHERE (a.status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text]))) AS pending_commercial_actions,
    count(*) FILTER (WHERE ((a.status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text])) AND (COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), ''::text) <> ''::text))) AS planned_actions,
    count(*) FILTER (WHERE ((a.status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text])) AND (COALESCE(a.message_draft, ''::text) <> ''::text))) AS drafted_actions,
    count(*) FILTER (WHERE ((a.status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text])) AND (q.passed = true))) AS quality_passed_actions,
    count(*) FILTER (WHERE ((a.status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text])) AND (COALESCE(a.message_draft, ''::text) <> ''::text) AND (q.quality_id IS NULL))) AS drafts_without_quality,
    count(*) FILTER (WHERE ((a.status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text])) AND (COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), ''::text) = ''::text))) AS actions_without_strategy,
    count(*) FILTER (WHERE ((a.status = 'done'::text) AND (a.executed_at >= (now() - '30 days'::interval)) AND (COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), ''::text) <> ''::text))) AS executed_labeled_30d
   FROM (powerhouse_sales_actions a
     LEFT JOIN LATERAL ( SELECT x.quality_id,
            x.action_id,
            x.composer_version,
            x.play_key,
            x.channel,
            x.message_hash,
            x.passed,
            x.score,
            x.checks,
            x.evidence,
            x.evaluated_at
           FROM powerhouse_message_quality_v1 x
          WHERE (x.action_id = a.action_id)
          ORDER BY x.evaluated_at DESC
         LIMIT 1) q ON (true))
  WHERE (lower(replace(a.channel, ' '::text, '_'::text)) = ANY (ARRAY['email'::text, 'e-mail'::text, 'linkedin_dm'::text, 'linkedin_personal'::text, 'linkedin_comment'::text, 'reply_email'::text, 'reply_dm'::text]))$ddl$;
revoke all on public.powerhouse_human_sales_message_health_v1 from public,anon,authenticated;
grant all on public.powerhouse_human_sales_message_health_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_sales_method_performance_v1') is null then
execute $ddl$create view public.powerhouse_sales_method_performance_v1 with (security_invoker=true) as
SELECT COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), 'unknown'::text) AS play_key,
    lower(replace(a.channel, ' '::text, '_'::text)) AS channel,
    a.action_type,
    COALESCE((a.evidence #> '{commercial_intelligence,psychology}'::text[]), '[]'::jsonb) AS psychology,
    COALESCE((a.evidence #>> '{commercial_intelligence,cta_style}'::text[]), 'unknown'::text) AS cta_style,
    COALESCE((a.evidence #>> '{commercial_intelligence,composer_contract}'::text[]), 'legacy_or_unknown'::text) AS composer_contract,
    (count(DISTINCT a.action_id))::integer AS executed_actions,
    (count(DISTINCT o.outcome_id))::integer AS observed_outcomes,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response|meeting|appointment|proposal|qualified|won|order|revenue)'::text)))::integer AS positive_outcomes,
    round(COALESCE(((count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response|meeting|appointment|proposal|qualified|won|order|revenue)'::text)))::numeric / (NULLIF(count(DISTINCT a.action_id), 0))::numeric), (0)::numeric), 4) AS positive_outcome_rate,
    COALESCE(sum(o.revenue_eur), (0)::numeric) AS realized_revenue_eur,
    round(avg((NULLIF((a.evidence #>> '{commercial_intelligence,quality_score}'::text[]), ''::text))::numeric), 4) AS avg_quality_score
   FROM (powerhouse_sales_actions a
     LEFT JOIN powerhouse_sales_outcomes o ON ((o.action_id = a.action_id)))
  WHERE (a.executed_at >= (now() - '180 days'::interval))
  GROUP BY COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), 'unknown'::text), (lower(replace(a.channel, ' '::text, '_'::text))), a.action_type, COALESCE((a.evidence #> '{commercial_intelligence,psychology}'::text[]), '[]'::jsonb), COALESCE((a.evidence #>> '{commercial_intelligence,cta_style}'::text[]), 'unknown'::text), COALESCE((a.evidence #>> '{commercial_intelligence,composer_contract}'::text[]), 'legacy_or_unknown'::text)$ddl$;
revoke all on public.powerhouse_sales_method_performance_v1 from public,anon,authenticated;
grant all on public.powerhouse_sales_method_performance_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_message_strategy_performance_v2') is null then
execute $ddl$create view public.powerhouse_message_strategy_performance_v2 with (security_invoker=true) as
SELECT lower(replace(a.channel, ' '::text, '_'::text)) AS channel,
    a.action_type,
    COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), 'unknown'::text) AS play_key,
    COALESCE((a.evidence #> '{commercial_intelligence,psychology}'::text[]), '[]'::jsonb) AS psychology,
    COALESCE((a.evidence #>> '{commercial_intelligence,cta_style}'::text[]), 'unknown'::text) AS cta_style,
    COALESCE((a.evidence #>> '{commercial_intelligence,predicted_objection}'::text[]), ''::text) AS predicted_objection,
    COALESCE(((a.evidence #>> '{commercial_intelligence,composer,quality_score}'::text[]))::numeric, (0)::numeric) AS quality_score,
    (count(DISTINCT a.action_id))::integer AS actions,
    (count(DISTINCT a.action_id) FILTER (WHERE (a.executed_at IS NOT NULL)))::integer AS executed_actions,
    (count(DISTINCT o.outcome_id))::integer AS observed_outcomes,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response|meeting|appointment|proposal|qualified|won|order|revenue)'::text)))::integer AS positive_outcomes,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(meeting|appointment)'::text)))::integer AS meetings,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(proposal|offer)'::text)))::integer AS proposals,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(won|order|revenue)'::text)))::integer AS wins,
    COALESCE(sum(o.revenue_eur), (0)::numeric) AS realized_revenue_eur,
    round(COALESCE(((count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response|meeting|appointment|proposal|qualified|won|order|revenue)'::text)))::numeric / (NULLIF(count(DISTINCT a.action_id) FILTER (WHERE (a.executed_at IS NOT NULL)), 0))::numeric), (0)::numeric), 4) AS positive_outcome_rate,
    max(a.executed_at) AS last_executed_at,
    max(o.occurred_at) AS last_outcome_at
   FROM (powerhouse_sales_actions a
     LEFT JOIN powerhouse_sales_outcomes o ON ((o.action_id = a.action_id)))
  WHERE (lower(replace(a.channel, ' '::text, '_'::text)) = ANY (ARRAY['email'::text, 'e-mail'::text, 'linkedin_dm'::text, 'linkedin_personal'::text, 'linkedin_comment'::text, 'reply_email'::text, 'reply_dm'::text]))
  GROUP BY (lower(replace(a.channel, ' '::text, '_'::text))), a.action_type, COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), 'unknown'::text), COALESCE((a.evidence #> '{commercial_intelligence,psychology}'::text[]), '[]'::jsonb), COALESCE((a.evidence #>> '{commercial_intelligence,cta_style}'::text[]), 'unknown'::text), COALESCE((a.evidence #>> '{commercial_intelligence,predicted_objection}'::text[]), ''::text), COALESCE(((a.evidence #>> '{commercial_intelligence,composer,quality_score}'::text[]))::numeric, (0)::numeric)$ddl$;
revoke all on public.powerhouse_message_strategy_performance_v2 from public,anon,authenticated;
grant all on public.powerhouse_message_strategy_performance_v2 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_sales_technique_performance_v1') is null then
execute $ddl$create view public.powerhouse_sales_technique_performance_v1 with (security_invoker=true) as
SELECT lower(replace(a.channel, ' '::text, '_'::text)) AS channel,
    COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), 'unknown'::text) AS sales_play,
    COALESCE((a.evidence #> '{commercial_intelligence,psychology}'::text[]), '[]'::jsonb) AS psychology,
    COALESCE((a.evidence #>> '{commercial_intelligence,cta_style}'::text[]), 'unknown'::text) AS cta_style,
    (count(DISTINCT a.action_id))::integer AS executed_actions,
    (count(DISTINCT o.outcome_id))::integer AS observed_outcomes,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response|meeting|appointment|proposal|qualified|won|order|revenue)'::text)))::integer AS positive_outcomes,
    round(COALESCE(((count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response|meeting|appointment|proposal|qualified|won|order|revenue)'::text)))::numeric / (NULLIF(count(DISTINCT a.action_id), 0))::numeric), (0)::numeric), 4) AS positive_outcome_rate,
    COALESCE(sum(o.revenue_eur), (0)::numeric) AS realized_revenue_eur,
    round(avg(NULLIF(((a.evidence #>> '{commercial_intelligence,quality_score}'::text[]))::numeric, (0)::numeric)), 4) AS avg_copy_quality
   FROM (powerhouse_sales_actions a
     LEFT JOIN powerhouse_sales_outcomes o ON ((o.action_id = a.action_id)))
  WHERE ((a.executed_at >= (now() - '180 days'::interval)) AND (COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), ''::text) <> ''::text))
  GROUP BY (lower(replace(a.channel, ' '::text, '_'::text))), COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), 'unknown'::text), COALESCE((a.evidence #> '{commercial_intelligence,psychology}'::text[]), '[]'::jsonb), COALESCE((a.evidence #>> '{commercial_intelligence,cta_style}'::text[]), 'unknown'::text)$ddl$;
revoke all on public.powerhouse_sales_technique_performance_v1 from public,anon,authenticated;
grant all on public.powerhouse_sales_technique_performance_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_persuasion_sales_performance_v1') is null then
execute $ddl$create view public.powerhouse_persuasion_sales_performance_v1 with (security_invoker=true) as
WITH labeled AS (
         SELECT a.action_id,
            a.channel,
            a.action_type,
            COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), 'unknown'::text) AS message_strategy,
            COALESCE((a.evidence #>> '{commercial_intelligence,persuasion_authority,play_key}'::text[]), 'unknown'::text) AS persuasion_play_key,
            COALESCE(((a.evidence #>> '{commercial_intelligence,persuasion_authority,confidence}'::text[]))::numeric, (0)::numeric) AS persuasion_confidence,
            (a.evidence #> '{commercial_intelligence,persuasion_authority,principles}'::text[]) AS principles,
            a.executed_at
           FROM powerhouse_sales_actions a
          WHERE (a.executed_at >= (now() - '180 days'::interval))
        ), expanded AS (
         SELECT l.action_id,
            l.channel,
            l.action_type,
            l.message_strategy,
            l.persuasion_play_key,
            l.persuasion_confidence,
            l.principles,
            l.executed_at,
            COALESCE(p.value, 'unknown'::text) AS principle
           FROM (labeled l
             LEFT JOIN LATERAL jsonb_array_elements_text(
                CASE
                    WHEN (jsonb_typeof(l.principles) = 'array'::text) THEN l.principles
                    ELSE '[]'::jsonb
                END) p(value) ON (true))
        )
 SELECT e.channel,
    e.action_type,
    e.message_strategy,
    e.persuasion_play_key,
    e.principle,
    (count(DISTINCT e.action_id))::integer AS executed_actions,
    (count(DISTINCT o.outcome_id))::integer AS observed_outcomes,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response|meeting|appointment|proposal|qualified|won|order|revenue)'::text)))::integer AS positive_outcomes,
    round(COALESCE(((count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response|meeting|appointment|proposal|qualified|won|order|revenue)'::text)))::numeric / (NULLIF(count(DISTINCT e.action_id), 0))::numeric), (0)::numeric), 4) AS positive_outcome_rate,
    COALESCE(sum(o.revenue_eur), (0)::numeric) AS realized_revenue_eur,
    round(avg(e.persuasion_confidence), 4) AS avg_persuasion_confidence
   FROM (expanded e
     LEFT JOIN powerhouse_sales_outcomes o ON ((o.action_id = e.action_id)))
  GROUP BY e.channel, e.action_type, e.message_strategy, e.persuasion_play_key, e.principle$ddl$;
revoke all on public.powerhouse_persuasion_sales_performance_v1 from public,anon,authenticated;
grant all on public.powerhouse_persuasion_sales_performance_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_human_commercial_end_to_end_health_v1') is null then
execute $ddl$create view public.powerhouse_human_commercial_end_to_end_health_v1 with (security_invoker=true) as
SELECT now() AS measured_at,
    count(*) FILTER (WHERE (a.status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text]))) AS pending_actions,
    count(*) FILTER (WHERE ((a.status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text])) AND (COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), ''::text) <> ''::text))) AS strategy_labeled,
    count(*) FILTER (WHERE ((a.status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text])) AND ((a.evidence #> '{commercial_intelligence,persuasion_authority}'::text[]) IS NOT NULL))) AS persuasion_labeled,
    count(*) FILTER (WHERE ((a.status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text])) AND (COALESCE((a.evidence #>> '{commercial_intelligence,quality_passed}'::text[]), 'false'::text) = 'true'::text))) AS quality_passed,
    count(*) FILTER (WHERE ((a.status = ANY (ARRAY['prepared'::text, 'suggested'::text, 'waiting'::text])) AND (COALESCE(a.message_draft, ''::text) <> ''::text))) AS drafts_ready,
    count(*) FILTER (WHERE ((a.status = 'done'::text) AND (a.executed_at >= (now() - '30 days'::interval)))) AS executed_30d,
    count(*) FILTER (WHERE ((a.status = 'done'::text) AND (a.executed_at >= (now() - '30 days'::interval)) AND ((COALESCE((a.evidence #>> '{autonomous_outbound,provider_ack_verified}'::text[]), 'false'::text) = 'true'::text) OR (COALESCE((a.evidence #>> '{salesrobot_execution,provider_ack_verified}'::text[]), 'false'::text) = 'true'::text)))) AS provider_ack_30d,
    count(DISTINCT o.outcome_id) FILTER (WHERE (o.occurred_at >= (now() - '30 days'::interval))) AS outcomes_30d,
    COALESCE(sum(o.revenue_eur) FILTER (WHERE (o.occurred_at >= (now() - '30 days'::interval))), (0)::numeric) AS revenue_30d
   FROM (powerhouse_sales_actions a
     LEFT JOIN powerhouse_sales_outcomes o ON ((o.action_id = a.action_id)))
  WHERE (lower(replace(a.channel, ' '::text, '_'::text)) = ANY (ARRAY['email'::text, 'e-mail'::text, 'linkedin_dm'::text, 'linkedin_personal'::text, 'linkedin_comment'::text, 'reply_email'::text, 'reply_dm'::text]))$ddl$;
revoke all on public.powerhouse_human_commercial_end_to_end_health_v1 from public,anon,authenticated;
grant all on public.powerhouse_human_commercial_end_to_end_health_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_sales_play_performance_v1') is null then
execute $ddl$create view public.powerhouse_sales_play_performance_v1 with (security_invoker=true) as
SELECT COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), 'unknown'::text) AS play_key,
    a.channel,
    COALESCE((a.evidence #>> '{commercial_intelligence,learning_key}'::text[]), ((COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), 'unknown'::text) || ':'::text) || lower(replace(a.channel, ' '::text, '_'::text)))) AS learning_key,
    (count(DISTINCT a.action_id))::integer AS executed_actions,
    (count(DISTINCT o.outcome_id))::integer AS observed_outcomes,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) <> ALL (ARRAY['sent'::text, 'delivered'::text, 'queued'::text]))))::integer AS business_outcomes,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response)'::text)))::integer AS replies,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(meeting|appointment)'::text)))::integer AS meetings,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(proposal|offer)'::text)))::integer AS proposals,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(won|order|revenue)'::text)))::integer AS wins,
    COALESCE(sum(o.revenue_eur), (0)::numeric) AS realized_revenue_eur,
    round(avg(NULLIF(((a.evidence #>> '{commercial_intelligence,quality_score}'::text[]))::numeric, (0)::numeric)), 4) AS avg_quality_score,
    round(COALESCE(((count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response|meeting|appointment|proposal|offer|won|order|revenue)'::text)))::numeric / (NULLIF(count(DISTINCT a.action_id), 0))::numeric), (0)::numeric), 4) AS positive_outcome_rate,
    max(a.executed_at) AS last_executed_at,
    max(o.occurred_at) AS last_outcome_at
   FROM (powerhouse_sales_actions a
     LEFT JOIN powerhouse_sales_outcomes o ON ((o.action_id = a.action_id)))
  WHERE ((a.executed_at >= (now() - '180 days'::interval)) AND (COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), ''::text) <> ''::text))
  GROUP BY COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), 'unknown'::text), a.channel, COALESCE((a.evidence #>> '{commercial_intelligence,learning_key}'::text[]), ((COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), 'unknown'::text) || ':'::text) || lower(replace(a.channel, ' '::text, '_'::text))))$ddl$;
revoke all on public.powerhouse_sales_play_performance_v1 from public,anon,authenticated;
grant all on public.powerhouse_sales_play_performance_v1 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if to_regclass('public.powerhouse_sales_play_performance_v2') is null then
execute $ddl$create view public.powerhouse_sales_play_performance_v2 with (security_invoker=true) as
SELECT (a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]) AS play_key,
    lower(replace(a.channel, ' '::text, '_'::text)) AS channel,
    (count(DISTINCT a.action_id))::integer AS executed_actions,
    (count(DISTINCT o.outcome_id))::integer AS observed_outcomes,
    (count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response|meeting|appointment|proposal|qualified|won|order|revenue)'::text)))::integer AS positive_outcomes,
    round(COALESCE(((count(DISTINCT o.outcome_id) FILTER (WHERE (lower(o.outcome_type) ~ '(reply|response|meeting|appointment|proposal|qualified|won|order|revenue)'::text)))::numeric / (NULLIF(count(DISTINCT a.action_id), 0))::numeric), (0)::numeric), 4) AS positive_outcome_rate,
    COALESCE(sum(o.revenue_eur), (0)::numeric) AS realized_revenue_eur
   FROM (powerhouse_sales_actions a
     LEFT JOIN powerhouse_sales_outcomes o ON ((o.action_id = a.action_id)))
  WHERE ((a.executed_at >= (now() - '180 days'::interval)) AND (COALESCE((a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), ''::text) <> ''::text))
  GROUP BY (a.evidence #>> '{commercial_intelligence,message_strategy}'::text[]), (lower(replace(a.channel, ' '::text, '_'::text)))$ddl$;
revoke all on public.powerhouse_sales_play_performance_v2 from public,anon,authenticated;
grant all on public.powerhouse_sales_play_performance_v2 to service_role;
end if;
end $rebuild$;

do $rebuild$ begin
if not exists (select 1 from pg_trigger where tgrelid='public.powerhouse_sales_actions'::regclass and tgname='powerhouse_outbound_message_quality_gate_v1' and not tgisinternal) then
CREATE TRIGGER powerhouse_outbound_message_quality_gate_v1 BEFORE UPDATE OF status ON public.powerhouse_sales_actions FOR EACH ROW EXECUTE FUNCTION public.powerhouse_assert_outbound_message_quality_v1();
end if;
end $rebuild$;

do $rebuild$ begin
if not exists (select 1 from pg_trigger where tgrelid='public.powerhouse_sales_actions'::regclass and tgname='trg_powerhouse_sales_message_execution_guard_v1' and not tgisinternal) then
CREATE TRIGGER trg_powerhouse_sales_message_execution_guard_v1 BEFORE UPDATE OF status ON public.powerhouse_sales_actions FOR EACH ROW EXECUTE FUNCTION public.powerhouse_sales_message_execution_guard_v1();
end if;
end $rebuild$;

do $rebuild$ begin
if not exists (select 1 from pg_trigger where tgrelid='public.powerhouse_sales_actions'::regclass and tgname='trg_powerhouse_sales_message_plan_after_insert_v1' and not tgisinternal) then
CREATE TRIGGER trg_powerhouse_sales_message_plan_after_insert_v1 AFTER INSERT ON public.powerhouse_sales_actions FOR EACH ROW EXECUTE FUNCTION public.powerhouse_sales_message_plan_after_insert_v1();
end if;
end $rebuild$;

do $rebuild$ begin
if not exists (select 1 from pg_trigger where tgrelid='public.powerhouse_sales_outcomes'::regclass and tgname='powerhouse_sales_outcome_message_lineage_v1' and not tgisinternal) then
CREATE TRIGGER powerhouse_sales_outcome_message_lineage_v1 BEFORE INSERT OR UPDATE OF action_id ON public.powerhouse_sales_outcomes FOR EACH ROW EXECUTE FUNCTION public.powerhouse_sales_outcome_message_lineage_v1();
end if;
end $rebuild$;

do $rebuild$ begin
if not exists (select 1 from pg_trigger where tgrelid='public.powerhouse_sales_outcomes'::regclass and tgname='trg_powerhouse_sales_outcome_message_learning_v1' and not tgisinternal) then
CREATE TRIGGER trg_powerhouse_sales_outcome_message_learning_v1 BEFORE INSERT OR UPDATE ON public.powerhouse_sales_outcomes FOR EACH ROW EXECUTE FUNCTION public.powerhouse_sales_outcome_message_learning_v1();
end if;
end $rebuild$;

do $rebuild$ begin
if not exists (select 1 from pg_trigger where tgrelid='public.ai_model_supplier_verification_v1'::regclass and tgname='bg_supplier_receipts_keep_in_sync_20261014' and not tgisinternal) then
CREATE TRIGGER bg_supplier_receipts_keep_in_sync_20261014 BEFORE INSERT OR UPDATE OF claim_evidence, catalog_record ON public.ai_model_supplier_verification_v1 FOR EACH ROW EXECUTE FUNCTION private.ai_model_supplier_receipts_keep_in_sync_20261014();
end if;
end $rebuild$;
