-- Security sweep and repair loop v1.
-- Extends the existing agent-security. No new agent, scheduler or store:
-- cadence = original runtime mux, incidents = brain_failure_registry,
-- repairs = powerhouse_security_guard_events, evidence = security_management_observation_v1,
-- heartbeat = bg_gezondheid.

-- 1. Detection. One row per finding, with the bounded repair and its undo.
--    A public object is an accepted exception only when its comment carries
--    SECURITY_REVIEWED_PUBLIC, or when it is the known token-gated cron gateway.
create or replace function public.powerhouse_security_findings_v1()
returns table(finding_class text, object_schema text, object_name text, reviewed boolean, repair_sql text, undo_sql text)
language sql
stable
security definer
set search_path to 'pg_catalog'
as $fn$
  with fn as (
    select p.oid, n.nspname, p.oid::regprocedure::text as identity, p.prosecdef, p.proconfig, p.proname,
           has_function_privilege('anon', p.oid, 'EXECUTE') as anon_x,
           has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth_x,
           coalesce(obj_description(p.oid, 'pg_proc'), '') like '%SECURITY_REVIEWED_PUBLIC%'
             or p.proname = 'powerhouse_external_cron_reconcile_v1' as is_reviewed
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and pg_get_userbyid(p.proowner) = current_user
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.classid = 'pg_proc'::regclass and d.deptype = 'e')
  ), rel as (
    select c.oid, n.nspname, c.relname, c.relkind, c.relrowsecurity,
           coalesce(c.reloptions, '{}'::text[]) as opts,
           coalesce(obj_description(c.oid, 'pg_class'), '') like '%SECURITY_REVIEWED_PUBLIC%' as is_reviewed,
           has_table_privilege('anon', c.oid, 'SELECT') or has_table_privilege('authenticated', c.oid, 'SELECT') as browser_read,
           has_table_privilege('anon', c.oid, 'INSERT,UPDATE,DELETE,TRUNCATE')
             or has_table_privilege('authenticated', c.oid, 'INSERT,UPDATE,DELETE,TRUNCATE') as browser_write
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and pg_get_userbyid(c.relowner) = current_user
      and not exists (select 1 from pg_depend d where d.objid = c.oid and d.classid = 'pg_class'::regclass and d.deptype = 'e')
  )
  select 'RLS_DISABLED', nspname::text, relname::text, false,
         format('alter table %I.%I enable row level security', nspname, relname),
         -- Never reversed by switching protection off: add a policy for the access that is needed.
         'create a row level security policy for the required access'
  from rel where relkind in ('r','p') and not relrowsecurity
  union all
  select 'BROWSER_EXECUTABLE_DEFINER', nspname::text, identity, is_reviewed,
         format('revoke execute on function %s from public, anon, authenticated; grant execute on function %s to service_role', oid::regprocedure, oid::regprocedure),
         concat_ws('; ',
           case when anon_x then format('grant execute on function %s to anon', oid::regprocedure) end,
           case when auth_x then format('grant execute on function %s to authenticated', oid::regprocedure) end)
  from fn where prosecdef and (anon_x or auth_x)
  union all
  select 'DEFINER_MUTABLE_SEARCH_PATH', nspname::text, identity, false,
         format('alter routine %s set search_path to pg_catalog, public, extensions', oid::regprocedure),
         format('alter routine %s reset search_path', oid::regprocedure)
  from fn where prosecdef and coalesce(array_to_string(proconfig, ','), '') not like '%search_path=%'
  union all
  select 'BROWSER_READABLE_OWNER_VIEW', nspname::text, relname::text, is_reviewed,
         format('revoke all on public.%I from anon, authenticated', relname),
         concat_ws('; ',
           case when has_table_privilege('anon', oid, 'SELECT') then format('grant select on public.%I to anon', relname) end,
           case when has_table_privilege('authenticated', oid, 'SELECT') then format('grant select on public.%I to authenticated', relname) end)
  from rel where browser_read
    and (relkind = 'm' or (relkind = 'v' and not (opts @> array['security_invoker=true'] or opts @> array['security_invoker=on'])))
  union all
  select 'BROWSER_WRITE_ON_VIEW', nspname::text, relname::text, is_reviewed,
         format('revoke insert, update, delete, truncate, references, trigger on public.%I from anon, authenticated', relname),
         format('grant insert, update, delete on public.%I to anon, authenticated', relname)
  from rel where relkind in ('v','m') and browser_write
  union all
  -- Provider-owned storage policies are reported, never changed automatically.
  select 'ANONYMOUS_STORAGE_WRITE', 'storage', p.policyname::text, false, null, null
  from pg_policies p
  where p.schemaname = 'storage' and p.tablename = 'objects'
    and p.cmd in ('INSERT','UPDATE','DELETE','ALL')
    and p.roles && array['anon','public']::name[]
$fn$;

revoke all on function public.powerhouse_security_findings_v1() from public, anon, authenticated;
grant execute on function public.powerhouse_security_findings_v1() to service_role;

-- 2. Sweep, direct repair, independent re-read, incident, learning and heartbeat.
create or replace function public.powerhouse_security_sweep_v1(p_repair boolean default true)
returns jsonb
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $fn$
declare
  c_max_repairs constant integer := 25;
  r record;
  k record;
  v_step text;
  v_before jsonb;
  v_after jsonb;
  v_reviewed integer;
  v_open integer;
  v_repaired integer := 0;
  v_failed integer := 0;
  v_still_open integer;
  v_evidence jsonb := '[]'::jsonb;
  v_gap integer := 0;
  v_fail integer := 0;
  v_warn integer := 0;
  v_recurring jsonb;
  v_registry public.brain_failure_registry%rowtype;
  v_fp text;
  v_hash text;
  v_sweep_status text;
  v_repair_status text;
  v_expires timestamptz := clock_timestamp() + interval '26 hours';
begin
  if not pg_try_advisory_xact_lock(hashtextextended('powerhouse-security-sweep-v1', 0)) then
    return jsonb_build_object('state', 'SKIPPED_OVERLAP');
  end if;

  select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb) into v_before
  from public.powerhouse_security_findings_v1() f where not f.reviewed;

  -- Bounded and reversible: every change stores its own undo statement.
  if p_repair then
    for r in
      select f.* from jsonb_to_recordset(v_before)
        as f(finding_class text, object_schema text, object_name text, repair_sql text, undo_sql text)
      where f.repair_sql is not null
      order by f.finding_class, f.object_name
      limit c_max_repairs
    loop
      begin
        foreach v_step in array string_to_array(r.repair_sql, '; ') loop
          execute v_step;
        end loop;
        insert into public.powerhouse_security_guard_events(source, table_schema, table_name, action, details)
        values ('scheduled_scan', r.object_schema, r.object_name, 'repair:' || r.finding_class,
                jsonb_build_object('repair_sql', r.repair_sql, 'undo_sql', r.undo_sql));
        v_repaired := v_repaired + 1;
      exception when others then
        v_failed := v_failed + 1;
        insert into public.powerhouse_security_guard_events(source, table_schema, table_name, action, details)
        values ('scheduled_scan', r.object_schema, r.object_name, 'repair_failed:' || r.finding_class,
                jsonb_build_object('repair_sql', r.repair_sql, 'sqlstate', sqlstate));
      end;
    end loop;
  end if;

  -- Independent re-read: a repair only counts when the finding is gone.
  select coalesce(jsonb_agg(to_jsonb(f)) filter (where not f.reviewed), '[]'::jsonb),
         count(*) filter (where f.reviewed)
    into v_after, v_reviewed
  from public.powerhouse_security_findings_v1() f;
  v_still_open := jsonb_array_length(v_after);

  -- Incident per finding class in the existing Brain register, deduplicated.
  for k in
    select f.finding_class,
           count(*)::integer as found,
           jsonb_agg(f.object_schema || '.' || f.object_name order by f.object_name) as objects,
           (select count(*)::integer from jsonb_to_recordset(v_after) a(finding_class text) where a.finding_class = f.finding_class) as remaining
    from jsonb_to_recordset(v_before) f(finding_class text, object_schema text, object_name text)
    group by f.finding_class
  loop
    v_fp := 'powerhouse|security|' || lower(replace(k.finding_class, '_', '-')) || '|v1';
    v_hash := encode(sha256(convert_to(k.finding_class || k.objects::text || k.remaining::text, 'UTF8')), 'hex');
    v_registry := public.brain_observe_failure(
      'security-sweep:' || to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD') || ':' || left(v_hash, 16),
      v_fp, v_hash,
      jsonb_build_object('owner', 'agent-security', 'found', k.found, 'remaining', k.remaining, 'objects', k.objects));
    if k.remaining = 0 and v_registry.maturity = 'OBSERVED' then
      perform public.brain_promote_failure(v_fp, v_registry.version, 'VALIDATED',
        'Catalog privilege or setting differs from the server-only default for class ' || k.finding_class,
        'Repaired by powerhouse_security_sweep_v1; undo statement stored in powerhouse_security_guard_events',
        'New public objects need the server-only default in the same migration, or a SECURITY_REVIEWED_PUBLIC comment',
        'tests/brain-security-sweep-repair-loop-20261226.test.mjs', null);
    end if;
  end loop;

  -- Learning: a repair becomes PROVEN when a later sweep still finds the class clean.
  for v_registry in
    select f.* from public.brain_failure_registry f
    where f.maturity = 'VALIDATED'
      and f.fingerprint in (
        select 'powerhouse|security|' || lower(replace(substring(e.action from 8), '_', '-')) || '|v1'
        from public.powerhouse_security_guard_events e
        where e.action like 'repair:%'
        group by e.action
        having max(e.detected_at) < clock_timestamp() - interval '20 hours')
      and not exists (
        select 1 from jsonb_to_recordset(v_before) b(finding_class text)
        where 'powerhouse|security|' || lower(replace(b.finding_class, '_', '-')) || '|v1' = f.fingerprint)
  loop
    perform public.brain_promote_failure(v_registry.fingerprint, v_registry.version, 'PROVEN');
  end loop;

  -- Learning: repaired on three or more days in 30 days means the source keeps
  -- producing it, so the prevention has to move to engineering.
  select coalesce(jsonb_agg(x.action), '[]'::jsonb) into v_recurring
  from (
    select e.action from public.powerhouse_security_guard_events e
    where (e.action like 'repair:%' or e.action = 'enable_rls')
      and e.detected_at > clock_timestamp() - interval '30 days'
    group by e.action having count(distinct e.detected_at::date) >= 3
  ) x;

  insert into public.security_management_observation_v1(tenant_id, provider_key, control_key, status, evidence, source, expires_at, observed_by)
  select 'canonical', 'SUPABASE', v.control_key, v.status, v.evidence, 'daily-catalog-sweep', v_expires, 'agent-security/powerhouse_security_sweep_v1'
  from (values
    ('DATABASE_ADVISOR',
      case when v_still_open > 0 then 'FAIL' when v_reviewed > 0 then 'WARN' else 'PASS' end,
      jsonb_build_object('found', jsonb_array_length(v_before), 'repaired', v_repaired, 'repairFailed', v_failed, 'open', v_still_open, 'reviewedExceptions', v_reviewed)),
    ('RLS',
      case when v_after @> '[{"finding_class":"RLS_DISABLED"}]' then 'FAIL' else 'PASS' end,
      jsonb_build_object('tablesWithoutRls', (select count(*) from jsonb_to_recordset(v_after) a(finding_class text) where a.finding_class = 'RLS_DISABLED'))),
    ('PRIVILEGED_FUNCTIONS',
      case when v_after @> '[{"finding_class":"BROWSER_EXECUTABLE_DEFINER"}]' or v_after @> '[{"finding_class":"DEFINER_MUTABLE_SEARCH_PATH"}]' then 'FAIL'
           when v_reviewed > 0 then 'WARN' else 'PASS' end,
      jsonb_build_object('reviewedExceptions', v_reviewed))
  ) v(control_key, status, evidence);
  perform public.refresh_security_trust_snapshot_v1('canonical');

  -- Evidence of the GitHub and website side. Missing or older than 36 hours is a failure, never green.
  for k in
    select c.provider_key, c.control_key, o.status, o.observed_at, o.evidence
    from (values ('WEBSITE','SECURITY_HEARTBEAT'), ('GITHUB','CODEQL'), ('WEBSITE','DEPENDENCY_AUDIT')) c(provider_key, control_key)
    left join lateral (
      select m.status, m.observed_at, m.evidence from public.security_management_observation_v1 m
      where m.tenant_id = 'canonical' and m.provider_key = c.provider_key and m.control_key = c.control_key
      order by m.observed_at desc limit 1
    ) o on true
  loop
    if k.observed_at is null or k.observed_at < clock_timestamp() - interval '36 hours' then
      v_gap := v_gap + 1;
      v_evidence := v_evidence || jsonb_build_array(k.provider_key || ':' || k.control_key || '=NO_CURRENT_EVIDENCE');
    else
      if k.status = 'FAIL' then v_fail := v_fail + 1;
      elsif k.status not in ('PASS','VERIFIED') then v_warn := v_warn + 1; end if;
      v_evidence := v_evidence || jsonb_build_array(k.provider_key || ':' || k.control_key || '=' || k.status);
    end if;
  end loop;

  v_open := v_still_open + v_gap + v_fail;
  v_sweep_status := case when v_open > 0 then 'fout' when v_warn > 0 or v_reviewed > 0 then 'waarschuwing' else 'ok' end;
  v_repair_status := case when v_failed > 0 or v_still_open > 0 then 'fout'
                          when jsonb_array_length(v_recurring) > 0 then 'waarschuwing' else 'ok' end;

  insert into public.bg_gezondheid(gemeten_op, onderdeel, soort, status, detail, gegevens)
  values
    (clock_timestamp(), 'powerhouse-security-sweep-v1', 'security', v_sweep_status,
     left(format('database: %s found, %s open, %s reviewed exceptions; evidence: %s',
       jsonb_array_length(v_before), v_still_open, v_reviewed, v_evidence), 1000),
     jsonb_build_object('open', v_after, 'evidence', v_evidence)),
    (clock_timestamp(), 'powerhouse-vulnerability-repair-v1', 'security-repair', v_repair_status,
     left(format('%s repaired, %s failed, %s left for engineering; recurring: %s',
       v_repaired, v_failed, v_still_open, v_recurring), 1000),
     jsonb_build_object('repaired', v_repaired, 'failed', v_failed, 'recurring', v_recurring));

  return jsonb_build_object('state', 'COMPLETED', 'found', jsonb_array_length(v_before), 'repaired', v_repaired,
    'repair_failed', v_failed, 'open', v_still_open, 'reviewed_exceptions', v_reviewed,
    'evidence', v_evidence, 'sweep_status', v_sweep_status, 'repair_status', v_repair_status);
end
$fn$;

revoke all on function public.powerhouse_security_sweep_v1(boolean) from public, anon, authenticated;
grant execute on function public.powerhouse_security_sweep_v1(boolean) to service_role;

-- 3. Retired Make upload route: uploads go through service_role only.
drop policy if exists "media alleen toevoegen onder vaste mappen" on storage.objects;

-- 4. Original scheduler (#171), based on the exact live definition.
do $guard$
begin
  if (select md5(prosrc) from pg_proc where oid = 'public.powerhouse_runtime_scheduler_mux_v3(timestamptz)'::regprocedure)
     <> '539efb1de52001f61f26a70d9e6c9ee5' then
    raise exception 'MUX_V3_SOURCE_DRIFT';
  end if;
end
$guard$;

CREATE OR REPLACE FUNCTION public.powerhouse_runtime_scheduler_mux_v3(p_now timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_base jsonb;
  v_infinity jsonb := '{}'::jsonb;
  v_local timestamp := p_now at time zone 'Europe/Amsterdam';
  v_utc_minute integer := extract(minute from (p_now at time zone 'UTC'))::integer;
  v_universe_task jsonb;
  v_security_task jsonb;
  v_existing_healthy boolean;
begin
  -- Reuse all existing v2 source/heartbeat actions, never replace them.
  v_base := public.powerhouse_runtime_scheduler_mux_v2(p_now);

  -- The 2026-10-07 Source Universe migration assigned this to minute 54.
  -- A subsequent v3 replacement accidentally removed it. Minute 54 is
  -- present in the canonical mux job's schedule (4-59/5) every hour.
  if v_utc_minute = 54 then
    v_existing_healthy := coalesce((v_base->>'healthy')::boolean, false);
    v_universe_task := public.powerhouse_runtime_mux_task_v1(
      'external-intelligence-universe',
      'select public.powerhouse_refresh_external_intelligence_universe_v1(''canonical'',200)',
      10000
    );
    v_base := jsonb_set(
      coalesce(v_base, '{}'::jsonb),
      '{tasks}',
      coalesce(v_base->'tasks','[]'::jsonb) || jsonb_build_array(v_universe_task),
      true
    );
    -- No green status when source refresh fails; retain all earlier tasks.
    v_base := jsonb_set(
      v_base,
      '{healthy}',
      to_jsonb(v_existing_healthy and coalesce((v_universe_task->>'ok')::boolean,false)),
      true
    );
  end if;

  -- Daily security sweep by the existing agent-security. Every hourly minute-34
  -- slot after 04:00 UTC catches up until one sweep of today is recorded, so a
  -- skipped slot never costs a day. The task isolates its own errors.
  if v_utc_minute = 34
     and extract(hour from (p_now at time zone 'UTC'))::integer >= 4
     and not exists (
       select 1 from public.bg_gezondheid g
       where g.onderdeel = 'powerhouse-security-sweep-v1'
         and g.gemeten_op >= (date_trunc('day', p_now at time zone 'UTC') at time zone 'UTC')
     ) then
    v_existing_healthy := coalesce((v_base->>'healthy')::boolean, false);
    v_security_task := public.powerhouse_runtime_mux_task_v1(
      'security-sweep-and-repair',
      'select public.powerhouse_security_sweep_v1()',
      15000
    );
    v_base := jsonb_set(coalesce(v_base, '{}'::jsonb), '{tasks}',
      coalesce(v_base->'tasks','[]'::jsonb) || jsonb_build_array(v_security_task), true);
    v_base := jsonb_set(v_base, '{healthy}',
      to_jsonb(v_existing_healthy and coalesce((v_security_task->>'ok')::boolean,false)), true);
  end if;

  -- Preserve the existing Infinity local-time trigger without changing
  -- execution boundaries or permitting any external customer action.
  if extract(hour from v_local)::integer=7
     and extract(minute from v_local)::integer=41 then
    -- A missing current external signal is a source-truth gap, not a reason
    -- to roll back already executed independent Heartbeat/ONE BRAIN stages.
    -- Catch ONLY the exact, known missing-signal precondition. All unexpected
    -- SQL exceptions continue to fail closed.
    begin
      v_infinity:=public.powerhouse_infinity_operating_loop_v1(null,v_local::date);
    exception when raise_exception then
      if SQLERRM <> 'POWERHOUSE_INFINITY_CURRENT_SIGNAL_REQUIRED' then
        raise;
      end if;
      v_infinity:=jsonb_build_object(
        'ok',false,
        'state','SOURCE_EVIDENCE_DUE',
        'reason','POWERHOUSE_INFINITY_CURRENT_SIGNAL_REQUIRED',
        'independent_provider_result_proven',false,
        'commercial_result_proven',false,
        'retry_policy','NEXT_NATURAL_ORIGINAL_RUN_AFTER_SOURCE_REFRESH',
        'contract','powerhouse-infinity-original-source-isolation-v1'
      );
      -- Preserve the original scheduler's completed source/Heartbeat tasks,
      -- append a failed task receipt, and explicitly keep the mux unhealthy.
      v_base:=jsonb_set(coalesce(v_base,'{}'::jsonb),'{tasks}',
        coalesce(v_base->'tasks','[]'::jsonb)||
          jsonb_build_array(jsonb_build_object(
            'task','powerhouse-infinity-current-signal',
            'ok',false,
            'state','SOURCE_EVIDENCE_DUE',
            'error','POWERHOUSE_INFINITY_CURRENT_SIGNAL_REQUIRED')),
        true);
      v_base:=jsonb_set(v_base,'{healthy}','false'::jsonb,true);
    end;
  end if;

  return coalesce(v_base,'{}'::jsonb) || jsonb_build_object(
    'powerhouse_infinity',v_infinity,
    'contract','powerhouse-runtime-scheduler-mux-v3'
  );
end
$function$;

revoke all on function public.powerhouse_runtime_scheduler_mux_v3(timestamptz) from public, anon, authenticated;
grant execute on function public.powerhouse_runtime_scheduler_mux_v3(timestamptz) to service_role;

-- 5. The security agent becomes visible in team health and hands code findings to engineering.
create or replace view public.powerhouse_agent_objective_registry_v1
with (security_invoker=true) as
SELECT agent_id,
    primary_metric,
    direction,
    guardrails,
    role_description,
    owner_components
   FROM ( VALUES ('revenue'::text,'realized_revenue_eur'::text,'max'::text,'["permission", "brand", "margin", "contact_pressure"]'::jsonb,'Turns verified demand into paid customers.'::text,ARRAY['powerhouse-autonomous-growth-revenue'::text, 'revenue-learning'::text]), ('operations'::text,'verified_cycle_time_improvement'::text,'max'::text,'["quality", "security", "customer_impact"]'::jsonb,'Keeps recurring work fast and reliable.'::text,ARRAY['powerhouse-cron-history-retention-v1'::text]), ('cfo'::text,'verified_economic_value_eur'::text,'max'::text,'["cash_truth", "margin_truth", "forecast_calibration"]'::jsonb,'Guards cash, margin and forecast truth.'::text,ARRAY['powerhouse-forecast-expiry-v1'::text]), ('content'::text,'verified_pipeline_contribution_eur'::text,'max'::text,'["semantic_uniqueness", "brand", "consent"]'::jsonb,'Makes website, blog and post content from verified SEO and learning input.'::text,ARRAY['powerhouse-content-orchestrator'::text, 'bg-native-content-generate-daily'::text, 'bg-content-lessen'::text]), ('customer'::text,'verified_retention_or_expansion_value'::text,'max'::text,'["service_quality", "privacy", "contact_pressure"]'::jsonb,'Protects retention and expansion.'::text,ARRAY['powerhouse-portal-visual-assurance-sync-v1'::text, 'powerhouse-original-handoff-ack'::text]), ('engineering'::text,'verified_quality_velocity_score'::text,'max'::text,'["security", "regression", "architecture_health", "cost"]'::jsonb,'Ships fixes and features safely through CI/CD and keeps the machine green.'::text,ARRAY['powerhouse-autonomous-gap-closer-v1'::text]), ('cro'::text,'verified_conversion_lift_pct'::text,'max'::text,'["statistical_validity", "brand", "consent", "traffic_quality"]'::jsonb,'Designs and reads landing page and funnel experiments; hands winners to content and engineering.'::text,ARRAY['bg-experimentcyclus-wekelijks'::text, 'powerhouse-calendar-experiment-closure-daily-v1'::text]), ('seo'::text,'verified_qualified_organic_visits'::text,'max'::text,'["semantic_uniqueness", "brand", "search_quality_rules"]'::jsonb,'Finds keyword and landing page opportunities from search and external data.'::text,ARRAY['powerhouse-seo-opportunity-resolver-daily'::text, 'seo-opportunity-resolver'::text, 'dataforseo-intelligence'::text, 'bg-externe-signalen'::text]), ('data_science_ml'::text,'verified_forecast_resolution_rate'::text,'max'::text,'["calibration", "no_leakage", "cost", "verified_outcomes_only"]'::jsonb,'Builds, calibrates and resolves forecasts from website, SEO, post, portal and external data.'::text,ARRAY['powerhouse-predictive-engine'::text, 'powerhouse-forecast-calibrator'::text, 'powerhouse-daily-compound-learning-v1'::text]), ('innovation'::text,'verified_adopted_improvements'::text,'max'::text,'["security", "cost", "brand", "reversibility"]'::jsonb,'Scouts new techniques in every domain and proposes small, reversible experiments.'::text,ARRAY['powerhouse-autonomous-improvement-cycle-v1'::text]), ('sales'::text,'verified_meetings_and_replies'::text,'max'::text,'["permission", "contact_pressure", "brand", "consent"]'::jsonb,'Approaches connections from Notion with sales and content actions and learns from replies.'::text,ARRAY['powerhouse-autonomous-outreach-prepare-daily'::text, 'powerhouse-autonomous-outreach-dispatch-daily'::text]), ('marketing'::text,'verified_social_to_site_visits'::text,'max'::text,'["brand", "platform_rules", "consent"]'::jsonb,'Distributes content over LinkedIn and Instagram and measures what brings visitors.'::text,ARRAY['social-learning'::text, 'powerhouse-daily-revenue-growth'::text]), ('security'::text,'verified_open_vulnerabilities'::text,'min'::text,'["reversibility", "least_privilege", "no_public_exploit_detail", "protected_release"]'::jsonb,'Sweeps database, code, dependencies and sites daily, repairs what is reversible and hands the rest to engineering.'::text,ARRAY['powerhouse-security-sweep-v1'::text, 'powerhouse-vulnerability-repair-v1'::text])) v(agent_id, primary_metric, direction, guardrails, role_description, owner_components);

revoke all on public.powerhouse_agent_objective_registry_v1 from public,anon,authenticated;
grant select on public.powerhouse_agent_objective_registry_v1 to service_role;

create or replace view public.powerhouse_agent_handoff_contract_v1
with (security_invoker=true) as
SELECT producer_agent_id,
    consumer_agent_id,
    artifact,
    evidence_relation
   FROM ( VALUES ('seo'::text,'content'::text,'keyword and landing page opportunities'::text,'bg_zoekwoordkansen'::text), ('seo'::text,'cro'::text,'landing pages worth testing'::text,'bg_zoekwoordkansen'::text), ('content'::text,'marketing'::text,'blog and post drafts that passed the quality gate'::text,'powerhouse_content_artifacts'::text), ('marketing'::text,'data_science_ml'::text,'post and visit outcomes'::text,'social_learnings'::text), ('cro'::text,'data_science_ml'::text,'experiment effect estimates'::text,'powerhouse_experiment_effect_estimates_v1'::text), ('data_science_ml'::text,'seo'::text,'calibrated priority per keyword'::text,'powerhouse_forecast_calibration'::text), ('data_science_ml'::text,'content'::text,'calibrated topic and hook priority'::text,'powerhouse_forecast_calibration'::text), ('data_science_ml'::text,'sales'::text,'calibrated reply and meeting likelihood'::text,'powerhouse_forecast_calibration'::text), ('data_science_ml'::text,'cro'::text,'calibrated test priority'::text,'powerhouse_forecast_calibration'::text), ('cro'::text,'content'::text,'winning variants to apply'::text,'social_experiments'::text), ('cro'::text,'engineering'::text,'winning variants that need site changes'::text,'social_experiments'::text), ('innovation'::text,'engineering'::text,'small reversible technique proposals'::text,'powerhouse_optimization_candidate_v1'::text), ('sales'::text,'content'::text,'connection context that needs content'::text,'powerhouse_sales_learnings'::text), ('content'::text,'sales'::text,'content to use in outreach'::text,'powerhouse_content_artifacts'::text), ('engineering'::text,'seo'::text,'site and CI/CD health that affects crawling and speed'::text,'bg_gezondheid'::text), ('seo'::text,'data_science_ml'::text,'daily external signal features per topic'::text,'powerhouse_external_signal_daily_v1'::text), ('seo'::text,'content'::text,'fresh external signals as blog and post research brief'::text,'powerhouse_external_signal_brief_v1'::text), ('revenue'::text,'cfo'::text,'paid orders with evidence'::text,'powerhouse_sales_outcomes'::text), ('cfo'::text,'revenue'::text,'margin and cost per channel'::text,'powerhouse_unit_economics_v1'::text), ('operations'::text,'engineering'::text,'recurring failures to repair'::text,'brain_failure_registry'::text), ('customer'::text,'sales'::text,'expansion opportunities at paying customers'::text,'powerhouse_customer_expansion_v1'::text), ('security'::text,'engineering'::text,'open vulnerabilities that need a code change'::text,'security_management_observation_v1'::text)) v(producer_agent_id, consumer_agent_id, artifact, evidence_relation);

revoke all on public.powerhouse_agent_handoff_contract_v1 from public,anon,authenticated;
grant select on public.powerhouse_agent_handoff_contract_v1 to service_role;

create or replace view public.powerhouse_agent_handoff_status_v1
with (security_invoker=true) as
WITH evidence AS (
         SELECT 'bg_zoekwoordkansen'::text AS evidence_relation,
            count(*) AS evidence_rows,
            max(bg_zoekwoordkansen.opgehaald_op) AS last_evidence_at
           FROM bg_zoekwoordkansen
        UNION ALL
         SELECT 'powerhouse_content_artifacts'::text,
            count(*) AS count,
            max(powerhouse_content_artifacts.updated_at) AS max
           FROM powerhouse_content_artifacts
        UNION ALL
         SELECT 'social_learnings'::text,
            count(*) AS count,
            max(social_learnings.updated_at) AS max
           FROM social_learnings
        UNION ALL
         SELECT 'powerhouse_experiment_effect_estimates_v1'::text,
            count(*) AS count,
            ( SELECT max(powerhouse_experiment_assignments.updated_at) AS max
                   FROM powerhouse_experiment_assignments) AS max
           FROM powerhouse_experiment_effect_estimates_v1
        UNION ALL
         SELECT 'powerhouse_forecast_calibration'::text,
            count(*) AS count,
            max(powerhouse_forecast_calibration.measured_at) AS max
           FROM powerhouse_forecast_calibration
          WHERE (powerhouse_forecast_calibration.outcome_value IS NOT NULL)
        UNION ALL
         SELECT 'social_experiments'::text,
            count(*) AS count,
            max(social_experiments.ended_at) AS max
           FROM social_experiments
          WHERE ((social_experiments.status = 'COMPLETE'::text) AND (social_experiments.besluit = 'verkennend_positief'::text))
        UNION ALL
         SELECT 'revenue_learning_decisions'::text,
            count(*) AS count,
            max(revenue_learning_decisions.recorded_at) AS max
           FROM revenue_learning_decisions
        UNION ALL
         SELECT 'powerhouse_optimization_candidate_v1'::text,
            count(*) AS count,
            max(powerhouse_optimization_candidate_v1.created_at) AS max
           FROM powerhouse_optimization_candidate_v1
        UNION ALL
         SELECT 'powerhouse_sales_outcomes'::text,
            count(*) AS count,
            max(powerhouse_sales_outcomes.occurred_at) AS max
           FROM powerhouse_sales_outcomes
          WHERE (powerhouse_sales_outcomes.revenue_eur > (0)::numeric)
        UNION ALL
         SELECT 'powerhouse_unit_economics_v1'::text,
            count(*) AS count,
            max(powerhouse_unit_economics_v1.last_action_at) AS max
           FROM powerhouse_unit_economics_v1
        UNION ALL
         SELECT 'brain_failure_registry'::text,
            count(*) AS count,
            max(brain_failure_registry.last_seen_at) AS max
           FROM brain_failure_registry
        UNION ALL
         SELECT 'powerhouse_customer_expansion_v1'::text,
            count(*) AS count,
            max(powerhouse_customer_expansion_v1.last_revenue_at) AS max
           FROM powerhouse_customer_expansion_v1
        UNION ALL
         SELECT 'powerhouse_sales_learnings'::text,
            count(*) AS count,
            max(powerhouse_sales_learnings.updated_at) AS max
           FROM powerhouse_sales_learnings
        UNION ALL
         SELECT 'security_management_observation_v1'::text,
            count(*) AS count,
            max(security_management_observation_v1.observed_at) AS max
           FROM security_management_observation_v1
          WHERE ((security_management_observation_v1.provider_key = 'GITHUB'::text) AND (security_management_observation_v1.control_key = 'CODEQL'::text))
        UNION ALL
         SELECT 'bg_gezondheid'::text,
            count(*) AS count,
            max(bg_gezondheid.gemeten_op) AS max
           FROM bg_gezondheid
        UNION ALL
         SELECT 'powerhouse_external_signal_daily_v1'::text,
            count(*) AS count,
            (max(powerhouse_external_signal_daily_v1.signal_date))::timestamp with time zone AS max
           FROM powerhouse_external_signal_daily_v1
        UNION ALL
         SELECT 'powerhouse_external_signal_brief_v1'::text,
            count(*) AS count,
            max(powerhouse_external_signal_brief_v1.published_at) AS max
           FROM powerhouse_external_signal_brief_v1
        )
 SELECT c.producer_agent_id,
    c.consumer_agent_id,
    c.artifact,
    c.evidence_relation,
    e.evidence_rows,
    e.last_evidence_at,
        CASE
            WHEN (e.evidence_relation IS NULL) THEN 'UNMEASURED'::text
            WHEN (e.evidence_rows = 0) THEN 'EMPTY'::text
            WHEN (e.last_evidence_at IS NULL) THEN 'UNDATED'::text
            WHEN (e.last_evidence_at >= (now() - '7 days'::interval)) THEN 'PRODUCING'::text
            ELSE 'STALE'::text
        END AS handoff_state
   FROM (powerhouse_agent_handoff_contract_v1 c
     LEFT JOIN evidence e USING (evidence_relation));

revoke all on public.powerhouse_agent_handoff_status_v1 from public,anon,authenticated;
grant select on public.powerhouse_agent_handoff_status_v1 to service_role;
