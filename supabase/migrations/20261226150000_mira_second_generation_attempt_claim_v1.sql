-- Obligation: powerhouse|mira|one-take-per-day-never-enough|20261226-v1
-- A separate, exact-job claim for ONE second generation on the same day, only for a
-- job whose first video was rejected by the independent face/continuity proof.
-- It does not touch the existing claim functions and spends nothing itself: the
-- credit cap (500/day) is enforced here and again in the router. No new worker.
CREATE OR REPLACE FUNCTION public.powerhouse_claim_instagram_media_job_retry_v1(
  p_worker text, p_now timestamptz, p_job_id uuid, p_quote integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_catalog' AS $fn$
DECLARE
  v_job public.powerhouse_instagram_media_jobs_v1%rowtype;
  v_prior integer;
  v_rejected text;
BEGIN
  IF p_worker IS DISTINCT FROM 'powerhouse-daily-publisher-openart-original'
     OR p_job_id IS NULL OR p_now IS NULL OR p_quote IS NULL OR p_quote<=0 OR p_quote>320
     OR (p_now AT TIME ZONE 'Europe/Amsterdam')::date IS DISTINCT FROM (now() AT TIME ZONE 'Europe/Amsterdam')::date
  THEN RAISE EXCEPTION 'ORIGINAL_EXACT_RETRY_CLAIM_SCOPE_REQUIRED'; END IF;
  SELECT * INTO v_job FROM public.powerhouse_instagram_media_jobs_v1 j
  WHERE j.id=p_job_id AND j.tenant_id='canonical' AND j.channel='instagram'
    AND j.publication_date=(now() AT TIME ZONE 'Europe/Amsterdam')::date
    AND j.status='WAITING_PROOF' AND j.attempts=1 AND j.post_type='reel'
    AND j.provider_connection_state='READY'
    AND j.selected_provider='openart' AND j.required_provider='openart'
    AND 'openart'=ANY(j.allowed_providers) AND j.republish_forbidden=false
    AND j.last_error ~ '^(VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH|MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED|MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH):.*:openart=[A-Za-z0-9]+$'
    AND j.asset_manifest->>'openart_project_id'='rUF5anXD47gVokckYjf9'
    AND coalesce(j.asset_manifest->>'automatic_generation_budget_exhausted','false')<>'true'
    AND coalesce(j.asset_manifest->>'retry_generation_used','false')<>'true'
    AND coalesce(j.proof_manifest,'{}'::jsonb)='{}'::jsonb
    AND EXISTS (
      SELECT 1 FROM public.content_publication_obligations o
      JOIN public.powerhouse_instagram_daily_winners_v1 w ON w.run_date=o.publication_date
      JOIN public.powerhouse_mira_problem_lineage_v1 l ON l.run_date=o.publication_date AND l.winner_recommendation_id=w.recommendation_id
      WHERE o.tenant_id=j.tenant_id AND o.publication_date=j.publication_date AND o.channel=j.channel
        AND o.status='BLOCKED' AND o.external_id IS NULL AND o.live_proven_at IS NULL
        AND coalesce(o.evidence#>>'{veto,active}','false')<>'true'
        AND coalesce(o.evidence->>'mira_source_veto_active','false')<>'true'
        AND coalesce(o.evidence->>'republish_forbidden','false')<>'true'
        AND l.state='WINNER_FROZEN'
        AND o.evidence->>'daily_winner_recommendation_id'=w.recommendation_id::text
        AND j.asset_manifest->>'daily_winner_recommendation_id'=w.recommendation_id::text
        AND j.asset_manifest->>'recommendation_id'=w.recommendation_id::text)
  FOR UPDATE OF j SKIP LOCKED;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',true,'state','NO_CLAIMABLE_JOB'); END IF;
  v_prior:=coalesce(nullif(v_job.asset_manifest->>'openart_quoted_credits','')::integer,0);
  IF v_prior<=0 OR v_prior+p_quote>500 THEN
    RETURN jsonb_build_object('ok',true,'state','DAILY_CREDIT_CAP_REACHED','spent',v_prior,'quote',p_quote);
  END IF;
  v_rejected:=v_job.asset_manifest->>'openart_history_id';
  UPDATE public.powerhouse_instagram_media_jobs_v1
  SET status='CLAIMED', attempts=2,
      asset_manifest=(coalesce(asset_manifest,'{}'::jsonb)
        - 'openart_history_id' - 'openart_resource_id' - 'asset_url' - 'rejected_asset_url'
        - 'openart_quoted_credits' - 'provider_generation_status' - 'producer_receipt'
        - 'original_async_generation_receipt_at')
        || jsonb_build_object('claimed_by',p_worker,'claimed_at',now(),
             'retry_generation_used',true,'first_attempt_history_id',v_rejected,
             'first_attempt_credits',v_prior,'rejected_openart_history_id',v_rejected,
             'exact_final_media_proven',false),
      last_error=NULL, next_action='GENERATE_EXACT_ASSET', updated_at=now()
  WHERE id=v_job.id;
  RETURN jsonb_build_object('ok',true,'state','CLAIMED','job_id',v_job.id,
    'publication_date',v_job.publication_date,'attempt',2,'spent_before',v_prior);
END
$fn$;
REVOKE ALL ON FUNCTION public.powerhouse_claim_instagram_media_job_retry_v1(text,timestamptz,uuid,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_claim_instagram_media_job_retry_v1(text,timestamptz,uuid,integer) TO service_role;
