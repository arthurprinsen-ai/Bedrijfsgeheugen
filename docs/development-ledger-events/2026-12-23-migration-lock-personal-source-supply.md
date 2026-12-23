# Lock row for the personal source supply migration

- Fingerprint: `engineering|migration-lock|personal-source-supply-never-dry|20261223-v1`
- Signal: 20261223110000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
