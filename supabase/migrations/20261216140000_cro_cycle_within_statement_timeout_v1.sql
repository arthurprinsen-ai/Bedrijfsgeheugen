-- The weekly CRO cycle failed on the 8s statement timeout in bg_salescyclus_cijfers.
-- Index the human-traffic window and measure the funnel on human sessions, like bg_meetcijfers.
create index if not exists bg_interacties_human_window on public.bg_interacties ((coalesce(gebeurd_op, ontvangen_op))) where not is_robot;
create index if not exists bg_interacties_sessie on public.bg_interacties (sessie);
analyze public.bg_interacties;

do $$
declare d text;
begin
  select pg_get_functiondef('intern.bg_salescyclus_cijfers'::regproc) into d;
  if position('human_sessions' in d)=0 then
    d := replace(d, $a$  with m as (select * from public.bg_interacties where not is_robot and sessie is not null and coalesce(gebeurd_op, ontvangen_op) >= now() - make_interval(days => greatest(1, least(coalesce(p_dagen, 30), 365)))),$a$,
    $b$  with raw as materialized (select * from public.bg_interacties where not is_robot and sessie is not null and coalesce(gebeurd_op, ontvangen_op) >= now() - make_interval(days => greatest(1, least(coalesce(p_dagen, 30), 365)))),
  human_sessions as materialized (select sessie from raw group by sessie
    having bool_or(gebeurtenis in ('scroll','formulier_start','formulier_verzonden') or (gebeurtenis='tijd_op_pagina' and seconden>=10) or toestemming) or count(distinct pad)>1),
  m as materialized (select raw.* from raw join human_sessions using (sessie)),$b$);
    d := replace(d, $a$  uit as (select attribution_root_key sessie, stage, revenue_eur from public.growth_outcomes),$a$,
    $b$  uit as materialized (select attribution_root_key sessie, stage, revenue_eur from public.growth_outcomes where attribution_root_key in (select sessie from human_sessions)),$b$);
    if position('human_sessions' in d)=0 or position('uit as materialized' in d)=0 then raise exception 'SALESCYCLE_PATCH_ANCHOR_MISSING'; end if;
    execute d;
  end if;
end $$;
