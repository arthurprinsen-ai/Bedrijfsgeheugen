# 2026-12-23 - Unconsumed action pileup report

- Fingerprint: `sales|growth-play-actions|producer-repeats-daily-no-consumer|20261223-v1`
- Signal: own measured gap. 298 waiting `seo_problem_switch_page` rows over 6 subjects, 0 ever executed, 298 overdue.
- Change: read-only tool `tools/delivery/unconsumed-action-pileup-report.mjs`.
- Regression: `tests/brain-unconsumed-action-pileup-report-20261223.test.mjs`.
- Result metric: waiting rows per distinct subject and overdue waiting actions; review 2027-01-06. No effect claimed.
