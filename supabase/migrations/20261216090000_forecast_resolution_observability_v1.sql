-- Split forecast resolution debt into what can be settled and what cannot.
-- A commercial forecast without any observed real-world signal toward its target inside the
-- horizon is censored: it is not a miss and must never be calibrated as one.
-- Additive and read-only: powerhouse_forecast_resolution_debt_v2 is unchanged.
create or replace view public.powerhouse_forecast_resolution_observability_v1
with (security_invoker=true) as
with observed as (
  select lower(k.target_key) as target_key, o.occurred_at::date as observed_on
  from public.powerhouse_sales_outcomes o
  cross join lateral (values (o.person_key), (o.company_key)) as k(target_key)
  where k.target_key is not null
    and o.outcome_type in ('sent','reply','reply_received','reply_objection','reply_objection_need',
      'reply_objection_timing','no_response','no_reply_observed','meeting_booked','proposal_accepted',
      'order_created','payment_received','opportunity_won','linkedin_engagement','scan_submitted')
)
select
  d.forecast_id,
  d.forecast_key,
  d.scope,
  d.scope_key,
  d.topic_key,
  d.horizon_start,
  d.horizon_end,
  d.overdue_days,
  d.resolution_priority,
  case
    when d.scope not in ('person','company') then 'NON_COMMERCIAL_SCOPE'
    when exists (
      select 1 from observed x
      where x.target_key = lower(d.scope_key)
        and x.observed_on between d.horizon_start and d.horizon_end
    ) then 'OBSERVABLE'
    else 'CENSORED_NO_OBSERVED_CONTACT'
  end as observability_class
from public.powerhouse_forecast_resolution_debt_v2 d;

comment on view public.powerhouse_forecast_resolution_observability_v1 is
  'Resolution debt by observability. CENSORED_NO_OBSERVED_CONTACT is not a failed forecast.';

revoke all on public.powerhouse_forecast_resolution_observability_v1 from public,anon,authenticated;
grant select on public.powerhouse_forecast_resolution_observability_v1 to service_role;
