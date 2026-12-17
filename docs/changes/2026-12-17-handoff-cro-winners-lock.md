# Lock row for the CRO winner handoffs migration

- What: records migration 20261217100000 in the history lock.
- Why: the Supabase integration did not start the production run for merge commit 137bbe8e. The existing preview branch was merged into production (same version; 126 edge functions identical on both sides).
- Readback: version present in production; handoffs 10 producing, 8 stale, 3 empty.
- Open: the cause of the missing integration run is unknown.
