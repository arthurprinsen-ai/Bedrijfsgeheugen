-- Parent #4198. Four causes behind evaluations that failed on every run.
-- Guards, triggers and thresholds are unchanged. No existing row is rewritten.

-- 1. A post proven live keeps the proof it had at publication. A later failed
--    provider check used to overwrite that proof with false; the live-proof
--    trigger then rejected the row and the whole reconciliation of the day
--    stopped, every five minutes. The failed check is recorded next to it.
create or replace function public.powerhouse_keep_live_proof_v1(
  p_status text, p_known_id text, p_incoming_id text, p_known jsonb, p_incoming jsonb
) returns jsonb
language plpgsql immutable
set search_path to ''
as $fn$
declare
  v_known jsonb := case when jsonb_typeof(p_known)='object' then p_known else '{}'::jsonb end;
  v_in jsonb := case when jsonb_typeof(p_incoming)='object' then p_incoming else '{}'::jsonb end;
  v_keep jsonb := '{}'::jsonb;
  v_key text;
begin
  -- Same published post only. Another id never inherits proof.
  if p_status is null or p_status not in ('LIVE_PROVEN','MEASURED','LEARNED')
     or nullif(p_known_id,'') is null or p_known_id is distinct from p_incoming_id then
    return v_keep;
  end if;
  foreach v_key in array array['provider_truth_verified','linkedin_company_admin_oauth_proven',
    'organization_write_scope_verified','company_oauth_fresh_verified'] loop
    if v_known->v_key='true'::jsonb and v_in->v_key is distinct from 'true'::jsonb then
      v_keep := v_keep || jsonb_build_object(v_key,true);
    end if;
  end loop;
  foreach v_key in array array['company_oauth_connection_id','company_oauth_verified_at','author_urn'] loop
    if nullif(v_known->>v_key,'') is not null and nullif(v_in->>v_key,'') is null then
      v_keep := v_keep || jsonb_build_object(v_key,v_known->v_key);
    end if;
  end loop;
  if v_in ? 'provider_truth_verified' then
    v_keep := v_keep || jsonb_build_object('latest_provider_check',jsonb_build_object(
      'verified',v_in->'provider_truth_verified'='true'::jsonb,
      'checked_at',v_in->'provider_truth_checked_at',
      'error',case when v_in->'provider_truth_verified'='true'::jsonb then null else left(v_in->>'error',200) end));
  end if;
  return v_keep;
end;
$fn$;
revoke all on function public.powerhouse_keep_live_proof_v1(text,text,text,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.powerhouse_keep_live_proof_v1(text,text,text,jsonb,jsonb) to service_role;

-- The definitions below are changed in place. An expression that is not found
-- exactly as often as expected stops the migration.
do $patch$
declare
  v_def text;
  r record;
begin
  for r in select * from (values
    (1,'public.powerhouse_reconcile_content_outcomes_v1(date)',
$o$               || r.evidence
               || jsonb_build_object(
                    'reconciler','powerhouse_reconcile_content_outcomes_v1',
                    'provider_publication_ack_verified',true,$o$,
$n$               || r.evidence
               || public.powerhouse_keep_live_proof_v1(status,external_id,r.delivery_ref,evidence,r.evidence)
               || jsonb_build_object(
                    'reconciler','powerhouse_reconcile_content_outcomes_v1',
                    'provider_publication_ack_verified',true,$n$,1),
    -- A rejected company proof stays an error, but no longer stops the other channels.
    (2,'public.powerhouse_reconcile_content_outcomes_v1(date)',
$o$      if r.channel is distinct from 'linkedin_personal'
         or SQLERRM <> 'LINKEDIN_PERSONAL_DISPATCH_BLOCKED: no artifact with verified personal truth, verified observational personal-life source, or verified AI-native builder-event lineage' then$o$,
$n$      if (r.channel is distinct from 'linkedin_personal'
         or SQLERRM <> 'LINKEDIN_PERSONAL_DISPATCH_BLOCKED: no artifact with verified personal truth, verified observational personal-life source, or verified AI-native builder-event lineage')
         and (r.channel is distinct from 'linkedin_company'
         or SQLERRM <> 'LINKEDIN_COMPANY_LIVE_PROOF_BLOCKED: fresh organization-admin OAuth + organization write + exact provider readback required') then$n$,1),
    -- 2. An unchanged loop verdict refreshes its own row of that day. A change writes a new row.
    (3,'public.powerhouse_refresh_loop_assurance_v1(timestamptz)',
$o$    'loop-assurance:'||to_char(date_trunc('minute',p_now),'YYYYMMDDHH24MI'),$o$,
$n$    coalesce((
      select last.dedupe_key
      from (
        select e.dedupe_key,e.evidence,e.occurred_at
        from public.powerhouse_runtime_events e
        where e.event_type='loop_assurance_refresh' and e.source='powerhouse-loop-assurance-v2'
          and e.occurred_at<=p_now
        order by e.occurred_at desc,e.event_id desc limit 1
      ) last
      where (last.occurred_at at time zone 'UTC')::date=(p_now at time zone 'UTC')::date
        and last.evidence=(select jsonb_build_object(
          'green',count(*) filter(where t.status='GREEN'),
          'amber',count(*) filter(where t.status='AMBER'),
          'red',count(*) filter(where t.status='RED'))
          from public.powerhouse_loop_assurance_state_v1 t)
    ),'loop-assurance:'||to_char(date_trunc('minute',p_now),'YYYYMMDDHH24MI')),$n$,1),
    -- 3. GA4 without consented visitors follows the consent rule already used by the source watchdog.
    (4,'public.powerhouse_capture_growth_source_daily_v1(date)',
$o$  v_bad text[] := array[]::text[];$o$,
$n$  v_bad text[] := array[]::text[];
  v_consent_limited boolean := exists(select 1 from public.powerhouse_data_spine_health_v1 h
    where h.source_key='ga4-analytics' and h.operational_state='CONSENT_LIMITED');
  v_limited text[] := array[]::text[];$n$,1),
    (5,'public.powerhouse_capture_growth_source_daily_v1(date)',
$o$    v_bad:=array_append(v_bad,'ga4_nonempty');$o$,
$n$    if v_consent_limited then v_limited:=array_append(v_limited,'ga4_nonempty');
    else v_bad:=array_append(v_bad,'ga4_nonempty'); end if;$n$,1),
    (6,'public.powerhouse_capture_growth_source_daily_v1(date)',
$o$  v_status:=case when cardinality(v_bad)=0 then 'MEASUREMENTS_CURRENT'$o$,
$n$  v_status:=case when cardinality(v_bad)=0 and cardinality(v_limited)>0 then 'MEASUREMENTS_CONSENT_LIMITED'
    when cardinality(v_bad)=0 then 'MEASUREMENTS_CURRENT'$n$,1),
    (7,'public.powerhouse_capture_growth_source_daily_v1(date)',
$o$'missing_or_stale_sources',to_jsonb(v_bad),$o$,
$n$'missing_or_stale_sources',to_jsonb(v_bad),'consent_limited_sources',to_jsonb(v_limited),$n$,1),
    (8,'public.powerhouse_capture_growth_source_daily_v1(date)',
$o$     case when cardinality(v_bad)=0 then 'OBSERVED' else 'PARTIAL' end,1,v_now)$o$,
$n$     case when cardinality(v_bad)=0 and cardinality(v_limited)=0 then 'OBSERVED' else 'PARTIAL' end,1,v_now)$n$,1),
    (9,'public.powerhouse_capture_growth_source_daily_v1(date)',
$o$     case when cardinality(v_bad)=0 then 'ok' else 'fout' end,
     case when cardinality(v_bad)=0 then 'Bronsnapshots actueel'$o$,
$n$     case when cardinality(v_bad)>0 then 'fout' when cardinality(v_limited)>0 then 'waarschuwing' else 'ok' end,
     case when cardinality(v_bad)=0 and cardinality(v_limited)>0 then 'GA4 heeft geen bezoekers met toestemming; overige bronnen actueel'
          when cardinality(v_bad)=0 then 'Bronsnapshots actueel'$n$,1),
    -- 4. Every daily archive counted data that is not due yet as a failure, so it
    --    failed every day. The gap count and PARTIAL label stay; only a source
    --    past its own deadline is an error. GA4 is judged by step 3 and post
    --    metrics by the 78-hour publication handoff.
    (10,'public.powerhouse_daily_source_archive_v1(date)',
$o$v_gap int:=0;$o$,$n$v_gap int:=0; v_late jsonb:='[]'::jsonb;$n$,1),
    (11,'public.powerhouse_daily_source_archive_v1(date)',
$o$ v_revision:=encode(sha256(convert_to(v_manifest::text,'UTF8')),'hex');$o$,
$n$ v_revision:=encode(sha256(convert_to(v_manifest::text,'UTF8')),'hex');
 -- The previous day is included, so a running day cannot hide a late source.
 SELECT coalesce(jsonb_agg(d.metric_date::text||':'||d.source_key ORDER BY d.metric_date,d.source_key),'[]'::jsonb)
 INTO v_late
 FROM public.powerhouse_growth_source_daily_v1 d
 WHERE d.tenant_id='bedrijfsgeheugen' AND d.metric_date IN (p_day,p_day-1)
   AND d.metric_date<(v_now at time zone 'Europe/Amsterdam')::date
   AND ((d.quality LIKE 'MISSING%' AND d.source_key<>'ga4' AND d.quality<>'MISSING_POST_METRICS')
     OR (d.quality LIKE 'PUBLICATION_UNVERIFIED%' AND NOT (d.source_key='blog_publication' AND EXISTS(
       SELECT 1 FROM public.content_publication_obligations o
       WHERE o.tenant_id='canonical' AND o.channel='blog' AND o.publication_date=d.metric_date
         AND o.status='SKIPPED' AND nullif(btrim(o.evidence->>'no_publish_reason'),'') IS NOT NULL
         AND nullif(btrim(o.evidence->>'decided_at'),'') IS NOT NULL))));$n$,1),
    (12,'public.powerhouse_daily_source_archive_v1(date)',
$o$    'additional_source_types_archived',v_saved,'missing_or_unverified_sources',v_gap,$o$,
$n$    'additional_source_types_archived',v_saved,'missing_or_unverified_sources',v_gap,'late_sources',v_late,$n$,1),
    (13,'public.powerhouse_daily_source_archive_v1(date)',
$o$   CASE WHEN v_gap=0 THEN 'observed' ELSE 'error' END,$o$,
$n$   CASE WHEN v_late='[]'::jsonb THEN 'observed' ELSE 'error' END,$n$,2)
  ) p(step,fn,old_text,new_text,expected) order by step
  loop
    v_def := pg_get_functiondef(r.fn::regprocedure);
    if (length(v_def)-length(replace(v_def,r.old_text,'')))/length(r.old_text)<>r.expected then
      raise exception 'REPEATED_EVALUATION_PATCH_BASE_CHANGED: step %',r.step;
    end if;
    execute replace(v_def,r.old_text,r.new_text);
  end loop;
end;
$patch$;

do $acl$
declare v_fn text;
begin
  foreach v_fn in array array['public.powerhouse_reconcile_content_outcomes_v1(date)',
    'public.powerhouse_refresh_loop_assurance_v1(timestamptz)',
    'public.powerhouse_capture_growth_source_daily_v1(date)',
    'public.powerhouse_daily_source_archive_v1(date)'] loop
    execute format('revoke all on function %s from public,anon,authenticated',v_fn);
    execute format('grant execute on function %s to service_role',v_fn);
  end loop;
end;
$acl$;
