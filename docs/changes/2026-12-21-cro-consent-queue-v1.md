# Toestemming bij registratie en verzending

Onderdeel van #4661 na #6563. De browser bepaalde toestemming pas bij verzending en opnieuw bij ontvangst. Hierdoor kon een late keuze een al geregistreerde pagina als toegestaan laten meetellen. De historische omvang is onbekend. Geen historische ophoging of herclassificatie.

Bewaar de keuze per gebeurtenis en verstuur aaneengesloten groepen met dezelfde status. Verwerk oude wachtrijen zonder expliciete keuze als niet toegestaan. Trek detailgegevens en openstaande prijsbevestigingen in bij intrekking. Toestemming achteraf levert geen tweede paginaweergave op.

Controleer met node --test tests/brain-cro-consent-queue-20261221.test.mjs. Acht nieuwe tests en elf bestaande tests lokaal geslaagd. De website laadt v7 vanwege de lange cacheduur van assets. Verifieer na beschermde promotie release.json en de gepubliceerde assets/meting.js. Vergelijk bij de volgende cyclus de 30-daagse gefilterde sessies en 28-daagse ontvangstbewijzen apart. Houd de grenswaarden 150 en 100 en de externe toestemmingscontrole intact. Terugdraaien via beschermde revert en de prijsproef uit laten.
