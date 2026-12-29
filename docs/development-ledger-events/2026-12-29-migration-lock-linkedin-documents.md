# Lock row for the LinkedIn documents bucket

- Fingerprint: `engineering|migration-lock|linkedin-documents|20261229-v1`
- Signal: 20261229143000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
