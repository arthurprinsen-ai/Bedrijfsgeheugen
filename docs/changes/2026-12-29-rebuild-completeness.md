# Database volledig herbouwbaar uit GitHub

**Gevonden:** een database die alleen uit de migraties is opgebouwd, miste 37 onderdelen die wel in productie staan: 5 tabellen, 15 functies, 11 views en 6 triggers. Twee van die triggers houden uitgaande berichten zonder kwaliteitsbewijs tegen. De kolommen van de overige publieke tabellen zijn gelijk.

**Oorzaak:** deze onderdelen zijn eerder buiten de uitvoerbare migraties om in productie gezet. Een geslaagde preview bewijst dat de migraties draaien, niet dat het resultaat compleet is.

**Wijziging:** migratie `20261229213000` maakt elk onderdeel alleen aan als het ontbreekt. In productie verandert er dus niets. Bij een herbouw komt de productieversie terug. Functies zijn na een herbouw alleen uitvoerbaar door `service_role`; dat is strenger dan enkele huidige rechten in productie.

**Tweede ronde:** de eerste zoektocht op naam was niet genoeg. Een vergelijking van de herbouwde database met productie op definitie vond nog 14 functies, 11 views en 10 indexen, plus 11 functies en 4 views waarvan een herbouw een oudere versie teruggaf. Migratie `20261229213500` herstelt die. Een oudere versie wordt alleen vervangen als exact die versie wordt aangetroffen; productie voldoet daar nooit aan.

**Bewust niet opgenomen:** `bg_meetoverzicht` en `bg_experiment_actie`. Die bevatten een controle op een toegangscode en horen niet in een openbare repo. Een herbouw geeft daarvan de oudere versie terug; zet de productieversie dan terug uit de back-up.

**Niet bewezen:** dit is geen herstel van gegevens. De inhoud van tabellen komt uit de back-up. Een herstelproef met echte gegevens in een apart project, met gemeten hersteltijd en gegevensverlies, staat nog open.
