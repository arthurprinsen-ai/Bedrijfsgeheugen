# Lock row for the calibration rejection reason

- Fingerprint: `engineering|migration-lock|calibration-rejection-reason|20261227-v1`
- Signal: 20261227090000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
