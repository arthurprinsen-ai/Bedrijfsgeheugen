# 2026-12-16 lock row for agent handoff status

Follow-up to PR #6493. Readback first: `schema_migrations` contains 20261216100000; anon and authenticated cannot select the view, service_role can; 17 edges read: 9 PRODUCING, 5 STALE, 2 EMPTY, 1 UNDATED. Change: one lock row, test requires it. No runtime code.
