# Zelfverbetering en kalibratie hersteld — 26 december 2026

Parent #4198. Fingerprint `powerhouse|learning|obligation-identity-and-horizon-evidence|20261226-v1`.

**Zelfverbetering.** De nachttaak faalde sinds 20 december met `OBLIGATION_IDENTITY_IMMUTABLE`. Op 19 december werden kandidaten voor het eerst na aanmaak bijgewerkt. De upsert wilde daarna `payload_sha256` overschrijven. De bewaker weigerde dat terecht en de hele run werd teruggedraaid. De upsert zet de wijziging nu in `evidence.source_revision` en laat de identiteit staan.

**Kalibratie.** De calibrator las voor alle onderwerpen samen de 60 sterkste signalen van de laatste 30 dagen. Van 613 verlopen openbare voorspellingen kregen er 10 twee signalen uit hun eigen onderwerp en periode, terwijl de database die voor 88 had. Hij kiest bewijs nu per voorspelling op onderwerp en horizon, en geeft de meetdatum van zoekwoorden mee. Zijn er minder dan twee bronnen, dan kan een uitkomst nooit worden vastgelegd en wordt het model niet aangeroepen.

**Ongewijzigd:** de identiteitsbewaker, de eis van twee bronnen, de zekerheidsgrens, de datumcontrole en de regel dat ontbrekend bewijs nooit als gemist telt.

**Open:** bijna 14.000 voorspellingen over personen en bedrijven vallen buiten deze calibrator en hebben geen sluitroute. Dat vraagt een apart ontwerp. Bewijs in productie volgt uit de eerstvolgende natuurlijke runs. Terugdraaien via beschermde revert.
