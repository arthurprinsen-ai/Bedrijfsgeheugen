# 2026-12-15 — voorgeneratiepoort noemt de probleemsignalen als bronanker

Fingerprint: `powerhouse|content|company-gate-without-source-anchor-name|20261215-v1`.

**Wat de data liet zien.** Na #6453, #6455 en #6457 gaf de run van 18:20 UTC nog een notitie van 30 woorden met de vraag om eerst een nieuw bronanker te kiezen.

**Oorzaak.** De voorgeneratietekst voor het bedrijfskanaal eist een echt bronanker en een nieuwe bronfamilie, maar verwijst niet naar `entrepreneur_problem_sources`. Het model leest het anker daardoor als afwezig.

**Wijziging.** Die tekst noemt nu `entrepreneur_problem_sources` als bron en zegt dat gevuld betekent: anker aanwezig, schrijf de volledige post. De redactiepoort is ongewijzigd.

**Open.** Een groene natuurlijke run is nog niet bewezen.
