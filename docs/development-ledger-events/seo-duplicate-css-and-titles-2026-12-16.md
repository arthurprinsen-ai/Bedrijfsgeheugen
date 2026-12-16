# 2026-12-16 - SEO duplicate stylesheets and truncated titles

- Fingerprint: `seo|technical|repeated-css-and-truncated-titles|20261216-v1`
- Signal: live crawl (326 pages) and local build comparison.
- Fix: normalize removes identical repeated stylesheets and redirecting share images; gate blocks both; 22 blog titles rewritten.
- Regression: `tests/brain-seo-technical-gate-20261216.test.mjs`.
- Result metric: page weight and search clicks; review on 13 January 2027 in Search Console. No traffic effect is claimed.
