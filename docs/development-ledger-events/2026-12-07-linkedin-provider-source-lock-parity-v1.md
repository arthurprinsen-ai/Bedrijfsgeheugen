# 7 december 2026 — LinkedIn provider/source-lockregistratie

- Oorspronkelijke release: [#6324](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6324), merge `190f4bbd42634a074a6dca08733299672e52260c`; [BG169-run](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47813882811).
- Oorspronkelijke incidentlijn: [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198).
- Herstelverplichting: `powerhouse|delivery|linkedin-20261207110000-source-lock-parity|20261207-v1`.
- Geregistreerde taak: `agent-data-quality / reconcile-native-applied-supabase-migration-lock-before-postmerge-brain-green`; daadwerkelijke owner-/consumer-ACK blijft onbewezen.
- Observatie `2026-12-07T12:06:13.578798Z`: native provider 910 exacte identiteiten; bronlock 909; executable inventaris 910. De volledige oude prefix is gelijk; alleen `20261207110000 / linkedin_personal_brief_policy_alignment` ontbreekt in de lock.
- Correctie: één providerbewezen append plus werkelijk observatietijdstip, learning en change-documentatie. Geen SQL, runtime, providerhistorie, terminale #6324-branch of lease gewijzigd.
- Lokale verificatie: acht geselecteerde bestaande assertions van baseline zes PASS/twee FAIL naar kandidaat acht PASS/nul FAIL; vijf negatieve identiteitscanaries afgewezen. Volledige SQL-nonemptycontrole blijft native CI; lokaal geen volledige SQL-export of fictieve bronbestanden.
- Status: tijdelijke source-only kandidaat; beschermde PR, exact-head CI, oorspronkelijke BG169-promotie, main/providerpariteit en echte closure-readback zijn nog niet bewezen voor deze registratiewijziging.
- Preventie: de bestaande bronprojectietaak vergelijkt de volledige providerhistorie na toepassing vóór terminal closure. Deze registratiecorrectie voegt geen nieuwe automatische executor toe.

Volledige technische toelichting: [wijzigingsdocument](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/blob/main/docs/changes/2026-12-07-linkedin-provider-source-lock-parity-v1.md).
