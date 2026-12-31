-- Tighten the expiry gate in the existing security sweep.
-- Original protected source: 20261226200000_security_sweep_repair_loop_v1.sql.
-- No new cron, grants, writer or repair action; keep all existing failure and learning guards.
-- Reject source drift rather than overwrite a different implementation.
do $preflight$
begin
  if (select md5(p.prosrc)
      from pg_catalog.pg_proc p
      where p.oid = pg_catalog.to_regprocedure('public.powerhouse_security_sweep_v1(boolean)'))
      is distinct from '214418d3e7336b0ef5bb794bc8b74ce5' then
    raise exception 'SECURITY_SWEEP_EXPIRY_SOURCE_DRIFT';
  end if;
end
$preflight$;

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
  v_control_now timestamptz;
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

  -- Evidence of the GitHub and website side. Missing, invalid or expired proof is a failure, never green.
  -- Use one clock for all required controls; never substitute an older positive observation.
  v_control_now := clock_timestamp();
  for k in
    select c.provider_key, c.control_key, o.status, o.observed_at, o.expires_at, o.evidence
    from (values ('WEBSITE','SECURITY_HEARTBEAT'), ('GITHUB','CODEQL'), ('WEBSITE','DEPENDENCY_AUDIT')) c(provider_key, control_key)
    left join lateral (
      select m.status, m.observed_at, m.expires_at, m.evidence from public.security_management_observation_v1 m
      where m.tenant_id = 'canonical' and m.provider_key = c.provider_key and m.control_key = c.control_key
      order by m.observed_at desc limit 1
    ) o on true
  loop
    if k.observed_at is null or k.observed_at > v_control_now
       or k.expires_at is null or k.expires_at <= k.observed_at or k.status is null then
      v_gap := v_gap + 1;
      v_evidence := v_evidence || jsonb_build_array(k.provider_key || ':' || k.control_key || '=NO_CURRENT_EVIDENCE');
    elsif k.expires_at <= v_control_now or k.observed_at < v_control_now - interval '36 hours' then
      v_gap := v_gap + 1;
      v_evidence := v_evidence || jsonb_build_array(k.provider_key || ':' || k.control_key || '=STALE');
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

-- Reassert the existing fail-closed browser-role ACL; do not grant any new authority.
revoke execute on function public.powerhouse_security_sweep_v1(boolean) from public, anon, authenticated;
