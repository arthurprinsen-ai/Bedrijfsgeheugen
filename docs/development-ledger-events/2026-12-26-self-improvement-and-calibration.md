# Development ledger event — self-improvement identity and calibration evidence

- Date: 2026-12-26
- Obligation: `powerhouse|learning|obligation-identity-and-horizon-evidence|20261226-v1`
- Delivery lane: automation
- Root cause: upsert rewrote an immutable hash; calibration evidence came from a global top list outside topic and horizon.
- Change: revision kept in evidence; evidence selected per forecast; no model call without two references.
- Regression: `tests/brain-self-improvement-and-calibration-20261226.test.mjs`
- Rollback: protected revert.
- Terminal proof required: successful nightly run and a calibrator run with the new detail field.
