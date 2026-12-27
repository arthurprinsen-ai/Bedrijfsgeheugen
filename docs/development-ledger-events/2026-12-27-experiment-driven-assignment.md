# Development ledger event — Experiment-driven assignment

- Date: 2026-12-27
- Obligation: `powerhouse|evidence-health|assignment-demanded-outside-experiments|20261227-v1`
- Root cause: the counter was broader than its contract.
- Change: two views; assignment required only for experiment-driven actions.
- Regression: `tests/brain-experiment-driven-assignment-20261227.test.mjs`
- Rollback: new migration with the previous views.
- Terminal proof required: production view shows 1 `missing_assignment`.
