# Development ledger event — company topic supply

- Date: 2026-12-29
- Obligation: `powerhouse|linkedin|company-topics-run-dry|20261229-v1`
- Delivery lane: backend
- Root cause: eleven topics for a page that needs more than twenty-one.
- Regression: `tests/brain-company-topic-supply-20261229.test.mjs`
- Rollback: revert the change.
- Terminal proof required: a company post on a library topic, read back.
