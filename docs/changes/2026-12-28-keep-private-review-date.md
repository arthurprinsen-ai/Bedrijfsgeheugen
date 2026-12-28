# Controledatum van de beoordelaar blijft staan — 28 december 2026

Parent #4198. Fingerprint `powerhouse|learning|private-review-date-reset-by-hourly-refresh|20261228-v1`. Herstel van #6708.

**Wat er misging:** de beoordelaar zet op minuut 5 een volgende controledatum. De uurlijkse verversing op minuut 13 bouwt dezelfde rij opnieuw op en bewaarde alleen de datum van de openbare kalibrator. Daardoor stonden 19 voorspellingen elk uur weer als te laat. Op 27 december is het onderdeel ten onrechte als groen gemeld: dat was na één meting.

**Wat verandert:** `powerhouse_merge_calibration_obligation_v1` bewaart ook de datum van `powerhouse-private-forecast-review-v1`, alleen bij het oordeel `WAITING` en zolang de voorspelling niet verandert. Verandert die wel, dan vervallen de datum en het oude oordeel.

**Ongewijzigd:** de gezondheidsgrens, de andere oordelen en de regel voor de openbare kalibrator.

**Terugdraaien:** nieuwe migratie met de vorige functie.
