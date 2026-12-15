-- Resume the original #6165 / #4198 founder obligation cause using current verified source semantics.
-- No historical row rewrite, provider write, new scheduler, or copy approval is performed.
-- Unknown personal publication time remains NULL; original source/provider owners retain authority.
BEGIN;

DO $review_base$
BEGIN
  IF md5(pg_catalog.pg_get_functiondef('public.enforce_linkedin_personal_obligation_identity_gate_v3()'::regprocedure))<>'9752d66fe50fe640a3689267b7dafcd7' THEN RAISE EXCEPTION 'ORIGINAL_PERSONAL_REGISTRY_REVIEW_BASE_CHANGED: public.enforce_linkedin_personal_obligation_identity_gate_v3()'; END IF;
  IF md5(pg_catalog.pg_get_functiondef('public.record_content_publication_state(text,date,text,text,text,text,text,text,jsonb,jsonb,text,text)'::regprocedure))<>'1d01a25dd419ca08f68ebc2b4cbbf7e1' THEN RAISE EXCEPTION 'ORIGINAL_PERSONAL_REGISTRY_REVIEW_BASE_CHANGED: public.record_content_publication_state(text,date,text,text,text,text,text,text,jsonb,jsonb,text,text)'; END IF;
  IF md5(pg_catalog.pg_get_functiondef('public.powerhouse_reconcile_content_outcomes_v1(date)'::regprocedure))<>'8b53c3301e9ac56699185e0d1b491e79' THEN RAISE EXCEPTION 'ORIGINAL_PERSONAL_REGISTRY_REVIEW_BASE_CHANGED: public.powerhouse_reconcile_content_outcomes_v1(date)'; END IF;
  IF md5(pg_catalog.pg_get_functiondef('public.reconcile_social_post_publication_obligation()'::regprocedure)) NOT IN ('8e06650c1dd1e70c8ff4e9f1d76bce19','24bcfeb745fd1585ee2d9536bfb22dea') THEN RAISE EXCEPTION 'ORIGINAL_PERSONAL_REGISTRY_REVIEW_BASE_CHANGED: public.reconcile_social_post_publication_obligation()'; END IF;
END;
$review_base$;

-- Same original user-owned perspective/source requirements as personal-first-person-story-gate.mjs.
-- No provider write or copy approval is performed by this source predicate.
CREATE OR REPLACE FUNCTION public.powerhouse_personal_founder_source_v1(p_run_date date,p_evidence jsonb)
RETURNS boolean LANGUAGE plpgsql STABLE SET search_path TO ''
AS $function$
DECLARE e jsonb:=p_evidence; v jsonb; checked_text text;
BEGIN
  IF p_run_date IS NULL OR p_run_date::text !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     OR extract(isodow FROM p_run_date)=7 OR jsonb_typeof(e) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
  IF NOT coalesce(e @> jsonb_build_object(
    'personal_founder_perspective_verified',true,
    'personal_founder_perspective_policy','personal-linkedin-trusted-advisor-perspective-v1',
    'founder_view_event_verified',true,'personal_truth_verified',true,
    'first_person_claims_verified',true,'first_person_claims_present',true,'arthur_anchor_verified',true,
    'source_backed',true,'business_topic',true,'corporate_voice',false,'company_page_interchangeable',false,
    'forced_business_moral',false,'personal_life_topic',false,
    'identity_contract','arthur-personal-linkedin-identity-v4','identity_gate_version','channel-identity-hard-gate-v3')
    AND trim(e->>'founder_view_event_kind') IN ('direct_user_stated_opinion','direct_user_stated_design_preference','direct_user_approved_research_synthesis')
    AND trim(e->>'source_kind') IN ('verified_personal_source','verified_founder_perspective')
    AND jsonb_typeof(e->'content_id')='string' AND length(trim(e->>'content_id'))>0
    AND jsonb_typeof(e->'source_text')='string' AND length(trim(e->>'source_text'))>=70
    AND e->'ai_native_builder_story_verified' IS DISTINCT FROM 'true'::jsonb
    AND e->'observational_personal_theme_verified' IS DISTINCT FROM 'true'::jsonb
    AND e->'public_theme_source_verified' IS DISTINCT FROM 'true'::jsonb
    AND jsonb_typeof(e->'source_lineage')='array',false) THEN RETURN false; END IF;
  IF e->'sensitive_private_detail'='true'::jsonb AND e->'sensitive_private_approval' IS DISTINCT FROM 'true'::jsonb THEN RETURN false; END IF;
  IF e->>'content_id' ~* '(legacy-approved:2026-09-13:printer-vs-haast|verified-chat-bat-2026-09-27|manual-linkedin-personal-2026-09-24-car|rotating-personal-source:2026-09-29|unused-personal-source:2026-10-02)' THEN RETURN false; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(e->'source_lineage') line(value)
    WHERE jsonb_typeof(line.value)='string' AND trim(line.value#>>'{}') ~*
      '\y(current-chat:user-fact|chat-history:user-fact|user-submitted-personal|user-verified-personal|user-authored-personal)\y'
  ) OR EXISTS (
    SELECT 1 FROM jsonb_array_elements(e->'source_lineage') line(value)
    WHERE jsonb_typeof(line.value) IS DISTINCT FROM 'string' OR line.value#>>'{}' ~*
      '(powerhouse_content_artifacts:|powerhouse_mira_problem_signals_v1:|bg_externe_signalen:|google\.com/goto)'
  ) THEN RETURN false; END IF;
  IF e->'research_claims_present'='true'::jsonb THEN
    IF jsonb_typeof(e->'research_source_evidence') IS DISTINCT FROM 'array' THEN RETURN false; END IF;
    IF jsonb_array_length(e->'research_source_evidence')=0 THEN RETURN false; END IF;
    FOR v IN SELECT value FROM jsonb_array_elements(e->'research_source_evidence') LOOP
      checked_text:=trim(coalesce(v->>'checked_at',''));
      IF v->'verified' IS DISTINCT FROM 'true'::jsonb
         OR coalesce(trim(v->>'url'),'') !~* '^https://[^[:space:]]+'
         OR checked_text !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}([Tt ][0-9]{2}:[0-9]{2}(:[0-9]{2}([.][0-9]+)?)?([Zz]|[+-][0-9]{2}:[0-9]{2})?)?$'
         OR NOT pg_catalog.pg_input_is_valid(checked_text,'timestamp with time zone') THEN RETURN false; END IF;
      IF NOT isfinite(checked_text::timestamptz) THEN RETURN false; END IF;
    END LOOP;
  END IF;
  RETURN true;
END;
$function$;

-- Exact original-provider publication time only; repair/check/auth time is never publication time.
CREATE OR REPLACE FUNCTION public.powerhouse_linkedin_personal_published_at_v1(
  p_publication_date date,p_external_id text,p_evidence jsonb
) RETURNS timestamptz LANGUAGE plpgsql STABLE SET search_path TO ''
AS $function$
DECLARE
  e jsonb:=public.powerhouse_jsonb_object_v1(p_evidence);
  setup jsonb; expected_author text; expected_body text; published_text text;
  native_ms numeric; publication_time timestamptz;
BEGIN
  IF p_publication_date IS NULL OR coalesce(p_external_id,'') !~ '^urn:li:(share|ugcPost):[A-Za-z0-9_-]+$'
    OR e->>'provider' IS DISTINCT FROM 'composio'
    OR e->>'provider_post_id' IS DISTINCT FROM p_external_id
    OR e->'provider_truth_verified' IS DISTINCT FROM 'true'::jsonb THEN RETURN NULL; END IF;
  SELECT public.powerhouse_jsonb_object_v1(result) INTO setup FROM public.brain_records
    WHERE tenant_id='canonical' AND record_id='linkedin-composio-setup-current-state-v1';
  -- The same existing default as the original personal publisher, not a new account/authority.
  expected_author:=coalesce(nullif(trim(setup->>'personal_author_urn'),''),'urn:li:person:N1twnCNCrD');
  IF expected_author !~ '^urn:li:person:[A-Za-z0-9_-]+$'
     OR e->>'author_urn' IS DISTINCT FROM expected_author THEN RETURN NULL; END IF;
  SELECT trim(a.body) INTO expected_body FROM public.powerhouse_content_artifacts a
    JOIN public.powerhouse_channel_decisions d ON d.run_date=a.run_date AND d.channel=a.channel
    WHERE a.run_date=p_publication_date AND a.channel='linkedin_personal'
      AND a.artifact_type='linkedin_post' AND d.delivery_ref=p_external_id;
  IF nullif(expected_body,'') IS NULL THEN RETURN NULL; END IF;

  IF e->'linkedin_readback'->>'id'=p_external_id
     AND e->'linkedin_readback'->>'author'=expected_author
     AND e->'linkedin_readback'->>'lifecycleState'='PUBLISHED'
     AND trim(e->'linkedin_readback'->>'commentary')=expected_body
     AND jsonb_typeof(e->'linkedin_readback'->'publishedAt')='number' THEN
    native_ms:=(e->'linkedin_readback'->>'publishedAt')::numeric;
    IF native_ms<=0 OR native_ms>8640000000000000 OR native_ms<>trunc(native_ms) THEN RETURN NULL; END IF;
    publication_time:=to_timestamp((native_ms/1000)::double precision);
    published_text:=e->>'published_at';
    IF coalesce(published_text,'') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$'
      OR NOT pg_catalog.pg_input_is_valid(published_text,'timestamp with time zone') THEN RETURN NULL; END IF;
    IF published_text::timestamptz<>publication_time THEN RETURN NULL; END IF;
  ELSIF e->>'provider_truth_source'='independent_public_linkedin_page'
     AND e->>'public_provider_readback_contract'='linkedin-original-public-page-readback-v1'
     AND e->>'independent_public_source'='SCRAPECREATORS_GET_LINKEDIN_POST'
     AND e->>'public_linkedin_urn'=p_external_id
     AND e->'independent_public_readback_verified'='true'::jsonb
     AND e->'independent_public_full_copy_matched'='true'::jsonb
     AND e->'readback_exact_first_85_characters_matched'='true'::jsonb
     AND e->'readback_exact_last_90_characters_matched'='true'::jsonb
     AND e->>'independent_public_author_url' ~* '^https://([a-z]{2}\.)?linkedin\.com/in/arthurprinsen(/|$)'
     AND e->>'independent_public_post_url' ~* '^https://([a-z]{2}\.)?linkedin\.com/posts/arthurprinsen_[^[:space:]?#]+-activity-[0-9]+-[A-Za-z0-9_-]+([/?#]|$)' THEN
    published_text:=e->>'independent_public_published_at';
    IF coalesce(published_text,'') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$'
      OR NOT pg_catalog.pg_input_is_valid(published_text,'timestamp with time zone') THEN RETURN NULL; END IF;
    publication_time:=published_text::timestamptz;
  ELSE RETURN NULL;
  END IF;
  IF NOT isfinite(publication_time) OR publication_time>now()
     OR (publication_time AT TIME ZONE 'Europe/Amsterdam')::date<>p_publication_date THEN RETURN NULL; END IF;
  RETURN publication_time;
EXCEPTION WHEN invalid_text_representation OR invalid_datetime_format OR datetime_field_overflow OR numeric_value_out_of_range THEN
  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_linkedin_personal_obligation_identity_gate_v3()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  gate_ok boolean;
begin
  if new.channel='linkedin_personal'
     and new.status in ('DISPATCHED','PUBLISHED','LIVE_PROVEN','MEASURED','LEARNED') then
    select exists (
      select 1
      from public.powerhouse_content_artifacts a
      cross join lateral (
        select case
          when jsonb_typeof(public.powerhouse_jsonb_object_v1(a.generation_evidence)->'identity_gate_evidence')='object'
            then public.powerhouse_jsonb_object_v1(a.generation_evidence)->'identity_gate_evidence'
          else public.powerhouse_jsonb_object_v1(a.generation_evidence)
        end as e
      ) g
      left join public.powerhouse_channel_decisions d on d.run_date=a.run_date and d.channel=a.channel
      left join public.powerhouse_content_recommendations source on source.recommendation_id::text=coalesce(
        nullif(d.delivery_evidence->>'personal_source_recommendation_id',''),
        nullif(public.powerhouse_jsonb_object_v1(a.generation_evidence)->>'personal_source_recommendation_id',''),
        nullif(public.powerhouse_jsonb_object_v1(a.generation_evidence)->>'recommendation_id',''))
      cross join lateral (select coalesce(
        g.e->>'personal_founder_perspective_verified'='true'
        or g.e->>'personal_founder_perspective_policy'='personal-linkedin-trusted-advisor-perspective-v1'
        or g.e->>'source_kind'='verified_founder_perspective'
        or source.evidence->>'personal_founder_perspective_verified'='true'
        or source.evidence->>'personal_founder_perspective_policy'='personal-linkedin-trusted-advisor-perspective-v1',false) founder_mode) mode
      where a.run_date=new.publication_date
        and a.channel='linkedin_personal'
        and a.artifact_type='linkedin_post'
        and a.status not in ('blocked','failed')
        and coalesce((g.e->>'corporate_style')::boolean,false)=false
        and coalesce((g.e->>'corporate_voice')::boolean,false)=false
        and coalesce((g.e->>'company_page_interchangeable')::boolean,false)=false
        and (case when mode.founder_mode then
          new.tenant_id='canonical'
          and (new.status not in ('LIVE_PROVEN','MEASURED','LEARNED')
            or public.powerhouse_jsonb_object_v1(new.evidence)->'provider_truth_verified'='true'::jsonb)
          and (new.status not in ('MEASURED','LEARNED') or new.published_at is not null)
          and source.run_date=a.run_date and source.target_channel='linkedin_personal'
          and source.status in ('suggested','accepted')
          and public.powerhouse_personal_founder_source_v1(a.run_date,g.e)
          and public.powerhouse_personal_founder_source_v1(a.run_date,source.evidence)
          and not exists (
            select 1 from unnest(array[
              'content_id','source_text','source_lineage','source_kind','source_backed','identity_contract','identity_gate_version',
              'personal_founder_perspective_verified','personal_founder_perspective_policy','founder_view_event_verified','founder_view_event_kind',
              'personal_truth_verified','arthur_anchor_verified','first_person_claims_verified','first_person_claims_present',
              'business_topic','personal_life_topic','corporate_voice','company_page_interchangeable','forced_business_moral'
            ]) as keys(k) where g.e->keys.k is distinct from source.evidence->keys.k
          )
          and coalesce(g.e->'sensitive_private_detail','false'::jsonb)=coalesce(source.evidence->'sensitive_private_detail','false'::jsonb)
          and coalesce(g.e->'sensitive_private_approval','false'::jsonb)=coalesce(source.evidence->'sensitive_private_approval','false'::jsonb)
          and coalesce(g.e->'research_claims_present','false'::jsonb)=coalesce(source.evidence->'research_claims_present','false'::jsonb)
          and coalesce(g.e->'research_source_evidence','[]'::jsonb)=coalesce(source.evidence->'research_source_evidence','[]'::jsonb)
        else (
          (
            coalesce((g.e->>'business_topic')::boolean,false)=false
            and public.powerhouse_jsonb_true(g.e,'personal_life_topic') is true
            and (
              (
                public.powerhouse_jsonb_true(g.e,'personal_truth_verified') is true
                and public.powerhouse_jsonb_true(g.e,'arthur_anchor_verified') is true
                and public.powerhouse_jsonb_true(g.e,'first_person_claims_verified') is true
              )
              or
              (
                public.powerhouse_jsonb_true(g.e,'observational_personal_theme_verified') is true
                and public.powerhouse_jsonb_true(g.e,'public_theme_source_verified') is true
                and coalesce((g.e->>'first_person_claims_present')::boolean,true)=false
              )
            )
          )
          or
          (
            public.powerhouse_jsonb_true(g.e,'ai_native_builder_story_verified') is true
            and coalesce(g.e->>'ai_native_builder_policy','')='personal-linkedin-ai-native-builder-v1'
            and public.powerhouse_jsonb_true(g.e,'build_event_verified') is true
            and public.powerhouse_jsonb_true(g.e,'arthur_anchor_verified') is true
            and coalesce((g.e->>'business_topic')::boolean,false)=true
            and coalesce((g.e->>'first_person_claims_present')::boolean,false)=true
            and jsonb_typeof(g.e->'source_lineage')='array'
            and jsonb_array_length(g.e->'source_lineage')>0
          )
        ) end)
    ) into gate_ok;

    if not coalesce(gate_ok,false) then
      raise exception using
        errcode='P0001',
        message='LINKEDIN_PERSONAL_DISPATCH_BLOCKED: no artifact with verified personal truth, verified observational personal-life source, or verified AI-native builder-event lineage';
    end if;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.record_content_publication_state(p_tenant_id text, p_publication_date date, p_channel text, p_status text, p_content_id text DEFAULT NULL::text, p_slug text DEFAULT NULL::text, p_external_id text DEFAULT NULL::text, p_canonical_url text DEFAULT NULL::text, p_evidence jsonb DEFAULT '{}'::jsonb, p_metrics jsonb DEFAULT '{}'::jsonb, p_next_action text DEFAULT NULL::text, p_error text DEFAULT NULL::text)
 RETURNS content_publication_obligations
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_row public.content_publication_obligations%rowtype;
  v_old_rank integer;
  v_new_rank integer;
  v_tenant_id text;
  v_effective_evidence jsonb;
  v_effective_external_id text;
  v_effective_author text;
begin
  v_tenant_id := case when p_tenant_id in ('canonical','bedrijfsgeheugen') then 'canonical' else p_tenant_id end;

  select * into v_row
  from public.content_publication_obligations
  where tenant_id=v_tenant_id
    and publication_date=p_publication_date
    and channel=p_channel
  for update;

  if not found then
    raise exception 'PUBLICATION_OBLIGATION_NOT_FOUND';
  end if;

  v_old_rank:=public.content_publication_state_rank(v_row.status);
  v_new_rank:=public.content_publication_state_rank(p_status);

  if v_new_rank<0 then
    raise exception 'INVALID_PUBLICATION_STATE';
  end if;

  if v_row.status not in ('BLOCKED','FAILED')
     and p_status not in ('BLOCKED','FAILED')
     and v_new_rank<v_old_rank then
    return v_row;
  end if;

  v_effective_external_id:=coalesce(nullif(p_external_id,''),nullif(v_row.external_id,''));

  if p_status in ('LIVE_PROVEN','MEASURED','LEARNED')
     and coalesce(nullif(p_canonical_url,''),v_effective_external_id,nullif(v_row.canonical_url,'')) is null then
    raise exception 'LIVE_PROOF_REQUIRED';
  end if;

  if p_status in ('LIVE_PROVEN','MEASURED','LEARNED')
     and public.powerhouse_jsonb_object_v1(p_evidence)='{}'::jsonb
     and public.powerhouse_jsonb_object_v1(v_row.evidence)='{}'::jsonb then
    raise exception 'LIVE_PROOF_REQUIRED';
  end if;

  v_effective_evidence :=
    public.powerhouse_jsonb_object_v1(v_row.evidence)
    || public.powerhouse_jsonb_object_v1(p_evidence);
  v_effective_author:=coalesce(v_effective_evidence->>'author_urn',v_effective_evidence->>'organization_urn','');

  if p_channel='linkedin_company'
     and p_status in ('LIVE_PROVEN','MEASURED','LEARNED')
     and (
       coalesce(v_effective_external_id,'') !~ '^urn:li:(share|ugcPost):[A-Za-z0-9_-]+$'
       or lower(coalesce(v_effective_evidence->>'provider_truth_verified','false')) <> 'true'
       or lower(coalesce(v_effective_evidence->>'linkedin_company_admin_oauth_proven','false')) <> 'true'
       or lower(coalesce(v_effective_evidence->>'organization_write_scope_verified','false')) <> 'true'
       or lower(coalesce(v_effective_evidence->>'company_oauth_fresh_verified','false')) <> 'true'
       or nullif(v_effective_evidence->>'company_oauth_connection_id','') is null
       or nullif(v_effective_evidence->>'company_oauth_verified_at','') is null
       or v_effective_author <> 'urn:li:organization:18234216'
     ) then
    raise exception 'LINKEDIN_COMPANY_FRESH_ORG_OAUTH_PROOF_REQUIRED';
  end if;

  update public.content_publication_obligations
  set status=p_status,
      content_id=coalesce(nullif(content_id,''),nullif(p_content_id,'')),
      slug=coalesce(nullif(slug,''),nullif(p_slug,'')),
      external_id=coalesce(nullif(p_external_id,''),external_id),
      canonical_url=coalesce(nullif(canonical_url,''),nullif(p_canonical_url,'')),
      evidence=case when public.powerhouse_jsonb_object_v1(p_evidence)='{}'::jsonb then public.powerhouse_jsonb_object_v1(evidence) else public.powerhouse_jsonb_object_v1(evidence)||public.powerhouse_jsonb_object_v1(p_evidence) end,
      metrics=case when public.powerhouse_jsonb_object_v1(p_metrics)='{}'::jsonb then public.powerhouse_jsonb_object_v1(metrics) else public.powerhouse_jsonb_object_v1(metrics)||public.powerhouse_jsonb_object_v1(p_metrics) end,
      next_action=coalesce(p_next_action,next_action),
      last_error=case when p_status in ('BLOCKED','FAILED') then coalesce(p_error,last_error) else null end,
      recovery_attempts=recovery_attempts+case when p_status in ('BLOCKED','FAILED') then 1 else 0 end,
      generated_at=case when p_status in ('GENERATED','APPROVED','DISPATCHED','PUBLISHED','LIVE_PROVEN','MEASURED','LEARNED') then coalesce(generated_at,now()) else generated_at end,
      approved_at=case when p_status in ('APPROVED','DISPATCHED','PUBLISHED','LIVE_PROVEN','MEASURED','LEARNED') then coalesce(approved_at,now()) else approved_at end,
      dispatched_at=case when p_status in ('DISPATCHED','PUBLISHED','LIVE_PROVEN','MEASURED','LEARNED') then coalesce(dispatched_at,now()) else dispatched_at end,
      published_at=case when p_status in ('PUBLISHED','LIVE_PROVEN','MEASURED','LEARNED') then
         case when p_channel='linkedin_personal' then coalesce(
           case when nullif(external_id,'')=v_effective_external_id then published_at end,
           public.powerhouse_linkedin_personal_published_at_v1(p_publication_date,v_effective_external_id,v_effective_evidence))
         else coalesce(published_at,now()) end
       else case when p_channel='linkedin_personal' then
         case when nullif(external_id,'')=v_effective_external_id then published_at end
         else published_at end end,
      live_proven_at=case when p_status in ('LIVE_PROVEN','MEASURED','LEARNED') then coalesce(live_proven_at,now()) else live_proven_at end,
      measured_at=case when p_status in ('MEASURED','LEARNED') then coalesce(measured_at,now()) else measured_at end,
      learned_at=case when p_status='LEARNED' then coalesce(learned_at,now()) else learned_at end,
      updated_at=now()
  where tenant_id=v_tenant_id
    and publication_date=p_publication_date
    and channel=p_channel
  returning * into v_row;

  return v_row;
end;
$function$;

CREATE OR REPLACE FUNCTION public.powerhouse_reconcile_content_outcomes_v1(p_date date DEFAULT ((now() AT TIME ZONE 'Europe/Amsterdam'::text))::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  r record;
  v_ob_channel text;
  v_status text;
  v_updated integer := 0;
  v_blocked integer := 0;
  v_provider_verified integer := 0;
  v_outcome_verified integer := 0;
  v_provider_side_effect boolean;
  v_updated_before_channel integer;
  v_blocked_before_channel integer;
  v_provider_verified_before_channel integer;
  v_isolated_boundaries integer := 0;
  v_boundary_receipts jsonb := '[]'::jsonb;
  v_boundary jsonb;
begin
  perform public.sync_content_publication_obligations(p_date, p_date);

  for r in
    select d.channel, d.state, d.delivery_ref, public.powerhouse_jsonb_object_v1(d.delivery_evidence) evidence
      from public.powerhouse_channel_decisions d
     where d.run_date = p_date
       and d.channel in ('linkedin_personal','linkedin_company','instagram_company')
  loop
    v_updated_before_channel := v_updated;
    v_blocked_before_channel := v_blocked;
    v_provider_verified_before_channel := v_provider_verified;
    -- Keep each original channel transaction independent. Its identity trigger
    -- still decides whether that channel may advance.
    begin
    v_ob_channel := case when r.channel='instagram_company' then 'instagram' else r.channel end;

    v_provider_side_effect :=
      nullif(coalesce(r.delivery_ref,''),'') is not null
      and (
        public.powerhouse_jsonb_true(r.evidence,'provider_create_success')
        or public.powerhouse_jsonb_true(r.evidence,'provider_publication_ack_verified')
        or public.powerhouse_jsonb_true(r.evidence,'provider_truth_verified')
        or public.powerhouse_jsonb_true(r.evidence,'terminal_provider_side_effect')
      );

    -- Provider-write truth is terminal for anti-duplicate purposes.
    -- Later token/readback/ACL/media-proof drift may enrich evidence, but may not
    -- retroactively turn an already-created provider side effect into BLOCKED.
    if v_provider_side_effect then
      update public.content_publication_obligations
         set status = case
               when status in ('LIVE_PROVEN','MEASURED','LEARNED') then status
               else 'PUBLISHED'
             end,
             external_id = coalesce(nullif(r.delivery_ref,''), external_id),
             canonical_url = case
               when r.channel in ('linkedin_personal','linkedin_company')
                    and (
                      coalesce(r.delivery_ref,'') like 'urn:li:share:%'
                      or coalesce(r.delivery_ref,'') like 'urn:li:ugcPost:%'
                    )
                 then 'https://www.linkedin.com/feed/update/' || r.delivery_ref || '/'
               else canonical_url
             end,
             evidence = public.powerhouse_jsonb_object_v1(evidence)
               || r.evidence
               || jsonb_build_object(
                    'reconciler','powerhouse_reconcile_content_outcomes_v1',
                    'provider_publication_ack_verified',true,
                    'terminal_provider_side_effect',true,
                    'republish_forbidden',true,
                    'reconciled_at',now(),
                    'terminality_contract','social-provider-write-terminal-v1'
                  ),
             last_error = null,
             next_action = 'Collect outcome metrics; reconcile this exact provider ID only. Never republish an already-created side effect.',
             published_at = case when r.channel='linkedin_personal' then coalesce(
               case when nullif(external_id,'')=r.delivery_ref then published_at end,
               public.powerhouse_linkedin_personal_published_at_v1(p_date,r.delivery_ref,
                 public.powerhouse_jsonb_object_v1(evidence)||r.evidence))
               else coalesce(published_at, now()) end,
             updated_at = now()
       where tenant_id='canonical'
         and publication_date=p_date
         and channel=v_ob_channel;
      if public.powerhouse_jsonb_true(r.evidence,'provider_truth_verified') then
        v_provider_verified := v_provider_verified + 1;
      end if;
      v_updated := v_updated + 1;
      continue;
    end if;

    if coalesce(r.evidence->>'error','') = 'PROVIDER_RECORD_MISSING'
       or public.powerhouse_jsonb_true(r.evidence,'stale_delivery_ref') then
      update public.content_publication_obligations
         set status='BLOCKED',
             external_id=coalesce(nullif(r.delivery_ref,''),external_id),
             evidence=public.powerhouse_jsonb_object_v1(evidence)
               || r.evidence
               || jsonb_build_object(
                    'reconciler','powerhouse_reconcile_content_outcomes_v1',
                    'provider_truth_verified',false,
                    'reconciled_at',now(),
                    'reconciliation_reason','PROVIDER_RECORD_MISSING'
                  ),
             last_error='PROVIDER_RECORD_MISSING',
             next_action='Provider record ontbreekt; re-enter canonieke loop na truth/idempotency preflight. Geen blinde replacement.',
             updated_at=now()
       where tenant_id='canonical' and publication_date=p_date and channel=v_ob_channel;
      v_blocked := v_blocked + 1;
      v_updated := v_updated + 1;
      continue;
    end if;

    if r.channel='linkedin_personal'
       and r.state in ('content_ready','scheduled','published')
       and not (
         public.powerhouse_jsonb_true(r.evidence,'personal_truth_verified') is true
         or (
           public.powerhouse_jsonb_true(r.evidence,'observational_personal_theme_verified') is true
           and public.powerhouse_jsonb_true(r.evidence,'public_theme_source_verified') is true
           and coalesce((r.evidence->>'first_person_claims_present')::boolean,true) is false
         )
         or (
           public.powerhouse_jsonb_true(r.evidence,'ai_native_builder_story_verified') is true
           and coalesce(r.evidence->>'ai_native_builder_policy','')='personal-linkedin-ai-native-builder-v1'
           and public.powerhouse_jsonb_true(r.evidence,'build_event_verified') is true
           and public.powerhouse_jsonb_true(r.evidence,'arthur_anchor_verified') is true
           and coalesce((r.evidence->>'business_topic')::boolean,false) is true
         )
         or (
           -- The original publisher and editor place verified founder provenance in
           -- identity_gate_evidence; never infer provider publication from this check.
           -- Keep the existing source and provider gates unchanged.
           public.powerhouse_jsonb_true(public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence'),'ai_native_builder_story_verified') is true
           and coalesce(public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence')->>'ai_native_builder_policy','')='personal-linkedin-ai-native-builder-v1'
           and public.powerhouse_jsonb_true(public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence'),'build_event_verified') is true
           and public.powerhouse_jsonb_true(public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence'),'arthur_anchor_verified') is true
           and public.powerhouse_jsonb_true(public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence'),'source_backed') is true
           and public.powerhouse_jsonb_true(public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence'),'business_topic') is true
           and coalesce((public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence')->>'corporate_voice')::boolean,true) is false
           and coalesce((public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence')->>'company_page_interchangeable')::boolean,true) is false
           and coalesce((public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence')->>'forced_business_moral')::boolean,true) is false
           and coalesce(public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence')->>'identity_contract','')='arthur-personal-linkedin-identity-v4'
           and coalesce(public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence')->>'identity_gate_version','')='channel-identity-hard-gate-v3'
           and nullif(public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence')->>'content_id','') is not null
           and case when jsonb_typeof(public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence')->'source_lineage')='array'
             then jsonb_array_length(public.powerhouse_jsonb_object_v1(r.evidence->'identity_gate_evidence')->'source_lineage')>0
             else false end
         )
       ) then
      update public.content_publication_obligations
         set status='BLOCKED',
             evidence=public.powerhouse_jsonb_object_v1(evidence)
               || jsonb_build_object(
                    'reconciler','powerhouse_reconcile_content_outcomes_v1',
                    'personal_truth_verified',false,
                    'reconciled_at',now()
                  ),
             last_error='PERSONAL_SOURCE_UNVERIFIED',
             next_action='Persoonlijk LinkedIn blijft fail-closed tot geverifieerde persoonlijke waarheid, geverifieerde brongebonden observatie-evidence of geverifieerde AI-native builder-event lineage bestaat.',
             updated_at=now()
       where tenant_id='canonical' and publication_date=p_date and channel=v_ob_channel;
      v_blocked := v_blocked + 1;
      v_updated := v_updated + 1;
      continue;
    end if;

    if public.powerhouse_jsonb_true(r.evidence,'provider_truth_verified') is true then
      v_provider_verified := v_provider_verified + 1;
      if r.state='published' then
        v_status := 'PUBLISHED';
      elsif r.state='scheduled' then
        v_status := 'DISPATCHED';
      else
        v_status := null;
      end if;

      if v_status is not null then
        update public.content_publication_obligations
           set status=v_status,
               external_id=coalesce(nullif(r.delivery_ref,''),external_id),
               evidence=public.powerhouse_jsonb_object_v1(evidence)
                 || r.evidence
                 || jsonb_build_object(
                      'reconciler','powerhouse_reconcile_content_outcomes_v1',
                      'provider_truth_verified',true,
                      'reconciled_at',now()
                    ),
               last_error=null,
               updated_at=now()
         where tenant_id='canonical'
           and publication_date=p_date
           and channel=v_ob_channel
           and status not in ('LIVE_PROVEN','MEASURED','LEARNED');
        v_updated := v_updated + 1;
      end if;
    end if;
    exception when SQLSTATE 'P0001' then
      -- This exact existing identity denial remains unresolved. It must not
      -- roll back verified evidence belonging to a different original owner.
      -- Unknown exceptions, including other authorization failures, propagate.
      if r.channel is distinct from 'linkedin_personal'
         or SQLERRM <> 'LINKEDIN_PERSONAL_DISPATCH_BLOCKED: no artifact with verified personal truth, verified observational personal-life source, or verified AI-native builder-event lineage' then
        raise;
      end if;
      -- PostgreSQL rolls back row writes, but retains PL/pgSQL variable values.
      -- Discard counters from the rejected channel along with its writes.
      v_updated := v_updated_before_channel;
      v_blocked := v_blocked_before_channel;
      v_provider_verified := v_provider_verified_before_channel;
      v_isolated_boundaries := v_isolated_boundaries + 1;
      v_boundary := jsonb_build_object(
        'channel',r.channel,
        'publication_date',p_date,
        'original_owner','original Powerhouse social publisher',
        'sqlstate',SQLSTATE,
        'reason',SQLERRM,
        'status','BLOCKED_ORIGINAL_IDENTITY_PROOF_REQUIRED',
        'provider_id',r.delivery_ref,
        'provider_side_effect_detected',coalesce(v_provider_side_effect,false),
        'provider_truth_verified',false,
        'republish_forbidden',coalesce(v_provider_side_effect,false),
        'original_obligation_unchanged',true,
        'guard_unchanged',true,
        'isolated',true);
      v_boundary_receipts := v_boundary_receipts || jsonb_build_array(v_boundary);
      insert into public.bg_gezondheid(
        gemeten_op,onderdeel,soort,status,detail,gegevens)
      values (
        now(),'powerhouse-content-closed-loop-tick','reconciliation','fout',
        SQLERRM,
        v_boundary || jsonb_build_object(
          'run_date',p_date,
          'stage','reconcile_original_channel',
          'reconciler','powerhouse_reconcile_content_outcomes_v1'));
    end;
  end loop;

  update public.content_publication_obligations
     set status='BLOCKED',
         evidence=public.powerhouse_jsonb_object_v1(evidence)
           || jsonb_build_object(
                'reconciler','powerhouse_reconcile_content_outcomes_v1',
                'provider_truth_verified',public.powerhouse_jsonb_true(public.powerhouse_jsonb_object_v1(evidence),'provider_truth_verified'),
                'reconciled_at',now(),
                'reconciliation_reason','EXACT_FINAL_MEDIA_PROOF_REQUIRED'
              ),
         last_error='EXACT_FINAL_MEDIA_PROOF_REQUIRED',
         next_action='Bewijs immutable exact-final-media digest/frames + Mira PASS vóór een toekomstige provider write.',
         updated_at=now()
   where tenant_id='canonical'
     and publication_date=p_date
     and channel='instagram'
     and coalesce(public.powerhouse_jsonb_object_v1(evidence)->>'provider_status','')='sent'
     and not (
       public.powerhouse_jsonb_true(public.powerhouse_jsonb_object_v1(evidence),'exact_final_media_proven') is true
       and nullif(public.powerhouse_jsonb_object_v1(evidence)->>'final_media_sha256','') is not null
       and coalesce(public.powerhouse_jsonb_object_v1(evidence)->>'mira_gate_result','')='PASS'
     )
     and not (
       nullif(external_id,'') is not null
       and (
         public.powerhouse_jsonb_true(public.powerhouse_jsonb_object_v1(evidence),'provider_create_success')
         or public.powerhouse_jsonb_true(public.powerhouse_jsonb_object_v1(evidence),'provider_publication_ack_verified')
         or public.powerhouse_jsonb_true(public.powerhouse_jsonb_object_v1(evidence),'provider_truth_verified')
         or public.powerhouse_jsonb_true(public.powerhouse_jsonb_object_v1(evidence),'terminal_provider_side_effect')
       )
     )
     and status not in ('LIVE_PROVEN','MEASURED','LEARNED');
  get diagnostics v_blocked = row_count;

  update public.content_publication_obligations o
     set status = case when o.status='PLANNED' then 'GENERATED' else o.status end,
         evidence=coalesce(o.evidence,'{}'::jsonb)
           || jsonb_build_object(
                'reconciler','powerhouse_reconcile_content_outcomes_v1',
                'artifact_truth_verified',true,
                'reconciled_at',now()
              ),
         next_action=case
           when o.status='PLANNED' then 'Canonical blog artifact gereed; continue via approved central queue → BG169 → public proof.'
           else o.next_action
         end,
         updated_at=now()
   where o.tenant_id='canonical'
     and o.publication_date=p_date
     and o.channel='blog'
     and exists (
       select 1
       from public.powerhouse_content_artifacts a
       join public.powerhouse_channel_decisions d
         on d.run_date=a.run_date and d.channel=a.channel
       where a.run_date=p_date
         and a.channel='blog'
         and a.status='content_ready'
         and d.decision='publish'
         and d.state='content_ready'
     )
     and o.status not in ('PUBLISHED','LIVE_PROVEN','MEASURED','LEARNED','SKIPPED');

  select
    count(*) filter (where status in ('LIVE_PROVEN','MEASURED','LEARNED','SKIPPED')),
    count(*) filter (where status in ('BLOCKED','FAILED'))
    into v_outcome_verified, v_blocked
    from public.content_publication_obligations
   where tenant_id='canonical'
     and publication_date=p_date
     and channel in ('linkedin_personal','linkedin_company','instagram','blog');

  return jsonb_build_object(
    'ok',v_blocked=0 and v_isolated_boundaries=0,
    'isolated_channel_boundary_count',v_isolated_boundaries,
    'isolated_channel_boundaries',v_boundary_receipts,
    'publication_date',p_date,
    'updated',v_updated,
    'provider_truth_verified_count',v_provider_verified,
    'outcome_verified_count',v_outcome_verified,
    'blocked_count',v_blocked,
    'truth_contract','GREEN MEANS OUTCOME VERIFIED',
    'provider_side_effect_contract','social-provider-write-terminal-v1',
    'missing_provider_fingerprint','PROVIDER_RECORD_MISSING'
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.reconcile_social_post_publication_obligation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_date date;
  v_channel text;
  v_status text;
  v_evidence jsonb;
  v_ob_evidence jsonb;
  v_company_live_proof boolean := false;
begin
  if new.published_at is null then
    return new;
  end if;

  v_date := (new.published_at at time zone 'Europe/Amsterdam')::date;
  v_channel := case
    when new.channel_kind in ('linkedin_personal','linkedin_company','instagram') then new.channel_kind
    when lower(coalesce(new.platform,'')) = 'instagram' then 'instagram'
    else null
  end;
  if v_channel is null then
    return new;
  end if;

  select o.status, public.powerhouse_jsonb_object_v1(o.evidence)
    into v_status, v_ob_evidence
  from public.content_publication_obligations o
  where o.tenant_id = new.tenant_id
    and o.publication_date = v_date
    and o.channel = v_channel;

  if v_status is null then
    return new;
  end if;

  if v_channel in ('linkedin_personal','instagram') then
    update public.content_publication_obligations
       set external_id = coalesce(nullif(new.external_post_id,''), external_id),
           published_at = case when v_channel='linkedin_personal' then coalesce(
             case when nullif(external_id,'')=coalesce(nullif(new.external_post_id,''),external_id) then published_at end,
             public.powerhouse_linkedin_personal_published_at_v1(v_date,
               coalesce(nullif(new.external_post_id,''),external_id),public.powerhouse_jsonb_object_v1(evidence)))
             else coalesce(published_at, new.published_at) end,
           evidence = public.powerhouse_jsonb_object_v1(evidence) || jsonb_build_object(
             'transport_only',true,
             'identity_guard_required',true,
             'transport_source','social_posts',
             'transport_post_id',new.post_id,
             'transport_external_post_id',new.external_post_id,
             'transport_observed_at',now()
           ),
           updated_at = now()
     where tenant_id = new.tenant_id
       and publication_date = v_date
       and channel = v_channel;
    return new;
  end if;

  if v_channel='linkedin_company' then
    v_company_live_proof :=
      public.powerhouse_jsonb_true(v_ob_evidence,'provider_truth_verified')
      and public.powerhouse_jsonb_true(v_ob_evidence,'linkedin_company_admin_oauth_proven')
      and public.powerhouse_jsonb_true(v_ob_evidence,'organization_write_scope_verified')
      and public.powerhouse_jsonb_true(v_ob_evidence,'company_oauth_fresh_verified')
      and nullif(v_ob_evidence->>'company_oauth_connection_id','') is not null
      and nullif(v_ob_evidence->>'company_oauth_verified_at','') is not null
      and coalesce(v_ob_evidence->>'author_urn',v_ob_evidence->>'organization_urn','')='urn:li:organization:18234216';

    if not v_company_live_proof then
      update public.content_publication_obligations
         set external_id = coalesce(nullif(new.external_post_id,''), external_id),
             published_at = coalesce(published_at, new.published_at),
             evidence = public.powerhouse_jsonb_object_v1(evidence) || jsonb_build_object(
               'transport_only',true,
               'transport_source','social_posts',
               'transport_post_id',new.post_id,
               'transport_external_post_id',new.external_post_id,
               'transport_observed_at',now(),
               'linkedin_company_live_proof_guard','BLOCKED_PENDING_ORG_OAUTH_AND_EXACT_READBACK'
             ),
             updated_at = now()
       where tenant_id = new.tenant_id
         and publication_date = v_date
         and channel = v_channel;
      return new;
    end if;
  end if;

  if public.content_publication_state_rank(v_status) >= public.content_publication_state_rank('LIVE_PROVEN') then
    update public.content_publication_obligations
       set external_id = coalesce(nullif(new.external_post_id,''), external_id),
           published_at = coalesce(published_at, new.published_at),
           updated_at = now()
     where tenant_id = new.tenant_id
       and publication_date = v_date
       and channel = v_channel;
    return new;
  end if;

  v_evidence := jsonb_build_object(
    'source','social_posts',
    'post_id',new.post_id,
    'external_post_id',new.external_post_id,
    'channel_id',new.channel_id,
    'channel_name',new.channel_name,
    'channel_kind',v_channel,
    'published_at',new.published_at,
    'linkedin_company_live_proof_guard','PASSED'
  );

  perform public.record_content_publication_state(
    new.tenant_id,
    v_date,
    v_channel,
    'LIVE_PROVEN',
    new.post_id,
    null,
    coalesce(new.external_post_id,new.post_id),
    null,
    v_evidence,
    '{}'::jsonb,
    'Meet prestaties en schrijf outcome/learning terug.',
    null
  );

  update public.content_publication_obligations
     set published_at = coalesce(published_at, new.published_at),
         updated_at = now()
   where tenant_id = new.tenant_id
     and publication_date = v_date
     and channel = v_channel;

  return new;
end;
$function$;

REVOKE ALL ON FUNCTION public.powerhouse_personal_founder_source_v1(date,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_personal_founder_source_v1(date,jsonb) TO service_role;
REVOKE ALL ON FUNCTION public.powerhouse_linkedin_personal_published_at_v1(date,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_linkedin_personal_published_at_v1(date,text,jsonb) TO service_role;
REVOKE ALL ON FUNCTION public.record_content_publication_state(text,date,text,text,text,text,text,text,jsonb,jsonb,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_content_publication_state(text,date,text,text,text,text,text,text,jsonb,jsonb,text,text) TO service_role;
REVOKE ALL ON FUNCTION public.powerhouse_reconcile_content_outcomes_v1(date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_reconcile_content_outcomes_v1(date) TO service_role;
REVOKE ALL ON FUNCTION public.reconcile_social_post_publication_obligation() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_social_post_publication_obligation() TO service_role;

COMMIT;
