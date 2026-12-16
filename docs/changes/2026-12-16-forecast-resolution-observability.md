# 2026-12-16 forecast resolution debt by observability

New read-only view `powerhouse_forecast_resolution_observability_v1` classifies each overdue unsettled forecast as `OBSERVABLE`, `CENSORED_NO_OBSERVED_CONTACT` or `NON_COMMERCIAL_SCOPE`. Censored is not a miss. No data is changed and the existing debt view is untouched.

Why: 150 of 13,251 overdue person and company forecasts had any observed contact inside their horizon (13,101 censored, 509 non-commercial) (read-only query, 16 Dec). The required Gmail readback is stale since 25 Nov.

Not solved: outreach execution and the Gmail readback. Lock row follows after provider readback.
