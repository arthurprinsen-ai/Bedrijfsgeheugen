# Lock row for 20261223140000

The provider applied `20261223140000:seo_switch_action_stable_dedupe_key_v1` (read back from `supabase_migrations.schema_migrations`; the function `powerhouse_activate_all_growth_plays_v2` contains the stable key). This change only appends that identity to `supabase/migration-history.lock.json`. Follow-up of #6599. Fingerprint: `powerhouse|growth-plays|seo-switch-action-dedupe-key-includes-run-date-no-consumer|20261223-v1`.

Still open: a natural run after the migration must show at most 6 new rows once and then no daily growth.
