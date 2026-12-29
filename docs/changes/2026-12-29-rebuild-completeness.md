# Database volledig herbouwbaar uit GitHub

**Gevonden:** een database die alleen uit de migraties is opgebouwd, miste 37 onderdelen die wel in productie staan: 5 tabellen, 15 functies, 11 views en 6 triggers. Twee van die triggers houden uitgaande berichten zonder kwaliteitsbewijs tegen. De kolommen van de overige publieke tabellen zijn gelijk.

**Oorzaak:** deze onderdelen zijn eerder buiten de uitvoerbare migraties om in productie gezet. Een geslaagde preview bewijst dat de migraties draaien, niet dat het resultaat compleet is.

**Wijziging:** migratie `20261229213000` maakt elk onderdeel alleen aan als het ontbreekt. In productie verandert er dus niets. Bij een herbouw komt de productieversie terug. Functies zijn na een herbouw alleen uitvoerbaar door `service_role`; dat is strenger dan enkele huidige rechten in productie.

**Niet bewezen:** dit is geen herstel van gegevens. De inhoud van tabellen komt uit de back-up. Een herstelproef met echte gegevens in een apart project, met gemeten hersteltijd en gegevensverlies, staat nog open.
