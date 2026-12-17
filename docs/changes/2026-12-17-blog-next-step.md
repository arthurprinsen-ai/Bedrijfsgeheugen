# 2026-12-17 Next step near the top of every blog

Measured: on `/blog/werkinstructie-voorbeeld/` (most visited page by humans) the first in-content link to the scan or a call sat at roughly 7500px on a 390px screen. All-time 30 day human clicks towards `/frisse-blik` were 8, and no website scan or form submission with a real address was recorded.

Change: `tools/site-shell/apply-blog-next-step.mjs` adds one block after the article intro of every blog, in Dutch and English. Primary action stays the free Frisse Blik; the self-scan is secondary.

Experiment
- Hypothesis: readers who see a next step early click it more often.
- Metric: human clicks to `/frisse-blik` or `/zelfscan` per human blog session (`bg_interacties`, `is_robot=false`).
- Review: 2027-01-07. Decision: KEEP, ROLLBACK or NO_ACTION_EVIDENCE_INSUFFICIENT (fewer than 30 human blog sessions is not a conclusion).
- Rollback: remove the `blog-next-step` phase from `tools/ci/netlify-build-entry.mjs`.

This was the fifth site change of 2026-12-17, above the limit of three per day, on Arthur's explicit request the same day to build and go live.
