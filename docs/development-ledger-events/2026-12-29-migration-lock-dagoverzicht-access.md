# Lock row for day overview access

- Fingerprint: `engineering|migration-lock|dagoverzicht-access|20261229-v1`
- Signal: migration applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
