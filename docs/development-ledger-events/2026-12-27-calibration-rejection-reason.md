# Development ledger event — calibration rejection reason

- Date: 2026-12-27
- Obligation: `powerhouse|learning|calibration-verdict-stored-without-rejection-reason|20261227-v1`
- Delivery lane: automation
- Root cause: rejected verdicts were stored as uncertain without the rule that stopped them.
- Change: store verdict and reason; close only on an allowed reason; judge unexplained verdicts once more.
- Regression: `tests/brain-calibration-rejection-reason-20261227.test.mjs`
- Rollback: protected revert; reopened rows carry their previous status and due date.
- Terminal proof required: a natural calibrator run with rejection counts and a readback of the reopened rows.
