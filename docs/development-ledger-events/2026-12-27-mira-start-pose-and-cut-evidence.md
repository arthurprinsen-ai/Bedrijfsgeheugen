# Development ledger event — Mira start pose and cut evidence

- Date: 2026-12-27
- Obligation: `powerhouse|mira|prompt-contradicts-start-frame-and-sparse-temporal-evidence|20261227-v1`
- Delivery lane: backend
- Root cause: prompts contradicted the start frame; the continuity judge had 7 of 192 frames.
- Regression: `tests/brain-mira-start-pose-cut-evidence-20261227.test.mjs`
- Rollback: revert the change; the judge then works without the measurement.
- Terminal proof required: Instagram ID read back after a take that passes both proofs.
