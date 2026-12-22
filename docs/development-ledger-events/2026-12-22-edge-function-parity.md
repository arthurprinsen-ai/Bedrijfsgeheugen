# 2026-12-22 - Edge function parity report and ratchet

- Fingerprint: `engineering|edge-function-deploy|undeclared-function-never-deployed-silently|20261222-v1`
- Signal: own measured gap. `commercial-lead-ingest` v8 (2026-09-06) while its source changed on 2026-12-21; 16 of 69 function directories undeclared in `supabase/config.toml`.
- Change: read-only tool `tools/delivery/edge-function-parity-report.mjs`, declaration of `commercial-lead-ingest`, ratchet test.
- Regression: `tests/brain-edge-function-parity-report-20261222.test.mjs`.
- Result metric: undeclared function directories and merged-but-undeployed Edge changes per 14 days; review 2027-01-05. No effect claimed.
