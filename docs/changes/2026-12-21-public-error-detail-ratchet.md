# 2026-12-21 - Public error detail ratchet

- Source: own backlog candidate `public-api-raw-diagnostics-persistence-v1` (open since 2026-10-10, no trace in repo). Not a competitor feature; a hardening step.
- Change: ten responses in `commercial-lead-ingest`, `powerhouse-scan-ingest`, `bg-mollie-checkout` (code only, no logging by Mollie rule), `growth-datahub-ingest` and `bg-dagoverzicht` no longer return the raw database or provider message. The text goes to `console.error`, the response keeps its stable error code. No caller read the `detail` field.
- Guard: `tests/brain-public-error-detail-ratchet-20261221.test.mjs` scans all edge functions. Two admin/internal sites stay on the allowlist; the list may only shrink.
- Hypothesis, metric, review: see `brain/learning/2026-12-21-public-error-detail-ratchet-v1.json` (review 2027-01-05). No effect claimed.
- Rollback: revert this pull request.
