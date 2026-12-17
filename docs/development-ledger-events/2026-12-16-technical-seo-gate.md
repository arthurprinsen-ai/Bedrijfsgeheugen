# 2026-12-16 — IMPROVEMENT — Technical SEO gate on every build

- **Fingerprint:** `seo|technical|normalize-and-gate-every-build|20261216-v1`
- **Signal:** a parse-based audit found 1,604 issues on 314 pages while the previous live audit reported none.
- **Root cause:** the old checks did not inspect structured-data URLs, image dimensions, redirect targets of links or internal linking, and nothing checked the final build output.
- **Final fix:** `tools/seo-technical/normalize.mjs` and `gate.mjs` in the build; skill `powerhouse-technical-seo`.
- **Owner:** SEO agent.
- **Regression gate:** `tests/brain-seo-technical-gate-20261216.test.mjs` (`lane-website.yml`) and the build phase itself.
- **Verification boundary:** local full build. Production proof follows from `/release.json` plus a live audit after merge.
- **Rollback:** revert of the PR; no data or schema changed.
