# 2026-12-21 - Refresh functions: DELETE with WHERE

- Fingerprint: `engineering|powerhouse-revenue-intelligence|bare-delete-blocked-by-safeupdate-over-rest|20261221-v1`
- Signal: net._http_response 500 on /daily at 06:14 UTC behind a succeeded cron.
- Change: migration 20261221090000, `where true` on two bare DELETEs.
- Regression: `tests/brain-refresh-functions-delete-where-20261221.test.mjs`. Review 2026-12-23; no effect claimed.
