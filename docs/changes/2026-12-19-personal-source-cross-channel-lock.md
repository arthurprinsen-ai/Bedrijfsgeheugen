# Lock row for the personal source cross-channel migration

- What: records migration 20261219100000 after production readback (schema_migrations row present, materializer definition contains the cross-channel check and LIMIT 2).
- Why: main holds the migration file, so every open pull request failed lock parity until the lock row landed.
- Open: Monday 21 Dec is the first real check of two personal recommendations (priority 90 and 85).
