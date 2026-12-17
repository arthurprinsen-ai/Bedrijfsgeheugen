-- Personal LinkedIn: the verified external-source class (owner decision 16 Dec 2026)
-- could be produced but never scheduled or dispatched, because both publication
-- identity triggers did not know it. Adds one strict branch to each trigger. The
-- independent final review of the exact published text stays mandatory, and the
-- other classes are unchanged. Patches the live definitions and fails loudly if an
-- anchor is missing.

create or replace function public.powerhouse_personal_external_source_v1(e jsonb)
returns boolean language sql immutable set search_path = public as $fn$
  select coalesce(
    e->>'personal_external_perspective_verified' = 'true'
    and e->>'personal_external_perspective_policy' = 'personal-linkedin-external-source-perspective-v1'
    and e->>'own_experience_claims_allowed' = 'false'
    and e->>'source_kind' = 'verified_external_source'
    and e->>'source_backed' = 'true'
    and e->>'business_topic' = 'true'
    and e->>'personal_life_topic' = 'false'
    and e->>'forced_business_moral' = 'false'
    and coalesce(e->>'corporate_voice','false') = 'false'
    and coalesce(e->>'company_page_interchangeable','false') = 'false'
    and coalesce(e->>'sensitive_private_detail','false') <> 'true'
    and e->>'external_source_url' ~* '^https://[^[:space:]]+'
    and coalesce(e->>'external_source_checked_at','') <> ''
    and length(btrim(e->>'source_text')) >= 240
    and jsonb_typeof(e->'source_lineage') = 'array'
    and e->'source_lineage' ? 'user-standing-decision:2026-12-16:personal-friction-external-sources'
  , false)
$fn$;

do $patch$
declare
  d text;
begin
  -- Artifact trigger.
  d := pg_get_functiondef('public.enforce_linkedin_personal_artifact_identity_gate_v3()'::regprocedure);
  if position('external_ok' in d) = 0 then
    d := replace(d, 'perspective_ok boolean;', E'perspective_ok boolean;\n  external_ok boolean;');
    d := replace(d, 'if coalesce((e->>''corporate_style'')::boolean,false)=true', $new$external_ok :=
      public.powerhouse_personal_external_source_v1(e)
      and exists (
        select 1 from public.powerhouse_channel_decisions d
        where d.run_date=new.run_date and d.channel=new.channel
          and d.delivery_evidence->>'independent_final_review_verified'='true'
          and d.delivery_evidence->>'review_status'='200'
          and d.delivery_evidence->>'pre_publish_gate'='passed'
          and d.delivery_evidence->>'reviewed_text_hash'=encode(sha256(convert_to(new.body,'UTF8')),'hex')
      );

    if coalesce((e->>'corporate_style')::boolean,false)=true$new$);
    d := replace(d, 'or coalesce(perspective_ok,false)) then', 'or coalesce(perspective_ok,false) or coalesce(external_ok,false)) then');
    if position('external_ok boolean;' in d) = 0 or position('external_ok :=' in d) = 0
       or position('coalesce(external_ok,false)) then' in d) = 0 then
      raise exception 'PERSONAL_EXTERNAL_ARTIFACT_GATE_ANCHOR_MISSING';
    end if;
    execute d;
  end if;

  -- Obligation trigger.
  d := pg_get_functiondef('public.enforce_linkedin_personal_obligation_identity_gate_v3()'::regprocedure);
  if position('external_mode' in d) = 0 then
    d := replace(d, '''personal-linkedin-trusted-advisor-perspective-v1'',false) founder_mode) mode',
      $new$'personal-linkedin-trusted-advisor-perspective-v1',false) founder_mode,
        coalesce(g.e->>'personal_external_perspective_verified'='true'
          or source.evidence->>'personal_external_perspective_verified'='true',false) external_mode) mode$new$);
    d := replace(d, 'and (case when mode.founder_mode then', $new$and (case when mode.external_mode then
          new.tenant_id='canonical'
          and (new.status not in ('LIVE_PROVEN','MEASURED','LEARNED')
            or public.powerhouse_jsonb_object_v1(new.evidence)->'provider_truth_verified'='true'::jsonb)
          and source.run_date=a.run_date and source.target_channel='linkedin_personal'
          and source.status in ('suggested','accepted')
          and public.powerhouse_personal_external_source_v1(g.e)
          and public.powerhouse_personal_external_source_v1(source.evidence)
          and g.e->'source_text' is not distinct from source.evidence->'source_text'
          and g.e->'source_lineage' is not distinct from source.evidence->'source_lineage'
          and g.e->'external_source_url' is not distinct from source.evidence->'external_source_url'
          and d.delivery_evidence->>'independent_final_review_verified'='true'
          and d.delivery_evidence->>'reviewed_text_hash'=encode(sha256(convert_to(a.body,'UTF8')),'hex')
        when mode.founder_mode then$new$);
    if position('external_mode) mode' in d) = 0 or position('case when mode.external_mode then' in d) = 0 then
      raise exception 'PERSONAL_EXTERNAL_OBLIGATION_GATE_ANCHOR_MISSING';
    end if;
    execute d;
  end if;
end
$patch$;
