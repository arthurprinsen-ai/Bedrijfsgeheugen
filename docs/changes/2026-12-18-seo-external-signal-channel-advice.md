# SEO-opportunity-agent: blog of post uit Tavily en DataForSEO (18 december 2026)

Hypothese: als de bestaande resolver gedateerde Tavily-signalen naast DataForSEO-vraag legt en per kans kiest tussen blog, LinkedIn-post of paginaupdate, komen er meer onderbouwde onderwerpen bij content terecht en ontstaan er geen dubbele blogs.
Hoofdmetriek: aantal `seo_external_signal_post`- en `seo_first_mover_intent_gap`-aanbevelingen die de orchestrator in 14 dagen oppakt (status `accepted` of `done`).
Reviewdatum: 2027-01-01. Besluit KEEP, ROLLBACK of NO_ACTION_EVIDENCE_INSUFFICIENT; minder dan 30 waarnemingen is geen conclusie.

## Regels
- Blog alleen bij onbezette zoekvraag (volume 20+, CPC 2+), geen eigenaarpagina, geen bestaand blog en een gedateerde, vertrouwde bron.
- Bestaande eigenaarpagina: advies blijft pagina bijwerken (bestaande `seo_money_page_update`-route), nooit een blog.
- Zoekvraag al gedekt of geen gemeten zoekvraag: LinkedIn-bedrijfspost.
- Maximaal één nieuwe aanbeveling per dag uit dit pad; status `suggested`, `no_auto_publish`.
- De orchestrator past zijn bestaande bron-, kwaliteits- en identiteitspoorten toe (`classifyCurrentSource`). Niets wordt hier gepubliceerd.

## Samenwerking
Producer: `powerhouse-seo-opportunity-resolver`. Consumenten: content (orchestrator) pakt de rij op; marketing verspreidt wat gepubliceerd is; data_science_ml leest `external_signal_advice` in de waarneming `seo-opportunity-intelligence`. Open uitkomst blijft `EVIDENCE_DUE` tot er gepubliceerd en gemeten is.

Test: `tests/brain-seo-external-signal-channel-advice-20261218.test.mjs`.
