# Lock row for the commercial copy quality source migration

- Fingerprint: `engineering|migration-lock|commercial-copy-quality-source-guarded|20261223-v1`
- Signal: 20261223150000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
