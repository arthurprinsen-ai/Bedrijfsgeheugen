# 2026-12-07 — oorspronkelijke LinkedIn-documentroute

Status: lokale herstelkandidaat; productie-uitkomst nog te bewijzen.

Parent-Issue: #4198
Related: #6351, #6352, #6324
Obligation-ID: linkedin-document-format-and-learning-20261207
Fingerprint: powerhouse|linkedin|document-format-capability-gap|20261207-v1
Owner: agent-social-delivery-recovery
Original-Producer: powerhouse-content-orchestrator
Original-Reviewer: bg-pre-publish-review
Original-Publisher: powerhouse-social-publisher
Original-Metrics-Owner: bg-social-metrics-sync
Base-SHA: b9f689734bacec1631389892b7bce427f536098a
Delivery-Lane: backend
Candidate-Type: recovery

De catalogus bevatte een carrousel, maar de oorspronkelijke selectie en uitvoering boden geen documentroute. De kandidaat verbindt brongebonden formaatkeuze, definitieve tekst, werkelijk gerenderde PDF, onafhankelijke review, bestaande eenmalige capability, native documentupload en exacte postbijlage. De bestaande kanaal-, dag-, experiment- en dedupegrenzen blijven van kracht.

De huidige companymetrics tellen oude carousel-labels al als tekst wanneer de providerreadback tekst bewijst. De uitbreiding voegt alleen de nieuwe, exact bewezen PDF-bijlage toe aan deze bestaande classificatie. Er is geen nieuwe publicatie uitgevoerd om deze wijziging te demonstreren.

De canonieke failure-observatie is via de bestaande observe-RPC idempotent vastgelegd en teruggelezen: OBSERVED, versie1, occurrence_count1, proven_fixnull; payload-SHA256 b5fe5d4fe91d90df34bffae8ac7ff3d494e7da8ce38261634ce7b9f340747aa5. Bronfout en voorgestelde reparatie zijn daarmee vastgelegd; een werkend productie-effect is nog geen feit.

Verificatie: oorspronkelijke strategy faalt uitsluitend op de twee documentpositieven; kandidaat4/4. Eerste gerichte suite82/82 zonder skips op9f0e1641, syntax3/3, echte PostgreSQL/WASM+pgcrypto13/13, onafhankelijke runtimeherhaling33/33 plus34ongewijzigdebronlezers. De echte datumprojectie en drivernormalisatie zijn getoetst. Een permanente kopij/layoutfout bereikt maximaal eenmaal de oorspronkelijke redacteur via dezelfde schedulerinlaat; bron-, tekst-, capability- en side-effectbewijzen begrenzen de revisie en alle reviews moeten opnieuw slagen. Exacte media-/runtime- en PostgreSQL-regressies plus bestaande image/textgevallen zijn onderdeel van deze delivery. Native Required PostgreSQL17, exacte headchecks, BG169, onafhankelijke productiebron-/ACLcontrole en terminale afhandeling blijven gates. Migratiehistorie wordt pas na native toepassing met de echte providerinventaris gereconcilieerd.

Open oorspronkelijke vervolguitkomsten: eerste natuurlijke providerbewezen carrousel; bruikbare metingen op vergelijkbare postleeftijd; aantoonbaar toegepaste les op een volgende post; persoonlijke broncontract-/registratieafstemming met waarheidsgetrouwe tijdvelden. Geen eigenaar-ACK of engagementverbetering wordt afgeleid uit deze codewijziging.

Learning: brain/learning/2026-12-07-linkedin-document-format-and-learning.json
Human-Documentation: docs/changes/2026-12-07-linkedin-document-format-and-learning.md

Native eerste poging: Required47840611614 bevestigt PostgreSQL17-documentgevallen65/65, maar blokkeert op vier bestaande bronliteralen. Dezelfde PR6385 herstelt alleen de runtime-aansluiting, behoudt alle vier testbestanden en slaagt lokaal67/67 (34 lezers+33documentcases). Een nieuwe exacte native headrun is vereist. Deze historische failure blijft in de bewijsketen.
