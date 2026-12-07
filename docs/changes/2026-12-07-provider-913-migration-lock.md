# Canonieke migratielock na de oorspronkelijke persoonlijke registratierelease

De oorspronkelijke persoonlijke bron- en tijdmigratie uit [PR #6389](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6389) is na beschermde merge `041ef48aeeb01220c02d59703740a9a8eb5275f0` op 7 december 2026 om 16:49:25 UTC werkelijk toegepast. De oorspronkelijke [BG169-controller](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47870323049) heeft de exacte geteste kandidaat gemergd. De Git-lock op deze basis bevat nog de 912 eerder toegepaste identiteiten uit [PR #6386](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6386). Deze bronopvolging behandelt dezelfde `SOURCE_LOCK_DRIFT` via de bestaande inventory-owner en herstelopdracht #4900.

## Volledige native inventaris en beperkte toevoeging

De echte native observatie van `2026-12-07T16:51:22.516521+00:00` bevat 913 unieke, oplopende versie/naam-paren. De volledige 913 executable bestandsidentiteiten op dezelfde immutable main zijn daar exact gelijk aan. De telling, unieke telling, arraylengte en digest zijn afzonderlijk vergeleken. Inventaris-MD5: `efa9e6d7762f336370ae150209bdebd7`; UTF-8 `version:name`-paren, newline-gescheiden zonder afsluitende newline.

Alle 912 eerdere providerobjecten zijn exact gelijk aan de volledige baselock; prefix-MD5 `3b744736aea5ba479c1f3c35897353a9`. Ook de ruwe bytes van deze historische applied-prefix blijven behouden. De enige toevoeging is `20261207134500:linkedin_personal_registry_source_and_time_alignment`. Overige lockmetadata verandert niet. Oude lockblob: `872cb188f7b0c95922fd7cc68911c8bb4085f2e6`.

De canonieke lock gebruikt `2026-12-07T16:51:22.516521Z`. Dit is hetzelfde echte tijdstip als de ruwe native waarde met `+00:00`; alle zes fractiecijfers `516521` blijven behouden. Er is geen nieuwe kloktijd, afronding of tijdsafleiding gebruikt. De ongewijzigde providersnapshot heeft SHA256 `91f38d2ad16106174e6726fb322552a868a957c7e093df1d626921b38133b17d`. Hiermee wordt de bestaande preventieregel uit 6386 direct toegepast.

De werkelijk toegepaste persoonlijke migratierij bevat 19 statements, JSONB-MD5 `ae74baf178fd44f27e76290d623671f3`. De beschermde bron heeft Gitblob `1e0d411ab1bf7b777f8437a33804fc2d5199d2a1` en SHA256 `eafe4b1f23ac62cc790ceb1b64a499c4aba318dd764c93fa94bb7c6025349f47`. De onafhankelijke oorspronkelijke release-readback bevestigt 19/19 statementinhouden; alleen buitenste whitespace en de afsluitende statementdelimiter worden voor die vergelijking genormaliseerd. De persoonlijke functie-, ACL-, Edge-, registry- en consumerbewijzen blijven afzonderlijke bewijsverplichtingen van hun oorspronkelijke eigenaar.

## Oorspronkelijke controles en route

Dezelfde acht gerichte oorspronkelijke asserties gebruiken echte directoryinventaris en authentieke bronbytes via de bestaande read-only adapter. Assertielichamen zijn ongewijzigd: de baselock 912 geeft 6 PASS/2 inhoudelijke FAIL; de kandidaat913 geeft 8 PASS/0 FAIL. De afzonderlijke non-empty-SQL-assertie is lokaal niet uitgevoerd en blijft verplicht in native CI.

Het volledige ongewijzigde provider-841-testbestand met zijn drie authentieke dependencies geeft 3 PASS/0 FAIL op zowel baseline als kandidaat, zonder skips. De bestaande baseline heeft al UTC-Z; er wordt geen oude 6386-fout aan deze nieuwe kandidaat toegeschreven. De learning behoudt exact dezelfde compilerclass en vier bestaande historical-replayreferenties, inclusief841. De algemene integriteitstest blijft afzonderlijk geregistreerd. De oorspronkelijke native scope blijft de vijf bestaande integriteitsbestanden; de learning gebruikt vier bestaande Brain-testreferenties. Dit zijn verplichte eigen native gates, geen overgenomen groen resultaat van 6386 of 6389.

De scope blijft vier bestanden: lock, learning, dit wijzigingsdocument en ledger-event. De gewone SQL-kandidaat houdt zijn bestaande head-lock-equals-base-lock-regel. Deze source-only opvolging voegt geen SQL, runtime, workflow, testassertie of authoritywijziging toe.

De complete ownercontrole omvat 28 open PR’s en 234 gewijzigde paden, met alle pagina’s gelezen en een stabiele head/base-set na gerichte herlezing van de bewegende 6306. Er zijn geen overlappende kandidaatpaden, geen bestaande lock-owneropvolging in de open metadata en geen ref voor het branchvoorstel. De zes gerelateerde Brainobligations zijn niet actief. Voor daadwerkelijke authoring blijft de verse oorspronkelijke preflight/CAS verplicht.

`agent-data-quality` behoudt taak `reconcile-native-applied-supabase-migration-lock-before-postmerge-brain-green`. Uitsluitend de bestaande BG169-controller en terminale owner beheren hun eigen lease/merge/closure. De gemergde bron-PR #6389 en gesloten eerdere lock-PRs worden niet aangepast of heropend; er is geen nieuwe incidentobservatie.

## Bewijsgrens

Native admission, Required, CodeQL, BG169 en de oorspronkelijke terminale readback moeten de eigen nieuwe lockkandidaat nog accepteren. Source-lockpariteit bewijst op zichzelf geen natuurlijke publicatie, teruggevonden historische publicatietijd, dagelijkse meetdekking of engagementverbetering. Uitkomsten van de persoonlijke release worden uitsluitend via hun eigen echte receipts vastgesteld.

[Herstelopdracht #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) · [ONE BRAIN #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
