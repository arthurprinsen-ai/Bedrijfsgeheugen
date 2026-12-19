-- 2026-12-19 (v2): the producer now also refuses a radar signal whose source was already
-- used by ANY channel in the last 14 days (the global story-uniqueness gate blocked a
-- personal post about a source the company page had just used) and always creates a
-- runner-up on a different topic, so a rejected first choice cannot leave the day empty.
-- 2026-12-16: separate personal evidence class 'verified external source' (owner
-- decision: personal posts may be built on dated external sources / radar frictions
-- with Arthur's own stance; the source never proves Arthur's own experience).
-- Does NOT loosen is_verified_user_founder or is_verified_founder_perspective, and
-- the user-fact lineage regexes are untouched. Same single RPC, writer and sender.
-- The producer step lives inside the existing v2 RPC (no second scheduler/writer).

CREATE OR REPLACE FUNCTION public.powerhouse_materialize_source_backed_channel_candidates_v2(
  p_date date DEFAULT (timezone('Europe/Amsterdam'::text, now()))::date
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public','pg_catalog'
AS $function$
DECLARE
  v_base jsonb;
  v_quarantined integer := 0;
  v_builder_id uuid;
  v_perspective_id uuid;
  v_external_id uuid;
  v_form text;
  v_last_form text;
  v_forms text[] := ARRAY['frictie_met_aanpak','externe_bron_met_lezing','checklist_mini_toets','tegenvoorbeeld','vraag_peiling'];
  v_idx integer;
  v_signal record;
  v_rank integer := 0;
  v_new_id uuid;
BEGIN
  v_base := public.powerhouse_materialize_source_backed_channel_candidates_v1(p_date);

  WITH classified AS (
    SELECT
      r.recommendation_id,
      r.topic_key,
      (
        r.topic_key = 'daily-dream-journey'
        OR coalesce(r.evidence->>'business_topic','false') = 'true'
        OR coalesce(r.evidence->>'ai_native_builder_story_verified','false') = 'true'
        OR coalesce(r.evidence->>'founder_story_policy','') <> ''
      ) AS is_legacy_business_proposal,
      (
        r.topic_key <> 'daily-dream-journey'
        AND r.evidence->>'ai_native_builder_story_verified' = 'true'
        AND r.evidence->>'ai_native_builder_policy' = 'personal-linkedin-ai-native-builder-v1'
        AND r.evidence->>'build_event_verified' = 'true'
        AND r.evidence->>'source_backed' = 'true'
        AND r.evidence->>'personal_truth_verified' = 'true'
        AND r.evidence->>'arthur_anchor_verified' = 'true'
        AND r.evidence->>'first_person_claims_verified' = 'true'
        AND r.evidence->>'business_topic' = 'true'
        AND r.evidence->>'corporate_voice' = 'false'
        AND r.evidence->>'company_page_interchangeable' = 'false'
        AND r.evidence->>'forced_business_moral' = 'false'
        AND coalesce(r.evidence->>'observational_personal_theme_verified','false') <> 'true'
        AND coalesce(r.evidence->>'public_theme_source_verified','false') <> 'true'
        AND r.evidence->>'identity_contract' = 'arthur-personal-linkedin-identity-v4'
        AND r.evidence->>'identity_gate_version' = 'channel-identity-hard-gate-v3'
        AND length(trim(coalesce(r.evidence->>'source_text',''))) >= 70
        AND (coalesce(r.evidence->>'sensitive_private_detail','false') <> 'true'
          OR r.evidence->>'sensitive_private_approval' = 'true')
        -- A claim from GitHub, generated marketing or a public MKB radar is NOT
        -- evidence that Arthur experienced it. A genuine direct user fact is.
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements_text(
            CASE WHEN jsonb_typeof(r.evidence->'source_lineage') = 'array'
              THEN r.evidence->'source_lineage' ELSE '[]'::jsonb END
          ) AS source_fact(fact_ref)
          WHERE source_fact.fact_ref ~* '^(current-chat:user-fact|chat-history:user-fact|user-submitted-personal|user-verified-personal|user-authored-personal)'
        )
        AND coalesce(r.evidence->'source_lineage','[]'::jsonb)::text !~*
          '(powerhouse_content_artifacts:|powerhouse_mira_problem_signals_v1:|bg_externe_signalen:)'
      ) AS is_verified_user_founder,
      (
        r.topic_key <> 'daily-dream-journey'
        AND r.evidence->>'personal_founder_perspective_verified' = 'true'
        AND r.evidence->>'personal_founder_perspective_policy' = 'personal-linkedin-trusted-advisor-perspective-v1'
        AND r.evidence->>'founder_view_event_verified' = 'true'
        AND r.evidence->>'founder_view_event_kind' IN
          ('direct_user_stated_opinion','direct_user_stated_design_preference','direct_user_approved_research_synthesis')
        AND r.evidence->>'source_backed' = 'true'
        AND r.evidence->>'personal_truth_verified' = 'true'
        AND r.evidence->>'arthur_anchor_verified' = 'true'
        AND r.evidence->>'first_person_claims_verified' = 'true'
        AND r.evidence->>'first_person_claims_present' = 'true'
        AND r.evidence->>'business_topic' = 'true'
        AND r.evidence->>'personal_life_topic' = 'false'
        AND r.evidence->>'corporate_voice' = 'false'
        AND r.evidence->>'company_page_interchangeable' = 'false'
        AND r.evidence->>'forced_business_moral' = 'false'
        AND coalesce(r.evidence->>'ai_native_builder_story_verified','false') <> 'true'
        AND coalesce(r.evidence->>'observational_personal_theme_verified','false') <> 'true'
        AND coalesce(r.evidence->>'public_theme_source_verified','false') <> 'true'
        AND r.evidence->>'identity_contract' = 'arthur-personal-linkedin-identity-v4'
        AND r.evidence->>'identity_gate_version' = 'channel-identity-hard-gate-v3'
        AND r.evidence->>'source_kind' IN ('verified_personal_source','verified_founder_perspective')
        AND length(trim(coalesce(r.evidence->>'content_id',''))) > 0
        AND length(trim(coalesce(r.evidence->>'source_text',''))) >= 70
        AND (coalesce(r.evidence->>'sensitive_private_detail','false') <> 'true'
          OR r.evidence->>'sensitive_private_approval' = 'true')
        -- A provenance flag supplied by an external article is not user evidence.
        AND EXISTS (
          SELECT 1 FROM jsonb_array_elements_text(
            CASE WHEN jsonb_typeof(r.evidence->'source_lineage') = 'array'
            THEN r.evidence->'source_lineage' ELSE '[]'::jsonb END
          ) AS source_fact(fact_ref)
          WHERE source_fact.fact_ref ~*
            '^(current-chat:user-fact|chat-history:user-fact|user-submitted-personal|user-verified-personal|user-authored-personal)'
        )
        AND coalesce(r.evidence->'source_lineage','[]'::jsonb)::text !~*
          '(powerhouse_content_artifacts:|powerhouse_mira_problem_signals_v1:|bg_externe_signalen:)'
        -- Claims about external research also require their own source checks.
        AND (
          coalesce(r.evidence->>'research_claims_present','false') <> 'true'
          OR (
            jsonb_typeof(r.evidence->'research_source_evidence') = 'array'
            AND jsonb_array_length(r.evidence->'research_source_evidence') > 0
            AND NOT EXISTS (
              SELECT 1
              FROM jsonb_array_elements(
                CASE WHEN jsonb_typeof(r.evidence->'research_source_evidence') = 'array'
                THEN r.evidence->'research_source_evidence' ELSE '[]'::jsonb END
              ) AS src(item)
              WHERE src.item->>'verified' IS DISTINCT FROM 'true'
                 OR coalesce(src.item->>'url','') !~* '^https://[^[:space:]]+'
                 OR coalesce(src.item->>'checked_at','') !~ '^20[0-9]{2}-[01][0-9]-[0-3][0-9]'
            )
          )
        )
      ) AS is_verified_founder_perspective,
      (
        r.topic_key <> 'daily-dream-journey'
        AND r.evidence->>'personal_external_perspective_verified' = 'true'
        AND r.evidence->>'personal_external_perspective_policy' = 'personal-linkedin-external-source-perspective-v1'
        AND r.evidence->>'own_experience_claims_allowed' = 'false'
        AND r.evidence->>'source_kind' = 'verified_external_source'
        AND r.evidence->>'source_backed' = 'true'
        AND r.evidence->>'business_topic' = 'true'
        AND r.evidence->>'personal_life_topic' = 'false'
        AND r.evidence->>'corporate_voice' = 'false'
        AND r.evidence->>'company_page_interchangeable' = 'false'
        AND r.evidence->>'forced_business_moral' = 'false'
        AND coalesce(r.evidence->>'ai_native_builder_story_verified','false') <> 'true'
        AND coalesce(r.evidence->>'observational_personal_theme_verified','false') <> 'true'
        AND coalesce(r.evidence->>'public_theme_source_verified','false') <> 'true'
        AND coalesce(r.evidence->>'personal_founder_perspective_verified','false') <> 'true'
        AND r.evidence->>'identity_contract' = 'arthur-personal-linkedin-identity-v4'
        AND r.evidence->>'identity_gate_version' = 'channel-identity-hard-gate-v3'
        AND coalesce(r.evidence->>'external_source_url','') ~* '^https://[^[:space:]]+'
        AND coalesce(r.evidence->>'external_source_checked_at','') ~ '^20[0-9]{2}-[01][0-9]-[0-3][0-9]'
        AND length(trim(coalesce(r.evidence->>'source_text',''))) >= 240
        AND length(trim(coalesce(r.evidence->>'content_id',''))) > 0
        AND coalesce(r.evidence->'source_lineage','[]'::jsonb) ?
          'user-standing-decision:2026-12-16:personal-friction-external-sources'
      ) AS is_verified_external_source
    FROM public.powerhouse_content_recommendations r
    WHERE r.run_date = p_date
      AND r.target_channel = 'linkedin_personal'
      AND r.status IN ('suggested','accepted')
  ), quarantine AS (
    UPDATE public.powerhouse_content_recommendations r
    SET status = 'skipped',
        evidence = coalesce(r.evidence,'{}'::jsonb)
          || jsonb_build_object(
            'personal_editorial_rejection','PERSONAL_BUSINESS_SOURCE_FORBIDDEN',
            'personal_life_only_policy','personal-linkedin-personal-life-only-v1',
            'personal_truth_verified',false,
            'original_candidate_not_published',true,
            'source_repair_owner','powerhouse-content-orchestrator'
          ),
        updated_at = now()
    FROM classified c
    WHERE r.recommendation_id = c.recommendation_id
      AND c.is_legacy_business_proposal
      AND NOT c.is_verified_user_founder
      AND NOT c.is_verified_founder_perspective
      AND NOT c.is_verified_external_source
    RETURNING r.recommendation_id
  )
  SELECT
    (SELECT count(*)::integer FROM quarantine),
    (SELECT c.recommendation_id FROM classified c
      WHERE c.is_verified_user_founder ORDER BY c.recommendation_id LIMIT 1),
    (SELECT c.recommendation_id FROM classified c
      WHERE c.is_verified_founder_perspective ORDER BY c.recommendation_id LIMIT 1),
    (SELECT c.recommendation_id FROM classified c
      WHERE c.is_verified_external_source ORDER BY c.recommendation_id LIMIT 1)
  INTO v_quarantined, v_builder_id, v_perspective_id, v_external_id;

  -- Producer: when no verified personal candidate exists, build one from the best
  -- fresh, eligible business-owner friction in the public problem radar. Never on
  -- Sundays. A signal is used once; the post form rotates and never repeats twice in a row.
  IF v_builder_id IS NULL AND v_perspective_id IS NULL AND v_external_id IS NULL
     AND extract(dow FROM p_date) <> 0 THEN
    FOR v_signal IN
    SELECT * FROM (
    SELECT DISTINCT ON (s.topic_key) s.signal_id, s.source_url, s.title, s.excerpt, s.topic_key,
           s.source_published_at, s.total_score
      FROM public.powerhouse_mira_problem_signals_v1 s
     WHERE s.eligible
       AND s.topic_key IN ('debiteuren','kennisoverdracht','capaciteitsplanning','groei-zonder-winst',
         'directie-bottleneck','klantafhankelijkheid','klantverlies','dubbele-invoer','excel-chaos',
         'appstapeling-en-digitale-frictie','offertes-zonder-opvolging')
       AND s.source_url ~* '^https://[^[:space:]]+'
       AND s.source_published_at IS NOT NULL
       AND s.source_published_at >= (p_date - 60)
       AND length(trim(s.excerpt)) >= 240
       AND trim(s.excerpt) !~ '(\.{3}|…)\s*$'
       AND NOT EXISTS (
         SELECT 1 FROM public.powerhouse_content_recommendations r
          WHERE r.target_channel = 'linkedin_personal'
            AND r.content_key = 'external-source-personal:' || s.signal_id::text)
       AND NOT EXISTS (
         SELECT 1 FROM public.powerhouse_content_recommendations r
          WHERE r.target_channel = 'linkedin_personal'
            AND r.evidence->>'personal_external_perspective_verified' = 'true'
            AND r.topic_key = s.topic_key
            AND r.run_date > p_date - 7)
       AND NOT EXISTS (
         -- cross-channel: the same source site named in any recent post, or the same
         -- topic as the focus keyword of any recent artifact (any channel)
         SELECT 1 FROM public.powerhouse_content_artifacts a
          WHERE a.run_date >= p_date - 14
            AND a.status IN ('published','content_ready')
            AND (
              (split_part(regexp_replace(lower(substring(s.source_url from '^https://([^/]+)')),'^www\.',''),'.',1)
                 NOT IN ('linkedin','nl','instagram','youtube','facebook','google','x','twitter','tiktok')
               AND position(split_part(regexp_replace(lower(substring(s.source_url from '^https://([^/]+)')),'^www\.',''),'.',1)
                 IN regexp_replace(lower(coalesce(a.body,'')),'[^a-z0-9]','','g')) > 0)
              OR (a.run_date > p_date - 7
                  AND lower(coalesce(a.generation_evidence->>'focus_keyword','')) LIKE s.topic_key || '%')))
     ORDER BY s.topic_key, s.total_score DESC, s.source_published_at DESC
    ) pick ORDER BY pick.total_score DESC, pick.source_published_at DESC LIMIT 2
    LOOP

    v_rank := v_rank + 1;
      SELECT r.evidence->>'content_form' INTO v_last_form
        FROM public.powerhouse_content_recommendations r
       WHERE r.target_channel = 'linkedin_personal'
         AND r.evidence->>'personal_external_perspective_verified' = 'true'
         AND r.run_date < p_date
       ORDER BY r.run_date DESC LIMIT 1;
      v_idx := (p_date - date '2026-01-01' + v_rank - 1) % array_length(v_forms,1) + 1;
      v_form := v_forms[v_idx];
      IF v_form = v_last_form THEN
        v_form := v_forms[v_idx % array_length(v_forms,1) + 1];
      END IF;

      INSERT INTO public.powerhouse_content_recommendations
        (dedupe_key, run_date, topic_key, content_key, target_channel,
         recommendation_type, priority, reason, evidence, status)
      VALUES (
        'external-source-personal:' || p_date::text || ':' || v_signal.signal_id::text,
        p_date, v_signal.topic_key,
        'external-source-personal:' || v_signal.signal_id::text,
        'linkedin_personal', 'verified_external_source_perspective', CASE WHEN v_rank = 1 THEN 90 ELSE 85 END,
        left(trim(v_signal.title), 240),
        jsonb_build_object(
          'personal_external_perspective_verified', true,
          'personal_external_perspective_policy', 'personal-linkedin-external-source-perspective-v1',
          'own_experience_claims_allowed', false,
          'source_kind', 'verified_external_source',
          'source_backed', true,
          'business_topic', true,
          'personal_life_topic', false,
          'corporate_voice', false,
          'company_page_interchangeable', false,
          'forced_business_moral', false,
          'identity_contract', 'arthur-personal-linkedin-identity-v4',
          'identity_gate_version', 'channel-identity-hard-gate-v3',
          'content_id', 'external-source-personal:' || v_signal.signal_id::text,
          'content_form', v_form,
          'calendar_date', p_date::text,
          'external_source_url', v_signal.source_url,
          'external_source_checked_at', to_char(now() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
          'external_source_published_at', v_signal.source_published_at,
          'source_text', trim(v_signal.excerpt),
          'source_lineage', jsonb_build_array(
            'user-standing-decision:2026-12-16:personal-friction-external-sources',
            'external-source:' || v_signal.source_url,
            'radar-signal:' || v_signal.signal_id::text)
        ),
        'suggested')
      ON CONFLICT DO NOTHING
      RETURNING recommendation_id INTO v_new_id;
      IF v_external_id IS NULL THEN v_external_id := v_new_id; END IF;
    END LOOP;
  END IF;

  RETURN coalesce(v_base,'{}'::jsonb) || jsonb_build_object(
    'contract','powerhouse-source-backed-all-channels-v2',
    'linkedin_personal_ai_native_builder_recommendation_id',v_builder_id,
    'linkedin_personal_verified_founder_perspective_recommendation_id',v_perspective_id,
    'linkedin_personal_verified_external_source_recommendation_id',v_external_id,
    'personal_life_only_policy','personal-linkedin-personal-life-only-v1',
    'verified_user_founder_exception','first_person_source_backed_with_original_review',
    'personal_first_person_source_required',true,
    'legacy_personal_business_candidates_quarantined',v_quarantined,
    'personal_writer_authority','original-powerhouse-social-publisher',
    'personal_source_status',
      CASE WHEN v_builder_id IS NOT NULL
        THEN 'VERIFIED_USER_FOUNDER_SOURCE_PENDING_INDEPENDENT_FINAL_TEXT_REVIEW'
        WHEN v_perspective_id IS NOT NULL
        THEN 'VERIFIED_USER_FOUNDER_PERSPECTIVE_PENDING_INDEPENDENT_FINAL_TEXT_REVIEW'
        WHEN v_external_id IS NOT NULL
        THEN 'VERIFIED_EXTERNAL_SOURCE_PERSPECTIVE_PENDING_INDEPENDENT_FINAL_TEXT_REVIEW'
        ELSE 'ORIGINAL_USER_FACT_REQUIRED_IF_NONE_VERIFIED' END
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.powerhouse_materialize_source_backed_channel_candidates_v2(date)
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_materialize_source_backed_channel_candidates_v2(date)
 TO service_role;
