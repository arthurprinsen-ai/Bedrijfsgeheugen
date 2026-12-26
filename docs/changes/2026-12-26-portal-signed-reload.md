# Een getekend portaal herlaadt niet meer eindeloos — 26 december 2026

Parent #4198. Fingerprint `portal|customer|duplicate-login-script-reloads-forever|20261226-v1`.

**Gemeten:** op de livepagina, met nagebootste gegevens, bleef het oude portaal zichzelf herladen zodra een offerte was getekend. De inlogcode draait daar twee keer en maar één versie kende de handtekening.

**Wat verandert:** `portaalslot.js` stopt als de pagina de code zelf al heeft. Waar het bestand wel nodig is, neemt het de handtekening mee uit de database.

**Ongewijzigd:** inloggen, rechten en de database.

**Terugdraaien:** beschermde revert.
