# 2026-12-15 — bedrijfspost: afgewezen tekst zichtbaar maken

Fingerprint: `powerhouse|content|company-post-contract-failure-unobserved|20261215-v1`.

**Probleem.** Na PR #6441 (reasoning effort `low`) faalde powerhouse-content-orchestrator om 10:50 UTC, na de uitrol van 10:49:30, nog steeds op `COMPANY_READER_LENGTH_INVALID`, `COMPANY_ENTREPRENEUR_PROBLEM_REQUIRED` en `COMPANY_BUSINESS_CONSEQUENCE_REQUIRED`. Die drie samen passen bij een vrijwel lege body.

**Wijziging.** De foutmelding noemt nu woorden, tekens en de eerste 120 tekens van de afgewezen tekst. De kwaliteitspoort is ongewijzigd.

**Nog niet bewezen.** De oorzaak. De volgende mislukte run in `bg_gezondheid` laat zien wat het model teruggaf; pas dan volgt de echte reparatie.
