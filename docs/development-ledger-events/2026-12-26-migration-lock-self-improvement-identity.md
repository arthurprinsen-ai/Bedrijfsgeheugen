# Lock row for the self-improvement identity migration

- Fingerprint: `engineering|migration-lock|self-improvement-identity|20261226-v1`
- Signal: 20261226100000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
