# Consent-aware CTA gap diagnostics

The original CRO view flagged eight pages for possible missing CTA instrumentation on 2 December. Five of those pages lacked any consented non-robot click in the same seven-day window. A read-only comparison on the same production rows yielded three candidate pages when consent was required, with low consent coverage still reported for all 299 pages.

The existing view now bases the gap flag, evidence status and suggested action on consented clicks. General click counts remain available for diagnosis. A candidate still requires evidence of the CTA target and queue-to-DataHub receipt. This change leaves the tracker, consent, view access, #140 consumer and an actual conversion result to their original authorities.
