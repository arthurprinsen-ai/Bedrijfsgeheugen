# Development ledger event — Instagram connection owner

- Date: 2026-12-28
- Obligation: `powerhouse|instagram|composio-account-owner-missing|20261228-v1`
- Delivery lane: backend
- Root cause: configured account ID from another Composio project, and `user_id` missing in tool calls.
- Regression: `tests/brain-instagram-composio-account-owner-20261228.test.mjs`
- Rollback: revert the change.
- Terminal proof required: Instagram ID read back.
