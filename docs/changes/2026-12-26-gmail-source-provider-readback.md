# Gmail-bron krijgt een automatische leescontrole — 26 december 2026

Parent #4198. Fingerprint `powerhouse|evidence-source|gmail-only-manual-readback|20261226-v1`.

**Oorzaak:** de Gmail-bron werd alleen met de hand ververst, voor het laatst op 25 november. De uurlijkse controle kijkt of de koppeling actief is en leest Gmail niet. De antwoordlus leest Gmail alleen na recent verstuurde mail.

**Wat verandert:** de bestaande antwoordlus vraagt om de twee uur hoogstens één bericht-id op en legt daarna vast dat Gmail antwoordde. Er wordt geen inhoud, adres of onderwerp bewaard. Mislukt het lezen, dan wordt de lus rood en blijft de bron verouderd.

**Niet bewezen hiermee:** aflevering, antwoorden, leads of omzet. De dagcontrole blijft rood zolang GA4 en de kalibraties openstaan. Terugdraaien via beschermde revert.
