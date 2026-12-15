# 2026-12-15 — FEATURE — externe signalen als feed voor ML en content

- **Fingerprint:** `powerhouse|data|external-signals-not-reaching-ml-content|20261215-v1`
- **Signal:** Tavily-ingest groen, maar 5 van 267 signalen per week bruikbaar; geen overdracht.
- **Final fix:** twee views plus twee overdrachtsregels en eigenaar-component; gate ongewijzigd.
- **Verification boundary:** views en registry in productie, lock-PR, en daadwerkelijk gebruik door ML en content zijn EVIDENCE_DUE.
- **Rollback/last-known-good:** views droppen en register uit migratie 20261215120000 terugzetten.
