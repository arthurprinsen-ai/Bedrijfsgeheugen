# Personal LinkedIn: artifact gate recognises the reviewed founder perspective

**Date:** 30 November 2026. **Status:** candidate until applied through the protected route and read back.

The 23 November policy added the trusted-advisor founder-perspective source class to the materializer and the pre-publish gate. The database trigger on `powerhouse_content_artifacts` was not updated, so posts of 24-28 and 30 November stayed `content_ready` and `powerhouse-full-cycle-proof-hourly-v1` rolled back every hour.

## Bounded change
The trigger gets one extra acceptance path. It requires the full source contract (own user-fact lineage, verified view, no sensitive detail, no research claims) and the original publisher's recorded independent review with status 200 on exactly this text. The three existing paths and the company-voice blocks are unchanged. No data change, no new sender.

## Evidence
- `tests/brain-linkedin-founder-perspective-artifact-gate.sh` on an empty local PostgreSQL 16 database: one valid row passes, six invalid variants are blocked. This script is not wired into CI.
- Read-only on production: only the six blocked run dates meet the new criterion.

Posts with research claims are still blocked on this path.
