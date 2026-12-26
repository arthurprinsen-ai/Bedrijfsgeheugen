-- Runtime errors: repair the causes, keep every gate.
-- 1. The hourly revenue snapshot took 85-120 s (limit 120 s; 12 of 168 runs cancelled in 7 days).
--    powerhouse_buying_window_v2 looked up a person with "person_key = x OR linkedin_url = x" and
--    therefore read all 23,295 contacts once per opportunity, four times per run.
--    The lookup is now one keyed join. Rows, columns and order of preference are the same.
create or replace view public.powerhouse_buying_window_v2
with (security_invoker=true) as
WITH persons AS MATERIALIZED (
         SELECT p1.person_key, p1.linkedin_url, p1.person_name, p1.company_name, p1.role, p1.email, p1.available_channels, p1.aanleiding, p1.last_relevant_at, p1.relationship_warmth, p1.decision_influence
           FROM public.powerhouse_person_intelligence_v1 p1
        ), person_lookup AS (
         SELECT p1.person_key AS lookup_key, p1.*
           FROM persons p1
          WHERE p1.person_key IS NOT NULL
        UNION ALL
         SELECT p1.linkedin_url AS lookup_key, p1.*
           FROM persons p1
          WHERE p1.linkedin_url IS NOT NULL AND p1.linkedin_url IS DISTINCT FROM p1.person_key
        ), person_match AS MATERIALIZED (
         SELECT DISTINCT ON (l.lookup_key) l.*
           FROM person_lookup l
          WHERE l.lookup_key IN (SELECT o.person_key FROM public.powerhouse_opportunities o WHERE o.person_key IS NOT NULL)
          ORDER BY l.lookup_key, l.last_relevant_at DESC NULLS LAST, l.person_key
        ), base AS (
         SELECT o.opportunity_id,
            o.opportunity_key,
            o.subject_key,
            o.person_key,
            o.company_key,
            o.content_key,
            o.topic_key,
            o.campaign_key,
            o.stage,
            o.expected_value_eur,
            o.probability,
            o.confidence,
            o.expected_revenue_value,
            o.score_components,
            o.evidence,
            o.last_evidence_at,
            o.last_action_at,
            o.next_action_at,
            o.status,
            o.created_at,
            o.updated_at,
            p.person_name,
            p.company_name AS person_company_name,
            p.role,
            p.linkedin_url,
            p.email,
            p.available_channels,
            COALESCE(p.relationship_warmth, 0::numeric) AS relationship_warmth,
            COALESCE(p.decision_influence, 0.35) AS decision_influence,
            p.aanleiding,
            COALESCE(c.company_intent_score, 0::numeric) AS company_intent_score,
            COALESCE(c.known_people, 0) AS known_people,
            COALESCE(c.likely_decision_makers, 0) AS likely_decision_makers,
            f.forecast_id,
            f.probability AS forecast_probability,
            f.confidence AS forecast_confidence,
            f.predicted_problem,
            f.predicted_buying_trigger,
                CASE
                    WHEN p.person_key IS NOT NULL THEN 1
                    ELSE 0
                END AS person_evidence,
                CASE
                    WHEN c.company_key IS NOT NULL THEN 1
                    ELSE 0
                END AS company_evidence,
                CASE
                    WHEN f.forecast_id IS NOT NULL THEN 1
                    ELSE 0
                END AS forecast_evidence
           FROM public.powerhouse_opportunities o
             LEFT JOIN person_match p ON p.lookup_key = o.person_key
             LEFT JOIN public.powerhouse_company_intelligence_v1 c ON c.company_key = lower(regexp_replace(TRIM(BOTH FROM COALESCE(o.company_key, p.company_name, ''::text)), '\s+'::text, ' '::text, 'g'::text))
             LEFT JOIN LATERAL ( SELECT f1.forecast_id,
                    f1.forecast_key,
                    f1.created_at,
                    f1.horizon_start,
                    f1.horizon_end,
                    f1.scope,
                    f1.scope_key,
                    f1.topic_key,
                    f1.predicted_event,
                    f1.predicted_problem,
                    f1.predicted_question,
                    f1.predicted_search_intent,
                    f1.predicted_buying_trigger,
                    f1.probability,
                    f1.confidence,
                    f1.expected_lead_days,
                    f1.first_mover_score,
                    f1.strategic_fit,
                    f1.revenue_potential,
                    f1.evidence_signal_ids,
                    f1.evidence,
                    f1.status,
                    f1.claimed_at,
                    f1.materialized_at,
                    f1.outcome,
                    f1.updated_at,
                    f1.expected_by,
                    f1.signal_acceleration,
                    f1.market_saturation,
                    f1.whitespace_score,
                    f1.prediction_mode,
                    f1.last_scored_at
                   FROM public.powerhouse_forecasts f1
                  WHERE (f1.status = ANY (ARRAY['active'::text, 'claimed'::text])) AND (o.company_key IS NOT NULL AND lower(f1.scope_key) = lower(o.company_key) OR o.topic_key IS NOT NULL AND f1.topic_key = o.topic_key OR o.person_key IS NOT NULL AND lower(f1.scope_key) = lower(o.person_key))
                  ORDER BY (COALESCE(f1.probability, 0::numeric) * COALESCE(f1.confidence, 0::numeric) * GREATEST(COALESCE(f1.first_mover_score, 1::numeric), 1::numeric)) DESC, f1.updated_at DESC
                 LIMIT 1) f ON true
          WHERE COALESCE(o.status, ''::text) <> ALL (ARRAY['closed'::text, 'won'::text, 'lost'::text])
        ), scored AS (
         SELECT b.opportunity_id,
            b.opportunity_key,
            b.subject_key,
            b.person_key,
            b.company_key,
            b.content_key,
            b.topic_key,
            b.campaign_key,
            b.stage,
            b.expected_value_eur,
            b.probability,
            b.confidence,
            b.expected_revenue_value,
            b.score_components,
            b.evidence,
            b.last_evidence_at,
            b.last_action_at,
            b.next_action_at,
            b.status,
            b.created_at,
            b.updated_at,
            b.person_name,
            b.person_company_name,
            b.role,
            b.linkedin_url,
            b.email,
            b.available_channels,
            b.relationship_warmth,
            b.decision_influence,
            b.aanleiding,
            b.company_intent_score,
            b.known_people,
            b.likely_decision_makers,
            b.forecast_id,
            b.forecast_probability,
            b.forecast_confidence,
            b.predicted_problem,
            b.predicted_buying_trigger,
            b.person_evidence,
            b.company_evidence,
            b.forecast_evidence,
            LEAST(1::numeric, GREATEST(0::numeric, 0.22 * COALESCE(b.probability, 0::numeric) + 0.15 * COALESCE(b.confidence, 0::numeric) + 0.18 * b.relationship_warmth + 0.12 * b.decision_influence + 0.16 * b.company_intent_score + 0.10 * COALESCE(b.forecast_probability, 0::numeric) + 0.07 * COALESCE(b.forecast_confidence, 0::numeric))) AS buying_window_score_raw,
            LEAST(1::numeric, GREATEST(0::numeric, 0.35 * COALESCE(b.confidence, 0::numeric) + 0.20 * b.person_evidence::numeric + 0.15 * b.company_evidence::numeric + 0.15 * b.forecast_evidence::numeric + 0.15 *
                CASE
                    WHEN b.last_evidence_at >= (now() - '30 days'::interval) THEN 1
                    ELSE 0
                END::numeric)) AS buying_window_confidence_raw
           FROM base b
        )
 SELECT opportunity_id,
    opportunity_key,
    subject_key,
    person_key,
    company_key,
    content_key,
    topic_key,
    campaign_key,
    stage,
    expected_value_eur,
    probability,
    confidence,
    expected_revenue_value,
    score_components,
    evidence,
    last_evidence_at,
    last_action_at,
    next_action_at,
    status,
    created_at,
    updated_at,
    person_name,
    person_company_name,
    role,
    linkedin_url,
    email,
    available_channels,
    relationship_warmth,
    decision_influence,
    aanleiding,
    company_intent_score,
    known_people,
    likely_decision_makers,
    forecast_id,
    forecast_probability,
    forecast_confidence,
    predicted_problem,
    predicted_buying_trigger,
    person_evidence,
    company_evidence,
    forecast_evidence,
    buying_window_score_raw,
    buying_window_confidence_raw,
    round(buying_window_score_raw, 4) AS buying_window_score,
    round(buying_window_confidence_raw, 4) AS buying_window_confidence,
    round(buying_window_score_raw * buying_window_confidence_raw, 4) AS commercial_progression_probability,
    round(GREATEST(0::numeric, COALESCE(expected_value_eur, 0::numeric) * buying_window_score_raw * buying_window_confidence_raw), 2) AS expected_commercial_value_eur,
    round((person_evidence + company_evidence + forecast_evidence +
        CASE
            WHEN NULLIF(TRIM(BOTH FROM COALESCE(aanleiding, ''::text)), ''::text) IS NOT NULL THEN 1
            ELSE 0
        END +
        CASE
            WHEN last_evidence_at >= (now() - '30 days'::interval) THEN 1
            ELSE 0
        END)::numeric / 5.0, 4) AS evidence_density,
    COALESCE(NULLIF(TRIM(BOTH FROM predicted_problem), ''::text), NULLIF(TRIM(BOTH FROM aanleiding), ''::text), NULLIF(TRIM(BOTH FROM predicted_buying_trigger), ''::text), ''::text) AS best_context,
        CASE
            WHEN buying_window_score_raw >= 0.72 THEN 'hot'::text
            WHEN buying_window_score_raw >= 0.55 THEN 'warm'::text
            WHEN buying_window_score_raw >= 0.38 THEN 'developing'::text
            ELSE 'research'::text
        END AS buying_window_state
   FROM scored s;
revoke all on public.powerhouse_buying_window_v2 from public, anon, authenticated;
grant select on public.powerhouse_buying_window_v2 to service_role;

-- 2-4 change single expressions in the live definitions. A definition that is not the expected
-- one stops the migration instead of being overwritten.
do $patch$
declare
  v_def text;
  v_old text;
  v_new text;
  r record;
begin
  for r in
    select * from (values
      -- 2. A verified consent boundary (contract of 4 November) is an observed state, not a failed
      --    source. It stays 'degraded', still counts as a gap, and expires after eight hours.
      ('public.powerhouse_data_spine_watchdog_v1(timestamptz)',
       $o$case when r.operational_state='HEALTHY' then 'observed' else 'error' end$o$,
       $n$case when r.operational_state in ('HEALTHY','CONSENT_LIMITED') then 'observed' else 'error' end$n$),
      ('public.bg_gezondheid_meten()',
       $o$'versheid',case when t.required_activity and t.laatst is null then 'fout'$o$,
       $n$'versheid',case when t.naam='ga4-analytics' and exists(select 1 from public.powerhouse_data_spine_health_v1 s where s.source_key='ga4-analytics' and s.operational_state='CONSENT_LIMITED') then 'waarschuwing' when t.required_activity and t.laatst is null then 'fout'$n$),
      -- 3. A dated owner decision not to publish has no publication left to prove.
      ('public.powerhouse_original_handoff_receipt_audit_v1(timestamptz)',
       $o$    if not v_provider_proven then$o$,
       $n$    if r.status='SKIPPED' and nullif(r.external_id,'') is null
       and nullif(btrim(r.evidence->>'no_publish_reason'),'') is not null
       and nullif(btrim(r.evidence->>'decided_at'),'') is not null then
      v_stage:='OWNER_DECIDED_NO_PUBLICATION';
      v_due:=null;
    elsif not v_provider_proven then$n$),
      ('public.powerhouse_original_handoff_receipt_audit_v1(timestamptz)',
       $o$      when v_stage='PUBLICATION_BLOCKED' then p_now$o$,
       $n$      when v_stage='OWNER_DECIDED_NO_PUBLICATION' then null
      when v_stage='PUBLICATION_BLOCKED' then p_now$n$),
      ('public.powerhouse_original_handoff_receipt_audit_v1(timestamptz)',
       $o$                when coalesce((excluded.evidence->>'deadline_overdue')::boolean,false)$o$,
       $n$                when excluded.evidence->>'next_stage'='OWNER_DECIDED_NO_PUBLICATION'
                  then 'NOT_APPLICABLE_OWNER_DECISION'
                when coalesce((excluded.evidence->>'deadline_overdue')::boolean,false)$n$),
      ('public.powerhouse_original_handoff_receipt_audit_v1(timestamptz)',
       $o$        when v_stage in ('PUBLICATION_BLOCKED','ORIGINAL_PUBLICATION_NOT_PROVEN')
          then$o$,
       $n$        when v_stage='OWNER_DECIDED_NO_PUBLICATION'
          then 'No publication on this date by dated owner decision; nothing to publish or prove.'
        when v_stage in ('PUBLICATION_BLOCKED','ORIGINAL_PUBLICATION_NOT_PROVEN')
          then$n$)
    ) p(fn,old_text,new_text)
  loop
    v_def:=pg_get_functiondef(to_regprocedure(r.fn));
    v_old:=r.old_text;
    v_new:=r.new_text;
    if v_def is null then raise exception 'RUNTIME_PATCH_FUNCTION_MISSING: %',r.fn; end if;
    if length(v_def)-length(replace(v_def,v_old,''))<>length(v_old) then
      raise exception 'RUNTIME_PATCH_ANCHOR_DRIFT: % / %',r.fn,left(v_old,80);
    end if;
    execute replace(v_def,v_old,v_new);
  end loop;

  -- 4. Forecasts closed as not testable (#6629) are no calibration debt; same rule as
  --    powerhouse_forecast_resolution_debt_v2. Expired forecasts without calibration still count.
  v_def:=pg_get_viewdef('public.powerhouse_revenue_flywheel_v1'::regclass,true);
  v_old:=$o$powerhouse_forecasts.horizon_end < (now() AT TIME ZONE 'Europe/Amsterdam'::text)::date AND NOT (EXISTS$o$;
  v_new:=$n$powerhouse_forecasts.horizon_end < (now() AT TIME ZONE 'Europe/Amsterdam'::text)::date AND COALESCE(powerhouse_forecasts.status, ''::text) <> 'invalidated'::text AND NOT (EXISTS$n$;
  if length(v_def)-length(replace(v_def,v_old,''))<>length(v_old) then
    raise exception 'RUNTIME_PATCH_ANCHOR_DRIFT: powerhouse_revenue_flywheel_v1';
  end if;
  execute 'create or replace view public.powerhouse_revenue_flywheel_v1 with (security_invoker=true) as '||replace(v_def,v_old,v_new);
end
$patch$;
revoke all on public.powerhouse_revenue_flywheel_v1 from public, anon, authenticated;
grant select on public.powerhouse_revenue_flywheel_v1 to service_role;
