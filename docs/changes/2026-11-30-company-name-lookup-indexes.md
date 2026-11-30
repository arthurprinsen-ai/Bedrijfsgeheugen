# Identity graph: company-name lookup indexes that are actually used

**Date:** 30 November 2026. **Status:** candidate until applied through the protected route and measured.

`powerhouse-identity-graph-v1` regularly hit the 120 s statement timeout. The company-name indexes were built with `'\\s+'` while the functions query `'\s+'`, so every company lookup scanned `powerhouse_runtime_events` (about 130,000 rows). A sample of 20 companies took 10.4 s.

## Bounded implementation
Two additive expression indexes with the queried pattern, plus `analyze`. No function, data or cron change. The earlier indexes stay in place.

## Validation
Static migration guard test. After apply: `EXPLAIN ANALYZE` of the same sample must use the new index, and the next identity graph runs must finish without timeout.
