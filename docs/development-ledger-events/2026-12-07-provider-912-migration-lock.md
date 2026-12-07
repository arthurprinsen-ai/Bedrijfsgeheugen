# Oorspronkelijke providerinventaris: toegepaste LinkedIn-documentmigratie

Datum: 7 december 2026. Status: gecorrigeerde kandidaat in dezelfde beschermde bronroute, nieuwe exacte-head gates nog open. Owner: original Supabase migration inventory owner / `agent-data-quality`.

Na [beschermde PR #6385](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6385), merge `99024b6e4711669b1d91d87b063735ed8655150c`, bevestigt de native catalogus de toegepaste identiteit `20261207131500:linkedin_document_capability_binding`. De onafhankelijke volledige observatie van `2026-12-07T14:48:53.421926+00:00` bevat 912 unieke paren met MD5 `3b744736aea5ba479c1f3c35897353a9`. Alle 912 executable bestandsidentiteiten zijn daarmee exact gelijk.

Alle 911 eerdere rijobjecten uit [PR #6384](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6384) blijven exact behouden, prefix-MD5 `feeac2e0b8896b186480abde547c6c42`. De lock bevat één werkelijk toegepaste toevoeging en de canonieke observatietijd `2026-12-07T14:48:53.421926Z`. De ruwe providerwaarde met `+00:00` blijft in de oorspronkelijke snapshot bewaard. Het tijdstip en alle zes microsecondecijfers zijn gelijk; geen nieuwe kloktijd vervangt de observatie.

De oorspronkelijke gerichte replay ging van 6 PASS/2 inhoudelijke FAIL op lock911 naar 8 PASS/0 FAIL op lock912. Required en CodeQL op de eerste head `7ad128598a42dba06db26f68df3404230cf61b1a` slaagden. De daaropvolgende [BG169-run](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47850683829) faalde echter terecht: 8.474 cases, 8.466 PASS, 1 FAIL en 7 SKIP. De ene fout was de bestaande provider-841-assertie voor fractionele UTC-Z; de handoff bleef overgeslagen.

De beperkte correctie in dezelfde [PR #6386](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6386) verandert in de lock uitsluitend `+00:00` naar `Z`. De volledige oorspronkelijke 841-test met authentieke dependencies geeft vóór die correctie 2 PASS/1 FAIL en erna 3 PASS/0 FAIL, zonder skips. De learning behoudt dezelfde compilerclass en voegt uitsluitend deze bestaande Brain-test toe: vier historische referenties/15 cases; inclusief de algemene integriteitstest vijf bestanden/20 cases. Nieuwe exacte-head Required-, CodeQL-, BG169- en terminale bewijzen blijven vereist.

Deze vierbestandswijziging verandert geen SQL, runtime, rechten, testbestand of gate. De oorspronkelijke owner, beschermde BG169-route en terminale consumer blijven verantwoordelijk. De eerdere source-lockopvolging #6384 is FULFILLED/RELEASED; #6382 blijft gesloten zonder merge. Er is geen nieuwe incidentobservatie en geen natuurpublicatie-, meet- of engagementclaim.

[Wijzigingsdocument](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/blob/main/docs/changes/2026-12-07-provider-912-migration-lock.md) · [Herstelopdracht #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) · [ONE BRAIN #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
