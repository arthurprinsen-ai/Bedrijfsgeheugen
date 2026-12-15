# 2026-12-15 — Tavily-signalen naar ML en content

Fingerprint: `powerhouse|data|external-signals-not-reaching-ml-content|20261215-v1`.

**Probleem.** `bg-externe-signalen` draait dagelijks groen, maar slechts 5 van 267 signalen per week haalden de publicatiepoort. De rest werd door niets gebruikt.

**Wijziging.** Twee leesbare views, alleen voor service_role: `powerhouse_external_signal_daily_v1` (dagelijkse kenmerken per onderwerp voor het ML-agent) en `powerhouse_external_signal_brief_v1` (verse signalen voor blog en posts, niveau `confirmed` of `candidate`). Kandidaten zijn onderzoeksinput, nooit een bewezen feit. Beide zijn overdrachten in het agentcontract; `bg-externe-signalen` is nu eigenaar-component van het seo-agent. De poort en de ingest zijn ongewijzigd.

**Nog niet bewezen.** Dat het ML-agent en de content-agent de views echt lezen; dat volgt in een vervolg. De lock-regel komt na provider-readback in een aparte PR.
