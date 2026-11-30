-- Company-name lookup indexes that match the expression the functions actually query.
-- The earlier indexes were built with '\\s+' (a literal backslash followed by s), while every
-- consumer queries '\s+' (whitespace). The planner therefore scanned the full table per company
-- and powerhouse-identity-graph-v1 hit the 120 s statement timeout. Additive only; no data change.

create index if not exists powerhouse_runtime_events_company_norm_v2_idx
  on public.powerhouse_runtime_events
  (lower(regexp_replace(trim(coalesce(company_key,'')), '\s+', ' ', 'g')), occurred_at desc);

create index if not exists powerhouse_predictive_signals_company_norm_v2_idx
  on public.powerhouse_predictive_signals
  (lower(regexp_replace(trim(entity_key), '\s+', ' ', 'g')), observed_at desc)
  where entity_scope = 'company';

analyze public.powerhouse_runtime_events;
analyze public.powerhouse_predictive_signals;
