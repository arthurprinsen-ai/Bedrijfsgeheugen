# Lock rows from the provider readback, not by hand

Candidate `a9fe79dd` (schema parity). Baseline: 11 lock-only pull requests in 14 days.

`tools/delivery/migration-parity-report.mjs` gains `--append-lock --captured-at <UTC ISO>`. It reads the provider rows from a JSON file, compares them with Git and the lock, and appends only the missing identities.

It refuses (nothing is written) when the SQL file is not in Git, a name differs, a lock row has no provider row, or a row would sit before the newest lock row. Existing rows are never edited or removed. An empty provider answer is still no proof.

Review 2027-01-12: count lock-only pull requests per 14 days. No effect is claimed before then.
