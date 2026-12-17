# Running jobs are not failed jobs

`bg_gezondheid_meten` judges the latest finished cron run. A failed run stays red, and so does a run older than 1 hour that never finished.
Observed 2026-12-17: two jobs starting at :57 were reported as failed with an empty message while their runs succeeded.

Open: lock row after production readback.
