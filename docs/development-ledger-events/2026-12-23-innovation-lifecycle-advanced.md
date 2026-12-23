# Development ledger event — innovation lifecycle advanced

- Date: 2026-12-23
- Obligation: `powerhouse|innovation|lifecycle-advanced-aborts-batch|20261223-v1`
- Delivery lane: automation
- Root cause: the daily steps rejected every status except `candidate`; one quality source was never moved on after its guard was merged.
- Change: later stages are held and counted after all identity checks; exact quality source to `guarded` with evidence.
- Regression: `tests/brain-innovation-lifecycle-advanced-20261223.test.mjs`
- Rollback: protected revert.
- Terminal proof required: migration readback and a daily run in which `improve` and `original-innovation-code-candidate` succeed.
