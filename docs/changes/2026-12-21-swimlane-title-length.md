# Swimlane diagram: title within 60 characters

- Signal: live technical SEO audit of 21 December 2026 flagged `title-long` on /swimlane-diagram (62 characters Dutch, 69 English).
- Change: Dutch title `Swimlane diagram maken: voorbeeld | Bedrijfsgeheugen` (52), English `Making a swimlane diagram: example | Bedrijfsgeheugen` (53). Keyword "swimlane diagram" and "maken" stay in front; same page, no new keyword.
- Hypothesis: a title that is not cut off in the results keeps the keyword visible. Metric: Search Console impressions, clicks and CTR for /swimlane-diagram (a 2-day-old page, so no baseline). Review: 2027-01-05 or later; fewer than 30 observations is no conclusion, expected decision NO_ACTION_EVIDENCE_INSUFFICIENT.
- Measured state 21 December 2026 (not a result): Search Console 90 days 6 clicks / 859 impressions; GA4 90 days 138 sessions / 47 users; first-party human sessions since 16 December: 22 (1 with 2+ pages); 0 scans in 30 days; 6 growth outcomes, 0 revenue.
- Regression: `tests/brain-swimlane-title-length-20261221.test.mjs`.
