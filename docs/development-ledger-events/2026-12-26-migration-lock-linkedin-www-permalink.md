# Lock row for the www permalink migration

- Fingerprint: `engineering|migration-lock|linkedin-personal-www-permalink|20261226-v1`
- Signal: 20261226173000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
