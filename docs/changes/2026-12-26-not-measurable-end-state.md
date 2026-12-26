# Eindstatus voor wat niet meer te meten is — 26 december 2026

Parent #4198. Fingerprint `powerhouse|runtime-health|not-measurable-end-state|20261226-v1`. Besluit van Arthur, 26 december 2026.

**Gemeten:** 672 social-meetvensters waren voorbij en stonden open. Zo'n 2.890 verlopen voorspellingen gaan over een bedrijf of persoon met wie ooit contact was, maar niet in de voorspelde periode. Persoonlijke LinkedIn-posts werden nooit beoordeeld, omdat LinkedIn alleen reacties levert.

**Wat verandert:**
1. Een venster zonder enige meetwaarde krijgt acht dagen na zijn datum de status `NOT_MEASURABLE`. Hoogstens 500 per keer, in de bestaande overdrachtsfunctie.
2. Een persoons- of bedrijfsvoorspelling zonder contact in de eigen periode wordt `not_testable`. Dit vervangt de regel van eerder vandaag, die elk contact ooit liet tellen.
3. De bestaande uurtaak beoordeelt persoonlijke posts op alleen reacties, met het label `reactions_only`. Daar volgt nooit een effect of leerpunt uit.

**Ongewijzigd:** een venster met een meetwaarde of beoordeling blijft open, net als alles van de laatste acht dagen. Contact zonder datum telt als contact. Niets telt als gemeten, geleerd, raak of mis.

**Open:** bereik van persoonlijke posts vraagt `r_member_postAnalytics` van LinkedIn.

**Terugdraaien:** de rijen dragen `powerhouse-not-measurable-window-v1` met de oude status, of de reden `NO_CONTACT_IN_FORECAST_PERIOD`.
