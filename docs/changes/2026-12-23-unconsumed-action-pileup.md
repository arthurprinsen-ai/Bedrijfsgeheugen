# Unconsumed action pileup report (innovation, daily run)

- Gap: 298 `seo_problem_switch_page` actions wait in `powerhouse_sales_actions`, all overdue, oldest 2026-09-28, none ever executed. They belong to only 6 subjects (84, 82, 45, 43, 41, 3 rows): the producer adds the same subject every day and no consumer moves it. The 2026-12-23 growth round saw 331 waiting actions and did not investigate; this is the reason.
- Change: read-only `tools/delivery/unconsumed-action-pileup-report.mjs` groups waiting rows by action type and subject, names repeated overdue subjects as a handoff break and routes them to the producer owner.
- Not done on purpose: no rows were closed or rejected, the producer migration was not changed, no SEO page or keyword was created (new keywords need Arthur's approval). The producer fix (one open action per subject) and the consumer question are open work for the SEO/growth-play owner.
- Use: export waiting rows (`action_type, subject_key, status, created_at, due_at`) as JSON, then `node tools/delivery/unconsumed-action-pileup-report.mjs rows.json`.
- Hypothesis, metric, review 2027-01-06: `brain/learning/2026-12-23-unconsumed-action-pileup-v1.json`. No effect claimed.
- No scheduler, workflow or gate was added or changed.
