# 2026-12-23 SEO-switch stable dedupe key

- type: ERROR / AUTO_REPAIR (candidate)
- fingerprint: powerhouse|growth-plays|seo-switch-action-dedupe-key-includes-run-date-no-consumer|20261223-v1
- symptom: 298 waiting SEO-switch actions for 6 distinct subjects
- root cause: run date inside the dedupe key of the growth play
- fix: migration 20261223140000 (stable key per trigger type)
- owner: powerhouse growth swarm (existing functions)
- gate: tests/brain-seo-switch-stable-dedupe-key-20261223.test.mjs
- verification: NOT_YET_PROVEN (needs applied migration and next natural run)
- lesson: never put the run date in the dedupe key of a recurring play unless one row per day is the intent
