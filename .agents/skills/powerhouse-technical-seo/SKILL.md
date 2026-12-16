---
name: powerhouse-technical-seo
description: Use for every SEO, website, content or publishing task on bedrijfsgeheugen.nl that adds or changes a page, link, redirect, route, canonical, hreflang, metadata, structured data, image or sitemap, and for every scheduled SEO run.
---

# Technical SEO, always

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1
Fingerprint: `seo|technical|normalize-and-gate-every-build|20261216-v1`.

## Every SEO run does this

1. Audit the live site: `node tools/seo-technical/audit.mjs https://www.bedrijfsgeheugen.nl --json > <out.json>`.
2. Fix every structural finding at its source (generator or finalizer under `tools/`, or the source page), never in generated HTML or the V18 payload.
3. Build and check locally: `node tools/ci/netlify-build-entry.mjs` in a copy of the repository. The build must end with `SEO_TECHNICAL_GATE ... blocking=0`.
4. After merge: confirm `/release.json` shows the merge commit, then run the live audit again. Only then report it as live.

A run with no findings reports nothing changed; do not invent work.

## What the build enforces

`tools/seo-technical/normalize.mjs` repairs mechanical errors after the sitemap step:
links and JSON-LD URLs behind permanent redirects, English pages linking to Dutch
pages, missing social tags and missing image dimensions.

`tools/seo-technical/gate.mjs` then fails the build on:

- links: broken, redirecting, empty, `javascript:`, wrong host, missing anchor, no text, locale leak, `target=_blank` without `noopener`;
- hreflang and canonical: self canonical, nl/en/x-default present, reciprocal, indexable targets;
- head: one title, one description, one robots, viewport, charset, `lang`, Open Graph, Twitter card;
- content: exactly one H1, no empty headings, image `alt` and dimensions;
- JSON-LD that does not parse or points at broken or redirecting URLs;
- sitemap URLs that are not 200 or are `noindex`, and pages no other page links to.

Title and description length and duplicates only warn. Blog articles only warn,
so the daily publisher is never stopped; still fix what the gate prints for them.

## Rules for new work

- Link to the final URL: no `.html`, no trailing-slash variant that redirects.
- A new page needs a sitemap entry, at least one internal link to it, title, description, canonical, one H1, and either an English peer or no hreflang.
- New Dutch text needs an English entry in `config/bg-static-i18n-en.d/`.
- A new rule goes into `tools/seo-technical/rules.mjs`, with a test in `tests/brain-seo-technical-gate-20261216.test.mjs`. Never loosen a rule to get a build green; fix the page.
- Intent ownership and conversion stay with `seo-revenue-growth` and `powerhouse-seo-conversion-orders`.
