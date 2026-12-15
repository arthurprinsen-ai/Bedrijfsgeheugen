# LinkedIn-documenten via de bestaande publicatieroute

## Aanleiding

De vastgelegde contentcatalogus noemt carrousels. Op broncommit `8f7ebf3e766e1ce8498b10393930e5b25ce870b5` kan de persoonlijke selectie alleen tekst kiezen en de bedrijfsselectie tekst of een gecontroleerde afbeelding. De oorspronkelijke media- en publicatieketen bevat geen uitvoerbare PDF-route. Daardoor levert de catalogus op zichzelf geen afwisseling op LinkedIn.

De huidige bedrijfsmetingen corrigeren oude `carousel`-labels al aan de hand van de echte publicatie. In het onderzochte venster van 24 november tot en met 7 december 2026 hebben alle dertien recente bedrijfsposts in hun laatste meetsnapshot het bewezen formaat `tekstpost`. Vier recente bijlagecontroles tonen expliciet tekst zonder media. Deze wijziging herschrijft die historie niet als carrousel.

## Wijziging

- De bestaande redacteur kan een brongebonden carrousel kiezen voor het persoonlijke of zakelijke kanaal. Het oorspronkelijke dagbesluit reserveert het formaat; een actief tekstexperiment behoudt zijn eigen zeggenschap.
- Na onafhankelijke goedkeuring van de definitieve tekst maakt de oorspronkelijke publisher een deterministisch PDF-bestand. De pagina's gebruiken uitsluitend de goedgekeurde woorden, met een openingspagina en leesbare alinea's. Persoonlijke kopij houdt de eigen ik-blik; zakelijke kopij begint bij het ondernemersprobleem.
- Het bestand krijgt een onveranderlijke opslaglocatie op basis van zijn SHA256. De bestaande reviewer leest het bestand en de actuele bron zelfstandig terug, reproduceert de bytes en vergelijkt tekst, bron, kanaal, auteur, pagina's, upload en manifest.
- De bestaande issue/consume-RPC's binden een document aan dezelfde onafhankelijke review, exacte tekst en mediahash. Een later gewijzigde bron, ander document, dubbele media, verlopen of hergebruikte capability blijft geblokkeerd.
- De oorspronkelijke Composio-route initialiseert de documentupload, verstuurt de bytes en vereist `AVAILABLE`. Daarna maakt de oorspronkelijke publisher maximaal één post. Een ontbrekende readback wordt nooit aanleiding voor een vervangende publicatie.
- De echte aanbevelingsquery levert de brondag mee. De oorspronkelijke databaseadapter zet een geldige PostgreSQL-datum om naar dezelfde UTC-dag; ontbrekende of ongeldige datums krijgen geen kunstmatige versheid.
- Een permanente kopij- of opmaakfout gaat maximaal één keer terug naar dezelfde oorspronkelijke redacteur, gebonden aan de afgekeurde tekst en dezelfde bronrevisie. Het bestaande dagbesluit maakt die revisie bereikbaar voor de bestaande loop. Een bekende publicatie, verbruikte capability, gewijzigde bron of opgebruikte poging blokkeert herstel; de nieuwe tekst en PDF moeten opnieuw onafhankelijk worden goedgekeurd.
- Dezelfde formaathistorie en meetkoppeling herkennen een carrousel pas wanneer de exacte post de exacte PDF-bijlage teruggeeft. Ontbrekende metingen blijven onbekend en een observatie krijgt geen causaal succeslabel.

Er komt geen tweede publisher, scheduler, model of leerregister. Artikel- en videopublicatie krijgen door deze wijziging geen nieuwe bevoegdheid. De bestaande tekst- en afbeeldingsroute blijft onder dezelfde controles vallen.

## Verificatie en bewijslimiet

De nieuwe pure formaattest is met geldige oorspronkelijke imports op de oude strategy uitgevoerd: twee bestaande negatieve/tekstgevallen slagen en de twee documentpositieven falen. De kandidaat slaagt voor alle vier. Aanvullende uitvoering controleert het bestaande formaatvenster, bronherlezing, onafhankelijke review, image/textcompatibiliteit, capabilitymutatie, concurrency en hervatten na verloren manifest-CAS. De SQL-regressie gebruikt echte PostgreSQL en pgcrypto; de bestaande Required-job moet bovendien zijn eigen PostgreSQL17-replay afronden. De definitieve PDF is werkelijk gerenderd en onafhankelijk geparseerd en op mobiel formaat gecontroleerd. De eerste gerichte gezamenlijke suite slaagt voor 82 van 82 gevallen zonder skips op kandidaat `9f0e1641eb5caefdfa54ccf234c7908fd5cf31b6`; drie gewijzigde TypeScriptruntimes parsen. De echte PostgreSQL/WASM-replay met pgcrypto slaagt voor 13 van 13 gevallen. Een tweede reviewer voert zelfstandig alle 33 runtimegevallen uit, inclusief de werkelijke schedulerinlaat en de begrensde kopijrevisie. Dit lokale databasebewijs vervangt de native PostgreSQL17-controle niet.

De eerste native Required-run bevestigt 65 van 65 documentgevallen in PostgreSQL17, maar vindt vier incompatibele codevormen in bestaande bronlezertests. Dezelfde kandidaat behoudt daarom de oorspronkelijke stale-bronselectie na een extra repairbronfilter en de oorspronkelijke companycommentarycheck na een extra exact-documentveto. Alle vier oorspronkelijke tests blijven ongewijzigd. De herhaling slaagt voor 67 van 67 gevallen: 34 bestaande bronlezers en 33 document-runtimegevallen, waaronder twee nieuwe gedragstegenproeven. Alle native gates moeten op de nieuwe exacte head opnieuw slagen; het oude groene databasebewijs vervangt die nieuwe run niet.

Deze documenten leggen een kandidaatwijziging vast. Exacte native CI, beschermde BG169-promotie, actuele main-/productiebron, SQL/ACL-readback en de oorspronkelijke terminale afhandeling blijven vereist. De eerste natuurlijke PDF-publicatie en een op meetdata toegepaste volgende les zijn nog geen bewezen uitkomst. Views, likes of reacties worden niet gegarandeerd.

## Afzonderlijke meetblokkade

Persoonlijke provider-ACK's zijn aantoonbaar aanwezig, maar een oude obligation-trigger kent de huidige brongebonden persoonlijke zakelijke reflectie nog niet. Een aanpassing mag geen verzonnen historische plaatsingstijd of nieuwe cohort creëren. Die afgebakende bron-/registratiereparatie blijft bij de oorspronkelijke eigenaar; de bestaande postidentiteiten en de eerdere redactionele afwijzing blijven behouden.

## Terugdraaien

Gebruik zo nodig dezelfde beschermde revertroute voor de documentfunctionaliteit. Reeds gemaakte providerposts en uploadbewijzen blijven behouden. Verwijder geen historie en draai geen migratie opnieuw om een status groen te maken.

## Verwijzingen

- [Oorspronkelijke obligation](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
- [Bestaande formaatkeuze](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6351)
- [Bestaande formaattoeschrijving aan metingen](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6352)
- [Eerdere redactionele reparatie](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6324)
- [LinkedIn Documents API](https://learn.microsoft.com/linkedin/marketing/community-management/shares/documents-api?view=li-lms-2026-11)
- [LinkedIn Posts API](https://learn.microsoft.com/linkedin/marketing/community-management/shares/posts-api?view=li-lms-2026-11)
