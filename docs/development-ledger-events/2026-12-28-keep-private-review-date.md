# Development ledger event — Keep the private review date

- Date: 2026-12-28
- Obligation: `powerhouse|learning|private-review-date-reset-by-hourly-refresh|20261228-v1`
- Root cause: a second writer reset the review date every hour.
- Change: the shared merge keeps the date while the forecast is unchanged.
- Regression: `tests/brain-keep-private-review-date-20261228.test.mjs` and `tests/supabase/predictive-uncertainty-retention-v1.sql`
- Rollback: new migration with the previous function.
- Terminal proof required: zero overdue after a review and a refresh in production.
