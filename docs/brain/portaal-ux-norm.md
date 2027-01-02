# UX-norm voor het klantportaal

Besluit Arthur, 2 januari 2027: het portaal krijgt het hoogste gebruiksgemak, met als doel dat een ondernemer snel en gemakkelijk ziet hoe zijn bedrijf ervoor staat. De lat is Red Dot-niveau. Dat is een ambitie: een jury kent een award toe, een test niet.

Geldt voor elke wijziging aan `portal-v2/`. De uitstraling volgt de Rituals-richting van 17 november 2026: papier, inkt, een geel detail, rust.

## Wat de bronnen vragen

| Bron | Eis | Norm in het portaal |
| --- | --- | --- |
| Red Dot, Brands & Communication Design | Idee, vorm, impact | Eigen karakter, een stijl op alle schermen, direct te begrijpen |
| W3C, WCAG 2.2 AA | Aanraakvlak minstens 24 x 24 px, focus niet bedekt, tekstcontrast 4,5 op 1 | AA op elk scherm; hoofdacties 44 px of hoger |
| Google, Core Web Vitals | LCP tot 2,5 s, INP tot 200 ms, CLS tot 0,1, op het 75e percentiel | Zelfde grenzen, gemeten bij echte bezoekers |
| Nielsen Norman Group, heuristieken | Taal van de gebruiker, consistentie, zichtbare status, weinig ruis | Geen intern jargon; dezelfde actie heet overal hetzelfde |
| Nielsen Norman Group, reactietijd | 0,1 s voelt direct, 1 s houdt de gedachte vast, 10 s is de grens | Elke klik geeft direct reactie; langer dan 1 s toont voortgang |
| System Usability Scale | 68 is gemiddeld | Doel 85 of hoger, met echte ondernemers |
| European Accessibility Act | WCAG voor bepaalde consumentendiensten; micro-ondernemingen die diensten leveren zijn uitgezonderd | We volgen AA uit eigen keuze; of de wet op het portaal van toepassing is, is niet juridisch getoetst |

## Tien regels

1. Een scherm beantwoordt een vraag. Eerst het antwoord, dan de volgende stap, dan de onderbouwing.
2. Een donkere knop per blok. De knoptekst zegt waar je uitkomt.
3. Elke paginatitel staat er een keer.
4. Gewone taal. Geen outcome, evidence, tenant, recovery of runtime in klantzicht.
5. Een leeg scherm zegt wat ontbreekt en wat je kunt doen. Nooit een voorbeeldcijfer als klantcijfer.
6. Geen bediening die niets doet.
7. Niets zweeft over inhoud, behalve de onderbalk.
8. Tekst is minstens 12 px, lopende tekst minstens 14 px.
9. De inhoud past op 390 px. Alleen borden en tabellen schuiven, binnen hun eigen blok en ook met het toetsenbord.
10. Detailpagina's gebruiken dezelfde letter, kleuren en vlakken als Overzicht.

De basisletter van het portaal is 14 px: 1 rem is hier dus 14 px. Gebruik px voor minimale maten.

## Hoe je het controleert

- `tests/brain-portal-ux-norm-20270102.test.mjs`: taal, bestaande bestemmingen, geen loze bediening, kolombreedte.
- `tests/integration/portal-v2-mobile-shell.spec.js`: detailpagina's passen op 390 px in een echte browser.
- Bekijk 390, 768, 1024 en 1440 px in de demo. `scrollWidth` van het document is geen bewijs: het paneel verbergt overloop.

- `tests/integration/portal-v2-production-signed-in.spec.js`: ingelogde weergave met een verzonnen klant, op de live site, na elke portaalwijziging.
- `scripts/brain/portal-ux-norm-check.mjs`: dagelijkse controle van alle pagina's in de bestaande dagrun. Controleert ook of een melding alleen een aantal toont en of voorlezen op het toestel blijft. Het bewijsbestand is `portal-ux-norm.json`.
- Schermlezer: de leesvolgorde is gelijk aan de beeldvolgorde. axe slaat tekst op een verloop over, reken dat contrast zelf uit.
- Eén ervaring (2 januari 2027): papier, inkt en één gouden accent op elke pagina. Geen tekst onder 12 px, elke knop minstens 44 px, één donkere hoofdknop, tweede acties met een rand. De stijl staat op één plek: het laatste blok van `portal-v2/rituals-belevenis.css`. Een module zet geen eigen kleuren.
- Lange pagina's vouwen dicht via `portal-v2/page-fold.js`: eerst de onderdelen, dan de inhoud. Nieuwe lange lijst: voeg een regel toe aan `FOLD_RULES`, bouw geen eigen uitklapper.
- Nieuwe bediening: tik er één keer op in een echte browser. De job `browser` in `.github/workflows/lane-portal.yml` draait alle portaalcontroles op de wijziging zelf, vóór het samenvoegen. Lokaal: `node tools/ci/serve-portal-candidate.mjs`.
- Voorstellen tonen wat er speelt en wat je kunt doen. Onderbouwing staat achter "Waarom en waar het geldt". Nooit interne codes of paden in beeld.
- Een blok zonder gegevens is één regel, geen leeg scherm met knoppen.
- Signalen op de telefoon (besluit Arthur, 2 januari 2027; vervangt 'geen push' van 12 november 2026). Eén bron: `portal-v2/attention.mjs`. Alleen wat de klant zelf vastlegde: taken met een datum, voorstellen die op akkoord wachten, een bereikte reviewdatum en eigen grenzen. De bel, 'Vandaag', het app-icoon en de melding tonen hetzelfde getal.
- De melding: hooguit één per dag, om 8 uur Nederlandse tijd, niets te doen is geen melding. Op het vergrendelscherm staat alleen een aantal. Versturen gebeurt in de bestaande heartbeat (`platform/notifications/phone-signals.mjs`), nooit in een nieuwe planning.
- 'Vandaag' laat één ding tegelijk zien. Eén hoofdactie, daarna 'Is klaar' of 'Volgende'. Afronden is altijd ongedaan te maken.
- Voorbeeldinhoud (`data-portal-sample-only`) komt nooit in meldingen of klantschermen.
- Paginawissel: eigen paginatitel, focus op de paginakop, bedekte inhoud `inert`. Dit loopt via `portal-v2/screen-reader-support.js`; nieuwe pagina's gebruiken de bestaande route en maken geen eigen focuslogica.
- Lees voor (`portal-v2/read-aloud.js`): alleen een Nederlandse stem op het apparaat zelf, nooit een externe spraakdienst. Pauze en Stop blijven in beeld. VoiceOver en TalkBack zitten in de telefoon; uitleg staat onder Help.
- `docs/brain/portaal-ondernemerstest.md`: draaiboek voor de test met vijf ondernemers.

## Meting 2 januari 2027, demo, lokaal

| Punt | Voor | Na |
| --- | --- | --- |
| Detailpagina op 390 px | Kolom 471 px, rechts afgekapt | Past |
| Contrastfouten (axe), twaalf gecontroleerde pagina's | 3 tot 15 per pagina | 0 |
| Canvasvelden zonder toegankelijke naam | 43 | 0 |
| Invoerlijsten zonder opmaak (AI-scan en soortgelijk) | Ja | Nee |
| Kleinste tekst op detailpagina's | 9,5 px | 12 px |
| Zwevende knop over inhoud | Ja | Nee |

## Nog open

- Op Canvassen, CSRD en Powerhouse Control Center staan nog enkele vaktermen in de inhoud zelf.
- Een melding op een echte telefoon.
- Vijf ondernemers die zonder hulp taken uitvoeren, met SUS. Zonder die test geen claim over gebruiksgemak.
- Core Web Vitals van echte portaalbezoekers.
- Schermlezer: vijf ingelogde pagina's gecontroleerd met een gesimuleerde schermlezer, elke bediening heeft een naam. VoiceOver en TalkBack op een echte telefoon staan nog open.
- Ingelogde weergave met gegevens van een echte klant. Er zijn nog geen klanten.
- Het portaal laadt ruim dertig losse stijlbestanden; samenvoegen is een eigen wijziging.

## Bronnen

- https://www.red-dot.org/bcd/red-dot-jury
- https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- https://web.dev/articles/defining-core-web-vitals-thresholds
- https://www.nngroup.com/articles/ten-usability-heuristics/
- https://www.nngroup.com/articles/website-response-times/
- https://measuringu.com/sus/
- https://ondernemersplein.overheid.nl/wetten-en-regels/regels-voor-digitale-toegankelijkheid/
