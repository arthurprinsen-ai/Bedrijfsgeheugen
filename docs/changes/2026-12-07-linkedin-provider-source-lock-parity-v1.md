# LinkedIn-migratie: toegepaste provideridentiteit in de bronlock

De beschermde [LinkedIn-reparatie #6324](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6324) is via [BG169](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47813882811) gemerged als `190f4bbd42634a074a6dca08733299672e52260c`. De oorspronkelijke Supabase-provider heeft daarna `20261207110000 / linkedin_personal_brief_policy_alignment` toegepast. De bronlock op die exacte main bevatte nog 909 identiteiten; de volledige providerreadback bevat 910. Daardoor wijzen twee bestaande bronintegriteitsasserties de lock af.

## Begrensde correctie

Deze wijziging voegt uitsluitend die ene daadwerkelijk toegepaste versie/naam toe aan `supabase/migration-history.lock.json` en zet `captured_at` op het werkelijke database-observatietijdstip `2026-12-07T12:06:13.578798Z`. Alle 909 eerdere identiteiten en overige lockmetadata blijven gelijk. De 910 uitvoerbare SQL-bestandsidentiteiten op de gepinde main zijn exact gelijk aan de volledige providerhistorie.

Er wijzigen geen SQL- of runtimebestanden en er wordt geen migratie opnieuw toegepast. De terminale #6324-branch en zijn lease blijven buiten deze correctie. De oorspronkelijke geregistreerde verantwoordelijkheid is `agent-data-quality`, taak `reconcile-native-applied-supabase-migration-lock-before-postmerge-brain-green`. De broncorrectie loopt via dezelfde bevoegde GitHub-author en beschermde deliveryroute; dit document attesteert geen ontvangen owner- of consumer-ACK.

## Uitgevoerde verificatie

- Volledige onafhankelijke providerreadback: 910 unieke, geordende versie/naam-paren op `2026-12-07T12:06:13.578798Z`.
- Alle 909 oorspronkelijke lockidentiteiten zijn onveranderd; er is precies één append en geen pending-baseline-uitzondering.
- Provider, kandidaatlock en alle 910 uitvoerbare migratiebestandsnamen zijn exact gelijk op versie én naam.
- De oorspronkelijke assertion bodies uit de twee bestaande migratie-integriteitstests zijn met echte broninputs herhaald: baseline zes geslaagd/twee afgekeurd; kandidaat acht geslaagd/nul afgekeurd. Alleen de leesadapter en testcollector zijn lokaal vervangen; de assertions bleven ongewijzigd.
- Vijf negatieve identiteitscanaries zijn afgewezen: historische naam wijzigen, historische rij verwijderen, duplicaat toevoegen, nieuwe naam wijzigen en niet-geobserveerde toekomstige versie toevoegen.
- De bestaande controle op niet-lege inhoud van alle SQL-bestanden is lokaal niet uitgevoerd; deze broncorrectie verandert geen SQL. De volledige oorspronkelijke test blijft verplicht in native CI. Er zijn geen fictieve SQL-bestanden gebruikt.

Geordende provideridentiteiten, SHA-256: `05c89852e16cc5f3e7e909c08a3e6de5a9f1556e09aea0b4e89a36b3c65d729a`. Ongewijzigde 909-prefix, SHA-256: `6f71b35dd20d932a5e0747888fea7372ab1b2f69614f81c74de4ae61bd45a3a5`. Serialisatie voor beide: UTF-8 JSON, gesorteerde objectsleutels, zonder extra spaties.

## Delivery en grenzen

Dit is een source-only herstelkandidaat onder oorspronkelijke [P0 #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198), gekoppeld aan #6324. Exacte PR-headchecks, oorspronkelijke BG169-promotie, onafhankelijke main/providerpariteit en echte terminale overdracht moeten nog volgen. De correctie installeert geen automatische lockwriter en bewijst geen toekomstig automatisch herstel, publicatie of engagementresultaat.

Terugdraaien kan via een beschermde revert wanneer onafhankelijke providercontrole aantoont dat deze bronregistratie onjuist is. Reeds toegepaste SQL wordt daardoor niet ongedaan gemaakt of opnieuw uitgevoerd.
