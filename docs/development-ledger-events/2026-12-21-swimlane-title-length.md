# 2026-12-21 - Swimlane diagram title length

- Fingerprint: `seo|technical|swimlane-title-over-60-chars|20261221-v1`
- Signal: live audit rule `title-long` (62 NL, 69 EN) on the new /swimlane-diagram page.
- Change: shorter title in the generator source, the keyword map and the English cache. One page, one keyword.
- Regression: `tests/brain-swimlane-title-length-20261221.test.mjs`.
- Result metric: Search Console CTR/impressions for the page; review 2027-01-05 at the earliest. No traffic effect is claimed.
