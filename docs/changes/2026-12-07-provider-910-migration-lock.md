# Canonieke migratielock na een gelijktijdige beschermde toepassing

De oorspronkelijke migratie `20261207110000_linkedin_personal_brief_policy_alignment` uit [PR #6324](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6324) is opgenomen in de native providerhistorie na beschermde merge `190f4bbd42634a074a6dca08733299672e52260c`. De bestaande Git-lock bevatte nog de 909 eerder toegepaste identiteiten. Daardoor kon de oorspronkelijke migratiepoort van de afhankelijke [PR #6380](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6380) de bijgewerkte historische broninventaris niet als volledig verifiëren.

## Exacte inventaris

De onafhankelijke native observatie van `2026-12-07T11:58:00.841056Z` bevat 910 versie/naam-paren met inventaris-MD5 `de3c418a707c8b3f17c81519f25f9ffb`. De berekening gebruikt oplopende `version:name`-paren, gescheiden door een newline zonder afsluitende newline. Een afzonderlijke readback op `2026-12-07T12:05:22.956151Z` bevestigt hetzelfde volledige digest en het ongewijzigde prefix van 909 paren met MD5 `f854412414f0ab4edf77132ef0f14b7a`.

De canonieke lock behoudt alle 909 eerdere rijen en bestaande metadata, voegt uitsluitend de daadwerkelijk toegepaste LinkedIn-identiteit toe en actualiseert `captured_at` naar de oorspronkelijke observatie. Vorige lockblob: `41ba248943ba01aa8101d8732829be7170745910`. De originele SQL-bron heeft Gitblob `bc6c616a65eca3885f4c2eef22117b0e3ca98039` en SHA256 `f7022dac2913bf378e125366b6cdf73d2d2a97ff7409e4f031a5b382cf18b4a9`; de native migratierij bevat drie statements. Dit document legt bronidentiteit en native toegepaste identiteit afzonderlijk vast.

De voorgestelde auditmigratie `20261207120000_original_technical_seo_audit_receipt_v1` is nog niet toegepast en blijft buiten deze lock. Na haar eventuele beschermde toepassing is opnieuw een onafhankelijke native inventarisreadback en oorspronkelijke lockopvolging nodig.

## Bestaande beschermde route

Deze wijziging bevat uitsluitend vier bestanden: de canonieke lock, één technische learning, dit wijzigingsdocument en het ontwikkellog. Er verandert geen SQL, runtimefunctie, autorisatie, previewregel of migratiepoort. De oorspronkelijke gewone SQL-kandidaat blijft verplicht een identieke head- en baselock te gebruiken; daarom wordt deze reeds toegepaste inventariscorrectie eerst afzonderlijk beschermd opgenomen. De afhankelijke kandidaat kan daarna zijn oorspronkelijke branch vanuit de werkelijke nieuwe main bijwerken en zijn eigen exacte-head-controles doorlopen.

De bestaande vier integriteitstestbestanden bevatten samen 17 cases. De drie oorspronkelijke `tests/brain-*.test.mjs`-bestanden vormen de historische replay van de ongewijzigde learningcompiler; de algemene integriteitstest blijft onderdeel van dezelfde broncontrole. Alle controles gebruiken de werkelijke canonieke SQL-inventaris en oorspronkelijke historische afhankelijkheden. De lokale controle bevestigt de native inventaris, het ongewijzigde prefix en het oorspronkelijke evaluatiecontract. De volledige lokale replay is niet uitgevoerd doordat de overdracht van het oorspronkelijke openbare bronarchief een I/O-fout gaf. De oorspronkelijke native CI moet de volledige integriteitssuite en historische replay op de exacte kandidaat uitvoeren voordat promotie is toegestaan. Lokale evaluatie, native CI, beschermde merge en terminale acceptatie behouden elk hun eigen bewijsvereisten. Uitkomst- en leerbewijs voor de betrokken runtimeprocessen blijven afzonderlijk.

[Herstelopdracht #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) · [ONE BRAIN #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
