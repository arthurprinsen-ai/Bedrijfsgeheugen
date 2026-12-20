# Migration parity report (engineering, daily innovation run)

- Gap: candidate `supabase-production-schema-out-of-band-drift-v1` (open since 2026-10-10) had no repeatable comparison. Per pull request only the changed identities were verified.
- Change: `tools/delivery/migration-parity-report.mjs` compares provider rows, `supabase/migrations/*.sql` and `supabase/migration-history.lock.json` by version and name. It names each drift class and the existing owner who repairs it. Read-only; never replays SQL; an empty provider answer fails instead of passing.
- Use: read `supabase_migrations.schema_migrations` as JSON rows, then `node tools/delivery/migration-parity-report.mjs rows.json`.
- Baseline 2026-12-20: provider 931, Git 931, lock 931, latest 20261219100000, 0 findings.
- Hypothesis and metric: see `brain/learning/2026-12-20-migration-parity-report-v1.json`. Review 2027-01-04. No effect claimed.
- No scheduler, workflow or gate was added or changed.
