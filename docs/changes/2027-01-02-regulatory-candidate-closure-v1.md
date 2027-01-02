# Regulatory source watch hands over a complete candidate

The daily writer opened a pull request that could never merge: one changed file, no closure set and no required checks on its head. The recovery supervisor reported this every run and could not fix it.

- The writer now adds the learning record, change note and ledger entry and declares its scope.
- It starts `required-test` and `codeql` on the exact head. No check is skipped or lowered.
- It releases its own older, state-only observations, so at most one candidate stays open.
- The source hash covers visible text. The first run compares with the old method, so a real change is still reported.

Rollback: revert this pull request.
