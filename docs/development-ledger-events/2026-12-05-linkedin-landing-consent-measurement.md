# Eerste opt-in en GA4-campagnemeting

- Eigenaar: bestaande website-implementatie en bestaande GA4-inname op property `546874601`.
- Waarneming: `/zelfscan` laadde in productie de Google-tag al voor de eerste keuze. De uitgeleverde `/frisse-blik` gebruikte de door de websitegenerator gedeelde code. Beide bronpagina’s bevatten nog een eigen Google-tag en bannerlogica. GA4 gaf één directe sessie over 28 november tot en met 4 december en geen LinkedIn-campagnesessies. Ontbrekende toestemming blijft een zelfstandige reden voor ontbrekende GA4-data.
- Regressie: geweigerd, onbekend of onleesbaar laadt de Google-tag niet. Eerste en opgeslagen toestemming activeren hem één keer. Intrekken schakelt de tag uit. De bestaande campagne-URL blijft intact.
- Productieverificatie: vergelijk de uitgeleverde pagina’s en het script met de gereleasete wijziging. Alleen de reguliere GA4-inname kan een nieuwe campagnewaarneming bevestigen. [Campagnekoppeling](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6356)
