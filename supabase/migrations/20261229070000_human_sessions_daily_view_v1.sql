-- Parent #4198. Read model for human sessions per day.
-- Measured 2026-12-29: the 30-day count of "human" sessions (2,882) was dominated by one cluster of
-- single-event direct desktop sessions (about 150 a day, 29 Nov - 15 Dec) that ended when measurement v6
-- started excluding WebDriver on 2026-12-16. Since then 3-18 sessions a day. A 30-day total therefore mixes
-- two measurement epochs. This view keeps the epoch visible and splits sessions into reached / engaged /
-- qualified, so nobody reads the old cluster as traffic. It changes no data and no writer.
create or replace view public.powerhouse_human_sessions_daily_v1 with (security_invoker=true) as
with sessions as (
  select sessie,
         min(coalesce(gebeurd_op, ontvangen_op)) as first_at,
         count(*) as events,
         count(distinct pad) as pages,
         coalesce(max(seconden), 0) as seconds,
         coalesce(max(diepte_pct), 0) as depth,
         coalesce(bool_or(gebeurtenis ilike '%klik%'), false) as clicked
  from public.bg_interacties
  where is_robot is not true and sessie is not null
  group by sessie
), classified as (
  select (first_at at time zone 'Europe/Amsterdam')::date as day,
         pages, events,
         (seconds >= 10 or depth >= 50 or clicked) as engaged
  from sessions
)
select day,
       (day >= date '2026-12-16') as filter_v6_active,
       count(*) as human_flagged_sessions,
       count(*) filter (where pages >= 2) as multi_page_sessions,
       count(*) filter (where engaged) as engaged_sessions,
       count(*) filter (where pages >= 2 and engaged) as qualified_sessions,
       count(*) filter (where events = 1 and not engaged) as single_event_idle_sessions
from classified
group by day;
comment on view public.powerhouse_human_sessions_daily_v1 is
 'Per Amsterdam day: sessions not flagged as robot, split into multi-page, engaged (10 s, 50% scroll or a click) and qualified (both). filter_v6_active=false marks days before the WebDriver exclusion of 2026-12-16: do not read those as traffic.';
revoke all on public.powerhouse_human_sessions_daily_v1 from public, anon, authenticated;
grant select on public.powerhouse_human_sessions_daily_v1 to service_role;
