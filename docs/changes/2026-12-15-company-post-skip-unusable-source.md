# 2026-12-15 — bedrijfspost: onbruikbare bron overslaan

Fingerprint: `powerhouse|content|company-post-unusable-source-repicked|20261215-v1`.

**Wat de diagnose liet zien.** De mislukte bedrijfspost was geen lege tekst: het model schreef een notitie van 38 woorden dat het Euronews-bericht over EU-China-handel geen ondernemersprobleem onderbouwt. Twee bron-gedekte aanbevelingen op dat artikel (prioriteit 99) wonnen elke run de keuze en faalden telkens op dezelfde manier. De eerdere aanname over reasoning effort (#6441) was niet de oorzaak.

**Wijziging.** Als zowel de eerste versie als de herschrijving de redactiepoort niet halen, wordt die aanbeveling op `skipped` gezet (fail-open), zodat de volgende run een andere bron kiest. De poort is ongewijzigd; een falende tekst wordt nooit geaccepteerd.

**Open.** Bovenstroom: de bron-gedekte generator mag geen nieuws zonder mkb-invalshoek aanbieden. Nog niet bewezen: een groene natuurlijke run na deze fix.
