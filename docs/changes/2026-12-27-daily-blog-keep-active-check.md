# Dagblog breekt een lopende controle niet meer af — 27 december 2026

Parent #4198. Fingerprint `powerhouse|publishing|daily-blog-cancels-running-required-test|20261227-v1`.

**Gemeten:** om 18:19 UTC brak de publisher de controle op PR #6690 af die onder het account van Arthur liep. Na opnieuw starten werd die groen en voegde GitHub de blog om 18:49 UTC zelf samen.

**Oorzaak:** de publisher keek alleen naar de eindcontrole `test`. Die verschijnt pas aan het eind van een run, dus een lopende run leek te ontbreken.

**Wat verandert:** de publisher kijkt eerst of er al een run loopt op dezelfde commit. Zo ja, dan wacht hij af.
