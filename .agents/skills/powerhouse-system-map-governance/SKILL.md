---
name: powerhouse-system-map-governance
description: Use for every material Powerhouse change that adds, removes, renames, changes ownership of, or changes relationships between skills, agents, intelligence, workflows, connectors, data flows, authorities, charts or control surfaces.
---

# Powerhouse System Map Governance

Fingerprint: `powerhouse|system-map|same-lineage-auto-writeback|v1`.

## Canonical surfaces

- Machine-readable authority: `platform/system-map/canonical-system-map.mjs`
- Human architecture: `docs/powerhouse/POWERHOUSE_SYSTEM_MAP_GOVERNANCE.md`
- Portal projection: `/portal-v2/?page=powerhouse-control-center`
- Human mirror/handbook: the Notion System Map authority already registered in the canonical map.

## Mandatory behavior

Every current and future chat, agent, workflow or autonomous node that makes a material structural Powerhouse change MUST update the System Map in the same delivery lineage.

A material structural change includes at least:
- skill/capability creation, deletion, rename, version or responsibility change;
- agent creation, deletion, ownership, routing, inputs, outputs or authority change;
- intelligence-layer or decision-loop change;
- workflow, scheduler, connector, provider or runtime-authority change;
- data-flow, dependency, relation, topology or control-surface change;
- chart/dashboard/surface addition or removal when it represents canonical Powerhouse topology or intelligence.

## Required writeback

Before terminal status, update as applicable:
1. machine-readable System Map;
2. human architecture/change documentation;
3. relevant skill inventory and ownership/relationship metadata;
4. Brain learning/prevention;
5. append-only development ledger;
6. portal/human projection if topology is shown there.

Then perform a read-after-write and prove the new node/relation is discoverable.

## Fail closed

If the underlying change is complete but the System Map, human documentation or required projection is stale, the state is:
- `SYSTEM_MAP_WRITEBACK_INCOMPLETE` for System Map drift;
- `WRITEBACK_INCOMPLETE` for other missing closure artifacts.

Neither state is terminal green.

## No manual reminder dependency

The user must never need to ask separately to "update skills/documentation/system map". This obligation is inherited automatically from AGENTS.md by all current and future Powerhouse execution nodes.


## Contextual visibility governance

For every material intelligence, prediction, recommendation, benchmark, graph, risk, opportunity or learning capability, the delivery owner must decide whether the capability changes a user decision.

If yes, same-lineage closure MUST include:
1. the relevant Portal V2 contextual projection;
2. a compact visual representation appropriate to that page;
3. evidence/uncertainty state where applicable;
4. regression coverage proving the projection is wired;
5. System Map relationship from capability → portal surface.

A backend-only implementation is non-terminal when the intelligence materially affects user decisions. Do not solve this by creating a generic "AI insights" dumping ground; place the intelligence where it is operationally relevant.


## Canonical website shell is a Powerhouse control surface

Fingerprint: `powerhouse|website-shell|canonical-chrome-geometry|v1`.

The public Bedrijfsgeheugen chrome is a canonical Powerhouse control surface. Its header, navigation, footer and mega-menu geometry belong to one centrally governed shell contract.

Structural website-shell changes must therefore:
- update `platform/system-map/canonical-system-map.mjs`;
- update `docs/sitestandaard.md`;
- preserve sitewide pixel-parity regression coverage;
- avoid route-local geometry forks;
- remain discoverable from Powerhouse Control Center / System Map governance.

The current geometry contract is 1220px desktop shell width, 72px navigation height, 1190px maximum centered “Meer” mega-menu and 850px solutions mega-menu, with mobile gutters centrally defined.


## Daily Compound Learning inheritance

Fingerprint: `powerhouse|daily-compound-learning|all-nodes-inherit|v1`.

This skill inherits the canonical daily compound-learning contract. Every material chat/agent execution must:
- consume bounded shared context and existing learning before acting;
- preserve one canonical outcome/forecast/learning lineage;
- treat only verified observed evidence as outcome truth;
- never convert silence, transport success, synthetic/test events or forecasts into realized outcomes;
- feed verified outcomes into Company Intelligence, Forecast Calibration and Self-Improvement;
- write material learning/prevention back so the next chat or agent changes its next decision;
- remain discoverable through System Map and canonical skill projection.

Canonical runtime: `public.powerhouse_run_daily_compound_learning_v1(date)`.


## Public CMS/i18n topology

Fingerprint: `powerhouse|public-cms-i18n|shared-shell-same-route|v1`.

De System Map moet de publieke website als één control surface modelleren: `canonicalWebsiteChrome` + `publicLocaleAuthority`. Relaties omvatten site-shell → header/footer/megamenu/navigation → localized-route builder → versioned i18n runtime → Netlify production → live browser readback. Elke structurele wijziging aan deze keten vereist dezelfde-lineage System Map writeback.

## Locale persistence relationship

Fingerprint: `website|i18n|persistent-public-navigation|v1`.

The canonical System Map relation for public localization is explicit: selected locale → public link normalizer → same-route locale URL → page navigation → locale-preserving dynamic menu links → Netlify production → browser roundtrip evidence. Any change to public navigation, menu generation or i18n runtime must preserve this relation and update the System Map in the same lineage when the relation changes.


## Portal explanation freshness — 20 October 2026
Fingerprint: `portal-explanation-autosync-20261020-v1`.
The actual Portal V2 explanation surfaces are Powerhouse Control Center / Systeemkaart, Lagen & systemen, Documentatie & learning, Brain-verwerking, and Hoe dit portaal rekent. Their source dependencies include page-shell, page-metrics, page-visuals, runtime-evidence and doorwerking / legacy-parity-engine.
Run `node scripts/brain/portal-explanation-inventory.mjs --write` in the current protected candidate whenever inventories or these sources change, then `--check`. The existing Netlify build regenerates the inventory; Required test and the existing daily self-evolution workflow check it. The existing Growth & Revenue OS assurance (08:00/11:00/14:00/17:00 Europe/Amsterdam) is extended in place to review and safely repair semantic drift in this same lineage. No new scheduler, database, publisher or deployment authority.
Inventory entries are repository source modules, including helper directories/files: they are not deployed-function or successful-run counts. A source fingerprint detects changed dependencies; it does not prove that every explanation is semantically correct. The delivery owner must review changed formulas, ownership, providers and dataflow explanations. Preserve original provider observations; no regenerated timestamp, Notion update, code merge or empty runtime screen proves live execution. Runtime/client acceptance remains under existing #4215.
Prevention: source additions/deletions/changes must fail the check until refreshed; refresh must be idempotent. Protected release and exact production/readback remain required. Unknown evidence stays unknown.

Browser freshness: the live portal served unversioned module imports with Cache-Control max-age=604800. The existing build now versions the entry and local JS import graph (plus styles) using a normalized source-content fingerprint. Real portal source changes invalidate entry/import URLs; repeated builds keep the same fingerprint. This operates only on the built artifact, not a second runtime/store/scheduler. Source checks normalize the generated query marker. Preview/production readback must confirm the fingerprint in entry and imported modules.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.

## Portal pages (2 January 2027)

Before you add or change a portal page, read `docs/brain/portaal-ux-norm.md` and the UX norm in `.agents/skills/portal-living-interface/SKILL.md`. One next step, plain language, no internal codes, fits 390px.
