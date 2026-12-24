# PR admission preflight (engineering, daily innovation run)

- Gap: metadata and scope errors in a pull request body only showed up after the PR was open and the required admission check was red. Seen on 2026-10-30 (PR #5211, four missing fields) and 2026-12-24 (`SCOPE_CONTAMINATED` because `Change-Scope` was split over two lines).
- Change: `tools/delivery/pr-admission-preflight.mjs`. Run `node tools/delivery/pr-admission-preflight.mjs --body-file body.md` on the branch before opening the PR. It reads the changed files against the merge base and runs the same parsers the checks use (`parseDeliveryMetadata`, `validateDeliveryMetadata`, `parseDeclaredChangeScope`, `evaluateBranchHygiene`).
- Errors (exit 1): metadata codes, `CHANGE_SCOPE_*`, `SCOPE_BUDGET_*`, `SCOPE_CONTAMINATED`, and a `Change-Scope` that continues on the next line. Advisories: closure set incomplete, declared path not changed, `Base-SHA` differs from the merge base.
- Limits: it does not replace any required check, does not call GitHub, and the closure-set advisory is a reminder, not a gate. No scheduler, workflow, gate or threshold was added or changed.
- Hypothesis, metric and review date (2027-01-08): see `brain/learning/2026-12-24-pr-admission-preflight-v1.json`. No effect claimed.
