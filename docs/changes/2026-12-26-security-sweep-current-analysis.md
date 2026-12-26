# Alleen actuele codemeldingen tellen — 26 december 2026

Parent #4198. Fingerprint `powerhouse|security|sweep-counts-removed-analysis|20261226-v1`. Vervolg op #6656.

**Gemeten:** meldingen bleven open nadat de code live was hersteld. Ze hangen ook aan een controleworkflow die in oktober is verwijderd. Die draait nooit meer en kan dus niets sluiten.

**Wat verandert:** de dagelijkse controle telt alleen meldingen van een workflow die nog bestaat. Een melding zonder herkenbare herkomst blijft meetellen.

**Open:** de oude uitslagen staan nog in GitHub. Verwijderen is definitief en vraagt een besluit van Arthur.

**Terugdraaien:** beschermde revert.
