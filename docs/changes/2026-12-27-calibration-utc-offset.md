# Kalibratie: UTC-notatie herkennen — 27 december 2026

Parent #4198. Fingerprint `powerhouse|learning|calibration-utc-offset-rejected|20261227-v1`. Vervolg op #6691.

**Gemeten (09:54 UTC, eerste 48 oordelen met reden):** 27 keer vond het model zelf geen bewijs, 17 keer te weinig bronnen in de database, 2 keer afgekeurd op datumnotatie, 2 keer op maar één bron.

**Oorzaak:** de database schrijft UTC als `+00:00`. Het model neemt dat over, maar de controle accepteerde alleen `Z`. Dat is hetzelfde tijdstip.

**Wat verandert:**
1. De datumcontrole herkent ook `+00:00`. Andere tijdzones en losse tekst blijven afgekeurd.
2. Het model krijgt de bestaande eis van twee bronnen vooraf te horen, met het verbod om een bron toe te voegen die niets aantoont.

**Ongewijzigd:** twee bronnen, zekerheid vanaf 0,6 en een datum binnen de periode.

**Open:** voorspellingen over zoekkansen blijven onzeker, omdat er geen zoekmeting binnen hun periode is.
