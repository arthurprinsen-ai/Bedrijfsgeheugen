# Development ledger event — company story memory

- Date: 2026-12-29
- Obligation: `powerhouse|linkedin|refused-story-chosen-again|20261229-v1`
- Delivery lane: backend
- Root cause: the topic choice knew published posts only, not refused drafts.
- Regression: `tests/brain-company-story-memory-20261229.test.mjs`
- Rollback: revert the change.
- Terminal proof required: a company post on another topic, read back.
