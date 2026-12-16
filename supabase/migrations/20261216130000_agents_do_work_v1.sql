-- Data science model on own post data, CRO unblocked and measured on human sessions.

-- 1. Training set: latest observed impressions per owned post plus features the writer controls.
create or replace view public.powerhouse_post_model_training_v1 with (security_invoker=true) as
with latest as (
  select distinct on (s.post_id) s.post_id, (s.metrics->>'impressions')::numeric as impressions
  from public.social_metric_snapshots s
  where s.tenant_id='bedrijfsgeheugen' and (s.metrics->>'impressions') ~ '^[0-9]+(\.[0-9]+)?$' and (s.metrics->>'impressions')::numeric>0
  order by s.post_id, s.observed_at desc
), art as (
  select distinct on (o.external_id) o.external_id, a.body
  from public.content_publication_obligations o
  join public.powerhouse_content_artifacts a on a.run_date=o.publication_date and a.channel=o.channel
  where o.tenant_id='canonical' and o.external_id is not null
  order by o.external_id, a.updated_at desc
)
select p.post_id, coalesce(p.channel_kind,p.platform,'unknown') as channel_kind, ln(1+l.impressions) as y,
  coalesce(k.hook_type,p.hook_type) as hook_type, coalesce(k.cta_type,p.cta_type) as cta_type,
  case when extract(hour from p.published_at at time zone 'Europe/Amsterdam')<10 then 'before_10'
       when extract(hour from p.published_at at time zone 'Europe/Amsterdam')<14 then '10_to_14' else 'after_14' end as slot,
  case when a.body is null then null when length(a.body)<600 then 'short' when length(a.body)<1300 then 'medium' else 'long' end as length,
  case when a.body is null then null when a.body ~ '\?\s*(#\S+\s*)*$' then 'yes' else 'no' end as question_end,
  case when a.body is null then null when split_part(a.body,E'\n',1) ~ '\?' then 'yes' else 'no' end as question_open,
  case when a.body is null then null when a.body ~ E'\n\\s*(-|•|✓|→|[0-9]\\.)' then 'yes' else 'no' end as list
from public.social_posts p
join latest l using (post_id)
left join public.bg_post_kenmerken k on k.post_key=p.post_id
left join art a on a.external_id=p.external_post_id
where p.tenant_id='bedrijfsgeheugen';

-- 2. Leave-one-out backtest of an additive shrunk-effect model against the channel mean.
create or replace view public.powerhouse_post_model_backtest_v1 with (security_invoker=true) as
with t as (select * from public.powerhouse_post_model_training_v1),
f as (
  select t.post_id, t.channel_kind, t.y, v.feature, v.value from t
  cross join lateral (values ('hook_type',t.hook_type),('cta_type',t.cta_type),('slot',t.slot),('length',t.length),
    ('question_end',t.question_end),('question_open',t.question_open),('list',t.list)) v(feature,value)
  where v.value is not null
),
tot as (select channel_kind, sum(y) s, count(*) n from t group by 1),
base as (select t.post_id, t.channel_kind, t.y, (tot.s-t.y)/nullif(tot.n-1,0) mu from t join tot using (channel_kind)),
grp as (select channel_kind, feature, value, sum(y) s, count(*) n from f group by 1,2,3),
eff as (
  select f.post_id, sum(case when g.n>1 then ((g.s-f.y)/(g.n-1)-b.mu)*(g.n-1)/(g.n-1+5.0) else 0 end) e
  from f join grp g using (channel_kind,feature,value) join base b on b.post_id=f.post_id group by 1
),
pred as (select b.channel_kind, b.y, b.mu, b.mu+coalesce(e.e,0)/3 as yhat from base b left join eff e using (post_id) where b.mu is not null),
score as (select channel_kind, count(*) posts, avg(abs(y-mu)) mae_baseline, avg(abs(y-yhat)) mae_model from pred group by 1)
select channel_kind, posts, round(mae_baseline::numeric,3) mae_baseline, round(mae_model::numeric,3) mae_model,
  round((1-mae_model/nullif(mae_baseline,0))::numeric,3) skill,
  case when posts>=30 and 1-mae_model/nullif(mae_baseline,0)>=0.02 then 'EXPLOIT' else 'EXPLORE' end as mode
from score;

-- 3. What to test next: shrunk lift plus an uncertainty bonus, one value per feature.
create or replace view public.powerhouse_post_model_next_test_v1 with (security_invoker=true) as
with t as (select * from public.powerhouse_post_model_training_v1),
f as (
  select t.channel_kind, t.y, v.feature, v.value from t
  cross join lateral (values ('hook_type',t.hook_type),('cta_type',t.cta_type),('slot',t.slot),('length',t.length),
    ('question_end',t.question_end),('question_open',t.question_open),('list',t.list)) v(feature,value)
  where v.value is not null
),
mu as (select channel_kind, avg(y) mu from t group by 1),
g as (
  select f.channel_kind, f.feature, f.value, count(*) posts, (avg(f.y)-mu.mu)*count(*)/(count(*)+5.0) effect
  from f join mu using (channel_kind) group by f.channel_kind, f.feature, f.value, mu.mu
),
s as (
  select g.*, b.mode, g.effect + case when b.mode='EXPLORE' then 0.5/sqrt(g.posts+1) else 0 end as score
  from (select g.*, count(*) over (partition by channel_kind, feature) as variants from g) g
  join public.powerhouse_post_model_backtest_v1 b using (channel_kind)
  where g.variants>1 -- a feature with one observed value cannot be tested against anything
)
select distinct on (channel_kind, feature) channel_kind, feature, value, posts,
  round(((exp(effect)-1)*100)::numeric,1) lift_pct, round(score::numeric,3) score, mode
from s order by channel_kind, feature, score desc;

revoke all on public.powerhouse_post_model_training_v1 from public, anon, authenticated;
grant select on public.powerhouse_post_model_training_v1 to service_role;
revoke all on public.powerhouse_post_model_backtest_v1 from public, anon, authenticated;
grant select on public.powerhouse_post_model_backtest_v1 to service_role;
revoke all on public.powerhouse_post_model_next_test_v1 from public, anon, authenticated;
grant select on public.powerhouse_post_model_next_test_v1 to service_role;

-- 4. CRO: a proposal nobody deployed may not block the weekly cycle forever.
update public.social_experiments set status='INSUFFICIENT_EVIDENCE', ended_at=now(), updated_at=now()
where voorgesteld_door='bg-experimentcyclus' and status='PLANNED' and created_at < now()-interval '14 days';

do $$
declare d text;
begin
  select pg_get_functiondef('public.bg_experimentcyclus_poort'::regproc) into d;
  if position('expire_undeployed' in d)=0 then
    d := replace(d, $a$  elsif p_actie = 'data' then return$a$, $b$  elsif p_actie = 'data' then
    -- expire_undeployed: free the single experiment slot after 14 days without deployment.
    update public.social_experiments set status='INSUFFICIENT_EVIDENCE', ended_at=now(), updated_at=now()
    where voorgesteld_door='bg-experimentcyclus' and status='PLANNED' and created_at < now()-interval '14 days';
    return$b$);
    if position('expire_undeployed' in d)=0 then raise exception 'POORT_PATCH_ANCHOR_MISSING'; end if;
    execute d;
  end if;

  -- 5. Measurement: only sessions with observable human behaviour count.
  select pg_get_functiondef('intern.bg_meetcijfers'::regproc) into d;
  if position('human_sessions' in d)=0 then
    d := replace(d, $a$  with m as (
    select * from public.bg_interacties
    where not is_robot and coalesce(gebeurd_op, ontvangen_op) >= v_van
  ),$a$, $b$  with raw as (
    select * from public.bg_interacties
    where not is_robot and coalesce(gebeurd_op, ontvangen_op) >= v_van
  ),
  human_sessions as (
    select sessie from raw group by sessie
    having bool_or(gebeurtenis in ('scroll','formulier_start','formulier_verzonden') or (gebeurtenis='tijd_op_pagina' and seconden>=10) or toestemming)
      or count(distinct pad)>1
  ),
  m as (select raw.* from raw join human_sessions using (sessie)),$b$);
    if position('human_sessions' in d)=0 then raise exception 'MEETCIJFERS_PATCH_ANCHOR_MISSING'; end if;
    execute d;
  end if;
end $$;
