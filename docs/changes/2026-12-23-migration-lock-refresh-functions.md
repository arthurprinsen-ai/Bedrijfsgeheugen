# 2026-12-23 - Lock row for the refresh-functions migration

Migration `20261221090000` (`refresh_functions_delete_where_true`) is applied in production and read back. This change appends its row to `supabase/migration-history.lock.json` (938 rows). Existing rows are untouched. Whether the daily revenue run now returns HTTP 200 is measured on the first 06:14 UTC call after the migration; until then not proven.
