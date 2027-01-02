# Development ledger: forecast verdict evidence

- Cause: stored verdicts were never tested against the stricter evidence rules; the database accepted silence as a miss.
- Change: migration `20270102183000_forecast_verdict_evidence_v1`, foresight skill.
- Proof due: production readback of `powerhouse_forecast_verdict_report_v1`, the next hourly review and public calibration run, lock row in its own pull request.
