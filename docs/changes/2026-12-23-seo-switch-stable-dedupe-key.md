# SEO-switch growth play: stable dedupe key

Fingerprint: `powerhouse|growth-plays|seo-switch-action-dedupe-key-includes-run-date-no-consumer|20261223-v1` (registered in ONE BRAIN, status OBSERVED).

## Problem
`powerhouse_activate_all_growth_plays_v2` built the dedupe key of the `seo_problem_switch_page` action with the run date. Each daily run inserted a new action per trigger type, and `powerhouse_execute_growth_play_actions_v1` mirrored each one into `powerhouse_content_recommendations` where nothing consumes them. Measured 2026-12-23: 298 waiting actions and 298 suggested recommendations for 6 distinct subjects (2026-09-28 to 2026-12-22).

## Change
Migration `20261223140000_seo_switch_action_stable_dedupe_key_v1` patches only that key expression to `'growth-play:seo-switch:'||md5(p.trigger_type)`. The existing upsert then refreshes one row per trigger type. Existing rows are not deleted or changed. The patch refuses to run if the expected expression is missing.

## Not done
- No new page or keyword is built from these actions; that needs Arthur's approval.
- The 298 old duplicates stay as they are (no destructive cleanup decided).
- Production readback and the migration lock row follow after the provider has applied the migration.

## Review
After the next natural run: expect at most 6 new rows once, then no growth per day. Review 2027-01-06: NO_ACTION_EVIDENCE_INSUFFICIENT if the run did not happen.
