# 2026-12-15 — geen HOLD als er probleemsignalen zijn

Fingerprint: `powerhouse|content|company-council-hold-with-signals|20261215-v1`.

**Wat de data liet zien.** Na #6453 en #6455 faalde de run van 17:59 UTC niet meer op probleem en gevolg, maar nog wel op lengte: het model gaf een notitie van 31 woorden dat er geen bron is aangeleverd.

**Oorzaak.** De raadtekst voor het bedrijfskanaal zegt nog HOLD zonder nieuw bronanker uit een eigen bron. De aanvullende clausule over `entrepreneur_problem_sources` woog daar niet zwaar genoeg tegenin.

**Wijziging.** Eén expliciete regel: is `entrepreneur_problem_sources` gevuld, dan geldt geen HOLD; kies één onderwerp buiten `recent_company_posts` en schrijf de volledige post. De HOLD blijft voor een lege lijst. De redactiepoort is ongewijzigd.

**Open.** Een groene natuurlijke run is nog niet bewezen.
