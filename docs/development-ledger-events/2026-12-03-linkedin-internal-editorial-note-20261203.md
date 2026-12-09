# 2026-12-03 — LinkedIn-redactienotitie

- Eigenaar `original-powerhouse-editorial-and-social-analytics`
- Fingerprint `powerhouse|linkedin|editorial-note-leaked|20261203-v1`
- Dezelfde veto geldt voor beide eindredacties. Regressie voert de waargenomen zin met spatie en met witregel opnieuw in.
- Productiepromotie en toepassing op de eerstvolgende kopij hebben afzonderlijke verificatie nodig.

## Aanvulling 7 december 2026 — kandidaat, nog geen productie-effect

- De bestaande PR 6324 en foutfamilie worden uitgebreid na de echte false-pass-publicatie met hash 8edc93e990146d780e6458555ee812ac3cfee47946314955d21e93c01f1c21e2.
- Kanaalafspraak: persoonlijk Arthurs brongebonden eigen afweging vanaf de opening; bedrijf het ondernemersprobleem. Interne rubrieken blijven intern. De oude observatie-uitzondering zonder ik-vorm vervalt zonder een externe bron tot eigen ervaring te maken.
- Dezelfde oorspronkelijke shared helpers blijven door generatie, review en publicatie gebruikt. Nieuwe regressies controleren de echte publieke body, klantcitaten, natuurlijke eigen afwegingen, apostrofs, bedrijfsvorm en bestaande bronwaarheid.
- Offline kandidaat: 12 nieuwe/uitgebreide testgroepen, 12 bestaande herstel/founder-tests en 7 geselecteerde bestaande bron/last-mile-tests slagen. De uitgebreide suite maakt zes tekortkomingen van de ongewijzigde PR-code zichtbaar. De aparte replay met echte evidence bevestigt het oorspronkelijke false pass en de nieuwe afkeuring.
- De echte bedrijfstekst van 7 december blijft door beide pure bedrijfsvalidators geaccepteerd. Geen semantische kwaliteits- of engagementclaim.
- De gerichte SQL-migration normaliseert de expliciet ingetrokken algemene persoonlijke quota/vraagclausule bij zowel actieve als nieuwe briefs. De geselecteerde behandeling blijft staan. Er is alleen een read-only vervangingscontrole uitgevoerd.
- Gezamenlijke scope: elf bestanden; originele PR-head 59d7cd2395fab476dccb01d8471cf86f85adb957, main 2f6680c0903e8837ed6b91201f8ff3fc7099b2a4, gesynchroniseerde PR-basis 539e460e7f34c912cd9529c07f330b396f93d2f0. Live effect blijft onbekend totdat de oorspronkelijke release- en natuurlijke-publicatiecontroles dit bewijzen.

## CI-afstemming 7 december 2026

De Required-preflight op e870de262ff2c42920d39b2ba8afe0af114b51c4 ontdekte acht verouderde verwachtingen in zes bestaande regressiebestanden. Admission en de lease-replay slaagden. De zes oorspronkelijke tests reproduceerden samen 16 geslaagde en 8 falende tests. De aangepaste tests geven 24 van 24 geslaagde tests, zonder skips; een onafhankelijke uitvoering bevestigt dat resultaat.

Alleen de verwachtingen voor de vervangen gezamenlijke openingsinstructie en ingetrokken niet-ik-observatieroute zijn aangepast. Declaratievolgorde, oorspronkelijke modelaanroepen, council-koppeling, bronwaarheid en publicatiegrenzen blijven getest. De tests voeren de werkelijke pure kanaalsamenstelling en final-truth-validator uit; zowel afwijzing van een externe observatie met toegevoegd ik als acceptatie van een geldige synthetische eigen bron worden gecontroleerd. Runtimecode en SQL blijven byte voor byte gelijk aan de al beoordeelde kandidaat.

De volledige PR omvat nu zeventien bestanden. De eerste elf bestanden zijn aangevuld met zes bestaande regressietests. Supabase Preview bevat aantoonbaar de vier gewijzigde gedeelde modules, de ongewijzigde reviewerindex en de aangepaste SQL-functie. Dit is previewbewijs; de nieuwe commit moet opnieuw de beschermde controles doorlopen en productie-readback blijft vereist.

## Expliciete SQL-uitvoerrechten

De Required-run op d0393516d8ebe1c301c8d4780e409f86543ce1d7 slaagde voor preflight, backend, admission, lease-replay, beide CodeQL-controles en Supabase Preview. De broncontractcontrole wees de nieuwe SECURITY DEFINER-migratie af omdat expliciete intrekking van EXECUTE-rechten ontbrak. Daarom legt dezelfde migratie nu expliciet vast: geen EXECUTE voor PUBLIC, anon of authenticated; wel voor service_role. De functiebody en alle Edge-code blijven ongewijzigd.

Twee onafhankelijke readbacks bevestigen dat preview en productie deze beperkte rechten al hebben; de nieuwe statements behouden dus de bestaande bevoegdheden. De ongewijzigde securitychecker reproduceert de oorspronkelijke fout en accepteert de kandidaat. Er is geen uitzondering of versoepeling van de controle toegevoegd. De scope blijft zeventien bestanden.

Een reeds geregistreerde previewmigratie wordt niet als opnieuw uitgevoerd beschouwd. De exacte functiebody en effectieve rechten zijn afzonderlijk teruggelezen. Nieuwe exact-head Required-controles, de oorspronkelijke beschermde release en productie-readback blijven vereist.
