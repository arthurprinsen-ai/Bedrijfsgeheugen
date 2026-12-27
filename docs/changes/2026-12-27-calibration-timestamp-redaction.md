# Kalibratie: tijdstip is geen telefoonnummer — 27 december 2026

Parent #4198. Fingerprint `powerhouse|learning|calibration-timestamp-redacted-as-phone|20261227-v1`. Vervolg op #6691 en #6693.

**Gemeten (run van 10:23 UTC):** twee bewezen voorspellingen afgekeurd met `FORECAST_WINDOW_INVALID`. Lokaal nagebootst met dezelfde gegevens.

**Oorzaak:** het filter dat telefoonnummers verwijdert, liep ook over tijdstippen. `06:08:01.173795` werd `06:08:[REDACTED_PHONE]`. De aanmaakdatum was daarna onleesbaar, dus de periodecontrole keurde elk bewezen oordeel af. Deze fout zat achter de datumnotatie van #6693 verborgen.

**Wat verandert:** een volledig en geldig UTC-tijdstip slaat het filter over. Vrije tekst wordt nog steeds gefilterd op telefoonnummers en e-mailadressen.

**Ongewijzigd:** alle grenzen voor bronnen, zekerheid en datum.
