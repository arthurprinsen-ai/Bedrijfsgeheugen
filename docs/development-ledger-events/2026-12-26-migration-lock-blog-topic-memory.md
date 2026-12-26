# Lock row for the blog topic memory

- Fingerprint: `engineering|migration-lock|blog-topic-memory|20261226-v1`
- Signal: 20261226140000 applied in production, missing from the lock.
- Change: one row appended.
- Regression: tests/brain-migration-lock-pr-gate-20261105.test.mjs
