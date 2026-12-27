# Development ledger event — calibration timestamp redaction

- Date: 2026-12-27
- Obligation: `powerhouse|learning|calibration-timestamp-redacted-as-phone|20261227-v1`
- Delivery lane: automation
- Root cause: the phone filter redacted the creation timestamp, so no forecast window could be read.
- Change: a complete, valid UTC timestamp skips the contact filter; free text keeps it.
- Regression: `tests/brain-calibration-timestamp-redaction-20261227.test.mjs`
- Rollback: protected revert.
- Terminal proof required: a new row in `powerhouse_forecast_calibration` from a natural run.
