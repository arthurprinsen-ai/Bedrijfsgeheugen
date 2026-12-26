# Openbare voorspellingen opnieuw beoordelen — 26 december 2026

Parent #4198. Fingerprint `powerhouse|learning|public-calibration-parked-by-old-evidence|20261226-v1`.

**Gemeten (22:55 Amsterdamse tijd):** 604 verlopen openbare voorspellingen zonder kalibratie. De laatste kalibratie was van 3 december. De calibrator meldde elk uur "niets te doen".

**Oorzaak:** ze zijn vóór de reparatie van vanmorgen beoordeeld met bewijs buiten hun onderwerp en periode. Dat gaf "onzeker" en zeven dagen wachttijd. De gerepareerde selectie kreeg ze daardoor niet te zien. Voor 131 van de 604 staat er wel genoeg bewijs in de database.

**Wat verandert:**
1. Eenmalig: deze pogingen worden direct opnieuw aangeboden. De oude poging en datum blijven bewaard.
2. Oordeelt de gerepareerde selectie ook "onzeker" en is de periode meer dan 30 dagen voorbij, dan eindigt de voorspelling als `not_testable`. Er kan dan geen bewijs uit die periode meer bijkomen.
3. De bestaande uurtaak meldt dit aantal apart.

**Ongewijzigd:** twee bronnen, de zekerheidsgrens en de datumcontrole. Niets telt als raak of mis. Voorspellingen over personen en bedrijven met contact in de periode blijven open, volgens het besluit van vandaag.

**Terugdraaien:** de rijen dragen `powerhouse-public-calibration-requeue-v1` met de oude datum, of `powerhouse-unprovable-public-forecast-closure-v1`.
