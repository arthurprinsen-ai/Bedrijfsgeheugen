# Open site items: speed, contrast, duplicate articles, outdated content

Follow-up on the site audit of 2026-12-16.

## Mobile speed
The hero video (2.9 MB of a 3.5 MB page) was the largest element on first paint. Pages that autoplay it now show a 4 KB poster and load the video after the page has loaded. Visitors with data saver on only get the poster. Baseline (DataForSEO Lighthouse, mobile, live home page): score 0.74, FCP 3.2 s, LCP 4.7 s, TBT 183 ms. The effect is measured after deployment.

## Contrast
Muted texts on /, /prijzen and /due-diligence were below WCAG AA. Colours are slightly darker or lighter; layout and copy are unchanged. A local axe run over all configured viewports went from 64 findings to 0 (Chromium). The scrollable pricing table can now be reached with the keyboard.

## Twinfield articles
Eight near-duplicate articles are merged into three with 301 redirects, NL and EN:
- mobile payments: five articles to `twinfield-koppelen-met-mobiele-betalingen-praktisch-stappenplan-voor-m`;
- integration and API preparation: two articles to `voorbereid-op-twinfield-integratie-praktisch-stappenplan-voor-mkb-dat`;
- bank differences: unchanged, different search intent.

Search Console showed no impressions for any of the eight in the 90 days before the change; only `/twinfield-koppeling` had impressions. The articles to keep were chosen on content (length, FAQ, breadth).

## Outdated content
The four CPNL articles now say the round closed on 6 October 2026 (source: rvo.nl/subsidies-financiering/cpnl). Internal publishing notes that had leaked into article text are removed.

## Not done
GA4 key events are not set: the connected Google Analytics account is read-only (needs edit access).
