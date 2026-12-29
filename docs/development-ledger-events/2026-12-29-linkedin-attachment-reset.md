# Development ledger event — LinkedIn attachment reset

- Date: 2026-12-29
- Obligation: `powerhouse|linkedin|old-attachment-expected-after-replacement|20261229-v1`
- Delivery lane: backend
- Root cause: attachment fields were only added, never cleared.
- Regression: `tests/brain-linkedin-attachment-reset-20261229.test.mjs`
- Rollback: revert the change.
- Terminal proof required: read-back of a replaced post without a false mismatch.
