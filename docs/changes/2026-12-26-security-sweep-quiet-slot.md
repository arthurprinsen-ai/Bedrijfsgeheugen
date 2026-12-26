# Beveiligingscontrole naar een rustig tijdslot — 26 december 2026

Parent #4198. Fingerprint `powerhouse|security|sweep-quiet-slot|20261226-v1`. Vervolg op #6656.

**Gemeten:** de eerste natuurlijke run (18:34 UTC) slaagde, maar minuut 34 van de bestaande scheduler loopt altijd tot de grens van 30 seconden. Minuut 48 duurde in vier dagen hoogstens 0,2 seconde.

**Wat verandert:** alleen het tijdslot, van minuut 34 naar 48. De inhaalregel blijft gelijk.

**Apart probleem, niet opgelost:** de taak `revenue-attribution-snapshot` loopt op minuut 4, 19, 34 en 49 vast op de tijdslimiet. Eigenaar: `revenue`.
