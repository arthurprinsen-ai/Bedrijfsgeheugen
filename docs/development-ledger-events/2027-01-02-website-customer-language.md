# 2027-01-02 — website customer language

- Parent #5615; existing website shell and CMS route; no new writer, scheduler, CMS, endpoint or deployment mechanism.
- Root cause: older source and generated pricing/blog/metadata labels were reintroduced by the regular build and CMS overlays.
- Action: source-location presentation normalization in existing final CMS/site-shell pass, shared NL/EN vocabulary; website overlay uses same vocabulary without touching stored values or authenticated portal data.
- Evidence: `tests/brain-website-customer-language-20270102.test.mjs`, `tests/site-shell-customer-language.test.mjs`, existing SEO gate test. Targeted 28 tests passing locally. Full protected release and public readback still due.
