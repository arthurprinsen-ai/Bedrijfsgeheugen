# 2026-12-01: janitor no longer conflicts with its own receipt after a rerun

Janitor run 46536365143 failed with `BRAIN_BATCH_READBACK_CONFLICT`. The stored receipt for run 46427286700 attempt 3 was recorded from the run listing (created 13:19:45, completed 13:30:22). After a fourth attempt, the same attempt was read from the attempt endpoint (created 13:27:34, completed 13:30:23), which produced another payload hash.

Receipt comparison now ignores only these two projection-dependent timestamps. All identity fields must match exactly, and the stored receipt is never rewritten.

Rollback: revert through a protected pull request. Open: proof from a janitor run after merge.
