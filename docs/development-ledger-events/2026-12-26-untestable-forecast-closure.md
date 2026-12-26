# Development ledger event — closing route for untestable forecasts

- Date: 2026-12-26
- Obligation: `powerhouse|forecast|untestable-private-forecast-closure|20261226-v1`
- Delivery lane: automation
- Root cause: no closing route for private forecasts and a daily duplicate key.
- Change: bounded hourly closure as not testable; one open forecast per company and trigger.
- Regression: `tests/brain-untestable-forecast-closure-20261226.test.mjs`
- Rollback: protected revert plus reset on the contract marker.
- Terminal proof required: hourly health row with a falling backlog and unchanged forecast quality.
