# 2026-12-16 — ERROR — Build steps edited the translation render cache

- **Fingerprint:** `build|render-cache|walkers-edit-dot-directories|20261216-v1`
- **Signal:** the new technical SEO gate reported 306 broken links in the CI parity build while a cold local build reported none.
- **Root cause:** two HTML walkers included `.cache`, so cached renders got language links that point at their own cache path.
- **Final fix:** both walkers skip dot directories; render cache version `v2`.
- **Owner:** SEO agent.
- **Regression gate:** `tests/brain-html-walkers-skip-dot-dirs-20261216.test.mjs` (`lane-website.yml`).
- **Verification boundary:** local cold and warm cache builds. CI proof follows from the required checks.
- **Rollback:** revert of the PR; no data or schema changed.
