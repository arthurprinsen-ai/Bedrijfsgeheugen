-- Person and company forecasts had no closing route: 13,952 were overdue on 26 December 2026
-- and 9,877 open ones came from a job that made the same company forecast again every day.
-- A forecast about someone who was never contacted cannot be tested. It is not a miss and it
-- is not a hit, so no calibration row is written and no quality figure changes.

create or replace function public.powerhouse_refresh_trigger_based_mkb_acquisition_v1(
  p_run_date date default (now() at time zone 'Europe/Amsterdam')::date
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_now timestamptz:=now();
  v_candidates integer:=0;
  v_opportunities integer:=0;
  v_actions integer:=0;
  v_forecasts integer:=0;
  v_result jsonb;
begin
  with ranked as (
    select t.*,
      row_number() over(partition by t.company_key,t.trigger_type order by t.observed_at desc,t.confidence desc,t.trigger_key) rn
    from public.powerhouse_mkb_trigger_intelligence_v1 t
    where t.do_not_contact_reason is null
      and t.observed_at >= v_now-interval '45 days'
  )
  select count(*)::integer into v_candidates from ranked where rn=1;

  with ranked as (
    select t.*,
      row_number() over(partition by t.company_key,t.trigger_type order by t.observed_at desc,t.confidence desc,t.trigger_key) rn
    from public.powerhouse_mkb_trigger_intelligence_v1 t
    where t.do_not_contact_reason is null
      and t.observed_at >= v_now-interval '45 days'
  )
  insert into public.powerhouse_opportunities(
    opportunity_key,subject_key,person_key,company_key,topic_key,stage,
    expected_value_eur,probability,confidence,expected_revenue_value,
    score_components,evidence,last_evidence_at,next_action_at,status,updated_at
  )
  select
    'mkb-trigger:'||md5(r.company_key)||':'||r.trigger_type,
    r.company_key,r.person_key,r.company_key,'mkb-trigger:'||r.trigger_type,'signal',
    0,0.08,least(0.80,r.confidence),0,
    jsonb_build_object(
      'trigger_based_mkb_acquisition',jsonb_build_object(
        'trigger_type',r.trigger_type,
        'problem_hypothesis',r.problem_hypothesis,
        'economic_impact_hypothesis',r.economic_impact_hypothesis,
        'decision_maker_role',r.decision_maker_role,
        'buyer_stage',r.buyer_stage,
        'recommended_next_action',r.recommended_next_action,
        'recommended_content_angle',r.recommended_content_angle,
        'partner_route',r.partner_route,
        'trigger_evidence_ref',r.trigger_evidence_ref,
        'observed_at',r.observed_at,
        'confidence',r.confidence,
        'commercial_ready',true,
        'truth_boundary','expected_value_eur and expected_revenue_value remain zero until observed/declared commercial evidence exists'
      )
    ),
    jsonb_build_object(
      'contract','powerhouse-trigger-based-mkb-acquisition-runtime-v1',
      'trigger_key',r.trigger_key,
      'trigger_evidence_ref',r.trigger_evidence_ref,
      'trigger_evidence',r.evidence
    ),
    r.observed_at,v_now,'open',v_now
  from ranked r
  where r.rn=1
  on conflict(opportunity_key) do update set
    person_key=coalesce(excluded.person_key,public.powerhouse_opportunities.person_key),
    topic_key=excluded.topic_key,
    confidence=excluded.confidence,
    score_components=coalesce(public.powerhouse_opportunities.score_components,'{}'::jsonb)||excluded.score_components,
    evidence=coalesce(public.powerhouse_opportunities.evidence,'{}'::jsonb)||excluded.evidence,
    last_evidence_at=excluded.last_evidence_at,
    next_action_at=excluded.next_action_at,
    status=case when public.powerhouse_opportunities.status in ('won','lost') then public.powerhouse_opportunities.status else 'open' end,
    updated_at=v_now;
  get diagnostics v_opportunities=row_count;

  with ranked as (
    select t.*,
      row_number() over(partition by t.company_key,t.trigger_type order by t.observed_at desc,t.confidence desc,t.trigger_key) rn
    from public.powerhouse_mkb_trigger_intelligence_v1 t
    where t.do_not_contact_reason is null
      and t.observed_at >= v_now-interval '45 days'
  )
  insert into public.powerhouse_sales_actions(
    dedupe_key,subject_key,person_key,company_key,action_type,channel,priority,reason,
    evidence,message_draft,status,due_at,topic_key,opportunity_key,expected_value_eur
  )
  select
    'trigger-research:'||p_run_date::text||':'||md5(r.company_key)||':'||r.trigger_type,
    'mkb-trigger:'||md5(r.company_key)||':'||r.trigger_type,
    r.person_key,r.company_key,'research_enrichment','internal',
    round((100*r.confidence)::numeric,2),
    'Validate trigger evidence, decision-maker, problem hypothesis and best low-friction entry offer before any external contact.',
    jsonb_build_object(
      'contract','powerhouse-trigger-based-mkb-acquisition-runtime-v1',
      'trigger_type',r.trigger_type,
      'trigger_evidence_ref',r.trigger_evidence_ref,
      'problem_hypothesis',r.problem_hypothesis,
      'economic_impact_hypothesis',r.economic_impact_hypothesis,
      'decision_maker_role',r.decision_maker_role,
      'buyer_stage',r.buyer_stage,
      'recommended_next_action',r.recommended_next_action,
      'recommended_content_angle',r.recommended_content_angle,
      'partner_route',r.partner_route,
      'execution_gate',jsonb_build_object(
        'fail_closed',true,
        'external_side_effect_allowed',false,
        'requires_identity_and_destination_verification_before_outreach',true
      )
    ),
    '','suggested',v_now,
    'mkb-trigger:'||r.trigger_type,
    'mkb-trigger:'||md5(r.company_key)||':'||r.trigger_type,
    0
  from ranked r
  where r.rn=1
  on conflict(dedupe_key) do update set
    priority=excluded.priority,
    reason=excluded.reason,
    evidence=excluded.evidence,
    updated_at=v_now;
  get diagnostics v_actions=row_count;

  with ranked as (
    select t.*,
      row_number() over(partition by t.company_key,t.trigger_type order by t.observed_at desc,t.confidence desc,t.trigger_key) rn
    from public.powerhouse_mkb_trigger_intelligence_v1 t
    where t.do_not_contact_reason is null
      and t.observed_at >= v_now-interval '45 days'
  )
  insert into public.powerhouse_forecasts(
    forecast_key,horizon_start,horizon_end,expected_by,scope,scope_key,topic_key,
    predicted_event,predicted_problem,predicted_question,predicted_search_intent,predicted_buying_trigger,
    probability,confidence,expected_lead_days,first_mover_score,strategic_fit,revenue_potential,
    signal_acceleration,market_saturation,whitespace_score,prediction_mode,evidence,status,last_scored_at,updated_at
  )
  select
    'mkb-trigger:'||p_run_date::text||':'||md5(r.company_key)||':'||r.trigger_type,
    p_run_date,p_run_date+30,p_run_date+30,'company',r.company_key,'mkb-trigger:'||r.trigger_type,
    'commercial_buying_window',r.problem_hypothesis,
    'Does this observed trigger develop into a validated business problem and commercial conversation inside 30 days?',
    'problem_research',r.trigger_type,
    least(0.60,0.20+0.40*r.confidence),r.confidence,30,
    round((100*r.confidence)::numeric,2),0.80,0,
    0.50,0.50,0.50,'anticipatory',
    jsonb_build_object(
      'contract','powerhouse-trigger-based-mkb-acquisition-runtime-v1',
      'trigger_evidence_ref',r.trigger_evidence_ref,
      'problem_hypothesis',r.problem_hypothesis,
      'decision_maker_role',r.decision_maker_role,
      'recommended_next_action',r.recommended_next_action,
      'truth_boundary','forecast only; revenue_potential stays zero until observed/declared commercial value exists'
    ),
    'active',v_now,v_now
  from ranked r
  where r.rn=1
    -- One open forecast per company and trigger; the daily key made a new one every day.
    and not exists (
      select 1 from public.powerhouse_forecasts open_forecast
      where open_forecast.scope='company'
        and open_forecast.scope_key=r.company_key
        and open_forecast.topic_key='mkb-trigger:'||r.trigger_type
        and open_forecast.predicted_event='commercial_buying_window'
        and open_forecast.status in ('active','claimed')
        and open_forecast.horizon_end>=p_run_date
        and open_forecast.forecast_key<>'mkb-trigger:'||p_run_date::text||':'||md5(r.company_key)||':'||r.trigger_type
    )
  on conflict(forecast_key) do update set
    predicted_problem=excluded.predicted_problem,
    predicted_buying_trigger=excluded.predicted_buying_trigger,
    probability=excluded.probability,
    confidence=excluded.confidence,
    evidence=excluded.evidence,
    last_scored_at=v_now,
    updated_at=v_now;
  get diagnostics v_forecasts=row_count;

  v_result:=jsonb_build_object(
    'contract','powerhouse-trigger-based-mkb-acquisition-runtime-v1',
    'run_date',p_run_date,
    'executed_at',v_now,
    'eligible_trigger_candidates',v_candidates,
    'opportunities_touched',v_opportunities,
    'internal_research_actions_touched',v_actions,
    'forecasts_touched',v_forecasts,
    'external_outreach_executed',false,
    'truth_boundary','zero candidates is a valid result when no current company-level trigger evidence exists'
  );

  insert into public.powerhouse_runtime_events(
    dedupe_key,event_type,source,subject_key,occurred_at,evidence,context,state,data_quality,confidence
  ) values (
    'trigger-based-mkb-acquisition:'||to_char(v_now at time zone 'UTC','YYYYMMDDHH24'),
    'trigger_based_mkb_acquisition_cycle',
    'powerhouse-trigger-based-mkb-acquisition-runtime-v1',
    'growth-revenue-os',v_now,v_result,
    jsonb_build_object('reuse_first',true,'no_parallel_crm',true,'external_side_effects',false),
    'actioned','VERIFIED',1
  )
  on conflict(dedupe_key) do update set
    occurred_at=excluded.occurred_at,evidence=excluded.evidence,context=excluded.context,state=excluded.state,updated_at=v_now;

  return v_result;
exception when others then
  insert into public.powerhouse_runtime_events(
    dedupe_key,event_type,source,subject_key,occurred_at,evidence,context,state,data_quality,confidence
  ) values (
    'trigger-based-mkb-acquisition-error:'||to_char(now() at time zone 'UTC','YYYYMMDDHH24MI'),
    'trigger_based_mkb_acquisition_cycle_failed',
    'powerhouse-trigger-based-mkb-acquisition-runtime-v1',
    'growth-revenue-os',now(),
    jsonb_build_object('error',sqlerrm,'sqlstate',sqlstate),
    jsonb_build_object('fail_closed',true),
    'error','VERIFIED',1
  )
  on conflict(dedupe_key) do nothing;
  return jsonb_build_object('contract','powerhouse-trigger-based-mkb-acquisition-runtime-v1','healthy',false,'error',sqlerrm,'sqlstate',sqlstate);
end;
$$;

REVOKE ALL ON FUNCTION public.powerhouse_refresh_trigger_based_mkb_acquisition_v1(date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.powerhouse_refresh_trigger_based_mkb_acquisition_v1(date) TO service_role;

create or replace function public.powerhouse_close_untestable_forecasts_v1(
  p_today date default (now() at time zone 'Europe/Amsterdam')::date, p_limit integer default 2000)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare v_count integer;
begin
  -- Any real contact, at any time, keeps the forecast open for evidence-based review.
  with contacted as materialized (
    select lower(k.key) as key
    from (
      select unnest(array[s.person_key,s.company_key]) as key
      from public.powerhouse_sales_outcomes s
      where s.outcome_type not in ('not_executed','execution_completed')
      union all
      select unnest(array[a.person_key,a.company_key])
      from public.powerhouse_sales_actions a
      where a.status='done' and a.channel is distinct from 'internal'
    ) k
    where nullif(btrim(k.key),'') is not null
    group by 1
  ), untestable as materialized (
    select f.forecast_id
    from public.powerhouse_forecasts f
    join public.revenue_learning_obligations o
      on o.tenant_id='canonical' and o.type='FORECAST_CALIBRATION' and o.status='OPEN'
     and o.obligation_id='forecast-calibration:'||f.forecast_id::text
    where f.scope in ('person','company')
      and f.status='expired'
      and nullif(btrim(f.scope_key),'') is not null
      and f.horizon_end < p_today-7
      and not exists (select 1 from contacted c where c.key=lower(f.scope_key))
      and not exists (select 1 from public.powerhouse_forecast_calibration c where c.forecast_id=f.forecast_id)
    order by f.horizon_end,f.forecast_id
    limit greatest(1,least(coalesce(p_limit,2000),2000))
  ), closed_obligations as (
    update public.revenue_learning_obligations o
       set status='CLOSED',
           payload=coalesce(o.payload,'{}'::jsonb)||jsonb_build_object(
             'outcome','not_testable','reason','NO_CONTACT_EVER_OBSERVED',
             'contract','powerhouse-untestable-forecast-closure-v1','closed_at',now()),
           updated_at=now()
      from untestable u
     where o.tenant_id='canonical' and o.status='OPEN'
       and o.obligation_id='forecast-calibration:'||u.forecast_id::text
    returning u.forecast_id
  )
  update public.powerhouse_forecasts f
     set status='invalidated',
         outcome=coalesce(f.outcome,'{}'::jsonb)||jsonb_build_object(
           'outcome','not_testable','reason','NO_CONTACT_EVER_OBSERVED',
           'contract','powerhouse-untestable-forecast-closure-v1'),
         updated_at=now()
    from closed_obligations c
   where f.forecast_id=c.forecast_id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.powerhouse_close_untestable_forecasts_v1(date,integer) from public, anon, authenticated;
grant execute on function public.powerhouse_close_untestable_forecasts_v1(date,integer) to service_role;

-- Same hourly job. A closing error is reported and never undoes the expiry.
create or replace function public.powerhouse_expire_stale_forecasts_v1(p_today date default (now() at time zone 'Europe/Amsterdam')::date)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_count integer; v_closed integer;
begin
  update public.powerhouse_forecasts
     set status = 'expired',
         updated_at = now()
   where status in ('active', 'claimed')
     and coalesce(expected_by, horizon_end) is not null
     and coalesce(expected_by, horizon_end) < p_today;
  get diagnostics v_count = row_count;
  begin
    v_closed := public.powerhouse_close_untestable_forecasts_v1(p_today);
    insert into public.bg_gezondheid(gemeten_op,onderdeel,soort,status,detail,gegevens)
    values(now(),'powerhouse-forecast-expiry-v1','forecast-closure','ok',
      'expired='||v_count||'; not_testable='||v_closed,
      jsonb_build_object('contract','powerhouse-untestable-forecast-closure-v1','expired',v_count,'not_testable',v_closed));
  exception when others then
    insert into public.bg_gezondheid(gemeten_op,onderdeel,soort,status,detail,gegevens)
    values(now(),'powerhouse-forecast-expiry-v1','forecast-closure','fout',left(sqlerrm,400),
      jsonb_build_object('contract','powerhouse-untestable-forecast-closure-v1','sqlstate',sqlstate));
  end;
  return v_count;
end;
$$;
revoke all on function public.powerhouse_expire_stale_forecasts_v1(date) from public, anon, authenticated;
grant execute on function public.powerhouse_expire_stale_forecasts_v1(date) to service_role;

-- Resolution debt is what can still be resolved.
create or replace view public.powerhouse_forecast_resolution_debt_v2 with (security_invoker = true) as
select forecast_id, forecast_key, scope, scope_key, topic_key, predicted_event, probability, confidence,
  horizon_start, horizon_end, prediction_mode,
  (current_date - horizon_end) as overdue_days,
  cardinality(evidence_signal_ids) as signal_count,
  case
    when (current_date - horizon_end) >= 30 then 'CRITICAL'::text
    when (current_date - horizon_end) >= 14 then 'HIGH'::text
    when (current_date - horizon_end) >= 7 then 'MEDIUM'::text
    else 'DUE'::text
  end as resolution_priority
from public.powerhouse_forecasts f
where horizon_end < current_date
  and status <> 'invalidated'
  and not exists (select 1 from public.powerhouse_forecast_calibration c
    where c.forecast_id = f.forecast_id and c.outcome_value is not null);
revoke all on public.powerhouse_forecast_resolution_debt_v2 from public, anon, authenticated;
grant select on public.powerhouse_forecast_resolution_debt_v2 to service_role;
