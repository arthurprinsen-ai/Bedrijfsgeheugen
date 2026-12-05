# GA4 bij de eerste toestemming op LinkedIn-landingspagina’s

De routes `/frisse-blik` en `/zelfscan` gebruiken de bestaande gedeelde toestemmingscode. De websitegenerator haalt de toestemmingscode voor `/frisse-blik` uit dezelfde bron als het script op `/zelfscan`. Een opgeslagen of zojuist gegeven toestemming activeert één automatische pageview op dezelfde URL met de bestaande UTM-parameters. Weigeren of intrekken schakelt GA4 uit en advertentietoestemming blijft geweigerd.

De GA4-property `properties/546874601` leverde in de rapportage van 28 november tot en met 4 december 2026 één directe sessie en geen LinkedIn-campagnesessie. Het eerdere campagneherstel levert de koppelsleutel; deze wijziging verbetert de registratie van nieuwe, toegestane bezoeken. De aanpassing boekt geen historische sessies. Een ontbrekende providerwaarneming blijft onbekend. [Google over de basisvariant van Consent Mode](https://support.google.com/analytics/answer/14009635)
