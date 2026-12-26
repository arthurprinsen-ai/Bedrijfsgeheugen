# Lock row for the security sweep quiet slot

- Fingerprint: `engineering|migration-lock|security-quiet-slot|20261226-v1`
- Signal: 20261226210000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
