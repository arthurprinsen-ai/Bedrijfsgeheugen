# Lock row for the repeated evaluation repair

- Fingerprint: `engineering|migration-lock|repeated-evaluation-repair|20261227-v1`
- Signal: 20261227213000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
