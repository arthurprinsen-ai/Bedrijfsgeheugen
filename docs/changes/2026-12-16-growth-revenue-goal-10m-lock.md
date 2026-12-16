# 2026-12-16 lock line for the revenue goal migration

Follow-up to PR #6480. Readback first: `schema_migrations` contains 20261216070000 and the live definition of `powerhouse_capture_growth_source_daily_v1` uses a goal of 10,000,000 EUR. Change: lock line added, test requires it. No runtime code.

Open: the first natural daily run will show the new goal in `revenue_goal` rows; earlier rows keep the old goal.
