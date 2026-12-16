# 2026-12-16 — FIX — probleemregister op de leeslijst van de orchestrator

- **Fingerprint:** `powerhouse|content|company-ledger-table-not-allowlisted|20261216-v1`
- **Signal:** diagnostiek sources:0 plus DB_TABLE_REJECTED in het functielog.
- **Final fix:** tabel op DIRECT_TABLES (read-only), periodefilter in code; poort ongewijzigd.
- **Verification boundary:** run met sources groter dan 0 en een groene of inhoudelijke uitkomst is EVIDENCE_DUE.
- **Rollback/last-known-good:** revert haalt de tabel van de lijst.
