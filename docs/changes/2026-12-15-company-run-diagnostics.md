# 2026-12-15 — falende bedrijfspost-run toont wat het model kreeg

Fingerprint: `powerhouse|content|company-refusal-without-input-visibility|20261215-v1`.

**Wat de data liet zien.** Ook na #6461, #6464 en #6465 gaven de runs van 21:20 en 21:44 UTC nog de notitie dat er geen bron is aangeleverd.

**Oorzaak.** Onbekend: de gezondheidsregel toont alleen het antwoord van het model, niet de invoer.

**Wijziging.** Het foutdetail bevat nu anker-onderwerp, aantal probleembronnen, aanbevelingstype, invoergrootte en de eerste 60 tekens van de opdracht. Geen wijziging aan prompt of poort.

**Open.** De volgende run laat zien of het model het anker wel of niet kreeg.
