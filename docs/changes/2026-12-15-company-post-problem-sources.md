# 2026-12-15 — bedrijfspost krijgt mkb-probleemcontext

Fingerprint: `powerhouse|content|company-post-without-problem-context|20261215-v1`.

**Wat de data liet zien.** Vijf runs achter elkaar (12:20 tot 14:14 UTC), telkens bij een andere aanbeveling, eindigden in een notitie van 21 tot 51 woorden dat er geen gedateerde, controleerbare bron is aangeleverd. De bronskip van #6448 deed zijn werk, maar verbruikte alleen een aanbeveling per run.

**Oorzaak.** Alleen de persoonlijke bouwer kreeg `entrepreneur_problem_sources`. De bedrijfspost kreeg wel een aanbeveling maar geen ondernemersprobleem. In de bestaande ledger `powerhouse_mira_problem_signals_v1` staan 94 bruikbare signalen over 19 onderwerpen (debiteuren, kennisoverdracht, capaciteitsplanning en meer).

**Wijziging.** Het bedrijfskanaal leest dezelfde ledger read-only en krijgt maximaal 12 signalen als externe context. De opdracht zegt: kies één onderwerp dat niet in `recent_company_posts` staat, schrijf het als algemeen ondernemersprobleem, en presenteer het nooit als klantresultaat. De redactiepoort is ongewijzigd.

**Open.** Een groene natuurlijke run na uitrol is nog niet bewezen. De bovenstroomse generator die nieuws zonder mkb-hoek aanbiedt blijft open.
