# Lock row for the handoff repair

- Fingerprint: `engineering|migration-lock|handoff-stays-open|20261226-v1`
- Signal: 20261226220000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
