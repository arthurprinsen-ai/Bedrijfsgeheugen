# Latere bronobservaties blijven bij de oorspronkelijke learning-eigenaar

Onder [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) en [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198) herstelt deze kandidaat de oorspronkelijke overdracht van authentieke providermetingen naar beschrijvende learning-ontvangstbewijzen.

## Oorzaak

De bestaande effectevaluator kan een application op `VERIFIED` zetten en een bestaand effect bewaren. Dat is een andere stap dan het verwerken van een later gemeten source event. De oorspronkelijke `powerhouse_backfill_social_learning_applications_v1` selecteert voor beschrijvende observaties alleen drie eerdere statussen met een leeg `actual_effect`. Een latere authentieke meting wordt daardoor niet meer verwerkt nadat dezelfde application `VERIFIED` is geworden.

De primaire handoff-consumer verlangt terecht een evaluatie van exact het huidige meetevent. Een oudere evaluatie voldoet daar niet aan. De secundaire auditor bevat daarnaast een eigen blokkade: ook met een passend nieuw ontvangstbewijs accepteert hij uitsluitend een oude `PROVIDER_METRICS_OBSERVED_`-statusprefix.

De oorspronkelijke writerroute is zichtbaar in [social-learning-evaluate](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/blob/6d991c11df58f94a30a7d475153df4a733c047cc/netlify/functions/social-learning-evaluate.mjs), de [bestaande storehelper](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/blob/6d991c11df58f94a30a7d475153df4a733c047cc/netlify/functions/_social-learning-store.mjs) en de [oorspronkelijke storefunctie](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/blob/6d991c11df58f94a30a7d475153df4a733c047cc/supabase/functions/social-learning-store/index.ts). Deze kandidaat verandert die effectwriter niet.

## Wijziging

| Onderdeel | Begrensde wijziging |
|---|---|
| Oorspronkelijke SQL-producer | De drie bestaande statussen blijven een leeg effect vereisen. Alleen `VERIFIED` krijgt daarnaast toegang tot het verwerken van een nieuw, exact gekoppeld beschrijvend meetevent. |
| Oorspronkelijke auditor | `VERIFIED` telt alleen als ontvangen wanneer de nieuwste geldige providerobservatie een exacte beschrijvende evaluatie voor dezelfde tenant, post, application en bron heeft. |
| Primaire handoff-consumer | Ongewijzigd: de actuele meetbron moet exact bij de evaluatie passen. |
| Oorspronkelijke productiecontrole | Vergelijkt naast de entrypoint ook de echte uitgepakte gedeelde analytics-helper, met dezelfde actieve providerversie en bundlehash vóór en na de bestaande download. |

Alle bestaande bron-, organisatie-, provider-, post-, tenant-, role-, tijd- en metricvoorwaarden blijven gelden. De bestaande begrenzing blijft vier observaties per application en twintig geselecteerde observaties per uitvoering, met de oudste eerst. De deterministische evaluation-ID en `ON CONFLICT DO NOTHING` blijven de oorspronkelijke receipts beschermen.

Een geverifieerde application behoudt haar volledige bestaande status en effect. Een `PROVEN` learning blijft ongewijzigd; alleen de bestaande toegestane `TESTING`-geheugenroute kan een nieuw bronbewijs toevoegen zonder baseline, effect, sample size of causaliteitsclaim te vervangen. Het resultaat blijft `DESCRIPTIVE_EXPOSURE_NOT_CAUSAL_LIFT`.

De migratie accepteert alleen de exact gereviewde oorspronkelijke of kandidaatdefinitie, controleert de nieuwe definitie binnen dezelfde transactie en bevestigt expliciet de bestaande service-only uitvoeringsrechten met de oorspronkelijke REVOKE/GRANT-statements. Andere rollen krijgen geen uitvoeringsrecht. Er is geen datamigratie buiten de bestaande functie, geen nieuwe worker, planning, providerrequest of publicatie. Er wordt geen status teruggezet om een gate te laten slagen.

## Productie-identiteit van de gedeelde code

De oorspronkelijke Edge-authority vergeleek alleen de eigen functiemap. Een gelijk gebleven entrypoint kon daardoor een oude sibling onder `_shared` verbergen. De bestaande, gepinde CLI-download levert deze gedeelde bron al terug. De kandidaat vergelijkt voor `bg-social-metrics-sync` zowel de entrypoint als `_shared/linked-company-analytics.mjs` byte voor byte met de beschermde checkout. Dezelfde bestaande read-only providerroute moet direct vóór en na de download dezelfde geldige `ACTIVE`-versie en bundlehash tonen.

Ontbrekende bron, afwijkende bytes of gewijzigde identiteit leveren geen bewijs. Metadata- of authenticatiefouten stoppen de controle. De definitieve receipt wordt pas na de bestaande volledige functionsconvergence opgeslagen en bevat commit, functie, versie, bundlehash en twee relatieve bestandsnamen met digests. De bestaande scopebepaling, Supabase GitHubIntegration als writer, CLI-versie, permissions en publisher blijven behouden.

## Verificatie

De geïsoleerde PostgreSQL-regressie reproduceert eerst dat de oorspronkelijke functie een late receipt mist. De kandidaat moet dezelfde echte functie vervolgens correct uitvoeren. Verboden-update-triggers bewaken de complete `VERIFIED` application, `PROVEN` learning en bestaande evaluatiereceipts. De regressie controleert tevens negatieve bron- en tijdgevallen, de bestaande grenzen, herhaalde uitvoering, de hashguard en service-only uitvoering.

De JavaScript-regressie reproduceert eerst de onterechte `ORIGINAL_APPLICATION_ACK_OVERDUE`. Zij accepteert daarna alleen het nieuwste exacte beschrijvende ontvangstbewijs en weigert ontbrekende, oude, anders gekoppelde of causale receipts en onbekende applicationstatussen. De input, waaronder een effect van nul of een niet-nul effect, blijft ongewijzigd.

```sh
ORIGINAL_LEARNING_REPLAY_TEST_PGLITE_MODULE=/absolute/path/to/pglite/dist/index.js \
  node --test tests/brain-original-verified-learning-observation-replay-20261207.test.mjs \
    tests/brain-windsor-native-learning-provider-repair-20261105.test.mjs \
    tests/brain-original-company-learning-provider-source-20261207.test.mjs
```

De extra authority-regressie voert de echte per-function-vergelijkingsbranch en metadatareader uit. De oude branch accepteerde ten onrechte een oude gedeelde helper met een identieke entrypoint. De kandidaat weigert dat, evenals ontbrekende bron, gewijzigde provideridentiteit, symlinks, ongeldige typen en autorisatieweigering. Positieve fixtures moeten een exacte commitgebonden digestreceipt leveren zonder broncode of credentials.

Een ontbrekende optionele database-runtime maakt de databasecase zichtbaar overgeslagen en levert geen databasebewijs. De vereiste productieacceptatie blijft hieronder afzonderlijk staan.

## Productieacceptatie en terugdraaien

De kandidaat volgt de oorspronkelijke beschermde releaseketen. Controleer onafhankelijk de toegepaste migratie, functiedefinitie, eigenaar en rechten en de oorspronkelijke deployment van de gedeelde auditor. De bestaande begrensde producer moet echte nieuwe receipts op de oorspronkelijke bronnen leveren, terwijl bestaande applications, effecten en receipts onveranderd blijven. Daarna moet de oorspronkelijke primaire consumer exact die bron ontvangen.

Een gemergede kandidaat, workflow-success, oudere evaluatie of beschrijvende meting is op zichzelf geen bewezen consumer-ACK, vervolgexperiment of omzetresultaat. De oorspronkelijke dagelijkse bronketen en Heartbeat blijven de actuele eigen bronnen verwerken.

Rollback gebeurt via een beschermde revert met behoud van reeds vastgelegde beschrijvende receipts. De oorspronkelijke effectbeoordeling blijft eigendom van de bestaande evaluator.
