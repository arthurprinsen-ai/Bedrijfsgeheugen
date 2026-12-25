# Twinfield page: FAQ markup the build can turn into FAQPage

Fingerprint: `seo|twinfield-koppeling|faq-markup-not-read-by-build-no-faqpage-live|20261225-v1`.

## Signal
Live readback on 2026-12-25: `/afas-koppeling` serves FAQPage structured data, `/twinfield-koppeling` and `/exact-online-koppeling` serve none. The build (`tools/v18-verrijking.mjs`) builds FAQPage only from `<h3>` questions; the Twinfield page used `<div class="vraagblok"><b>`.

## Change
The seven Twinfield FAQ items now use the same `faq-item` / `h3` markup as the AFAS page. Text unchanged. Exact Online has the same gap and is the next candidate (not changed today).

## Experiment
Hypothesis: FAQPage markup lifts CTA clicks per human session on `/twinfield-koppeling` (review 2027-01-08; under 30 observations is no conclusion). Check after deploy: live page contains FAQPage with 7 questions.
