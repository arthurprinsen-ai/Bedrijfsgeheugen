# Onafhankelijke writercontrole en groeimetingen

Deze review onder #4661 behoudt de oorspronkelijke eigenaar, MAIN_SYNC en de gesloten V2-ingang. Beoordeel de vier voorgestelde migraties afzonderlijk op isolatie, rechten, gelijktijdigheid en herstel. De onafhankelijke uitgever, beschermde configuratie en providercontrole ontbreken nog. Houd een onzekere schrijfactie vast voor herstel door de oorspronkelijke eigenaar.

Voor #4198 en #4900 blijven de SERP-planner en de adviesproef in voorbereiding. Controleer de bestaande beoordelaar op controlled_only en verifieer de siteadapter, consent, holdout en echte uitkomsten voordat de oorspronkelijke beheerder een proef activeert. Er is geen budget vrijgegeven.

## 20 december 2026 — prijzen en gecontroleerde proeven

Volgens de door de eigenaar aangeleverde alleen-lezen productieobservatie selecteert intern.bg_experimenten_beoordelen() alle ACTIVE-proeven met meetpunt en onderdeel. De functie vergelijkt basislijn en tijdens zonder holdout. De voorgestelde databasecontrole houdt controlled_only buiten deze selectie en verhindert ook advies, winst, leer-ID en het verwijderen van het label. De bestaande voor/na-beoordelaar blijft voor andere proeven beschikbaar. Een conflicterende bestaande rij stopt de migratie.

De build vervangt de tabknoppen door #saas en #expertise. Alleen de gegenereerde Nederlandse pagina laadt de uitgeschakelde module. De browser kiest geen arm en maakt geen toewijzing. Een toekomstige, apart goedgekeurde koppeling met de eigenaar moet de unieke experiment_key en subject_key teruglezen en exposure en adviesklik idempotent bevestigen. Controleer intrekking, zichtbaarheid en de exacte Calendly-link. De holdout behoudt de oorspronkelijke pagina. Beide groepen moeten de hero zien voor exposure. De klikratio gebruikt alle toegewezen personen als noemer. Bevestigde boekingen, leads en betalingen blijven afzonderlijke uitkomsten. De beschrijvende telling mag geen winnaar, activatie of leerbewijs opleveren.

De lokale regressie replayControlledGuard gebruikt een geïsoleerde PGlite-database met synthetische rijen en de SQL uit deze migratie. De Chromium-controle gebruikte de gegenereerde pagina bij 390 en 1440 pixels breed, beide armen en uitsluitend lokale fixtures. Geen bezoekers of productiegegevens gebruikt.

### Upgrade van een bestaande preview

De SQL in 20261220110000 blijft identiek aan de oorspronkelijke versie uit b04f880f0. De zelfstandige migratie 20261220110200 voegt de controle toe. Controleer na toepassing op public.social_experiments zowel pg_constraint.convalidated voor cro_controlled_proposal_only als pg_trigger.tgenabled voor bg_keep_controlled_scope. Een groen previewresultaat alleen bewijst de aanwezigheid van deze objecten niet.

### Twee afzonderlijke routes onder #4661

BG169 in .github/workflows/unified-brain-delivery.yml hercontroleert de kandidaat, lanes, beveiliging, actuele main, lease en checks vóór de GitHub-squash op exacte head. De oorspronkelijke #6563-head cc09c22cc was CLEAN op a1789bbc3 met nul reviews, nul reviewverzoeken en reviewDecision null. Er was geen openstaande native reviewplicht zichtbaar. CODEOWNERS wijst arthurprinsen-ai aan. De rules-API retourneerde geen aanvullende regels. Volledige branch protection gaf HTTP 403. Hercontroleer de actuele head en vereiste approvals bij elke promotie. Deze observatie is geen vrijstelling.

De aparte handmatige job authorized-patch-handoff draait op beschermd main met writer-patch-approval. GitHub meldde required_reviewers met arthurprinsen-ai en prevent_self_review=false. De uitvoerder mag zichzelf geen toestemming geven. #6563 bevat migraties en workflowcode, die reviewed-union uitsluit van V2. Een patch kan slechts de oorspronkelijke kandidaatbranch via de bestaande lease en exacte CAS bijwerken. Daarna blijven alle BG169-controles nodig.

### Geïnstalleerde App en beschermde overdracht

[Eigenaarsbewijs 7892967623](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4661#issuecomment-7892967623) vermeldt de private App bedrijfsgeheugen-review-4661 (6315754), installatie 195345752 op account 236997948 met alleen repository 1303700955, webhook uit en alleen leesrechten voor metadata, contents, checks en pull_requests. GitHub REST bevestigde bedrijfsgeheugen-review-4661[bot] als Bot 371556927. De volledige installatie moet de externe dienst live bevestigen. De release-app 5916428 en Actions-writer 15368 blijven afzonderlijk.

Alleen een onafhankelijke beheerder beheert de publieke bootstrap REVIEWED_V2_PUBLIC_TRUST voor de beschermde job. Die bevat origin (exacte HTTPS-origin van de beoordelingsdienst), owner en policyKey (publieke Ed25519 SPKI in base64). Beperk beheer tot de beschermde omgeving en configureer geen repository- of organisatiebrede terugval. Er is geen waarde toegevoegd. Het goedgekeurde manifest ontbreekt op main en de padenset is leeg. Beide moeten vooraf afzonderlijk zijn beoordeeld. De gewone PR heeft die patchconfiguratie niet nodig.

De adapter in tools/delivery/reviewed-supervisor.mjs vraagt via /reviewed-v2/ de operaties policy, admission, identity, assessment en provider op. De dienst mag uitsluitend onafhankelijke, reeds verleende besluiten teruggeven. Een verzoek is nooit een goedkeuring. Gebruik bytes en signature voor de originele ondertekende JSON en base64-handtekening. De policy bindt challenge, jobhouder, actor, eigenaar, repository, PR, branch, head, base, main, verplichting en beide bestandshashes. Vereis exacte goedgekeurde paden en afzonderlijke publieke verificatiesleutels voor beleid, toelating, beoordeling en provider. De toelating bindt ook de beleidsdigest en afzonderlijke bewijzen voor securityreview en beschermde goedkeuring.

De App-authenticatie blijft bij de externe dienst. Alleen ondertekende projecties van verse GET-antwoorden worden gebruikt. Controleer /app, installatie, repositoryselectie, bot, PR, reviews, main en de vier exacte checks. Voor elke projectie gelden volledige resultaten, een verse challenge en maximaal 60 seconden geldigheid. Hercontroleer vóór reservering en CAS. Bij ontbrekende dienst, intrekking, afwijkingen of onduidelijke CAS volgt geen automatische herhaling. De host, goedkeuringen en providerexclusiviteit zijn niet live aangetoond.

### Wanneer een menselijke review nodig blijft

Standaard blijft de bestaande menselijke route van de observer gelden. Externe beheerders mogen alleen bij aantoonbaar ontbreken van een menselijke verplichting de velden reviewMode=app, allowAppReview=true en humanRequired=false pinnen voor exact één obligation en manifestSha256. Een kandidaat, workflowinput of ontbrekend veld verleent geen uitzondering. ReviewerId is dan de numerieke botidentiteit van dezelfde onafhankelijke observer-App. Pin reviewKey en reviewKeyDigest (SHA-256 van DER SPKI) apart van de toelatings- en uitgeverssleutels. De externe host levert readAssessment met een ondertekend antwoord op een eenmalige challenge, gebonden aan de volledige scope en maximaal 60 seconden geldig.

De App geeft een los oordeel en kan geen GitHub-review plaatsen. Een vereiste menselijke review uit branch protection, CODEOWNERS, securitybeleid, eigenaarschap of beschermde omgeving blijft verplicht. Alle onafhankelijke controles, handtekeningen, MAIN_SYNC en providerbewijzen blijven nodig. De repositoryclassifier kent een vorm met nul verplichte GitHub-reviews. Dat bewijst geen actuele vrijstelling.

### Serveragent en bewijsketen

De afzonderlijke migratie 20261220120000 levert lege interne tabellen en één voor de bestaande service afgeschermde RPC. De eigenaren moeten vooraf de bestaande controlled_only-proef op /prijzen en de onveranderlijke scope bevestigen. intern.pricing_authority bevat de beleids-, experiment- en deploy-ID, onafhankelijke goedkeurings- en productiebron, geldigheid en het geregistreerde plan. Dat plan bevat evaluation=controlled_only, primaryMetric=advice_click_per_assigned, allocationTreatment=0.5, preregistered=true, requiredPerArm, minimumPerArm, enrollmentStart, enrollmentEnd en horizonMs in milliseconden. Het minimum is ten minste 50 én de vereiste steekproef per arm. Het runtimeaccount mag geen bewijs uitgeven.

De beschermde productiebuild vereist CONTEXT=production, DEPLOY_ID en BG_PRICING_RUNTIME=enabled. Beide bestaande Edge Functions vereisen BG_PRICING_RUNTIME=enabled en BG_PRICING_POLICY voor dezelfde policy_id. De vlag alleen activeert niets. De onafhankelijke eigenaar levert intern.pricing_consent met geverifieerde menselijke deelname, stabiel pseudoniem, geldig toestemmingsbewijs en gekoppelde sessie. Er is geen automatische identiteit uit een tab-ID. Ontbrekende of verlopen koppelingen blokkeren. Bij intrekking meldt de site withdraw en verwijdert de variant. Trek ook de bron in via revoked_at bij intrekking buiten de browser of mislukte bezorging. De browser vernieuwt iedere tien seconden en een antwoord geldt maximaal dertig seconden.

Na een bevestigde pagina-ontvangst gebruikt bg-interactie de bestaande powerhouse_assign_experiment_v1 en leest de vaste arm terug. Ontvangst van een browsermelding is geen onafhankelijke verificatie. De eigenaar moet de bron van zichtbaarheid en vertrouwde klik valideren en verified_ref leveren. Zonder dit bewijs stopt de beoordeling. De server leest uitsluitend afspraken uit de bestaande Calendly-bron en growth_outcomes binnen het venster terug. Geen betaling of omzetclaim. De onafhankelijke bron bevestigt volledigheid via complete_through. bg-experimentcyclus bewaart de beschrijvende uitkomst en leest die in een latere run op een volgende dag terug om het volgende controlepunt te kiezen. De voor/na-beoordelaar kan geen winnaar aanwijzen. Er is geen automatische activering of promotie.

De geïsoleerde replayPricingRuntime in tests/brain-pricing-controlled-only.test.mjs gebruikt een lege PGlite-instantie, de originele toewijzingsfunctie, de nieuwe migratie en de echte Edge-handler met een lokale databaseadapter. De externe bewijsproducenten zijn alleen gesimuleerd. Gebruik hiervoor geen providerverbinding.

### Migratielock

Na lock 20261220101500 volgen 20261220110000 (voorsteldrempel), 20261220110100 (reservering) en 20261220110200 (bewaking). De leerregistratie bevat de oude versies en SHA-256 per bestand vanaf 71dd44301. De lock bleef gelijk. De bestaande preview kan de oude versies al bevatten. Lokaal faalt dubbel toepassen voor elk bestand. Controleer historie en catalogus afzonderlijk vóór verdere uitvoering.
