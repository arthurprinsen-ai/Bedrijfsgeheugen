# 2026-12-16 — orchestrator mag het probleemregister lezen

Fingerprint: `powerhouse|content|company-ledger-table-not-allowlisted|20261216-v1`.

**Wat de data liet zien.** De diagnostiek uit #6467 toonde `sources:0` en het functielog `DB_TABLE_REJECTED:powerhouse_mira_problem_signals_v1`.

**Oorzaak.** De directe SQL-client van de orchestrator leest alleen tabellen op `DIRECT_TABLES`. Het probleemregister stond daar nooit op, dus het model kreeg sinds #6453 geen enkele bron. Acht eerdere fixes veranderden de invoer, niet de mislukte lezing. Daarnaast beperkt de client `gte()` tot de meetsnapshots.

**Wijziging.** Tabel read-only op de lijst, de periode van 75 dagen wordt in code toegepast. Redactiepoort ongewijzigd.

**Open.** Een groene natuurlijke run is nog niet bewezen.
