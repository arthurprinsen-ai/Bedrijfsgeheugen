# Blokkeer herhaling van bron en besluit bij persoonlijke LinkedIn-posts

Parent #4198. Fingerprint `linkedin|personal-source-decision-overlap|20261221-v1`.

Op 19 en 21 december ontbrak het origineel aanvankelijk in de historie en de gewijzigde formulering bleef bij 17/64 onder 30 procent. De originele auteursbijdrage is toegevoegd aan de bestaande historie. Behoud verwijderde bijdragen en reserveringen. Vergelijk voor de oorspronkelijke persoonlijke publicatie de afgelopen 90 dagen op beide LinkedIn-kanalen met overlappende begrippen en onderscheidende woorden. Geen nieuwe publicatieroute. De bestaande transactionele controle blijft verplicht. Ontbrekende of afgekorte historie blokkeert verzending. Handmatige bijdragen moeten worden opgenomen in de historie. De begrippenlijst dekt geen onbeperkte vertalingen.

Regressie via `node --test tests/brain-personal-story-overlap-20261221.test.mjs`. Vijf tests geslaagd inclusief de twee echte teksten, Engelse parafrase, andere beslissing, ordervoorbeeld en ontbrekende historie. Replay met 136 teksten signaleert 12 mogelijke herhalingen, geen uitspraak over precisie. Controleer functieversie en volgende echte run afzonderlijk. Monitor onterechte blokkades. Terugdraaien via beschermde revert.
