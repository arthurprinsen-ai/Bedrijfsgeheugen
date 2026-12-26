# Lock row for the untestable forecast closure

- Fingerprint: `engineering|migration-lock|untestable-forecast-closure|20261226-v1`
- Signal: 20261226120000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
