-- LinkedIn gives posts in another language than Dutch a www.linkedin.com address.
-- The proof only accepted linkedin.com or a two-letter country host, so the first English
-- post stayed unproven although it was public with the exact text. Only the host part of
-- the two address checks changes; author, text, date and account checks are identical.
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
     AND e->>'independent_public_author_url' ~* '^https://((www|[a-z]{2})\.)?linkedin\.com/in/arthurprinsen(/|$)'
     AND e->>'independent_public_post_url' ~* '^https://((www|[a-z]{2})\.)?linkedin\.com/posts/arthurprinsen_[^[:space:]?#]+-activity-[0-9]+-[A-Za-z0-9_-]+([/?#]|$)' THEN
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
