# Development ledger event — Private forecast review

- Date: 2026-12-27
- Obligation: `powerhouse|learning|private-forecast-kept-open-without-reviewer|20261227-v1`
- Root cause: a state that waited for review had no reviewer.
- Change: first-party review in the existing hourly job, with a next review date.
- Regression: `tests/brain-private-forecast-review-20261227.test.mjs`
- Rollback: protected revert plus reset on the contract marker.
- Terminal proof required: health row of a scheduled run with the review counts.
