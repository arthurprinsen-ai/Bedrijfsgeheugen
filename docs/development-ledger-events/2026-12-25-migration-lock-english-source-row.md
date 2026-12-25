# Lock row for the English source row migration

- Fingerprint: `engineering|migration-lock|english-expertise-source-row|20261225-v1`
- Signal: 20261225120000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
