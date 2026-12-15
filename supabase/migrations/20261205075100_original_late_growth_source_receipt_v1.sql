-- Release review candidate for Bedrijfsgeheugen. Not applied to production.
-- Repairs source receipts only. Growth/Market application evidence stays independent.
-- Review incident https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198
BEGIN;

DO $check$
BEGIN
  IF md5(pg_get_functiondef('public.powerhouse_daily_source_consume_v1(date)'::regprocedure))
       IS DISTINCT FROM 'ded71fea1d003780878b6b69fdc1157c'
     OR md5(pg_get_functiondef('public.powerhouse_content_closed_loop_tick_v1(timestamp with time zone)'::regprocedure))
       IS DISTINCT FROM '574632cc7c09b56a7f84097ff26ab574' THEN
    RAISE EXCEPTION 'GROWTH_SOURCE_REVIEW_BASE_CHANGED';
  END IF;
END;
$check$;

CREATE OR REPLACE FUNCTION public.powerhouse_daily_source_consume_v1(p_day date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
 v_day date:=(now() at time zone 'Europe/Amsterdam')::date;
 v_historical boolean:=p_day<v_day-2;
 v_manifest jsonb; v_hash text; v_brain public.brain_obligations%rowtype;
 v_views bigint:=0; v_cta bigint:=0; v_leads bigint:=0; v_gaps int:=0; v_source_count int:=0;
 v_posts_live bigint:=0; v_posts_numeric bigint:=0; v_posts_total bigint:=0;
 v_accepted boolean:=false; v_action text; v_report jsonb; v_now timestamptz:=now();
 v_cro jsonb:='{}'::jsonb; v_cro_state text:='UNVERIFIED';
 v_cro_error text:=null;
 v_cro_hour text:=to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24');
BEGIN
 IF p_day IS NULL OR p_day>v_day THEN
   RAISE EXCEPTION 'SOURCE_CONSUMER_DAY_OUT_OF_BOUNDS' USING errcode='22023';
 END IF;
 SELECT * INTO v_brain FROM public.brain_obligations
 WHERE obligation_type='GROWTH_SOURCE_DAILY_HANDOFF'
 AND capability_id='website-seo-dataforseo-ai-cro'
 AND business_entity='bedrijfsgeheugen.nl:bedrijfsgeheugen'
 AND business_period=p_day::text AND business_timezone='Europe/Amsterdam'
 FOR UPDATE;
 IF v_historical AND NOT EXISTS (
   SELECT 1 FROM public.brain_obligations
   WHERE id=v_brain.id AND obligation_type='GROWTH_SOURCE_DAILY_HANDOFF'
      AND capability_id='website-seo-dataforseo-ai-cro'
      AND business_entity='bedrijfsgeheugen.nl:bedrijfsgeheugen'
      AND business_timezone='Europe/Amsterdam'
      AND state='OPEN'
      AND evidence->>'tenant_id'='bedrijfsgeheugen'
      AND evidence->>'contract'='original-daily-growth-source-one-loop-v1'
      AND evidence->>'stage'='SOURCE_PERSISTED_AWAIT_ORIGINAL_BRAIN_READBACK'
      AND evidence->'revision_requires_new_ack'='true'::jsonb
      AND evidence#>'{consumer_ack,accepted}'='false'::jsonb
      AND evidence#>'{previous_consumer_ack,accepted}'='true'::jsonb
      AND evidence#>>'{previous_consumer_ack,consumer}'='original powerhouse-content-orchestrator-140'
      AND evidence#>>'{previous_consumer_ack,consumed_revision}'=evidence->>'previous_source_revision'
      AND evidence->>'source_revision' ~ '^[0-9a-f]{64}$'
      AND evidence->>'source_revision'<>evidence->>'previous_source_revision'
 ) THEN
   RAISE EXCEPTION 'SOURCE_CONSUMER_DAY_OUT_OF_BOUNDS' USING errcode='22023';
 END IF;

 SELECT jsonb_agg(jsonb_build_object(
   'source_key',source_key,'quality',quality,'observed_at',source_observed_at,
   'metrics',metrics,'raw_source_revision',evidence->>'source_revision',
   'authority',evidence->>'authority') ORDER BY source_key),
   count(*)::int,
   count(*) FILTER(WHERE quality LIKE 'MISSING%' OR quality LIKE 'PUBLICATION_UNVERIFIED%' OR quality='PARTIAL_POST_METRICS'
       OR quality='AWAITING_PROVIDER')::int
 INTO v_manifest,v_source_count,v_gaps
 FROM public.powerhouse_growth_source_daily_v1
 WHERE tenant_id='bedrijfsgeheugen' AND metric_date=p_day;

 IF v_manifest IS NOT NULL THEN
   v_hash:=encode(sha256(convert_to(v_manifest::text,'UTF8')),'hex');
 END IF;
 v_accepted:=v_brain.id IS NOT NULL AND v_manifest IS NOT NULL
             AND v_source_count>=8
             AND v_brain.evidence->>'source_revision'=v_hash
             AND v_brain.payload_sha256=coalesce(
               v_brain.evidence->>'original_identity_sha256',v_brain.payload_sha256)
             AND v_brain.state='OPEN';
 IF v_historical AND NOT v_accepted THEN
   RAISE EXCEPTION 'HISTORICAL_GROWTH_REVISION_READBACK_MISMATCH' USING errcode='22023';
 END IF;

 SELECT coalesce((metrics->>'page_views')::bigint,0),
        coalesce((metrics->>'cta_clicks')::bigint,0),
        coalesce((metrics->>'leads')::bigint,0)
 INTO v_views,v_cta,v_leads
 FROM public.powerhouse_growth_source_daily_v1
 WHERE tenant_id='bedrijfsgeheugen' AND metric_date=p_day
   AND source_key='website_page_cro' AND quality='OBSERVED';
 IF NOT FOUND THEN v_views:=0;v_cta:=0;v_leads:=0;END IF;

 -- Original post rows join the same immutable BRAIN source revision.
 SELECT coalesce((metrics->>'provider_live_proven')::bigint,0),
        coalesce((metrics->>'posts_with_numeric_linked_provider_metrics')::bigint,0),
        coalesce((metrics->>'original_post_obligations')::bigint,0)
 INTO v_posts_live,v_posts_numeric,v_posts_total
 FROM public.powerhouse_growth_source_daily_v1
 WHERE tenant_id='bedrijfsgeheugen' and metric_date=p_day
   and source_key='posts_publication_and_metrics';
 IF NOT FOUND THEN v_posts_live:=0;v_posts_numeric:=0;v_posts_total:=0;END IF;
 -- Existing original ONE BRAIN / CRO consumer observes all three live source
 -- diagnostics; no second scheduler, collector, sender or data store.
 IF v_historical THEN
   v_cro_state:='HISTORICAL_SOURCE_RECEIPT_ONLY';
 ELSE
 BEGIN
   SELECT jsonb_build_object(
     'site',(SELECT jsonb_build_object(
       'pages_7d',count(*),
       'low_consented_sample_pages',count(*) FILTER (WHERE evidence_status='LOW_CONSENTED_SAMPLE'),
       'cta_mapping_gap_pages',count(*) FILTER (WHERE cta_mapping_gap_signal),
       'last_event_at',max(last_event_at),
       'next_safe_action',CASE WHEN count(*) FILTER(WHERE cta_mapping_gap_signal)>0
         THEN 'AUDIT_ORIGINAL_CTA_MAPPING_AND_CONSENT'
         ELSE 'CHECK_CONSENTED_SAMPLE_BEFORE_CONTROLLED_TEST' END)
       FROM public.powerhouse_cro_site_signal_v1),
     'social',(SELECT jsonb_build_object(
       'post_metrics_7d',count(*),
       'partial_metric_scope_posts',count(*) FILTER(WHERE evidence_status IN
         ('PARTIAL_SCOPE_NO_COMPARABLE_IMPRESSIONS','DISTRIBUTION_METRIC_UNAVAILABLE')),
       'last_provider_observed_at',max(provider_observed_at),
       'next_safe_action','RECHECK_ORIGINAL_PROVIDER_METRIC_SCOPE_AND_CONTROL')
       FROM public.powerhouse_cro_post_signal_v1),
     'email',(SELECT jsonb_build_object(
       'strategies',count(*),
       'historical_reported_sends',sum(reported_sends),
       'verified_send_readbacks_7d',max(verified_send_readbacks_7d),
       'last_learning_recomputed_at',max(stats_updated_at),
       'active_suppressions',max(active_suppressions),
       'next_safe_action',CASE WHEN coalesce(max(verified_send_readbacks_7d),0)=0
         THEN 'RESTORE_ORIGINAL_AUTHORIZED_EMAIL_PROVIDER_READBACK'
         ELSE 'RECONCILE_ORIGINAL_EMAIL_LEARNING_AND_TEST_WITH_CONTROL' END)
       FROM public.powerhouse_cro_email_signal_v1),
     'truth','SOURCE_ONLY_NO_EXECUTED_EXPERIMENT_OR_REVENUE')
   INTO v_cro;
   v_cro_state:='SOURCE_DIAGNOSTICS_READBACK';
 EXCEPTION WHEN OTHERS THEN
   v_cro_state:='SOURCE_READBACK_UNVERIFIED';
   v_cro_error:=sqlstate;
   v_cro:='{}'::jsonb;
 END;
 END IF;
 v_action:=CASE
   WHEN v_historical THEN 'HISTORICAL_SOURCE_RECEIPT_ONLY'
   WHEN NOT v_accepted THEN 'SOURCE_REVISION_MISMATCH_OR_PRODUCER_MISSING_RETRY_ORIGINAL_175'
   -- The daily page rollup has no denominator for the same consented cohort.
   WHEN v_views>=10 THEN 'WAIT_COMPARABLE_CONSENTED_CRO_SAMPLE'
   ELSE 'CONTINUE_SOURCE_BACKED_CRO_MEASUREMENT' END;
 IF v_brain.id IS NOT NULL AND v_brain.state='OPEN' THEN
   UPDATE public.brain_obligations SET
      evidence=coalesce(evidence,'{}'::jsonb)||jsonb_build_object(
       'stage',CASE WHEN v_accepted THEN 'ORIGINAL_BRAIN_INPUT_ACCEPTED_WAIT_CRO_OUTCOME'
                    ELSE 'SOURCE_REVISION_MISMATCH_RETRY' END,
       'consumer_ack',jsonb_build_object('accepted',v_accepted,
           'consumed_revision',CASE WHEN v_accepted THEN v_hash ELSE null END,
           'consumed_at',CASE WHEN v_accepted THEN v_now ELSE null END,
           'consumer','original powerhouse-content-orchestrator-140'),
       'analysis',jsonb_build_object(
          'source_revision',v_hash,'source_count',v_source_count,
          'incomplete_sources',v_gaps,'observed_page_views',v_views,
          'observed_cta_clicks',v_cta,'observed_leads',v_leads,
          'original_post_obligations',v_posts_total,'provider_live_posts',v_posts_live,
          'posts_with_verified_numeric_metrics',v_posts_numeric,
          'post_optimization_recommendation',case
            when v_historical then 'HISTORICAL_SOURCE_RECEIPT_ONLY'
            when not v_accepted then 'WAIT_CORRECT_BRAIN_SOURCE_REVISION'
            when v_posts_live=0 then 'WAIT_PROVEN_ORIGINAL_PROVIDER_POST'
            when v_posts_numeric<v_posts_live then 'COLLECT_SOURCE_LINKED_PROVIDER_POST_METRICS'
            else 'PROPOSE_REVERSIBLE_POST_HOOK_CTA_HOLDOUT_TEST' end,
          'recommended_safe_action',v_action,
          'comparable_consent_cohort_verified',false,
          'cro_diagnostic_readback',jsonb_build_object(
             'status',v_cro_state,'checked_hour_utc',v_cro_hour,
             'observations',v_cro,'failure_sqlstate',v_cro_error,
             'effect_verified',false),
          'actual_cro_experiment_executed',false,
          'causal_lift_or_revenue_proven',false),
       'next_action',v_action,
       'experiment_state','PROPOSED_OR_WAITING_NOT_EXECUTED',
       'heartbeat_consumer_expected',true),
      updated_at=v_now,version=version+1
   WHERE id=v_brain.id AND state='OPEN'
   AND (evidence#>>'{consumer_ack,consumed_revision}' IS DISTINCT FROM v_hash
       OR evidence#>>'{analysis,recommended_safe_action}' IS DISTINCT FROM v_action
       OR evidence#>>'{analysis,cro_diagnostic_readback,checked_hour_utc}' IS DISTINCT FROM v_cro_hour
       OR evidence#>>'{analysis,cro_diagnostic_readback,status}' IS DISTINCT FROM v_cro_state
       OR (evidence#>>'{consumer_ack,accepted}')::boolean IS DISTINCT FROM v_accepted);
 END IF;

 v_report:=jsonb_build_object('contract','original-daily-growth-source-one-loop-v1',
   'source_day',p_day,'tenant_id','bedrijfsgeheugen','consumer_accepted',v_accepted,
   'consumer_source_revision',CASE WHEN v_accepted THEN v_hash ELSE null END,
   'source_rows',v_source_count,'missing_or_unverified_sources',v_gaps,
   'next_safe_cro_action',v_action,
   'comparable_consent_cohort_verified',false,
   'cro_diagnostic_readback',jsonb_build_object(
      'status',v_cro_state,'checked_hour_utc',v_cro_hour,
      'observations',v_cro,'failure_sqlstate',v_cro_error,
      'effect_verified',false),
   'provider_live_posts',v_posts_live,
   'posts_with_verified_numeric_metrics',v_posts_numeric,'independent_source_rechecked',true,
   'actual_experiment_not_claimed',true,'outcome_and_learning_still_pending',true);
 INSERT INTO public.powerhouse_runtime_events(
 dedupe_key,event_type,source,subject_key,channel,occurred_at,
 evidence,context,state,data_quality,confidence,updated_at)
 VALUES('original-growth-source-consumer:'||p_day,
 'original_daily_growth_source_consumer','powerhouse-content-orchestrator-140',
 'bedrijfsgeheugen.nl','website',v_now,v_report,
 jsonb_build_object('original_producer','powerhouse-growth-source-175',
  'original_consumer','ONE BRAIN + Heartbeat #140','source_day',p_day,'no_new_schedule',true),
 CASE WHEN v_accepted THEN 'observed' ELSE 'error' END,
 CASE WHEN v_accepted AND v_gaps=0 AND v_cro_state='SOURCE_DIAGNOSTICS_READBACK' THEN 'VERIFIED' ELSE 'PARTIAL' END,
 CASE WHEN v_accepted THEN 1 ELSE 0.4 END,v_now)
 ON CONFLICT(dedupe_key) DO UPDATE SET occurred_at=excluded.occurred_at,
 evidence=excluded.evidence,context=excluded.context,state=excluded.state,
 data_quality=excluded.data_quality,confidence=excluded.confidence,updated_at=v_now;
 RETURN v_report;
END;
$function$;

CREATE OR REPLACE FUNCTION public.powerhouse_content_closed_loop_tick_v1(p_now timestamp with time zone DEFAULT now())
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog', 'net', 'vault'
AS $function$
declare
  v_request bigint;
  v_date date := (p_now at time zone 'Europe/Amsterdam')::date;
  v_token text;
  v_source_offset integer;
  v_late_day date;
begin
  begin
    perform public.powerhouse_reconcile_content_outcomes_v1(v_date);
  exception when others then
    raise warning 'CONTENT_OUTCOME_RECONCILE_ISOLATED: % %', sqlstate, left(sqlerrm, 240);
    begin
      insert into public.bg_gezondheid(gemeten_op, onderdeel, soort, status, detail, gegevens)
      values (now(), 'powerhouse-content-closed-loop-tick', 'reconciliation', 'fout', left(sqlerrm,360),
        jsonb_build_object('run_date',v_date::text,'stage','reconcile_pre','isolated',true));
    exception when others then
      raise warning 'CONTENT_RECONCILE_DIAGNOSTIC_WRITE_FAILED: %', sqlstate;
    end;
  end;

  begin
    perform public.powerhouse_measure_content_outcomes_v1(p_now);
  exception when others then
    raise warning 'CONTENT_OUTCOME_MEASURE_ISOLATED: % %', sqlstate, left(sqlerrm, 240);
    begin
      insert into public.bg_gezondheid(gemeten_op, onderdeel, soort, status, detail, gegevens)
      values (now(), 'powerhouse-content-closed-loop-tick', 'measurement', 'fout', left(sqlerrm,360),
        jsonb_build_object('run_date',v_date::text,'stage','measure','isolated',true));
    exception when others then
      raise warning 'CONTENT_MEASURE_DIAGNOSTIC_WRITE_FAILED: %', sqlstate;
    end;
  end;

  begin
    perform public.powerhouse_report_missed_publications_v1(p_now);
  exception when others then
    raise warning 'CONTENT_MISSED_PUBLICATION_REPORT_ISOLATED: % %', sqlstate, left(sqlerrm, 240);
    begin
      insert into public.bg_gezondheid(gemeten_op, onderdeel, soort, status, detail, gegevens)
      values (now(), 'powerhouse-content-closed-loop-tick', 'missed-publication-report', 'fout', left(sqlerrm,360),
        jsonb_build_object('run_date',v_date::text,'stage','missed_report','isolated',true));
    exception when others then
      raise warning 'CONTENT_MISSED_REPORT_DIAGNOSTIC_WRITE_FAILED: %', sqlstate;
    end;
  end;

  begin
    perform public.powerhouse_recover_stuck_publications_v1(p_now);
  exception when others then
    raise warning 'CONTENT_STUCK_RECOVERY_ISOLATED: % %', sqlstate, left(sqlerrm, 240);
    begin
      insert into public.bg_gezondheid(gemeten_op, onderdeel, soort, status, detail, gegevens)
      values (now(), 'powerhouse-content-closed-loop-tick', 'stuck-recovery', 'fout', left(sqlerrm,360),
        jsonb_build_object('run_date',v_date::text,'stage','stuck_recovery','isolated',true));
    exception when others then
      raise warning 'CONTENT_STUCK_RECOVERY_DIAGNOSTIC_WRITE_FAILED: %', sqlstate;
    end;
  end;

  -- Existing hourly scheduler #140 performs end-to-end original receipt audit,
  -- without a new worker, publisher, experiment scheduler or provider write.
  begin
    perform public.powerhouse_original_handoff_receipt_audit_v1(p_now);
  exception when others then
    raise warning 'ORIGINAL_HANDOFF_RECEIPT_AUDIT_FAILED: % %',sqlstate,left(sqlerrm,240);
    insert into public.bg_gezondheid(gemeten_op,onderdeel,soort,status,detail,gegevens)
    values (p_now,'powerhouse-original-handoff-ack',
      'receipt-audit','fout','Original handoff audit failed; no terminal success claimed.',
      jsonb_build_object('source','powerhouse-content-closed-loop-tick-v1',
        'sqlstate',sqlstate,'error',left(sqlerrm,240),
        'original_event','P0_END_TO_END_CLOSURE_20261109',
        'repair_owner','original Powerhouse operator','verified',false));
  end;


  -- ONE ORIGINAL #140: read what the original #175 wrote into BRAIN,
  -- verify immutable source revision, and route CRO/Heartbeat without
  -- creating another cron, publisher or unsafe experiment executor.
  for v_source_offset in 0..1 loop
    begin
      perform public.powerhouse_daily_source_consume_v1(v_date-v_source_offset);
    exception when others then
      insert into public.bg_gezondheid(gemeten_op,onderdeel,soort,status,detail,gegevens)
      values(p_now,'powerhouse-daily-source-one-loop-v1','original-brain-consumer',
        'fout','Original BRAIN input/consumer ACK failed; original #140 stays active.',
        jsonb_build_object('source_day',(v_date-v_source_offset)::text,
          'owner','original-content-orchestrator-140','sqlstate',sqlstate,'error',left(sqlerrm,240)));
    end;
  end loop;
  -- Drain late corrections in the same scheduled tick.
  IF v_date=(now() at time zone 'Europe/Amsterdam')::date THEN
    FOR v_late_day IN
      SELECT candidate.business_period::date
      FROM public.brain_obligations AS candidate
      CROSS JOIN LATERAL (
        SELECT count(*) AS source_count,
          encode(sha256(convert_to(jsonb_agg(jsonb_build_object(
            'source_key',source_key,'quality',quality,'observed_at',source_observed_at,
            'metrics',metrics,'raw_source_revision',evidence->>'source_revision',
            'authority',evidence->>'authority') ORDER BY source_key)::text,'UTF8')),'hex') AS revision
        FROM public.powerhouse_growth_source_daily_v1
        WHERE tenant_id='bedrijfsgeheugen'
          AND metric_date=CASE WHEN pg_input_is_valid(candidate.business_period,'date')
            THEN candidate.business_period::date END
      ) AS archive
      WHERE obligation_type='GROWTH_SOURCE_DAILY_HANDOFF'
      AND capability_id='website-seo-dataforseo-ai-cro'
      AND business_entity='bedrijfsgeheugen.nl:bedrijfsgeheugen'
      AND business_timezone='Europe/Amsterdam'
      AND state='OPEN'
      AND evidence->>'tenant_id'='bedrijfsgeheugen'
      AND evidence->>'contract'='original-daily-growth-source-one-loop-v1'
      AND evidence->>'stage'='SOURCE_PERSISTED_AWAIT_ORIGINAL_BRAIN_READBACK'
      AND evidence->'revision_requires_new_ack'='true'::jsonb
      AND evidence#>'{consumer_ack,accepted}'='false'::jsonb
      AND evidence#>'{previous_consumer_ack,accepted}'='true'::jsonb
      AND evidence#>>'{previous_consumer_ack,consumer}'='original powerhouse-content-orchestrator-140'
      AND evidence#>>'{previous_consumer_ack,consumed_revision}'=evidence->>'previous_source_revision'
      AND evidence->>'source_revision' ~ '^[0-9a-f]{64}$'
      AND evidence->>'source_revision'<>evidence->>'previous_source_revision'
        AND business_period ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        AND business_period<(v_date-2)::text
        AND archive.source_count>=8
        AND archive.revision=candidate.evidence->>'source_revision'
        AND candidate.payload_sha256=coalesce(
          candidate.evidence->>'original_identity_sha256',candidate.payload_sha256)
      ORDER BY updated_at,id
      LIMIT 2
    LOOP
      BEGIN
        PERFORM public.powerhouse_daily_source_consume_v1(v_late_day);
      EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'LATE_SOURCE_READBACK_DEFERRED % %',v_late_day,sqlstate;
      END;
    END LOOP;
  END IF;
  begin
    perform public.powerhouse_commercial_intelligence_heartbeat_v1(v_date);
  exception when others then
    insert into public.bg_gezondheid(gemeten_op,onderdeel,soort,status,detail,gegevens)
    values(p_now,'powerhouse-daily-source-one-loop-v1','original-heartbeat-consumer',
      'fout','Original Heartbeat input readback failed; original #140 stays active.',
      jsonb_build_object('source_day',v_date::text,
        'owner','original-heartbeat','sqlstate',sqlstate,'error',left(sqlerrm,240)));
  end;

  -- Auth/security and provider dispatch errors are deliberately NOT caught.
  v_token := nullif(trim(public.bg_geheim('powerhouse_daily_scheduler_token')), '');
  if v_token is null then
    raise exception 'CONTENT_LOOP_SCHEDULER_TOKEN_UNAVAILABLE';
  end if;
  select net.http_post(
    url := 'https://adhjwmvyoixzjtmiroln.supabase.co/functions/v1/powerhouse-content-loop',
    headers := jsonb_build_object('content-type','application/json','x-powerhouse-token',v_token),
    body := jsonb_build_object('runDate',v_date::text),
    timeout_milliseconds := 120000
  ) into v_request;
  return v_request;
end
$function$;

-- Preserve the existing service-only execute permissions explicitly.
REVOKE EXECUTE ON FUNCTION public.powerhouse_daily_source_consume_v1(date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.powerhouse_content_closed_loop_tick_v1(timestamp with time zone) FROM PUBLIC, anon, authenticated;

COMMIT;
