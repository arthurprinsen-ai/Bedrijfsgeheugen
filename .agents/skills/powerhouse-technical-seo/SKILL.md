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
links, share images and JSON-LD URLs behind permanent redirects, English pages linking
to Dutch pages, missing social tags, missing image dimensions and stylesheets that a page
ships more than once (the last copy stays, so the cascade does not change).

`tools/seo-technical/gate.mjs` then fails the build on:

- links: broken, redirecting, empty, `javascript:`, wrong host, missing anchor, no text, locale leak, `target=_blank` without `noopener`;
- hreflang and canonical: self canonical, nl/en/x-default present, reciprocal, indexable targets;
- head: one title, one description, one robots, viewport, charset, `lang`, Open Graph, Twitter card;
- content: exactly one H1, no empty headings, image `alt` and dimensions;
- weight and sharing: no byte-identical stylesheet twice, share images resolve without a redirect;
- JSON-LD that does not parse or points at broken or redirecting URLs;
- sitemap URLs that are not 200 or are `noindex`, and pages no other page links to.

Title and description length and duplicates only warn. Blog articles only warn,
so the daily publisher is never stopped; still fix what the gate prints for them.

## Also check on every run

- A title, H1 or `og:title` must be a complete phrase a person would search for. Never ship a cut-off
  fragment such as "Op: wat verandert er voor jou?". Changing a title also changes `blog/index.html`,
  `blog/rss.xml`, the JSON-LD, the breadcrumb and the English cache.
- Before a click-rate task read the position in `bg_zoekprestaties`. Beyond position 20 a title earns no clicks: improve the answer and measure position first.
- After an article change read the built Dutch and English page. The glossary splits a sentence after the first use of a term, so each part needs its own English line.
- Compare page weight and mobile speed with the previous run; a passing gate says nothing about speed.

## Rules for new work

- Link to the final URL: no `.html`, no trailing-slash variant that redirects.
- A new page needs a sitemap entry, at least one internal link to it, title, description, canonical, one H1, and either an English peer or no hreflang.
- New Dutch text needs an English entry in `config/bg-static-i18n-en.d/`.
- A new rule goes into `tools/seo-technical/rules.mjs`, with a test in `tests/brain-seo-technical-gate-20261216.test.mjs`. Never loosen a rule to get a build green; fix the page.
- Intent ownership and conversion stay with `seo-revenue-growth` and `powerhouse-seo-conversion-orders`.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.

## AI-citability report (30 December 2026)

When editing blog articles run `node tools/seo-technical/ai-citability.mjs`. It lists per article whether a readable date, a named person as author and an independent source link are present. Advisory only: never part of `SEO_TECHNICAL_GATE`, and no effect on AI citations is claimed.
