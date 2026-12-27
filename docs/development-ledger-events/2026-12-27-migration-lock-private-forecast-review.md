# Lock row for the private forecast review

- Fingerprint: `engineering|migration-lock|private-forecast-review|20261227-v1`
- Signal: 20261227210000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
