# 2026-12-30 — AI-citability report for blog articles

- Fingerprint: `seo|ai-citability|article-signals-unmeasured|20261230-v1`
- Gap: nothing measured whether an article states a readable date, a named person as author and an independent source link. Independent research on 310 Dutch SME sites found these missing on many pages (41% no readable date; 3 of 354 pages cite an independent source).
- Change: `tools/seo-technical/ai-citability.mjs` is a read-only report over `blog/*/index.html`. It is advisory: not in `SEO_TECHNICAL_GATE`, no build step, no page edited.
- Baseline 2026-12-30, 72 articles: JSON-LD dates 72, visible date 32, person author 69, independent source link 27.
- Hypothesis: with the gaps listed per article, later content work can close them in the clusters that matter. No effect on AI citations or visits is claimed; that is not measured.
- Metric: share of articles with a visible date and with a source link. Review 2027-01-14 (needs a repeat reading; one reading is no trend).
- Next step, not done today: add a visible date and a source to the articles of the AFAS, werkinstructie and Twinfield clusters through the normal site change budget.
- Proof: `tests/brain-ai-citability-report-20261230.test.mjs`.
