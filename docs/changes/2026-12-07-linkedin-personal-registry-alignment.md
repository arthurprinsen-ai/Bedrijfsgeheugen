# Persoonlijke LinkedIn-registratie met oorspronkelijke bron en echte publicatietijd

## Aanleiding

De huidige persoonlijke bronregel accepteert een aantoonbaar eigen zakelijke mening of ontwerpkeuze vanuit de ik-persoon. De oorspronkelijke database-trigger kent deze trusted-advisor-bronbranch nog niet. Daardoor kan een bestaande providerbevestiging worden geweigerd met `LINKEDIN_PERSONAL_DISPATCH_BLOCKED`, terwijl de bron zelf aan het huidige contract voldoet. Zes actuele bron-/artifactparen zijn met de ongewijzigde bronfuncties gecontroleerd en slagen. Dat is bronbewijs, geen hernieuwde goedkeuring van de eerder gepubliceerde tekst.

Dit is dezelfde vastgelegde oorzaak als [PR #6165](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6165) onder [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198). Die oorspronkelijke PR is **CLOSED UNMERGED**, met writer-lease **RELEASED** en afsluitreden `OWNER_REQUEST_CLOSED_UNMERGED_20261130`. De oude branch, twee historische main-refreshes, lease en incidenthistorie blijven behouden. De eerdere redactionele reparatie [#6324](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6324) wordt niet opnieuw geopend.

Een tweede deel van dezelfde registratieroute vraagt om juiste tijdsgegevens. De oorspronkelijke publisher en state-RPC konden bij ontbrekende providerpublicatietijd een aanmaak- of controletijd invullen. De social-post-callback kon een geïmporteerde tijd overnemen zonder het oorspronkelijke providerbewijs. Een bestaande tijd kon bovendien bij een gewijzigd post-ID behouden blijven, ook via een tussenliggende FAILED- of BLOCKED-status. Daarmee zou de leeftijd van een post en dus een meetcohort onjuist kunnen worden.

## Wijziging

De bestaande obligation-trigger sluit uitsluitend de ontbrekende trusted-advisor-bronbranch aan. De huidige persoonlijke recommendation moet bij dezelfde dag en hetzelfde kanaal horen en nog een toegestane bronstatus hebben. Bron, artifact, eigen gebruikersherkomst, identiteit, privacy- en researchvelden moeten overeenkomen. De bestaande persoonlijke-life-, observatie- en builderbranches blijven behouden. Dit maakt een zakelijke ik-mening niet tot een privéverhaal of een buildergebeurtenis.

De oorspronkelijke publisher bewaart native `linkedin_readback.publishedAt` als werkelijk ontvangen milliseconden en leidt daar uitsluitend bij geldige invoer `published_at` uit af. Een create-ACK, run-datum, authenticatiecontrole, readbackcontrole of `Date.now()` levert geen publicatietijd. In de bestaande public-page-route kan een datum zonder tijd nog het oorspronkelijke tekst-/dagbewijs dragen, maar zij levert geen exact tijdstip op. Alleen een geldige kalenderdatum mét expliciete tijdzone wordt als `independent_public_published_at` bewaard.

De oorspronkelijke state-RPC, reconciler en social-post-callback gebruiken dezelfde persoonlijke bewijshelper. Deze bindt nieuwe tijd aan de huidige oorspronkelijke decision, het post-ID, de geconfigureerde persoonlijke auteur, de definitieve tekst en de Amsterdamse publicatiedag. Het publieke alternatief blijft onder het volledige bestaande public-page-readbackcontract vallen. Een onbekende tijd blijft `NULL`.

Een al opgeslagen tijd blijft alleen behouden wanneer het bestaande niet-lege externe ID exact hetzelfde blijft. Bij een ander ID is bewijs voor de nieuwe receipt nodig. Deze eis geldt ook bij FAILED, BLOCKED en andere niet-gepubliceerde RPC-staten, zodat een tussenstatus geen tijd van post A naar post B kan meenemen. Het oorspronkelijke no-opgedrag van de social-post-callback bij een ontbrekende inkomende tijd blijft behouden. Deze wijziging reconstrueert of herschrijft geen bestaande historische tijdwaarden.

De migration vervangt vier bestaande functies en voegt twee gerichte bewijshelpers toe. De eigenaar en beperkte EXECUTE-rechten blijven behouden. De oorspronkelijke company- en Instagramtakken, overige status-/IDschrijflogica, finale redactionele controles en no-republishgrenzen worden niet uitgebreid. Er komt geen nieuwe publisher, scheduler of gegevensopslag.

## Verificatie

De echte PostgreSQL/WASM-replay met pgcrypto reproduceert eerst de oorspronkelijke bronafwijzing en tijdsfouten. De definitieve kandidaat slaagt voor **19 van 19** gevallen zonder skips. Een onafhankelijke reviewer voert dezelfde definitieve bestanden opnieuw uit: eveneens **19 van 19**, met GO voor SQL en regressie.

De replay controleert de huidige bronbinding, privacy- en provenanceweigeringen, oorspronkelijke bronbranches, exacte native en publieke tijd, ongeldige invoer, verkeerde auteur/post/tekst, onbekende metrics, callbackidempotentie, ID-wissels en FAILED/BLOCKED-tussenstaten. De oorspronkelijke callback heeft twee daadwerkelijk gelezen definities die alleen in witruimte verschillen. Iedere SQL-token en geciteerde literal is gelijk. Beide exacte voorgangers worden werkelijk getest; een gewijzigde inhoud blijft door de preconditie geblokkeerd.

De afzonderlijke runtime-test voert de echte publisher-, reconcile- en public-page-functies uit met expliciete provider-, account- en source-gate-testdoubles en bestaande attachmenthelpers. Op de bevroren documentpublisher slagen drie gevallen en falen zeven inhoudelijk; op de kandidaat slagen **10 van 10** zonder skips. De gewijzigde TypeScriptruntime parseert. Er zijn geen providerverzoeken of publicaties voor deze tests uitgevoerd. Een onafhankelijke reviewer herhaalt dezelfde runtime-test: eveneens **10 van 10**, met GO voor uitsluitend deze tijdsdelta. De runtime is bevroren; de finale learning-evaluatie blijft een afzonderlijke gate.

Beide persoonlijke regressies staan in één extra stap van de bestaande Required-PostgreSQL17-job. De vier documentregressies blijven geregistreerd. De learningregistratie gebruikt de bestaande runtimecompiler en de uitvoerbare persoonlijke runtime-test voor historische replay en componentcanary; het echte databasebewijs blijft apart verplicht in Required CI.

## Leveringsstatus en bewijslimiet

Author-base: **VERIFIED_PROTECTED_MAIN**, commit `721cd91404bbb838faec22382c5daa84a87190e6`, tree `570dbb0c81af58c0bdc62bc5995b45228a033572`. Broncommit `8f7ebf3e766e1ce8498b10393930e5b25ce870b5` blijft de historische bronobservatie. De twee bestaande doelbestanden zijn op de werkelijke author-base teruggelezen; de zes nieuwe paden zijn daar aantoonbaar afwezig. De vijf code-, workflow- en testbestanden van deze kandidaat blijven exact gelijk aan hun onafhankelijk gecontroleerde freeze.

De afhankelijke [documentreparatie #6385](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6385) is beschermd gemerged als [`99024b6e4711669b1d91d87b063735ed8655150c`](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/99024b6e4711669b1d91d87b063735ed8655150c). De native [Required-run 47843800103](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47843800103) bewijst 67/67 documentgevallen op PostgreSQL17, zonder failures of skips. De oorspronkelijke [productieattestatie 47847553040](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47847553040) slaagt voor 48 functies; de vier relevante Edge-bundels en gewijzigde gedeelde bronbestanden zijn onafhankelijk teruggelezen. Dat documentbewijs vervangt de nog vereiste persoonlijke native tests niet.

De bestaande [source-lockreconciliatie #6386](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6386) is beschermd gemerged als de hierboven genoemde author-base. De geteste head `5683cf80242dcb99098a181b40cd92a10c6641b5` en merge behouden exact tree `570dbb0c81af58c0bdc62bc5995b45228a033572`. De oorspronkelijke [BG169-run 47856031732](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47856031732) is geslaagd. De volledige providerinventaris en canonieke source-lock bevatten dezelfde 912 migratie-identiteiten. Deze afhankelijke wijziging raakt uitsluitend vier lock-/documentatiepaden. De terminale afhandeling van #6385 en #6386 blijft afzonderlijk **PENDING**.


Het lokale persoonlijke databasebewijs komt uit **PGlite 0.6.2 / PostgreSQL 19.0 WASM**, met de echte pgcrypto-extensie. Voor deze persoonlijke kandidaat blijven native PostgreSQL 17, exacte headchecks, Supabase-preview, BG169-promotie, merge, onafhankelijke productiebron-/SQL-/ACL-readback en oorspronkelijke terminale afhandeling open. De nieuwe persoonlijke migratie is niet toegepast. Haar eigen migratiehistorie en source-lockpariteit worden pas na native toepassing aan de echte providerinventaris gekoppeld; de bewezen 912-pariteit van de author-base loopt daarop niet vooruit.

De bestaande incidentfingerprint blijft `powerhouse|linkedin_personal|founder-obligation-gate-rejects-existing-receipt|20261125-v1`; er is geen nieuwe observe-aanroep of extra occurrence. De laatst gelezen registratie is OBSERVED, versie 1, occurrence_count 1, proven_fix NULL. Deze bewijsbundel stelt geen terminal succes of toegepaste bedrijfsles vast.

Een provider-ACK mag als bekende publicatieside-effect worden geregistreerd zonder een tijd te verzinnen. Dat bewijst geen volledige meetdekking. De bestaande metricsregistry weigert ontbrekende of ongeldige publicatietijden; onbekende views, likes en reacties blijven onbekend. Bij ontbrekende native zichtbaarheid of werkelijke tijd blijft die meetuitkomst open. Public-page-tekstbewijs bewijst geen image- of PDF-bijlage.

Er wordt geen oude post opnieuw geplaatst, geen afgekeurde kopij achteraf goedgekeurd en geen historische bron als privéleven of builderverhaal geherlabeld. Natuurlijke registry-/metricreceipts, een aantoonbaar toegepaste volgende les en engagementverbetering zijn nog niet bewezen.

## Terugdraaien en verwijzingen

Een noodzakelijke correctie of revert loopt via dezelfde beschermde oorspronkelijke code- en migratieroute. Bestaande provideridentiteiten, receipts en incidenthistorie blijven behouden; een oude SQL-migratie wordt niet opnieuw afgespeeld om een status groen te maken.

- [Oorspronkelijke opdracht](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
- [Oorspronkelijke gesloten herstel-PR](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6165)
- [Bestaande incidentverwijzing](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6165#issuecomment-7157469081)
- [Eerdere redactionele reparatie](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6324)
