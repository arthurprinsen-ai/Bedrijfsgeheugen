# Onafhankelijke writercontrole en groeimetingen

Deze review onder #4661 behoudt de oorspronkelijke eigenaar, MAIN_SYNC en de gesloten V2-ingang. Beoordeel de drie voorgestelde migraties afzonderlijk op isolatie, rechten, gelijktijdigheid en herstel. De onafhankelijke uitgever, beschermde configuratie en providercontrole ontbreken nog. Houd een onzekere schrijfactie vast voor herstel door de oorspronkelijke eigenaar.

Voor #4198 en #4900 blijven de SERP-planner en de adviesproef in voorbereiding. Controleer de bestaande beoordelaar op controlled_only en verifieer de siteadapter, consent, holdout en echte uitkomsten voordat de oorspronkelijke beheerder een proef activeert. Er is geen budget vrijgegeven.

## 20 december 2026 — prijzen en gecontroleerde proeven

Volgens de door de eigenaar aangeleverde alleen-lezen productieobservatie selecteert intern.bg_experimenten_beoordelen() alle ACTIVE-proeven met meetpunt en onderdeel. De functie vergelijkt basislijn en tijdens zonder holdout. De voorgestelde databasecontrole houdt controlled_only buiten deze selectie en verhindert ook advies, winst, leer-ID en het verwijderen van het label. De bestaande voor/na-beoordelaar blijft voor andere proeven beschikbaar. Een conflicterende bestaande rij stopt de migratie.

De build vervangt de tabknoppen door #saas en #expertise. Alleen de gegenereerde Nederlandse pagina laadt de uitgeschakelde module. De browser kiest geen arm en maakt geen toewijzing. Een toekomstige, apart goedgekeurde koppeling met de eigenaar moet de unieke experiment_key en subject_key teruglezen en exposure en adviesklik idempotent bevestigen. Controleer intrekking, zichtbaarheid en de exacte Calendly-link. De holdout behoudt de oorspronkelijke pagina. Beide groepen moeten de hero zien voor exposure. De klikratio gebruikt alle toegewezen personen als noemer. Bevestigde boekingen, leads en betalingen blijven afzonderlijke uitkomsten. De beschrijvende telling mag geen winnaar, activatie of leerbewijs opleveren.

De lokale regressie replayControlledGuard gebruikt een geïsoleerde PGlite-database met synthetische rijen en de SQL uit deze migratie. De Chromium-controle gebruikte de gegenereerde pagina bij 390 en 1440 pixels breed, beide armen en uitsluitend lokale fixtures. Geen bezoekers of productiegegevens gebruikt.

### Upgrade van een bestaande preview

De SQL in 20261220110000 blijft identiek aan de oorspronkelijke versie uit b04f880f0. De zelfstandige migratie 20261220110200 voegt de controle toe. Controleer na toepassing op public.social_experiments zowel pg_constraint.convalidated voor cro_controlled_proposal_only als pg_trigger.tgenabled voor bg_keep_controlled_scope. Een groen previewresultaat alleen bewijst de aanwezigheid van deze objecten niet.

### Registratie door de eigenaar

Gebruik het sjabloon registration in tools/delivery/reviewed-observer.mjs. Kies een private GitHub App op het account met ID 236997948, uitsluitend voor arthurprinsen-ai/Bedrijfsgeheugen (1303700955). Zet webhooks, events en gebruikersautorisatie uit. Geef alleen leesrechten voor metadata, contents, checks en pull requests. Geen organisatie-, beheer-, schrijf- of bypassrechten.

Pin appId, slug, installationId, writerAppId, writerUserId en reviewerId in de onafhankelijke beschermde policy.observer buiten de kandidaat. De waarnemer verschilt van release-app 5916428, GitHub Actions 15368 en de writer. De menselijke reviewer moet onafhankelijk zijn. Laat de beschermde host githubObserverHost voorzien van afzonderlijk geauthenticeerde appFetch en installationFetch voor die installatie. Houd alle sleutel- en tokenafhandeling buiten de job en de repository. Er is geen registratie of configuratie uitgevoerd.

De ondertekende toelating en de bestaande uitgever moeten dezelfde identiteit en manifestscope bevestigen. Elke live controle leest de open PR, main, de review op de exacte head en de vier actuele Actions-checks. De waarnemer verleent geen toestemming. Ontbrekende pins, onvolledige antwoorden en afwijkingen blokkeren de uitvoering.

### Serveragent en bewijs

bg-experimentcyclus start zonder beschermde eigenaar. Alleen deze eigenaar mag de servermethode enroll aanroepen na onafhankelijke toelating en actuele toestemming. De bestaande RPC krijgt expliciet een vaste 50/50-arm omdat de standaardverdeling 80/20 is. Alleen de drie lees- en ontvangstmethoden horen achter de bestaande browserkoppeling. Houd current, subscribe en bewijs van zichtbaarheid en echte klikken bij de vertrouwde eigenaar. De browser ontvangt geen serviceclient. De productieadapter voor deze bewijzen ontbreekt en de pagina blijft uit.

Controleer beide armen op de vooraf bepaalde steekproef, verdeling, volledig venster en bevestigde bedrijfsuitkomsten. Het adviesklikpercentage telt alle toegewezen deelnemers. Hergebruik vereist een teruggelezen ontvangstbewijs en dezelfde vingerafdruk in de volgende run. Dit levert alleen beschrijvende informatie op. De voor/na-beoordelaar kan geen winnaar aanwijzen voor controlled_only.

### Migratielock

Na lock 20261220101500 volgen 20261220110000 (voorsteldrempel), 20261220110100 (reservering) en 20261220110200 (bewaking). De leerregistratie bevat de oude versies en SHA-256 per bestand vanaf 71dd44301. De lock bleef gelijk. De bestaande preview kan de oude versies al bevatten. Lokaal faalt dubbel toepassen voor elk bestand. Controleer historie en catalogus afzonderlijk vóór verdere uitvoering.
