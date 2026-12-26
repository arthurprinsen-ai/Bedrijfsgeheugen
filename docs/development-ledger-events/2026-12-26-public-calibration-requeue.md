# Development ledger event — public calibration requeue

- Date: 2026-12-26
- Obligation: `powerhouse|learning|public-calibration-parked-by-old-evidence|20261226-v1`
- Delivery lane: automation
- Root cause: a repaired evidence selection did not requeue the attempts that the broken one had parked for seven days.
- Change: one-time requeue; terminal state for public forecasts judged unprovable 30 days after their horizon.
- Regression: `tests/brain-public-calibration-requeue-20261226.test.mjs`
- Rollback: protected revert; rows carry their previous due date and contract marker.
- Terminal proof required: a calibrator run with due above 0 and a readback of the new result counts.
