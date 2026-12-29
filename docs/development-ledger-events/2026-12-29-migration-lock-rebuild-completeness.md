# Lock rows for rebuild completeness

- Fingerprint: `engineering|migration-lock|rebuild-completeness|20261229-v1`
- Signal: two migrations applied in production, missing from the lock.
- Change: two rows appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
