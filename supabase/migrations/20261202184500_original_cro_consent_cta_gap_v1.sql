-- Only a consented, non-robot click is eligible for the CTA gap hypothesis.
-- Ordinary clicks still require CTA eligibility verification. Reassert the original browser-role and service-role privileges.
CREATE OR REPLACE VIEW public.powerhouse_cro_site_signal_v1 WITH (security_invoker=true) AS
WITH raw AS (
 SELECT pad,
 count(*) AS total_events_7d,
 count(*) FILTER (WHERE is_robot IS TRUE) AS robot_events_7d,
 count(*) FILTER (WHERE is_robot IS FALSE AND gebeurtenis='pagina') AS nonrobot_page_events_7d,
 count(*) FILTER (WHERE is_robot IS FALSE AND toestemming IS TRUE AND gebeurtenis='pagina') AS consented_page_events_7d,
 count(*) FILTER (WHERE is_robot IS FALSE AND gebeurtenis='klik') AS nonrobot_click_events_7d,
 count(*) FILTER (WHERE is_robot IS FALSE AND toestemming IS TRUE AND gebeurtenis='klik') AS consented_click_events_7d,
 count(*) FILTER (WHERE is_robot IS FALSE AND event_uid IS NOT NULL) AS persisted_receipts_7d,
 max(ontvangen_op) AS last_event_at
 FROM public.bg_interacties
 WHERE gebied='site' AND ontvangen_op>=now()-interval '7 days'
 AND pad LIKE '/%' AND length(pad)<=180
 GROUP BY pad
), growth AS (
 SELECT substring(canonical FROM length('https://www.bedrijfsgeheugen.nl')+1) AS pad,
 count(*) FILTER (WHERE is_robot IS FALSE AND event_type IN
 ('primary_cta_click','secondary_cta_click','money_link_click','cta_click')) AS cta_events_7d
 FROM public.growth_events
 WHERE occurred_at>=now()-interval '7 days'
 AND canonical LIKE 'https://www.bedrijfsgeheugen.nl/%'
 GROUP BY 1
)
SELECT
 'website'::text AS source_channel,r.pad AS content_key,
 r.total_events_7d,r.robot_events_7d,r.nonrobot_page_events_7d,
 r.consented_page_events_7d,r.nonrobot_click_events_7d,
 r.consented_click_events_7d,r.persisted_receipts_7d,
 coalesce(g.cta_events_7d,0::bigint) AS observed_cta_events_7d,
 round(100.0*r.robot_events_7d/nullif(r.total_events_7d,0),1) AS flagged_robot_event_pct_7d,
 (r.consented_click_events_7d>0 AND coalesce(g.cta_events_7d,0)=0) AS cta_mapping_gap_signal,
 CASE
 WHEN r.consented_page_events_7d<30 THEN 'LOW_CONSENTED_SAMPLE'
 WHEN r.consented_click_events_7d>0 AND coalesce(g.cta_events_7d,0)=0
 THEN 'CTA_MAPPING_GAP_REQUIRES_VERIFICATION'
 ELSE 'OBSERVATIONAL_ONLY_EXPERIMENT_REQUIRED'
 END AS evidence_status,
 CASE
 WHEN r.consented_click_events_7d>0 AND coalesce(g.cta_events_7d,0)=0
 THEN 'AUDIT_ORIGINAL_CONSENTED_CTA_BRIDGE'
 WHEN r.consented_page_events_7d<30
 THEN 'IMPROVE_MEASUREMENT_COVERAGE_WITHOUT_BYPASSING_CONSENT'
 ELSE 'PROPOSE_SINGLE_VARIABLE_CONTROLLED_CRO_EXPERIMENT'
 END AS suggested_action,
 r.last_event_at
FROM raw r LEFT JOIN growth g ON g.pad=r.pad;
REVOKE ALL ON public.powerhouse_cro_site_signal_v1 FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.powerhouse_cro_site_signal_v1 TO service_role;
