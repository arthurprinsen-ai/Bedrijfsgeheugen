# De 24-uursmeting van bedrijfsposts telt nu mee — 27 december 2026

Parent #4198. Fingerprint `powerhouse|social-learning|writer-window-opens-before-judge-window|20261227-v1`.

**Gemeten in productie:** alle 17 bewaarde 24-uursmetingen waren jonger dan 24 uur. Van de 22 bedrijfsposts in de laatste 28 dagen was er 1 bruikbaar als vergelijking. Een LinkedIn-proef heeft er 4 nodig en eindigde daarom altijd als onvoldoende bewijs.

**Oorzaak:** de verzamelaar bewaart de eerste meting tussen 18 en 30 uur. De beoordeling telt alleen metingen tussen 24 en 36 uur. Een post van 07:05 UTC werd om 06:18 UTC de volgende dag gemeten, na 23,2 uur. De geldige meting van 12:18 UTC werd daarna genegeerd.

**Herstel:** het 24-uursvenster loopt nu van 24 tot 30 uur. Bij een run per zes uur valt elke post daar precies één keer in.

**Ongewijzigd:** de eis van de beoordeling, de vensters van 48 en 72 uur, het minimum van 4 posts en alle bestaande metingen.

**Open:** de vergelijking bouwt zich vanaf nu op, met één post per dag. Een aparte migratie voorkomt dat er een proef start zolang er te weinig vergelijkingsposts zijn.
