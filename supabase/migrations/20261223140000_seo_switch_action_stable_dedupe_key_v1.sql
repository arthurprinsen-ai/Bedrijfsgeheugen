-- Growth play "competitor-switch-pages": the dedupe key used to contain p_run_date, so every
-- daily run inserted a new sales action (and, through the executor, a new content
-- recommendation) per trigger type. 6 distinct subjects produced 298 rows between
-- 2026-09-28 and 2026-12-22. The key is now stable per trigger type; the existing
-- ON CONFLICT upsert refreshes evidence instead of inserting a new row.
-- Existing rows are left untouched (no deletion, no status change).
do $migration$
declare
  v_def text;
  v_old constant text := $old$'growth-play:seo-switch:'||p_run_date::text||':'||md5(p.trigger_type)$old$;
  v_new constant text := $new$'growth-play:seo-switch:'||md5(p.trigger_type)$new$;
begin
  select pg_get_functiondef(p.oid) into v_def
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'powerhouse_activate_all_growth_plays_v2';

  if v_def is null then
    raise exception 'powerhouse_activate_all_growth_plays_v2 not found';
  end if;
  if position(v_new in v_def) > 0 then
    return; -- already applied
  end if;
  if position(v_old in v_def) = 0 then
    raise exception 'seo-switch dedupe key expression not found; refusing to patch blindly';
  end if;

  execute replace(v_def, v_old, v_new);
end
$migration$;
