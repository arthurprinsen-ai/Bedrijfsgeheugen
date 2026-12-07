# Terminale scope voor gecombineerde Supabase-wijzigingen

De bestaande terminale releaseclassifier behandelde een geldige SQL-migratie als onbekende runtime. In een wijziging met zowel Edge-code als SQL werd daardoor de Netlify-route gekozen. De afzonderlijke migration-only route sloeg die combinatie terecht over, omdat zij geen Edge-providerbewijs levert.

De correctie deelt de bestaande strikte migratieherkenning tussen beide helperfuncties. Een exact migratiepad telt nog steeds als runtime, maar niet als onbekende runtime. Daarmee bereikt Edge plus SQL de bestaande Edge-provider- en main-controle. Het workflowbestand blijft ongewijzigd.

| Scope | Bestaand bewijs blijft vereist |
| --- | --- |
| Alleen governance of verificatiecode | Beschermde main bevat de oorspronkelijke merge |
| Exacte SQL plus governance | Native migratieversie en naam, plus de toepasselijke oorspronkelijke terminal guard |
| Edge plus exacte SQL | Native Edge-versie en hash, main-lineage en ongewijzigde Edge-code; daarna onafhankelijke migratie- en duurzame terminale readback |
| Website, ook samen met Supabase | De toepasselijke Supabase-bewijzen plus de bestaande Netlify-productiecontrole |
| Onbekende runtime of ongeldig migratiepad | Geen Supabase-only vrijstelling; de oorspronkelijke fail-closed route blijft gelden |

SQL wordt nooit `non_runtime`. Edge blijft uitgesloten van de migration-only fastpath. De oorspronkelijke workflow leidt later de exacte migratie-identiteiten af en vraagt het bestaande evidence-endpoint om duurzame bevestiging. Dat antwoord moet afzonderlijk aantonen dat de migraties en Edge-providerreadbacks zijn geverifieerd. Vereiste skillprojectie, `FULFILLED`-readback en de bestaande writer-lease blijven voorwaarden voor afsluiting.

## Regressie

De bestaande `tests/brain-terminal-release-authority-scoped-v1.test.mjs` bevat nu een uitvoerbare reproductie met een bestaand canoniek SQL-pad en verder synthetische paden. Zij voert de echte production-shellstap uit met lokale Git- en API-I/O-fixtures. De oorspronkelijke `jq`-predicate voor duurzame afsluiting wordt rechtstreeks uitgevoerd tegen volledige en onvolledige synthetische receipts. Er zijn geen netwerkcalls of providerwrites.

De twaalf bestaande cases waren groen. Na toevoeging van de regressie faalden drie van zeventien cases op de oorspronkelijke helper. Na de correctie slagen alle zeventien, zonder skips. Ongeldige Edge-hashes, ontbrekend providerbewijs, ontbrekende main-lineage, gewijzigde runtimecode, ontbrekend migratiebewijs en ontbrekende duurzame bevestiging blijven blokkeren.

De oorspronkelijke bredere releasecontrole wees daarnaast het aanvankelijke fictieve positieve SQL-pad terecht af. De fixture noemt nu letterlijk de aanwezige `supabase/migrations/20261207093000_original_verified_learning_observation_replay_v1.sql`. De ongewijzigde referentie-integriteitstest is uitgevoerd over alle repositorybestanden onder `tests/` en `scripts/brain/`, met alle 909 echte canonieke SQL-migraties. Beide integriteitscases slagen; samen met de routingregressie zijn dit negentien geslaagde cases zonder skips. Er is geen migratie toegevoegd en de scanner is ongewijzigd.

```sh
node --test tests/brain-terminal-release-authority-scoped-v1.test.mjs tests/supabase-migration-reference-integrity.test.mjs
```

De test gebruikt Node-core, Bash en `jq`, dezelfde shellhulpmiddelen als de bestaande workflow. De vijf gewijzigde bestanden zijn de helper, deze bestaande test, het machineleesbare learning-record en de twee toelichtingen onder `docs/`.

## Status en productieacceptatie

Dit is een kandidaat voor de bestaande beschermde releaseketen. Productieacceptatie vereist een echte uitvoering door de oorspronkelijke terminale eigenaar met onafhankelijke Edge-, SQL-, projectie- en duurzame afsluitbewijzen. Een lokale test of merge verleent geen nieuwe uitvoerbevoegdheid en sluit geen oorspronkelijke verplichting.

Learning: `brain/learning/2026-12-07-terminal-supabase-combined-scope.json`. Parent: [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900); incident: [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198).
