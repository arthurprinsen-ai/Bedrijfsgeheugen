# Lock row for the email permission rule

- Fingerprint: `engineering|migration-lock|email-permission|20261227-v1`
- Signal: 20261227233000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
