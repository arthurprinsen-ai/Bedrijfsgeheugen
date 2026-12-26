# Development ledger event — not-measurable handoff stays open

- Date: 2026-12-26
- Obligation: `powerhouse|runtime-health|not-measurable-handoff-violated-terminal-guard|20261226-v1`
- Delivery lane: automation
- Root cause: a new CANCELLED path violated the existing terminal proof guard; the caught error left no event.
- Change: the handoff stays OPEN with its own stage; a failed reconciliation writes an error event.
- Regression: `tests/brain-not-measurable-handoff-stays-open-20261226.test.mjs`
- Rollback: protected revert.
- Terminal proof required: a new `original_content_handoff_assurance` receipt after deployment.
