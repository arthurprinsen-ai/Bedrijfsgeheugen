# 2026-12-21 - Lock rows for four applied migrations

- Fingerprint: `db|migration-lock|four-applied-20261220|20261221-v1`
- Signal: migration-lock parity check red on every pull request; four migrations of 20 December were applied in production without lock rows.
- Change: lock-only append of the four exact production identities, read back from `supabase_migrations.schema_migrations` on 21 December 2026.
- Regression: existing migration-lock tests.
