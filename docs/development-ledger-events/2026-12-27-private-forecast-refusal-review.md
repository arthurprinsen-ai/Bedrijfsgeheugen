# Development ledger event — Refusal and owner check as proof

- Date: 2026-12-27
- Obligation: `powerhouse|learning|refusal-and-owner-check-not-usable-as-proof|20261227-v1`
- Root cause: existing proof had no route into the review.
- Change: owner inbox check and explicit refusal are evaluated by the hourly review.
- Regression: `tests/brain-private-forecast-refusal-review-20261227.test.mjs`
- Rollback: protected revert plus reset on the contract marker.
- Terminal proof required: health row of a scheduled run with the missed and closed counts.
