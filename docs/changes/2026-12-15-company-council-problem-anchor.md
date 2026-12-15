# 2026-12-15 — redactieraad erkent het probleemsignaal als bronanker

Fingerprint: `powerhouse|content|company-council-hold-without-anchor|20261215-v1`.

**Wat de data liet zien.** Na de uitrol van #6453 gaven de runs van 16:50 en 17:14 UTC nog steeds een notitie van 23 tot 29 woorden dat er geen gedateerde, controleerbare bron is. De uitgerolde functie bevat de nieuwe input en de ledger heeft 94 bruikbare signalen met leesrechten voor de service-rol.

**Oorzaak.** De redactieraad-tekst voor het bedrijfskanaal in `editorial-council-context.mjs` eist een nieuw feitelijk bronanker uit een eigen gedateerde bron en zegt anders HOLD. Het probleemsignaal staat daar niet als geldig anker genoemd, dus het model gehoorzaamt de HOLD.

**Wijziging.** Eén zin: een signaal uit `entrepreneur_problem_sources` waarvan het onderwerp niet in `recent_company_posts` staat, telt als bronanker. De HOLD zonder enig anker, het verbod op verzonnen klantcases en de redactiepoort blijven ongewijzigd.

**Open.** Een groene natuurlijke run na uitrol is nog niet bewezen.
