# Approved blog: a blocked duplicate names the stuck candidate

Date: 2027-01-02. Owner: engineering (innovation run). Fingerprint `delivery|approved-blog|stuck-candidate-red-every-day|20270102-v1`.

## What was measured
- 14 of 14 scheduled `approved-central-blog` runs since 2026-12-19 are red; last 100 completed runs: 61 failure, 39 success.
- Cause: candidate PR #6549 (`afas-koppelen-praktisch-stappenplan`) is open since 2026-12-18, merge state dirty, terminal lease. Each run re-selects the slug and stops at the duplicate-obligation preflight.
- The article is not live (404 on 2027-01-02).

## What changed
`scripts/ci/approved-blog-obligation-dedupe.mjs` still blocks on a duplicate obligation. The message now adds `existing_candidate #<pr> age_days=<n> lease=<state>` and the instruction to recover that PR through its same owner. No gate or threshold changed.

## Not done
PR #6549 is not touched. It holds a terminal lease and is behind main; recovery is the existing same-owner route (update-branch, then Writer-Lease-Head in the body), which needs Arthur's mandate. No effect on publication is claimed.

## Review
2027-01-16: scheduled runs ending success per 14 days, and whether the article is live. Fewer than 30 observations is a direction, not a conclusion.

## Backlog closed with evidence
- Portal visual density (`4d2ecf41`): the two scheduled failures on main were screenshot timeouts of 30 s, not oversized-cascade findings; 96 of 100 runs green, none in 61 days.
- Approved blog stale queue (`3b1d5796`): run 53161810627 skips two already-published queue items as designed.
