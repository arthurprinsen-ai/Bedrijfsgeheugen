# Forecast resolution temporal fence

Require an observed first-party outcome to occur strictly after the forecast creation timestamp, in addition to all existing resolution filters. This closes a potential look-ahead path for late-arriving source observations without reclassifying historic forecasts. The existing security-invoker view and grants are retained. No new scheduler, store, external AI provider or source-data mutation. The existing PostgreSQL 17 CI job replays the exact migration on synthetic fixtures. Production promotion and independent readback remain pending.
