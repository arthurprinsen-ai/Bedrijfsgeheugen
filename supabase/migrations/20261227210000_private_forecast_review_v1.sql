-- Parent #4198. Overdue forecasts about a person or company with contact inside their period were
-- kept open for review (owner decision 26 Dec 2026), but nothing reviewed them. Forecasts whose
-- waiting period still runs were counted as overdue from their last day on.
-- This review reads first-party records only. No model, no calibration row, never a hit or a miss.
--   reply or engagement in the period      -> stays due: a real assessment is needed
--   contact through a channel we cannot read -> stays due: silence is not proven there
--   waiting period still runs              -> next review date, as the public calibrator does
--   only email contact, 30 days later      -> not_testable, if the mailbox is being read
create or replace function public.powerhouse_review_private_forecasts_v1(
  p_today date default (now() at time zone 'Europe/Amsterdam')::date, p_limit integer default 1000)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_waiting integer; v_closed integer; v_reply integer; v_unreadable integer; v_mailbox integer;
  v_mailbox_read boolean;
begin
  select coalesce(bool_or(coverage_state='fresh'),false) into v_mailbox_read
  from public.powerhouse_evidence_source_coverage_v1 where source_key='gmail';

  create temporary table private_review on commit drop as
  with contact as materialized (
    select lower(c.key) as key,(c.at at time zone 'Europe/Amsterdam')::date as contact_day,c.kind
    from (
      select unnest(array[s.person_key,s.company_key]) as key,s.occurred_at as at,
        case when s.outcome_type not in ('sent','no_response','no_reply_observed') then 'reply'
          when lower(coalesce(s.channel,a.channel,'')) in ('email','e-mail') then 'email'
          else 'unreadable' end as kind
      from public.powerhouse_sales_outcomes s
      left join public.powerhouse_sales_actions a on a.action_id=s.action_id
      where s.outcome_type not in ('not_executed','execution_completed')
      union all
      select unnest(array[a.person_key,a.company_key]),a.executed_at,
        case when lower(coalesce(a.evidence#>>'{fallback_execution,channel}',a.channel,'')) in ('email','e-mail')
          then 'email' else 'unreadable' end
      from public.powerhouse_sales_actions a
      where a.status='done' and a.channel is distinct from 'internal'
    ) c
    where nullif(btrim(c.key),'') is not null
  ), due as (
    select f.forecast_id,f.status,f.horizon_end,
      bool_or(c.kind='reply') as replied,bool_or(c.kind='unreadable') as unreadable,
      count(c.key) as contacts,max(c.contact_day) as last_contact
    from public.powerhouse_forecasts f
    join public.revenue_learning_obligations o
      on o.tenant_id='canonical' and o.type='FORECAST_CALIBRATION' and o.status='OPEN'
     and o.obligation_id='forecast-calibration:'||f.forecast_id::text
    left join contact c on c.key=lower(f.scope_key)
     and (c.contact_day is null or c.contact_day between
       least(coalesce(f.horizon_start,f.created_at::date),f.created_at::date) and f.horizon_end)
    where f.scope in ('person','company') and f.status in ('active','claimed','expired')
      and nullif(btrim(f.scope_key),'') is not null and f.horizon_end is not null
      and o.due_at<=now()
      and not exists (select 1 from public.powerhouse_forecast_calibration x where x.forecast_id=f.forecast_id)
    group by f.forecast_id,f.status,f.horizon_end
    order by f.horizon_end,f.forecast_id
    limit greatest(1,least(coalesce(p_limit,1000),2000))
  )
  select d.*,
    case when d.replied then 'NEEDS_ASSESSMENT'
      when d.unreadable then 'CHANNEL_NOT_READABLE'
      when d.horizon_end>=p_today-case when d.contacts>0 then 30 else 7 end then 'WAITING'
      when d.contacts=0 then 'CLOSED_ELSEWHERE'
      when d.status<>'expired' then 'WAITING'
      when not v_mailbox_read then 'MAILBOX_NOT_READ'
      else 'NO_PROOF_AFTER_EMAIL_CONTACT' end as verdict,
    least((d.horizon_end+case when d.contacts>0 then 31 else 8 end)::timestamptz,now()+interval '7 days') as next_review
  from due d;

  update public.revenue_learning_obligations o
     set due_at=r.next_review,
         payload=o.payload||jsonb_build_object('private_review',jsonb_build_object(
           'contract','powerhouse-private-forecast-review-v1','verdict',r.verdict,
           'contacts',r.contacts,'reviewed_at',now(),'next_review_at',r.next_review)),
         updated_at=now()
    from private_review r
   where o.tenant_id='canonical' and o.status='OPEN' and r.verdict='WAITING' and r.next_review>now()
     and o.obligation_id='forecast-calibration:'||r.forecast_id::text;
  get diagnostics v_waiting = row_count;

  with closed_obligations as (
    update public.revenue_learning_obligations o
       set status='CLOSED',
           payload=o.payload||jsonb_build_object(
             'outcome','not_testable','reason',r.verdict,
             'contract_closure','powerhouse-private-forecast-review-v1','closed_at',now(),
             'contacts',r.contacts,'last_contact',r.last_contact),
           updated_at=now()
      from private_review r
     where o.tenant_id='canonical' and o.status='OPEN' and r.verdict='NO_PROOF_AFTER_EMAIL_CONTACT'
       and o.obligation_id='forecast-calibration:'||r.forecast_id::text
    returning r.forecast_id
  )
  update public.powerhouse_forecasts f
     set status='invalidated',
         outcome=coalesce(f.outcome,'{}'::jsonb)||jsonb_build_object(
           'outcome','not_testable','reason','NO_PROOF_AFTER_EMAIL_CONTACT',
           'contract','powerhouse-private-forecast-review-v1'),
         updated_at=now()
    from closed_obligations c
   where f.forecast_id=c.forecast_id;
  get diagnostics v_closed = row_count;

  select count(*) filter (where verdict='NEEDS_ASSESSMENT'),count(*) filter (where verdict='CHANNEL_NOT_READABLE'),
    count(*) filter (where verdict='MAILBOX_NOT_READ')
  into v_reply,v_unreadable,v_mailbox from private_review;
  drop table private_review;
  return jsonb_build_object('waiting',v_waiting,'not_testable',v_closed,'needs_assessment',v_reply,
    'channel_not_readable',v_unreadable,'mailbox_not_read',v_mailbox);
end;
$$;
revoke all on function public.powerhouse_review_private_forecasts_v1(date,integer) from public, anon, authenticated;
grant execute on function public.powerhouse_review_private_forecasts_v1(date,integer) to service_role;

-- Same existing hourly job, one extra step. An error stays visible as `fout`.
create or replace function public.powerhouse_expire_stale_forecasts_v1(p_today date default (now() at time zone 'Europe/Amsterdam')::date)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_count integer; v_closed integer; v_public integer; v_review jsonb;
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
    v_public := public.powerhouse_close_unprovable_public_forecasts_v1(p_today);
    v_review := public.powerhouse_review_private_forecasts_v1(p_today);
    insert into public.bg_gezondheid(gemeten_op,onderdeel,soort,status,detail,gegevens)
    values(now(),'powerhouse-forecast-expiry-v1','forecast-closure','ok',
      'expired='||v_count||'; not_testable='||v_closed||'; public_not_testable='||v_public
        ||'; private_not_testable='||(v_review->>'not_testable')||'; waiting='||(v_review->>'waiting')
        ||'; needs_assessment='||(v_review->>'needs_assessment')||'; channel_not_readable='||(v_review->>'channel_not_readable'),
      jsonb_build_object('contract','powerhouse-untestable-forecast-closure-v1','expired',v_count,
        'not_testable',v_closed,'public_not_testable',v_public,'private_review',v_review));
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
