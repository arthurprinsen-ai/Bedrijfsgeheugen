# Canonieke migratielock na beschermde toepassing

De oorspronkelijke migratie `20261207074500_original_reconciliation_channel_isolation_v1` uit [PR #6372](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6372) is via de beschermde releaseketen opgenomen in de native migratiehistorie. De beschermde bronrevision is `c152271eaa34dfc64958be280288131b67f1f2e9`.

De onafhankelijke observatie van `2026-12-07T08:05:19.465391Z` bevat 908 unieke versie/naam-paren. De volledige inventaris heeft MD5 `6d871ef7065ff116257dd23cfe022a87`, berekend over oplopende `version:name`-paren met een newline tussen paren en zonder afsluitende newline. Alle 907 eerdere identiteiten en bestaande metadata blijven behouden. De lock voegt uitsluitend de daadwerkelijk toegepaste identiteit toe en actualiseert `captured_at` naar deze observatie.

Alle vijf native SQL-statements komen overeen met de gereviewde bron: quoted bodies zijn exact vergeleken; alleen whitespace en comments buiten strings zijn genormaliseerd. Bron-SHA256: `badb92e408750bf8b5bd354fb533334f8fa05cb184ade57866a921fd9071381f`. De geïnstalleerde functiedefinitie heeft MD5 `8b53c3301e9ac56699185e0d1b491e79`.

Deze kandidaat actualiseert de oorspronkelijke lock, technische learning en ontwikkellog via dezelfde bestaande migratie-inventarisowner. De oorspronkelijke beschermde controles en terminale acceptatie blijven van toepassing. Runtime-effecten en verdere uitkomsten houden hun afzonderlijke bewijsvereisten.

[Oorspronkelijke ONE BRAIN-opdracht #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198) · [Herstelopdracht #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900)
