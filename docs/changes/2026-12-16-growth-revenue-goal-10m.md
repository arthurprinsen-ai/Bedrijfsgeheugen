# Growth revenue goal 10m

The daily growth ledger job `powerhouse_capture_growth_source_daily_v1` now measures against 10,000,000 EUR (north star of 16 Dec 2026) instead of 1,000,000 EUR. Function body is otherwise identical to production (readback of the live definition confirmed the old value).

Open: migration lock line goes in a separate reconciliation PR after production readback. Past ledger rows keep the old goal.
