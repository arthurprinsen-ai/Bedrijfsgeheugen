# Development ledger event — not-measurable end state

- Date: 2026-12-26
- Obligation: `powerhouse|runtime-health|not-measurable-end-state|20261226-v1`
- Delivery lane: automation
- Root cause: passed windows and untestable forecasts had no terminal state; reactions-only snapshots were never evaluated.
- Change: bounded closure as not measurable, period-bound contact rule, scope-labelled reactions-only evaluation.
- Regression: `tests/brain-not-measurable-end-state-20261226.test.mjs`
- Rollback: protected revert plus reset on the contract marker.
- Terminal proof required: falling open windows and forecasts, and evaluations with scope `reactions_only`.
