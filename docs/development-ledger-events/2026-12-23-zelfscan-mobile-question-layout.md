# 2026-12-23 - Zelfscan mobile question layout

- Fingerprint: `cro|zelfscan|chat-vraag-class-collision-squeezes-question-on-mobile|20261223-v1`
- Signal: own measured defect (Playwright, 390 px): question and answers in two narrow columns on /zelfscan.
- Change: one scoped CSS rule in `zelfscan.html`.
- Regression: `tests/brain-zelfscan-mobile-question-layout-20261223.test.mjs`.
- Result metric: completed scans per human session on /zelfscan; review 2027-01-06. No effect claimed.
