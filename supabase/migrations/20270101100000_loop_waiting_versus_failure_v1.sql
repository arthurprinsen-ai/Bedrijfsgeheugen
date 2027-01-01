-- Parent #4198. The loop board could not tell "a term has passed" from "a term is still running".
-- Delegated by Arthur on 31 December 2026: solve it, decide yourself. A real failure stays RED,
-- nothing waiting becomes GREEN, and guard_pass is never rewritten.
begin;
do $guard$
declare r record;
begin
  for r in select * from (values
    ('public.powerhouse_refresh_loop_assurance_v1(timestamptz)','f26da4088fe18a663d48f4ccfb8b4a02'),
    ('public.powerhouse_close_unmeasurable_windows_v1(timestamptz,integer)','260b97954cdc71b3f82e915c7f5959de')
  ) v(signature,expected) loop
    if (select md5(p.prosrc) from pg_proc p where p.oid=r.signature::regprocedure) is distinct from r.expected then
      raise exception 'LOOP_WAIT_SOURCE_DRIFT:%',r.signature;
    end if;
  end loop;
end
$guard$;

-- 1. A window is measurable only through a value observed inside that window.
-- An evaluation of another moment, or one without any number, no longer blocks the end state.
create or replace function public.powerhouse_close_unmeasurable_windows_v1(p_now timestamptz default now(), p_limit integer default 500)
returns integer
language plpgsql
security definer
set search_path to 'pg_catalog','public'
as $function$
declare v_count integer;
begin
  with unmeasurable as materialized (
    select o.tenant_id,o.obligation_id
    from public.social_learning_obligations o
    where o.status='OPEN'
      and o.type in ('MISSED_OBLIGATION','UNVERIFIED_OR_PARTIAL_WINDOW','post_measurement','OUTCOME_EVALUATION')
      and nullif(btrim(o.post_id),'') is not null
      and o.window_hours is not null
      and o.due_at < p_now-interval '8 days'
      and not exists (
        select 1 from public.social_metric_snapshots s
        where s.tenant_id=o.tenant_id and s.post_id=o.post_id
          and s.observed_at between o.due_at-interval '6 hours' and o.due_at+interval '6 hours'
          and exists (select 1 from jsonb_each(case when jsonb_typeof(s.metrics)='object' then s.metrics else '{}'::jsonb end) m
                      where jsonb_typeof(m.value)='number'))
      and not exists (
        select 1 from public.social_learning_evaluations e
        where e.tenant_id=o.tenant_id and e.post_id=o.post_id and e.window_hours=o.window_hours
          and e.observed_at between o.due_at-interval '6 hours' and o.due_at+interval '6 hours'
          and exists (select 1 from jsonb_each(case when jsonb_typeof(e.metric_vector)='object' then e.metric_vector else '{}'::jsonb end) m
                      where jsonb_typeof(m.value)='number'))
    order by o.due_at,o.tenant_id,o.obligation_id
    limit greatest(1,least(coalesce(p_limit,500),500))
    for update of o skip locked
  ), closed as (
    update public.social_learning_obligations o
       set status='NOT_MEASURABLE',
           payload=coalesce(o.payload,'{}'::jsonb)||jsonb_build_object('resolution',jsonb_build_object(
             'contract','powerhouse-not-measurable-window-v1','status','NOT_MEASURABLE',
             'reason','WINDOW_PASSED_WITHOUT_OBSERVED_VALUE','previous_status','OPEN',
             'measurement_proven',false,'learning_proven',false,
             'decided_by','owner decision 2026-12-26, delegated refinement 2026-12-31','closed_at',p_now)),
           updated_at=p_now
      from unmeasurable u
     where o.tenant_id=u.tenant_id and o.obligation_id=u.obligation_id and o.status='OPEN'
    returning o.tenant_id,o.obligation_id,o.post_id
  ), mirrored as (
    update public.brain_obligations b
       set state='CANCELLED',
           evidence=coalesce(b.evidence,'{}'::jsonb)||jsonb_build_object(
             'stage','MEASUREMENT_WINDOW_NOT_MEASURABLE','original_source_status','NOT_MEASURABLE',
             'contract_closure','powerhouse-not-measurable-window-v1',
             'measurement_proven',false,'causal_lift_proven',false,'closed_at',p_now),
           updated_at=p_now,version=b.version+1
      from closed c
     where b.obligation_type='CONTENT_HANDOFF' and b.state='OPEN'
       and b.capability_id='social-learning:'||substr(md5(c.tenant_id||':'||c.obligation_id),1,32)
       and b.business_entity='original-provider-to-learning-chain'
       and b.business_period='continuous' and b.business_timezone='Europe/Amsterdam'
    returning b.id
  )
  select count(*) into v_count from closed;
  return v_count;
end;
$function$;

-- 2. The handoff has always required evidence.analysis_receipt_id for a measured blog, but
-- nothing ever wrote it. This is a descriptive reading of the stored GA4 window, never an effect.
create or replace function public.powerhouse_analyse_blog_windows_v1(p_now timestamptz default now(), p_limit integer default 50)
returns integer
language plpgsql
security definer
set search_path to 'pg_catalog','public'
as $function$
declare v_count integer;
begin
  with due as materialized (
    select c.tenant_id,c.publication_date,c.channel,c.metrics,
      (c.metrics->>'sessions')::numeric as sessions,
      (select percentile_cont(0.5) within group (order by (p.metrics->>'sessions')::numeric)
         from public.content_publication_obligations p
        where p.tenant_id=c.tenant_id and p.channel='blog' and p.publication_date<c.publication_date
          and p.measured_at is not null and p.metrics->>'data_quality'='OBSERVED'
          and jsonb_typeof(p.metrics->'sessions')='number') as prior_median,
      (select count(*) from public.content_publication_obligations p
        where p.tenant_id=c.tenant_id and p.channel='blog' and p.publication_date<c.publication_date
          and p.measured_at is not null and p.metrics->>'data_quality'='OBSERVED'
          and jsonb_typeof(p.metrics->'sessions')='number') as prior_count
    from public.content_publication_obligations c
    where c.tenant_id='canonical' and c.channel='blog' and c.status='MEASURED'
      and c.measured_at is not null and c.measured_at<=p_now and c.live_proven_at is not null
      and jsonb_typeof(c.metrics->'sessions')='number'
      and nullif(c.metrics->>'window_start','') is not null and nullif(c.metrics->>'window_end','') is not null
      and coalesce(c.metrics->>'data_quality','UNVERIFIED') not in ('UNVERIFIED','INSUFFICIENT_DATA')
      and nullif(c.evidence->>'analysis_receipt_id','') is null
    order by c.publication_date desc
    limit greatest(1,least(coalesce(p_limit,50),200))
    for update of c skip locked
  )
  update public.content_publication_obligations c
     set evidence=coalesce(c.evidence,'{}'::jsonb)||jsonb_build_object(
           'analysis_receipt_id','blog-window-analysis:'||d.publication_date::text||':'||(d.metrics->>'window_end'),
           'analysis_receipt',jsonb_build_object(
             'contract','powerhouse-blog-window-analysis-v1',
             'source_event_id','ga4:'||(d.metrics->>'window_start')||':'||(d.metrics->>'window_end'),
             'verdict',case
               when d.metrics->>'data_quality'<>'OBSERVED' then 'NO_CONCLUSION_'||(d.metrics->>'data_quality')
               when d.sessions<coalesce((d.metrics->>'min_sessions')::numeric,10) then 'NO_CONCLUSION_LOW_SAMPLE'
               when d.prior_count<5 then 'NO_CONCLUSION_TOO_FEW_EARLIER_BLOGS'
               when d.sessions>d.prior_median then 'ABOVE_EARLIER_BLOGS_DESCRIPTIVE'
               else 'NOT_ABOVE_EARLIER_BLOGS_DESCRIPTIVE' end,
             'sessions',d.sessions,'earlier_blogs',d.prior_count,'earlier_median_sessions',d.prior_median,
             'effect_claimed',false,'learning_claimed',false,'analysed_at',p_now)),
         updated_at=p_now
    from due d
   where c.tenant_id=d.tenant_id and c.publication_date=d.publication_date and c.channel=d.channel
     and c.status='MEASURED' and nullif(c.evidence->>'analysis_receipt_id','') is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

-- 3. Backlog split. Thirty days is the line between a running failure and an old proof gap.
-- Old gaps stay counted and keep the loop AMBER; they are never closed or hidden here.
create or replace function public.powerhouse_content_handoff_backlog_v1(p_now timestamptz default now())
returns jsonb
language sql
stable
security definer
set search_path to 'pg_catalog','public'
as $function$
  with handoff as (
    select b.business_period::date as day
    from public.brain_obligations b
    where b.obligation_type='CONTENT_HANDOFF' and b.state='OPEN'
      and b.business_entity='original-provider-to-learning-chain'
      and b.capability_id in ('content:blog','content:instagram','content:linkedin_company','content:linkedin_personal')
      and b.evidence->>'stage' like 'OVERDUE_%'
  ), blind_posts as (
    select o.tenant_id,o.post_id
    from public.social_learning_obligations o
    where o.status='OPEN' and nullif(btrim(o.post_id),'') is not null
      and o.due_at<p_now-interval '48 hours'
      and not exists (
        select 1 from public.social_metric_snapshots s
        where s.tenant_id=o.tenant_id and s.post_id=o.post_id and s.observed_at<=p_now
          and exists (select 1 from jsonb_each(case when jsonb_typeof(s.metrics)='object' then s.metrics else '{}'::jsonb end) m
                      where jsonb_typeof(m.value)='number'))
    group by o.tenant_id,o.post_id
  )
  select jsonb_build_object(
    'contract','powerhouse-content-handoff-backlog-v1',
    'recent_days',30,
    'recent_overdue',(select count(*) from handoff where day>=(p_now at time zone 'Europe/Amsterdam')::date-30),
    'historical_overdue',(select count(*) from handoff where day<(p_now at time zone 'Europe/Amsterdam')::date-30),
    'posts_without_any_measurement',(select count(*) from blind_posts),
    'historical_is_not_resolved',true);
$function$;

-- 4. Waiting is a claim that needs evidence: a known later moment, and nothing past its term.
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
    select count(*) into v_bad from public.powerhouse_growth_source_daily_v1
    where tenant_id='bedrijfsgeheugen' and metric_date=v_day
      and source_key in ('technical_seo_audit','seo_keyword_provider','website_page_cro')
      and (quality like 'MISSING%' or quality like 'STALE%' or quality='EMPTY_SOURCE_BATCH');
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

-- 5. An executed action without cost evidence gets a row that says so. Values stay empty, never zero.
create or replace function public.powerhouse_record_unmeasured_action_economics_v1(p_now timestamptz default now(), p_limit integer default 200)
returns integer
language plpgsql
security definer
set search_path to 'pg_catalog','public'
as $function$
declare v_count integer;
begin
  insert into public.powerhouse_action_economics(dedupe_key,action_id,provider_cost_eur,external_cost_eur,human_minutes,observed_at,evidence)
  select 'economics:'||a.action_id::text,a.action_id,null,null,null,a.executed_at,
    jsonb_build_object('contract','powerhouse-action-economics-truth-v1','measurement_state','UNMEASURED_NOT_ZERO',
      'reason','Executed action existed without economics row; no cost may be inferred without provider evidence.',
      'action_type',a.action_type,'channel',a.channel,'source_contract',a.evidence->>'contract','recorded_at',p_now)
  from public.powerhouse_sales_actions a
  where a.status='done' and a.executed_at is not null
    and a.executed_at<p_now-interval '24 hours'
    and a.executed_at>=timestamptz '2026-09-18 07:00:00+00'
    and not exists (select 1 from public.powerhouse_action_economics e where e.action_id=a.action_id)
  order by a.executed_at,a.action_id
  limit greatest(1,least(coalesce(p_limit,200),500))
  on conflict do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

CREATE OR REPLACE FUNCTION public.powerhouse_refresh_loop_assurance_v1(p_now timestamp with time zone DEFAULT now())
 RETURNS TABLE(out_loop_key text, out_status text, out_reason text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  r record;
  v_last_runtime timestamptz;
  v_scheduler_active boolean;
  v_required_count integer;
  v_fresh_stage_count integer;
  v_missing_stages text[];
  v_status text;
  v_reason text;
  v_next_expected timestamptz;
  v_window interval;
  v_guard_pass boolean;
  v_handoff jsonb;
  v_recovery_owner text;
  v_recovery_action text;
  v_receipt_sync_failure_sqlstate text := null;
  v_content_handoff_failure_sqlstate text := null;
  v_blog_analysis_failure_sqlstate text := null;
  v_wait jsonb;
  v_backlog jsonb := '{}'::jsonb;
begin
  -- The blog measurement already exists; only its analysis receipt was never written.
  BEGIN
    perform public.powerhouse_analyse_blog_windows_v1(p_now);
  EXCEPTION WHEN OTHERS THEN
    v_blog_analysis_failure_sqlstate := SQLSTATE;
  END;
  -- Failure containment: do not let receipt synchronization stop the other
  -- registered loops. They MUST fail closed until original stage proof returns.
  BEGIN
    perform public.powerhouse_sync_loop_assurance_receipts_v1(p_now);
  EXCEPTION WHEN OTHERS THEN
    v_receipt_sync_failure_sqlstate := SQLSTATE;
  END;
  -- Same original runtime #171 and original BRAIN assurance owner.
  -- This only checks per-channel receipts, never publishes or sends anything.
  -- The original content source can fail independently without interrupting
  -- other healthy service owners. Preserve existing durable Brain obligations.
  BEGIN
    v_handoff:=public.powerhouse_content_handoff_receipts_v1(p_now);
  EXCEPTION WHEN OTHERS THEN
    v_content_handoff_failure_sqlstate := SQLSTATE;
    v_handoff:=jsonb_build_object(
      'contract','original-content-handoff-receipts-v1',
      'state','SOURCE_RECHECK_REQUIRED',
      'source_accepted',false,
      'sqlstate',v_content_handoff_failure_sqlstate
    );
    INSERT INTO public.powerhouse_runtime_events(
      dedupe_key,event_type,source,subject_key,channel,occurred_at,
      evidence,context,state,created_at,updated_at)
    VALUES('original-handoff-assurance:'||to_char(date_trunc('hour',p_now),'YYYYMMDDHH24'),
      'original_content_handoff_assurance','powerhouse-loop-assurance-v2',
      (p_now AT TIME ZONE 'Europe/Amsterdam')::date::text,'internal',p_now,
      v_handoff,jsonb_build_object('failure','CONTENT_HANDOFF_RECONCILIATION_FAILED'),
      'error',p_now,p_now)
    ON CONFLICT(dedupe_key) DO UPDATE SET
      occurred_at=excluded.occurred_at,evidence=excluded.evidence,
      context=excluded.context,state=excluded.state,updated_at=excluded.updated_at;
  END;

  -- Measured writers keep 24 hours priority; only then is the cost recorded as unmeasured.
  BEGIN
    perform public.powerhouse_record_unmeasured_action_economics_v1(p_now);
  EXCEPTION WHEN OTHERS THEN
    raise warning 'UNMEASURED_ACTION_ECONOMICS_FAILED:%',SQLSTATE;
  END;
  v_backlog := public.powerhouse_content_handoff_backlog_v1(p_now);

  for r in
    select * from public.powerhouse_loop_assurance_registry_v1
    where active=true order by loop_key
  loop
    v_window := make_interval(mins => r.expected_cadence_minutes * 2);
    -- Routing belongs to the existing registry, NOT an invented second agent.
    v_recovery_owner := coalesce(nullif(r.evidence_contract->>'recovery_owner',''),'Powerhouse');
    v_recovery_action := coalesce(nullif(r.evidence_contract->>'recovery_action',''),
      'VERIFY_ORIGINAL_LOOP_OWNER_AND_RECEIPTS');

    if r.runtime_source is null then
      v_last_runtime := null;
    else
      select max(e.occurred_at) into v_last_runtime
      from public.powerhouse_runtime_events e
      where e.source=r.runtime_source;
    end if;

    if r.cron_jobname is null then
      v_scheduler_active := null;
    else
      select coalesce(bool_or(j.active),false) into v_scheduler_active
      from cron.job j where j.jobname=r.cron_jobname;
    end if;

    select cardinality(r.required_stages),
           count(*) filter (where rr.observed_at >= p_now-v_window),
           coalesce(array_agg(s.stage order by s.stage)
             filter (where rr.observed_at is null or rr.observed_at < p_now-v_window),'{}'::text[])
    into v_required_count,v_fresh_stage_count,v_missing_stages
    from unnest(r.required_stages) s(stage)
    left join public.powerhouse_loop_assurance_receipts_v1 rr
      on rr.loop_key=r.loop_key and rr.stage=s.stage;

    select case
             when rr.observed_at >= p_now-v_window and rr.evidence ? 'pass'
             then (rr.evidence->>'pass')::boolean
             else null
           end
    into v_guard_pass
    from public.powerhouse_loop_assurance_receipts_v1 rr
    where rr.loop_key=r.loop_key and rr.stage='guard'
    limit 1;

    -- guard_pass itself never changes here: a waiting loop is not proven.
    v_wait := case when v_guard_pass is false
      then public.powerhouse_loop_wait_evidence_v1(r.loop_key,p_now) else null end;

    if v_receipt_sync_failure_sqlstate is not null then
      v_status:='RED'; v_reason:='original stage receipt synchronization failed; independent receipt recheck required';
    elsif r.loop_key='content-closed-loop'
       and v_content_handoff_failure_sqlstate is not null then
      v_status:='RED'; v_reason:='original content consumer reconciliation failed; original owner recovery required';
    elsif r.cron_jobname is not null and coalesce(v_scheduler_active,false)=false then
      v_status:='RED'; v_reason:='scheduler missing or inactive';
    elsif r.runtime_source is not null and v_last_runtime is null then
      v_status:='RED'; v_reason:='no runtime evidence';
    elsif r.runtime_source is not null and v_last_runtime < p_now-v_window then
      v_status:='RED'; v_reason:='runtime evidence stale beyond 2x cadence';
    elsif v_guard_pass is false and v_wait->>'waiting'='true' then
      v_status:='AMBER'; v_reason:='waiting within its own term: '||(v_wait->>'reason');
    elsif v_guard_pass is false then
      v_status:='RED'; v_reason:='fresh guard evidence reports unresolved failure or human boundary';
    elsif r.loop_key='content-closed-loop'
       and (coalesce((v_backlog->>'recent_overdue')::integer,0)>0
         or coalesce((v_backlog->>'posts_without_any_measurement')::integer,0)>0
         or v_blog_analysis_failure_sqlstate is not null) then
      v_status:='RED'; v_reason:='independent source-to-consumer handoff overdue';
    elsif r.loop_key='content-closed-loop'
       and (coalesce((v_handoff->>'open')::integer,0)>0
         or coalesce((v_backlog->>'historical_overdue')::integer,0)>0
         or coalesce((v_handoff->>'email_due')::integer,0)>0) then
      v_status:='AMBER'; v_reason:='original source-to-consumer handoff incomplete';
    elsif v_fresh_stage_count=0 and r.critical then
      v_status:='RED'; v_reason:='critical loop has zero fresh closed-loop stage evidence';
    elsif v_fresh_stage_count<v_required_count then
      v_status:='AMBER'; v_reason:='closed-loop stage evidence incomplete or stale';
    elsif r.runtime_source is not null and v_last_runtime < p_now-make_interval(mins=>r.expected_cadence_minutes) then
      v_status:='AMBER'; v_reason:='runtime evidence older than expected cadence';
    else
      v_status:='GREEN'; v_reason:='scheduler/runtime/stage evidence current';
    end if;

    v_next_expected := case
      when v_last_runtime is not null then v_last_runtime+make_interval(mins=>r.expected_cadence_minutes)
      else p_now+make_interval(mins=>r.expected_cadence_minutes)
    end;

    insert into public.powerhouse_loop_assurance_state_v1(
      loop_key,status,last_runtime_at,scheduler_active,fresh_stage_count,required_stage_count,
      missing_stages,next_expected_at,reason,checked_at,evidence
    ) values (
      r.loop_key,v_status,v_last_runtime,v_scheduler_active,v_fresh_stage_count,v_required_count,
      v_missing_stages,v_next_expected,v_reason,p_now,
      jsonb_build_object(
        'runtime_source',r.runtime_source,'cron_jobname',r.cron_jobname,
        'expected_cadence_minutes',r.expected_cadence_minutes,'critical',r.critical,
        'guard_pass',v_guard_pass,
        'wait_evidence',v_wait,
        'recovery_owner',v_recovery_owner,
        'recovery_action',case when v_status='GREEN' then 'ASSURANCE_NO_REPAIR_REQUIRED' else v_recovery_action end,
        'recovery_owner_registered',r.evidence_contract ? 'recovery_owner',
        'receipt_sync_failure_sqlstate',v_receipt_sync_failure_sqlstate,
        'content_handoff_failure_sqlstate',case when r.loop_key='content-closed-loop' then v_content_handoff_failure_sqlstate else null end,
        'content_handoff',case when r.loop_key='content-closed-loop' then v_handoff else null end,
        'content_backlog',case when r.loop_key='content-closed-loop' then v_backlog else null end,
        'receipt_sync','canonical-runtime-cron-and-explicit-guard'
      )
    )
    on conflict on constraint powerhouse_loop_assurance_state_v1_pkey do update set
      status=excluded.status,last_runtime_at=excluded.last_runtime_at,
      scheduler_active=excluded.scheduler_active,fresh_stage_count=excluded.fresh_stage_count,
      required_stage_count=excluded.required_stage_count,missing_stages=excluded.missing_stages,
      next_expected_at=excluded.next_expected_at,reason=excluded.reason,
      checked_at=excluded.checked_at,evidence=excluded.evidence;

    insert into public.brain_obligations(
      obligation_type,capability_id,business_entity,business_period,business_timezone,
      payload_sha256,change_id,owner,state,evidence,created_at,updated_at,version
    ) values (
      'OPERATIONS_ASSURANCE',r.loop_key,'powerhouse-loop-assurance-v2','continuous',
      'Europe/Amsterdam',md5(r.loop_key),'powerhouse-loop-assurance-v2',v_recovery_owner,
      case when v_status='GREEN' then 'FULFILLED' else 'OPEN' end,
      jsonb_build_object(
        'assurance_status',v_status,'reason',v_reason,'missing_stages',v_missing_stages,
        'guard_pass',v_guard_pass,
        'wait_evidence',v_wait,
        'recovery_owner',v_recovery_owner,
        'recovery_action',case when v_status='GREEN' then 'ASSURANCE_NO_REPAIR_REQUIRED' else v_recovery_action end,
        'recovery_owner_registered',r.evidence_contract ? 'recovery_owner',
        'last_runtime_at',v_last_runtime,'next_expected_at',v_next_expected,'checked_at',p_now,
        'receipt_sync_failure_sqlstate',v_receipt_sync_failure_sqlstate,
        'content_handoff_failure_sqlstate',case when r.loop_key='content-closed-loop' then v_content_handoff_failure_sqlstate else null end,
        'content_handoff',case when r.loop_key='content-closed-loop' then v_handoff else null end
      ),
      p_now,p_now,1
    )
    on conflict (obligation_type,capability_id,business_entity,business_period,business_timezone)
    do update set
      state=excluded.state,owner=excluded.owner,evidence=excluded.evidence,updated_at=excluded.updated_at,
      version=public.brain_obligations.version+1;

    out_loop_key:=r.loop_key; out_status:=v_status; out_reason:=v_reason;
    return next;
  end loop;

  insert into public.powerhouse_runtime_events(
    dedupe_key,event_type,source,subject_key,channel,occurred_at,evidence,context,state,created_at,updated_at
  )
  select
    coalesce((
      select last.dedupe_key
      from (
        select e.dedupe_key,e.evidence,e.occurred_at
        from public.powerhouse_runtime_events e
        where e.event_type='loop_assurance_refresh' and e.source='powerhouse-loop-assurance-v2'
          and e.occurred_at<=p_now
        order by e.occurred_at desc,e.event_id desc limit 1
      ) last
      where (last.occurred_at at time zone 'UTC')::date=(p_now at time zone 'UTC')::date
        and last.evidence=(select jsonb_build_object(
          'green',count(*) filter(where t.status='GREEN'),
          'amber',count(*) filter(where t.status='AMBER'),
          'red',count(*) filter(where t.status='RED'))
          from public.powerhouse_loop_assurance_state_v1 t)
    ),'loop-assurance:'||to_char(date_trunc('minute',p_now),'YYYYMMDDHH24MI')),
    'loop_assurance_refresh','powerhouse-loop-assurance-v2','all-active-loops','internal',p_now,
    jsonb_build_object(
      'green',count(*) filter(where s.status='GREEN'),
      'amber',count(*) filter(where s.status='AMBER'),
      'red',count(*) filter(where s.status='RED')
    ),
    jsonb_build_object('fingerprint','powerhouse-loop-assurance-v2','receipt_sync','canonical-runtime-cron-and-explicit-guard'),
    case when count(*) filter(where s.status='RED')>0 then 'error'
         when count(*) filter(where s.status='AMBER')>0 then 'observed'
         else 'closed' end,
    p_now,p_now
  from public.powerhouse_loop_assurance_state_v1 s
  on conflict(dedupe_key) do update set
    evidence=excluded.evidence,context=excluded.context,state=excluded.state,
    occurred_at=excluded.occurred_at,updated_at=excluded.updated_at;
end;
$function$;

revoke all on function public.powerhouse_refresh_loop_assurance_v1(timestamptz) from public,anon,authenticated;
revoke all on function public.powerhouse_close_unmeasurable_windows_v1(timestamptz,integer) from public,anon,authenticated;
revoke all on function public.powerhouse_analyse_blog_windows_v1(timestamptz,integer) from public,anon,authenticated;
revoke all on function public.powerhouse_content_handoff_backlog_v1(timestamptz) from public,anon,authenticated;
revoke all on function public.powerhouse_loop_wait_evidence_v1(text,timestamptz) from public,anon,authenticated;
revoke all on function public.powerhouse_record_unmeasured_action_economics_v1(timestamptz,integer) from public,anon,authenticated;
grant execute on function public.powerhouse_refresh_loop_assurance_v1(timestamptz) to service_role;
grant execute on function public.powerhouse_close_unmeasurable_windows_v1(timestamptz,integer) to service_role;
grant execute on function public.powerhouse_analyse_blog_windows_v1(timestamptz,integer) to service_role;
grant execute on function public.powerhouse_content_handoff_backlog_v1(timestamptz) to service_role;
grant execute on function public.powerhouse_loop_wait_evidence_v1(text,timestamptz) to service_role;
grant execute on function public.powerhouse_record_unmeasured_action_economics_v1(timestamptz,integer) to service_role;
commit;
