# Oorspronkelijke technische SEO-audit krijgt duurzame bronontvangst

Deze kandidaat onder [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) en [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198) verbindt de bestaande canonical-auditworkflow met de oorspronkelijke dagelijkse bronketen. De oorspronkelijke SEO Order Engine / BG169 blijft eigenaar. De correctie van de auditidentiteit onder [#6375](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6375) is een expliciete voorwaarde voor productieacceptatie.

## Oorzaak

De canonical-auditworkflow leverde workflowresultaten en browserbewijs, maar registreerde geen authentieke duurzame observatie voor de bestaande dagelijkse bron `technical_seo_audit`. De oorspronkelijke archivefunctie projecteerde resolvergezondheid en bleef daarom terecht melden dat onafhankelijk technisch auditbewijs ontbrak.

De bestaande generieke observation-RPC voegt bij een herhaalde dedupe-key JSON samen. Voor een oorspronkelijke audit moeten dezelfde bronfeiten onveranderlijk herhaalbaar zijn. Een andere artifact, rapportdigest, observatietijd of uitkomst onder dezelfde auditidentiteit hoort een conflict te geven.

## Oorspronkelijke prijs-CTA na de commerciële build

De oorspronkelijke commerciële prijsrenderer draait na de eerdere SEO-verrijking en validatie. Zij vervangt het `main`-element van de prijspagina. Daardoor verdwijnt de eerder aanwezige expliciete conversiemarkering van de primaire Frisse Blik-CTA. De bestaande revenue-linkrenderer zet daarna dezelfde CTA uit de oorspronkelijke registry terug, maar liet de marker weg. De live SEO-audit keurt het uiteindelijke HTML daardoor terecht af.

De begrensde correctie voegt `data-bg-conversion="frisse-blik"` toe aan uitsluitend de bestaande, door de registry gebonden CTA van de Nederlandse prijspagina naar de bestaande Frisse Blik-route. De URL, zichtbare tekst en andere commerciële acties blijven gelijk. De finalizer, registry, tracker, stijlen en auditdrempels worden niet gewijzigd.

Drie regressiecases voeren de echte commerciële renderer, revenue-renderer, oorspronkelijke live audit en finalizer uit op geïsoleerde synthetische HTML. Zij bewijzen de uiteindelijke marker, herhaalbaarheid en behoud van overige acties, andere pagina's en de Engelse variant. De oorspronkelijke renderer reproduceert twee failures en één geslaagde trackercase; de correctie geeft drie geslaagde cases.

De derde case voert ook het werkelijk gegenereerde originele trackerscript uit. Met toestemming leidt de bestaande href-inferentie tot dezelfde events als de expliciete marker. Zonder toestemming of bij de bestaande automatiseringsdetectie blijven events onderdrukt. De ontbrekende expliciete marker bewijst dus een audit-/buildcontractfout; zij onderbouwt geen claim over verloren klikken of gemiste omzet.

## Oorspronkelijke producer en bevoegdheid

De bestaande canonical-workflow krijgt een eigen receiptjob na de oorspronkelijke productieaudit. Alleen die job krijgt de benodigde beperkte OIDC- en artifactleesrechten. Zij stuurt de exacte oorspronkelijke artifact-ZIP naar een aparte actie in de al bestaande `growth-datahub-ingest`.

De actie verifieert de echte RS256-signature tegen GitHubs vaste JWKS en controleert issuer, eigen audience, immutable repository-identiteit, oorspronkelijke workflow, main-ref, toegestaan event, volledige SHA en run/poging. De ingest haalt de exacte native artifact- en jobmetadata onafhankelijk op via vaste GitHub-routes. Een nog lopende, verkeerd gekoppelde of onbekende job kan geen vertrouwde ontvangst opleveren.

De begrensde ZIP-parser controleert de native ZIP-digest en grootte, het ene exacte rapportpad, de centrale en lokale headers, compressiemethode, werkelijke decompressiegrootte en CRC. De rapportdigest blijft afzonderlijk van de ZIP-digest. SDK- en originreads weigeren redirects en hebben vaste responsgrenzen. De bestaande legacy-acties behouden hun oorspronkelijke service-tokenautorisatie.

De bestaande ingestfunctie wordt met haar bestaande JWT-instelling en eigen entrypoint opgenomen in de oorspronkelijke functiesconfiguratie, zodat de beschermde productie-authority haar bronpariteit kan bewijzen. De nieuwe actie verlangt haar eigen OIDC-contract; een gedeelde legacy-tokenroute verleent die auditbevoegdheid niet.

## Bewijs en bronkwaliteit

Een positieve ontvangst vereist een native afgeronde, geslaagde auditjob met alle vereiste succesvolle stappen. Het echte rapport moet volledige route- en viewportdekking aantonen, zonder ontbrekende of dubbele observaties, browserfailures of technische ERROR-findings. Waarschuwingen en notices blijven zichtbaar.

`source_sha` identificeert de daadwerkelijke checkercheckout. `release_sha` identificeert de werkelijk waargenomen websiteproductie. De oorspronkelijke runtime-applicability-controle blijft gelden wanneer die twee verschillen. Positieve acceptatie vereist daarnaast dezelfde geldige productiecommit en deploy-identiteit vóór en na de scan en bij de onafhankelijke vaste origin-readback.

| Authentieke bron | Duurzame kwaliteit |
| --- | --- |
| Volledige geslaagde audit met stabiele productie-identiteit | `INDEPENDENT_TECHNICAL_AUDIT_PROVEN` |
| Afgeronde audit met echte fouten, gedeeltelijke dekking of onvoldoende productie-identiteit | `MISSING_PASSING_TECHNICAL_AUDIT_PROOF` |
| Afgeronde oorspronkelijke audit waarvan de volledige native artifactlijst het ontbrekende rapport bewijst | `MISSING_PASSING_TECHNICAL_AUDIT_PROOF`, met `MISSING_REPORT` |
| Geen authentieke audit voor de brondag | `MISSING_INDEPENDENT_TECHNICAL_AUDIT_PROOF` |

Een ontbrekend rapport wordt als `null` bewaard. Onbekende meetwaarden blijven eveneens `null`. De timestamp komt uit de echte afronding van de oorspronkelijke auditjob. De ontvangst voegt geen nieuwe verificatietijd of JWT-tijd aan de onveranderlijke bronfeiten toe.

## Bestaande duurzame writer en dagelijkse overdracht

Eén canonieke migratie registreert de oorspronkelijke technische auditbron zonder een bestaande afwijkende eigenaar te overschrijven. De registratie maakt geen tweede algemene full-cycle-verplichting; de al bestaande dagelijkse technische qualitygate blijft leidend.

De migratie gebruikt versie `20261207120000`. De oorspronkelijke kandidaatversie raakte vóór promotie bezet door een andere beschermde migratie. Daarom zijn alleen de bestandsnaam en bijbehorende testreferentie aangepast; de SQL-inhoud blijft identiek. De huidige beschermde basis is [4ea783a74edcc660ca1f01f9b7923b280b802402](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/4ea783a74edcc660ca1f01f9b7923b280b802402).

Alleen de technische branch van de bestaande observation-RPC krijgt vaste bronbinding, gereserveerde dedupe-namespace en onveranderlijke conflictregels. De unieke key beslecht gelijktijdige inserties. Een exact gelijk bewijs retourneert dezelfde rij zonder `UPDATE`; afwijkende feiten geven een conflict. De generieke branch kan de technische namespace niet aanmaken of samenvoegen. Andere bronnen behouden hun oorspronkelijke mergegedrag.

De oorspronkelijke functiehandtekening, eigenaar, search path, RLS en service-only bevoegdheid blijven behouden. De bestaande RPC-rechten staan ook expliciet in de migratie. Exacte definitieguards beschermen de gereviewde bron en de idempotente herhaling.

De dagelijkse archive wijzigt uitsluitend haar bestaande `technical_seo_audit`-branch. Zij kiest eerst de nieuwste authentieke bron binnen de echte Europe/Amsterdam-brondag, inclusief rode audits. Daarna bepaalt zij de kwaliteit. Bij gelijke native afrondingstijd worden run- en pogingnummers numeriek vergeleken. Een oudere groene audit kan daardoor een nieuwere mislukte audit niet verbergen.

Alle bestaande bronkeys, de afzonderlijke derived SEO-bron, cardinaliteitscontrole, manifestvorming, onveranderlijke obligationidentiteit en regels voor latere bronrevisies blijven behouden. De oorspronkelijke consumer en Heartbeat blijven byte voor byte gelijk. Zij verwerken zelf de nieuwe exacte bronrevisie en leveren hun eigen ACK; bronontvangst sluit geen experiment of delivery-verplichting.

## Verificatie en verplichte evaluatie

De learning is `security_sensitive=true`. De oorspronkelijke compiler moet daarom `CI_SECURITY_GATE` kiezen en alle drie modi verlangen: `HISTORICAL_REPLAY`, `SHADOW` en `CANARY`. Elke modus verwijst naar de echte handlerregressie, de echte PostgreSQL-regressie, de drie prijsbuild-/auditcases en beide ongewijzigde oorspronkelijke workflowregressies. De 45 feature-resultaten worden aangevuld met 22 oorspronkelijke identity-/artifactcases en twee bootstrapcases: samen 69 geregistreerde testresultaten per modus.

De handlerregressie bevat 23 cases. Zij voert de werkelijke handler, cryptografische verificatie, ZIP-parser en workflow-shellstappen uit. Alleen externe netwerk- en SDK-grenzen krijgen synthetische fixtures. De eerste positieve handlercase wees de oorspronkelijke ontbrekende route aantoonbaar af. Verkeerde autoriteit, gewijzigde artifactinhoud, decompressiebommen, native metadatafouten en afwijkende duurzame readback blijven blokkeren.

De PostgreSQL-run bevat 19 geregistreerde testresultaten. De oorspronkelijke publieke migratielagen reconstrueren de native functie-identiteiten in een lege database. De kandidaat wordt daadwerkelijk uitgevoerd tegen die baseline. De tests controleren rollen, onveranderlijke replay en conflicten, generieke bronsemantiek, behoud van de bestaande bronset, de echte oorspronkelijke consumer op opeenvolgende revisies en de Amsterdamse zomertijdgrens. Een synthetische trigger maakt ongeoorloofde wijziging van de oorspronkelijke obligationidentiteit direct zichtbaar.

De gelijke-tijdregressie reproduceerde eerst dat tekstsortering run `9` boven `10` koos. De begrensde numerieke sortering laat de nieuwere mislukte poging correct winnen. De databasecontrole verlangt expliciet PostgreSQL 17. De lokale uitvoering is gecontroleerd op PostgreSQL 17.5; een 16.4-engine werd door die controle afgewezen.

De bestaande Required-job met PostgreSQL 17 krijgt één extra testaanroep. De oorspronkelijke Required-preflight, protected admission en skillprojection beschikken via de beschermde voorwaarderelease [#6379](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6379) al over dezelfde lokale PostgreSQL-hoofdversie in hun bestaande job. Alleen de betreffende test- of evaluatiestap ontvangt `ORIGINAL_TECHNICAL_AUDIT_TEST_DATABASE_URL`. De nieuwe adapter accepteert uitsluitend de lokale testservice en maakt per run een eigen lege database. Geselecteerde evaluatiemodi falen wanneer de database ontbreekt.

Een expliciete lokale PGlite 0.3.14-module met geverifieerde PostgreSQL 17.5 kan dezelfde SQL-regressie uitvoeren. PGlite gebruikt één backend; de native `psql`-adapter oefent de gelijktijdige requests via onafhankelijke PostgreSQL-sessies. De oorspronkelijke native CI moet die adapter nog afzonderlijk bewijzen.

```sh
ORIGINAL_TECHNICAL_SEO_AUDIT_TEST_PGLITE_MODULE=/absolute/path/to/verified-postgres17-pglite/dist/index.js \
POWERHOUSE_LEARNING_EVAL_MODE=CANARY \
  node --test tests/brain-original-technical-seo-audit-receipt-v1.test.mjs \
    tests/brain-original-technical-seo-audit-receipt-20261207.test.mjs \
    tests/brain-pricing-primary-cta-production-20261207.test.mjs \
    tests/brain-canonical-seo-proof-identity-20261207.test.mjs \
    tests/brain-website-readback-parser-install-20261130.test.mjs
```

De twaalf gewijzigde kandidaatbestanden bestaan uit de oorspronkelijke auditworkflow, ingestentrypoint, functiesconfiguratie, één migratie, drie regressies, de bestaande Required-workflow, de oorspronkelijke revenue-linkrenderer en deze drie metadata- en documentatiebestanden. Historische migratiebestanden dienen alleen als ongewijzigde testdependencies. Hygiene en skillprojection zijn gelijk aan de beschermde basis. De lokale testservices uit [#6379](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6379) zijn beschermd geland op [20b393d8dc9033cc8d0eda05b39a4ddc85a278dc](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/20b393d8dc9033cc8d0eda05b39a4ddc85a278dc), zodat ook de oorspronkelijke main-gebaseerde promotieworkflow de verplichte evaluaties kan uitvoeren.

## Productieacceptatie

Dit blijft een kandidaat voor de oorspronkelijke beschermde releaseketen. De identiteitscorrectie en testservicevoorwaarde zijn beschermd gemerged. Vereist blijven de toegepaste migratie en rechten, stabiele actieve ingestversie met volledige bronpariteit, de echte websitebuild en de gedeployde oorspronkelijke prijs-CTA, een verse oorspronkelijke productieaudit na een stabiele websiterelease, de exacte duurzame observation en daarna de oorspronkelijke archive-, consumer- en Heartbeat-ontvangst.

Lokale `CANARY` betekent hier geïsoleerde evaluatie van synthetische bronnen. De tests verzenden geen providerpublicatie en leveren geen echte productieaudit of downstream-ACK. Een learning die lokaal evaluatiegeschikt is, bewijst ook geen SEO-verkeerswinst, conversielift of omzet. Echte browser- en auditfouten blijven als rode bronfeiten zichtbaar.

Machineleesbare preventieregel: `brain/learning/2026-12-07-original-technical-seo-audit-receipt.json`.

### Behoud van de oorspronkelijke workflowcontracten

De volledige beschermde backendcontrole vond twee bestaande contractfouten die buiten de beperkte Required-backendlijst en de eerste drie learningreferenties vielen. De artifactstap begint weer met haar oorspronkelijke `name`, gevolgd door hetzelfde `id`; alle artifactvelden blijven gelijk. De nieuwe receiptjob gebruikt de bestaande checkout en oorspronkelijke `npm install --ignore-scripts --prefer-offline --no-audit --no-fund --loglevel=error` na Node24. De ontvangstcode, OIDC-rechten en bewijscontroles blijven bytegelijk.

De exacte twee oorspronkelijke assertions zijn eerst op de vorige workflow gereproduceerd. De volledige twee ongewijzigde regressiebestanden slagen op de correctie met 24 resultaten en nul skips. Beide bestanden staan nu expliciet in iedere verplichte learningmodus: `tests/brain-canonical-seo-proof-identity-20261207.test.mjs` en `tests/brain-website-readback-parser-install-20261130.test.mjs`. De tests worden niet versoepeld en veranderen niet mee met deze kandidaat.
