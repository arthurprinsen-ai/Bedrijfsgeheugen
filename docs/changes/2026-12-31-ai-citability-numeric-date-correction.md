# 2026-12-31 — AI-citability report: correcting our own baseline

- Fingerprint: `seo|ai-citability|numeric-date-undercount|20261231-v1`
- Found: the report of 2026-12-30 said 32 of 72 articles show a visible date. The daily publishers write `dd-mm-yyyy` in the `artikelmeta` line and the report did not read it. Real count: 71 of 72 (only `afas-koppeling` has none).
- Change: `tools/seo-technical/ai-citability.mjs` counts a numeric date inside the article meta line (not elsewhere) and adds a signal `time_element` (machine-readable `<time datetime>`). Still read-only and advisory, not in `SEO_TECHNICAL_GATE`.
- Corrected baseline 2026-12-31, 72 articles: JSON-LD dates 72, visible date 71, time element 1, person author 69, independent source link 27.
- Hypothesis: the real gaps are the machine-readable date and the source links. Next small step, not done today: both publishers emit `<time datetime>`.
- Metric and review: time element and source link share, review 2027-01-14. No effect on AI citations or visits is claimed.
- Proof: `tests/brain-ai-citability-report-20261230.test.mjs` (8/8).
