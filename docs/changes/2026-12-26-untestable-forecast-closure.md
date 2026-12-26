# Niet-toetsbare voorspellingen krijgen een sluitroute — 26 december 2026

Parent #4198. Fingerprint `powerhouse|forecast|untestable-private-forecast-closure|20261226-v1`.

**Gemeten:** 13.952 voorspellingen over personen en bedrijven waren verlopen en open. Bij 13.841 was er in de voorspelde periode geen contact. De mkb-triggertaak maakte elke dag opnieuw dezelfde voorspelling voor hetzelfde bedrijf.

**Wat verandert:**
1. Per bedrijf en aanleiding staat er hoogstens één koopmoment-voorspelling open.
2. De bestaande uurtaak zet voorspellingen zonder enig contact, minstens acht dagen na hun periode, op `invalidated` met uitkomst `not_testable`. Hoogstens 2.000 per uur.
3. De achterstandsview telt deze niet meer mee.

**Ongewijzigd:** ontbrekend bewijs telt nooit als gemist. Er komt geen kalibratieregel bij en de kwaliteitscijfers veranderen niet. Voorspellingen over iemand met wie ooit contact was, blijven open. Komt er later toch een echte uitkomst, dan kan de bestaande route die nog vastleggen.

**Terugdraaien:** alle rijen dragen `powerhouse-untestable-forecast-closure-v1` en kunnen daarmee terug naar `expired` en `OPEN`.
