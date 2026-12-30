-- Parent #4198. Day overview access: keep the access code hash in Vault instead of in source.
-- The current code keeps working: its hash is copied from the existing function, never written here.
-- bg_dagoverzicht_nieuwe_code() creates a strong random code, stores only its hash and shows the
-- code once. Only the database owner can run it.
do $move$
declare v_hash text;
begin
  if not exists (select 1 from vault.secrets where name = 'bg_dagoverzicht_toegang_sha256') then
    v_hash := substring(pg_get_functiondef('public.bg_salescyclus(text,integer)'::regprocedure) from '[0-9a-f]{64}');
    if v_hash is null then raise exception 'DAGOVERZICHT_ACCESS_SOURCE_MISSING'; end if;
    perform vault.create_secret(v_hash, 'bg_dagoverzicht_toegang_sha256', 'SHA-256 of the day overview access code');
  end if;
end
$move$;

create or replace function public.bg_dagoverzicht_toegang(p_token text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce(
    coalesce(p_token, '') <> '' and encode(extensions.digest(p_token, 'sha256'), 'hex') = (
      select s.decrypted_secret from vault.decrypted_secrets s
      where s.name = 'bg_dagoverzicht_toegang_sha256' limit 1
    ), false)
$function$;
revoke all on function public.bg_dagoverzicht_toegang(text) from public, anon, authenticated;
grant execute on function public.bg_dagoverzicht_toegang(text) to service_role;
comment on function public.bg_dagoverzicht_toegang(text) is 'Single access check for the day overview, measurement overview and experiment actions. Fails closed when the stored hash is missing.';

create or replace function public.bg_dagoverzicht_nieuwe_code()
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_code text := encode(extensions.gen_random_bytes(16), 'hex');
  v_id uuid;
begin
  select s.id into v_id from vault.secrets s where s.name = 'bg_dagoverzicht_toegang_sha256' limit 1;
  if v_id is null then raise exception 'DAGOVERZICHT_ACCESS_SECRET_MISSING'; end if;
  perform vault.update_secret(v_id, encode(extensions.digest(v_code, 'sha256'), 'hex'));
  return v_code;
end
$function$;
revoke all on function public.bg_dagoverzicht_nieuwe_code() from public, anon, authenticated, service_role;
comment on function public.bg_dagoverzicht_nieuwe_code() is 'Replaces the day overview access code and shows the new one once. The previous code stops working immediately.';

CREATE OR REPLACE FUNCTION public.bg_salescyclus(p_token text, p_dagen integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.bg_dagoverzicht_toegang(p_token) then
    raise exception 'GEEN_TOEGANG' using errcode = '42501'; end if;
  return intern.bg_salescyclus_cijfers(p_dagen);
end $function$;
revoke all on function public.bg_salescyclus(text,integer) from public, anon, authenticated;
grant execute on function public.bg_salescyclus(text,integer) to service_role;

CREATE OR REPLACE FUNCTION public.bg_meetoverzicht(p_token text, p_dagen integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ok boolean;
  v_van timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_dagen, 30), 365)));
  v jsonb;
begin
  v_ok := public.bg_dagoverzicht_toegang(p_token);
  if not coalesce(v_ok, false) then raise exception 'GEEN_TOEGANG' using errcode = '42501'; end if;

  with m as (
    select * from public.bg_interacties
    where not is_robot and coalesce(gebeurd_op, ontvangen_op) >= v_van
  ),
  bezoek as (select pad, count(distinct sessie) bezoeken, count(*) weergaven from m where gebeurtenis = 'pagina' group by pad),
  tijd as (select pad, percentile_cont(0.5) within group (order by seconden) mediaan_sec from m where gebeurtenis = 'tijd_op_pagina' and seconden is not null group by pad),
  scr as (select pad, diepte_pct, count(distinct sessie) sessies from m where gebeurtenis = 'scroll' group by pad, diepte_pct),
  kl as (select pad, count(*) kliks from m where gebeurtenis = 'klik' group by pad),
  volgorde as (select sessie, pad, row_number() over (partition by sessie order by coalesce(gebeurd_op, ontvangen_op) desc) rn from m where gebeurtenis = 'pagina' and sessie is not null),
  vertrek as (select pad, count(*) vertrekken from volgorde where rn = 1 group by pad),
  paginas as (
    select b.pad, b.bezoeken, b.weergaven, round(t.mediaan_sec::numeric) mediaan_sec, coalesce(k.kliks, 0) kliks,
      coalesce(v.vertrekken, 0) vertrekken,
      round(100.0 * coalesce(v.vertrekken, 0) / nullif(b.bezoeken, 0)) vertrek_pct,
      (select jsonb_object_agg(d::text, round(100.0 * coalesce((select s.sessies from scr s where s.pad = b.pad and s.diepte_pct = d), 0) / nullif(b.bezoeken, 0)))
         from unnest(array[25, 50, 75, 90, 100]) d) scroll_pct
    from bezoek b left join tijd t using (pad) left join kl k using (pad) left join vertrek v using (pad)
  ),
  knoppen as (
    select m.pad, coalesce(m.element_tekst, '(zonder tekst)') tekst, m.onderdeel, m.element_doel doel, count(*) kliks, count(distinct m.sessie) sessies,
      round(100.0 * count(distinct m.sessie) / nullif(max(b.bezoeken), 0)) pct_bezoekers
    from m left join bezoek b using (pad)
    where m.gebeurtenis = 'klik' group by 1, 2, 3, 4
  ),
  formulieren as (
    select pad, coalesce(element_tekst, 'formulier') formulier,
      count(distinct sessie) filter (where gebeurtenis = 'formulier_start') gestart,
      count(distinct sessie) filter (where gebeurtenis = 'formulier_verzonden') verzonden
    from m where gebeurtenis in ('formulier_start', 'formulier_verzonden') group by 1, 2
  )
  select jsonb_build_object(
    'periode_dagen', greatest(1, least(coalesce(p_dagen, 30), 365)),
    'gegenereerd_op', now(),
    'totaal', jsonb_build_object(
      'bezoekers', (select count(distinct sessie) from m),
      'paginaweergaven', (select count(*) from m where gebeurtenis = 'pagina'),
      'kliks', (select count(*) from m where gebeurtenis = 'klik'),
      'formulieren_gestart', (select count(distinct sessie) from m where gebeurtenis = 'formulier_start'),
      'formulieren_verzonden', (select count(distinct sessie) from m where gebeurtenis = 'formulier_verzonden'),
      'robots_uitgefilterd', (select count(*) from public.bg_interacties where is_robot and coalesce(gebeurd_op, ontvangen_op) >= v_van),
      'apparaten', (select coalesce(jsonb_object_agg(apparaat, n), '{}'::jsonb) from (select apparaat, count(distinct sessie) n from m where apparaat is not null group by 1) a),
      'bronnen', (select coalesce(jsonb_agg(jsonb_build_object('bron', bron, 'bezoekers', n) order by n desc), '[]'::jsonb) from (select coalesce(nullif(bron_domein, ''), '(direct)') bron, count(distinct sessie) n from m group by 1 order by 2 desc limit 10) b),
      'toestemming_pct', (select round(100.0 * count(distinct sessie) filter (where toestemming) / nullif(count(distinct sessie), 0)) from m)
    ),
    'paginas', coalesce((select jsonb_agg(to_jsonb(p) order by p.bezoeken desc) from paginas p), '[]'::jsonb),
    'knoppen', coalesce((select jsonb_agg(to_jsonb(k) order by k.kliks desc) from (select * from knoppen order by kliks desc limit 300) k), '[]'::jsonb),
    'formulieren', coalesce((select jsonb_agg(jsonb_build_object('pad', f.pad, 'formulier', f.formulier, 'gestart', f.gestart, 'verzonden', f.verzonden,
        'gestrand', greatest(f.gestart - f.verzonden, 0), 'gestrand_pct', round(100.0 * greatest(f.gestart - f.verzonden, 0) / nullif(f.gestart, 0))) order by f.gestart desc) from formulieren f), '[]'::jsonb)
  ) into v;
  return v;
end $function$;
revoke all on function public.bg_meetoverzicht(text,integer) from public, anon, authenticated;
grant execute on function public.bg_meetoverzicht(text,integer) to service_role;

CREATE OR REPLACE FUNCTION public.bg_experiment_actie(p_token text, p_experiment_id text, p_actie text, p_besluit text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.social_experiments; v_res jsonb; v_uplift numeric; v_p numeric; v_n int; v_status text;
begin
  if not public.bg_dagoverzicht_toegang(p_token) then
    raise exception 'GEEN_TOEGANG' using errcode = '42501'; end if;
  select * into e from public.social_experiments where tenant_id = 'bedrijfsgeheugen' and experiment_id = p_experiment_id for update;
  if not found or e.onderdeel is null then raise exception 'ONBEKEND_EXPERIMENT'; end if;

  if p_actie = 'goedkeuren' and e.status = 'PLANNED' and e.besluit is null then
    update public.social_experiments set besluit = 'goedgekeurd', besloten_op = now(), updated_at = now()
    where tenant_id = e.tenant_id and experiment_id = e.experiment_id;
  elsif p_actie = 'ingevoerd' and e.status = 'PLANNED' and e.besluit = 'goedgekeurd' then
    update public.social_experiments set status = 'ACTIVE', besluit = null, started_at = now(), beslisdatum = current_date + coalesce(looptijd_dagen, 21),
      basislijn = intern.bg_experiment_meet(pagina, meetpunt, now() - make_interval(days => coalesce(looptijd_dagen, 21)), now()), updated_at = now()
    where tenant_id = e.tenant_id and experiment_id = e.experiment_id;
  elsif p_actie = 'afwijzen' and e.status = 'PLANNED' then
    update public.social_experiments set status = 'ROLLED_BACK', besluit = 'afgewezen', besloten_op = now(), ended_at = now(), updated_at = now()
    where tenant_id = e.tenant_id and experiment_id = e.experiment_id;
  elsif p_actie = 'besluiten' and e.status = 'ACTIVE' and p_besluit in ('behouden', 'verwerpen', 'verlengen') then
    if p_besluit = 'verlengen' then
      update public.social_experiments set beslisdatum = greatest(coalesce(beslisdatum, current_date), current_date) + coalesce(looptijd_dagen, 21), advies = null, updated_at = now()
      where tenant_id = e.tenant_id and experiment_id = e.experiment_id;
    else
      v_res := coalesce(e.resultaat, '{}'::jsonb);
      v_uplift := (v_res->>'uplift_relatief')::numeric; v_p := (v_res->>'p_waarde')::numeric; v_n := (v_res->'tijdens'->>'sessies')::int;
      v_status := case when p_besluit = 'behouden' then 'COMPLETE' when coalesce(v_n, 0) < coalesce(e.min_steekproef, 50) then 'INSUFFICIENT_EVIDENCE' else 'ROLLED_BACK' end;
      update public.social_experiments set status = v_status, besluit = p_besluit, besloten_op = now(), ended_at = now(), learning_id = 'experiment:' || e.experiment_id, updated_at = now()
      where tenant_id = e.tenant_id and experiment_id = e.experiment_id;
      insert into public.revenue_learnings (tenant_id, learning_id, fingerprint, component_scope, claim, effect_metric, effect_size, sample_size, confidence, status, baseline_definition, evidence_window, first_seen_at, last_validated_at, expires_or_review_at, evidence_refs)
      values ('bedrijfsgeheugen', 'experiment:' || e.experiment_id, 'experiment|' || e.experiment_id, coalesce(e.onderdeel, 'site') || ':' || coalesce(e.pagina, '*'),
        case when p_besluit = 'behouden' then 'Bevestigd: ' else 'Niet bevestigd: ' end || e.hypothesis,
        e.meetpunt, v_uplift, v_n, case when v_p is not null then round(1 - v_p, 4) end,
        case when p_besluit = 'behouden' then 'PROMOTED' else 'REJECTED' end,
        'zelfde pagina, ' || coalesce(e.looptijd_dagen, 21) || ' dagen vóór de start', to_char(e.started_at, 'YYYY-MM-DD') || ' t/m ' || to_char(now(), 'YYYY-MM-DD'),
        e.started_at, now(), now() + interval '180 days', jsonb_build_array(jsonb_build_object('experiment', e.experiment_id, 'resultaat', v_res)))
      on conflict (tenant_id, learning_id) do update set status = excluded.status, claim = excluded.claim, effect_size = excluded.effect_size, sample_size = excluded.sample_size, confidence = excluded.confidence, last_validated_at = now(), evidence_refs = excluded.evidence_refs, updated_at = now();
    end if;
  else
    raise exception 'ACTIE_NIET_TOEGESTAAN: % bij status %', p_actie, e.status;
  end if;
  return (select to_jsonb(x) - 'tenant_id' from public.social_experiments x where tenant_id = e.tenant_id and experiment_id = e.experiment_id);
end $function$;
revoke all on function public.bg_experiment_actie(text,text,text,text) from public, anon, authenticated;
grant execute on function public.bg_experiment_actie(text,text,text,text) to service_role;
