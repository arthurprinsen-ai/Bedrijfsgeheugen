# Lock row for the kept review date

- Fingerprint: `engineering|migration-lock|keep-private-review-date|20261228-v1`
- Signal: 20261228124000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
