# Development ledger: original CRO handoff intake

- Parent: #4900; existing owner: bg-experimentcyclus; no parallel owner or new schedule.
- Evidence: source parity to exact main, 17/17 new tests, 7/7 owner tests, 6/6 preview policy tests, and separate read-only historical replay.
- Stage: candidate tested; production and business results not proven. Protected CI, merge, deployed source and real runtime readback still required.
- Prevention: only original stable identifiers; never count a source row as a received/claimed or completed experiment. Rollback by protected revert.

## CI regression follow-up (#6847)

Native replay reproduced 6 failures in the 11-test legacy consent fixture: its stripped handler lacked the real receiver helper. Inject the real helper and separate source queries; retain old assertions and add empty/error cases. All 43 targeted tests pass (13 consent fixture tests). Production readback remains pending.
