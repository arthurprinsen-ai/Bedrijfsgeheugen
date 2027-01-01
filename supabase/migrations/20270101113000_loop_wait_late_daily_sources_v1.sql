-- Parent #4198. Follow-up on 20270101100000: the SEO wait test asked for today's technical audit
-- before that audit had run, so every morning would have shown a failure.
begin;
do $guard$
begin
  if (select md5(p.prosrc) from pg_proc p where p.oid='public.powerhouse_loop_wait_evidence_v1(text,timestamptz)'::regprocedure)
     is distinct from 'a1d650c0784d9e85f7bc362251b5ef61' then
    raise exception 'LOOP_WAIT_SOURCE_DRIFT';
  end if;
end
$guard$;

create or replace function public.powerhouse_loop_wait_evidence_v1(p_loop_key text, p_now timestamptz default now())
returns jsonb
language plpgsql
stable
security definer
set search_path to 'pg_catalog','public'
as $function$
declare
  f record; e jsonb; h record; g jsonb; v_proof jsonb;
  v_day date := (p_now at time zone 'Europe/Amsterdam')::date;
  v_deadline timestamptz := (((p_now at time zone 'Europe/Amsterdam')::date)::timestamp+interval '12 hours') at time zone 'Europe/Amsterdam';
  v_oldest date; v_waiting boolean := false; v_reason text := 'NO_RUNNING_TERM'; v_facts jsonb := '{}'::jsonb;
  v_unexecuted integer; v_live integer; v_last_live timestamptz;
  v_gsc date; v_ga4 date; v_bad integer;
begin
  if p_loop_key in ('daily-compound-learning','revenue-flywheel') then
    select * into f from public.powerhouse_revenue_flywheel_v1 limit 1;
    e := f.forecast_calibration_evidence;
    select min(x.horizon_end) into v_oldest
    from public.powerhouse_forecasts x
    where x.horizon_end<v_day and coalesce(x.status,'')<>'invalidated'
      and not exists (select 1 from public.powerhouse_forecast_calibration c where c.forecast_id=x.forecast_id);
    -- Each forecast needs its exact open review with a future date; ninety days is the hard end.
    v_waiting := coalesce(
      (e->>'horizon_uncalibrated')::integer>0
      and (e->>'exact_lineage')::integer=(e->>'horizon_uncalibrated')::integer
      and (e->>'deadline_due')::integer=0 and (e->>'deadline_unknown')::integer=0
      and (e->>'lineage_unverified')::integer=0 and (e->>'obligation_not_open')::integer=0
      and (e->>'no_review_evidence')::integer=0
      and (e->>'next_verified_deadline')::timestamptz>p_now
      and v_oldest>=v_day-90
      and not f.outcome_gap and not f.experiment_decision_gap,false);
    v_reason := case when v_waiting then 'FORECAST_REVIEWS_SCHEDULED' else 'FORECAST_REVIEW_OVERDUE_OR_OTHER_GAP' end;
    v_facts := jsonb_build_object('forecast_evidence',e,'oldest_horizon_end',v_oldest,'max_wait_days',90,
      'outcome_gap',f.outcome_gap,'experiment_decision_gap',f.experiment_decision_gap);

  elsif p_loop_key='one-brain-reconcile' then
    -- The health view has its own RED for broken wiring, schedulers and lineage.
    select * into h from public.powerhouse_one_brain_runtime_health_v1 limit 1;
    v_waiting := coalesce(h.architecture_state in ('GREEN','AMBER') and h.inactive_or_missing_jobs=0
      and h.structural_lineage_gaps=0 and h.recent_content_auth_errors=0,false);
    v_reason := case when v_waiting then 'HEALTH_VIEW_REPORTS_'||h.architecture_state else 'HEALTH_VIEW_REPORTS_STRUCTURAL_FAILURE' end;
    v_facts := jsonb_build_object('architecture_state',h.architecture_state,'learning_state',h.learning_state,
      'current_runtime_errors',h.current_runtime_errors,'content_loop_state',h.content_loop_state);

  elsif p_loop_key='full-cycle-production-proof' then
    select x.evidence into v_proof from public.powerhouse_runtime_events x
    where x.source='powerhouse_full_cycle_production_proof' and x.subject_key=v_day::text
    order by x.occurred_at desc limit 1;
    v_waiting := coalesce(p_now<v_deadline
      and v_proof->>'required_sources_healthy'='true' and v_proof->>'predictive_healthy'='true'
      and v_proof#>>'{daily_execution_guard,autonomous_growth_revenue,healthy}'='true'
      and (v_proof#>>'{daily_execution_guard,publication_proof,blocking_count}')::integer>0
      and not exists (select 1 from jsonb_array_elements(v_proof#>'{daily_execution_guard,publication_proof,blocking}') b
                      where b->>'status' in ('BLOCKED','FAILED')),false);
    v_reason := case when v_waiting then 'PUBLICATION_DAY_STILL_RUNNING' else 'PUBLICATION_MISSED_OR_SOURCE_UNHEALTHY' end;
    v_facts := jsonb_build_object('deadline',v_deadline,'publication_proof',v_proof#>'{daily_execution_guard,publication_proof}');

  elsif p_loop_key='content-closed-loop' then
    v_waiting := p_now<v_deadline
      and coalesce((public.powerhouse_content_handoff_backlog_v1(p_now)->>'recent_overdue')::integer,1)=0
      and (select count(*) from public.content_publication_obligations c
           where c.tenant_id='canonical' and c.publication_date=v_day
             and c.channel in ('blog','instagram','linkedin_company','linkedin_personal'))=4
      and not exists (select 1 from public.content_publication_obligations c
           where c.tenant_id='canonical' and c.publication_date=v_day
             and c.channel in ('blog','instagram','linkedin_company','linkedin_personal')
             and c.status in ('BLOCKED','FAILED'));
    v_reason := case when v_waiting then 'PUBLICATION_DAY_STILL_RUNNING' else 'PUBLICATION_MISSED_OR_BLOCKED' end;
    v_facts := jsonb_build_object('deadline',v_deadline);

  elsif p_loop_key='seo-opportunity-resolver' then
    select evidence into g from public.powerhouse_loop_assurance_receipts_v1
    where loop_key=p_loop_key and stage='guard';
    -- Work that nobody picked up for fourteen days is a failure, not a wait.
    select count(*) filter (where status in ('suggested','accepted') and run_date<v_day-14),
           count(*) filter (where status='done' and evidence->>'state'='WEBSITE_CHANGE_LIVE_PROVEN_METRICS_DUE'
             and evidence->>'public_page_http_status'='200' and nullif(evidence->>'owner_change_merge_sha','') is not null),
           max((evidence->>'execution_acked_at')::timestamptz) filter (where status='done'
             and evidence->>'state'='WEBSITE_CHANGE_LIVE_PROVEN_METRICS_DUE' and evidence->>'public_page_http_status'='200'
             and nullif(evidence->>'owner_change_merge_sha','') is not null)
      into v_unexecuted,v_live,v_last_live
    from public.powerhouse_content_recommendations
    where recommendation_type='seo_money_page_update' and target_channel='website';
    -- Providers deliver later than the day itself: Search Console up to 5 days, GA4 up to 3.
    -- The daily archive row is checked once and never revisited, so Search Console is read at its source.
    select max(z.datum) into v_gsc from public.bg_zoekprestaties z where z.datum<=v_day;
    select max(metric_date) into v_ga4
    from public.powerhouse_growth_source_daily_v1
    where tenant_id='bedrijfsgeheugen' and source_key='ga4' and metric_date between v_day-30 and v_day
      and quality not like 'MISSING%' and quality not like 'STALE%' and quality not like 'AWAITING%' and quality<>'EMPTY_SOURCE_BATCH';
    -- The technical audit and the page measurement arrive during the day. Each needs a good row in the last two days.
    select count(*) into v_bad
    from unnest(array['technical_seo_audit','seo_keyword_provider','website_page_cro']) k(source_key)
    where not exists (select 1 from public.powerhouse_growth_source_daily_v1 d
      where d.tenant_id='bedrijfsgeheugen' and d.source_key=k.source_key and d.metric_date between v_day-2 and v_day
        and d.quality not like 'MISSING%' and d.quality not like 'STALE%' and d.quality<>'EMPTY_SOURCE_BATCH');
    v_waiting := coalesce(g->>'consumer_ack_exact'='true' and (g->>'keyword_rows_7d')::integer>0
      and v_unexecuted=0 and v_live>0 and v_last_live>=p_now-interval '45 days' and v_bad=0
      and v_gsc>=v_day-5 and v_ga4>=v_day-3,false);
    v_reason := case when v_waiting then 'EXECUTED_PAGE_CHANGES_AWAIT_MEASUREMENT'
      when v_unexecuted>0 then 'SEO_PAGE_WORK_NOT_EXECUTED' else 'SEO_SOURCE_ACK_OR_EXECUTION_MISSING' end;
    v_facts := jsonb_build_object('unexecuted_over_14_days',v_unexecuted,'live_page_changes',v_live,
      'last_live_change_at',v_last_live,'search_console_latest',v_gsc,'ga4_latest',v_ga4,'own_sources_incomplete',v_bad,
      'outcome_proven',false);
  end if;
  return jsonb_build_object('contract','powerhouse-loop-wait-evidence-v1','waiting',v_waiting,'reason',v_reason,
    'facts',v_facts,'checked_at',p_now,'is_not_success',true);
end;
$function$;
revoke all on function public.powerhouse_loop_wait_evidence_v1(text,timestamptz) from public,anon,authenticated;
grant execute on function public.powerhouse_loop_wait_evidence_v1(text,timestamptz) to service_role;
commit;
