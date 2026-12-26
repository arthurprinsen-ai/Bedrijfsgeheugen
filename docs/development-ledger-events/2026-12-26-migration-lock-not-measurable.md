# Lock row for the not-measurable end state

- Fingerprint: `engineering|migration-lock|not-measurable|20261226-v1`
- Signal: 20261226190000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
