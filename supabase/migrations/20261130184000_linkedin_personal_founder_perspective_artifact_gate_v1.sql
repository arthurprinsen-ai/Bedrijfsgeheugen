-- The founder-perspective source class (23 November) was added to the materializer and the
-- pre-publish gate but not to the artifact trigger, so every such post stayed content_ready and
-- the hourly full-cycle proof failed. Adds one acceptance path that also requires the recorded
-- independent review of the exact text. Existing paths are unchanged. No data change.

CREATE OR REPLACE FUNCTION public.enforce_linkedin_personal_artifact_identity_gate_v3()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  e jsonb;
  truth_ok boolean;
  observational_ok boolean;
  builder_ok boolean;
  perspective_ok boolean;
begin
  -- Preserve the original identity gate and decode only losslessly serialized JSON objects.
  if new.channel='linkedin_personal' and jsonb_typeof(new.generation_evidence)='string'
     and pg_input_is_valid(new.generation_evidence#>>'{}','jsonb') then
    if jsonb_typeof((new.generation_evidence#>>'{}')::jsonb)='object' then
      new.generation_evidence := (new.generation_evidence#>>'{}')::jsonb;
    end if;
  end if;
  if new.channel='linkedin_personal'
     and new.status in ('scheduled','published','measured','learned') then
    e := case
      when jsonb_typeof(public.powerhouse_jsonb_object_v1(new.generation_evidence)->'identity_gate_evidence')='object'
        then public.powerhouse_jsonb_object_v1(new.generation_evidence)->'identity_gate_evidence'
      else public.powerhouse_jsonb_object_v1(new.generation_evidence)
    end;

    truth_ok :=
      public.powerhouse_jsonb_true(e,'personal_truth_verified') is true
      and public.powerhouse_jsonb_true(e,'arthur_anchor_verified') is true
      and public.powerhouse_jsonb_true(e,'first_person_claims_verified') is true
      and public.powerhouse_jsonb_true(e,'concrete_personal_anchor') is true
      and coalesce(e->>'identity_gate_result','PASS')='PASS';

    observational_ok :=
      public.powerhouse_jsonb_true(e,'observational_personal_theme_verified') is true
      and public.powerhouse_jsonb_true(e,'public_theme_source_verified') is true
      and coalesce((e->>'first_person_claims_present')::boolean,true)=false
      and public.powerhouse_jsonb_true(e,'personal_life_topic') is true
      and coalesce((e->>'business_topic')::boolean,false)=false;

    builder_ok :=
      public.powerhouse_jsonb_true(e,'ai_native_builder_story_verified') is true
      and coalesce(e->>'ai_native_builder_policy','')='personal-linkedin-ai-native-builder-v1'
      and public.powerhouse_jsonb_true(e,'build_event_verified') is true
      and public.powerhouse_jsonb_true(e,'arthur_anchor_verified') is true
      and coalesce((e->>'business_topic')::boolean,false)=true
      and coalesce((e->>'first_person_claims_present')::boolean,false)=true
      and jsonb_typeof(e->'source_lineage')='array'
      and jsonb_array_length(e->'source_lineage')>0;

    -- Trusted-advisor perspective (policy of 23 November): the owner's own stated view.
    -- Source flags alone never pass; the original publisher's independent final review
    -- must be recorded for exactly this text.
    perspective_ok :=
      public.powerhouse_jsonb_true(e,'personal_founder_perspective_verified') is true
      and coalesce(e->>'personal_founder_perspective_policy','')='personal-linkedin-trusted-advisor-perspective-v1'
      and public.powerhouse_jsonb_true(e,'founder_view_event_verified') is true
      and coalesce(e->>'founder_view_event_kind','') in
        ('direct_user_stated_opinion','direct_user_stated_design_preference','direct_user_approved_research_synthesis')
      and public.powerhouse_jsonb_true(e,'source_backed') is true
      and public.powerhouse_jsonb_true(e,'personal_truth_verified') is true
      and public.powerhouse_jsonb_true(e,'arthur_anchor_verified') is true
      and public.powerhouse_jsonb_true(e,'first_person_claims_verified') is true
      and coalesce(e->>'source_kind','') in ('verified_personal_source','verified_founder_perspective')
      and length(btrim(coalesce(e->>'source_text','')))>=70
      and coalesce(e->>'sensitive_private_detail','false')<>'true'
      and coalesce(e->>'research_claims_present','false')<>'true'
      and coalesce(e->>'forced_business_moral','false')<>'true'
      and exists (
        select 1 from jsonb_array_elements_text(
          case when jsonb_typeof(e->'source_lineage')='array' then e->'source_lineage' else '[]'::jsonb end
        ) as line(ref)
        where line.ref ~* '^(current-chat:user-fact|chat-history:user-fact|user-submitted-personal|user-verified-personal|user-authored-personal)'
      )
      and exists (
        select 1 from public.powerhouse_channel_decisions d
        where d.run_date=new.run_date and d.channel=new.channel
          and d.delivery_evidence->>'independent_final_review_verified'='true'
          and d.delivery_evidence->>'review_status'='200'
          and d.delivery_evidence->>'pre_publish_gate'='passed'
          and d.delivery_evidence->>'reviewed_text_hash'=encode(sha256(convert_to(new.body,'UTF8')),'hex')
      );

    if coalesce((e->>'corporate_style')::boolean,false)=true
       or coalesce((e->>'corporate_voice')::boolean,false)=true
       or coalesce((e->>'company_page_interchangeable')::boolean,false)=true
       or not (truth_ok or observational_ok or builder_ok or coalesce(perspective_ok,false)) then
      raise exception using
        errcode='P0001',
        message='LINKEDIN_PERSONAL_IDENTITY_GATE_BLOCKED: verified personal truth, verified observational personal-life source, verified AI-native builder-event lineage, or reviewed founder perspective required before scheduling/publishing';
    end if;
  end if;
  return new;
end;
$function$
;
