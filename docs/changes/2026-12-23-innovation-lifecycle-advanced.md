# Daily innovation steps accept candidates that moved on

## What

- The owner decision, evidence reconciliation and code selection hold a candidate that is past the first stage (`measuring`, `kept`, `rejected` and so on) and count it in the report as `lifecycle_advanced`.
- All identity, safety and rollback checks still run first. An unknown status still stops the run.
- The commercial e-mail quality source moves from `guard_required` to `guarded`.

## Why

One candidate was correctly moved to `measuring` in PR #6589. The daily run only accepted `candidate`, so all fifteen stopped. In earlier runs the same job was red because the e-mail quality source was never moved on after its guard was merged in PR #6094.

## Evidence for `guarded`

- The guard is on main since 21 November 2026 and its 15 tests pass.
- Both live functions (`powerhouse-autonomous-outreach`, `powerhouse-commercial-message-composer`) are byte-identical to main.
- Replay on production: all 8 sent messages with internal labels would now be blocked.

It is not `verified`: no commercial e-mail has been sent since the guard went live.

## Open

- The model catalogue job stays red until the 110 model records are checked against supplier pages again. No dates were changed here.
- A late scheduled run after an earlier run on the same day still reports a visible duplicate. That is existing, deliberate behaviour.
