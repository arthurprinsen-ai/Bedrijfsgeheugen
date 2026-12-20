# 2026-12-20 - Migration parity report

- Fingerprint: `engineering|migration-parity|repeatable-provider-git-lock-report|20261220-v1`
- Signal: own measured gap, candidate `supabase-production-schema-out-of-band-drift-v1`; baseline 931/931/931, no drift.
- Change: read-only tool `tools/delivery/migration-parity-report.mjs`.
- Regression: `tests/brain-migration-parity-report-20261220.test.mjs`.
- Result metric: PRs or main runs red from migration drift per 14 days; review 2027-01-04. No effect claimed.
