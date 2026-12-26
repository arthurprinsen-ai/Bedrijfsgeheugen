# Scaninhoud in het portaal is altijd tekst — 26 december 2026

Parent #4198. Fingerprint `portal|security|scan-content-rendered-as-html|20261226-v1`. Eigenaar: `agent-security`, uitvoering door `engineering`.

**Gemeten:** in een echte browser voerde de oude portaalversie code uit die in een scanpakket was gestopt. Dat pakket staat in de browser van de gebruiker of komt uit een geopend bestand. Er is geen misbruik vastgesteld.

**Wat verandert:**
1. Vragen, antwoorden en datum uit een scan verschijnen altijd als gewone tekst.
2. Een deelbare rapportlink laat alleen tekst, cijfers en bekende kleuren door. Deze functie staat nu niet live.
3. Waarden uit een inloglink kunnen geen eigenschappen van de pagina meer overschrijven.

**Ongewijzigd:** inloggen, offerte, scanberekening en vormgeving.

**Terugdraaien:** beschermde revert.
