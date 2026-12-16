# 2026-12-16 — FIX — cron-gezondheid met null-starttijd

- **Fingerprint:** `powerhouse|health|cron-null-start-time-masks-success|20261216-v1`
- **Signal:** twee cron-jobs fout in bg_gezondheid terwijl details succes tonen.
- **Final fix:** `desc nulls last` in bg_gezondheid_meten.
- **Verification boundary:** readback na toepassen en een nieuwe meting zonder die twee fouten is EVIDENCE_DUE.
- **Rollback/last-known-good:** vorige functiedefinitie uit 20261106144500.
