# Lock row for the forecast calibration lineage projection

- Fingerprint: `engineering|migration-lock|forecast-calibration-lineage|20261229-v1`
- Signal: 20261229194500 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
