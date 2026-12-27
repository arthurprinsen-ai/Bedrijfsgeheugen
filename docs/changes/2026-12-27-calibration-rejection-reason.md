# Kalibratie: afkeurreden vastleggen — 27 december 2026

Parent #4198. Fingerprint `powerhouse|learning|calibration-verdict-stored-without-rejection-reason|20261227-v1`.

**Gemeten (08:15 UTC):** 391 openbare voorspellingen door het model beoordeeld, 0 kalibraties. Bij minstens 24 beschreef het model wel bewijs binnen de periode.

**Oorzaak van de blinde vlek:** elk oordeel dat niet geboekt kon worden, werd als "onzeker" opgeslagen. Het modeloordeel en de afkeurende regel gingen verloren. De uurtaak sloot deze voorspellingen daarna als `not_testable`.

**Wat verandert:**
1. De kalibrator bewaart het oordeel (`last_verdict`) en de reden (`last_rejection`). De aantallen per reden staan in `bg_gezondheid`.
2. De uurtaak sluit alleen nog als er te weinig bewijs was of als het model zelf geen bewijs vond.
3. Eenmalig: oordelen zonder reden worden opnieuw beoordeeld. Daarvoor gesloten voorspellingen gaan weer open.

**Ongewijzigd:** alle grenzen voor bronnen, zekerheid en datum. Niets telt als raak of mis.

**Open:** welke regel bewezen voorspellingen tegenhoudt. Dat volgt uit de eerste runs.

**Terugdraaien:** heropende rijen dragen `powerhouse-calibration-rejection-reason-v1` met hun oude status en datum.
