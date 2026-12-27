---
name: powerhouse-green-assurance
description: Use for end-to-end Powerhouse health assurance, red/amber recovery, evidence freshness, provider failover, content-loop closure, and truthful green-state verification.
---

# Powerhouse Green Assurance

Fingerprint: `powerhouse|green-assurance|truthful-closed-loop|v1`.

## Doel

Maak Powerhouse niet cosmetisch groen. Herstel de onderliggende loop totdat actuele externe evidence bewijst dat de vereiste capability werkelijk werkt.

## Canonieke regel

`signal -> decision -> action -> evidence -> outcome -> measurement -> learning -> guard`

Een status mag alleen GREEN/LIVE_BEWEZEN worden wanneer de relevante keten aantoonbaar gesloten is. Een succesvolle trigger, workflow, API-call, commit, provider-ACK of deploy is op zichzelf nooit voldoende.

## Verplichte assurance-loop

1. Lees actuele runtime health, terminal control-plane health, evidence-source coverage en open obligations.
2. Herstel stale/missing required evidence met echte readback; nooit met gesynthetiseerde success-evidence.
3. Onderscheid provider-capability van één leverancier. Een niet-essentiële provider mag geen single point of failure voor de hele Brain zijn wanneer een governance-goedgekeurde provider-neutrale route bestaat.
4. Retired/legacy tooling mag telemetry leveren maar nooit de actuele groene gate blokkeren.
5. Herstel structurele lineage-gaten in de bestaande forecast/action/outcome/learning lineage; maak geen parallelle waarheid.
6. Sluit content/publication obligations via de canonieke identities en duplicate-gates. Een reeds gepubliceerde provider-side-effect met `republish_forbidden` wordt nooit opnieuw gepubliceerd.
7. Instagram blijft Mira-only en vereist exact media proof plus start/middle/end continuity evidence voordat publicatie groen wordt.
8. Alleen actuele read-after-write/readback mag een rode of oranje status promoveren.
9. Schrijf iedere materiële assurance-fix terug naar Brain learning, ledger/docs, relevante skills/agent-contracts en System Map.
10. Herbereken daarna de centrale health; meld groen alleen wanneer de onderliggende bronnen en obligations groen zijn.

## Truth boundaries

- `unknown != green`
- `stale != green`
- `provider ACK != external outcome`
- `technical success != business outcome`
- `optional provider failure != whole-brain failure`
- `legacy telemetry != required authority`
- `generated asset != published/read-back asset`
- `published once + readback-limited != permission to republish`

## Provider-neutral intelligence

External intelligence is governed as a capability, not as a single-vendor dependency. Provider-specific health remains visible, but the whole Brain is blocked only when the required provider-neutral capability has no fresh approved source.

## User-facing gedrag

Geen interne PR/SHA/queue/blocker-detail als eindhandoff. De node blijft eigenaar tot:
- `LIVE_BEWEZEN`, of
- `ROLLED_BACK_GREEN`, of
- een echte `BLOCKED_HARD_BOUNDARY` die menselijke/provider-autorisatie vereist.

## Canonieke verwijzingen

- `config/powerhouse-truth-status-contract.json`
- `brain/policies/powerhouse-agent-continuity-v1.json`
- `platform/system-map/canonical-system-map.mjs`
- `.agents/skills/powerhouse-continuity/SKILL.md`
- `public.powerhouse_one_brain_runtime_health_v1`
- `public.powerhouse_terminal_control_plane_health_v1`
- `public.powerhouse_evidence_operating_health_v3`
- `public.powerhouse_evidence_source_coverage_v1`

## Permanente learning 2026-09-29

De assurance-run bewees dat een systeem tegelijk volledig bedraad kan zijn en toch niet groen: 32/32 intelligence-lagen en 18/18 required jobs waren actief terwijl content/evidence/lineage nog rood waren. De juiste herstelstrategie is daarom evidence-first, provider-neutral en fail-closed, niet dashboard-first.


## Final build integrity ordering

Fingerprint: `pricing|final-normalizer|post-restore-runtime-strip|2026-09-29-v1`.

Voor publieke surfaces met post-build feature restoration geldt:
- destructieve/globale UI-normalisatie draait vóór feature-integrity restore;
- feature-integrity restore draait vóór i18n/localized-route projection;
- een verifier volgt de actuele canonieke UI-authority, niet een historische selector;
- exacte deploy zonder functionele browser-readback blijft non-green.

Specifiek voor pricing:
`normaliseer-site-ui → pricing restore → Bedrijfslek restore → apply-i18n → localized routes`.

De productie-gate moet lifecycle, plan, billing en NL→EN→NL daadwerkelijk bedienen.


## Same-route locale authority

Fingerprint: `i18n|mobile-switcher|same-route-authority|2026-09-29-v1`.

Voor publieke NL/EN-switching geldt permanent: taal wisselen verandert alleen de locale, niet de functionele route. Dus `/x ↔ /en/x`; alleen de homepage gebruikt `/ ↔ /en/`. Build-time injectors moeten route-aware zijn en bestaande stale switchers herschrijven. Production green vereist een echte NL→EN→NL browser-roundtrip.


### Runtime guard voor locale-links

Naast build-time route-aware injectie normaliseert de publieke runtime elke taal-link opnieuw naar de equivalente actuele route. Daarmee blijven NL/EN-switches correct wanneer oude DOM-fragmenten of gecachte markup aanwezig zijn. De injector zelf moet vóór promotie syntactisch uitvoerbaar zijn.

### Route-aware shell hash normalisatie

Canonieke shell-integriteit vergelijkt structuur en inhoud, maar routegebonden locale-state is geen shell-drift. Bij hashing van gedeelde shellcomponenten moeten uitsluitend de href-waarden van `data-bg-language-option="nl|en"` en hun route-afhankelijke `aria-current` worden genormaliseerd. Andere links, labels, classes, volgorde en markup blijven hash-bepalend. Zo kan `/prijzen ↔ /en/prijzen` correct route-aware zijn zonder een vals mobile-menu drift-alarm te veroorzaken.



## Canonical CMS/i18n assurance

Fingerprint: `powerhouse|public-cms-i18n|shared-shell-same-route|v1`.

Green assurance voor publieke websitewijzigingen moet expliciet controleren dat de centrale shell header/footer/megamenu/navigatie én locale-controls bezit; dat NL/EN dezelfde route behoudt; dat i18n-assets versiegebonden zijn; dat exacte main gelijk is aan de productie-deploy; en dat live browser-readback NL→EN→NL op ten minste een money page en een gewone publieke route slaagt. Een groene PR of preview is niet terminal.


## Live Assurance governance closure — 2026-09-29
Fingerprint: `powerhouse|live-assurance-writeback|2026-09-29-v1`.

Na iedere materiële live recovery:
- schrijf exacte production identity terug naar Brain learning, ledger, menselijke docs en System Map;
- update relevante skills en AGENTS/chat-contract;
- voer read-after-write uit op die governance-projections;
- behandel een exact ready deploy uitsluitend als deploymentbewijs;
- houd functionele subketens zoals pricing, NL↔EN, content-publicatie en connector-readback onafhankelijk gated;
- hergebruik nooit historische LIVE/GREEN als actuele health zonder verse provider/runtime readback.


## Live promotion governance closure

Fingerprint: `powerhouse|live-promotion|governance-closure|2026-09-29-v1`.

Voor iedere materiële live-promotie geldt voortaan één verplichte closure-lijn:
`protected merge/main → exact productie/provider side effect → actuele readback → outcome-truth → Brain learning → skill/agent/chat projection → ledger/docs → System Map → read-after-write`.

Belangrijk:
- een ready deploy is uitsluitend deploymentbewijs;
- capability-specifieke uitkomsten blijven onafhankelijk gated;
- de governance-writeback hoort bij dezelfde obligation en mag niet als los vervolgwerk blijven liggen;
- toekomstige chats/agents voeren deze writeback standaard uit zonder dat de gebruiker opnieuw “borg / leg vast / documenteer” hoeft te zeggen.


## Live-ready versus functional green

Fingerprint: `production|live-ready-vs-functional-green|2026-09-29-v1`.

Powerhouse houdt deployment truth en capability truth altijd gescheiden:

- `DEPLOYMENT_READY/LIVE`: exacte actuele main is door de provider als productie gepubliceerd en teruggelezen.
- `FUNCTIONAL_GREEN`: de relevante capability is daarna ook functioneel via actuele readback/outcome bewezen.

Verboden:
- Netlify `ready/current` gebruiken als bewijs voor pricing, NL↔EN, connectors, social, content of business outcome.
- Een merge, provider-ACK of deploy promoveren naar whole-system GREEN.
- De governance-writeback uitstellen tot de gebruiker opnieuw vraagt om borging.

Iedere materiële live-promotie schrijft in dezelfde obligation-lineage terug naar Brain learning, relevante skills, AGENTS/chat-contract, ledger/docs en System Map.


## Duplicate mobile locale controls

Fingerprint: `i18n|duplicate-mobile-controls|stale-route-link|2026-09-29-v1`.

Publieke pagina's kunnen meerdere mobile-nav hosts bevatten. De i18n build mag daarom nooit alleen de eerste `data-bg-language-switcher="mobile"` normaliseren. Alle bestaande mobiele taalcontrols moeten dezelfde logische route projecteren: `/x ↔ /en/x`. Een stale tweede control is functionele route-drift en blokkeert production green.


## Loop-integrity receipt bridge v3

Fingerprint: `powerhouse|loop-assurance|receipt-bridge|v3`.

Before calling a loop GREEN, read `public.powerhouse_loop_integrity_health_v1` and the per-loop assurance state. The five-minute assurance owner projects only canonical cron/runtime evidence into receipts. It does not manufacture outcome, learning or guard proof. For critical loops, zero fresh stage evidence is RED, not indefinite AMBER. Preserve `brain_obligations` immutable identity during recovery.

## Terminal live closure — 2026-09-30

Fingerprint: `powerhouse|loop-assurance|terminal-live-closure|2026-09-30-v1`.

Voor Loop Assurance geldt aanvullend:
- actieve registry-membership is dynamisch; nieuw geregistreerde loops vallen automatisch onder assurance;
- `GREEN` is uitsluitend geldig bij 8/8 verse stage-evidence;
- historical GREEN/LIVE vervalt als actuele evidence ontbreekt;
- terminale closure vereist exact-main productie-readback plus Brain learning, skill/agent/chat-projectie, ledger/docs en System Map read-after-write;
- actuele productie-evidence bij deze closure: main en Netlify exact op `9ae500bb184c5e36053c7ca64fb2d51bea070d9c`; live fleet 13 loops, 2 GREEN, 11 AMBER, 0 RED.



## Browser navigation readback

Fingerprint: `i18n-production-navigation-readback-20260930-v1`.

For public locale switches, the functional acceptance boundary is the correct target route plus a usable localized DOM. Do not couple success to every non-critical resource finishing the full browser `load` event.

Required:
- wait for the exact target pathname with `domcontentloaded`;
- then require the expected `html[lang]` value and visible localized content;
- keep the readback fail-closed on wrong route, missing language state, Dutch copy on the English route, or visible runtime translation failure;
- a full-load timeout after correct DOM-ready navigation is verifier noise, not evidence that the locale switch itself failed.


## Runtime asset cache rotation after public navigation fixes

Fingerprint: `i18n-runtime-cache-bust-v1`.

When a production-critical public runtime asset changes behavior, the canonical HTML reference must rotate its versioned URL in the same recovery lineage. A source-level JavaScript fix without a new asset version is not sufficient production evidence because CDN/browser caches can keep serving the previous behavior.

For public i18n:
- every behavioral change to `assets/js/i18n.js` requires a matching `I18N_ASSET_VERSION` rotation in `tools/site-shell/apply-i18n.mjs`;
- production readback must prove the HTML references the rotated asset and the NL→EN→NL interaction works;
- do not classify repeated old behavior as a new runtime defect until cache identity has been disproven.

## Netlify runtime dependency assurance — 22 oktober 2026
Fingerprint: `delivery|netlify|brain-operating-loop-import-deployment-misclassified|20261022-v1`. Een wijziging in `brain/operating-loop/` raakt de bestaande Netlify brain-operating-loop functie, via `store.mjs`. Verplicht `deployment_required=true` met provider exact-SHA en tenant-authenticated API readback. Success met `not_applicable` is geen bewijs. Test `tests/brain-netlify-imported-brain-runtime-deploy-v1.test.mjs`; geen extra scheduler, geen valse groene status.

## Brain runtime cannot skip existing authenticated production readback (22 October 2026)

Fingerprint: `delivery|brain|runtime-tenant-proof-skipped-on-backend-release|20261022-v1`. A successful exact Netlify deployment of `brain/operating-loop/` is not sufficient proof that authenticated tenant Brain outcomes work. Existing `.github/workflows/production-release-readback.yml` must run its **same** authenticated Portal production proof after successful exact deploy for changes to this imported source, its Netlify entrypoint or handler; missing/invalid provider or tenant proof stays red. Reuse `tests/brain-runtime-authenticated-production-readback-required-v1.test.mjs`, canonical Brain learning, development ledger and System Map. Never add a second scheduler, parallel proof endpoint, cross-tenant token or synthetic receipt. A fully signed-in two-tenant readback remains a separate obligation.

## 23 oktober 2026 — interne cockpit claimt nooit uitkomst zonder bewijs

Fingerprint: `portal|control-plane|fulfilled-without-outcome-proof|20261023-v1`; eigenaar [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198).

Het bestaande portaal projecteert read-only de canonieke /api/powerhouse-control-plane. Een obligation met `current_state=FULFILLED` is géén bewezen uitkomst wanneer `outcome_verified !== true`. Markeer die rood, toon uitkomst onbewezen en label de aggregate teller 'Geclaimd afgerond'. Een string 'true', workflowgroen, zero red_evidence_count of migration_readback zijn onvoldoende. Een echte boolean true uit dezelfde geauthenticeerde backend is noodzakelijk voor groen. De regressietest `portal-v2/tests/control-plane-cockpit.test.mjs` draait ook in de bestaande dagelijkse Universal Closed-loop Learning, zonder extra cron of second Brain. Vereist beschermd GitHub- en productie-readback; premerge nooit LIVE_BEWEZEN claimen.

## 17 november 2026 — P0_ORIGINAL_ONE_LOOP_ALL14_AGENTS_20261117

Bindend voor álle oorspronkelijke bestaande werkzaamheden: `platform/agents/agent-team.mjs` laat de 14 bestaande agents dezelfde vier `ORIGINAL_ONE_LOOP_ALL_AGENT_TASKS` erven. Handhaaf `tenant_id + original_owner + source_revision + correlation_id + idempotency_key + lease`, oorspronkelijke provider/DB-bevestiging, named ONE BRAIN-consumer `PROCESSED`, Heartbeat echte effectmeting en echt toegepaste leerregel vóór één terminal CAS. Ontbrekend bewijs blijft `OPEN/DEGRADED/UNKNOWN` met original Brain fingerprint, root-cause, veilige retry en deadline. Een actieve cron, beschermd gemergede code, succesvolle deploy of OBSERVED metric is geen afgeleverd of commercieel bewezen resultaat. Nooit tweede agent, cron, queue, sender of een parallelle Brain; maak geen provider-effect of omzet aan uit schattingen.

Assurance-controle voor elke originele taak: laat `CODE_PROTECTED`, `NATIVE_PROD`, `SOURCE_VERIFIED`, `ORIGINAL_OWNER_EXECUTED`, `PROVIDER_READBACK`, `ONE_BRAIN_NAMED_CONSUMER_PROCESSED`, `HEARTBEAT_EFFECT`, `LEARNING_APPLIED`, `TERMINAL_CAS` **separaat** readbacken; vereiste velden leeg → `OPEN/DEGRADED`. N/A alleen met onderbouwde originele eigenaar/revisie en expliciet N/A-proof, niet door overslaan. Instagram heeft source agent v1104 + provider parity groen, maar geen 17-nov Meta ID, geen verse 18-nov winner en geen 17-nov `PROCESSED`; aggregate dus niet groen. Productieafhankelijke status hoort in oorspronkelijke ONE BRAIN/Heartbeat, niet in statische statusfile.

## 29 november 2026 — transportfouten in de browsersweep

- Herkans een aaneengesloten reeks navigatie-transportfouten eenmaal, serieel en na afkoeling; aanhoudende en inhoudelijke fouten blijven rood.

## 29 november 2026 — testverkeer kost geld

- Browsercontroles tegen productie halen video niet van de live site (`serveHeavyMediaLocally`). Controleer dataverkeer per user agent voor je een volledige sweep handmatig start.

## Synthetic traffic: local candidates and request interception (2026-11-30)

- Pages of a local candidate still link to production asset URLs. Pass `pageUrl` to `serveHeavyMediaLocally` so those come from the checkout; from 127.0.0.1 production fonts are rejected by CORS, so the helper aborts them. The local gate renders fallback fonts and misses font-swap CLS; do not read a local CLS pass as proof for production.
- `context.route`/`page.route` disables the browser HTTP cache. Set `reuse: true` for checks that do not measure loading behaviour, and keep it off for fresh-context CLS gates and the production baseline comparison.
- Ad hoc browser audits from agent sessions use the same helper; they count as hosting traffic too.
- Prove a reduction with Netlify observability (bandwidth per user agent and referrer) before calling it done.

## Webfont layout shift: container units (2026-11-30)

Do not size containers of webfont text in `ch` or `ex`: both follow the font that is currently rendered. Use `em`. CI has no Georgia, so it exercises the Times fallback; locally Gelasio hides that difference.

## Scheduled gates follow UI contracts (2026-11-30)

The mobile menu has one button that opens and closes it. When a UI contract changes, update the scheduled cross-browser sweep too: it does not run on every pull request, so a stale expectation stays red unnoticed.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.

## Rood lezen vóór herstellen (27 december 2026)

Deel elk rood punt eerst in; het herstel hangt daarvan af.

| Soort rood | Voorbeeld | Wat je doet |
|---|---|---|
| Storing | zelfverbeterrun stopte omdat een tijdstip als versie telde (#6696) | oorzaak herstellen, op productiedata bewijzen, live teruglezen |
| Nog geen feiten | GA4 zonder bezoekers met toestemming, 0 orders | rood of leeg laten; de oorzaak melden, niets verzinnen |
| Stopgezet door Arthur | Vault en de V2-patchroute | `STOPGEZET` melden; niet groen, geen open blokkade, niet opnieuw voorstellen |
| Tegenstrijdige controles | beveiligingstest eist een meldbeleid, kwaliteitscontrole keurde het af | beide noemen, besluit vragen, daarna exact scheiden; nooit een hele foutsoort dempen |

Een teller die daalt is geen herstel: `current_runtime_errors` kijkt twee uur terug. Noem bij elke stand het meetmoment en het venster. Meld pas herstel als een natuurlijke of gerichte echte run slaagt.

## Command Center spreekt dezelfde taal (27 december 2026)

Het tabblad Live Command Center in het Powerhouse Control Center toont per keten de soort rood uit de tabel hierboven. De woorden staan in `portal-v2/modules/command-center-language.js`; de oorzaakcodes in `brain/observability/one-loop-guard-diagnostics.mjs`. Voeg je een code toe, geef hem dan in dezelfde PR een Nederlandse titel en een soort. Een storing gaat altijd voor een wachtende oorzaak. Weet je de oorzaak niet, kies `check`; maak er nooit "wacht op gegevens" van.

## Evidence sources need a writer (27 December 2026)

- A required source in `powerhouse_evidence_sources` without automatic writer always turns stale. Find the writer before you look for a broken job.
- Base the limit on the measured interval, not on the cron text. GitHub schedules in this repo leave gaps up to 21 hours; Supabase cron is hourly in practice.
- `github-delivery` and `netlify-production` are written by `powerhouse-visual-assurance-sync` through `_shared/delivery-evidence.mjs`. Do not add rows by hand. When stale, read `DELIVERY_EVIDENCE` in the function log.
- These two sources do not decide `powerhouse_full_cycle_production_proof`. Read the function that sets a status before you name a cause.

## Compare a large counter with its contract (27 December 2026)

- `missing_assignment` counts only experiment-driven actions. Internal research and contact outside an experiment are `not_experiment_driven`.
- One known real gap stays: an assignment of 2 October 2026 whose email was created earlier. Do not link it afterwards; that would fake causal evidence.
- Split a large count by kind before repairing rows. If the query is broader than the written contract, repair the query and prove that real gaps stay red.

## Evaluations that fail on every run (27 December 2026)

- Read the first provider answer before changing a counter. `LINKEDIN_GET_COMPANY_INFO` returns one organization per page and the order changes: use `_shared/linkedin-organization-acl.mjs`.
- Never store a later failed check over proof from publication. Record it as `latest_provider_check`.
- Keep three classes apart: gone at the provider, not due yet, and failed. Only failed is an error. A missing number never becomes zero.
- A missing post counts as gone only if the same account reads another post in the same run.
- An unchanged verdict refreshes its row; a changed verdict writes a new one.
