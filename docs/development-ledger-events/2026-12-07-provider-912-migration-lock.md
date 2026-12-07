# Oorspronkelijke providerinventaris: toegepaste LinkedIn-documentmigratie

Datum: 7 december 2026. Status: kandidaat voor de bestaande beschermde bronroute. Owner: original Supabase migration inventory owner / `agent-data-quality`.

Na [beschermde PR #6385](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6385), merge `99024b6e4711669b1d91d87b063735ed8655150c`, bevestigt de native catalogus de toegepaste identiteit `20261207131500:linkedin_document_capability_binding`. De onafhankelijke volledige observatie van `2026-12-07T14:48:53.421926+00:00` bevat 912 unieke paren met MD5 `3b744736aea5ba479c1f3c35897353a9`. Alle 912 executable bestandsidentiteiten zijn daarmee exact gelijk.

Alle 911 eerdere rijobjecten uit [PR #6384](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6384) blijven exact behouden, prefix-MD5 `feeac2e0b8896b186480abde547c6c42`. Alleen de echte documentidentiteit en de native observatietijd worden toegevoegd aan de lock; overige metadata blijft gelijk.

De gerichte replay van oorspronkelijke integriteitsasserties gaat van 6 PASS/2 inhoudelijke FAIL op lock911 naar 8 PASS/0 FAIL op lock912. De volledige non-empty-SQL-case is lokaal niet uitgevoerd; de oorspronkelijke native 17 cases en volledige learningevaluatie blijven verplicht. De learning behoudt de oorspronkelijke compilerclass en uitsluitend bestaande geldige Brain-testreferenties.

Deze vierbestandswijziging verandert geen SQL, runtime, rechten of gates. De oorspronkelijke owner, beschermde BG169-route en terminale consumer blijven verantwoordelijk. De eerdere source-lockopvolging #6384 is FULFILLED/RELEASED; #6382 blijft gesloten zonder merge. Er is geen nieuwe incidentobservatie en geen natuurpublicatie-, meet- of engagementclaim.

[Wijzigingsdocument](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/blob/main/docs/changes/2026-12-07-provider-912-migration-lock.md) · [Herstelopdracht #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) · [ONE BRAIN #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
