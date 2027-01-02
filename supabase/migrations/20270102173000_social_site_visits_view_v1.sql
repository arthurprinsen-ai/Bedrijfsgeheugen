-- Parent #4198. Read model: which social posts bring people to the site.
-- Measured 2027-01-02: all 36 sessions since 24 November with a dated company post link were automatic.
-- Each opened one page on a desktop without scrolling, at most 11 seconds, and within minutes of publication or
-- with four clicks within 1.5 seconds. They are not flagged as robot, so they were counted as human visits.
-- This view changes no data and no writer. 'not_ruled_out' is an upper limit, not proof of a person.
create or replace view public.powerhouse_social_site_visits_v1 with (security_invoker=true) as
with clicks as (
  select sessie,
         coalesce(gebeurd_op, ontvangen_op) as at_time,
         lag(coalesce(gebeurd_op, ontvangen_op), 3)
           over (partition by sessie order by coalesce(gebeurd_op, ontvangen_op)) as fourth_back
  from public.bg_interacties
  where gebeurtenis = 'klik' and sessie is not null
), bursts as (
  select sessie, bool_or(at_time - fourth_back <= interval '1500 milliseconds') as click_burst
  from clicks
  group by sessie
), sessions as (
  select sessie,
         min(coalesce(gebeurd_op, ontvangen_op)) as first_at,
         max(herkomst) as origin,
         count(distinct pad) as pages,
         coalesce(max(seconden), 0) as seconds,
         coalesce(max(diepte_pct), 0) as depth,
         max(apparaat) as device
  from public.bg_interacties
  where is_robot is not true and sessie is not null
  group by sessie
), social as (
  select s.*,
         coalesce(b.click_burst, false) as click_burst,
         substring(s.origin from 'powerhouse-\d{4}-\d{2}-\d{2}-(linkedin-(?:company|personal))') as link_channel,
         to_date(substring(s.origin from 'powerhouse-(\d{4}-\d{2}-\d{2})-linkedin-(?:company|personal)'), 'YYYY-MM-DD') as post_date
  from sessions s
  left join bursts b using (sessie)
  where s.origin ~* '(linkedin|lnkd\.in|instagram|facebook)' or s.origin like 'ig / %'
)
select (x.first_at at time zone 'Europe/Amsterdam')::date as day,
       case when x.origin ~* '(linkedin|lnkd\.in)' then 'linkedin'
            when x.origin ~* 'facebook' then 'facebook'
            else 'instagram' end as network,
       replace(x.link_channel, '-', '_') as post_channel,
       x.post_date,
       round(extract(epoch from x.first_at - o.published_at))::bigint as seconds_after_publication,
       x.device, x.pages, x.seconds, x.depth,
       case when x.post_date is not null and (
                   x.click_burst
                or (x.first_at between o.published_at and o.published_at + interval '5 minutes'
                    and x.device = 'desktop' and x.pages = 1 and x.depth = 0 and x.seconds <= 15))
            then 'automatic_link_check' else 'not_ruled_out' end as visit_class
from social x
left join public.content_publication_obligations o
  on o.publication_date = x.post_date
 and o.channel = replace(x.link_channel, '-', '_')
 and o.published_at is not null;
comment on view public.powerhouse_social_site_visits_v1 is
 'One row per site session from LinkedIn, Instagram or Facebook. post_date is set only when the visitor used a measured post link. automatic_link_check is never a visitor; not_ruled_out is an upper limit. Fewer than 30 not_ruled_out visits per compared group is no conclusion.';
revoke all on public.powerhouse_social_site_visits_v1 from public, anon, authenticated;
grant select on public.powerhouse_social_site_visits_v1 to service_role;
