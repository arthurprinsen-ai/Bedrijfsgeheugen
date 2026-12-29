# Development ledger event — company post topic choice

- Date: 2026-12-29
- Obligation: `powerhouse|linkedin|company-topic-ignores-no-auto-publish|20261229-v1`
- Delivery lane: backend
- Root cause: the writer of the advice set a flag that no reader checked.
- Regression: `tests/brain-company-post-topic-choice-20261229.test.mjs`
- Rollback: revert the change.
- Terminal proof required: a company post on a fitting topic, read back.
