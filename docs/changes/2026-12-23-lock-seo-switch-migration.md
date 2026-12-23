# Lock row for 20261223140000

The provider applied `20261223140000:seo_switch_action_stable_dedupe_key_v1` (read back from `supabase_migrations.schema_migrations`; the function `powerhouse_activate_all_growth_plays_v2` contains the stable key). This change only appends that identity to `supabase/migration-history.lock.json`. Follow-up of #6599. Fingerprint: `powerhouse|growth-plays|seo-switch-action-dedupe-key-includes-run-date-no-consumer|20261223-v1`.

Still open: a natural run after the migration must show at most 6 new rows once and then no daily growth.

## Delivery note (Supabase preview)
The first preview run of this PR failed with SQLSTATE 23505 (duplicate `schema_migrations` version 20261007111513). The provider retried and the preview branch recovered (all tasks green at 11:21 UTC), but the provider check run kept its first failed conclusion. This PR does not touch that migration. Registered as `delivery|supabase-preview|duplicate-schema-migrations-version-blocks-lock-pr|20261223-v1`; prevention: when a preview branch recovers after a transient provider failure, push a content change (not an empty commit) so the provider re-evaluates the check.
