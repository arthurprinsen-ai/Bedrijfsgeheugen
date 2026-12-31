# Agentic AI-architectuurmatrix v1 — 30 december 2026

Status: bronkandidaat; productie, runtime en Notion-synchronisatie niet bewezen. Bestaande control plane, geen nieuwe scheduler, writer, ledger of agentregister. GitHub is de versiebeheerste architectuurbron; Supabase is de runtime- en bewijsbron; Netlify is de provider van de gebruikersweergave; Notion is de menselijke, versiegebonden publicatie van deze definities.

| Concept | Canoniek anker | Bewijsgrens / acceptatie | Eigenaar |
|---|---|---|---|
| Harness | docs/brain/agent-intelligence-control-plane-v1.md; bestaande missie-dispatch en scheduled functions | Trace met missie, actor, toolversie, toestemming, resultaat en native readback; wiring is geen uitvoering | engineering / runtime |
| Memory + state | docs/brain/context-contract.md; ONE BRAIN / bestaande outcome memory | Tenant, doel, versie, bron, bewaartermijn, actuele status; historische state is geen actuele waarheid | data science / runtime |
| Skills | docs/agent-skill-evidence-contract.md; .agents/skills/powerhouse-agent-team/SKILL.md | Per run gepinde loader-receipt met werkelijk toegepaste skill, hash, actor en artefact; aanwezigheid van een skill telt niet | bestaande functionele agent + engineering |
| RAG | docs/brain/context-contract.md | Bronselectie, tenantgrens, tijdstempel, citatie en retrieval-kwaliteit toetsen; hybrid retrieval nog niet bewezen | data science |
| MCP | bestaande geautoriseerde connectorketen | Per tool aantoonbare capability, scopes, schema, foutafhandeling en providerbewijs; kies standaardprotocol alleen met concrete interoperabiliteitswinst | engineering / security |
| Evals | docs/agent-skill-evidence-contract.md; bestaande regression gates | Onafhankelijke evaluator (andere identiteit), gepinde invoer/versie, corpus, uitslag en readback; eigen self-score niet onafhankelijk | engineering / security |
| Orchestration | docs/brain/agent-intelligence-control-plane-v1.md; bestaande Powerhouse/Heartbeat eigenaren | Oorspronkelijke obligation-ID, handoff, idempotency, guard, effect en readback in één lifecycle | oorspronkelijke cyclus-eigenaar |
| Guardrails | AGENTS.md; CI Required / CodeQL, tenant auth, bestaande capability gates | Negatieve tests, menselijke goedkeuring waar vereist, geen provider write zonder bevoegdheid, geen bypass; protect release | security / engineering |
| A2A | bestaande agent-handoffs en mission dispatch | Implementatie pas bij onafhankelijke externe agents met behoefte aan interoperabiliteit, geteste identiteit, taakcontract, fouten en idempotency; protocolconformiteit niet bewezen | engineering / security |

## Eén agentdefinitie, meerdere weergaven
Canonieke identiteit: supabase/migrations/20261215120000_powerhouse_agent_team_registry_v1.sql en 20261216081000_agent_registry_customer_owner_components_v1.sql; security is in 20261226200000_security_sweep_repair_loop_v1.sql. Klantportaal en intern Command Center gebruiken portal-v2/modules/agent-passports.js als leesprojectie van dezelfde bestaande actorinformatie; labels en doelen zijn presentatiemetadata, geen tweede bron van bevoegdheid. De klant krijgt uitsluitend exacte waargenomen identiteiten uit de bestaande geauthenticeerde tenantprojectie als activiteit; geen adminrecord. Dezelfde presentatiemetadata legt alle dertien rollen algemeen uit, ook wanneer voor de betreffende tenant geen activiteit is vastgesteld. Een algemene rolbeschrijving betekent nooit activering, toewijzing of bevoegdheid. Onbekende identiteit is onbekend, geen tweede koppeling. De Nederlandstalige en Engelstalige productpagina gebruiken dezelfde presentatiemetadata voor voorbeelden.

## Klantvriendelijke weergave: Mijn AI-medewerkers
- De bestaande route agentstatus toont Taken, Bronnen, Activiteiten, Resultaten en Rechten in één paspoort, zonder extra route, scheduler, register of API. De algemene verantwoordelijkheden en Nederlandstalige/Engelstalige rollabels liggen in dezelfde bestaande presentatiemodule. De bronprojectie blijft /api/brain-operating-loop, geauthenticeerd per eigen tenant; het interne Command Center blijft admin-only.
- De marketinguitleg wordt afgeleid in de bestaande website-finalizer op /product en /en/product. Gebruik klantgerichte woorden Bedrijfsinzicht, AI-medewerkers, Systeemkoppelingen; technische productnamen blijven intern. De levende activiteit, kosten, rechten en resultaten komen uitsluitend uit toegestane bronprojecties. Onbekende kosten of waarde worden niet als nul of schatting behandeld.
- Mogelijke informatiecategorieën zijn rol-uitleg, waargenomen systemen/herkomst komen alleen uit tenantactiviteiten. Individuele rechten, gekoppelde-systeemstatus, echt gemeten kosten/waarde, onafhankelijke evaluatie, toegepast leerbewijs en uitvoerbare pause/steer blijven onbekend totdat de originele serverautoriteit dit kan staven. Geen schijnbediening, geen eigen state of nieuwe bevoegdheden.
- Notion blijft menselijke versieprojectie; vergelijk exact commit en inhoud, geen tweede handmatige definitie als bron. Automatische pariteit is nog niet aangetoond.

## Bewijs en implementatiebesluit
Per agent moet later de canonieke evidence join op dezelfde tenant, agent/run, skillversie, onafhankelijk evaluator-ID, outcome-ID, native providerreadback en leerbesluit aantoonbaar werken. Tot dan zijn skillgebruik, onafhankelijke evaluatie, waarde en geleerd effect niet bewezen in paspoort; geen nul-euro-uitkomst bij onbekende waarde. Verkregen activiteit is geen bedrijfsresultaat; berekende doelmetric is geen gerealiseerde metric. Voor leren: hypothese, baseline, uitkomst, onafhankelijke evaluatie, goedgekeurde verandering, regressietest, productie-readback en volgende meting. Geen learning zonder bewijs; geen verandering zonder evaluatie; geen deployment zonder regressiebewijs.

## MCP en A2A: besluit v1
Behoud de werkende interne tool- en handoffketen. Geen parallel protocol of nieuwe rechten. MCP pilot alleen als een bestaande integratie minder adapters/onderhoud vraagt en scope, audittrail en appels-met-appels latency/kosten/kwaliteit winnen. A2A pilot alleen bij een externe onafhankelijke agent, met geauthenticeerde task-ID, tenantgrens, expliciete deelbare input, status, resultaat en replaybeveiliging. Anders bestaande contracten behouden. Test op success/failure, toestemming, time-out, duplicate en revoked access; uitkomsten vergelijken met baseline. Geen conformiteitsclaim zonder echte contracttest.

## Notion handboek
Publiceer deze matrix in de bestaande canonieke kennisbank (geen nieuwe parallelle wiki). Bewaar commit-SHA, bronpad, tijd, machine-readable registry versie, per-agent bewijsstatus en link terug naar bron. Na sync: lees Notion opnieuw, vergelijk versie en inhoud; zonder readback blijft status NOT_YET_PROVEN. Dagelijkse actualiteit via bestaande control-plane eigenaar, niet via nieuwe scheduler.

## P0 oorspronkelijke rode cycli: open, geen tweede herstelketen
- Content Loop: ontbrekende handoffs herstellen via bestaande content-orchestrator, #4198/#4439 en bestaande blog-PR #6759; geen dubbele publicatie.
- Daily Compound Learning: oorspronkelijke guard uitzoeken, echt effect/leerbewijs toevoegen.
- Data Spine Watchdog: oorspronkelijke mux-owner lost guard op via native run.
- Full Cycle Proof: oorspronkelijke hourly proof-owner herstelt guard en providerreadback.
- ONE BRAIN: bestaande reconciliation-worker herstelt guard.
- Revenue Flywheel: oorspronkelijke health-owner bewijst exacte forecast/omzetcohort; migratie alleen is geen uitkomst.
- SEO Opportunity Resolver: bestaande resolver-owner via #4198, CRO #4900 waar relevant; echte kans, actie en meting.
- Release: main ce0cf66b343eb30c0dd11b657672a6b4370ed114 en Netlify 0a6cec5cd947e3242cb13b0bed523d0fc63474a2 waren verschillende revisies; productie-authority was succesvol, self-heal skipped. Verifieer de scope en exact providerbewijs; geen directe deploy en geen overschrijving van bestaande open PR's.
