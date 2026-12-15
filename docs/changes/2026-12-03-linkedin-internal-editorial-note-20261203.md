# LinkedIn-eindredactie voor interne notities

De persoonlijke kopij van 3 december bevatte een losse interne notitie over project- of resultaatclaims en passeerde de eindredactie. Dezelfde gedeelde regel blokkeert die formulering vooraf in beide kanalen. Een normale toelichting over onzekerheid blijft mogelijk. De bestaande waarheids-, review- en publicatievoorwaarden gelden bij de gecorrigeerde tekst.

[Oorspronkelijke publicatieketen](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)

## Aanvulling 7 december 2026

De opnieuw waargenomen persoonlijke publicatie bevatte de interne rubrieken Feit, Mijn keuze (mening), Hypothetisch voorbeeld en Zakelijk gevolg. De exact goedgekeurde en uitgaande tekst had hash 8edc93e990146d780e6458555ee812ac3cfee47946314955d21e93c01f1c21e2. De gedeelde oorspronkelijke controles en ook de eerdere PR-versie keurden deze tekst niet af. Een algemeen begin plus een later ik-token binnen 260 tekens volstond. De opgeslagen onafhankelijke review was positief. Het aangeleverde schermbeeld bevestigde het zichtbare deel van de tekst; volledige provider-readback bleef onbeschikbaar met 403.

Deze uitbreiding blijft in [de bestaande PR 6324](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6324) en in de oorspronkelijke publicatieketen. De bestaande gedeelde notitiecontrole herkent nu expliciete classificatierubrieken aan een zins- of alineagrens. Gewone onzekerheid, een eigen afweging en een duidelijk hypothetisch voorbeeld blijven mogelijk zonder redactiekoppen.

Persoonlijk: Arthurs eigen onderbouwde oordeel, keuze, reflectie of ervaring moet de opening en het verhaal inhoudelijk dragen. Een ik-token in een klantcitaat telt niet als eigen auteursstem. De gedeelde controle gebruikt daarom de eerste inhoudelijke alinea en ongeciteerde tekst. Natuurlijke openingen met Voor mij, Mijn keuze is en een eigen voorwaardelijke afweging blijven mogelijk; alleen Ik als eerste woord wordt niet verplicht. De oude niet-persoonlijke observatieprompt, herstelvariant en redactionele uitzondering vervallen. Een externe waarneming wordt geen verzonnen eigen ervaring: de bestaande broncontrole blijft afwijzen wanneer een eigen geverifieerde bron ontbreekt. De exact geverifieerde oude magazinegroet behoudt haar specifieke uitzondering.

Bedrijf: de opening bevat concrete probleemcontext van de ondernemer of het bedrijf. Het gevolg mag daarna volgen. Dezelfde gedeelde auteursignaalcontrole voorkomt een persoonlijk Arthur-verhaal als bedrijfsopening. Deze lexicale grenzen bewijzen geen volledige semantische kwaliteit; de oorspronkelijke brongebonden generatorinstructie blijft de inhoudelijke norm.

De oorspronkelijke generatie- en herstelprompts worden op deze kanaalafspraken afgestemd. Er ontstaat geen nieuwe publisher, modeldienst of publicatietoestemming. De bestaande bron-, claim-, identiteit-, review- en hashcontroles blijven van toepassing.

### Persoonlijke lengte en behandeling

De 270 woorden van het incident zijn geen zelfstandige afkeuringsreden. [De wijziging van 16 november](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/343ebb43a75da3d2fe84f0807711b4c6d159d8ec) trok het algemene persoonlijke woordquotum en de verplichte slotvraag expliciet in. De nieuwe migration supabase/migrations/20261207110000_linkedin_personal_brief_policy_alignment.sql normaliseert alleen de exacte verouderde algemene clausule in zowel de teruggegeven actieve instructie als de nieuwe persoonlijke guard. De geselecteerde behandeling, waaronder slotvraag=keuzevraag, en historische metingen blijven behouden. Een specifieke testkeuze mag niet stil verdwijnen bij het verwijderen van een oude algemene verplichting.

### Uitgevoerde verificatie en grenzen

- De uitgebreide bestaande interne-notitietest gaf op de oorspronkelijke PR-code 6 geslaagde en 6 falende testgroepen; de kandidaat geeft 12 van 12 geslaagde testgroepen.
- De bestaande herstelprompt- en founder-perspectieftests geven samen 12 van 12 geslaagde tests. Zeven gericht geselecteerde bestaande first-person-bron-, waarheid-, zondag-, last-mile- en anti-baittests slagen eveneens.
- Een aparte offline replay gebruikte de exacte gepubliceerde body én ongewijzigde echte identity-evidence. De oude helpers gaven beide een lege overtredingenlijst. De kandidaat geeft PERSONAL_FIRST_PERSON_OPENING_REQUIRED en de redactionele codes PERSONAL_EDITORIAL_INTERNAL_NOTE en PERSONAL_EDITORIAL_AUTHENTIC_VOICE. De repositorytest bevat de publieke body en een expliciet synthetische minimale bronfixture; de volledige echte evidence blijft buiten de patch.
- De echte bedrijfstekst van 7 december passeert zowel de oorspronkelijke als de kandidaat-bedrijfsvalidator. Dit bewijst alleen compatibiliteit met die concrete tekst.
- De exacte vervanging in de echte actieve persoonlijke briefing is read-only gecontroleerd: de oude algemene clausule verdwijnt, de gekozen vraagbehandeling en no-winner-claim blijven staan, de vervanging is idempotent en terugdraaien levert de oorspronkelijke instructie op.

De patch omvat vijf bestaande runtimebestanden, twee bestaande tests, de bestaande learning en twee bestaande documentatiebestanden; de gerichte nieuwe SQL-migration bracht de oorspronkelijke runtimecorrectie op elf bestanden. De hieronder beschreven CI-afstemming brengt de volledige PR op zeventien bestanden. De basis is main 2f6680c0903e8837ed6b91201f8ff3fc7099b2a4; de bestaande PR liep van 59d7cd2395fab476dccb01d8471cf86f85adb957 naar gesynchroniseerde basis 539e460e7f34c912cd9529c07f330b396f93d2f0.

Dit is offline bewijs voor de genoemde controles. Productiepromotie, migration-uitvoering, gedeployde bronpariteit en de eerstvolgende natuurlijke publicatie moeten afzonderlijk worden vastgesteld. Er wordt geen stijging van views, likes of reacties uit deze tests afgeleid.

## CI-afstemming 7 december 2026

De Required-preflight op e870de262ff2c42920d39b2ba8afe0af114b51c4 ontdekte acht verouderde verwachtingen in zes bestaande regressiebestanden. Admission en de lease-replay slaagden. De zes oorspronkelijke tests reproduceerden samen 16 geslaagde en 8 falende tests. De aangepaste tests geven 24 van 24 geslaagde tests, zonder skips; een onafhankelijke uitvoering bevestigt dat resultaat.

Alleen de verwachtingen voor de vervangen gezamenlijke openingsinstructie en ingetrokken niet-ik-observatieroute zijn aangepast. Declaratievolgorde, oorspronkelijke modelaanroepen, council-koppeling, bronwaarheid en publicatiegrenzen blijven getest. De tests voeren de werkelijke pure kanaalsamenstelling en final-truth-validator uit; zowel afwijzing van een externe observatie met toegevoegd ik als acceptatie van een geldige synthetische eigen bron worden gecontroleerd. Runtimecode en SQL blijven byte voor byte gelijk aan de al beoordeelde kandidaat.

De volledige PR omvat nu zeventien bestanden. De eerste elf bestanden zijn aangevuld met zes bestaande regressietests. Supabase Preview bevat aantoonbaar de vier gewijzigde gedeelde modules, de ongewijzigde reviewerindex en de aangepaste SQL-functie. Dit is previewbewijs; de nieuwe commit moet opnieuw de beschermde controles doorlopen en productie-readback blijft vereist.

## Expliciete SQL-uitvoerrechten

De Required-run op d0393516d8ebe1c301c8d4780e409f86543ce1d7 slaagde voor preflight, backend, admission, lease-replay, beide CodeQL-controles en Supabase Preview. De broncontractcontrole wees de nieuwe SECURITY DEFINER-migratie af omdat expliciete intrekking van EXECUTE-rechten ontbrak. Daarom legt dezelfde migratie nu expliciet vast: geen EXECUTE voor PUBLIC, anon of authenticated; wel voor service_role. De functiebody en alle Edge-code blijven ongewijzigd.

Twee onafhankelijke readbacks bevestigen dat preview en productie deze beperkte rechten al hebben; de nieuwe statements behouden dus de bestaande bevoegdheden. De ongewijzigde securitychecker reproduceert de oorspronkelijke fout en accepteert de kandidaat. Er is geen uitzondering of versoepeling van de controle toegevoegd. De scope blijft zeventien bestanden.

Een reeds geregistreerde previewmigratie wordt niet als opnieuw uitgevoerd beschouwd. De exacte functiebody en effectieve rechten zijn afzonderlijk teruggelezen. Nieuwe exact-head Required-controles, de oorspronkelijke beschermde release en productie-readback blijven vereist.
