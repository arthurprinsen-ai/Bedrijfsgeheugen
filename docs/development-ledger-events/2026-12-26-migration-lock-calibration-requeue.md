# Lock row for the calibration requeue

- Fingerprint: `engineering|migration-lock|calibration-requeue|20261226-v1`
- Signal: 20261226230000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
