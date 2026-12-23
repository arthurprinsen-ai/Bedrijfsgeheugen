# 2026-12-21 - Refresh functions: DELETE with WHERE

The daily revenue-intelligence run returned HTTP 500 (`DELETE requires a WHERE clause`) while the cron reported success. Cause: PostgREST preloads pg_safeupdate, and two refresh functions used a bare DELETE. Migration `20261221090000` adds `where true` to both; logic is unchanged. Regression: `tests/brain-refresh-functions-delete-where-20261221.test.mjs`. Proof of the effect: HTTP 200 on the 2026-12-22 06:14 UTC call; until then not proven.
