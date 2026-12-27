# Repository hygiene no longer crashes on a branch it just deleted

Primary goal moved: none of the two commercial numbers directly. It keeps the delivery lane clean (no pile of stale page-check pull requests), which keeps engineering time on SEO and conversion work.

- Source: our own measured failure, run 52062620265 and the runs of 24 and 25 December.
- Cause: the run reads the branch list once, deletes the branches of the candidates it closes, then compares those same branches and gets 404.
- Hypothesis: with the stale list handled, a run with closing work ends green and writes its report.
- Main metric: share of scheduled hygiene runs with closing work that end success. Baseline 0 of 3. Review date 2027-01-11. Fewer than 30 runs is direction only.
- Change: skip branches deleted in the same run; record a branch that is already gone; other errors still fail the run. The report gets `branches_already_gone`.
- Not changed: the policy, the scheduler, which pull requests may be closed (bot-made, only `seo-status.json`, newest kept).
