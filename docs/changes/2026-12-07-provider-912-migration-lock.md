# Canonieke migratielock na de oorspronkelijke LinkedIn-documentmigratie

De oorspronkelijke migratie `20261207131500_linkedin_document_capability_binding` uit [PR #6385](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6385) is na beschermde merge `99024b6e4711669b1d91d87b063735ed8655150c` werkelijk opgenomen in de native providerhistorie. De Git-lock op deze basis bevat nog de 911 eerdere identiteiten uit [PR #6384](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6384). Deze bronopvolging sluit dezelfde oorspronkelijke `SOURCE_LOCK_DRIFT` aan bij de bestaande inventory-owner en herstelopdracht #4900.

## Volledige native inventaris en immutable prefix

De onafhankelijke observatie van `2026-12-07T14:48:53.421926+00:00` bevat precies 912 unieke, oplopende versie/naam-paren. Alle 912 uitvoerbare migratiebestandsidentiteiten op de beschermde main zijn exact gelijk aan deze volledige providerinventaris. Inventaris-MD5: `3b744736aea5ba479c1f3c35897353a9`; UTF-8 `version:name`-paren, newline-gescheiden zonder afsluitende newline.

De volledige eerste 911 providerobjecten zijn exact gelijk aan alle 911 objecten van de baselock. Hun MD5 blijft `feeac2e0b8896b186480abde547c6c42`. De enige toevoeging is `20261207131500:linkedin_document_capability_binding`. Alle bestaande lockmetadata blijft behouden; alleen deze echte toegepaste identiteit en de werkelijke `captured_at` veranderen ten opzichte van main. Oude lockblob: `f1c4cdc23e6ef2aab1061d2755c35b2e4cd9f084`.

De lock gebruikt de canonieke weergave `2026-12-07T14:48:53.421926Z`. Dit is exact hetzelfde tijdstip als de ruwe providerwaarde met `+00:00`, met alle zes microsecondecijfers `421926` behouden. De oorspronkelijke providersnapshot blijft ongewijzigd: SHA256 `038b433dd0a261ae19119c955443f322ad0d5970f92d0e2ae7177aa9da0eb572`. Er is geen nieuwe observatietijd ingevuld. Vergeleken met de eerste PR-kandidaat verandert in de lock uitsluitend dit UTC-suffix; alle 912 rijobjecten en overige bytes blijven gelijk.

De beschermde SQL-bron heeft Gitblob `448e0f1bb0ab6dd57efbe8142c15062d065f94e4` en SHA256 `908fbc28a84fe614e9b733d6e8186deb74b55dc2ab9c55464556076a523994a9`. De native migratierij bevat negen statements, met JSONB-representatie-MD5 `f90067a3ac7f02f29bc6c025f310b00f`. Deze lockopvolging bewijst de toegepaste versie/naam; de exacte functie-, ACL- en Edge-readbacks blijven afzonderlijke gates van de oorspronkelijke documentrelease.

## Werkelijke controllerfout en begrensde correctie

Op de eerste kandidaat `7ad128598a42dba06db26f68df3404230cf61b1a` waren [Required](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47849485550) en [CodeQL](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47849485232) geslaagd. De daaropvolgende oorspronkelijke [BG169-controller](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47850683829) stopte terecht in de backend-lane: 8.474 tests, 8.466 PASS, 1 FAIL en 7 SKIP. De handoff is overgeslagen en deze run heeft de PR niet gemergd.

De ene fout kwam uit regel 24 van het bestaande `tests/brain-native-841-source-lock-original-consumer-ack-20261113.test.mjs`: `captured_at` moet fractionele UTC-Z gebruiken. De ruwe `+00:00`-notatie voldoet niet aan die oorspronkelijke consumerassertie. De correctie normaliseert alleen de notatie van hetzelfde echte tijdstip. Geen test, helper, workflow of integriteitsregel wordt versoepeld.

Het volledige ongewijzigde 841-testbestand is lokaal uitgevoerd met zijn drie authentieke dependencies op de beschermde basis. De oorspronkelijke 7ad-lock levert 2 PASS/1 FAIL; de canonieke lock levert 3 PASS/0 FAIL, beide zonder skips. De bestaande learning-preventieregel vereist voortaan deze canonieke serialisatie en registreert precies dit bestaande testbestand als vierde historische replayreferentie binnen dezelfde compilerclass.

## Verificatie en bestaande beschermde route

De scope blijft vier bestanden: de canonieke lock, één learning, dit wijzigingsdocument en het ontwikkellog. De oorspronkelijke gewone SQL-kandidaat blijft dezelfde head-lock-equals-base-lock-regel houden. Er verandert geen SQL, runtime, autorisatie, workflow of testbestand.

De eerdere gerichte integriteitsasserties zijn uitgevoerd met de echte GitHub-directoryinventaris en exacte oorspronkelijke bronbytes via een read-only adapter. De assertielichamen zijn ongewijzigd. De main-baselock levert 6 PASS/2 inhoudelijke FAIL; de eerste lock912-kandidaat levert 8 PASS/0 FAIL. De afzonderlijke non-empty-SQL-assertie is lokaal niet uitgevoerd; de oorspronkelijke Required-run op 7ad heeft de native integriteits- en learninggates wel uitgevoerd. Dat eerdere native resultaat geldt uitsluitend voor die eerste head.

De vijf bestaande integriteitstestbestanden tellen nu 20 cases; de vier geldige `tests/brain-*.test.mjs`-referenties vormen 15 historische replaycases van het bestaande `PROVIDER_MIGRATION_HISTORY_DRIFT` / `DELIVERY` / `TEST` / `HISTORICAL_REPLAY`-contract. Exact-head admission, Required, CodeQL, BG169 en de oorspronkelijke terminale readback moeten de gecorrigeerde kandidaat nog accepteren. Lokaal geslaagde assertions bewijzen geen nieuwe native release.

## Oorspronkelijk eigenaarschap en bewijsgrens

`agent-data-quality` behoudt taak `reconcile-native-applied-supabase-migration-lock-before-postmerge-brain-green`. De normale geautoriseerde bronroute blijft dezelfde beschermde source-only [PR #6386](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6386); de oorspronkelijke BG169-controller en terminale owner beheren hun eigen lease. PR #6385 blijft inhoudelijk immutable; de gesloten niet-gemergde PR #6382 wordt niet heropend. Deze voorbereiding schrijft geen nieuwe incidentobservatie.

Provider/source-lockpariteit is geen bewijs van een natuurlijke carrouselpublicatie, meetdekking, hogere views of engagement. De bestaande LinkedIn-keten en oorspronkelijke Brain-consumer behouden hun eigen daadwerkelijk te bewijzen uitkomsten.

[Herstelopdracht #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) · [ONE BRAIN #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
