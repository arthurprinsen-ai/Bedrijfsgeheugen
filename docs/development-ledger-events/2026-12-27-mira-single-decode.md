# Development ledger event — Mira single decode

- Date: 2026-12-27
- Obligation: `powerhouse|mira|frame-step-decodes-clip-eight-times|20261227-v1`
- Delivery lane: automation
- Root cause: eight separate decodes of the same clip in one request.
- Regression: `tests/brain-mira-single-decode-20261227.test.mjs`
- Rollback: revert the change.
- Terminal proof required: production readback without time-out.
