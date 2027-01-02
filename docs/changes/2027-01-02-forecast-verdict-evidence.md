# Forecast verdicts need admissible evidence

Measured 2 January 2027: 451 ended forecasts had no verdict. All have a next review date, the last on 9 January. They are in the agreed evidence time (7 days without contact, 30 days otherwise) plus a weekly retry, so that queue is mostly not a fault: 445 are inside 37 days, 6 are older and were refused on a rule while the calibrator was being repaired on 27 December.

The fault was in the verdicts that did exist. Of 186 judged forecasts, 126 do not meet the current evidence rules: 85 misses were silence, 41 hits rested on an event from before the forecast or on fewer than two sources.

- Those verdicts are withdrawn. The old rows and the old state stay on the obligation under `withdrawn`. The existing hourly review and public calibrator judge them again. This change gives no verdict.
- A trigger refuses such a verdict from every writer.
- A verdict refused on its evidence ends as `not_testable` 30 days past the horizon instead of a weekly retry without an end. Technical refusals stay open.
- `powerhouse_forecast_verdict_report_v1` shows hits, misses, not testable, within review time and overdue. The hit rate is empty below 10 hits and 10 misses.

Expected after merge: resolution debt first rises by 126, then falls as the reopened forecasts are judged. Rollback: restore `withdrawn.rows` and `withdrawn.previous_forecast` from the obligations.
