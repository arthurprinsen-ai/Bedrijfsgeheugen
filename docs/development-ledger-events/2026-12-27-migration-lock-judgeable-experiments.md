# Lock row for judgeable experiments

- Fingerprint: `engineering|migration-lock|judgeable-experiments|20261227-v1`
- Signal: 20261227223000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
