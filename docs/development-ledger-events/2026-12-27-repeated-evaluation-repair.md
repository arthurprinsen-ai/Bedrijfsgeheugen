# Development ledger event — repeated evaluation repair

- Date: 2026-12-27
- Obligation: `powerhouse|runtime|same-evaluation-fails-every-run|20261227-v1`
- Delivery lane: backend
- Root cause: one page read out of two, later checks overwriting earlier proof, and not-due or gone counted as failed.
- Change: bounded page search, preserved proof with a separate latest check, distinct classes, one row per verdict change.
- Regression: `tests/brain-repeated-evaluation-repair-20261227.test.mjs`
- Rollback: protected revert and a migration restoring the previous function bodies.
- Terminal proof required: natural content tick, metrics poll and source capture without the repeated errors.
