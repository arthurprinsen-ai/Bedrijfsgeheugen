# 2026-12-15 — bedrijfspost krijgt één samenhangende bronopdracht

Fingerprint: `powerhouse|content|company-news-vs-ledger-brief-conflict|20261215-v1`.

**Wat de data liet zien.** Vijf promptfixes (#6448, #6453, #6455, #6457, #6459) losten de notitie van ± 20 woorden niet op. De aanbeveling van de dag is nieuws zonder mkb-probleem of een groeiactie, terwijl de redactietekst een onderwerp uit het probleemregister eist.

**Oorzaak.** Het model kreeg twee tegenstrijdige bronopdrachten en weigert.

**Wijziging.** Voor `linkedin_company` kiest de orchestrator het eerste signaal uit `entrepreneur_problem_sources` waarvan het onderwerp niet in `recent_company_posts` staat en zet dat als bronanker in de aanbevelingsweergave voor het model. De opgeslagen aanbeveling en de redactiepoort zijn ongewijzigd.

**Open.** Een groene natuurlijke run is nog niet bewezen.
