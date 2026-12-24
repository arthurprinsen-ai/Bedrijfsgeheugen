# Werkinstructie guide: one next step after the short answer

Fingerprint: `seo|werkinstructie|guide-without-next-step-near-top|20261224-v1`.

## Signal
Search Console (28 days, read 2026-12-24): the guide `/blog/werkinstructie-voorbeeld/` collects about 60 impressions over six related queries at positions 58-97, 0 clicks. A live walk-through at 1440 px showed no booking or scan link in the first screen or the first article paragraphs; the only primary step is the sitewide header button. On 390 px the dock shows it.

## Change
One sentence with a text link to the free Frisse Blik (30 minutes) directly after the "Kort antwoord" paragraph, plus English lines in `config/bg-static-i18n-en.d/werkinstructie-next-step-2026-12-24.json`. No new page, no new keyword, sitewide primary CTA unchanged.

## Experiment
Hypothesis: a visible next step near the top raises clicks to /frisse-blik per human session that reads this guide. Metric: clicks on `/frisse-blik` from this path per human session (is_robot=false). Review 2027-01-07; fewer than 30 sessions is no conclusion (NO_ACTION_EVIDENCE_INSUFFICIENT). Rank is not expected to move from this change.

## Honest state
Human sessions in the last 7 days: 33 across the whole site, 0 scans and 0 form submissions in 30 days. This change cannot be measured before several weeks of traffic.
