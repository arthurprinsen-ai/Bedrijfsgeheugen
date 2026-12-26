# Lock row for the security sweep and repair loop

- Fingerprint: `engineering|migration-lock|security-sweep|20261226-v1`
- Signal: 20261226200000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
