# Lock row for the human sessions view

- Fingerprint: `engineering|migration-lock|human-sessions-view|20261229-v1`
- Signal: 20261229070000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
