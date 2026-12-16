# Technical SEO: repaired and enforced on every build (16 December 2026)

## Found
The old live audit reported no errors. A deeper audit of all 314 sitemap pages found 1,604 issues:
1,210 JSON-LD URLs behind redirects, 338 images without dimensions, 32 redirecting links,
8 wrong `og:url` values, 6 English pages linking to Dutch pages, 4 missing anchors,
4 missing social tags and 2 empty headings. Eight AI comparison pages had no internal link.

## Changed
- `tools/seo-technical/`: rules, live audit, normalizer and gate. The normalizer and gate run in the production build.
- AI-model guide links the eight AI pages; self-scan heading and social tags filled; two anchor links corrected.
- Skill `powerhouse-technical-seo`, referenced by the two SEO skills and `AGENTS.md`.

## Evidence
- Local full build: `SEO_TECHNICAL_GATE pages=314 issues=0 blocking=0`.
- 676 images measured at 1440 and 390 px with and without the added attributes: no size difference.
- `tests/brain-seo-technical-gate-20261216.test.mjs`.

## Not covered
Page speed, Search Console coverage and ranking effect are not measured by this change.

The browser gate flagged links to `/portaal/demo` after normalization. That page is the noindex destination of `/klantportaal?klant=demo`; the exact path is now declared in `tools/site-shell/sitewide-href-integrity.mjs`, with a test that another unlisted portal path is still rejected. Local run of the sitewide visibility check: 942 browser checks green, 36,347 hrefs.

The gate also caught an older build defect in CI: `apply-i18n.mjs` and `apply-cms-runtime.mjs` walked dot directories and edited the cached translation renders, so a warm cache produced language links to `/.cache/...`. Both walkers now skip dot directories and the render cache version is `v2`, so earlier entries are not reused. Verified with a cold and a warm cache build (0 issues each). The live pages checked (`/`, `/aanmelden`, `/ai-act`, `/en/`) had no such links.
