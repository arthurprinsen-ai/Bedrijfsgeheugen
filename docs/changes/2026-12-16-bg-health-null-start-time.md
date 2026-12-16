# 2026-12-16 — gezondheidscheck negeert cron-runs zonder starttijd

Fingerprint: `powerhouse|health|cron-null-start-time-masks-success|20261216-v1`.

**Wat de data liet zien.** `powerhouse-identity-graph-v1` en `powerhouse-revenue-intelligence-snapshot-15m` stonden op fout ("server restarted"), terwijl `cron.job_run_details` herhaaldelijk succes toont.

**Oorzaak.** `bg_gezondheid_meten` pakt de laatste run met `order by start_time desc limit 1`. Een run zonder starttijd staat bij DESC vooraan, dus één oude mislukte run maskeert alle latere successen.

**Wijziging.** `desc nulls last` op beide deelselecties. Verder ongewijzigd.

**Open.** Migratie toepassen, readback en lock-regel in een aparte PR.

**Agent team.** De agent `customer` had geen eigenaar-component (`no_owner`) in het teamregister. Hij beheert nu `powerhouse-portal-visual-assurance-sync-v1` en `powerhouse-original-handoff-ack`, zodat zijn gezondheid meetbaar is.
