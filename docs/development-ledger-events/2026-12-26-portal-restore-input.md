# Development ledger event — portal restore input

- Date: 2026-12-26
- Obligation: `portal|security|restored-file-rendered-as-html|20261226-v1`
- Root cause: outside data entered the page state without a check.
- Change: one cleaning step at entry, fixed layout elements for explanations.
- Regression: `tests/brain-portal-restore-input-20261226.test.mjs`
- Rollback: protected revert.
