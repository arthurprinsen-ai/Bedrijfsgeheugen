# Development ledger event — calibration UTC offset

- Date: 2026-12-27
- Obligation: `powerhouse|learning|calibration-utc-offset-rejected|20261227-v1`
- Delivery lane: automation
- Root cause: the date rule rejected the UTC notation that the input itself uses.
- Change: accept `+00:00` next to `Z`; tell the model about the existing two-source rule.
- Regression: `tests/brain-calibration-utc-offset-20261227.test.mjs`
- Rollback: protected revert.
- Terminal proof required: a new row in `powerhouse_forecast_calibration` from a natural run.
