-- The personal LinkedIn selector starved itself: every runner-up it reserved locked its
-- signal for good and its topic for 7 days, even when no post was ever made from it.
-- Two topics a day against a catalogue of eleven leaves no candidate within a week
-- (2026-12-23: 21 unused sources, 0 selectable).
-- 1. Only a source with a real artifact, or a rejection, counts as used.
-- 2. Topics rested 7 days go first; then 3 days, then 2; never two days in a row.
-- 3. Three candidates a day; a fully rejected day is refilled with new sources.
-- 4. Supply is written to bg_gezondheid before it runs out.
-- Source class, 14-day source-site rule, final review and duplicate gates are unchanged.
DO $migration$
DECLARE
  target regprocedure := 'public.powerhouse_materialize_source_backed_channel_candidates_v2(date,text)'::regprocedure;
  src text;
  edits text[][] := ARRAY[
    ARRAY[$a$  v_new_id uuid;
BEGIN$a$, $b$  v_new_id uuid;
  v_rejected text[] := '{}';
  v_supply integer := 0;
BEGIN
  SELECT coalesce(array_agg(DISTINCT x.id),'{}') INTO v_rejected FROM (
    SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(d.delivery_evidence->'rejected_recommendation_ids')='array'
      THEN d.delivery_evidence->'rejected_recommendation_ids' ELSE '[]'::jsonb END) AS id
      FROM public.powerhouse_channel_decisions d
     WHERE d.channel='linkedin_personal' AND d.run_date > p_date - 60
    UNION ALL
    SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(o.evidence->'rejected_recommendation_ids')='array'
      THEN o.evidence->'rejected_recommendation_ids' ELSE '[]'::jsonb END)
      FROM public.content_publication_obligations o
     WHERE o.channel='linkedin_personal' AND o.tenant_id='canonical' AND o.publication_date > p_date - 60
  ) x;$b$],
    ARRAY[$a$      WHERE c.is_verified_external_source ORDER BY c.recommendation_id LIMIT 1)$a$,
          $b$      WHERE c.is_verified_external_source AND c.recommendation_id::text <> ALL (v_rejected)
      ORDER BY c.recommendation_id LIMIT 1)$b$],
    ARRAY[$a$    SELECT DISTINCT ON (s.topic_key) s.signal_id, s.source_url, s.title, s.excerpt, s.topic_key,
           s.source_published_at, s.total_score
      FROM public.powerhouse_mira_problem_signals_v1 s$a$,
          $b$    SELECT DISTINCT ON (s.topic_key) s.signal_id, s.source_url, s.title, s.excerpt, s.topic_key,
           s.source_published_at, s.total_score, rest.tier
      FROM public.powerhouse_mira_problem_signals_v1 s
      CROSS JOIN LATERAL (
        SELECT CASE WHEN last_use.day IS NULL OR last_use.day <= p_date - 7 THEN 1
                    WHEN last_use.day <= p_date - 3 THEN 2
                    WHEN last_use.day <= p_date - 2 THEN 3 ELSE 4 END AS tier
          FROM (SELECT greatest(
            (SELECT max(r.run_date) FROM public.powerhouse_content_recommendations r
              JOIN public.powerhouse_content_artifacts a
                ON a.channel = 'linkedin_personal' AND a.run_date = r.run_date
               AND a.status IN ('published','content_ready')
               AND a.generation_evidence->>'recommendation_id' = r.recommendation_id::text
             WHERE r.target_channel = 'linkedin_personal'
               AND r.evidence->>'personal_external_perspective_verified' = 'true'
               AND r.topic_key = s.topic_key AND r.run_date > p_date - 7),
            (SELECT max(a.run_date) FROM public.powerhouse_content_artifacts a
              WHERE a.status IN ('published','content_ready') AND a.run_date > p_date - 7
                AND lower(coalesce(a.generation_evidence->>'focus_keyword','')) LIKE s.topic_key || '%')
          ) AS day) last_use
      ) rest$b$],
    ARRAY[$a$'appstapeling-en-digitale-frictie','offertes-zonder-opvolging')$a$,
          $b$'appstapeling-en-digitale-frictie','offertes-zonder-opvolging','projectmarge','late-facturering')
       AND rest.tier < 4$b$],
    ARRAY[$a$            AND r.content_key = 'external-source-personal:' || s.signal_id::text)
       AND NOT EXISTS (
         SELECT 1 FROM public.powerhouse_content_recommendations r
          WHERE r.target_channel = 'linkedin_personal'
            AND r.evidence->>'personal_external_perspective_verified' = 'true'
            AND r.topic_key = s.topic_key
            AND r.run_date > p_date - 7)$a$,
          $b$            AND r.content_key = 'external-source-personal:' || s.signal_id::text
            AND (r.run_date = p_date
              OR r.recommendation_id::text = ANY (v_rejected)
              OR EXISTS (SELECT 1 FROM public.powerhouse_content_artifacts a
                  WHERE a.channel = 'linkedin_personal' AND a.run_date = r.run_date
                    AND a.generation_evidence->>'recommendation_id' = r.recommendation_id::text)))$b$],
    ARRAY[$a$            AND (
              (split_part($a$, $b$            AND (split_part($b$],
    ARRAY[$a$'[^a-z0-9]','','g')) > 0)
              OR (a.run_date > p_date - 7
                  AND lower(coalesce(a.generation_evidence->>'focus_keyword','')) LIKE s.topic_key || '%')))$a$,
          $b$'[^a-z0-9]','','g')) > 0))$b$],
    ARRAY[$a$) pick ORDER BY pick.total_score DESC, pick.source_published_at DESC LIMIT 2$a$,
          $b$) pick ORDER BY pick.tier, pick.total_score DESC, pick.source_published_at DESC LIMIT 3$b$],
    ARRAY[$a$CASE WHEN v_rank = 1 THEN 90 ELSE 85 END$a$, $b$95 - 5 * v_rank$b$],
    ARRAY[$a$      IF v_external_id IS NULL THEN v_external_id := v_new_id; END IF;
    END LOOP;
  END IF;$a$,
          $b$      IF v_external_id IS NULL THEN v_external_id := v_new_id; END IF;
    END LOOP;

    -- Warn while there is still time to add sources, not on the first empty day.
    SELECT count(*) INTO v_supply FROM public.powerhouse_mira_problem_signals_v1 s
     WHERE s.eligible AND s.source_url ~* '^https://[^[:space:]]+'
       AND s.topic_key IN ('debiteuren','kennisoverdracht','capaciteitsplanning','groei-zonder-winst',
         'directie-bottleneck','klantafhankelijkheid','klantverlies','dubbele-invoer','excel-chaos',
         'appstapeling-en-digitale-frictie','offertes-zonder-opvolging','projectmarge','late-facturering')
       AND s.source_published_at >= (p_date - 60)
       AND length(trim(s.excerpt)) >= 240 AND trim(s.excerpt) !~ '(\.{3}|…)\s*$'
       AND NOT EXISTS (
         SELECT 1 FROM public.powerhouse_content_recommendations r
          WHERE r.target_channel = 'linkedin_personal'
            AND r.content_key = 'external-source-personal:' || s.signal_id::text
            AND (r.recommendation_id::text = ANY (v_rejected)
              OR EXISTS (SELECT 1 FROM public.powerhouse_content_artifacts a
                  WHERE a.channel = 'linkedin_personal' AND a.run_date = r.run_date
                    AND a.generation_evidence->>'recommendation_id' = r.recommendation_id::text)));
    INSERT INTO public.bg_gezondheid(gemeten_op,onderdeel,soort,status,detail,gegevens)
    VALUES (now(),'powerhouse-personal-source-supply','source-supply',
      CASE WHEN v_external_id IS NULL THEN 'fout' WHEN v_rank < 3 OR v_supply < 7 THEN 'waarschuwing' ELSE 'ok' END,
      format('persoonlijke LinkedIn-bron %s: %s kandidaten vandaag, %s ongebruikte bronnen op voorraad',p_date,v_rank,v_supply),
      jsonb_build_object('run_date',p_date,'candidates',v_rank,'unused_sources',v_supply,
        'owner','powerhouse-mira-problem-radar','contract','personal-source-supply-v1'));
  END IF;$b$]
  ];
  i integer;
BEGIN
  SELECT prosrc INTO STRICT src FROM pg_proc WHERE oid = target;
  IF md5(src) <> 'db51e77c13dcc9a45d45ddb84d38ba2d' THEN
    RAISE EXCEPTION 'Source selection changed. Review the current RPC before applying.';
  END IF;
  FOR i IN 1..array_length(edits,1) LOOP
    IF array_length(string_to_array(src,edits[i][1]),1) IS DISTINCT FROM 2 THEN
      RAISE EXCEPTION 'Selector edit % no longer matches exactly once', i;
    END IF;
    src := replace(src,edits[i][1],edits[i][2]);
  END LOOP;
  EXECUTE format('CREATE OR REPLACE FUNCTION public.powerhouse_materialize_source_backed_channel_candidates_v2(p_date date,p_channel text) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_catalog AS %L',src);
END;
$migration$;
REVOKE ALL ON FUNCTION public.powerhouse_materialize_source_backed_channel_candidates_v2(date,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_materialize_source_backed_channel_candidates_v2(date,text) TO service_role;
