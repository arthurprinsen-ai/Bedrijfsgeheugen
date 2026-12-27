# Voorspellingen over personen en bedrijven krijgen een beoordelaar — 27 december 2026

Parent #4198. Fingerprint `powerhouse|learning|private-forecast-kept-open-without-reviewer|20261227-v1`.

**Oorzaak:** voorspellingen met contact in hun periode bleven open voor beoordeling (besluit van 26 december), maar niets beoordeelde ze. Voorspellingen waarvan de wachttijd nog loopt, telden vanaf hun laatste dag als te laat. De teller kon daardoor nooit op nul komen.

**Wat verandert:** de bestaande uurtaak beoordeelt ze op eigen gegevens.

1. Een antwoord of reactie in de periode: blijft open en telt als te laat. Hier is een inhoudelijke beoordeling nodig.
2. Contact via een kanaal dat we niet kunnen teruglezen, zoals LinkedIn-berichten: blijft open en telt als te laat. Stilte is daar niet bewezen.
3. De wachttijd loopt nog: krijgt een volgende controledatum, hoogstens zeven dagen later. Zo werkt de openbare kalibrator ook.
4. Alleen e-mailcontact en de periode is meer dan 30 dagen voorbij: `not_testable`, mits de mailbox actueel wordt gelezen.

**Ongewijzigd:** niets telt als raak of gemist en er komt geen kalibratieregel bij. Voorspellingen zonder contact sluiten via de bestaande regel. De gezondheidsgrens blijft nul.

**Terugdraaien:** de rijen dragen `powerhouse-private-forecast-review-v1`.
