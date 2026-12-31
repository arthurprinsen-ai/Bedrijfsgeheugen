# De dagblog loopt niet meer vast op de blog van gisteren

Parent #4198. Fingerprint `content|blog|daily-index-conflict-blocks-next-day|20261231-v1`.

**Gemeten (31 december 2026):** #6768 kon niet mergen nadat #6759 er om 08:08 UTC in ging. Beide zetten een kaart, een feedregel en een sitemapregel op dezelfde plek.

**Oorzaak:** elke dag dat een blog pas de volgende ochtend merget, botst de volgende. De publisher stopte dan elk uur met een foutmelding.

**Wat verandert:** de bestaande publisher lost precies dit conflict zelf op en houdt beide artikelen. Daarna draaien alle verplichte controles opnieuw op de nieuwe versie.

**Ongewijzigd:** een conflict in een ander bestand, in het menu of over hetzelfde artikel blijft staan en wordt gemeld. Geen controle overgeslagen, geen tweede publisher.

**Open:** bewijs in een echte run, zodra dit conflict weer voorkomt.
