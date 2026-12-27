# Development ledger event — unique blog titles and model guide link

- Date: 2026-12-27
- Obligation: `seo|technical|duplicate-blog-titles-and-modelwijzer-template-link|20261227-v1`
- Delivery lane: website
- Root cause: three accounting blogs shared one cut-off title; the model guide template href was read as a link.
- Regression: `tests/brain-seo-duplicate-titles-modelwijzer-20261227.test.mjs`
- Rollback: revert the commit; no data changes.
- Terminal proof required: live audit shows no duplicate titles and no broken links on the exact main commit.
