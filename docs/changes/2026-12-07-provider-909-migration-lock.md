# Canonieke migratielock na beschermde toepassing

De oorspronkelijke migratie `20261207093000_original_verified_learning_observation_replay_v1` uit [PR #6376](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6376) is via de beschermde releaseketen opgenomen in de native migratiehistorie. De beschermde bronrevision is `6308567b2118e87394724668e8ce1b3d9fcfd13a`.

De onafhankelijke observatie van `2026-12-07T10:11:03.245778Z` bevat 909 unieke versie/naam-paren. De volledige inventaris heeft MD5 `f854412414f0ab4edf77132ef0f14b7a`, berekend over oplopende `version:name`-paren met een newline tussen paren en zonder afsluitende newline. Alle 908 eerdere rijen zijn exact en in dezelfde volgorde gelijk aan de gepubliceerde lock, blob `8c495148f684cb3be01c4f954e87cf0f0279170c`; hun inventaris-MD5 blijft `6d871ef7065ff116257dd23cfe022a87`.

De lock behoudt alle eerdere rijen en bestaande metadata, voegt uitsluitend de daadwerkelijk toegepaste identiteit toe en actualiseert `captured_at` naar deze observatie. Alle zeven native SQL-statements komen overeen met de gereviewde bron: quoted bodies zijn exact vergeleken; alleen whitespace en comments buiten strings zijn genormaliseerd. Bron-SHA256: `4b9cb97ca7d184542d64d80e2d22ba06f8952f23bd00004f220bad51994e1895`. De geïnstalleerde functiedefinitie heeft MD5 `f13e7b51942543e82cbe2e6c572ca48c`.

De oorspronkelijke Supabase migration inventory owner actualiseert vier bronbestanden: de canonieke lock, één technische learning, dit wijzigingsdocument en het ontwikkellog. De bestaande drie Brain-replaybestanden en de algemene migratie-integriteitstest toetsen deze bronwijziging. De oorspronkelijke beschermde controles en terminale acceptatie blijven van toepassing. Runtime-effecten en verdere leeruitkomsten houden hun afzonderlijke bewijsvereisten.

[Herstelopdracht #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) · [Oorspronkelijke ONE BRAIN-opdracht #4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198)
