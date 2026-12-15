-- Bind documents to the existing independently reviewed copy, source, and one-use publication capability.
-- Existing image and Instagram authority remain in the original issue/consume functions.

CREATE OR REPLACE FUNCTION public.powerhouse_linkedin_document_binding_v1(
  p_run_date date, p_channel text, p_channel_id text, p_text_hash text, p_media_hash text,
  p_generation_evidence jsonb, p_delivery_evidence jsonb
) RETURNS boolean
LANGUAGE sql STABLE SET search_path TO ''
AS $function$
  SELECT coalesce(
    p_channel IN ('linkedin_personal','linkedin_company')
    AND p_run_date IS NOT NULL
    AND p_channel_id = CASE p_channel
      WHEN 'linkedin_personal' THEN '6a70381699afb44349f0fb35'
      WHEN 'linkedin_company' THEN '6a70381699afb44349f0fb36' END
    AND p_text_hash ~ '^[0-9a-f]{64}$'
    AND p_media_hash ~ '^[0-9a-f]{64}$'
    AND p_delivery_evidence->>'pre_publish_gate' = 'passed'
    AND p_delivery_evidence->'independent_final_review_verified' = 'true'::jsonb
    AND p_delivery_evidence->>'reviewed_text_hash' = p_text_hash
    AND p_generation_evidence->'final_copy_approved' = 'true'::jsonb
    AND NOT (p_generation_evidence ? 'linkedin_image_manifest'
      OR p_generation_evidence ? 'linkedin_image_preparation_intent')
    AND jsonb_typeof(p_generation_evidence->'linkedin_document_manifest') = 'object'
    AND p_delivery_evidence->'linkedin_document_review'->>'contract' = 'LINKEDIN-INDEPENDENT-DOCUMENT-REVIEW-v1'
    AND p_delivery_evidence->'linkedin_document_review'->'approved' = 'true'::jsonb
    AND p_delivery_evidence->'linkedin_document_review'->'exact_file_bytes_verified' = 'true'::jsonb
    AND p_delivery_evidence->'linkedin_document_review'->'rendered_from_approved_copy' = 'true'::jsonb
    AND p_delivery_evidence->'linkedin_document_review'->'approved_manifest' = p_generation_evidence->'linkedin_document_manifest'
    AND p_generation_evidence->'linkedin_document_manifest' @> jsonb_build_object(
      'contract','LINKEDIN-DOCUMENT-MANIFEST-v1',
      'run_date',p_run_date::text,'channel',p_channel,'channel_id',p_channel_id,
      'final_text_hash',p_text_hash,'final_media_sha256',p_media_hash,
      'mime_type','application/pdf','template_version','LINKEDIN-APPROVED-COPY-PDF-v1')
    AND p_generation_evidence->'linkedin_document_manifest'->>'provider_document_urn' ~ '^urn:li:document:[A-Za-z0-9_-]+$'
    AND CASE p_channel
      WHEN 'linkedin_personal' THEN p_generation_evidence->'linkedin_document_manifest'->>'author_urn' ~ '^urn:li:person:[A-Za-z0-9_-]+$'
      WHEN 'linkedin_company' THEN p_generation_evidence->'linkedin_document_manifest'->>'author_urn' = 'urn:li:organization:18234216' END
    AND jsonb_typeof(p_generation_evidence->'linkedin_document_manifest'->'title') = 'string'
    AND nullif(trim(p_generation_evidence->'linkedin_document_manifest'->>'title'),'') IS NOT NULL
    AND length(p_generation_evidence->'linkedin_document_manifest'->>'title') BETWEEN 1 AND 200
    AND jsonb_typeof(p_generation_evidence->'linkedin_document_manifest'->'page_count') = 'number'
    AND p_generation_evidence->'linkedin_document_manifest'->>'page_count' ~ '^([2-9]|1[0-2])$'
    AND jsonb_typeof(p_generation_evidence->'linkedin_document_manifest'->'source_id') = 'string'
    AND nullif(trim(p_generation_evidence->'linkedin_document_manifest'->>'source_id'),'') IS NOT NULL
    AND jsonb_typeof(p_generation_evidence->'linkedin_document_manifest'->'source_revision') = 'string'
    AND p_generation_evidence->'linkedin_document_manifest'->>'source_revision' ~ '^[0-9a-f]{64}$'
    AND p_generation_evidence->'original_editorial_strategy' @> jsonb_build_object(
      'contract','ORIGINAL_LINKEDIN_EDITORIAL_DECISION-v1',
      'sourceId',p_generation_evidence->'linkedin_document_manifest'->>'source_id',
      'sourceRevision',p_generation_evidence->'linkedin_document_manifest'->>'source_revision',
      'channel',p_channel,'runDate',p_run_date::text,'draft_body_sha256',p_text_hash,
      'selection',jsonb_build_object('format','carrousel'))
    AND p_generation_evidence->'linkedin_document_preparation_intent' @> jsonb_build_object(
      'contract','LINKEDIN-APPROVED-COPY-DOCUMENT-INTENT-v1',
      'run_date',p_run_date::text,'channel',p_channel,
      'source_id',p_generation_evidence->'linkedin_document_manifest'->>'source_id',
      'source_revision',p_generation_evidence->'linkedin_document_manifest'->>'source_revision',
      'final_text_hash',p_text_hash,'template_version','LINKEDIN-APPROVED-COPY-PDF-v1',
      'editorial_format','carrousel'),
    false
  );
$function$;

CREATE OR REPLACE FUNCTION public.powerhouse_issue_social_publish_capability_v1(p_run_date date, p_channel text, p_channel_id text, p_final_text_hash text, p_final_media_sha256 text, p_policy_version text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_decision record; v_artifact record; v_proof jsonb; v_visual jsonb;
  v_token text; v_token_hash text; v_id uuid; v_content_id text; v_obligation_id text;
  v_expected_channel_id text; v_media_type text;
begin
  v_expected_channel_id:=case p_channel
    when 'linkedin_personal' then '6a70381699afb44349f0fb35'
    when 'linkedin_company' then '6a70381699afb44349f0fb36'
    when 'instagram_company' then '6a70384d99afb44349f0fba9'
    else null end;
  if v_expected_channel_id is null or p_channel_id<>v_expected_channel_id then
    return jsonb_build_object('authorized',false,'reason','CHANNEL_IDENTITY_MISMATCH');
  end if;
  select state,decision,delivery_evidence into v_decision
  from public.powerhouse_channel_decisions where run_date=p_run_date and channel=p_channel limit 1;
  if v_decision is null or v_decision.decision<>'publish' or v_decision.state<>'dispatching' then
    return jsonb_build_object('authorized',false,'reason','CANONICAL_DISPATCHING_STATE_REQUIRED');
  end if;
  if coalesce(v_decision.delivery_evidence->>'pre_publish_gate','')<>'passed'
     or coalesce(v_decision.delivery_evidence->>'final_text_hash','')<>p_final_text_hash then
    return jsonb_build_object('authorized',false,'reason','PRE_PUBLISH_GATE_PROOF_REQUIRED');
  end if;
  select body,generation_evidence into v_artifact
  from public.powerhouse_content_artifacts where run_date=p_run_date and channel=p_channel limit 1;
  if v_artifact is null or encode(extensions.digest(trim(coalesce(v_artifact.body,'')),'sha256'),'hex')<>p_final_text_hash then
    return jsonb_build_object('authorized',false,'reason','FINAL_TEXT_HASH_MISMATCH');
  end if;
  v_content_id:=coalesce(nullif(v_artifact.generation_evidence->>'content_id',''),p_run_date::text||'|'||p_channel);
  v_obligation_id:=p_run_date::text||'|'||p_channel||'|publish';
  if p_channel='instagram_company' then
    if p_policy_version not like '%instagram-mira-reel-only-v3%' then
      return jsonb_build_object('authorized',false,'reason','INSTAGRAM_POLICY_VERSION_REQUIRED');
    end if;
    v_proof:=coalesce(v_artifact.generation_evidence->'instagram_media_proof','{}'::jsonb);
    v_visual:=coalesce(v_proof->'instagram_visual','{}'::jsonb);
    v_media_type:=lower(coalesce(v_proof->>'media_type',''));
    if v_media_type <> 'reel'
      or coalesce((v_proof->>'exact_final_media_proven')::boolean,false) is not true
      or coalesce(v_proof->>'final_media_sha256','')='' or v_proof->>'final_media_sha256'<>p_final_media_sha256
      or coalesce(v_proof->>'mira_gate_result','')<>'PASS'
      or lower(coalesce(v_proof->>'media_provider',v_proof->>'media_source',''))<>'openart'
      or coalesce((v_visual->>'verified')::boolean,false) is not true
      or coalesce((v_visual->>'semantic_verified')::boolean,false) is not true
      or lower(coalesce(v_visual->>'evidence_method',''))<>'vision'
      or coalesce((v_visual->>'mira_present')::boolean,false) is not true
      or coalesce((v_visual->>'mira_central_subject')::boolean,false) is not true
      or coalesce((v_visual->>'daily_life_scene')::boolean,false) is not true
      or coalesce((v_visual->>'text_dominant')::boolean,true) is not false
      or coalesce((v_visual->>'brand_template_dominant')::boolean,true) is not false
      or coalesce(v_visual->>'identity_class','')<>'mira_daily_life'
      or (v_media_type='reel' and (coalesce((v_visual->>'width')::int,0)<>1080 or coalesce((v_visual->>'height')::int,0)<>1920))
    then
      return jsonb_build_object('authorized',false,'reason','EXACT_FINAL_MIRA_REEL_PROOF_REQUIRED');
    end if;
  elsif p_channel in ('linkedin_personal','linkedin_company')
    and (v_artifact.generation_evidence ? 'linkedin_document_manifest'
      or v_artifact.generation_evidence ? 'linkedin_document_preparation_intent') then
    if not public.powerhouse_linkedin_document_binding_v1(
      p_run_date,p_channel,p_channel_id,p_final_text_hash,p_final_media_sha256,
      v_artifact.generation_evidence,v_decision.delivery_evidence
    ) then
      return jsonb_build_object('authorized',false,'reason','LINKEDIN_EXACT_DOCUMENT_REVIEW_REQUIRED');
    end if;
  elsif coalesce(p_final_media_sha256,'')<>'' then
    if not public.powerhouse_linkedin_single_image_binding_v1(
      p_run_date,p_channel,p_channel_id,p_final_text_hash,p_final_media_sha256,
      v_artifact.generation_evidence,v_decision.delivery_evidence
    ) then
      return jsonb_build_object('authorized',false,'reason','LINKEDIN_EXACT_IMAGE_REVIEW_REQUIRED');
    end if;
  end if;

  update public.powerhouse_social_publish_capabilities_v1
  set revoked_at=now(),
      evidence=coalesce(evidence,'{}'::jsonb)||jsonb_build_object(
        'revocation_reason','EXPIRED_UNCONSUMED_LEASE_AUTO_REVOKED',
        'revoked_at',now()
      )
  where run_date=p_run_date
    and channel=p_channel
    and revoked_at is null
    and consumed_at is null
    and expires_at<=now();

  if exists(
    select 1 from public.powerhouse_social_publish_capabilities_v1
    where run_date=p_run_date and channel=p_channel and revoked_at is null
  ) then
    if exists(
      select 1 from public.powerhouse_social_publish_capabilities_v1
      where run_date=p_run_date and channel=p_channel
        and revoked_at is null and consumed_at is not null
    ) then
      return jsonb_build_object('authorized',false,'reason','DAILY_CHANNEL_PUBLICATION_ALREADY_CONSUMED');
    end if;
    return jsonb_build_object('authorized',false,'reason','DAILY_CHANNEL_PUBLICATION_ALREADY_CLAIMED');
  end if;

  v_token:=encode(extensions.gen_random_bytes(32),'hex');
  v_token_hash:=encode(extensions.digest(v_token,'sha256'),'hex');
  insert into public.powerhouse_social_publish_capabilities_v1(
    token_hash,run_date,channel,channel_id,content_id,obligation_id,final_text_hash,final_media_sha256,policy_version,expires_at,evidence
  ) values (
    v_token_hash,p_run_date,p_channel,p_channel_id,v_content_id,v_obligation_id,p_final_text_hash,coalesce(p_final_media_sha256,''),p_policy_version,
    now()+interval '5 minutes',
    jsonb_build_object('pre_publish_gate','passed','decision_state','dispatching','authority','social-publication-authority-v1')
    || case when p_channel in ('linkedin_personal','linkedin_company') and coalesce(p_final_media_sha256,'')<>'' then
      case when jsonb_typeof(v_artifact.generation_evidence->'linkedin_document_manifest')='object' then
        jsonb_build_object('linkedin_document_manifest',v_artifact.generation_evidence->'linkedin_document_manifest')
      else jsonb_build_object('linkedin_image_manifest',v_artifact.generation_evidence->'linkedin_image_manifest') end
      else '{}'::jsonb end
  ) returning capability_id into v_id;
  return jsonb_build_object('authorized',true,'token',v_token,'capability_id',v_id,'expires_in_seconds',300,'policy_version',p_policy_version);
end
$function$;

CREATE OR REPLACE FUNCTION public.powerhouse_consume_social_publish_capability_v1(p_token text, p_run_date date, p_channel text, p_channel_id text, p_final_text_hash text, p_final_media_sha256 text, p_policy_version text, p_consumer text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_hash text; v_count int;
begin
  v_hash:=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex');
  update public.powerhouse_social_publish_capabilities_v1
  set consumed_at=now(),consumed_by=p_consumer
  where token_hash=v_hash and run_date=p_run_date and channel=p_channel and channel_id=p_channel_id
    and final_text_hash=p_final_text_hash and final_media_sha256=coalesce(p_final_media_sha256,'')
    and policy_version=p_policy_version and consumed_at is null and revoked_at is null and expires_at>now()
    -- A newly prepared document cannot be sent with an older text/image claim.
    and (p_channel not in ('linkedin_personal','linkedin_company')
      or not exists (
        select 1 from public.powerhouse_content_artifacts current_artifact
        where current_artifact.run_date=p_run_date and current_artifact.channel=p_channel
          and (current_artifact.generation_evidence ? 'linkedin_document_manifest'
            or current_artifact.generation_evidence ? 'linkedin_document_preparation_intent')
      )
      or jsonb_typeof(powerhouse_social_publish_capabilities_v1.evidence->'linkedin_document_manifest')='object')
    and case when p_channel in ('linkedin_personal','linkedin_company') and coalesce(p_final_media_sha256,'')<>'' then
      exists(
        select 1
        from public.powerhouse_content_artifacts a
        join public.powerhouse_channel_decisions d using(run_date,channel)
        where a.run_date=p_run_date and a.channel=p_channel
          and d.state='dispatching' and d.decision='publish'
          and encode(extensions.digest(trim(coalesce(a.body,'')),'sha256'),'hex')=p_final_text_hash
          and case when jsonb_typeof(powerhouse_social_publish_capabilities_v1.evidence->'linkedin_document_manifest')='object' then
            a.generation_evidence->'linkedin_document_manifest'=powerhouse_social_publish_capabilities_v1.evidence->'linkedin_document_manifest'
            and public.powerhouse_linkedin_document_binding_v1(
              p_run_date,p_channel,p_channel_id,p_final_text_hash,p_final_media_sha256,
              a.generation_evidence,d.delivery_evidence
            )
          else
            a.generation_evidence->'linkedin_image_manifest'=powerhouse_social_publish_capabilities_v1.evidence->'linkedin_image_manifest'
            and public.powerhouse_linkedin_single_image_binding_v1(
              p_run_date,p_channel,p_channel_id,p_final_text_hash,p_final_media_sha256,
              a.generation_evidence,d.delivery_evidence
            )
          end
      )
      else true
    end;
  get diagnostics v_count=row_count;
  return v_count=1;
end $function$;

REVOKE ALL ON FUNCTION public.powerhouse_linkedin_document_binding_v1(date,text,text,text,text,jsonb,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_linkedin_document_binding_v1(date,text,text,text,text,jsonb,jsonb) TO service_role;
REVOKE ALL ON FUNCTION public.powerhouse_issue_social_publish_capability_v1(date,text,text,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_issue_social_publish_capability_v1(date,text,text,text,text,text) TO service_role;
REVOKE ALL ON FUNCTION public.powerhouse_consume_social_publish_capability_v1(text,date,text,text,text,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_consume_social_publish_capability_v1(text,date,text,text,text,text,text,text) TO service_role;
