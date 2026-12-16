# 2026-12-16 lock row for forecast resolution observability

Follow-up to PR #6489. Readback first: `schema_migrations` contains 20261216090000; anon and authenticated cannot select the view, service_role can; production counts 13,101 censored, 509 non-commercial, 150 observable. Change: one lock row, test requires it. No runtime code.
