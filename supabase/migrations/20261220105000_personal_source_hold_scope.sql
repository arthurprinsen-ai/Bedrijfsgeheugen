-- Preserve the existing one-argument entrypoint and one copy of the selection logic.
-- The two-argument path is limited to the exact current personal source hold.
DO $migration$
DECLARE
  src text;
  original text := 'v_base := public.powerhouse_materialize_source_backed_channel_candidates_v1(p_date);';
  guarded text := $guard$
  IF p_channel IS NULL THEN
    v_base := public.powerhouse_materialize_source_backed_channel_candidates_v1(p_date);
  ELSE
    IF p_channel IS DISTINCT FROM 'linkedin_personal'
       OR p_date IS DISTINCT FROM (now() AT TIME ZONE 'Europe/Amsterdam')::date
       OR extract(isodow FROM p_date) <> 7 THEN
      RAISE EXCEPTION 'Invalid personal recovery scope';
    END IF;
    PERFORM 1 FROM public.powerhouse_channel_decisions d
      JOIN public.content_publication_obligations o
        ON o.channel=d.channel AND o.publication_date=d.run_date AND o.tenant_id='canonical'
      WHERE d.run_date=p_date AND d.channel='linkedin_personal'
        AND d.decision='hold' AND d.state='blocked' AND d.delivery_ref IS NULL
        AND d.delivery_evidence->>'capability_reason'='PERSONAL_TRUTH_SOURCE_UNVERIFIED'
        AND o.status='PLANNED' AND o.external_id IS NULL AND o.content_id IS NULL
        AND o.dispatched_at IS NULL AND o.published_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM public.powerhouse_content_artifacts a
          WHERE a.run_date=p_date AND a.channel=d.channel)
        AND NOT EXISTS (SELECT 1 FROM public.powerhouse_social_publish_capabilities_v1 c
          WHERE c.run_date=p_date AND c.channel=d.channel AND c.consumed_at IS NOT NULL)
        AND NOT EXISTS (SELECT 1 FROM unnest(ARRAY['possible_provider_side_effect','republish_forbidden',
          'provider_create_success','provider_truth_verified','provider_publication_ack_verified']) AS veto(k)
          WHERE coalesce(d.delivery_evidence->>veto.k,'false') <> 'false'
             OR coalesce(o.evidence->>veto.k,'false') <> 'false')
      FOR UPDATE OF d,o;
    IF NOT FOUND THEN RAISE EXCEPTION 'No eligible personal source hold'; END IF;
    v_base := '{}'::jsonb;
  END IF;
  $guard$;
BEGIN
  SELECT prosrc INTO STRICT src FROM pg_proc WHERE oid=
    'public.powerhouse_materialize_source_backed_channel_candidates_v2(date)'::regprocedure;
  IF md5(src) <> '52f38ae3a555f4c720aaa660a547e99b' OR array_length(string_to_array(src,original),1) <> 2 THEN
    RAISE EXCEPTION 'Review source selection changes before migration';
  END IF;
  EXECUTE format('CREATE FUNCTION public.powerhouse_materialize_source_backed_channel_candidates_v2(p_date date,p_channel text) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_catalog AS %L',replace(src,original,guarded));
END;
$migration$;
REVOKE ALL ON FUNCTION public.powerhouse_materialize_source_backed_channel_candidates_v2(date,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_materialize_source_backed_channel_candidates_v2(date,text) TO service_role;
CREATE OR REPLACE FUNCTION public.powerhouse_materialize_source_backed_channel_candidates_v2(p_date date DEFAULT timezone('Europe/Amsterdam',now())::date)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $fn$
BEGIN
  RETURN public.powerhouse_materialize_source_backed_channel_candidates_v2(p_date,NULL::text);
END;
$fn$;
