# 2026-12-15 — SECURITY — token-poort voor twee betaalde edge-functies

- **Fingerprint:** `powerhouse|security|public-paid-edge-functions-token-gate|20261215-v1`
- **Signal:** `bg-bedrijfsnieuws` en `bg-native-content-generate` publiek aanroepbaar zonder token, met betaald providerwerk.
- **Final fix:** tokencontrole in beide entrypoints, twee cron-jobs via `bg_roep_functie`, config.toml-declaraties.
- **Verification boundary:** een groene natuurlijke run om 06:10 en 06:31 UTC op 2026-12-16 is EVIDENCE_DUE; lock-regel volgt na readback.
- **Rollback/last-known-good:** revert van de PR plus de migratie terugzetten naar de directe http_post-aanroep.
