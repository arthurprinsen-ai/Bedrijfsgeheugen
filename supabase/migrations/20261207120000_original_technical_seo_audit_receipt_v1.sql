-- Bind the existing technical audit source to its original canonical workflow.
-- Preserve the existing RPC ACL/owner and every other source's merge behavior.
-- Only the original technical daily branch changes; no new consumer or schedule.
BEGIN;

DO $original_technical_audit_guard$
BEGIN
 IF md5(pg_get_functiondef('public.powerhouse_record_evidence_source_observation_v1(text,text,text,timestamp with time zone,jsonb)'::regprocedure)) NOT IN ('d57b009e8b997de2363ba1d765dc2dd3','a978907deb7efa218d29fd948cf9bde2')
 OR md5(pg_get_functiondef('public.powerhouse_daily_source_archive_v1(date)'::regprocedure)) NOT IN ('947e055cba9ebcec551c40d1596b1829','0570e6bfa0c604881c496c9d1df53e9e')
 OR md5(pg_get_functiondef('public.powerhouse_daily_source_consume_v1(date)'::regprocedure)) IS DISTINCT FROM 'eae40a668faf80db31769c1e082b565b'
 OR md5(pg_get_functiondef('public.powerhouse_commercial_intelligence_heartbeat_v1(date)'::regprocedure)) IS DISTINCT FROM 'c045412caab1105542340ac19bfe1681'
 THEN RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_REVIEW_BASE_CHANGED' USING errcode='23514'; END IF;
 IF EXISTS (
   SELECT 1 FROM pg_catalog.pg_proc p WHERE p.oid IN (
     'public.powerhouse_record_evidence_source_observation_v1(text,text,text,timestamp with time zone,jsonb)'::regprocedure,
     'public.powerhouse_daily_source_archive_v1(date)'::regprocedure)
   AND (pg_catalog.pg_get_userbyid(p.proowner)<>'postgres' OR NOT p.prosecdef
     OR p.proacl::text IS DISTINCT FROM '{postgres=X/postgres,service_role=X/postgres}')
 ) THEN RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_AUTHORITY_DRIFT' USING errcode='23514'; END IF;
 INSERT INTO public.powerhouse_evidence_sources
   (source_key,source_class,required,max_age,writer_contract,owner_component,notes)
 VALUES('technical_seo_audit','technical_audit',false,interval '24 hours',
   'canonical-brand-shell-live-readback-v1','existing Powerhouse SEO Order Engine / BG169',
   'Original canonical production audit receipt; daily technical quality remains in the existing source archive.')
 ON CONFLICT(source_key) DO NOTHING;
 IF NOT EXISTS (
   SELECT 1 FROM public.powerhouse_evidence_sources WHERE source_key='technical_seo_audit'
     AND source_class='technical_audit' AND required=false AND max_age=interval '24 hours'
     AND writer_contract='canonical-brand-shell-live-readback-v1'
     AND owner_component='existing Powerhouse SEO Order Engine / BG169'
 ) THEN RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_OWNER_BINDING_CONFLICT' USING errcode='23514'; END IF;
END
$original_technical_audit_guard$;

CREATE OR REPLACE FUNCTION public.powerhouse_record_evidence_source_observation_v1(p_source_key text, p_dedupe_key text, p_external_event_id text DEFAULT NULL::text, p_observed_at timestamp with time zone DEFAULT now(), p_evidence jsonb DEFAULT '{}'::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_id uuid; v_e jsonb; v_existing public.powerhouse_evidence_source_observations%rowtype;
begin
 if not exists(select 1 from public.powerhouse_evidence_sources where source_key=p_source_key) then
   raise exception 'unknown evidence source: %',p_source_key;
 end if;
 if nullif(trim(p_dedupe_key),'') is null then raise exception 'dedupe_key required'; end if;
 if coalesce(p_evidence,'{}'::jsonb)='{}'::jsonb then raise exception 'evidence required'; end if;

 -- Reserve the immutable technical-audit namespace before the legacy merge.
 IF p_source_key IS DISTINCT FROM 'technical_seo_audit' AND
    (p_dedupe_key LIKE 'technical-seo-audit:%' OR EXISTS (
      SELECT 1 FROM public.powerhouse_evidence_source_observations
      WHERE dedupe_key=p_dedupe_key AND source_key='technical_seo_audit')) THEN
   RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_NAMESPACE_RESERVED' USING errcode='23514';
 END IF;
 IF p_source_key='technical_seo_audit' THEN
   PERFORM 1 FROM public.powerhouse_evidence_sources
   WHERE source_key='technical_seo_audit' AND source_class='technical_audit'
     AND required=false AND max_age=interval '24 hours'
     AND owner_component='existing Powerhouse SEO Order Engine / BG169'
     AND writer_contract='canonical-brand-shell-live-readback-v1'
   FOR SHARE;
   IF NOT FOUND THEN
     RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_OWNER_BINDING_INVALID' USING errcode='23514';
   END IF;
   v_e:=p_evidence;
   IF NOT coalesce(
     jsonb_typeof(v_e)='object'
     AND v_e->>'contract'='original-technical-seo-audit-receipt-v1'
     AND v_e->>'tenant_id'='bedrijfsgeheugen'
     AND v_e->>'source_key'='technical_seo_audit'
     AND v_e->>'owner_component'='existing Powerhouse SEO Order Engine / BG169'
     AND v_e->>'writer_contract'='canonical-brand-shell-live-readback-v1'
     AND jsonb_typeof(v_e->'provenance')='object'
     AND v_e#>>'{provenance,authority}'='growth-datahub-ingest:technical_seo_audit_receipt_v1'
     AND v_e#>'{provenance,oidc_verified}'='true'::jsonb
     AND v_e#>'{provenance,native_job_verified}'='true'::jsonb
     AND v_e#>>'{provenance,oidc_issuer}'='https://token.actions.githubusercontent.com'
     AND v_e#>>'{provenance,oidc_audience}'='bedrijfsgeheugen-canonical-technical-seo-audit-v1'
     AND v_e#>>'{provenance,oidc_subject}'='repo:arthurprinsen-ai@236997948/Bedrijfsgeheugen@1303700955:ref:refs/heads/main'
     AND v_e#>>'{provenance,repository}'='arthurprinsen-ai/Bedrijfsgeheugen'
     AND v_e#>>'{provenance,repository_id}'='1303700955'
     AND v_e#>>'{provenance,repository_owner_id}'='236997948'
     AND v_e#>>'{provenance,workflow_ref}'='arthurprinsen-ai/Bedrijfsgeheugen/.github/workflows/canonical-brand-shell-live-readback.yml@refs/heads/main'
     AND v_e#>>'{provenance,ref}'='refs/heads/main'
     AND v_e#>>'{provenance,event_name}' IN ('push','workflow_dispatch')
     AND (v_e#>>'{provenance,run_id}') ~ '^[1-9][0-9]{0,19}$'
     AND jsonb_typeof(v_e#>'{provenance,run_attempt}')='number'
     AND (v_e#>>'{provenance,run_attempt}') ~ '^[1-9][0-9]{0,8}$'
     AND (v_e#>>'{provenance,sha}') ~ '^[0-9a-f]{40}$'
     AND v_e#>>'{provenance,workflow_sha}'=v_e#>>'{provenance,sha}'
     AND p_dedupe_key='technical-seo-audit:1303700955:'||(v_e#>>'{provenance,run_id}')||':'||(v_e#>>'{provenance,run_attempt}')
     AND p_external_event_id='github-actions:1303700955:'||(v_e#>>'{provenance,run_id}')||':'||(v_e#>>'{provenance,run_attempt}')
     AND jsonb_typeof(v_e->'audit_job')='object'
     AND (v_e#>>'{audit_job,id}') ~ '^[1-9][0-9]{0,19}$'
     AND v_e#>>'{audit_job,name}'='production-readback'
     AND v_e#>>'{audit_job,run_id}'=v_e#>>'{provenance,run_id}'
     AND v_e#>'{audit_job,run_attempt}'=v_e#>'{provenance,run_attempt}'
     AND v_e#>>'{audit_job,head_sha}'=v_e#>>'{provenance,sha}'
     AND v_e#>>'{audit_job,status}'='completed'
     AND v_e#>>'{audit_job,conclusion}' IN ('success','failure','neutral','cancelled','skipped','timed_out','action_required','stale','startup_failure')
     AND jsonb_typeof(v_e#>'{audit_job,required_steps}')='object'
     AND v_e#>'{audit_job,required_steps}' ?& ARRAY['runtime_identity','production_contract','browser_audit','visual_regression','report_context','report_upload']
     AND (v_e->>'source_observed_at') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|\+00:00)$'
     AND (v_e#>>'{audit_job,started_at}') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|\+00:00)$'
     AND (v_e#>>'{audit_job,completed_at}') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|\+00:00)$'
     AND p_observed_at IS NOT NULL AND isfinite(p_observed_at)
     AND jsonb_typeof(v_e->'artifact')='object'
     AND jsonb_typeof(v_e#>'{artifact,present}')='boolean'
     AND v_e#>>'{artifact,name}'='sitewide-seo-health-production-'||(v_e#>>'{provenance,sha}')||'-'||(v_e#>>'{provenance,run_id}')||'-'||(v_e#>>'{provenance,run_attempt}')
     AND jsonb_typeof(v_e->'acceptance')='object'
     AND jsonb_typeof(v_e#>'{acceptance,passed}')='boolean'
     AND jsonb_typeof(v_e#>'{acceptance,reason_codes}')='array'
     AND v_e#>>'{acceptance,quality}'=CASE WHEN v_e#>'{acceptance,passed}'='true'::jsonb
       THEN 'INDEPENDENT_TECHNICAL_AUDIT_PROVEN' ELSE 'MISSING_PASSING_TECHNICAL_AUDIT_PROOF' END,
     false) THEN
     RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_BINDING_INVALID' USING errcode='23514';
   END IF;
   IF (v_e->>'source_observed_at')::timestamptz IS DISTINCT FROM p_observed_at
      OR (v_e#>>'{audit_job,completed_at}')::timestamptz IS DISTINCT FROM p_observed_at
      OR (v_e#>>'{audit_job,started_at}')::timestamptz>p_observed_at
      OR p_observed_at>now()+interval '5 minutes' THEN
     RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_TIME_BINDING_INVALID' USING errcode='23514';
   END IF;
   IF v_e#>'{artifact,present}'='true'::jsonb THEN
     IF NOT coalesce(
       v_e#>'{provenance,native_artifact_verified}'='true'::jsonb
       AND v_e#>'{provenance,native_artifact_absence_verified}'='false'::jsonb
       AND (v_e#>>'{artifact,id}') ~ '^[1-9][0-9]{0,19}$'
       AND (v_e#>>'{artifact,zip_sha256}') ~ '^[0-9a-f]{64}$'
       AND v_e#>>'{artifact,native_digest}'='sha256:'||(v_e#>>'{artifact,zip_sha256}')
       AND (v_e#>>'{artifact,report_sha256}') ~ '^[0-9a-f]{64}$'
       AND jsonb_typeof(v_e#>'{artifact,size_in_bytes}')='number'
       AND (v_e#>>'{artifact,size_in_bytes}') ~ '^[1-9][0-9]{0,6}$'
       AND jsonb_typeof(v_e#>'{artifact,report_bytes}')='number'
       AND (v_e#>>'{artifact,report_bytes}') ~ '^[1-9][0-9]{0,6}$'
       AND v_e#>>'{artifact,report_path}'='sitewide-seo-health-report.json'
       AND (v_e#>>'{artifact,created_at}') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|\+00:00)$'
       AND jsonb_typeof(v_e->'report')='object'
       AND v_e#>>'{report,version}'='sitewide-seo-health-v2-20261124'
       AND (v_e#>>'{report,checked_at_utc}') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|\+00:00)$',false) THEN
       RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_ARTIFACT_BINDING_INVALID' USING errcode='23514';
     END IF;
     IF (v_e#>>'{artifact,size_in_bytes}')::int>4194304
        OR (v_e#>>'{artifact,report_bytes}')::int>8388608
        OR (v_e#>>'{artifact,created_at}')::timestamptz NOT BETWEEN (v_e#>>'{audit_job,started_at}')::timestamptz AND p_observed_at
        OR (v_e#>>'{report,checked_at_utc}')::timestamptz NOT BETWEEN (v_e#>>'{audit_job,started_at}')::timestamptz AND p_observed_at THEN
       RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_ARTIFACT_WINDOW_INVALID' USING errcode='23514';
     END IF;
   ELSE
     IF NOT coalesce(
       v_e#>'{provenance,native_artifact_verified}'='false'::jsonb
       AND v_e#>'{provenance,native_artifact_absence_verified}'='true'::jsonb
       AND v_e#>'{artifact,absence_verified}'='true'::jsonb
       AND v_e#>>'{artifact,absence_source}'='GITHUB_NATIVE_RUN_ARTIFACT_LIST'
       AND v_e#>'{artifact,list_complete}'='true'::jsonb
       AND jsonb_typeof(v_e#>'{artifact,list_total_count}')='number'
       AND (v_e#>>'{artifact,list_total_count}') ~ '^[0-9]{1,5}$'
       AND v_e->'report'='null'::jsonb
       AND v_e->'production'='{"before":null,"after":null,"current":null,"stable":false}'::jsonb
       AND v_e#>'{acceptance,passed}'='false'::jsonb
       AND v_e#>'{acceptance,reason_codes}' ? 'MISSING_REPORT',false) THEN
       RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_ABSENCE_BINDING_INVALID' USING errcode='23514';
     END IF;
   END IF;
   IF v_e#>'{acceptance,passed}'='true'::jsonb AND NOT coalesce((
  v_e#>'{acceptance,passed}'='true'::jsonb
  AND v_e#>>'{acceptance,quality}'='INDEPENDENT_TECHNICAL_AUDIT_PROVEN'
  AND v_e#>'{acceptance,reason_codes}'='[]'::jsonb
  AND v_e#>'{artifact,present}'='true'::jsonb
  AND v_e#>'{provenance,native_artifact_verified}'='true'::jsonb
  AND v_e#>>'{audit_job,conclusion}'='success'
  AND v_e#>'{audit_job,required_steps}'='{"runtime_identity":"success","production_contract":"success","browser_audit":"success","visual_regression":"success","report_context":"success","report_upload":"success"}'::jsonb
  AND v_e#>>'{report,source}'='https://www.bedrijfsgeheugen.nl'
  AND v_e#>>'{report,source_sha}'=v_e#>>'{provenance,sha}'
  AND v_e#>>'{report,release_sha}' ~ '^[0-9a-f]{40}$'
  AND v_e#>>'{report,status}'='NO_ERRORS_IN_IMPLEMENTED_RULES'
  AND v_e#>>'{report,on_page_status}'='NO_ERRORS_IN_IMPLEMENTED_RULES'
  AND v_e#>'{report,coverage_complete}'='true'::jsonb
  AND jsonb_typeof(v_e#>'{report,pages,expected}')='number'
  AND (v_e#>>'{report,pages,expected}') ~ '^[1-9][0-9]{0,8}$'
  AND v_e#>'{report,pages,scanned}'=v_e#>'{report,pages,expected}'
  AND v_e#>'{report,pages,error_free}'=v_e#>'{report,pages,expected}'
  AND v_e#>'{report,pages,with_errors}'='0'::jsonb
  AND v_e#>'{report,pages,missing_count}'='0'::jsonb
  AND v_e#>'{report,pages,unexpected_count}'='0'::jsonb
  AND v_e#>'{report,pages,duplicate_sitemap}'='0'::jsonb
  AND v_e#>'{report,pages,duplicate_observations}'='0'::jsonb
  AND v_e#>'{report,issue_counts,ERROR}'='0'::jsonb
  AND jsonb_typeof(v_e#>'{report,issue_counts,WARNING}')='number'
  AND (v_e#>>'{report,issue_counts,WARNING}') ~ '^[0-9]{1,9}$'
  AND jsonb_typeof(v_e#>'{report,issue_counts,NOTICE}')='number'
  AND (v_e#>>'{report,issue_counts,NOTICE}') ~ '^[0-9]{1,9}$'
  AND v_e#>>'{report,browser,status}'='PASSED'
  AND v_e#>'{report,browser,coverage_complete}'='true'::jsonb
  AND jsonb_typeof(v_e#>'{report,browser,expected_checks}')='number'
  AND (v_e#>>'{report,browser,expected_checks}') ~ '^[1-9][0-9]{0,9}$'
  AND v_e#>'{report,browser,observed_checks}'=v_e#>'{report,browser,expected_checks}'
  AND CASE WHEN (v_e#>>'{report,pages,expected}') ~ '^[1-9][0-9]{0,8}$'
       AND (v_e#>>'{report,browser,expected_checks}') ~ '^[1-9][0-9]{0,9}$'
      THEN (v_e#>>'{report,browser,expected_checks}')::bigint=3*(v_e#>>'{report,pages,expected}')::bigint ELSE false END
  AND v_e#>'{report,browser,missing_count}'='0'::jsonb
  AND v_e#>'{report,browser,unexpected_count}'='0'::jsonb
  AND v_e#>'{report,browser,duplicate_observations}'='0'::jsonb
  AND v_e#>'{report,browser,failure_count}'='0'::jsonb
  AND v_e#>>'{report,production_identity,scope}'='CANONICAL_PRODUCTION'
  AND v_e#>>'{report,production_identity,status}'='MATCHED'
  AND v_e#>>'{report,production_identity,expected_sha}'=v_e#>>'{report,release_sha}'
  AND v_e#>'{report,production_identity,observed_shas}'=jsonb_build_array(v_e#>>'{report,release_sha}')
  AND v_e#>'{report,production_identity,missing_marker_count}'='0'::jsonb
  AND v_e#>'{production,stable}'='true'::jsonb
  AND jsonb_typeof(v_e#>'{production,before}')='object'
  AND v_e#>'{production,before}'=v_e#>'{production,after}'
  AND v_e#>'{production,before}'=v_e#>'{production,current}'
  AND v_e#>>'{production,current,commit_ref}'=v_e#>>'{report,release_sha}'
  AND nullif(v_e#>>'{production,current,deploy_id}','') IS NOT NULL
  AND v_e#>>'{production,current,context}'='production'
  AND v_e#>>'{production,current,contract}'='BRAIN-DELIVERY-v2'
  AND v_e#>>'{production,current,production_authority}'='BG169'
),false) THEN
     RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_POSITIVE_PROOF_INCOMPLETE' USING errcode='23514';
   END IF;
   IF v_e#>'{acceptance,passed}'='false'::jsonb AND v_e#>'{acceptance,reason_codes}'='[]'::jsonb THEN
     RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_FAILURE_REASON_REQUIRED' USING errcode='23514';
   END IF;
   -- The unique key arbitrates concurrent insertions. An exact replay never UPDATEs.
   INSERT INTO public.powerhouse_evidence_source_observations
     (source_key,dedupe_key,external_event_id,observed_at,evidence)
   VALUES(p_source_key,p_dedupe_key,p_external_event_id,p_observed_at,p_evidence)
   ON CONFLICT(dedupe_key) DO NOTHING RETURNING observation_id INTO v_id;
   IF v_id IS NULL THEN
     SELECT * INTO v_existing FROM public.powerhouse_evidence_source_observations
     WHERE dedupe_key=p_dedupe_key FOR UPDATE;
     IF NOT FOUND OR v_existing.source_key IS DISTINCT FROM p_source_key
       OR v_existing.external_event_id IS DISTINCT FROM p_external_event_id
       OR v_existing.observed_at IS DISTINCT FROM p_observed_at
       OR v_existing.evidence IS DISTINCT FROM p_evidence THEN
       RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_IMMUTABLE_RECEIPT_CONFLICT' USING errcode='23505';
     END IF;
     v_id:=v_existing.observation_id;
   END IF;
   RETURN v_id;
 END IF;
 insert into public.powerhouse_evidence_source_observations(source_key,dedupe_key,external_event_id,observed_at,evidence)
 values(p_source_key,p_dedupe_key,p_external_event_id,coalesce(p_observed_at,now()),p_evidence)
 on conflict(dedupe_key) do update set
   observed_at=greatest(powerhouse_evidence_source_observations.observed_at,excluded.observed_at),
   evidence=powerhouse_evidence_source_observations.evidence||excluded.evidence
 where powerhouse_evidence_source_observations.source_key<>'technical_seo_audit'
 returning observation_id into v_id;
 if v_id is null then raise exception 'TECHNICAL_SEO_AUDIT_NAMESPACE_RESERVED' using errcode='23514'; end if;
 return v_id;
end $function$;

REVOKE ALL ON FUNCTION public.powerhouse_record_evidence_source_observation_v1(text,text,text,timestamp with time zone,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_record_evidence_source_observation_v1(text,text,text,timestamp with time zone,jsonb) TO service_role;

DO $original_technical_audit_archive$
DECLARE
 v_before text;
 v_after text;
 v_old constant text := $original_branch$ SELECT 'technical_seo_audit',
   jsonb_build_object('seo_resolver_health_records',count(h.gemeten_op),
     'reported_healthy_resolver',count(h.gemeten_op) filter(where h.status='ok'),
     'technical_audit_with_independent_evidence',0),
   jsonb_build_object('authority','bg_gezondheid','original_component','seo-opportunity-resolver',
      'source_revision',md5(coalesce(string_agg(h.gemeten_op::text,',' order by h.gemeten_op),'')),
      'seo_resolver_health_not_a_full_technical_audit',true,
      'independent_audit_evidence_still_required',true),
   max(h.gemeten_op),'MISSING_INDEPENDENT_TECHNICAL_AUDIT_PROOF'
 FROM public.bg_gezondheid h
 WHERE h.onderdeel='seo-opportunity-resolver' AND h.gemeten_op>=v_start AND h.gemeten_op<v_end$original_branch$;
 v_new constant text := $receipt_branch$ SELECT 'technical_seo_audit',
   jsonb_build_object(
     'technical_audit_with_independent_evidence',CASE WHEN a.observation_id IS NULL THEN 0 ELSE 1 END,
     'passing_technical_audit',coalesce(a.passed,false),
     'report_present',a.evidence#>'{artifact,present}',
     'pages',a.evidence#>'{report,pages}',
     'issue_counts',a.evidence#>'{report,issue_counts}',
     'browser',a.evidence#>'{report,browser}',
     'production_identity',a.evidence#>'{report,production_identity}',
     'source_sha',a.evidence#>>'{report,source_sha}',
     'release_sha',a.evidence#>>'{report,release_sha}'),
   jsonb_build_object(
     'authority','powerhouse_evidence_source_observations',
     'original_source_key','technical_seo_audit',
     'original_owner','existing Powerhouse SEO Order Engine / BG169',
     'writer_contract','canonical-brand-shell-live-readback-v1',
     'observation_id',a.observation_id,'dedupe_key',a.dedupe_key,
     'source_revision',md5(coalesce(a.observation_id::text||':'||a.observed_at::text||':'||a.evidence::text,'')),
     'original_receipt',a.evidence,
     'source_only_not_continuous_monitor_or_growth_effect',true),
   a.observed_at,
   CASE WHEN a.observation_id IS NULL THEN 'MISSING_INDEPENDENT_TECHNICAL_AUDIT_PROOF'
        WHEN a.passed THEN 'INDEPENDENT_TECHNICAL_AUDIT_PROVEN'
        ELSE 'MISSING_PASSING_TECHNICAL_AUDIT_PROOF' END
 FROM (SELECT 1) anchor
 LEFT JOIN LATERAL (
   SELECT o.observation_id,o.dedupe_key,o.observed_at,o.evidence,
     coalesce((
  o.evidence#>'{acceptance,passed}'='true'::jsonb
  AND o.evidence#>>'{acceptance,quality}'='INDEPENDENT_TECHNICAL_AUDIT_PROVEN'
  AND o.evidence#>'{acceptance,reason_codes}'='[]'::jsonb
  AND o.evidence#>'{artifact,present}'='true'::jsonb
  AND o.evidence#>'{provenance,native_artifact_verified}'='true'::jsonb
  AND o.evidence#>>'{audit_job,conclusion}'='success'
  AND o.evidence#>'{audit_job,required_steps}'='{"runtime_identity":"success","production_contract":"success","browser_audit":"success","visual_regression":"success","report_context":"success","report_upload":"success"}'::jsonb
  AND o.evidence#>>'{report,source}'='https://www.bedrijfsgeheugen.nl'
  AND o.evidence#>>'{report,source_sha}'=o.evidence#>>'{provenance,sha}'
  AND o.evidence#>>'{report,release_sha}' ~ '^[0-9a-f]{40}$'
  AND o.evidence#>>'{report,status}'='NO_ERRORS_IN_IMPLEMENTED_RULES'
  AND o.evidence#>>'{report,on_page_status}'='NO_ERRORS_IN_IMPLEMENTED_RULES'
  AND o.evidence#>'{report,coverage_complete}'='true'::jsonb
  AND jsonb_typeof(o.evidence#>'{report,pages,expected}')='number'
  AND (o.evidence#>>'{report,pages,expected}') ~ '^[1-9][0-9]{0,8}$'
  AND o.evidence#>'{report,pages,scanned}'=o.evidence#>'{report,pages,expected}'
  AND o.evidence#>'{report,pages,error_free}'=o.evidence#>'{report,pages,expected}'
  AND o.evidence#>'{report,pages,with_errors}'='0'::jsonb
  AND o.evidence#>'{report,pages,missing_count}'='0'::jsonb
  AND o.evidence#>'{report,pages,unexpected_count}'='0'::jsonb
  AND o.evidence#>'{report,pages,duplicate_sitemap}'='0'::jsonb
  AND o.evidence#>'{report,pages,duplicate_observations}'='0'::jsonb
  AND o.evidence#>'{report,issue_counts,ERROR}'='0'::jsonb
  AND jsonb_typeof(o.evidence#>'{report,issue_counts,WARNING}')='number'
  AND (o.evidence#>>'{report,issue_counts,WARNING}') ~ '^[0-9]{1,9}$'
  AND jsonb_typeof(o.evidence#>'{report,issue_counts,NOTICE}')='number'
  AND (o.evidence#>>'{report,issue_counts,NOTICE}') ~ '^[0-9]{1,9}$'
  AND o.evidence#>>'{report,browser,status}'='PASSED'
  AND o.evidence#>'{report,browser,coverage_complete}'='true'::jsonb
  AND jsonb_typeof(o.evidence#>'{report,browser,expected_checks}')='number'
  AND (o.evidence#>>'{report,browser,expected_checks}') ~ '^[1-9][0-9]{0,9}$'
  AND o.evidence#>'{report,browser,observed_checks}'=o.evidence#>'{report,browser,expected_checks}'
  AND CASE WHEN (o.evidence#>>'{report,pages,expected}') ~ '^[1-9][0-9]{0,8}$'
       AND (o.evidence#>>'{report,browser,expected_checks}') ~ '^[1-9][0-9]{0,9}$'
      THEN (o.evidence#>>'{report,browser,expected_checks}')::bigint=3*(o.evidence#>>'{report,pages,expected}')::bigint ELSE false END
  AND o.evidence#>'{report,browser,missing_count}'='0'::jsonb
  AND o.evidence#>'{report,browser,unexpected_count}'='0'::jsonb
  AND o.evidence#>'{report,browser,duplicate_observations}'='0'::jsonb
  AND o.evidence#>'{report,browser,failure_count}'='0'::jsonb
  AND o.evidence#>>'{report,production_identity,scope}'='CANONICAL_PRODUCTION'
  AND o.evidence#>>'{report,production_identity,status}'='MATCHED'
  AND o.evidence#>>'{report,production_identity,expected_sha}'=o.evidence#>>'{report,release_sha}'
  AND o.evidence#>'{report,production_identity,observed_shas}'=jsonb_build_array(o.evidence#>>'{report,release_sha}')
  AND o.evidence#>'{report,production_identity,missing_marker_count}'='0'::jsonb
  AND o.evidence#>'{production,stable}'='true'::jsonb
  AND jsonb_typeof(o.evidence#>'{production,before}')='object'
  AND o.evidence#>'{production,before}'=o.evidence#>'{production,after}'
  AND o.evidence#>'{production,before}'=o.evidence#>'{production,current}'
  AND o.evidence#>>'{production,current,commit_ref}'=o.evidence#>>'{report,release_sha}'
  AND nullif(o.evidence#>>'{production,current,deploy_id}','') IS NOT NULL
  AND o.evidence#>>'{production,current,context}'='production'
  AND o.evidence#>>'{production,current,contract}'='BRAIN-DELIVERY-v2'
  AND o.evidence#>>'{production,current,production_authority}'='BG169'
),false) AS passed
   FROM public.powerhouse_evidence_source_observations o
   JOIN public.powerhouse_evidence_sources r ON r.source_key=o.source_key
     AND r.source_class='technical_audit' AND r.required=false
     AND r.max_age=interval '24 hours'
     AND r.owner_component='existing Powerhouse SEO Order Engine / BG169'
     AND r.writer_contract='canonical-brand-shell-live-readback-v1'
   WHERE o.source_key='technical_seo_audit'
     AND o.observed_at>=v_start AND o.observed_at<v_end
     AND o.evidence->>'contract'='original-technical-seo-audit-receipt-v1'
     AND o.evidence->>'tenant_id'='bedrijfsgeheugen'
     AND o.evidence->>'source_key'='technical_seo_audit'
     AND o.evidence->>'owner_component'=r.owner_component
     AND o.evidence->>'writer_contract'=r.writer_contract
     AND o.evidence#>>'{provenance,authority}'='growth-datahub-ingest:technical_seo_audit_receipt_v1'
     AND o.evidence#>'{provenance,oidc_verified}'='true'::jsonb
     AND o.evidence#>'{provenance,native_job_verified}'='true'::jsonb
     AND o.evidence#>>'{provenance,repository_id}'='1303700955'
     AND o.evidence#>>'{provenance,ref}'='refs/heads/main'
     AND o.evidence#>>'{provenance,workflow_ref}'='arthurprinsen-ai/Bedrijfsgeheugen/.github/workflows/canonical-brand-shell-live-readback.yml@refs/heads/main'
     AND o.evidence#>>'{audit_job,status}'='completed'
     AND (o.evidence#>>'{provenance,run_id}') ~ '^[1-9][0-9]{0,19}$'
     AND (o.evidence#>>'{provenance,run_attempt}') ~ '^[1-9][0-9]{0,8}$'
     AND o.evidence#>>'{audit_job,run_id}'=o.evidence#>>'{provenance,run_id}'
     AND o.evidence#>'{audit_job,run_attempt}'=o.evidence#>'{provenance,run_attempt}'
     AND o.evidence#>>'{audit_job,head_sha}'=o.evidence#>>'{provenance,sha}'
     AND o.dedupe_key='technical-seo-audit:1303700955:'||(o.evidence#>>'{provenance,run_id}')||':'||(o.evidence#>>'{provenance,run_attempt}')
     AND o.external_event_id='github-actions:1303700955:'||(o.evidence#>>'{provenance,run_id}')||':'||(o.evidence#>>'{provenance,run_attempt}')
     AND CASE WHEN (o.evidence->>'source_observed_at') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|\+00:00)$'
         AND (o.evidence#>>'{audit_job,completed_at}')=o.evidence->>'source_observed_at'
       THEN (o.evidence->>'source_observed_at')::timestamptz=o.observed_at ELSE false END
     AND ((o.evidence#>'{artifact,present}'='true'::jsonb
        AND o.evidence#>'{provenance,native_artifact_verified}'='true'::jsonb
        AND o.evidence#>'{provenance,native_artifact_absence_verified}'='false'::jsonb)
       OR (o.evidence#>'{artifact,present}'='false'::jsonb
        AND o.evidence#>'{provenance,native_artifact_verified}'='false'::jsonb
        AND o.evidence#>'{provenance,native_artifact_absence_verified}'='true'::jsonb
        AND o.evidence#>'{artifact,absence_verified}'='true'::jsonb
        AND o.evidence#>'{artifact,list_complete}'='true'::jsonb
        AND o.evidence->'report'='null'::jsonb
        AND o.evidence#>'{acceptance,passed}'='false'::jsonb
        AND o.evidence#>'{acceptance,reason_codes}' ? 'MISSING_REPORT'))
   -- Order all authentic audits, including failures; never search only passing rows.
   ORDER BY o.observed_at DESC,(o.evidence#>>'{provenance,run_id}')::numeric DESC,
     (o.evidence#>>'{provenance,run_attempt}')::integer DESC,o.observation_id DESC
   LIMIT 1
 ) a ON true$receipt_branch$;
BEGIN
 SELECT pg_get_functiondef('public.powerhouse_daily_source_archive_v1(date)'::regprocedure) INTO v_before;
 IF md5(v_before)='0570e6bfa0c604881c496c9d1df53e9e' THEN RETURN; END IF;
 IF md5(v_before) IS DISTINCT FROM '947e055cba9ebcec551c40d1596b1829'
   OR position(v_old IN v_before)=0
   OR position(v_old IN substring(v_before FROM position(v_old IN v_before)+length(v_old)))>0
 THEN RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_ARCHIVE_SOURCE_DRIFT' USING errcode='23514'; END IF;
 v_after:=replace(v_before,v_old,v_new);
 IF md5(v_after) IS DISTINCT FROM '0570e6bfa0c604881c496c9d1df53e9e' THEN
   RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_ARCHIVE_PATCH_MISMATCH' USING errcode='23514';
 END IF;
 EXECUTE v_after;
END
$original_technical_audit_archive$;

DO $original_technical_audit_readback$
BEGIN
 IF md5(pg_get_functiondef('public.powerhouse_record_evidence_source_observation_v1(text,text,text,timestamp with time zone,jsonb)'::regprocedure)) IS DISTINCT FROM 'a978907deb7efa218d29fd948cf9bde2'
 OR md5(pg_get_functiondef('public.powerhouse_daily_source_archive_v1(date)'::regprocedure)) IS DISTINCT FROM '0570e6bfa0c604881c496c9d1df53e9e'
 OR md5(pg_get_functiondef('public.powerhouse_daily_source_consume_v1(date)'::regprocedure)) IS DISTINCT FROM 'eae40a668faf80db31769c1e082b565b'
 OR md5(pg_get_functiondef('public.powerhouse_commercial_intelligence_heartbeat_v1(date)'::regprocedure)) IS DISTINCT FROM 'c045412caab1105542340ac19bfe1681'
 THEN RAISE EXCEPTION 'TECHNICAL_SEO_AUDIT_DEFINITION_READBACK_MISMATCH' USING errcode='23514'; END IF;
END
$original_technical_audit_readback$;

COMMIT;
