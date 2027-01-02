# AFAS and Exact article answers the question people search for

Fingerprint: `seo|afas-exact-article|title-and-answer-miss-observed-query|20270102-v1`.

## Signal
Search Console, all stored days: `/blog/afas-exact-koppelen/` was shown most for "afas exact online koppeling" (average position 13.6 while inside the first 20, 0 clicks). The article explained connecting AFAS or Exact to other systems, never to each other. It is the commercial article that stood closest to the click range.

Most other pages are shown at positions 60 to 90. A better title does not earn clicks there, so this change improves the answer first.

## Change
- Title, description and share text name the existing focus keyword "AFAS Exact koppeling" and the observed query. No new keyword, no new page.
- New first section: can AFAS and Exact Online be connected, when it makes sense, what it costs (same amounts as `/afas-koppeling`), with the AFAS Help Center as source and links to both owner pages.
- The time-tracking section moved out of the call-to-action card into the article.
- `tools/bouw-v18-chrome-alles.mjs` and `tools/site-shell/apply-shell.mjs` keep `article:published_time` and `article:modified_time`. Only this article uses them today.
- English lines in `config/bg-static-i18n-en.d/2027-01-02-afas-exact-online-answer.json`.

## Measurement
Review 2027-01-30: position first, clicks second. Fewer than 30 impressions is no conclusion (NO_ACTION_EVIDENCE_INSUFFICIENT). No effect is claimed.
