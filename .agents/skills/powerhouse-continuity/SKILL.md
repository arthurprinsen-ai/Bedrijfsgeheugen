---
name: powerhouse-continuity
description: Use when materially operating, changing, debugging, recovering, documenting, or handing off Bedrijfsgeheugen Powerhouse work across chats, agents, workflows, repositories, providers, or interrupted execution.
---

## 15 november 2026 — onderbroken originele backfill houdt een controleerbaar checkpoint

**Reliability en Data Quality: dezelfde bestaande Completion Supervisor, geen extra executor.** Het oorspronkelijke `tools/outcome-obligation-completion-supervisor-backfill.mjs` moet vóór elke oorspronkelijke resume-side-effect atomair een `IN_PROGRESS`-checkpoint schrijven. Na iedere exact gebonden canonieke `resumeResults`-ontvangst wordt dat checkpoint atomair vervangen; alleen nadat álle toegestane unieke `obligationId`-wakes zijn verwerkt, mag `resumeCheckpoint.state=COMPLETE` staan. Een dubbel obligationId, verkeerd `coalesceKey`, ontbrekende output of onvolledig resultaat is fail-closed en houdt het eerdere bewijs.

De bestaande workflow `.github/workflows/completion-supervisor-backfill-shadow.yml` probeert met `if: always()` ook bij mislukking het laatste checkpoint via de **bestaande artifact-upload** op te slaan. Harde annulering kan upload alsnog verhinderen: dat is een expliciete `EVIDENCE_DUE`, nooit een groen terminal claim. De originele Supabase-dispatch en -evidence blijven append-only onveranderd en leiden het herstel opnieuw, idempotent, via dezelfde oorspronkelijke eigenaar. `COMPLETE` bewijst hoogstens dat de canonieke triggers zijn aangeboden; geen `PROCESSED`, provideractie, contentpublicatie, Heartbeat of besparing. Bron-/uitkomstbewijs moet onafhankelijk worden nagelezen en laat werk OPEN zolang dat ontbreekt.

Regressie: `tests/brain-completion-supervisor-backfill.test.mjs` (onvolledig checkpoint, verkeerde identity, dubbele oorspronkelijke trigger, volledig maar nog geen business-proof); incident: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198 . Geen nieuwe queue, scheduler, ontvanger, publicatie of bulkclosure.

## 15 november 2026 — dezelfde originele verplichting, één harde grens voor alle bronidentiteiten

Een correctie op de bestaande live coalesced Completion Supervisor Backfill (#5835): `WAIT_EXTERNAL` mag niet alleen voor zijn eigen historische rij worden overgeslagen terwijl een andere oude bron dezelfde `obligationId` weer activeert. Elke onafhankelijk bewezen providerconsent-, security- of financiële hard boundary geldt voor **de hele geregistreerde oorspronkelijke verplichting**. De originele `activeDispatches()` houdt daarom per geregistreerde `obligationId` alle WAIT_EXTERNAL-bronnen apart in een veto-set en creëert voor die verplichting geen nieuwe wakeup, ook als er andere veilige historische bronnen zijn. Alle oorspronkelijke kandidaten en hun bewijzen blijven in `report.candidates`; geen afsluiting, providerreplay, bronverlies of andere owner.

Reliability bewaakt bron-eigenaar, origineel consentbewijs en `resume_when`; Data Quality test beide bronvolgordes en bewijst dat nooit een tweede coalesced dispatch de grens omzeilt. Bestaande test `tests/brain-completion-supervisor-backfill.test.mjs`; P0 https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198. Alleen de oorspronkelijk bevoegde connector/agent mag na echte providerautorisatie en onafhankelijke readback opnieuw handelen. Geen nieuwe scheduler, queue, proces of bulk-afsluiting.

## 15 november 2026 — één oorspronkelijke hersteltrigger per verplichting

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. Het originele `Completion Supervisor Backfill Resume` was geen consumer; het maakte voor iedere historische bronkandidaat een nieuwe event-trigger aan. Bij duizenden bronrecords met dezelfde canonieke verplichting ontstond een groeiende `AgentWork/PENDING`-voorraad zonder nieuwe echte PROCESSED-ACK. Dit is een fan-out bronfout, géén onafhankelijk bewijs van duizenden gemiste provideracties.

**Contract voor ALLE bestaande Reliability-, Data Quality- en Completion Supervisor-agents:** behoud elke bronkandidaat onveranderd in de originele `brain_outcome_obligation_dispatch` en het backfill-rapport. Maak maximaal één duurzame, atomair gededupliceerde backfill-trigger per geregistreerde `obligation_id`, met stabiele `coalesceKey` en `triggerFingerprint`; de rest telt mee als `sourceCandidateCount` + onvervalsbare `sourceIdentityDigest`, niet als extra werk. Laat `WAIT_EXTERNAL` buiten veilige hertriggering en behoud de originele eigenaar en zijn veilige vervolgactie. Geen tweede workflow/queue/sender, geen tijdgebaseerde nieuwe sleutel of bulkclosure. Herhaald uitvoeren met dezelfde verplichting moet exact dezelfde dispatch-identiteit opleveren.

**Bron- en ontvangbewijs:** een succesvol GitHub-job, sourceDigest, bestaande dispatch, code-merge of Netlify-deploy is géén verwerking. Bestaande agent moet werkelijk uitvoeren met originele bronrevisie, onafhankelijke `PROCESSED` en doel-/providerbewijs. Zonder bewijs blijft werk `OPEN/PENDING`, mét exact eigenaar, foutfingerprint en next safe action in het bestaande ONE BRAIN. Doel: groei van unieke nieuwe pending handoffs stoppen zonder historisch bewijs weg te gooien; laat de normale executor actief. Test `tests/brain-completion-supervisor-backfill.test.mjs` met 1201 verschillende histories voor één oorspronkelijke verplichting. Incident https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198; change `docs/changes/2026-11-15-backfill-original-obligation-fanout.md`. Alleen protected Required + CodeQL, merge, exact live-SHA en eerstvolgende natuurlijke consumer-readback maken de bronreparatie bewezen live.

## 6 november 2026 — onafhankelijke agent-recall-beoordeling (#5510)

**Bewijsplicht:** de originele `whole-brain-canonical-loop-v2` reconcilieert iedere bestaande run de werkelijke `PLANNED_ACTION_GUARD_OBSERVATION_V1`-records via alleen de oorspronkelijke BRAIN-tabel. Gebruik de bronrun en exacte broncommit om de **daadwerkelijke handeling** te beoordelen; een HMAC of de uitkomst van de oorspronkelijke guard is géén onafhankelijk label.

Alleen een ander GitHub-revieweraccount met een expliciet `APPROVED` review op de **exacte PR-head**, met één brongekoppeld `brain/independent-reviews/<decisionRecordId>.json`-bestand dat op beschermde main is gemerged, kan een verwachte regelset attesteren. De oorspronkelijke BRAIN-verificatierecords moeten daarna zelfstandig worden teruggelezen en tegen de provider-goedkeuring worden gecontroleerd. Een ontbrekende reviewer, PR-goedkeuring, sample of echte positieve actie is `NOT_MEASURED` / `INSUFFICIENT_EVIDENCE`. Nooit een zelfgerapporteerde `verified=true`, een testfixture, simpele `--ack`, of twee risicoloze workflowacties als recall/precisie/% foutblokkades presenteren. Issue #5510 blijft open tot minstens 30 onafhankelijke echte beoordelingen, 2 agents, 10 positief en 10 veilig negatief; geen nieuwe scheduler of parallelle reviewerexecutor.

## 6 november 2026 — preflight-realiteitsmeting zonder nieuw uitvoeringspad (#5510)

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. Iedere uitvoering met een voorgenomen echte handeling gebruikt **de bestaande** `node tools/delivery-preflight.mjs shared --action "..." ` vóór het uitvoeren. De originele matchuitkomst wordt via `brain/observability/planned-action-live-recorder.mjs` als uitsluitend HMAC-gebaseerd evidence-record in de bestaande `public.brain_records` geschreven, met exact provider-readback. Ook een geblokkeerd plan registreert de beslissing vóór blokkade. Nooit platte actie-/prompttekst, credentials, fictieve voorbeelden of self-attested reviews als productieobservatie opslaan.

Kandidaat-PR-code krijgt nooit Supabase-servicecredentials; die zijn uitsluitend toegestaan in de bestaande vertrouwde main-only integriteit-/productie-readbacktaken. Indien autorisatie/identiteit ontbreekt, is status `NOT_CONFIGURED` en blijft operationele recall `NOT_MEASURED`; een handmatige bevestiging telt niet als onafhankelijke ground truth. Eerst beschermde Required/CodeQL/ONE BRAIN + finale release-readback/terminale sluiting. Onvoldoende echt beoordeelde cases of meerdere agents = onbekend, niet groen. Parent #5510; bewijscontract `tests/brain-planned-action-live-recorder-20261106.test.mjs` en `tests/brain-planned-action-trusted-main-capture-20261106.test.mjs`. Geen tweede scheduler/guard/executor.

## 3 november 2026 — originele ONE BRAIN-promotie: geen stille uitzonderingen

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. Het oorspronkelijke `public.powerhouse_one_brain_reconcile_v1` mag experiment-policy fouten nooit met `EXCEPTION WHEN OTHERS THEN NULL` verbergen. De originele ONE BRAIN-eigenaar registreert per echte fout een idempotente `brain_observe_failure` occurrence met SQLSTATE en gehashte policy-identiteit (geen geheime payload, geen persoonlijke gegevens) en laat onafhankelijke andere policies doorgaan. Het bestaande runtime-mux taakresultaat `one-brain-reconcile` moet `ok=false` zijn als policy-promotiefouten zijn opgetreden of de oorspronkelijke return-receipt ontbreekt. Een ingestelde cron of succesvolle andere policy bewijst geen 100% autonoom herstel.

Deze regel is bronkandidaat, niet productie-groen. Bewijsroute: `tests/brain-one-brain-policy-promotion-no-silent-failure-20261103.test.mjs` → originele Required/BRAIN/CodeQL/Supabase Preview → beschermde merge → exact productiefunctie-readback en echte natuurlijke cron #171 UTC :13/:43 met `task_results` → oorspronkelijke ONE BRAIN-incidentleerregel en portaalstatus. Geen tweede scheduler, niet eigenmachtig bestanden/branches verwijderen, geen gesimuleerde publicaties of omzet. Parent: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198 .

# Powerhouse Continuity

## 30 oktober 2026 — social CRO lineage, bronnen en eindbewijs

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. Voor alle Bedrijfsgeheugen social/Growth/CRO/Heartbeat/Brain/Portal-handoffs is `.agents/skills/powerhouse-social-cro-funnel/SKILL.md` het geactualiseerde bestaande instructiepad. Meet de drie expliciet toegestane kanaalidentiteiten afzonderlijk en vergelijk alleen 48h±6h providerdata met voldoende steekproef. Missing impressions op LinkedIn persoonlijk = UNKNOWN. Houd de actieve originele publisher en broncollector aan en eis source→provider ID→website event→consented lead→independent paid order→applied learning evidence. Verander geen statussen zonder readback; geen parallelle scheduler, contentwriter, attribuutiemodel of prospectidentiteitsinferentie. PR #5182, BRAIN fingerprint `content-growth|three-channel-social-funnel-personal-omitted-age-bias|20261030-v1`. Menselijk runbook: `docs/changes/2026-10-30-three-channel-social-cro-funnel-v1.md`.


## 30 oktober 2026 — herstelbesluit twee runtime errors: bewijsachterstand, geen tweede scheduler

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1

Twee bestaande **unieke** incident-fingerprints blijven eigenaar: `powerhouse|revenue-flywheel|forecast-calibration-evidence-due|20261029-v1` en `powerhouse|full-cycle|publication-predictive-proof-gaps|20261029-v1`. Parent https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198; originele ONE BRAIN-registratie `powerhouse-runtime-dual-evidence-debt:2026-10-30`. Geen tweede incidentfamilie of parallelle publicatie/kalibratiescheduler.

**Mandatory read-before-action (alle bestaande agents):** haal de echte `public.powerhouse_one_brain_runtime_health_v1` en de nieuwste unieke `public.powerhouse_runtime_events` op; valideer de oorspronkelijke `cron.job_run_details`, de Edge HTTP-respons en `bg_gezondheid` afzonderlijk. Gebruik `brain/observability/runtime-evidence-debt-classification.mjs` uitsluitend als side-effect-vrije classificatie van twee echte eventrecords; `UNVERIFIED` als record ontbreekt, stale (>2 uur) of tegenstrijdig is. De helper wijzigt geen status, bewijst geen uitvoering en mag geen privédata, secrets of forecastinhoud uitlekken.

**Exact verified 30-oktober-snapshot:** 32/32 wired, 18/18 jobs actief; twee laatste `state=error` zijn `revenue_flywheel_health` (1.867 `due_uncalibrated_forecasts`, `calibration_gap=true`) en `full_cycle_production_proof` (2.085 `overdue_calibrations`, ontbrekend provider/outcome-bewijs). De tellers hebben **verschillende brondefinities**. Van de 2.085 private overdues zijn 1.714 persoons- en 371 bedrijfsvoorspellingen; voor publieke scope zijn er nul. De bestaande kalibrator draaide HTTP 200 met `NON_PUBLIC_SCOPE_BACKLOG`; nul bestaande `powerhouse_forecast_resolution_candidates_v3` matches. Cron SQL `succeeded` = geen echte kalibratie of providerresultaat.

**Veilige herstelroute:** de oorspronkelijke privé-outcome-eigenaar reconcilieert eerst geautoriseerde 1e-partij uitkomsten met forecast-/tenant-/tijdvenster-/provider-ID, suppressie/consent en exact evidence. Pas bij onafhankelijk bewezen positieve óf methodologisch valide negatieve outcome mag het bestaande model-/learningpad idempotent sluiten. Onbekend blijft OPEN; niet blind public-AI op persoonsrecords draaien, `missed` of €0 verzinnen, historische posts opnieuw versturen of de daily executor pauzeren. De originele kanaaleigenaren doen LinkedIn/Instagram/blog met echte provider-ID/readback, en de omzetoutcome-eigenaar controleert echte contract/factuur/betaling. OAuth-grens is expliciete menselijke consent.

**Wat wel hersteld is:** originele predictive 30 oktober 07:02:15 UTC met 18 toegestane signalen/1 forecast/0 afwijzingen; `predictive_run_ok=true`. Dit sluit `full_cycle_healthy=false` en private kalibratieachterstand niet. Hergebruik bestaande GitHub P0 en `public.brain_observe_failure`; twee event-occurrence-IDs `powerhouse-runtime-event:6008e9a4-5b4d-4e31-ad4c-258e79639fa4` en `powerhouse-runtime-event:aff25914-b086-4f35-a602-4e75acb3f30e` zijn al vastgelegd en onafhankelijk teruggelezen. Nieuwe herhalingen zijn nieuwe gebeurtenissen onder dezelfde bestaande fingerprint.

**Releasing:** `tests/brain-powerhouse-runtime-evidence-debt-20261030.test.mjs` → Required/BRAIN/CodeQL/System Map exact head → protected merge → werkelijk toepasselijke release → originele natuurlijke agentrun/skill-readback → echte outcome-readback. Tot dan `OBSERVED` / `EVIDENCE_DUE` / `UNVERIFIED`; nooit `FULL_GREEN` met status-only writes. Menselijk runbook `docs/changes/2026-10-30-two-runtime-evidence-debts.md`, append-only ledger `docs/development-ledger-events/2026-10-30-two-runtime-evidence-debts.md`.


## Incidenten en fouten: altijd registreren, altijd zelf oplossen — 29 oktober 2026

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1

## Gevalideerde herstelkennis voor opvolgende agents — 29 oktober 2026
Fingerprint: `powerhouse|release-agent-incident-evidence|20261029`.

Deze tabel is geen tweede foutenregister; het zijn concrete dispatch- en preventieregels bij de bestaande `public.brain_failure_registry` / `public.brain_failure_occurrences`. Gebruik `brain_observe_failure` (idempotente occurrence-ID + SHA-256) en `brain_promote_failure` (optimistic version) uitsluitend met echte evidence. Koppel het resultaat aan het bestaande GitHub-issue, de exacte protected PR-head, het ONE BRAIN-leerrecord en het development ledger. Een geslaagde write krijgt altijd read-after-write; een mislukte write blijft een open obligation.

| Fingerprint | Actie volgende agent | Minimale vrijgave |
| --- | --- | --- |
| `portal|authenticated-two-tenant-production-proof|20261029` | Hergebruik #5126. Lees de huidige release-readback; controleer twee gescheiden echte JWT-sessies van synthetische tenants, tegengestelde scope-negative-proof en verwijderen van beide accounts. | Merge ≠ productie; exact Netlify deploy-ID, commit-SHA, `cross_tenant_scope_verified=true`, `tenant_count_verified=2`, én onafhankelijke proof-readback. Dit bewijst nog geen twee bestaande klanten. |
| `powerhouse|website|checkout-trial-switch-dom|20261029` | Hergebruik #5125 en regressie `tests/brain-afsluiten-english-v1.test.mjs`. Controleer ontbrekende én aanwezige `#trialSwitch` in betaal- en proefroute. | Protected CI, Netlify exact-SHA deploy en echte /afsluiten browsercontrole zonder JS-TypeError. |
| `github|pr-machine-metadata-literal-newline|20261029` | Lees de echte PR-body terug; vervang letterlijke `\\n` door echte nieuwe regels. Verifieer verplichte metadata, scope, unieke writer en CAS/head. | `hygiene/admission=success` op actuele immutable head. |
| `brain|learning-canonicalization|portal-path-shadow-canary|20261029` | Security-sensitive `brain/learning` vereist `tests/brain-*.test.mjs`, `historical_replay`, `shadow`, `canary`. | De daadwerkelijke BRAIN/Required-uitvoering en aparte productieproof; gesimuleerde tests geen productie-effect. |
| `powerhouse|external-search|tavily-plan-limit-432|20261029` | Gebruik alleen geregistreerde `bg-externe-signalen` binnen canonieke scheduler. 432/429 begrensd; DataForSEO alleen met echte brondata. | Config-registratie, providerfunctieversie, bronobservatie en omgevingsradar-/ONE BRAIN-readback; geen claims uit alleen functie-ACTIVE. |

Laat alle bestaande executors aan; introduceer geen extra scheduler, publiceer niet dubbel, wijzig geen financiële uitgaven, OAuth of tenanttoegang zonder juiste autorisatie. Log `OBSERVED` zolang een latere bewijsfase ontbreekt. De volgende agent raadpleegt op fingerprint bestaande occurrence(s) en hergebruikt herstel-PR/issue, zodat hetzelfde incident niet opnieuw wordt gebouwd of stil blijft hangen.



Besluit Arthur, geldt voor elke agent en elke skill. Beleid: `brain/policies/powerhouse-incident-register-and-self-fix-v1.json`; afwegingen in de Loop Constitution (Notion).

- **Registreren, altijd.** Elke fout, elk incident en elke bijna-fout wordt vastgelegd, ook als je het zelf meteen oplost. Dedupe op fingerprint: een open incident krijgt Retry Count plus 1, geen dubbel. Leg oorzaak met bewijs, herstel en preventieregel vast via de bestaande Brain learning/errorlaag; geen parallelle opslag, geen stille fouten.
- **Zelf oplossen.** Is er een veilige uitvoerbare stap, dan diagnosticeer, repareer, test en lees je zelf terug, en laat je een regressieguard achter. Geen "fixed" of "live" zonder readback.
- **Grens bij de eigenaar.** Onomkeerbare of kostbare besluiten, beschermde merge, productiemigraties, uitgaven en credits, en alles wat naar derden gaat: voorbereiden, één gededupliceerde obligation met bewijs en herstelpad, en stoppen.
- **Nieuwe skills** moeten de regel `INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1` bevatten, anders faalt `scripts/brain/chat-learning-preflight.mjs`. Bestaande skills staan als zichtbare loop debt in `incident_self_fix.loop_debt` en krijgen de regel bij hun eerstvolgende wijziging; haal ze dan ook uit `loop_debt_baseline`.
- **Nog niet gedekt:** runtime-agents (edge functions, Make-scenario's) hebben geen uniform bestand om te scannen; daar is dit nog beleid, geen afdwinging.


## Unified learning-to-customer-value and verified revenue — 25 October 2026

Read `docs/brain/unified-brain-heartbeat-learning-revenue-contract-20261025.md` before work on any agent, portal, customer insight, content, CRO, CRM, SEO, Heartbeat, Brain, Powerhouse, learning, sales or release pathway. This is a proposed integration contract, not proof of implementation or LIVE status. Reuse existing canonical memory, failure fingerprints, obligations, skills, owner and scheduler. Every action must retain provenance, scope, decision, proof, result and learning; independently verify customer value and actual paid revenue before claiming success. Project only evaluated and source-grounded lessons into skills. Never loosen permission, security, tenant separation, protected merge, provider readback or financial controls to obtain green status. Work remaining in the contract is an open obligation.

## Adaptief lezen op basis van echt meetbewijs — 23 oktober 2026

Bestaande run [#39921463823](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/39921463823): 12 runs, 17 jobs, 10 distinct, 0 providerleesfouten, dus p50/p95 correct NULL. Hergebruik exact hetzelfde meetartefact en dezelfde uurlijkse Repository Janitor, niet een nieuwe scheduler. Bounded adaptieve selectie leest tot maximaal 24 runs, stopt alleen bij minimaal 20 valide jobs uit 5 distinct runpogingen zonder enige eerdere read-error, en houdt onvolledige readback volledig rood/onbekend. Geen wijziging aan Required, CodeQL, provider, Supabase, RLS, CLS of releaseautorisatie. Originele regressie `tests/brain-observed-ci-throughput-v1.test.mjs`; canoniek issue [#4661](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4661).


## Uurlijkse leerbare CI-telemetrie — 23 oktober 2026

De bestaande Repository Janitor observeert GitHub-workflowjobtijdstempels via `tools/delivery/ci-throughput-telemetry.mjs` met per sweep maximaal 12 run-reads, en bewaart uitsluitend `.artifacts/powerhouse-ci-throughput.json`. Dat zijn vroege diagnostische signalen, geen nieuwe scheduler, controlepoort, service of tweede waarheid. `summarizeObservedCiJobs` weigert p50/p95 zonder minstens 20 complete jobs en 5 onafhankelijke runpogingen; incomplete GitHub readback blijft expliciet onbekend. Agents vergelijken pas na meerdere tijdstippen, lane-, cache- en commitprovenance en zonder gesuggereerd prestatiewinstbewijs. Nooit Required, hygiene, CodeQL, provider, CLS, RLS of tenant/finance gates overslaan, extra queues of betaalde compute starten, of GitHub provider-ghosts als opgelost markeren. Canoniek issue [#4661](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4661). Test: `tests/brain-observed-ci-throughput-v1.test.mjs`.


## Cross-lane preflight van samenwerkende agents — 23 oktober 2026

Canonieke eigenaar [issue #4661](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4661). Alle bestaande agents gebruiken `classifyDeliveryImpact(changedPaths)` via `planConcurrentAgentWork` om vroege, gerichte tests te kiezen. CMS → website, `brain/contracts/**` → Portal/Powerhouse/Heartbeat en `supabase/migrations/**` → Brain/Portal/Heartbeat. Onbekende of onveilige paden krijgen volledige preflight. Ook bij een capacity hold wordt de impact getoond, zodat niet-conflicterende agents onafhankelijk kunnen voorbereiden. Deze impactkaart is adviserend: nooit Required/hygiene/CodeQL, provider, CLS, RLS, tenantisolatie, financiële pariteit of productieverificatie overslaan. Geen tweede writer/queue/scheduler; geen claim dat code live is zonder beschermde merge en onafhankelijke main/providerreadback.


## Dagelijkse agentleerketen: onafhankelijke foutdomeinen (22 oktober 2026)

Fingerprint: `learning|daily-self-evolution|catalog-freshness-failfast|20261022-v1`.
Bronincident: [#4367](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4367). Twee echte dagelijkse uitvoeringen op 21 en 22 oktober 2026 faalden omdat de 14-daagse AI-model-freshnesscontrole stopte in hetzelfde fail-fast job vóór de onafhankelijke leersnapshot, improvement probe en engineering self-tests.

Verplicht voor alle huidige en toekomstige agents:
- Behandel een falende externe leverancier- of catalogusfreshnesscheck als een **echt onopgelost bewijsprobleem**, geen reden om timestamps te vervalsen of gate-errors te onderdrukken.
- Houd onafhankelijke dagelijkse leer-, incident-, skill- en zelftestuitvoer actief via de al bestaande Powerhouse Daily Self Evolution scheduler; geen tweede cron, geen parallel geheugen of tweede agentowner.
- Catalogusclaim-validatie blijft een zelfstandige strenge `model-freshness` job; `improve` is daarvan onafhankelijk. De **totale** workflow blijft rood zolang enig verplicht onderdeel rood is. Alleen een werkelijk uitgevoerde en geslaagde improve-job bewijst dat de leercyclus zelf doorging.
- Bewaar ook van mislukte providercontroles het daadwerkelijke JSON-artefact. Koppel iedere nieuwe recurrence aan de bestaande fingerprint en het Brain-register. Laat verantwoordelijkheid voor officiële claim-readback bij #4367.
- Vóór LIVE/PROVEN: regressie `tests/powerhouse-daily-self-evolution.test.mjs`, echte exact-SHA Required+CodeQL, protected main-readback, vervolgens één echte workflow-run met afzonderlijke jobconclusies en output-artifacts.


## Universele incidentherkenning & preventie

Fingerprint: `powerhouse|incident-learning|fingerprint-preflight-recurrence-prevention|20261022-v1`.
Geldt voor elk bestaand en toekomstig agent-/chat-/CI-/runtime-/providerpad dat materieel Powerhouse-werk uitvoert. Dit is een werkvoorschrift voor de bestaande Brain→skillprojectie, geen nieuwe databank of incidentautoriteit.

### 1. Eerst detecteren wat al bekend is
- Verzamel vóór uitvoering: `obligation_id`, tenant/scope (zonder gevoelige details), component, operatie, pad, canonieke provider, foutklasse, onveranderlijke bronreferenties, actuele status en exacte commit/deploy/run-ID.
- Raadpleeg `public.brain_failure_registry`, `brain/learning/**/*.json`, `docs/learning/known-error-preflight-contract.md`, open GitHub-issues en de huidige derived skill index. Vergelijk semantisch; een anders geformuleerde fout kan dezelfde hoofdoorzaak hebben.
- Maak een deterministische fingerprint van stabiele oorzaakindicatoren (component + operatie + failure contract + normalized error signature); sluit tijdstip, request-ID, token, klantidentificatie en niet-relevante variatie uit. Een nieuw symptoom onder dezelfde root cause verhoogt occurrences; alleen een materieel andere root cause rechtvaardigt een nieuwe fingerprint/owner.
- Bevestig het originele foutsignaal met actuele evidence. Historische SQL/testfouten, toolafwijzingen en verdwenen observertoegang zijn niet vanzelf actieve productieproblemen. Onvolledige evidence betekent `UNKNOWN` of `EVIDENCE_MISSING`, niet groen.

### 2. Eén herstelowner, één duurzame keten
- Gebruik de bestaande `obligation_id`, herstel-PR en incident-ID. Creëer geen tweede scheduler, writer, publication obligation of parallel knowledge store.
- Bewaar per incident: fingerprint, severity, class, eerste/laatste waarneming, occurrence count, symptomen, oorzaakstatus, proven root cause of open RCA-vraag, impact, bewijslinks, pogingen/uitkomsten, rollback, preventieregel, regressietest, owner, next safe action, blockers en exact-head/productie-/providerreadback.
- Registreer het incident ook wanneer herstel nog niet beschikbaar is. Geen gefingeerde root cause, no-op-regressie of voltooiingsclaim. Voer binnen autorisatie bounded herstel uit en persist checkpoint voor na context/stream/toolonderbreking.
- Bundel clusters zoals historische SQL-oracles en CI-regressies per bewezen oorzaak, maar behoud de losse falende assertions/occurrences als controleerbare bewijsregels. `321` gemelde fouten betekent niet automatisch 321 onafhankelijke oorzaken.

### 3. Van fout naar uitvoerbare kennis
- Leg eerst een regressietest/contract vast die het oorspronkelijke defect detecteert; wijs die test toe aan een bestaande BRAIN-DELIVERY-lane. Reparatie aan de oorzaak, niet de status/oracle/threshold cosmetisch groen maken.
- Registreer learning met `fingerprint`, `root_cause`, `prevention_rule`, `compiler.failure_class`, `evaluation.historical_replay`, echte `evidence`, `skill_targets` en bronversie in `brain/learning`; projecteer uitsluitend uit deze canonieke waarheid via `scripts/brain/powerhouse-skill-projection.mjs`.
- Deel het in dezelfde lineage met de bestaande append-only development ledger en menselijke documentatie. De volgende agent moet de regel aantoonbaar kunnen vinden en vóór een nieuwe write toepassen; bij missende/stale projection blijft `LEARNING_WRITTEN_SKILL_SYNC_PENDING`.
- Sluit pas af na actuele regressie, geschikte required checks, protected promotion waar van toepassing, exacte productie-/providerreadback, outcome en duurzame registry/skill writeback. `OBSERVED` en `CANDIDATE` zijn geen `PROVEN`. Een gedeelde leerregel vermindert herhaling maar garandeert niet dat externe platformfouten nooit opnieuw optreden.

### Bekende klassen die altijd worden vergeleken
- `CI_ZERO_JOB_ACTION_REQUIRED`: `action_required` zonder jobs is niet geslaagd; behoud bestaande PR-lineage en vereist de legitieme workflow-trigger/autorisatie.
- `SQL_ARCHIVE_ORACLE_DRIFT`: historische SQL-bronpad-/migratieverwijzingen moeten met huidige canonical source en ledger worden vergeleken, zonder DDL-replay of ongeoorloofde oracle-versoepeling.
- `SCHEDULER_UNREACHABLE_BRANCH`: toets cron-vuurminuten tegen mux-branchminuten inclusief UTC/DST; succes van mux is niet succes van alle taken.
- `SOCIAL_PROVIDER_DELIVERY_GAP`: provider ack is geen geverifieerde post of exact-final-media; opnieuw posten is verboden zonder bewijs dat geen side effect bestaat.
- `EXTERNAL_RECIPIENT_LEAK` (`agents|external-recipient|internal-content-leak|20261029-v1`): een interne taak of concept bij een externe ontvanger is nooit een gewone fout. Blokkeer elke schrijfactie naar een niet-allowlisted ontvanger, draai `tools/ci/egress-guard.mjs`, houd de RCA van de route buiten GitHub open tot de route bewezen is.
- `TOOL_OR_STREAM_INTERRUPTION`: bewaar checkpoint en hervat dezelfde obligation na tool/context/stream-uitval; maak geen dubbele PR, post, mail of mutatie.


## Core principle

Every material chat or agent is an intrinsic execution node in one canonical Powerhouse loop. Local chat state is never authority.

The canonical contract is `brain/policies/powerhouse-agent-continuity-v1.json`.

## Required behavior

Before material work:
- enforce `CURRENT_STATE_BEFORE_WORK`;
- enforce `REUSE_BEFORE_BUILD`;
- enforce `NO_AGENT_STARTS_FROM_SCRATCH`;
- read current truth, open obligations, relevant learning and the existing delivery lineage;
- compute only the missing delta.

During execution:
- stay on one canonical obligation/candidate lineage;
- repair root causes, not symptoms;
- never create a parallel brain, truth store, queue, PR or replacement workflow when the existing canonical route can continue;
- preserve exact-head identity, idempotency and security/truth gates.

Before terminal completion:
- prove the relevant tests/gates;
- merge/deploy/promote where applicable;
- read back production/provider truth;
- record outcome/value, root cause, regression and prevention;
- complete canonical writeback so the next run resumes from the written state.

`LIVE & BEWEZEN` requires evidence. Code, commit, PR, deploy-start, queued CI, timeout or chat/model stop are not completion.

## System Map + menselijke documentatie zijn één closure

Voor iedere structurele wijziging aan skills, agents, workflows, intelligence-lagen, Netlify/Supabase-functies of authority-relaties:
- update `platform/system-map/canonical-system-map.mjs` in dezelfde candidate-lineage;
- houd provider/inventory-aantallen gelijk aan de echte repository-topologie;
- update tegelijk de menselijke repository-documentatie (`docs/changes/**` of equivalente canonieke handboekdocumentatie);
- laat de volgende agent dit via preflight/System Map kunnen ontdekken;
- behandel een stale System Map, ontbrekende menselijke documentatie of mismatch tussen snapshot en repository als `SYSTEM_MAP_WRITEBACK_INCOMPLETE` / `WRITEBACK_INCOMPLETE`, nooit als `LIVE_BEWEZEN`.

## Recovery

Unexpected interruption means recovery, not restart. Resume from the last verified checkpoint and reconcile already-proven side effects before mutating again.

## Quick reference

| Situation | Required action |
|---|---|
| Existing knowledge or prior fix | Reuse it first |
| Search returns nothing | Treat as unknown, not proof of absence |
| CI fails | Read the first concrete failing assertion and fix only that cause |
| Main moves | Reconcile on the same lineage; re-prove exact head |
| Production/provider action | Read back the exact result |
| New learning | Write it canonically and make it discoverable |

## Common mistakes

- Treating chat memory as the source of truth.
- Starting a fresh design because prior state was not immediately visible.
- Calling a change done at commit/PR/deploy-start.
- Adding a regression that required CI never executes.
- Recording a fix without the reusable prevention rule.

## Canonical references

- `brain/policies/powerhouse-agent-continuity-v1.json`
- `brain/learning/chat-agent-intrinsic-loop-node-2026-09-18.json`
- `brain/learning/2026-09-18-merge-epoch-concurrency-guard-v1.json`
- `.agents/skills/powerhouse-delivery-concurrency/SKILL.md`
- `docs/brain/chat-agent-intrinsic-loop-node.md`
- `tests/brain-powerhouse-universal-agent-learning-writeback.test.mjs`

## External worker / connector boundary recovery

- Never treat a chat/tool safety boundary as a Powerhouse database outage without proving both separately.
- If direct ad-hoc SQL shape is rejected by the host but the canonical service-role RPC is callable, use the existing bounded RPC; never bypass atomic claim/CAS semantics with table writes.
- Provider work must be durable before dispatch: atomically claim one canonical job first, persist worker identity/attempt, then call the provider, then write back only the exact provider asset URL/metadata through the bounded completion route.
- A provider generation returning PENDING/RUNNING is a recoverable incomplete state, not failure and not completion. Persist/resume by canonical job + provider history identity; never generate a duplicate merely because a chat/run stopped.
- Provider-specific format constraints are checked before generation. If a chosen model cannot satisfy the canonical contract, switch to a compatible allowed model/provider without weakening the contract.
- Final media truth remains verifier-owned: producer/worker may never synthesize SHA, dimensions, Mira PASS, identity PASS, publication PASS, or LIVE_PROVEN.
- Historical sent items with republish_forbidden remain immutable; recovery creates no duplicate publication.

- When the user explicitly selects a model inside an already-required provider (for example OpenArt Gemini Omni), persist the model/history ID on the already-claimed canonical job and supersede the prior in-flight candidate logically; never create or claim a second Powerhouse job. Only the persisted current provider history may advance completion.


## Fast delivery and recovery invariants

These rules are mandatory for every chat/agent that creates, repairs or promotes repository changes:

- Parallelize independent specialist work, but serialize only the integration boundary for overlapping paths, contracts or mutable resources.
- Treat `obligation + canonical branch + exact head SHA` as delivery authority. A PR number is transport metadata and may be reopened/replaced without changing the canonical obligation.
- During `TERMINAL_DELIVERY`, bind one immutable `Writer-Lease-Head`. Non-owners must defer. Any unexpected head mutation is fail-closed until the lease moves to recovery and is explicitly rebound.
- Never cancel a healthy current-head job because the PR/head is old. Recovery is progress-aware and may retry only missing starts or genuinely stale queued critical work.
- For Required/BRAIN retries on one exact head, only the newest attempt is authoritative. Older cancelled/failed attempts remain audit evidence and must never override a newer healthy attempt.
- Optional or unrelated queued workflows must never trigger Required/BRAIN redispatch.
- Every new executable regression path requires classifier co-change in the same candidate before expensive CI. An unclassified regression is a delivery defect, not a reason to bypass the classifier.
- When main moves without overlap and the candidate remains mergeable, keep the tested candidate. Do not rebuild merely to chase main.
- When main reconciliation is required, preserve the full current-main union from the merge-base. Latest-commit-only overlays are forbidden because they can silently drop earlier main changes.
- Allocate final mutable identities at integration, not independently in parallel workers. For Supabase migrations, the rolling integrator owns final timestamp/version allocation and verifies uniqueness before expensive CI.
- Never open a duplicate same-obligation recovery PR merely because CI is queued, a run was cancelled, or PR metadata is stale. Reuse and repair the canonical lineage first.
- A protected merge is not enough. Terminal completion still requires production/provider readback, outcome/value evidence, learning/prevention writeback and next-agent discoverability.
- If a candidate was merged before all intended pre-merge gates became terminal, treat that as a governance incident: prove post-merge main/readback immediately and tighten merge protection so the pattern cannot recur.

### Canonical incident fingerprints

- `delivery|same-lineage|parallel-writer-head-thrash-v1`
- `delivery-recovery|progress-aware|v1`
- `migration-version-allocation|rolling-integrator|v1`
- `delivery-classifier|cochange-required|v1`
- `delivery-attempt-authority|latest-critical-attempt|v1`
- `moving-main|full-main-union|v1`
- `delivery|merge-epoch|optimistic-cas|v1` — terminal landing authority is valid only for the exact tested head on the exact current-main epoch; any main movement invalidates landing proof and requires same-lineage reconciliation/re-proof.


## LinkedIn predictive sales cockpit

When working on the Revenue Command Center / LinkedIn sales cockpit, reuse the live predictive-v2 cockpit and its existing Revenue & Growth Core. The canonical reusable product rule is: **sales decision surface, not passive reporting dashboard**.

Mandatory:
- reuse the existing cockpit instead of creating a parallel CRM, queue, sales brain or dashboard;
- prioritize who-now / why-now / next-best-action / expected value;
- show buying-window, relationship, company-intent or forecast signals only when canonical evidence exists;
- never accept the generic LinkedIn feed as an actionable source;
- preserve no-auto-send unless a separate canonical automation contract explicitly authorizes sending;
- feed observed outcomes back into the canonical revenue-learning loop;
- preserve fast search/focus/keyboard/mobile interaction patterns;
- require protected merge plus exact production deploy/readback identity before claiming LIVE & BEWEZEN.

Canonical fingerprint: `linkedin-sales-cockpit-predictive-sales-os-v1`.
Canonical skill reference: `docs/superpowers/skills/linkedin-sales-cockpit-predictive-v2.md`.


## Automatic learning → skill projection

Fingerprint: `powerhouse-learning-skill-auto-projection-v1`.

Canonical learning is always the authority. The skill layer is a derived execution projection and may never become a second truth source.

For every material learning, incident, root cause, prevention rule, outcome or delivery lesson:
- project it automatically through `scripts/brain/powerhouse-skill-projection.mjs`;
- deduplicate by learning fingerprint and deterministic source digest;
- prefer explicit `skill_targets`; otherwise use deterministic domain routing;
- reconcile all existing `brain/learning/**/*.json` so older durable learning is included;
- make the current projection available through chat-learning preflight;
- projection drift must fail closed when a projection is missing, stale or orphaned;
- require projection readback before `LIVE & BEWEZEN`, `LIVE_PROVEN` or `FULFILLED`.

A repository learning write without current skill projection is `LEARNING_WRITTEN_SKILL_SYNC_PENDING`, not terminal completion. Manual SKILL.md edits are only for durable operating principles; incident knowledge remains canonical in Brain learning and is consumed through the dynamic projection.

## No pending-status final handoff

Fingerprint: `delivery|no-pending-final-output|v1`.

For every material Powerhouse task, queued/running CI, an enabled auto-merge, an open PR, a protected-merge wait, deploy-in-progress or production-readback-pending state is **internal execution state**, never a final answer to the user.

Mandatory behavior:
- do not end with “auto-merge staat aan”, “de laatste gate loopt”, “branch protection wacht nog”, “ik claim nog geen LIVE & BEWEZEN”, or equivalent pending-status handoff;
- continue or resume the same canonical lineage automatically through gates → protected merge → deploy/promote → production/provider readback → outcome → learning/prevention writeback;
- intermediate status may be shown only while execution continues and must not transfer ownership back to the user;
- if a run/chat/tool stops, the next capable node resumes from the canonical checkpoint without asking the user to say “ga door”;
- only `LIVE_BEWEZEN`, `ROLLED_BACK_GREEN`, or an evidenced `BLOCKED_HARD_BOUNDARY` is a valid final user-facing state;
- `BLOCKED_HARD_BOUNDARY` is reserved for a genuinely non-autonomous next step such as missing external permission/credential, a destructive/irreversible decision, security control, paid-resource escalation, or legally/financially binding action.

The node that starts or recovers delivery retains ownership until terminal proof exists. Auto-merge is a mechanism, not a handoff.


## Borging closure is material writeback

A request to borg, log, document or update Powerhouse/skills is itself material work. Do not treat documentation or a skill edit as a side note. The closure must remain in the same canonical lineage and reach: learning writeback → ledger/documentation → relevant skill projection → regression evidence → protected merge → main/provider readback.

Canonical fingerprint: `delivery|borging-closure|material-writeback|v1`.

## Canonical connector/toolchain authority

Before choosing an external execution route, apply `powerhouse|toolchain-authority|composio-no-make|v1` from `.agents/skills/powerhouse-toolchain-authority/SKILL.md`.

Make is retired and forbidden as execution, orchestration, fallback or recovery. Use the canonical active stack instead: Composio where orchestration is needed; GitHub, Netlify, Notion, Supabase, Tavily, Buffer, DataForSEO, OpenArt, Placid, Google Search and Google Analytics for their specialist capabilities. Historical Make references are provenance only and must never reactivate authority.

## Runner-capacity / queue saturation recovery

Fingerprint: `delivery|runner-capacity|autorecovery|v1`.

When exact-head Required/BRAIN/CodeQL checks are queued because GitHub Actions runner capacity is unavailable or saturated:
- classify the state as external execution-capacity blockage, not code failure;
- preserve the exact candidate, writer lease, auto-merge intent and obligation lineage;
- do not create a duplicate recovery PR merely to escape the queue;
- do not weaken branch protection, skip Required/BRAIN/CodeQL, or admin-merge around the gate;
- retry only cancelled/failed recovery-supervisor work when a bounded retry is safe;
- keep queued healthy current-head checks authoritative and let the same lineage resume automatically when runner capacity becomes available;
- log the boundary and latest verified checkpoint so the next capable agent can continue without user prompting;
- `BLOCKED_HARD_BOUNDARY` is valid only while external runner capacity prevents execution and no safe autonomous action remains; it never converts the obligation into done.

Queue pressure is transport/runtime capacity state, not evidence that the candidate is wrong.

## Runner-capacity terminal closure

Fingerprint: `delivery|runner-capacity|live-closure|v1`.

When recovering a delivery lineage after queue saturation, metadata rejection, or main drift:
- validate `Obligation-ID`, `Delivery-Lane`, `Candidate-Type` and `Base-SHA` before expensive CI;
- when reconciliation is required, rebuild from current main using full-main-union semantics instead of overlaying only the latest main commit;
- preserve all previously proven learning, borging and regression coverage; recovery is additive;
- require exact production/provider commit readback before claiming `LIVE_BEWEZEN`;
- treat fail-closed admission or classification errors as learning signals to repair in the same lineage, never as justification to bypass gates.

Canonical proof: `brain/learning/2026-09-18-runner-capacity-live-closure-v1.json`.


## Successor completeness / branch-cleanup guard

Fingerprint: `delivery|successor-pr|coverage-integrity|v1`.

A closed predecessor and a merged successor do not by themselves prove that the predecessor is disposable. Before declaring a lineage fully superseded or deleting its branch:
- compare predecessor-only changed-file deltas against successor and current `main`;
- verify executable-test → workflow/classifier coverage explicitly;
- preserve required security, governance, documentation and skill deltas;
- treat squash-diverged ancestry as non-authoritative for content completeness;
- keep the obligation recoverable until every required predecessor-only delta is either present on current `main` or explicitly retired with evidence.

Reference production recovery: PR #2158 / merge `7d0442b517c80c51f69ebcaba6328d731a309459`.

## GitHub obligation terminalization

Fingerprint: `github|delivery-state-machine|parallel-build-serialized-landing|v1`.

When repository delivery reaches merge, continuity ownership remains active. Resume the same obligation until the canonical `Obligation Terminal Closure` workflow proves main containment, canonical production/runtime readback, applicable learning-to-skill projection, immutable terminal evidence and writer-lease release. Only the resulting machine-readable terminal state (`LIVE_BEWEZEN`, `ROLLED_BACK_GREEN` or evidenced `BLOCKED_HARD_BOUNDARY`) may end the lineage. Never create a new recovery PR merely because post-merge readback is still running.


## Terminal Supabase supersession — retired SQL is not deployed SQL (22 October 2026)

Fingerprint: `delivery|terminal-closure|retired-superseded-migration-lineage|20261022-v1`.
During the existing `Obligation Terminal Closure` traversal, a closed/unmerged
predecessor with SQL migrations is admissible only after the direct immutable
`Supersedes: <PR>` link, a retired writer lease, adoption of **every** exact
migration path in the protected merged successor, and Git blob parity between
that successor and current protected main. Historical draft SQL bytes may differ
and remain audit evidence, never an independent production source. Unknown paths,
unmerged current candidates, conflicting merged source blobs, missing provider
APPLIED evidence and missing ACL/tenant evidence fail closed. Preserve the one
existing terminal controller, incident #4681, all mandatory downstream readback,
and the executable negative regression in
`tests/brain-terminal-migration-identity-v1.test.mjs`.

## Mandatory material-run closure gate

Fingerprint: `powerhouse|material-run|closure-artifacts|required|v1`.

For every material repository-backed chat/agent execution, durable closure is part of the execution itself. Required CI must fail closed unless the same candidate contains: canonical Brain learning, an append-only activity/development ledger event, and human-readable change/learning documentation. Policy text, a chat statement, or a local skill result is not evidence that closure happened.

The runtime sequence is mandatory: material action → Brain learning → activity ledger → human documentation → deterministic skill projection → protected delivery → production/provider readback → next-agent discoverability. A missing closure artifact is `WRITEBACK_INCOMPLETE`, never terminal success.

## Exact-head terminal recovery observability

Fingerprint: `github|chat-terminal-recovery|exact-head-observability|v1`.

When continuity/recovery touches GitHub delivery:
- under `pipefail`, avoid producer pipelines whose bounded consumer intentionally `break`s; use process substitution or an equivalent that cannot convert expected early-consumer completion into SIGPIPE failure;
- classify jobless failed workflow runs as YAML/workflow-parse incidents before product-code diagnosis;
- `github_main` terminal proof requires `production_observed_sha === main_sha`;
- preserve HTTP status and a sanitized response body for terminal writeback failures before fail-closed exit;
- keep the same chat/agent lineage alive through exact-head BRAIN + CodeQL + Required, protected merge, production readback, canonical learning/prevention writeback, skill projection readback and writer-lease release.

Canonical source: `brain/learning/2026-09-19-chat-github-terminal-recovery-prevention-v1.json`.
- For GitHub tree-based reconcile, `base_tree_sha` is mandatory and must equal the tree SHA of the exact current-main parent. Never create a replacement root tree from only the touched files. Before moving the branch ref, enforce expected changed-file/deletion budgets; repository-wide amplification is fail-closed and must leave main untouched.

## Fast terminal delivery / predictive critical path

Fingerprint: `delivery|fast-terminal|critical-path|v2`.

Speed is a governed engineering objective, not permission to skip evidence. Every material chat/agent must minimize **time-to-terminal-proof** while preserving exact-head, security, protected merge and production/provider readback.

Mandatory:
- compute the likely delivery critical path before mutating: admission → classifier → affected cheap tests → independent expensive gates → landing → production readback → writeback;
- run cheap fail-fast metadata/schema/classifier/security checks before expensive browser, full-build, CodeQL or provider work;
- fan out independent expensive gates as soon as cheap admission is green; do not serialize unrelated work;
- never redispatch a healthy exact-head gate merely because another gate is queued/running;
- do not chase every main movement while CI is healthy; keep building/testing in parallel and reconcile **once at the terminal landing boundary** onto the freshest current main when `behind_by > 0` or overlap requires it;
- terminal reconciliation must be full-current-main-union, bounded by expected changed-file/deletion budgets, followed by exact-head re-proof;
- if a canonical production-readback run is already terminal but non-green, immediately attempt authoritative current-production descendant proof instead of waiting/retrying the known failed run;
- prefer event-driven continuation and bounded polling; polling windows must have an explicit evidence purpose and small cadence;
- reuse deterministic caches/artifacts where supported, keyed by exact candidate SHA plus dependency/lockfile identity; never reuse stale evidence as gate proof;
- predict hot-surface collisions from changed paths, obligation/lease ownership, historical gate duration and main-movement velocity, and serialize only the short conflicting boundary;
- record delivery latency and avoidable-work metrics so future planning can choose the lower-cost/faster path automatically.

Required metrics: `time_to_first_failure`, `time_to_required_green`, `time_to_protected_merge`, `time_to_production_proof`, `queue_wait_seconds`, `duplicate_gate_dispatch_prevented_count`, `main_reconcile_count`, `known_failed_readback_wait_avoided_seconds`, `critical_path_seconds`.



## Universal error + live learning closure v2

Fingerprint: `powerhouse|error-live|semantic-learning-closure|required|v2`.

This is mandatory for every current and future chat, agent, workflow and Powerhouse execution node.

- Every material error is written durably in the same obligation lineage with a stable fingerprint, concrete symptom/failure class, root cause (or an explicit still-open root-cause obligation), failed approaches where relevant, fix/recovery, regression/test evidence and a machine-actionable prevention rule.
- A known fingerprint must be reused before inventing a fresh diagnosis. Repeating the same error without reusing or strengthening the prior prevention is itself a learning failure.
- Presence of a learning file is not sufficient. Required must fail closed when the learning is checkbox-only and lacks semantic root-cause, prevention and evidence content.
- Every material delivery also carries activity/development ledger evidence and human-readable documentation in the same lineage.
- After protected merge, `LIVE_BEWEZEN` is forbidden until production/provider readback is verified, outcome evidence is present, canonical learning is durable, automatic skill projection is green/read back, and terminal evidence releases the writer lease.
- Terminal evidence is part of the learning loop: live success, recovery and failure outcomes must remain discoverable by the next worker; no chat-local success claim may outrank the canonical evidence.
- If a prevention can be machine-enforced, prefer code, tests, constraints, CI/runtime assertions or policies over prose-only guidance.

Canonical enforcement: `scripts/brain/material-writeback-closure-guard.mjs`, `.github/workflows/required-test.yml`, `.github/workflows/powerhouse-skill-projection.yml`, and `.github/workflows/obligation-terminal-closure.yml`.


## Runner-aware simultaneous development

Fingerprint: `github|ci-admission|single-flight-runner-budget-v1`.

Every chat and agent treats GitHub runner capacity as a shared governed resource. Independent obligations may build simultaneously, but identical obligation/head work is deduplicated before dispatch. Native PR events and recovery dispatches for Required/BRAIN are one logical single-flight lane. Recovery reuses the current lineage; it never amplifies runners or starts repository-wide scans from feature-branch pushes.


## Channel semantic isolation before scoring

Fingerprint: `content|channel-semantic-isolation|personal-company|v1`.

Channel identity is a hard eligibility invariant before recommendation scoring or creative generation. A personal-source recommendation may never become eligible for `linkedin_company`; the company lane rejects personal targets/personal-truth evidence and must materialize its measurable canonical campaign link before generation. `linkedin_personal` final copy must itself preserve a concrete first-person event and verified source anchors; metadata-only personal truth is insufficient. If either invariant fails, remain fail-closed and regenerate/recover within the same canonical lineage. Production proof for this control is recorded in `brain/evidence/2026-09-20-content-channel-semantic-isolation-v1-production.json`.


## Terminal autonomous reconciliation

Fingerprint: `terminal-autonomous-reconciler-v1`.

Every chat, agent and runtime worker treats terminal control-plane health as a fail-closed invariant, not as a dashboard convenience.

- `GREEN_STALE` is never terminal green; re-run the existing canonical production-truth reconciler.
- An `ESCALATED` reconciliation job blocks overall control-plane health until it is resolved or has an evidenced hard boundary.
- A stale `PLANNED` operation blocks health. Automatically requeue only internal work that is explicitly side-effect-free with `execution_resilience.side_effect_state=NOT_STARTED`; unknown/external side effects remain fail-closed.
- Never auto-fulfil an obligation merely to obtain zero-open counts. Fulfilment requires actual outcome/readback evidence.
- Production-project health and Supabase preview/branch migration health are separate signals; a preview `MIGRATIONS_FAILED` state must create/reconcile drift but must never cause destructive production rollback by inference.
- A proven optimization at its configured safe lower bound is terminal/idempotent. Do not manufacture an impossible smaller challenger; `PROVEN_OPTIMIZATION_FLOOR_IS_TERMINAL_NO_OP`.
- Material contradictions between evidence fields (for example blocker active while promotion + production readback are proven) are themselves defects and must remain visible until reconciled.
- Reuse `public.powerhouse_terminal_control_plane_health_v1` and `public.powerhouse_terminal_autonomous_reconcile_v1`; do not create a second health truth or recovery scheduler.

Canonical source: `brain/learning/2026-09-20-terminal-autonomous-reconciler-v1.json`.


### Terminal health lifecycle v2

- Current runtime health and historical proof are separate. Only an explicitly versioned desired state with `desired_state.lifecycle=RETIRED` is excluded from current truth health.
- Retirement preserves the historical `brain_production_truth`; never create a fresh observation just to turn a retired proof green.
- Current `BLOCKED` obligations and active `GREEN_STALE`, `DRIFTED`, or `UNKNOWN` production truth keep `control_plane_healthy=false`.
- An ESCALATED reconciliation can auto-resolve when its underlying operation is already terminal (`VERIFIED` or `COMPENSATED`).
- A historical `selftest-*` may be compensated only when it is still `PLANNED`, older than 24h, `dispatch_generation=0`, and has no `remote_ref`; compensation means “did not execute”, never “succeeded”.
- Use the same canonical reconciler and health view. Do not create a parallel lifecycle monitor.


### PostgreSQL view upgrade compatibility

Fingerprint: `postgres-view-replace-upgrade-column-order-v1`.

- Fresh-schema preview success is not sufficient proof for `CREATE OR REPLACE VIEW` changes.
- Preserve every existing output column name and order as an immutable prefix. Append new columns only at the end.
- Never rely on PostgreSQL to reinterpret a shifted output column as a rename; production will reject this with `42P16`.
- A drop/recreate view migration requires explicit dependency analysis and is not the default repair.
- Release verification for view evolution must include an upgrade-path replay against the previous canonical view shape.


## Live System Map registration

Fingerprint: `powerhouse-canonical-system-map-agent-update-contract-v1`.

Every current and future material chat, agent, workflow, skill or autonomous capability must remain discoverable in the one canonical System Map. The human authority is Notion page `3dcda36a-ac8a-8152-be3d-edbb32b06239`; the machine manifest is `platform/system-map/canonical-system-map.mjs`; the operator surface is the `Systeemkaart` tab in Powerhouse Control Center.

Mandatory:
- read the existing System Map before structural work;
- reuse an existing component/agent before creating a new one;
- on create/rename/retire/rewire, update identity, owner, domain, inputs, outputs and relations in the same lineage;
- emit runtime evidence with actor identity so active chats/agents/workflows appear automatically;
- keep repository inventories for skills, agent-fabric modules, Netlify functions, Supabase Edge Functions and GitHub workflows synchronized;
- require System Map read-after-write before a structural change may be `LIVE_BEWEZEN`.

A material component that exists in execution but not in the canonical System Map is `SYSTEM_MAP_WRITEBACK_INCOMPLETE`, not done.


## Interaction proof and public i18n prevention

Fingerprint: `pricing-toggle-i18n-runtime-20260924-v1`.

For user-visible toggles, tabs, billing switches and language controls:
- marker-presence is never functional proof; require state-change proof by executing the actual click/change and asserting the resulting user-visible state;
- candidate route health and generic browser smoke tests do not replace interaction-specific evidence;
- public website language switching uses static localized routes as the primary path, not runtime translation-provider availability;
- localized routes must have explicit routing coverage and be verified in the production browser;
- an English production proof must confirm `html lang=en`, visible English copy, absence of the known Dutch source heading, and absence of the runtime translation failure message;
- runtime/cache version changes must update exact-version regressions in the same lineage;
- never claim `LIVE_BEWEZEN` for an interaction incident until the exact interaction has passed browser-level production proof.

Canonical verifier: `tools/site-shell/verify-pricing-i18n-production.mjs`.
Canonical retrospective: `docs/changes/pricing-i18n-incident-retrospective-20260924-v1.md`.


## Netlify deploy-auth terminal boundary

Fingerprint: `netlify-deploy-auth-hard-boundary-20260924-v2`.

For Bedrijfsgeheugen production delivery:
- a Netlify MCP `401 Unauthorized` is transport/authentication failure, never evidence that pricing, i18n or application code is wrong;
- after one authoritative 401 readback, do not repeatedly mutate app code or blindly rerun the same stale credential;
- first obtain a fresh Netlify deploy authorization through the connected Netlify account;
- if the canonical environment cannot safely persist that fresh authorization into GitHub Actions and the direct artifact runner cannot reach the provider, classify the state as `BLOCKED_HARD_BOUNDARY`;
- the only valid next authority in that state is account-level reauthorization/credential rotation; never embed proxy credentials in repository files, PR text, workflow inputs, logs, documentation or chat output;
- preserve the exact current-main production artifact and SHA so deployment resumes without rebuilding unrelated code;
- after credential recovery, rerun the canonical Production Source Snapshot and require exact `release.json` SHA plus browser-level pricing/i18n proof before `LIVE_BEWEZEN`;
- write the incident, failed transport routes, evidence IDs and prevention into Brain learning, ledger, documentation and skill projection in the same delivery lineage.

A fresh credential existing only transiently in a connector is not equivalent to durable deployment authority.


## Static i18n provider build fallback

Fingerprint: `static-i18n-provider-fallback-regression-20260924-v2`.

- Build-time external translation is enrichment, not website publication authority, while the canonical runtime i18n fallback exists.
- A deterministic provider 4xx must fail fast; do not waste retries that cannot change the outcome.
- Provider error diagnostics may include only bounded sanitized response text/status, never credentials.
- Always emit locale routes; mark untranslated static English with `data-bg-static-translated="false"` so runtime translation can take over.
- Never claim English fixed merely because Netlify published. Require production browser proof on the actual language switch and `/en/prijzen`.


## Production pricing/i18n interaction gate

Fingerprint: `production-readback-pricing-i18n-browser-gate-20260924-v1`.

- Generic 200/route smoke is insufficient for pricing or language-switch incidents.
- Canonical Production Release Readback must execute `tools/site-shell/verify-pricing-i18n-production.mjs` after exact deploy identity is observed.
- Required visible behavior: lifecycle-stage click, plan-group click, monthly/yearly switch, NL→EN navigation, `/en/prijzen`, `html lang=en`, visible English pricing text and no known Dutch pricing H1.
- Workflow changes to the readback itself must force one pricing-browser proof on introduction.
- Only exact SHA + successful interaction proof may close the incident as `LIVE_BEWEZEN`.


## Pricing dual-controller visible-state parity

Fingerprint: `pricing-inline-rescue-visible-state-parity-20260924-v1`.

When multiple pricing interaction controllers can touch the same lifecycle or plan-group state, they must apply one identical visible-state tuple: `hidden`, inline `style.display`, `aria-hidden`, active class, `aria-selected` and keyboard `tabIndex`. Never let one controller clear only `hidden` while another has left inline `display:none`.

Production proof must wait for the canonical pricing runtime readiness marker and then execute the actual click. Route 200, marker presence or DOM mutation alone are not completion.


## Pricing runtime build preservation

Fingerprint: `pricing-runtime-build-preservation-20260924-v1`.

A pricing runtime present in repository source is not proof that production contains it. Full-page/V18 build transforms may replace markup outside the canonically restored pricing section.

Mandatory:
- pricing build integrity restores `#pakketten` plus the canonical inline pricing controller and versioned rescue runtime;
- post-transform restore must fail closed if either runtime is absent;
- production verification waits for the rescue readiness marker and then executes actual pricing clicks;
- never diagnose a missing readiness marker as a click-handler bug before checking the built-page preservation contract.


## Pricing lifecycle browser-visible state

Fingerprint: `pricing-lifecycle-visible-state-20260924-v1`.

- A selected pricing stage is not proven by aria state alone; its panel must be browser-visible.
- Active lifecycle panels explicitly remove `hidden` and force visible display through the rescue state layer.
- Inactive panels explicitly remain hidden.
- Production readback is the terminal oracle: the actual lifecycle click must make the matching panel visible before release closure.


## GitHub OIDC Netlify deploy transport

Fingerprint: `netlify-github-oidc-deploy-bridge-20260924-v1`.

- Do not depend on a long-lived GitHub secret for expiring Netlify MCP proxy credentials.
- Production Source Snapshot acquires deploy transport just-in-time with GitHub Actions OIDC.
- The bridge must validate exact issuer, audience, repository, `refs/heads/main`, and exact workflow reference before releasing transport.
- Store deploy transport encrypted in a backend secret store; the current canonical bridge uses Supabase Vault plus a service-role-only RPC.
- Mask the returned transport before writing it to `GITHUB_ENV`; never print it, commit it, attach it as an artifact, or expose it to the user.
- Exact Netlify SHA plus pricing/i18n production browser proof remain mandatory for `LIVE_BEWEZEN`.


## Netlify provider build fail-fast diagnostics

Fingerprint: `netlify-provider-build-failfast-diagnostics-20260924-v1`.

- Successful deploy submission is not proof that the provider build is healthy.
- Capture `deployId` and `buildId` from the authorized Netlify transport output.
- Poll provider deploy state before waiting for public `release.json`.
- When provider state is `error`, emit only sanitized allowlisted build/deploy metadata and fail immediately.
- Never log the OIDC deploy proxy or any secret values.
- Provider `ready` is still not terminal closure: exact SHA and pricing/i18n browser proof remain required.


## Netlify terminal deploy completion

Fingerprint: `netlify-terminal-deploy-wait-v1`.

- A production transport command being accepted or started is not deployment success.
- Canonical Production Source Snapshot must wait for the Netlify provider-side deploy to reach terminal completion; do not use `--no-wait` in this production path.
- Only after provider-terminal completion may exact `release.json` SHA/context/deploy-id proof and production browser interaction proof run.
- If the deploy fails, surface the provider-terminal failure in the deploy step rather than masking it as a later generic SHA timeout.
- `LIVE_BEWEZEN` still requires exact production SHA plus the relevant user-visible browser gates.

## Netlify OIDC linked-build fallback

Fingerprint: `netlify-oidc-linked-build-fallback-20260924-v1`.

- Production delivery order is: bounded Git-linked wait → OIDC linked-repository build for `main` → bounded exact-SHA wait → MCP deploy fallback.
- Netlify credentials remain server-side in the OIDC bridge; workflow logs may expose only non-secret build/deploy identifiers.
- A green transport command is never equivalent to production success.
- Closure still requires exact `release.json` SHA/context plus pricing/i18n browser proof.


## Netlify Vault proxy expiry hard boundary

Fingerprint: `netlify-vault-proxy-expiry-hard-boundary-20260924-v1`.

When the canonical production flow shows both:
- linked-build trigger `ok=false`; and
- Netlify MCP fallback `401 Unauthorized`;

treat this as deploy-authentication failure caused by stale/expired provider authority, not as application, pricing, SEO or i18n failure.

Mandatory behavior:
- do not mutate website or application code unless separate evidence proves a code defect;
- do not blindly rerun the same stale credential;
- credential recovery must happen through an authorized secret-store-native rotation path;
- never copy transient provider credentials into repository files, PR bodies, workflow inputs, logs, docs or chat;
- preserve the exact current-main artifact/SHA while delivery authority is unavailable;
- after credential recovery, rerun canonical Production Source Snapshot and require provider success + exact `release.json` SHA/context/deploy-id + production browser proof before `LIVE_BEWEZEN`.

Canonical evidence: production snapshot run `36010221414`, readback run `36010220920`.
Canonical regression: `tests/brain-netlify-vault-proxy-expiry-hard-boundary-v1.test.mjs`.


## Netlify build-script syntax gate

Fingerprint: `pricing-build-integrity-regex-syntax-20260924-v1`.

For every Node script referenced by the canonical `netlify.toml` build command:
- run `node --check` before merge;
- treat provider build exit code 2 as a parse/build-contract failure until reproduced;
- reproduce the exact Netlify build command before changing application behavior;
- use template literals or otherwise safe quoting for regex strings containing both single and double quote characters;
- retain exact production SHA + provider + browser proof before `LIVE_BEWEZEN`.

Canonical regression: `tests/brain-pricing-build-integrity-node-syntax-v1.test.mjs`.


## Pricing mobile primary-control visibility gate

Fingerprint: `pricing-mobile-lifecycle-tabs-visible-20260924-v1`.

For pricing lifecycle controls on mobile:
- every primary lifecycle option must be directly visible without horizontal scrolling;
- use wrapped labels and at least 48px touch height;
- production browser proof must use normal clicks at 390px width; never force-click around an offscreen/hidden control;
- if a selector exists in DOM but Playwright cannot visibly click it, treat this as a UI contract failure, not a test flake.

Canonical regression: `tests/brain-pricing-mobile-lifecycle-tabs-visible-v1.test.mjs`.

## Pricing interaction section build preservation

Fingerprint: `pricing-interaction-section-build-preservation-20260924-v1`.

For the pricing production build:
- treat `section#prijzen-pakketten` and `section#pakketten` as one atomic preservation boundary;
- V18/full-page transforms may not be trusted to preserve pricing interaction attributes outside `#pakketten`;
- after transforms, restore both canonical sections from the captured pre-build source;
- fail the build if lifecycle selectors, lifecycle panels, plan-group tabs or monthly/yearly billing selectors are missing;
- source presence is not terminal proof: the production browser must click the actual lifecycle, plan and billing controls and prove visible-state changes;
- keep static localized public routes as the canonical public i18n path and verify the English pricing route in the same browser gate.

Canonical learning: `brain/learning/pricing-interaction-section-build-preservation-20260924-v1.json`.
Canonical regression: `tests/brain-pricing-runtime-build-preservation-v1.test.mjs`.
Canonical browser verifier: `tools/site-shell/verify-pricing-i18n-production.mjs`.


## Derived metric compatibility

Fingerprint: `company-ledger-verified-value-semantics-20260924-v1`.

When introducing a stricter evidence-backed metric on top of an existing Powerhouse aggregate:
- do not silently tighten or redefine the established aggregate contract;
- keep legacy economics compatible unless a separately versioned migration explicitly changes it;
- model the stricter metric with its own eligibility set and field/read-model;
- prove both old aggregate semantics and new strict semantics in one regression fixture;
- treat a main-baseline regression discovered by an unrelated delivery lane as inherited baseline evidence, then repair the baseline separately before re-proving the blocked candidate.

For Verified Value Created specifically, `verifiedValueByProblem` requires executed + verified + evidence, while `economics.realizedValue` retains verified-value ledger compatibility.


## GitHub Actions queue-storm prevention

Fingerprint: `actions-queue-storm-guard-20260924-v1`.

For Powerhouse delivery recovery:
- repository-wide recovery must never run on every push to `main`;
- recovery scanning is scheduled/manual only, currently every 15 minutes;
- open the repository circuit breaker when active/queued/pending/waiting/requested Actions work reaches 20;
- recover at most one PR per supervisor cycle;
- suppress duplicate Required/BRAIN dispatch while equivalent work is already active;
- enforce one canonical open PR per `Obligation-ID`; close superseded duplicates before retriggering admission;
- never mutate the active candidate while exact-head checks are running unless a concrete failing gate requires a corrective commit;
- classify recovery-supervisor workflow changes and their regression tests as website control-plane changes so CI-only recovery fixes do not launch public-site browser crawls;
- keep the prevention in Brain learning, regression tests, development ledger and this skill together;
- only claim terminal completion after exact-head Required, BRAIN, CodeQL and Skill Projection succeed, protected merge completes, and `main` readback confirms the guard.

Canonical implementation: `.github/workflows/powerhouse-delivery-recovery-supervisor.yml`.
Canonical learning: `brain/learning/actions-queue-storm-guard-20260924-v1.json`.
Canonical regressions: `tests/brain-actions-queue-storm-guard-v1.test.mjs` and `tests/delivery-powerhouse-supervisor.test.mjs`.


## Predict-before-dispatch queue governor

Fingerprint: `github|actions-queue-pressure-governor|predict-before-dispatch|v1`.

Every material chat/agent reads current Actions pressure and forecasts run fan-out before a repository mutation, retry, dispatch or recovery. Soft pressure starts at 12 active or 10 queued; hard circuit opens at 20 active or 20 queued; one action may not intentionally create more than 6 new runs. Under pressure: reuse exact-head work, keep one canonical obligation/PR, batch related writes, suppress optional CI and take only backlog-reducing recovery actions. Healthy current-head work is never cancelled for age alone.

## Obsolete Actions-run identity

Fingerprint: `github|actions-obsolete-run-identity|sha-bound|v1`.

Queue/run authority is bound to the exact run SHA, not merely to a branch name. A stale queued or in-progress run may be reaped only when its identity is provably obsolete: closed PR, PR-head mismatch, branch-head mismatch, missing non-main branch, or old main SHA. In-progress cleanup additionally requires at least 1800 seconds without update.

Unexpected candidate-head movement is fail-closed. Before a new head inherits authority, compare it to the last trusted head and verify that the diff is exactly the intended recovery delta. Never silently follow a moved branch.


## Noindex utility SEO scope

Fingerprint: `seo-login-noindex-public-scope-20260924-v1`.

- Authentication/login utility routes that are explicitly `noindex` stay outside public SEO and sitemap inventory.
- Model them explicitly as valid internal utility destinations rather than forcing them into indexable SEO scope.
- Technical SEO may exempt only explicitly classified utility destinations; unknown non-indexable internal targets remain failures.
- Fix the shared route classifier and its consumers, never index a utility route just to silence a sitemap/link gate.

Canonical learning: `brain/learning/seo-login-noindex-public-scope-20260924-v1.json`.
Canonical regression: `tests/brain-seo-login-noindex-scope-v1.test.mjs`.

## Delivery control-plane scale & supersession

Fingerprint: `delivery-control-plane-open-pr-scale-supersession-v1`.

For every GitHub-backed Powerhouse delivery:
- candidate discovery over open PRs must be complete, paginated and bounded; never assume one `per_page=100` response is the full candidate set;
- synchronous GitHub CLI/API reads that can grow with repository state must set an explicit safe output buffer and must fail with concise evidence rather than dumping an unbounded payload;
- an explicit same-obligation successor may move the predecessor to `SUPERSEDED`, but `SUPERSEDED` and `CLOSED` are non-terminal delivery states;
- never map predecessor closure, successor creation, queued checks, auto-merge or merge alone to `LIVE_BEWEZEN`;
- terminal truth remains exact lineage → protected merge → production/provider readback → learning/skill projection → terminal evidence;
- successor recovery must preserve the predecessor's required content, tests, governance and documentation and must declare `Supersedes: <PR>` on the same `Obligation-ID`;
- when repository scale grows, admission correctness has priority over cheap single-page shortcuts: missing an open conflicting/same-obligation candidate is a control-plane integrity defect.

Canonical regression: `tests/brain-delivery-control-plane-scale-supersession-v1.test.mjs`.
Canonical learning: `brain/learning/2026-09-24-delivery-control-plane-open-pr-scale-supersession-v1.json`.


### Stale GitHub queue autorecovery

Fingerprint: `delivery|stale-queued-no-open-pr|autoreap|v1`.

Repository queue health is part of terminal delivery correctness. Old queued runs may not accumulate indefinitely behind current work.

Mandatory:
- the canonical repository janitor runs hourly and paginates the full open-PR set;
- never treat repository queue length as code failure without separating current-head jobs from stale/no-owner jobs;
- preserve `main`, every current head of an open PR, and all `in_progress` work from TTL-based cleanup;
- a non-main `queued` run with no open PR may be cancelled automatically after 6 hours because it has no current delivery authority; a future reopen/successor must emit fresh exact-head checks;
- stale-run cleanup must be read back and logged; cancellation is queue hygiene, not obligation completion;
- queue autorecovery must never weaken Required/BRAIN/CodeQL/production-readback gates for the current canonical successor.

Regression: `tests/brain-delivery-stale-queue-janitor-v1.test.mjs`.
Learning: `brain/learning/2026-09-24-delivery-control-plane-open-pr-scale-supersession-v1.json`.


### Prevention-fix integrity

Fingerprint: `delivery|prevention-fix|workflow-integrity|v1`.

A fix to the delivery/control-plane is itself production-critical code and must be protected against self-corruption.

Mandatory:
- rebuild complex workflow recovery from a known-clean canonical source when structural text has become suspect;
- prefer JSON-per-record transport between GitHub CLI and shell over delimiter-based parsing;
- do not trust a prevention patch merely because the intended logic is present; also assert structural uniqueness and syntax-safe composition;
- every self-healing or janitor change requires a regression that checks the integrity of the workflow that performs the healing;
- when a fix introduces a second defect, record both the original root cause and the fix-induced defect in the same canonical learning lineage, including failed approach and prevention.

Regression: `tests/brain-delivery-janitor-workflow-integrity-v1.test.mjs`.
Learning: `brain/learning/2026-09-24-delivery-control-plane-open-pr-scale-supersession-v1.json`.
## Feature-live versus exact-main proof

Fingerprint: `powerhouse|production-descendant-proof|v1`.

- A feature may be LIVE_PROVEN when the provider production commit is a verified descendant of the feature merge and the deployed source readback contains the feature.
- “Current main is live” is stricter: provider `commit_ref` must equal the current protected `main` SHA.
- Never reject a valid feature-live proof only because production has advanced beyond the feature merge; verify ancestry instead.
- Never claim exact-main parity from ancestry alone.
- Provider state must be `ready` and context must be `production`; preview state is not production proof.

## Material writeback and learning closure

Fingerprint: `powerhouse|material-writeback-complete-lineage|v1`.

Every material candidate must carry in the same lineage:
- Brain learning;
- activity/development ledger event;
- human-readable documentation;
- reusable prevention semantics;
- regression/historical replay evidence when learning canonicalization requires it.

## Canonical stale-production recovery

Fingerprint: `powerhouse|stale-production-canonical-snapshot|v1`.

When protected main has the intended feature but Netlify production is stale, reuse the canonical Production Source Snapshot; never create a second deploy authority.

## Canonical PR continuity during zero-diff reconciliation

Fingerprint: `github|same-pr|zero-diff-autoclose-recovery|v1`.

Preserve the obligation delta before moving a branch ref; after replay verify branch head and PR state, reopen the same canonical PR when GitHub auto-closes a transient zero-diff state, and re-prove exact-head gates.

## Netlify linked skip continuity

Fingerprint: `netlify|linked-skip|same-authority-fallback|v1`.

If the canonical Git-linked production trigger is skipped by Netlify:
- keep the same obligation and deployment authority;
- treat `Skipped` as an incomplete transport outcome, never as LIVE;
- continue through the existing authorized exact-source fallback when available;
- retain exact source identity and provider readback requirements;
- never fork to an ad-hoc manual deploy path merely because the linked build was skipped.



## Pricing terminal recovery integrated closure

Fingerprint: `pricing-terminal-recovery-postmortem-20260924-v1`.

For pricing/i18n recovery, treat terminal delivery as one composed contract:
- preserve `section#prijzen-pakketten` and `section#pakketten` atomically;
- public locale authority is the static route prefix, never stale persisted public state;
- noindex authentication pages are explicit utility destinations, not indexable SEO routes;
- queued/pending CI is not evidence of a code defect and must not trigger proof-only candidate mutation;
- material recovery must include Brain learning, append-only ledger and human-readable documentation in the same lineage;
- terminal success requires protected merge + provider production identity + user-visible browser behavior;
- use ancestry for feature-live when production advanced beyond the feature merge; reserve SHA equality for exact-current-main claims;
- keep one canonical deploy authority and one canonical obligation lineage.

Canonical postmortem: `brain/learning/pricing-terminal-recovery-postmortem-20260924-v1.json`.
Canonical documentation: `docs/changes/pricing-terminal-recovery-postmortem-20260924-v1.md`.

## Mobile primary-control actionability

Fingerprint: `pricing-mobile-lifecycle-offscreen-click-v1`.

For mobile public surfaces, a primary decision control must be directly actionable without depending on hidden horizontal overflow. DOM presence, ready markers and synthetic events are not functional proof. Preserve real browser click/tap verification on the actual mobile viewport. If a primary tab strip pushes later choices offscreen, prefer a visible wrap/grid arrangement unless deliberate horizontal navigation has its own explicit discoverability and interaction proof.

Regression: `tests/brain-pricing-mobile-lifecycle-actionability-v1.test.mjs`.


## Re-runnable exact-main production proof

Fingerprint: `production-readback-manual-exact-main-v1`.

- Production proof must be re-runnable without mutating product code or creating dummy commits.
- `Production Release Readback` exposes `workflow_dispatch` and manual dispatch always requires exact deployment identity plus browser verification.
- Manual exact-main proof always includes `/prijzen`, including the pricing lifecycle and static-English interaction contract.
- A superseded/cancelled readback is non-terminal even when the job shell ends green; skipped functional proof is not proof.
- Concurrency may cancel stale readbacks, but the newest canonical main can always be explicitly re-proven.
- Never manufacture terminal status from a non-deployment readback when the functional browser gate was skipped.

Regression: `tests/brain-production-readback-manual-exact-main-v1.test.mjs`.
Learning: `brain/learning/production-readback-manual-exact-main-20260924-v1.json`.


## Terminal browser-proof refresh

Fingerprint: `pricing-i18n-terminal-readback-refresh-v1`.

If production runtime is already merged but the canonical functional proof was cancelled, skipped or raced a provider deployment:
- do not weaken the verifier and do not use force-clicks or DOM-click bypasses;
- prefer manual exact-main readback when dispatch is available;
- when the active connector cannot dispatch workflows, a versioned operational refresh of the canonical readback workflow is permitted only as a documented recovery candidate with no product behavior change;
- the recovery must carry Brain learning, human docs, ledger evidence and protected CI;
- terminal proof still requires exact production SHA/provider deploy identity and the real production browser interaction.

Learning: `brain/learning/pricing-i18n-terminal-readback-refresh-20260924-v1.json`.


## Production route body-readiness retry

Fingerprint: `production-route-body-readiness-retry-v1`.

When exact production SHA is already proven but the generic browser route verifier hits a transient Playwright `TimeoutError` during navigation/body readiness:
- retry the complete route observation on a fresh page;
- maximum three attempts with bounded backoff;
- retry only `TimeoutError`;
- all other errors fail immediately;
- exhaustion remains terminal;
- never skip the route gate or pricing/i18n proof because deployment identity is already green.

Regression: `tests/brain-production-route-body-readiness-retry-v1.test.mjs`.
Learning: `brain/learning/production-route-body-readiness-retry-20260924-v1.json`.


## Production browser stable-scroll before click

Fingerprint: `pricing-production-stable-scroll-before-click-v1`.

When a production browser proof sees a real control but Playwright `scrollIntoViewIfNeeded()` times out waiting for stability:
- distinguish auto-scroll/actionability instability from product-runtime failure;
- use deterministic DOM `scrollIntoView({block:'center'})` only for positioning;
- keep the actual interaction as a real Playwright locator click;
- assert a non-zero actionable box before clicking;
- never use `force:true` or DOM `.click()` to manufacture a green proof;
- preserve exact production SHA/provider identity and rerun the same functional proof after the verifier fix.

Regression: `tests/brain-pricing-mobile-lifecycle-actionability-v1.test.mjs`.
Learning: `brain/learning/pricing-production-stable-scroll-20260924-v1.json`.


## Product-specific production readiness

Fingerprint: `pricing-production-runtime-readiness-v1`.

When a production browser proof has an explicit product/runtime-ready marker, that marker outranks generic page/body visibility as readiness authority.

Mandatory:
- wait first on the domain-specific runtime-ready contract;
- then require the concrete target control to become visible/actionable;
- do not fail a production proof solely because a generic `body` visibility wait times out while the product-specific runtime and content are present;
- preserve real user interaction proof after readiness: no `force:true`, no DOM `.click()`;
- keep exact production SHA/provider identity separate from interaction readiness and require both for terminal proof.

Regression: `tests/brain-pricing-mobile-lifecycle-actionability-v1.test.mjs`.
Learning: `brain/learning/pricing-production-runtime-readiness-20260924-v1.json`.


## Production route visible-surface proof

Fingerprint: `production-route-visible-surface-v1`.

For generic production route verification:
- do not use the `body` element's own Playwright `visible` state as the sole rendering sentinel;
- require body attachment, non-empty rendered text and at least one genuinely visible top-level content surface;
- continue to verify HTTP status, canonical identity, title, assets and page errors;
- keep functional browser verifiers separate and mandatory for critical interactions;
- never weaken a pricing/i18n click gate merely to compensate for a generic route sentinel false negative.

Regression: `tests/brain-production-route-visible-surface-v1.test.mjs`.
Learning: `brain/learning/production-route-visible-surface-20260924-v1.json`.


## Full-site browser sweep without queue amplification

Fingerprint: `standalone-visibility-bounded-concurrency-v1`.

When a required website gate verifies every public route across multiple viewports:
- preserve full route and viewport coverage;
- do not run hundreds of browser navigations serially when bounded concurrency can keep the same assertions;
- cap worker concurrency explicitly;
- retain a global fail-closed time budget;
- treat many PRs stuck on the same long browser step as shared CI queue amplification, not independent product defects.

Regression: `tests/brain-standalone-visibility-bounded-concurrency-v1.test.mjs`.


## Default terminal user answer + Dashboard writeback

Fingerprint: `delivery|terminal-user-handoff|dashboard-writeback|v1`.

A material Powerhouse delivery may not end with a user-facing list of remaining autonomous steps. Pending CI, auto-merge, deploy, readback, documentation, skill projection or dashboard registration are internal execution states.

Before the terminal answer:
- continue the same canonical lineage through protected merge/promotion and production/provider readback;
- write root cause, fix, regression, prevention and outcome to canonical Brain learning and ledger/docs;
- update/reconcile the relevant Powerhouse skill projection;
- register the terminal state and evidence in the existing Powerhouse current-state/dashboard and agent activity surfaces;
- read back those writebacks where the connector/runtime supports it.

The normal terminal user answer reports the terminal state and proof already completed. It does not return a "what now" list for work the node can perform itself.

Only an evidenced `BLOCKED_HARD_BOUNDARY` may return ownership to the user; it must name the exact external boundary, the smallest required human action, and the next safe action already prepared.


## Evidence-first closed-loop delivery

Fingerprint: `powerhouse-closed-loop-evidence-first-v1`.

For sales, content, social, growth, portal intelligence and autonomous improvement, Powerhouse uses one evidence-first lifecycle:

`signal → analysis → prediction → decision → execution → provider_readback → outcome → realized_value → calibration → next_decision`.

Mandatory truth gates:
- merge, deploy, dispatch, publication and provider acceptance are intermediate states, not terminal outcomes;
- every material stage carries an evidence reference;
- predicted/expected value is never stored as realized value;
- realized value requires observed external or business evidence;
- missing evidence remains open, blocked, outcome_pending or calibration_pending;
- replays are idempotent and stage progression remains contiguous;
- learning may change future policy only after outcome/calibration evidence exists;
- machine truth remains in Supabase; GitHub is the reproducible contract; Portal/Notion are human projections, not alternate truth authorities;
- LinkedIn direct publication/readback remains Composio-authoritative; Buffer cannot satisfy direct-publication truth gates;
- Instagram provider evidence must come from the governed direct provider path and Mira-only media rules remain mandatory.

Runtime health authority: `powerhouse_closed_loop_health_v1`.


## Historical Required failure — safe descendant terminal recovery

Fingerprint: `github|terminal-required-descendant-recovery|website-baseline|v1`.

A merged website obligation may not remain permanently nonterminal only because its historical `Required` run failed on a baseline assertion that has since been repaired in canonical `main`.

Recovery is permitted only when all of these are true:
- the original PR is merged and its merge SHA is an ancestor of current `main`;
- the original exact-head BRAIN gate remains green;
- applicable exact-head CodeQL remains green;
- the current-main website baseline suite passes, including the bounded full-route visibility regression;
- production/provider readback still proves the merged change is contained in live production;
- the terminal evidence records this as descendant regression recovery, never as retroactive exact-head success.

This rule exists to close stale verifier debt without weakening product gates or spawning duplicate recovery PRs.


## Production i18n fail-closed invariant

Fingerprint: `i18n-production-fail-closed-20260924-v1`.

For public localized production builds:
- resilience/backoff may retry provider failures but may never convert a production translation failure into `null` and continue;
- with `STATIC_I18N_NETWORK=1`, missing/incomplete translations are a build failure;
- an `/en/*` route is not production proof unless visible content is English;
- the known Dutch pricing H1 and `Switching language failed. Try again.` are hard negative oracles for the English pricing route;
- every i18n release must rerun the production browser verifier before `LIVE_BEWEZEN`.


## Public i18n canonical route symmetry

Fingerprint: `public-i18n-dutch-canonical-roundtrip-20260925-v1`.

For public website localization:
- Dutch is the canonical unprefixed route authority: `/`, `/prijzen`, `/over-ons`, etc.;
- English is the prefixed authority under `/en/*`;
- never generate or navigate to `/nl/*` as a canonical public destination;
- language switching must preserve the current logical path, query and hash in both directions;
- static build canonical, hreflang, og:url and internal-link rewriting must use the same locale mapper as the runtime switcher;
- legacy `/nl` URLs must 301 to the matching unprefixed Dutch route;
- terminal production proof for material i18n changes must exercise a real NL → EN → NL browser roundtrip and reject any Dutch `/nl/*` result.

Regression: `tests/brain-public-i18n-static-route-authority-v1.test.mjs`.
Canary: `tools/site-shell/verify-pricing-i18n-production.mjs`.
Learning: `brain/learning/public-i18n-dutch-canonical-roundtrip-20260925-v1.json`.


## Pricing rescue mutation-observer safety

Fingerprint: `pricing-rescue-observer-self-loop-20260925-v1`.

- A pricing recovery observer may not react to the runtime's own textContent updates.
- Whole-body `childList` observation must be filtered to newly added relevant pricing controls/panels before scheduling `syncFromDom()`.
- `ready-v3` must be observable by a real browser before pricing is considered interactive.
- Terminal production proof remains lifecycle click + plan tab + billing switch + NL/EN round trip.


## Deterministic production i18n cache

Fingerprint: `website|i18n|versioned-static-cache|v1`.

Production English localization must not require a live translation-provider call when the public source corpus is unchanged. The complete English translation map is a versioned repository artifact at `.cache/bg-static-i18n-en.json`.

Before delivery, run `node tools/site-shell/build-localized-routes.mjs --validate-cache`. It must prove every currently selected public source string has a non-empty cached English translation.

If source copy introduces new strings, update the cache in the same candidate lineage. Production remains fail-closed: never publish untranslated `/en/*` pages and never convert provider/cache failure into silent fallback.


## Production i18n cache authority

Fingerprint: `website|i18n|config-cache-authority|v2`.

The durable English translation artifact is `config/bg-static-i18n-en.json`. Never use `.cache/`, CI cache directories, Netlify cache storage, temporary folders or provider responses as production truth.

All deploy contexts are deterministic:
- `STATIC_I18N_NETWORK=0`;
- `STATIC_I18N_REQUIRE_CACHE=1`;
- missing source-string coverage throws `STATIC_I18N_CACHE_INCOMPLETE`;
- untranslated `/en/*` output is forbidden;
- translation providers may only be used in an explicit cache-generation/update workflow, never on the production critical path.

Before merge, run the canonical cache validator and preserve the existing NL→EN→NL production browser proof.


## Production build-oracle semantic parity

Fingerprint: `pricing-build-oracle-context-parity-20260925-v1`.

Production build oracles are executable product contracts. When pricing/Portal context semantics change, update source, regressions and pre-build integrity tokens atomically. Never restore retired copy merely to satisfy a stale oracle. After a Netlify build failure, isolate the first failing build command before changing runtime behavior.


## Atomic i18n cache authority migration

Fingerprint: `website|i18n|cache-authority-migration|atomic-fragments|v1`.

When moving static translation authority, migrate the base artifact **and every incremental patch fragment in the same candidate**. A path migration is incomplete if any fragment remains under the retired authority.

Canonical paths:
- base: `config/bg-static-i18n-en.json`
- patches: `config/bg-static-i18n-en.d/*.json`

Forbidden release authority:
- `.cache/bg-static-i18n-en.json`
- `.cache/bg-static-i18n-en.d/*.json`

Before protected delivery, prove coverage with:
`STATIC_I18N_NETWORK=0 STATIC_I18N_REQUIRE_CACHE=1 node tools/site-shell/build-localized-routes.mjs --validate-cache`.

A missing fragment is a production build defect and must fail closed; never re-enable provider fallback to mask it.

## Production snapshot latest-main-wins

Fingerprint: `production-snapshot-latest-main-wins-20260925-v1`.

- Every push to `main` must schedule production reconciliation.
- Production reconciliation uses one main-scoped concurrency group with `cancel-in-progress: true`.
- A superseded snapshot is cancelled rather than allowed to publish or verify a stale SHA.
- Never treat cancellation of an older SHA as a failure when a newer `main` SHA has replaced it.
- Terminal success still requires exact production SHA/context plus pricing/i18n browser proof.

## Static i18n cache authority delta

Fingerprint: `static-i18n-cache-authority-delta-20260925-v1`.

- The production English authority is `config/bg-static-i18n-en.json` plus versioned patches under `config/bg-static-i18n-en.d/`.
- New public copy and its English cache delta must land in the same protected lineage.
- Production uses `STATIC_I18N_NETWORK=0` and `STATIC_I18N_REQUIRE_CACHE=1`; missing translations are a hard build failure.
- Mutable `.cache/` data is never release authority.
- Provider translation may fill cache explicitly, but normal production must not depend on provider availability.

## Skill projection replay bootstrap

Fingerprint: `skill-projection-replay-dependency-bootstrap-20260925-v1`.

- Learning canonicalization may execute classified regressions that import normal repository package dependencies.
- Bootstrap repository dependencies before historical replay/canonicalization on a clean runner.
- A missing module/package before the replay assertion is a workflow-bootstrap defect, not evidence that canonical learning is invalid.
- Never weaken or remove historical replay to avoid installing dependencies; repair the execution environment and keep fail-closed evaluation.
- Guard dependency-before-replay ordering with `tests/brain-skill-projection-dependency-bootstrap-v1.test.mjs`.

## Public-copy / static-English cache atomicity

Fingerprint: `ai-ecosystem-static-i18n-cache-coupling-20260925-v1`.

- New or changed public translatable copy and its immutable English cache delta are one atomic delivery contract.
- Production keeps `STATIC_I18N_NETWORK=0` and `STATIC_I18N_REQUIRE_CACHE=1`; never re-enable live translation-provider dependency to make a build pass.
- Canonical translation authority is `config/bg-static-i18n-en.json` plus sorted `config/bg-static-i18n-en.d/*.json` patches.
- Never restore `.cache` as translation authority.
- Before protected merge for public-copy changes, run the offline canonical validator: `node tools/site-shell/build-localized-routes.mjs --validate-cache`.
- If cache validation reports missing strings, add the English cache delta in the same candidate and keep production fail-closed.
- Regression: `tests/brain-ai-ecosystem-static-i18n-cache-v1.test.mjs`.
- Learning: `brain/learning/ai-ecosystem-static-i18n-cache-coupling-20260925-v1.json`.


## Production static i18n cache completeness

Fingerprint: `netlify-static-i18n-cache-completeness-20260925-v1`.

- Netlify production's `STATIC_I18N_REQUIRE_CACHE=1` is a deliberate fail-closed contract and must not be weakened to unblock a deploy.
- Pre-merge validation must execute `tools/site-shell/build-localized-routes.mjs --validate-cache` against the complete current public route set.
- New or changed public copy must add its English cache authority in the same lineage.
- A green PR without cache completeness is not production-ready.
- Terminal closure remains exact production SHA + pricing/i18n browser proof.


## Netlify production build parity

Fingerprint: `netlify-production-build-parity-20260925-v1`.

- A GitHub website candidate is not production-buildable until CI executes the same build stages as `netlify.toml`.
- The website lane must include a `netlify-build-parity` job with pricing capture/restore, i18n application, static locale generation, sitemap and release evidence.
- Reduced local/browser composers are useful for UI verification but are never substitutes for production build parity.
- Any parity failure blocks merge and must be repaired before Netlify deployment.
- Terminal closure remains exact production SHA plus production browser proof.


## Exact-main production drift prevention

Fingerprint: `website-i18n-production-main-drift-20260925-v1`.

- A Netlify deploy in state `ready` is not terminal evidence when its `commit_ref` differs from current protected `main`.
- If canonical i18n/cache/build-authority fixes already exist on newer main, never reintroduce an older runtime patch; promote the current authority instead.
- Any production-affecting i18n environment change requires a fresh exact-main production build before closure.
- Mandatory NL/EN terminal browser readback routes are homepage `/`, pricing `/prijzen` and systems/koppelingen `/systemen-koppelen`, including visible language state change.
- Terminal LIVE requires: protected merge → production `commit_ref === main SHA` → browser state-change proof → Brain/ledger/skill writeback.


## Netlify OIDC proxy 401 recovery

Fingerprint: `netlify-oidc-proxy-401-git-source-fallback-20260925-v1`.

- Successful OIDC bridge acquisition is not proof that the returned Netlify proxy is authorized for upload.
- Classify an upload `401 Unauthorized` as deploy-transport authentication failure, not application/i18n failure.
- If linked Git delivery is available, a bounded real website-source trigger may be used to activate the Git-linked build without the failed upload proxy.
- Fallback does not weaken closure: production `commit_ref` must equal protected `main`, then homepage, pricing, systems/koppelingen and NL/EN browser state change must be proven.
- Keep the 401 incident recorded in Brain and the development ledger until the deploy bridge itself is independently repaired.

## Static i18n runtime fallback in production

Fingerprint: `static-i18n-runtime-fallback-production-20260925-v1`.

- Production release builds keep external translation network calls disabled.
- Static English cache completeness is enrichment, not publication authority, while the canonical runtime i18n fallback is available.
- Do not block all production on a missing static cache entry.
- Terminal truth is the production browser proof: real NL→EN interaction, `/en/prijzen`, visible English and no known Dutch pricing heading.


## Pricing billing selected-state parity

Fingerprint: `pricing-billing-aria-selected-parity-20260925-v1`.

- Monthly/yearly controls must expose one coherent state tuple: `aria-pressed`, `aria-selected`, `is-active`, root `data-bg-pricing-billing`, and visible price/period.
- Inline pricing code and the external rescue controller must implement identical billing semantics.
- A visual price change without `aria-selected=true` is not accepted as a successful billing interaction.
- Production closure requires the real yearly click to pass the canonical pricing/i18n browser verifier before language switching is evaluated.


## Pricing canonical i18n assets

Fingerprint: `pricing-canonical-i18n-assets-20260925-v1`.

- Critical language controls may not depend solely on build-time enrichment when an exact-source recovery deploy exists.
- Canonical `prijzen.html` must itself include `/assets/i18n.css` and `/assets/js/i18n.js` with `data-bg-i18n-asset`.
- `apply-i18n.mjs` must remain idempotent and must not duplicate those assets.
- Production closure requires the visible mobile language selector plus NL→EN→NL browser roundtrip on `/prijzen`.


## Website i18n asset completeness

Fingerprint: `website-i18n|asset-completeness|runtime-host-proof|v1`.

For public NL/EN delivery, the presence of one i18n marker or stylesheet is never evidence that the complete i18n runtime is installed.

Mandatory:
- validate stylesheet and runtime script independently;
- never short-circuit build transforms merely because any `data-bg-i18n-asset` marker exists;
- keep mobile language mounting idempotent across the active v18 drawer, generic shared mobile roots and legacy compact navigation;
- production proof must inspect the final public HTML/runtime, not only canonical source;
- require a real mobile NL → EN → NL roundtrip on the active visible navigation before `LIVE_BEWEZEN`;
- if production reports zero language selects, first prove that `assets/js/i18n.js` is actually present and executed before diagnosing host-selection logic.

Canonical learning: `brain/learning/i18n-v18-mobile-host-production-20260925-v1.json`.
Regression: `tests/brain-i18n-asset-independent-injection-v1.test.mjs`.


## Static i18n partial-cache invariant

Fingerprint: `website|i18n|partial-static-cache-fallback|v1`.

For offline production builds, a missing translation is local to that string or route:

- cached English translations that exist must always be applied;
- one missing translation must never disable static English for every `/en/*` route;
- runtime fallback may fill only the remaining untranslated refs;
- explicit `STATIC_I18N_REQUIRE_CACHE=1` validation remains fail-closed;
- production closure for pricing requires the browser readback to prove that `/en/prijzen` no longer shows the Dutch pricing H1.

Canonical learning: `brain/learning/i18n-partial-static-cache-fallback-20260925-v1.json`.
## Terminal borging closure after protected merge

Fingerprint: `powerhouse|terminal-borging-closure|protected-main-readback|v1`.

When a user asks to **borg, log, document, update skills or make the change part of Powerhouse**, treat that request as a material delivery obligation, not as commentary.

Mandatory closure:
- preserve the same canonical lineage and current-main ancestry;
- write the durable lesson into `brain/learning/`;
- project the reusable operating rule into the relevant `.agents/skills/` skill;
- record the change in human-readable Powerhouse documentation and the development ledger;
- when the behavior is globally reusable, attach it to the canonical Powerhouse policy contract;
- require protected PR/gates before merge; never use a branchless/default-main connector write;
- after merge, re-read the exact current `main` ancestry and the applicable production/non-deployment readback;
- if `main` advances, accept the newer head only when ancestry proves the borging commit is contained and the newer lineage has valid terminal readback;
- distinguish deployment-required from non-deployment documentation/governance changes. A successful `Production Release Readback` with explicit deployment-not-applicable is valid terminal production truth for a docs/governance-only change;
- never report `LIVE_BEWEZEN` merely because a PR merged or because an older superseded readback was cancelled.

Reusable lesson: **borging is complete only when the rule is canonical, discoverable by the next agent, protected on main, and its applicable readback is proven.**

## Exact-main live proof must be sampled atomically

Fingerprint: delivery|live-bewezen|exact-main-netlify-browser-atomic-proof|v1.

A production claim is a three-authority join, not a deploy-status observation.

Mandatory:
- read protected GitHub main SHA immediately before terminal proof;
- read Netlify current production deploy and require state=ready, context=production and commit_ref === current main SHA;
- require the canonical Production Release Readback, Production Source Snapshot and applicable browser/readback gates to be green for that same SHA;
- if main advances during verification, the previous proof becomes historical containment evidence only: follow the new canonical main lineage and re-establish exact-main proof;
- never start a second competing production lineage merely because the pointer is moving; reuse the canonical main-linked deployment authority;
- a hidden fallback/error string present in source HTML or the DOM is not by itself a user-visible production defect. For interaction defects, visibility and behavior are decided by the canonical browser verifier. A crawler/string match is diagnostic evidence, not a substitute for interaction proof;
- conversely, a green HTTP route or English static marker never substitutes for the real NL→EN→NL interaction gate.

Terminal state: only LIVE_BEWEZEN after the latest protected-main SHA, current Netlify commit_ref, and functional browser/readback evidence agree on one lineage.

Canonical learning: brain/learning/2026-09-25-live-bewezen-exact-main-atomic-proof-v1.json.
Regression: tests/brain-live-bewezen-exact-main-atomic-proof-v1.test.mjs.


## Closed/force-pushed PR recovery without stale rollback

Fingerprint: `delivery|pr-recovery|closed-force-pushed-head|v1`.

When GitHub refuses to reopen a closed PR because its head branch was force-pushed or recreated:
- first compare the surviving head branch with current `main`; do not assume the closed PR is still the canonical delivery path;
- if the intended fix is already present on current `main`, do not resurrect or merge the stale branch; close any temporary recovery PR with evidence and continue from current main;
- if the fix is absent, reconstruct only the minimal proven delta on a fresh branch from current `main`; never merge a heavily behind/diverged recovery branch merely to preserve PR identity;
- preserve one remediation owner per root cause and avoid duplicate CI/deploy fan-out;
- terminal completion still requires exact-main production identity plus functional browser/readback evidence where applicable;
- record the incident, root cause, recovery decision and prevention rule in Brain/ledger/skills before declaring the delivery closed.

This prevents a stale recovery PR from rolling back newer mainline work while retaining fail-closed delivery governance.


## Same-repository reviewable writeback

Fingerprint: `powerhouse|same-repo-material-writeback|reviewable-lineage|v1`.

For every material chat/agent/workflow change, closure artifacts stay in the canonical Bedrijfsgeheugen repository and in the same obligation/candidate lineage. A chat-only note, local side file, external memo or unreviewed record is never closure.

Required repository-backed closure:
- durable execution rule in the relevant skill layer or deterministic skill projection;
- machine-readable `brain/learning/**/*.json`;
- append-only `docs/development-ledger-events/**`;
- human-readable `docs/changes/**` or equivalent canonical repository documentation;
- existing protected delivery, production/provider readback and learning-to-skill readback.

Batch these writebacks before CI when safe. If one required artifact is missing, return internal state `WRITEBACK_INCOMPLETE`; do not claim `LIVE_BEWEZEN`.


## Repository-native borging — mandatory for every material run

Fingerprint: `powerhouse|repository-native-borging|same-lineage-reviewable|v1`.

Every material agent/chat change must close in the **same repository-backed lineage** with all four durable artifacts:

1. canonical Brain/Powerhouse learning;
2. append-only development ledger evidence;
3. human-readable change/learning documentation;
4. relevant skill projection or durable SKILL.md operating-principle update.

A chat-only note, external-only document, memory instruction, or promise to document later is never canonical closure. The artifacts must be machine-readable where applicable, diffable, reviewable, and discoverable by the shared preflight.

Do not split borging into a separate PR merely for convenience. Keep it with the canonical obligation/candidate whenever technically possible. If any required repository-native artifact is missing, classify the run as `WRITEBACK_INCOMPLETE`; it is not `LIVE_BEWEZEN` or `PRODUCTION_GREEN`.

External systems such as Notion may mirror the canonical state, but they never replace the repository-native authority.


## Canonical PR metadata before admission

Fingerprint: `delivery|candidate-type-docs-closure-canonicalization|v1`.

PR metadata is a machine contract, not free-form prose. Agents/chats must emit only values from the canonical `allowedCandidateTypes` set. Documentation, learning, ledger or borging-only candidates use `Delivery-Lane: docs` and `Candidate-Type: docs`.

Legacy `Candidate-Type: closure` is normalized to `docs` only when the same PR declares `Delivery-Lane: docs`, before admission. The alias remains invalid for non-docs lanes; unknown candidate types stay fail-closed.

After metadata correction continue on the same obligation/PR lineage. Never bypass the gate or create a replacement PR solely to escape metadata validation.


## Connector response-shape normalization

Fingerprint: `connector|response-shape|normalize-before-use|v1`.

Before any chained connector mutation, normalize returned semantic identifiers (SHA, commit SHA, ref, id, URL, status) from the actual connector response instead of assuming one transport envelope. Missing required identity must fail before the next side effect.

For GitHub tree-based writes specifically, never advance from `create_tree` to commit/ref mutation until the created tree SHA has been validated. If the connector response shape cannot be normalized safely, stay on the same canonical obligation and branch and fall back to serial `create_file` / `update_file` writes. Do not guess a SHA, blindly retry the incompatible call, or create a duplicate recovery PR.

Canonical skill: `.agents/skills/powerhouse-connector-response-normalization/SKILL.md`.
Canonical learning: `brain/learning/2026-09-25-connector-response-shape-normalization-v1.json`.


## Attainable terminal gate evidence

Fingerprint: `delivery|terminal-gate|trigger-aware-impossible-event|v1`.

A terminal closure workflow must not wait only on an evidence path that cannot exist for the candidate.

Mandatory:
- prefer the strongest exact-head gate evidence when it exists;
- if the primary workflow run is unavailable for that event/candidate, use an explicitly defined equivalent canonical evidence source;
- for Brain closure, prefer Unified Brain exact-head evidence, otherwise require successful Brain foundation verification on the merged commit SHA;
- fallback evidence is not a bypass: failed or non-terminal equivalent evidence remains blocking;
- Required, CodeQL, learning/skill projection and provider/readback gates remain independently fail-closed;
- persist which evidence path proved closure.

Canonical learning: `brain/learning/2026-09-25-terminal-gate-trigger-awareness-v1.json`.


## Netlify terminal self-healing

Fingerprint: `delivery|netlify-terminal-self-heal|v1`.

For every Netlify production promotion or recovery, the delivery owner must resolve provider truth against **current protected main**, not keep waiting on an obsolete expected SHA.

Mandatory:
- preflight GitHub current `main` SHA and Netlify current production deploy before any new transport side effect;
- if Netlify is already `ready` + `production` on current main, treat the older expected SHA as safely superseded and continue terminal browser/provider readback; do not restart or re-promote the stale SHA;
- if the Netlify write proxy/transport credential is expired, classify `NETLIFY_TRANSPORT_AUTH_EXPIRED`, rotate/reacquire the authorized transport once, then immediately re-read provider state before retrying;
- never expose proxy expiry, deploy-start, or “waiting for current production” as a final user handoff while autonomous recovery remains possible;
- after any retry, re-resolve current main because another protected merge may have advanced the target during recovery;
- terminal proof is `Netlify state=ready` + `context=production` + `commit_ref=current protected main` (or a repository-proven safe descendant/supersession) + required browser/readback checks;
- preserve one canonical delivery lineage; no duplicate recovery PR/deploy just because the transport token or proxy URL expired.

This rule is inherited by chats, agents, skills, workflows and future delivery nodes through One Brain.

## User-facing reporting silence — terminal outcomes only

Fingerprint: `delivery|user-facing-reporting|terminal-outcomes-only|v1`.

For Bedrijfsgeheugen/Powerhouse delivery, recovery, CI, GitHub, Netlify, Supabase and provider work, internal execution state is not user-facing content.

Mandatory:
- never surface branch refs, commit SHAs, PR-head/ref synchronization, queued/running Required/BRAIN/CodeQL jobs, branch-protection waits, deploy-progress, provider polling, retry state, or "not yet LIVE_BEWEZEN" as routine chat updates;
- do not narrate autonomous recovery while the node can still act safely;
- keep those details in canonical machine evidence, logs, ledgers and recovery state, not in the user's chat;
- return only a terminal outcome: verified live/complete, verified rolled-back/green, or one concrete `BLOCKED_HARD_BOUNDARY` requiring an external human permission/credential/irreversible decision;
- for a hard boundary, expose only the minimum human action required; do not dump internal pipeline diagnostics unless the user explicitly asks for technical evidence;
- interruption does not justify a status handoff. The next capable node resumes from canonical state automatically.

This rule supersedes any older wording that merely allowed intermediate status while execution continued. User-facing progress chatter about internal delivery mechanics is forbidden by default.

## Terminal continuation — no internal handoff

Fingerprint: `delivery|terminal-continuation|no-internal-handoff|v2`.

A material Powerhouse node never stops on an internal delivery state it can still resolve. PR/ref drift, queued/running checks, merge waits, provider polling, deploy waits, production readback waits, and chat/client timeouts are recovery inputs, not terminal states.

Required behavior:
- retain ownership of the canonical obligation/candidate lineage;
- reconcile and resume autonomously until protected merge/promotion, production/provider readback, outcome/value and closure writeback are complete;
- after interruption, read canonical state first and dedupe already-completed side effects before continuing;
- never require the user to say “ga door”, retry the same request, or interpret a UI timeout as cancellation;
- only `BLOCKED_HARD_BOUNDARY` may transfer one minimal external action to the user;
- keep internal technical progress in evidence/logs and report terminal outcomes by default.

A response such as “built but not yet LIVE_BEWEZEN” is itself a continuity defect when the node can still proceed.


## Short-lived Netlify fallback proxy refresh

Fingerprint: `netlify-fallback-proxy-refresh-20260925-v1`.

When Production Source Snapshot reaches the exact-source `@netlify/mcp` fallback:
- never assume the proxy acquired before linked-build/provider polling is still valid;
- reacquire GitHub OIDC and a fresh bridge proxy immediately before the fallback upload;
- bind the fresh proxy to the upload and subsequent provider watch;
- classify a fallback `401 Unauthorized` as transport credential expiry before treating it as a site/build defect;
- persistent authentication failure remains fail-closed;
- terminal success still requires protected-main/provider identity and canonical browser readback.

## Commercial website continuity — order-first inheritance
Fingerprint: `commercial-website|orders-first|existing-pages|v1`.

Wanneer een commerciële website-optimalisatie eenmaal als canonical order contract is bewezen:
- iedere volgende chat/agent hervat vanaf die repository-authority;
- geen terugval naar generieke contact-first CTA's zonder nieuw gemeten bewijs;
- geen public-copywijziging zonder dezelfde-lineage static-i18n cache writeback;
- geen LIVE-claim zonder exact-main Netlify production en functionele browser/readback;
- een build/deploy/i18n-fout is herstelinput, geen gebruikershandoff;
- de owner blijft doorwerken tot production green + learning/skill/docs/ledger closure.

Dit contract erft de SEO Conversion-to-Orders skill en geldt ook na chat-interrupties.

## System-map governance is non-deployment
Fingerprint: `system-map|governance|nondeployment-classification|v1`.

The canonical `platform/system-map/canonical-system-map.mjs` is repository governance authority. A system-map-only update does not by itself require a Netlify website deployment.

Required:
- delivery classification treats the canonical system map as non-executable shared governance;
- Production Source Snapshot must not deploy merely because this system-map file changed;
- governance-only closure uses protected main plus applicable non-deployment readback;
- actual website/portal/runtime changes in the same candidate still retain their normal production gates;
- never weaken website production proof by mislabeling executable runtime as governance.

## Canonical public website chrome geometry

Fingerprint: `website|canonical-chrome|cms-pixel-parity|v1`.

For every public Bedrijfsgeheugen website change, chats and agents must treat header, navigation, footer and mega-menu geometry as one shared CMS shell contract, never as page-local styling.

Mandatory:
- preserve `1220px` desktop shell width and `72px` navigation height unless a deliberate sitewide design migration changes the canonical contract;
- preserve one shared mega-menu geometry and centering across routes;
- never fix one route by adding page-specific header/footer/menu width, height, padding or offset overrides;
- new public routes inherit the same shell automatically;
- run sitewide browser geometry parity across representative routes before terminal delivery;
- route drift greater than the canonical browser tolerance is a regression and must block production closure;
- update the canonical site standard, Brain learning and System Map when this contract changes.

This rule is inherited by all current/future chats, agents and website delivery workflows through Powerhouse.

## Governance/runtime readback scope parity
Fingerprint: `production-readback|governance-runtime-scope|v1`.

Production readback must classify deployment impact from runtime-relevant paths, not from the raw merge diff.

Rules:
- skills, docs, tests, Brain learning, `AGENTS.md`, canonical system-map and delivery-control-plane metadata do not alone require Netlify deployment;
- mixed candidates still require normal deployment whenever a true website, portal or Netlify-runtime path is present;
- trigger-level ignore semantics and internal deployment applicability must stay aligned;
- governance-only closure terminates on protected-main + non-deployment production truth, never on an invented exact Netlify SHA requirement.


## Social duplicate incident inheritance (2026-09-29)

Fingerprint: `powerhouse-social-duplicate-prevention-inheritance-v1`.

Every chat/agent that creates, retries, repairs, schedules or reconciles social content must inherit the same historical uniqueness authority before mutating a provider. Current-state preflight must read the canonical publication history, consumed story fingerprints, retired story families, current claim and provider side-effect evidence.

A daily idempotency key only prevents concurrent/retry duplication of one claim; it does not prove historical novelty. Therefore terminal preflight is:
`current claim → provider side-effect reconcile → historical text/story-family dedupe → atomic writer claim → provider write → durable provider ID → learning/writeback`.

If a user reports a duplicate that automated history missed, that feedback becomes canonical negative evidence and must be projected into Brain learning, relevant skills, AGENTS inheritance and System Map governance in the same delivery lineage.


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


## LinkedIn company continuity invariant

Fingerprint: `linkedin-company-standard-delivery-v1`.

For Bedrijfsgeheugen LinkedIn recovery, continuity means the same daily company obligation survives content rejection, connection drift and OAuth repair. Company content must remain business/CEO/MT-only, globally retired story families such as `printer` stay retired, production runtime auth is authoritative, and explicit user deletion allows at most one materially different new-story replacement. Never start a parallel publisher, alias lineage, Buffer route or replacement claim to escape a recoverable state.


## Product-led growth continuity inheritance

Fingerprint: `growth|product-led-loop|continuity-after-chat-interruption|v1`.

Wanneer een chat of agent verdergaat op Bedrijfslek/growth-werk:
- hervat vanaf de actuele repository-authority en bestaande outcome lineage;
- behoud value-before-PII, Mini, teamchallenge, privacy payload, portal/order-handoff en outcome learning als één obligation;
- een chatwissel of onderbreking mag nooit terugvallen naar advies-only, contact-first of een losse campagne;
- repository closure omvat minimaal Growth Swarm-skill, SEO/CRO-skill waar relevant, AGENTS inheritance, System Map, Brain learning, human docs, ledger en regression evidence;
- de owner blijft verantwoordelijk tot deze writeback op protected main aantoonbaar discoverable is.


## Truthful Green Assurance
Fingerprint: `powerhouse|green-assurance|truthful-closed-loop|v1`.

When Powerhouse must be “all green”, continuity ownership means root-cause assurance, not status repainting. Use `.agents/skills/powerhouse-green-assurance/SKILL.md`.

Permanent:
- required evidence freshness, lineage, obligations and provider/readback truth outrank wiring/activity;
- provider-neutral capabilities may fail over across approved sources while provider-specific telemetry remains visible;
- retired tooling cannot remain a hidden blocking authority;
- already-proven side effects are reconciled and never duplicated;
- health is recomputed after repair;
- learning is projected into agents/chats/skills/docs/System Map before terminal completion.


## CMS/i18n continuation checkpoint

Fingerprint: `powerhouse|public-cms-i18n|shared-shell-same-route|v1`.

Bij interruption, chat-streamingverlies, CI-wachttijd of main-drift hervat de owner-node dezelfde obligation vanaf de laatst bewezen checkpoint. Geen nieuwe parallelle PR voor dezelfde CMS/i18n-obligation tenzij de bestaande lineage aantoonbaar niet herstelbaar is. De gebruiker hoeft niet opnieuw `ga door`, `zet live` of `borg` te zeggen.


## Live Assurance governance closure
Een productie-recovery is pas governance-compleet nadat Brain learning, relevante skills, AGENTS/chat-contract, continuity-policy, development ledger, menselijke documentatie en System Map dezelfde truth-boundary bevatten en via read-after-write zijn bevestigd. Exact deploymentbewijs is geen blanket functioneel bewijs.


## Live promotion governance closure

Fingerprint: `powerhouse|live-promotion|governance-closure|2026-09-29-v1`.

Continuity ownership bij “zet live” omvat altijd de volledige governance-writeback:
`protected merge/main → exact productie/provider side effect → capability-readback → outcome-truth → Brain learning → skill/agent/chat projection → ledger/docs → System Map → read-after-write`.

Een ready deploy is uitsluitend deploymentbewijs. Functionele subketens blijven onafhankelijk gated. De volgende chat/agent hervat vanaf deze geschreven staat; de gebruiker hoeft borging/documentatie niet opnieuw te vragen.

## Social story-family guard inheritance (2026-09-30)

Fingerprint: `powerhouse-social-story-family-guard-inheritance-v1`.

Every current/new/resumed chat or agent that can influence social content must inherit the canonical historical uniqueness state before generation, retry, scheduling or publication. Local conversation context, a new prompt, a different agent or rewritten copy never resets consumed story history.

Mandatory:
- call the canonical database uniqueness authority before provider side effects;
- treat `STORY_FAMILY_DUPLICATE` as a candidate rejection, not as a recoverable wording problem;
- continue the same daily obligation by selecting a genuinely different verified source/event/topic;
- never create a parallel dedupe memory or chat-local exception;
- preserve the 2026-09-30 car/sliding-door/airco incident as a permanent escaped-defect regression.

## Static i18n final-artifact coverage — Company Brain recovery
Fingerprint: `website|static-i18n|post-shell-final-string-coverage|v1`.

Voor iedere nieuwe of gewijzigde publieke copy geldt:
- een source-level vertaalpatch is niet voldoende bewijs;
- canonical shell, CRO/finalizers en andere build-transforms mogen tekstnodes splitsen of nieuwe aria-/UI-strings toevoegen;
- static-i18n coverage wordt daarom tegen het **finale post-shell build-artifact** gecontroleerd vóór Netlify-promotie;
- `STATIC_I18N_REQUIRE_CACHE=1` blijft fail-closed;
- ontbrekende finale strings gaan naar dezelfde canonical patch authority, nooit naar runtime-only fallback;
- een Netlify build failure door ontbrekende finale vertaalkeys is recovery-input; dezelfde owner houdt de obligation tot exact-main production + NL/EN public readback groen zijn.


## Async workflow continuation

Fingerprint: `delivery|async-continuation|nonblocking-workflow-wait|v1`.

A remote GitHub Actions, Netlify, Supabase, CodeQL or provider job in `queued`, `pending`, `waiting`, `requested` or `in_progress` state is never permission to stop working or hand the task back to the user.

Mandatory:
- persist a resumable checkpoint before waiting: obligation, exact candidate/head, current main epoch, open gates and next safe action;
- continue independent work while the remote gate runs;
- never start a duplicate required run for the same exact head when one is already active;
- newer main supersedes stale reversible production snapshot/readback work;
- polling is always bounded by a hard timeout;
- after interruption, resume from the checkpoint automatically without requiring “ga door”.

The user-facing terminal states remain `LIVE_BEWEZEN`, `ROLLED_BACK_GREEN` or evidenced `BLOCKED_HARD_BOUNDARY`. A pending workflow is never terminal.

## Persistent public locale navigation

Fingerprint: `website|i18n|persistent-public-navigation|v1`.

All chats and agents that touch the public website inherit this rule automatically: once the visitor selects English, every eligible same-origin public navigation target must remain under the equivalent `/en/*` route until the visitor explicitly switches back to Dutch. Dutch uses the unprefixed canonical route. Preserve query/hash, normalize links created after load, and exclude portal/customer-portal plus technical/API/assets/functions paths. Never accept “the current page translated correctly” as proof; cross-page navigation through the real menu must be part of terminal browser readback.

Canonical runtime: `assets/js/i18n.js`.
Regression: `tests/brain-i18n-persistent-navigation-v1.test.mjs`.
Learning: `brain/learning/2026-09-30-public-i18n-persistent-navigation-v1.json`.


## Pre-write obligation recovery

Fingerprint: `powerhouse|prewrite-obligation|external-mutation-recovery|v1`.

Before any GitHub/provider/deploy mutation that owes a business or production outcome, verify that the canonical obligation already exists with a stable idempotency key, expected terminal outcome, evidence, next safe action and resume condition. If the execution surface rejects the write before a side effect, classify the run as RECOVERY_REQUIRED and preserve the same obligation; the next capable node resumes it rather than creating a new lineage.

For daily blogs, the approved content artifact is the immutable input to the existing protected GitHub publisher and remains open until merge, Netlify current-main and public canonical readback are all proven. For LinkedIn company publishing, organization-read/ACL access is corroborative rather than a write prerequisite; the actual organization create call is the capability probe when canonical organization identity is known. A durable provider URN is terminal side-effect evidence and permanently sets republish_forbidden=true.


## Post-merge PR-body identity continuity

Fingerprint: `github|obligation-terminal-closure|pr-body-context|v1`.

The post-merge terminal closure must forward the canonical merged PR body from the resolved GitHub PR context into obligation identity parsing. A `pull_request: closed` or manual recovery run may never assume `PR_BODY` is implicitly present in the shell environment. Resolve PR → encode body → explicitly bind `PR_BODY_B64` → decode → parse `Obligation-ID` / `Delivery-Lane`. Missing forwarding is a control-plane defect and must fail in regression before terminalization.

## Predictive OpenAI public-market boundary

Use the existing canonical predictive engine and approved use case. Its OpenAI Responses adapter accepts only explicit public market/search evidence, never internal forecasts or revenue-learning free text; redact embedded contacts, validate strict completed tool output and retain independent-source/score gates. Do not reactivate Anthropic/Groq after user-directed replacement or add another scheduler. Provider health is separate from customer forecast acceptance. Require protected main, native Integration authority and real forecast readback before live claims. Canonical learning: `brain/learning/2026-10-19-predictive-openai-recovery.json`.

The predictive engine and calibrator share the governance row: migrate and attest both together. Calibration uses opaque outbound refs, restores exact refs locally, rejects impossible/out-of-horizon dates and unverified negative outcomes, and cannot attribute global revenue to a forecast. Shared transport edits must include both consumers in production authority scope.

## Terminal adaptive-routing classification recovery

Adaptive regression-routing config is verifier-only under the canonical production-readback contract. Keep the allowlist exact; mixed Edge/migration releases still require real provider evidence and unknown config remains fail-closed. When a merged immutable terminal candidate failed only an outdated control-plane classifier, use the existing Terminal-Replay-PR controller; do not rewrite its source head or create a second automatic owner. Canonical learning: `brain/learning/2026-10-19-predictive-terminal-classifier-replay.json`.

## Predictive uncertainty survives reconciliation

Both existing calibration-obligation writers use one revision-bound state merge. Preserve real uncertainty and backoff across unchanged forecast refresh, archive invalidated attempt evidence when event/horizon/evidence changes, and never overwrite CLOSED outcome proof. Runtime acceptance requires real attempt markers surviving canonical refresh; model HTTP200 alone is insufficient. Learning: `brain/learning/2026-10-19-predictive-uncertainty-retention.json`.

## Actual provider migration identity parity

When native deployment rejects a remote version absent locally, restore its exact actual provider-applied source identity after byte-for-byte proof. Preserve separately Preview-applied revisions and prove compatibility replay idempotent. Never rewrite tracking rows or rename away an applied source. Learning: `brain/learning/2026-10-19-predictive-migration-identity-parity.json`.

## Acknowledged predictive assessment persistence

Count/report uncertainty only after an OPEN and same-revision write is acknowledged with its actual marker and due date. A transientSQL retry reuses the computed assessment and never repeats model inference. Skip unchanged canonical rows before row-locking upsert; require per-result durable readback, not just aggregate/model success. Learning: `brain/learning/2026-10-19-predictive-uncertainty-write-ack.json`.

## SaaS customer persistence and ownership

For SaaS changes preserve one plan → intent → verified provider subscription → confirmed identity → organisation → tenant scan/Brain lineage. Store before redirecting to payment, retry with the same provider key and resume every provisioning stage. A success URL, empty subscription table, browser cache or green deploy is never end-to-end evidence. Refuse cross-tenant reassignment and existing workspace overwrite. Subscription provisioning is not revenue verification. Canonical learning: `brain/learning/2026-10-21-saas-customer-loop.json`.

## SaaS deployment scope recovery
Root checkout pages and the V18 production generator are Netlify runtime, while the exact technical SEO checker is a verifier. Keep this in the canonical production-readback contract, retain unknown-path rejection, and replay the original merged PR with the current terminalizer after protected contract recovery. Never rewrite a terminal candidate or fabricate provider receipts.

## Checkout source is not final-artifact proof
Verify /afsluiten after the complete shell/localization pipeline. Capture and restore its canonical source around legacy builders, preserve only its explicit page-runtime marker, and require unique dynamic DOM targets plus provider-status verification in both NL/EN output. Checkout forms use POST even without JavaScript so customer fields never become a default GET query. A successful generic page build does not prove checkout execution.


## 2026-10-22 — daily blog source SEO and material closure
Fingerprint: `content-publication:2026-10-22:blog|seo-question-prefix-and-closure-v1`.
Keep the daily blog on its SAME date branch/PR with canonical learning,
activity ledger and change documentation. Do not disable protected CI or
fork a duplicate blog. Avoid generic question-prefix SEO focus ("Hoe
Nederlandse"); select substantive contiguous topic words. Generated is NOT
live without Netlify public readback.


## 2026-10-22 — canonical daily blog NULL-slug pre-provider repair

Fingerprint: `powerhouse|blog-null-canonical-lineage-rebind|20261022-v1`.

When a generated blog obligation has a SQL NULL slug, do NOT use
`eq('slug', clean(o.slug))`: clean(null) yields empty string, which cannot
match SQL NULL. The existing blog queue may recover the ORIGINAL
daily obligation using `is('slug',null)` and the GENERATED-only
tenant/date/channel/provider-unconsumed guards. Existing slug strings use
exact equality CAS. Keep the protected GitHub/Netlify exact-head lineage,
publisher/provider proof boundaries, no duplicate blog, and never infer
LIVE_PROVEN from source, deploy-ready, or an unavailable external fetch.

## GitHub Actions provider-ghost autonomie — 22 oktober 2026

Fingerprint: `github-actions|stale-queued-zero-jobs|bounded-self-repair-dedupe|20261022-v1`.

Iedere agent/chat hergebruikt het bestaande incident [#4655](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4655) en het enige bestaande, ieder uur geplande `Powerhouse Repository Janitor`-pad. Een `queued` workflow-run van ouder dan 24 uur met nul jobs en onveranderde timestamps is *kandidaat* voor provider-ghost, niet direct bewezen runner starvation. Controleer exact run-ID, job count, branch, sha, open-PR-head en huidig main opnieuw vóór een write. Huidige main/PR-heads, in-progress jobs en runs met echte jobs blijven beschermd.

De bestaande Janitor-eigenaar probeert ondersteunde cancel/force-cancel en uitsluitend na twee 409-statussen één officiële DELETE voor aantoonbaar obsolete zero-job runs. Leg foutcodes en providerreadback met stabiele per-run marker in canoniek issue #4655 vast. Herhaal 409/403 niet blind in supervisor/chat/volgende hourly run; blijf dezelfde run-ID wel readbacken, registreer pas herstel bij 404 of terminal readback. Een provider 403 is `BLOCKED_HARD_BOUNDARY` voor server-side cleanup; bewijs escaleren kan autonoom, GitHub Support-acties niet forceren. Nooit fake groen, second scheduler, tweede incident, verzwakte CodeQL of branch protection.

Uitvoerbare owner: `.github/scripts/github-actions-ghost-reconcile.mjs` aangeroepen door `.github/workflows/powerhouse-repository-janitor.yml`. Preventieregressie: `tests/brain-delivery-stale-queue-janitor-v1.test.mjs`. Learning: `brain/learning/2026-10-22-github-actions-ghost-autonomous-reconciliation-v1.json`. Menselijke documentatie: `docs/changes/github-actions-ghost-autonomous-recovery-20261022-v1.md`. Providertransities vereisen onafhankelijke GitHub API-readback.


## Main Write Integrity: herstel een onvolledig GitHub-associatieantwoord zonder governance-bypass — 22 oktober 2026

Fingerprint: `delivery|main-write|unverifiable-pr-association-v1`; bestaande eigenaar: GitHub-incident #4657.
Wanneer de post-merge main-write-controle faalt met `unexpected end of JSON input` op GitHub `commits/{sha}/pulls`, bewijs dan eerst of de exacte commit uit een legitieme beschermde PR-merge voortkomt. De bestaande workflow voert begrensde provider-readback uit en mag als tweede bron de GitHub PR-API raadplegen. Het commitonderwerp met `(#nummer)` is uitsluitend een onbewezen lookup-hint: vertrouwen vereist vanuit GitHub zelf `merged_at`, `base.ref=main`, `number` en exacte `merge_commit_sha`. Bij onbereikbaarheid, mismatch of ongeldige respons blijft `UNKNOWN_MAIN_WRITE` of `DIRECT_MAIN_WRITE_INCIDENT` rood. Geen security-bypass, geen tweede incident/scheduler, geen bewijs uit alleen een commitbericht. Regressies in `tests/brain-main-write-integrity.test.mjs`; canonieke learning `brain/learning/2026-10-22-main-write-provider-association-readback-v1.json`. Bewijs moet na merge op werkelijke main/CI worden gelezen, nooit achteraf een oude GitHub-run herschrijven.

## Ghost-aware predictive CI queue, bewijs boven telling (22 oktober 2026)

- Canonieke obligation en fingerprint: #4661 `delivery|predictive-lane-capacity|ghost-aware-fast-ci|20261022-v1`; historisch GitHub-providerincident blijft #4655.
- **Geen extra scheduler of scanner.** Reuse existing hourly Repository Janitor readback and `tools/delivery/predictive-controller.mjs`.
- Expose `rawQueued`, `verifiedProviderGhostQueued` and `actionableQueued` separately. Proven incident ghosts are a provider anomaly, NOT completed/successful workflow jobs.
- An exclusion requires one exact provider run and 0-job readback, still queued/null and unchanged 24h, noncurrent main/open PR SHA, previously verified provider-denied `GHOST_RUN_PROVIDER_BLOCKED` marker under #4655, matching timestamp/identity and a ten-minute-fresh readback. Fail closed on incomplete pagination, stale/missing proof, active jobs, current Required/CodeQL or ambiguity.
- Agent prediction must not infer success from `GET /actions/runs?status=queued` returning 0 when individual known runs still report queued. Preserve the cross-endpoint inconsistency `collectionMissingKnownProviderIds`.
- Regression: `tests/delivery-powerhouse-supervisor.test.mjs`. Brain learning `brain/learning/2026-10-22-ghost-aware-predictive-queue-pressure-v1.json`; human doc `docs/changes/ghost-aware-predictive-queue-pressure-20261022-v1.md`.
- Only protected merge + exact-main Janitor readback proves this scoped improvement. Overall throughput/lane prediction, statistically measured speedup and all four GitHub run removals have separate open acceptance obligations.


## Growth Intelligence — bewezen signalen, skills en releases (25 oktober 2026)

Releasebewijs: PR #4917 (main fb6918446e265b87778dd68d260b286beebf6605) en PR #4926 (main c66670ea339f25cdd847f57a23175ba09b1bc4b0) zijn afzonderlijk beschermd gemerged; hun onafhankelijke productie-readback en skillprojectie zijn geslaagd. Dit bewijst de library/advisory contracts, **niet** dagelijkse externe research, actieve klantportaalweergave, provider-opvolging of omzet.

Iedere agent die Groei, SEO/CRO, LinkedIn, GA4, CRM, betalingen of klantadvies raakt:
- Lees eerst `tools/growth-intelligence/decision-core.mjs`, `heartbeat-adapter.mjs` en `learning-store.mjs` plus het actuele unified Brain/Heartbeat-contract. Hergebruik de bestaande scheduler, writers, tenantidentiteit, skills en canonical learning.
- Gebruik `createCustomerSignalCards` alleen voor geverifieerde provider-events met recent meetbewijs, exact tenantId, rechtmatige persoonsgegevensbasis en onafhankelijke betalingsverificatie voor omzetclaims. Een advieskaart is uitsluitend adviserend; geen automatische outreach of publicatie.
- Verifieer per actie: bron/evidence-id → score en besluit → eigenaar/goedkeuring → provider readback → uitkomst en onafhankelijk betaalbewijs → leerregistratie → beoordeelde skillprojectie. Als een schakel ontbreekt, label de uitkomst eerlijk `UNKNOWN` of `BLOCKED` en open een herstelverplichting.
- Een geslaagde PR-preview is nooit productiebewijs. Eis beschermde Required, hygiene, CodeQL, eventuele native preview, productie-readback op de gemergede SHA en skillcontract-evaluatie.
- De repository staat onder persoonlijk GitHub-account; een `merge_queue`-ruleset werd door GitHub geweigerd (HTTP 422). Gebruik voor herstel de bestaande beschermde PR met `update pull request branch` op expected-head-SHA, geen force-push, geen nieuwe parallelle PR of een zwakkere branchbescherming. Zie #4929.

Deze sectie is een verplichte werkinstructie voor nieuwe runs; aanwezigheid van tekst bewijst nog niet dat een individuele agent haar geladen heeft. Leg werkelijke toepassing vast in de bestaande agent-run-evidence.


## Content query compatibility — seven-day personal history
For fingerprint `content-orchestrator|DB_TABLE_REJECTED:social_posts|missing-gte|20261025-v1`, read the 28 October recurrence in `brain/learning/2026-10-25-measured-provider-db-repair-v1.json`. Every new query chain must execute through the actual DirectQuery adapter in tests before promotion. Its `gte` remains scoped only to measurement snapshot `observed_at`; personal publication history uses seven bound previous-date keys via existing `in`, preserving tenant/channel/status filters. A successful cron or empty publisher response is not evidence of generated decisions or published posts. Keep the same owner and obligation open until protected promotion plus runtime/provider readback; never republish known provider IDs.

Inventory every duplicate caller; preserve both founder-reserve and selection history. Upload exact tested bytes and compare remote Git blob hash with the locally tested file before ready/merge. First-match source replacement without parity is prohibited.

## Posts, blogs en e-mail: feedback naar de volgende inhoud — 28 oktober 2026

Gebruik de bestaande `content-feedback-context.mjs` in beide canonieke generatoren. Lees omzetlearnings alleen met exact tenant/channel; e-mail gebruikt uitsluitend de bestaande canonieke sales-play-resultaten. Sla `commercial_feedback` op in artifact/action-evidence, zodat de volgende agent de werkelijk meegegeven bronnen kan teruglezen. `EVIDENCE_AVAILABLE` bewijst beschikbare context, niet een toegepast of succesvol experiment, providerverzending of betaalde omzet. Te kleine, verouderde of onbereikbare bronnen blijven expliciet onbekend. Behoud bestaande identiteit, redactie, kwaliteit, suppression, toestemming, exclusieve publisher en alle releasepoorten. Regressie: `tests/brain-content-feedback-context-20261028.test.mjs`.

Controleer bij dezelfde content-feedback-lus de native registratie van beide generatoren in `supabase/config.toml`. Een succesvolle providercheck is onvoldoende: lees zowel de daadwerkelijke entrypointbron als de meegebundelde gedeelde helper terug. De bestaande e-mailcomposer behoudt `verify_jwt=false` en zijn interne scheduler-tokencontrole; geen tweede deployroute.


Merged BRAIN recovery is verification-only: exact original base/head, same repository/main, protected-main containment of the merge and candidate ancestry or squash tree equivalence are mandatory. Closed-unmerged, identity drift and promotion requests stay denied. This read-only run cannot grant deployment, move refs, republish content or retroactively claim pre-merge validation; preserve actual timing and original source.

Current successor verification must preserve historical timing: original #5040 premerge BRAIN stays NOT_PROVEN. Correct stale test syntax/DOM fixtures against current runtime invariants; never loosen production quality or send gates. Reconcile migration lock only to independently observed production identities, without replaying applied SQL. Preserve failed terminal #5043 source and use the same obligation for one successor.


## Direct herstel na content- of meetfouten — 28 oktober 2026
Een foutmelding of afgekeurde output blijft bij dezelfde eigenaar tot een concrete herstelactie en onafhankelijke hercontrole bestaan. Gebruik de canonieke blog-quality-recovery met exact-date/channel/state/timestamp CAS alleen voor ongepubliceerde inhoud; behoud provider-ID’s en alle zij-effectgrenzen. De bestaande daily writer mag uitsluitend dezelfde draft/same-URL PR verversen vanuit werkelijk herstelde reader-ready bron, met echte BRAIN/Required/CodeQL vóór publicatie. Bij vertoningen zonder geobserveerde klikken: controleer link/meetbron, onderscheid ontbrekende meting van nul, en test bij voldoende vergelijkbaar bewijs één nuttige vervolgstap in de volgende reguliere inhoud. Geen extra post, blind retry, verzonnen winnaar of omzetclaim.


Content SQL adapter recovery: test standalone directRpc authentication execution alongside every real query chain after SQL-client injection changes. Source parity or successful parsing alone cannot prove authenticated execution. Keep explicit RPC executor/allowlist and transaction-bound query clients separate; prove native source and canonical authenticated invocation without printing secrets. Classify only exact CI verifier helpers in the production-readback contract; never widen runtime exclusions.


Blog SQL DATE identity recovery: postgres@3.4.7 parses DATE OID1082 into JavaScript Date as well as timestamp types. Normalize valid driver Date values to their UTC calendar day at both claim and final ownership checks; retain exact requested day, tenant/channel, unsent/provider, source recommendation, timestamp and token guards. Test Date-shaped rows plus wrong-day and invalid-Date denial. Authenticated HTTP200/NO_PENDING_ARTIFACT is not proof of actual repair; require real claim, generated source persistence and same-draft publication readback.


Preserved-state blog repair: the live prevent_content_ready_state_regression_v1 trigger intentionally retains content_ready when an approved artifact exists. Never disable it or reset publication rows. A successful short locked same-obligation quality-repair claim may supply work locally to that same invocation even when the trigger preserves state. An unexpired or invalid-expiry prior claim remains exclusive; final write still checks exact day/tenant/channel, still-unsent/provider state, original body/timestamp/source and matching token. Accept only decided/content_ready for that owner and CAS against the actual locked state/timestamp. Model real trigger behavior in lifecycle/concurrency regression, then prove actual native generation and persistence; claims without a new body are not recovery.

Preserved-state generation errors must also persist cooldown/attempt evidence under the same locked source/token and actual state/timestamp; decided-only catch writes silently lose billing/editorial retry limits. Return actual changed-row delivery evidence to preserve trigger diagnostics. Four new regressions include failed generation and wrong-owner failure denial;15 combined recovery tests are required.


Semantic blog rejection feedback: automatic reader_ready is structural, not final editorial proof. Authenticated explicit blog/day review must use blog-reader-quality-review-v1, the exact current body SHA256, bounded allowed rejection reasons, plain notes and validated source facts. Existing short locked canonical repair verifies that hash before any claim; stale/other-day/channel/provider side-effect state cannot be regenerated. Keep review text private; pass it as model data, retain only its ID in public exportable artifact provenance. Successful changed-body persistence completes the owner claim atomically, so an independently reviewed new body can be corrected immediately without resetting an active owner. Never complete an unchanged body or infer lift/publication from regeneration.

## 30 oktober 2026 — bewijsgrens externe regelgeving en GitHub PR-autorisatie

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1

De bestaande `.github/workflows/regulatory-source-watch.yml` en `tools/regulatory-source-monitor.py` zijn de enige bronmonitor. De originele werkelijke run `41036966479` leverde EUR-Lex AI Act/NIS2/GDPR HTTP 202, 2.035 bytes HTML per URL, en NCSC HTTP 200. Een EUR-Lex HTTP 202/challenge/redirect/afgekapt antwoord is **transportdiagnostiek, geen juridische broninhoud**; het mag geen nieuwe wetgeving, gewijzigde source hash of geverifieerde compliance claim activeren. Controleer exact 200 + vertrouwde HTTPS-host + HTML MIME + omvang + geen interstitial vóór officiële raw/content-writeback. Schrijf onbetrouwbare antwoorden slechts als `source_content_verified=false` in de bestaande Powerhouse source heartbeat; verplaats of herschrijf geen vorige canonieke source-state. Historische EUR-Lex 202-hashes blijven onzeker en worden niet stilzwijgend goedgekeurd.

Dezelfde originele GitHub-run pushte branch `writer/regulatory-source-watch/41036966479` maar officiële GitHub PR-creatie werd geweigerd met `GitHub Actions is not permitted to create or approve pull requests`. Een vroegere `RESOLVED_VERIFIED` uit `config/repository-writer-migration.json` bewijst geen actuele, universele autorisatie. De originele writer houdt branch + immutable run evidence en meldt `CANONICAL_REGULATORY_PR_PERMISSION_DENIED` als terminale bron-releaseblokkade. Alleen bevoegde GitHub/Actions-instelling of dezelfde geautoriseerde officiële GitHub-app mag een PR creëren; **nooit** repo-bescherming versoepelen, 202-data als gewijzigde wet mergen of een tweede scheduler/providerintroduceren.

Verplicht voor elke bestaande Compliance-, Regulatory-, Brain-, Heartbeat-, Portal- en SkillOps-agent: bron-ID → HTTP en kwaliteitsbewijs → diagnostiek of geverifieerde bronversie → protected PR/merge als nodig → provider-readback → gecontroleerde interpretatie → complianceimpact → leerregistratie. Als een stap ontbreekt, blijft die in ONE BRAIN en het bestaande portaal `UNVERIFIED/BLOCKED` (geen generiek GREEN). Incidentfingerprints: `powerhouse|regulatory|http202-not-legislative-content|20261030-v1` en `powerhouse|regulatory|actions-pr-create-denied|20261030-v1`. Regressie `tests/brain-regulatory-source-http202-pr-failclosed-20261030.test.mjs`; menselijk rapport `docs/changes/2026-10-30-regulatory-source-202-pr-denial.md`. Een geslaagde codecheck bewijst nog niet dat de volgende natuurlijke bronrun of een geautoriseerde PR is gelukt.

### Canoniek compliance-portaal: historische HTTP 202 is geen controlebaseline

De bestaande `portal-v2/regulatory-baseline.js` filtert HTTP 202 en `sourceContentVerified=false` uit elk wettelijk frameworkdigest. Monitor AI Act, NIS2/CBW en AVG/GDPR: bij ontbreken van een geverifieerde brondigest mag een eerder goedgekeurde control niet langer als reviewed/approved gelden, maar het oorspronkelijke auditbewijs blijft bestaan. Niet-gemonitorde frameworks worden niet onnodig afgekeurd. Dezelfde BRAIN-regressie moet zowel originele Python-responsekwaliteit als deze Portal V2-guard testen. **Code op GitHub is nog geen live Netlify/tenantuitslag.**


## Original GA4 and private calibration evidence boundary (2026-10-30)
Use `POWERHOUSE_ONE_BRAIN_GA4_PRIVATE_CALIBRATION_REPAIR_V1`, the existing admin-only `ga4PredictiveRepair` and source `bg_ga4_csv_batches` + `powerhouse_evidence_source_coverage_v1` to classify GA4: HTTP200 and `bg_ga4_sync.status=ok` with 0 rows is NOT a real source data heartbeat. Keep true last dated nonempty GA4 record, original Data Spine source freshness, campaign attribution separately; investigate original consent-tag/campaign mismatch/report lag via the existing collector, never a fake visit. Existing `powerhouse-forecast-calibrator` runs, but public queue due 0 cannot close 2085 private person/company obligations. Original 1867 resolution-debt control has a different denominator; authorize private forecast closure only on independent forecast-id provider outcome/time receipt, no silence-negative or private LLM. Existing scheduled original owner recovers safely with protected release and next natural verified application, log same Brain fingerprint/skills/portal human doc. Never claim all green because cron ran.


## 30 oktober 2026 — GA4 technical health is not provider-data freshness
ONE BRAIN fingerprint: `powerhouse|ga4-calibration|provider-report-empty-and-private-outcomes-not-public-ai|20261030-v1`; same existing original P0 #4198, **no duplicate incident or scheduler**. Original source `public.powerhouse_source_freshness_v1` may report `ga4-analytics canonical_health_status=ok / freshness_status=fresh` based solely on a recent `bg_gezondheid` technical check, while the independent original `public.powerhouse_data_spine_health_v1` and original dated provider batches are `STALE` or contain zero rows. This is `SOURCE_HEALTH_VS_PROVIDER_DATA_MISMATCH`, **not** new GA4 traffic.
Always inspect the original admin-only `ga4PredictiveRepair.ga4.sourceHealthConflict` alongside `latestReportingDay`, `latestProviderRows`, `originalDataSpineState` before a green analytics/source/commercial decision. First-party GA4 property `546874601` via existing read-only Windsor connector independently showed one `linkedin.com / referral` session and four events dated **2026-10-30**; it is not yet original imported Data Spine evidence, nor attribution to a specific post or a paid order. Only the existing authorized `bg-analytics-sync-composio` / Data Spine owner may import true dated provider data through existing duplicate-safe receipt and consent route; never backfill rows by inventing or copying an unrelated provider observation as canonical original output.
Regressions: `tests/brain-ga4-private-calibration-source-repair-20261030.test.mjs` covers mismatch on real zero-row batch + STALE observation, no false-green when health says fresh, genuine current provider observation, and missing reads. Original protected PR/Required/BRAIN/CodeQL, exact main->Netlify READY, admin-positive and tenant-negative portal readback, next natural agent application and actual provider/CTA/lead/paid-order results remain independent. The original 1,867 forecast resolution debt and 2,085 private obligations remain **separate** and **EVIDENCE_DUE** until exact authorized forecast-ID/outcome proof exists.

## 30 oktober 2026 — GA4 bestaande bronregister eigenaar / bewijs-guard
INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1
Bestaande ONE BRAIN fingerprint `powerhouse|ga4-calibration|provider-report-empty-and-private-outcomes-not-public-ai|20261030-v1`; geen nieuw incident of scheduler. Het actuele originele source-register `public.powerhouse_evidence_sources` vermeldde `ga4-analytics.owner_component=bg-ga4-sync`, maar deze Edge is uitgefaseerd (HTTP 410). De werkelijke `bg-analytics-sync-composio` draait als de enige canonieke GA4-importeur. In de originele beschermd-releasende migratie `20261030165000_ga4_source_owner_reconciliation_v1.sql` wordt ALLEEN de oorspronkelijke eigenaarmetadata met fail-closed CAS bijgewerkt. Nooit `freshness`, `bg_gezondheid`, `bg_ga4_csv_batches`, `powerhouse_evidence_source_observations` of financiële/kundige uitkomstdata aanpassen om groen te lijken.
GA4-originele batch-trigger `powerhouse_capture_ga4_batch_v1` registreert alleen `rows_total>0`; 29 oktober was zero provider rows, 30 oktober afzonderlijk via Windsor werkelijk 1 LinkedIn-referralsessie / 4 events, niet reeds geïmporteerd. De bestaande collector verwerkt `yesterdayUtc()`; eerst natuurlijke 31-okt-run en exacte origineel-batch/bronobservatie readback. `powerhouse_forecast_resolution_candidates_v3` is 0; 1.867 debt en 2.085 aparte private verplichtingen blijven open tot geautoriseerd onafhankelijke uitkomst.
Regressie `tests/brain-ga4-original-owner-metadata-20261030.test.mjs`; menselijke docs `docs/changes/2026-10-30-ga4-canonical-owner-metadata.md`; ontwikkelingsevent idem onder `docs/development-ledger-events`. Protected Required/BRAIN/System Map/CodeQL, originele Supabase migratie, live eigenaar-readback, echte GA4-providerreadback en volgende natuurlijke learning-application zijn gescheiden vereisten. Het bestaande Portal V2 Andere data toont de werkelijke `SOURCE_HEALTH_VS_PROVIDER_DATA_MISMATCH` totdat bronbewijs is geleverd.

## P0 2026-11-02 — telemetrie-uitval mag geen vals succes worden

- Oorspronkelijke volledige BRAIN-run #41416918147 (5.377 tests, 5.347 geslaagd, 28 mislukt) bevat de stale test `interaction telemetry cannot amplify a PostgREST outage`. De historische fixture eiste een HTTP 202 bij database-uitval, terwijl de canonieke, beschermde `bg-interactie` Edge Function correct HTTP 503 met `degraded: true`, `opgeslagen: 0`, `bevestigd: 0` en `x-bg-telemetry-degraded: 1` teruggeeft.
- Dat is een noodzakelijke waarheidsregel: ongeopslagen meetevents mogen niet als geaccepteerd of gerealiseerd worden geregistreerd. Bij een PostgREST-storing blijven de bestaande 2.500 ms database-timeout en 30.000 ms circuit-breaker actief; `DATA_API_CIRCUIT_OPEN` en `DATA_API_UNAVAILABLE` blijven expliciete providerwaarnemingen.
- Update alleen het exacte oorspronkelijke backendtestcontract naar HTTP 503 en controleer de nul-opslag en degradatiesignalen; verander geen productie-API, klant-/browserrecht, events, schema, meting of scheduler. De ONE BRAIN fingerprint `powerhouse|brain|telemetry-503-vs-stale-202-test|20261102-v1` bewaart oorzaak, eerdere run, original test, preventie, schaduw/canary en toekomstige onafhankelijke regressiebewijzen. Root P0 #4439 mag pas PROVEN/GREEN worden bij beschermd merge, nieuwe originele volledige BRAIN en terminalbewijs. Verwar geslaagde CI nooit met feitelijke websiteconversie of omzet.

## P0 2026-11-02 — beperk Janitor JSON-broncontrole tot de eigen run-lus

- Onafhankelijke originele BRAIN-run #41416918147 (5.377 tests, 28 mislukt) bevatte de stale-run-test `tests/brain-delivery-janitor-workflow-integrity-v1.test.mjs` met een te brede `assert.doesNotMatch(source,/@tsv/)`: de echte oorspronkelijke queued/in_progress workflow gebruikt correct `@json | while read -r run_json`, maar een andere, goed afgebakende *merged branch sweep* gebruikt `sweep-candidates.tsv` voor alleen branch-naam en SHA.
- Verwar twee ongerelateerde werksituaties niet: parseer Actions-runs uitsluitend als volledige JSON-records voor juistheid van run_id, status, sha en tijd; de beveiligde mergetakopschoning blijft apart en mag geen runtime-job-ID herinterpreteren. Scope regressie tot `for status in queued in_progress; do` vóór originele `# Delete only unprotected non-main refs` en eis géén TSV binnen die run-lus; valideer beide secties.
- Geen bronworkflow aanpassen, geen janitor-permissies verlagen, geen workflowcancellaties uitvoeren of nieuwe scheduler bouwen. Incident `powerhouse|brain|janitor-tsv-fixture-global-scope-drift|20261102-v1`, oorspronkelijke CI- en full-BRAIN-resultaten, regressie en preventieregel horen bij dezelfde ONE BRAIN meting; behoud evidence-first terminal en waarheidsweergave in Portal.

## P0 2026-11-02 — derde onafhankelijke Janitor-branch-sweep is geen testafwijking in runtime

Oorspronkelijke volledige BRAIN #41418160550 (5.377 tests, 5.348 geslaagd, 27 mislukt) registreert een verouderde `cache isolation covers both existing Janitor jobs` assertion die precies twee jobs verwacht. De oorspronkelijke Janitor heeft nu **drie** jobs: beveiligde `janitor` (cache-mode none), `branch_reconciler` (cache-mode none) én de aparte `branch_archive_sweep` met `needs: janitor`, 20-minutentijdslimiet, 900-seconden begrenzing en cap 150, zonder acties/cache.

Veilig herstel: test de twee oorspronkelijke no-cache jobs ongewijzigd, erken en controleer de derde beheerde branch-cleanup job afzonderlijk en verifieer geen Actions-cache en geen per ongeluk uitgebreide rechten. De workflow, personeelstoegang, branchrefs, jobplanning, provider-cancellations en cron blijven ongemoeid; test geen 'exact twee jobs' wanneer een geverifieerde derde veilig is. ONE BRAIN `powerhouse|brain|janitor-third-job-test-inventory-drift|20261102-v1`; originele regressie+historisch/shadow/canary en volledige BRAIN/terminal verplicht voor bewezen herstel.


### Additional bounded branch-synchronization assertion
The independently failed `tests/brain-autonomous-branch-sync-4914.test.mjs` used `workflow.split('  branch_reconciler:\n')[1]` as an unbounded suffix, then `doesNotMatch(reconciler,/^    needs:/m)`. The appended legitimate `branch_archive_sweep` contains `needs: janitor`, thus false-positive. Now bound the `reconciler` block to the next `branch_archive_sweep` heading, verify no `needs` within its own block, and separately require the archive `needs:janitor` and `timeout-minutes:20`. This is test-only; no source workflow change.


## Janitor agent incident-loop continuity — 2026-11-02

In the existing hourly `Powerhouse Repository Janitor`, the named `janitor-incident-agent` is the original GitHub delivery-agent observer and positive successor verifier, not a new scheduler or issue store. Reuse incident #5320 and first-failure fingerprint `github|janitor-terminal-lease|bounded-successor-history|http422-sigpipe|20261101-v1` for history, and prevention contract `github|janitor-agent|self-observation-positive-successor-proof|20261102-v1`. The agent must capture original run/attempt/SHA/outcome and independent source proof; cause uncertainty is explicit. A partially sampled closed PR view must never prove the absence of a merged successor. Search may locate a candidate, but only direct merged PR readback of exact `Obligation-ID` plus `Supersedes` may validate it; #2225/#2353 is the regression witness.

On native job failure, original `if: always()` observer writes append-evidence in the SAME Janitor artifact and original issue; remote writeback must be read back. It cannot hide failed step outcomes with telemetry success or artifact upload, cannot claim production success from tested code, and cannot alter another writer's branch. The exclusive original GitHub owner handles protected remediation and follow-on run, while Brain/Heartbeat and portaal display only evidence-backed red/orange/green granularity. No duplicate scheduler, PR, incident fingerprint or unsupported automatic provider permissions. Rule is permanent; end-to-end runtime verification remains independent of protected CI.

## 2026-11-02 — native GitHub run ID is not a PR number
- Incident #5320, exact native run #41508842023, original cleanup and independent readback **success**, but same-run incident observer **failure**: `JANITOR_AGENT_WRITEBACK_OR_SOURCE_FAILED:RUN_IDENTITY_INVALID`.
- Direct proven cause: agent reused PR number bound `numberOk(x)<1_000_000_000` to reject the real **11-digit GitHub Actions run ID** before writing its artifact and Brain occurrence. Do not confuse entity identifier types. New `runIdOk` allows positive safe integers; PR successor validation retains its own bound. Reuse the original hourly Janitor; no extra cron, permission relaxation, bypass or false green. 
- Same-lineage regression `tests/brain-janitor-agent-self-recovery-20261102.test.mjs` must replay run #41508842023 and reject invalid run IDs as well as run IDs misused as PR numbers. Fail-closed original issue/Brain occurrence proof remains mandatory on any actual cleanup/readback failure. Fingerprint `github|janitor-agent|github-run-id-over-billion-rejected-by-pr-validator|20261102-v1`. Only claim agent runtime green after protected merge, a fresh native Janitor and artifact/readback.
## 2026-11-02 — Original private-forecast + economics recovery routing (evidence truth)
Read ONLY original source rows for `powerhouse_one_brain_runtime_health_v1`, the latest unique runtime events by exact `event_type + source + subject_key`, original `powerhouse_forecast_resolution_candidates_v3` and guarded per-action economics readback. A same-key event from any other source never overrides the original producer. Use `planOriginalPowerhouseEvidenceRecovery` from `brain/observability/runtime-evidence-debt-classification.mjs` as an **advisory, read-only** owner router, not an executor. 2026-11-02 independent counts: 2,286 private person + 661 private company = 2,947 overdue calibration obligations; 0 public eligible and 0 positive first-party outcome candidates; 7 completed actions missing independent costs (5 SalesRobot DMs, 2 email followups), all 7 have provider IDs and linked outcomes, which do NOT establish costs. Route private matches to existing first-party outcome resolver, cost evidence to original economics owner, public market only to public calibrator. No simulated negative outcomes, zero costs, customer consent, public AI on private scopes or second scheduler. Original incidents `powerhouse|revenue-flywheel|forecast-calibration-evidence-due|20261029-v1`, `powerhouse|full-cycle|publication-predictive-proof-gaps|20261029-v1`, `powerhouse|economics|completed-actions-missing-observed-cost-evidence|20261029-v1` remain open until independent provider/tenant readback and production proof. Mandatory replay: `tests/brain-powerhouse-runtime-evidence-debt-20261030.test.mjs`, learning: `brain/learning/2026-11-02-private-recovery-routing-v1.json`, human source: `docs/changes/2026-11-02-private-recovery-routing.md`. Never claim green merely because this source or test merges.

## 2026-11-02 — Original Janitor step-ID/name regression guard (P0)
Original BRAIN delivery run #41518702294 (backend job #125529347516) failed **five** Janitor regression tests, not the live cleanup: two tests in `tests/brain-janitor-bounded-cleanup.test.mjs` and three in `tests/brain-janitor-final-readback.test.mjs` searched the obsolete YAML text `- name: ...` and sliced the empty string because the ORIGINAL protected Janitor now has stable YAML `- id: janitor_cleanup_reconcile` and `- id: janitor_cleanup_readback` lines immediately before the names. This is a regression-test selector defect, NOT evidence that bounded provider-page scanning, live PR head checks, terminal-lease reopen safety or readback disappeared. Every Janitor/Brain/delivery agent must require a unique step-id anchor, exact expected display-name, non-empty bounded original step range and preserve every security invariant assertion. Do not change the actual workflow, token permissions, scheduler, cleanup/readback implementation or security gates to satisfy a stale text selector. Register once under fingerprint `github|brain-janitor|source-step-id-breaks-name-only-regression-fixture|20261102-v1`, append exact original job/run, preserve failure and test replay, and independently verify postmerge BRAIN plus unchanged native Janitor runtime after the next original execution. Learning `brain/learning/2026-11-02-janitor-step-id-regression-v1.json`; original #5320 belongs to the Janitor lineage. No false claim of fully green production.

## 2026-11-03 — BRAIN main-indexed verification singleflight

Original incident [#5332](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/5332): a chat-launched second `verification_only=true` Unified Brain Delivery run was incorrectly dispatched because a verifier filtered `workflow_dispatch` runs by candidate `head_sha`. GitHub indexes those runs under protected **main** SHA; exact PR/head appears in original display title and inputs. The existing PR-group `cancel-in-progress:true` cancelled a running original job. All agents must delegate verification to the original `obligation-terminal-closure.yml` terminal owner. Before any permitted dispatch, query the original workflow's `branch=main&event=workflow_dispatch` runs, match exact PR + candidate SHA and active states (`queued`, `pending`, `in_progress`, `waiting`, `requested`); re-read just before dispatch. If found, observe same-flight and DO NOT dispatch or rerun; preserve writer lease. A read error is no proof of absence: fail closed. Permanent safety net: for `verification_only=true`, original Unified Brain workflow `cancel-in-progress` must be false, so even a redundant request cannot cancel the active job; keep normal source-PR cancellation semantics. Regression: `tests/brain-terminal-canonical-verify-only-dispatch-20261102.test.mjs`. Learning: `brain/learning/2026-11-03-brain-main-indexed-singleflight-v1.json`. No second scheduler, no fake BRAIN green; only exact original successful verification + protected merge + native readback can close issue.

## 2026-11-03 — terminal must paginate full native BRAIN history

Original incident [#5338](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/5338) after original [#5332](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/5332): terminal runs #41593213494 and #41593829735 failed with `BRAIN_FLIGHT_HISTORY_BOUNDED_UNPROVEN` because GitHub has 343+ main-indexed `workflow_dispatch` runs but singleflight inspected only the first 100. A bounded negative must never lead to duplicate dispatch; likewise a bounded positive-only safety check must not permanently starve valid exact-head merged PRs. The same **original** terminal owner shall use native `gh api --paginate --slurp`, read **every** reported page, demand `observed_rows == total_count` and distinct positive native run IDs, exact main-indexed `PR #<number> <candidate_sha>` display title, event and protected source. Provider error, page gap, duplicate/conflict or incomplete totals remain fail-closed and logged. If any exact original flight exists, observe it; if full history proves absence, double read and dispatch only once via the existing terminal. Preserve verification-only non-cancelling concurrency, Required, CodeQL, BRAIN and protected main lineage. Regression: `tests/brain-terminal-canonical-verify-only-dispatch-20261102.test.mjs`; pure selection helper `tools/delivery/brain-verification-flight-index.mjs`; original Brain learning `brain/learning/2026-11-03-brain-terminal-complete-run-history-v1.json`. No new cron, writer, fake statuses or provider scope escalation. Neither #5334 nor #5336 terminal closure is green until original native run readback.

## 2026-11-03 — zero silent incidents: original native Janitor observer readback
- **Geen enkele agent mag een groene jobstatus gelijkstellen aan incidentvrij.** Bij de oorspronkelijke Repository Janitor zijn gemeten uitzonderingen (e.g. `TERMINAL_LEASE_REOPEN_DEFERRED_HISTORY_UNPROVEN`) en een ontbrekend of ongeldig `janitor-runtime-actions.json` zelfstandig te melden incidenten, ook wanneer native `cleanup=success` en `readback=success`. Leefregel: een ongetelde, ongemelde of niet-herleidbare fout is zelf een fout. Exact native SHA, run-id, poging, fingerprint, owner, oorzaak/ONBEKEND, veilige herstelactie, regressie en laatste terugleesbewijs moeten beschikbaar zijn.
- De **bestaande** `tools/delivery/janitor-incident-agent.mjs --observe` blijft de enige schrijver van deze Janitor-signalen en gebruikt de bestaande GitHub issue #5320 en `public.brain_observe_failure` + onafhankelijke `brain_failure_occurrences` readback; één semantische fingerprint per foutklasse, één idempotente gebeurtenis per oorspronkelijke run/poging. Geen tweede cron, incidentenregister, publisher, bypass, of ongemerkte doorloop met exit 0 bij ontbrekende registratie.
- Trigger: originele Janitor cleanup/readback-stap faalt, geschiedenis blijft onbewezen, actiebewijs ontbreekt, issue-comment niet teruggelezen, Brain RPC faalt, of observer zelf faalt. Betrokken job/controle mag niet `GREEN` claimen zolang het bewijs ontbreekt. Herstel door oorspronkelijk bevoegd owner, feitelijke oorzaak en veilige minimale wijziging, historische regressie, Required/CodeQL/full BRAIN, beveiligde merge, originele natuurlijke run, provider/Brain/portaal-readback en aantoonbare herhalingspreventie.
- **Meetbare beperking:** deze broncode borgt alleen de geïstrumenteerde Repository Janitor. Om 'altijd' te bewijzen moeten per originele agent/scheduler/provider ook event-verzending, te laat/missing event, reporter-liveness, incidentregistratie, herstelresultaat, herhalingsmeting en veilige portaalprojectie onafhankelijk worden gedekt. Niet-instrumenteerde agent is `COVERAGE_UNKNOWN`, nooit `0 fouten`. Geen claim dat toekomstige fouten absoluut onmogelijk zijn; voorkom bekende oorzaken en detecteer regressies meetbaar.
- Replay/shadow/canary: `tests/brain-janitor-no-silent-incident-20261103.test.mjs`; incident/fingerprint `github|janitor|history-deferral-without-incident-readback|20261103-v1` en `github|janitor|native-cleanup-artifact-missing|20261103-v1`. Andere blocker #5333 (archive HTTP403), provider-ghosts en drift blijven apart open.

## 2026-11-03 — Incidents cannot disappear between observation, report and repair

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. Every original ONE BRAIN/Powerhouse/Heartbeat agent must reconcile independently observed provider event IDs with one canonical `brain_observe_failure` occurrence plus authoritative registry readback and the original owner's safe recovery obligation. Lack of reporting is itself `UNREPORTED_PROVIDER_FAILURE`, never success. `SAFE_RECOVERY_REQUIRED` means try a bounded, permitted fix under the existing writer; authorization-only boundary must be explicitly escalated without bypass. `RECOVERY_NOT_PROVEN` means no `FIXED`, no green and no live claim before regression, exact release SHA, skill-version writeback and independent provider/production result. A later event with the same fingerprint after verified repair is `REGRESSION_RECURRED_AFTER_VERIFICATION`: reopen the same canonical root cause, study escape path and strengthen generator/preventive test rather than creating duplicate incidents. The pure auditor is `brain/observability/incident-obligation-assurance.mjs`, policy `brain/policies/powerhouse-incident-register-and-self-fix-v1.json`, native preflight `scripts/brain/chat-learning-preflight.mjs`, regression `tests/brain-incident-register-self-fix-preflight-20261029.test.mjs`. No new cron, side-effect retry or registry. Preflight status READY alone proves only code contract; if original source observations, Supabase receipts and consumer/runtime readbacks were not supplied, audit MUST say `SOURCE_COVERAGE_UNVERIFIED`, never `ALL_GREEN`. Actual all-agent runtime adoption and portal tenant-safe readback require separate original-owner verification; they are not solved by marking a policy ACTIVE.

## 2026-11-03 — Original ONE BRAIN OBSERVED failure backlog: source evidence, no cosmetic green

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. Before any original agent claims self-healing, fetch the complete `public.brain_failure_registry` via original authorized server, verify exact count and current source timestamp; pass as `executionContext.failureRegistryEvidence` to original `scripts/brain/chat-learning-preflight.mjs`. Existing `brain/observability/failure-backlog-assurance-v1.mjs` reports incomplete OBSERVED patterns and prioritizes current repeated errors for **their original fingerprint owners** without creating a second writer, scheduler, reporter or registry. Absent, truncated, duplicated or stale provider evidence is `SOURCE_COVERAGE_UNVERIFIED`, never zero or GREEN. Only aggregate totals may leave the owner-only boundary.

Production 2026-11-03: after two original CAS-backed source-evidence reconciliations, 230 `OBSERVED` remain, with 73 missing source RCA, 83 prevention and 122 regression references. The 89 corrected historical records (80 earlier and 9 additional) are documentary only, not 89 recovered production incidents. The remaining missing cause fields demand original job/provider evidence, not symptom text. `cron.job_run_details` succeeded can coexist with `brain_delivery_evidence` RED, and `intern.bg_brein_status_oordeel` may legitimately signal missing outcome proof; do not replace root cause with a status label. Never fill `OPEN_RCA`, `PENDING` or `none yet` as if proved.

Original owner must use existing exclusive CAS `brain_promote_failure` only for source-grounded facts; preserve all evidence and occurrences. Escalate permission-only steps, attempt authorized bounded repairs, record executable regression, exact protected CI+CodeQL+System Map, actual provider deployment/readback, next natural successful agent run, and later regression monitor. Read-only audit and successful local replay are not product live proof. Source learning: `brain/learning/2026-11-03-one-brain-observed-failure-backlog-recovery-v1.json`; replay `tests/brain-failure-backlog-assurance-20261103.test.mjs`, original P0 #4198. Keep the existing executor running; never create another.

## 2026-11-03 — Native generation provider mismatch / Radar billing credit-denial P0
Original incident #4198, source `brain/learning/2026-11-03-native-generator-radar-provider-repair-v1.json`. Every existing ONE BRAIN/Powerhouse content, radar, cron, editorial, recovery, deployment, customer experience and commercial agent MUST verify the original production Edge source against the exact **approved** `public.brain_ai_governance_registry` provider, use-case and model before calling an AI model. `bg-native-content-generate` deployed v17 incorrectly required Anthropic while `supabase-bg-native-content-generate-v4` is already approved for **OpenAI gpt-5-mini**. Permanent fix: align original native generator to provider OpenAI and strict JSON output while preserving Notion draft-only, editorial/factual, no invented metrics and source-number integrity gates. Regression: `tests/brain-original-native-generator-radar-provider-20261103.test.mjs`. Never edit governance authorization to make a failing runtime green; never spend/route to an unapproved provider.

The ORIGINAL `bg-kansenradar` use case remains approved for Anthropic; provider actually returned HTTP 400 **insufficient credit balance** on 2026-11-03. A safe original-source circuit breaker may avoid redundant provider attempts for 20h by reading existing canonical `brain_delivery_evidence.RED`; it must return 503 as a **known external billing blocker** and retain existing natural cron schedule and original owner. Do not call that a working opportunity/DM loop, clear status to GREEN, falsify a repair, switch to OpenAI using another use case's grant, auto purchase credits, create Make/Buffer fallback or send to external contacts. Real recovery requires explicitly authorized billing restoration or genuinely approved new provider use case, controlled generator execution, real downstream provider IDs and independent outcome readback. GitHub protected merge and Netlify READY do not themselves deploy the original Supabase Edge functions: require authoritative Supabase get_edge_function exact source identity and next natural run after protected change.

## 2026-11-03 — Owner OpenAI-only provider mandate: permanent original AI inference contract

OWNER_DECISION: OWNER_DIRECTIVE_20261103_ALL_AI_INFERENCE_VIA_OPENAI. For all current and future original Bedrijfsgeheugen, Powerhouse, Heartbeat, marketing, business intelligence, outreach, portal and recovery agents, use the OpenAI API as the **exclusive AI model inference** provider. Keep original Tavily, DataForSEO, Notion, GitHub, Supabase, Netlify and authorized social tools as external DATA/infrastructure systems; do not pretend those are AI provider substitutions. Never launch a second Powerhouse executor, Make/Buffer workaround or shadow AI provider just to make a broken workflow green.

Historical canonical `brain_ai_governance_registry` contains five still-ACTIVE Anthropic use cases (Kansenradar, experiment cycle, site chat, document extraction, connector guidance) and direct non-governed endpoint references in original source. Treat this as explicit SOURCE MIGRATION DEBT until each original functional owner changes source, use-case provider/model, security/data handling contract, skill and regression, and independently proves protected exact-head CI and provider outcomes. Suspended historical Make/Groq records remain suspended, never reactivated. Original governance `approved=true` is required on the precise OpenAI use case, no provider flip without owner evidence and compatibility review. No external send/publication without existing human consent. No artificial GREEN if original data proof, natural execution, authorization, token/credit or egress unavailable.

The first contained original source lane is `bg-kansenradar`: prior source uses Anthropic and 20-hour credit breaker; this breaker must NOT suppress the new OpenAI route. Use the already proven `gpt-5-mini` capability; validate OpenAI JSON object/task contract and source news confidence, preserve draft-only LinkedIn DM, original `bg_bewijs` event, daily cron, human review, idempotency and no invented facts. Original source migration `docs/changes/2026-11-03-owner-openai-only-provider-migration.md`, learning `brain/learning/2026-11-03-owner-openai-only-provider-policy-v1.json`, regression `tests/brain-original-native-generator-radar-provider-20261103.test.mjs`.

Every originally active Anthropic workflow that remains must have a specific original-owner repair obligation in ONE BRAIN; do NOT claim 'all OpenAI' until the exact runtime provider inventory and full successful real-world readbacks prove no active non-OpenAI inference path.

## 2026-11-03 OpenAI function-contract regression: original radar
An ACTIVE OpenAI governance record and valid JSON response do not prove the original model task is fulfilled. The first original OpenAI Kansenradar invocation (Supabase net request 19898) failed with OPENAI_OUTPUT_CONTRACT_FAILED: JSON mode permitted a wrapper, while the original tasks require root objects with oordelen/berichten arrays. Permanent original agent requirement: pass the original schema as an explicitly required OpenAI named tool, read the tool function arguments, validate mandatory fields and reject malformed, missing or refused outputs without status laundering. Original source evidence, no-send drafts, cron and single writer stay intact. See brain/learning/2026-11-03-kansenradar-openai-schema-contract-v1.json; require protected regression and real provider readback, not simply successful source compilation.

## 2026-11-03 OpenAI-only business news original-owner source recovery
The original bg-bedrijfsnieuws provider was still Anthropic while its canonical shared bg-kansenradar-v1 governance approval became OpenAI/gpt-5-mini. This is source drift: restoring Anthropic approval is forbidden. Original news sourcing may keep Tavily as a search/data provider, but AI analysis and DM drafting MUST use the specific OpenAI ACTIVE model use case. Before any release verify original Oordeel function schema and tool argument parsing, reject malformed output, preserve original source date/identity/DM quality rules, public.bg_bewijs, original daily cron and status suggested without send. Require protected Required/CodeQL/BRAIN, original Supabase exact-source runtime readback, source effect and later recurrence. Learning reference brain/learning/2026-11-03-bg-bedrijfsnieuws-openai-provider-reconciliation-v1.json, test tests/brain-bedrijfsnieuws-20261029.test.mjs. No second agent, scheduler or fallback.

## 2026-11-03 — Original website/portal/translation Brain OpenAI-only migration
OWNER_DECISION OWNER_DIRECTIVE_20261103_ALL_AI_INFERENCE_VIA_OPENAI applies to original `netlify/functions/_brain-ai.mjs` and its existing wrappers `vraag.mjs`, `portaalvraag.mjs`, `i18n-translate.mjs`. Retain existing Brain `runGovernedProductionAI` registry/use-case/policy decisions, original `assertTenantAiAllowed` for Confidential, source index-only Q&A, bounded translation shape and original token usage writer. The original website/portal/translation Brain adapter may invoke ONLY the OpenAI Chat Completions endpoint with approved `gpt-5-mini` and the original Netlify `OPENAI_API_KEY` secret, never Anthropic/Composio/Groq fallback. Source evidence: `brain/learning/2026-11-03-netlify-shared-openai-only-v1.json`, regressions `tests/brain-netlify-shared-openai-only-20261103.test.mjs` and original token/translation tests. No parallel executor, route or new sender. A protected code merge cannot prove Netlify deploy readiness or confidential tenant isolation: require actual Netlify commit_ref readback and original authorized provider response; if the server OpenAI key is unavailable, show a truthful unavailable state, not green. The active canonical governance row `netlify-vraagbalk` requires a documented provider/data protection owner handover, separately from source changes.

## 2026-11-03 — Website OpenAI 502 must expose a privacy-safe source error class
Original live website /api/vraag returned HTTP 502 despite Netlify READY and its production OpenAI secret being present; original Netlify request 01M6GTF340SR8RZ9V8DSKDY5XH had no source exception classification. Standard for all original owner agents: catch and log an allowlisted machine-safe failure category (OpenAI HTTP status group, refusal, empty output, original policy denial), never raw provider messages, prompts, request/tenant payloads, tokens or keys. Keep user-facing error generic and RED; write original source evidence to Brain/Heartbeat and identify actual cause before implementing fix. Original regression tests/brain-netlify-website-openai-diagnostics-20261103.test.mjs; exact protected merge and independent production readback are mandatory. No duplicate executor and no fabricated GREEN.

## 2026-11-03 — Original CRO experiment AI use case: OpenAI-only and no experiment without real evidence
Owner direction 2026-11-03 requires model-inference provider OpenAI. Original bg-experimentcyclus v8 on Anthropic is not allowed to silently use legacy provider. Before a new experiment original CRO owner must preserve `bg_experimentcyclus_poort` measurements/human approval, at most one ACTIVE/PLANNED experiment, `MIN_BEZOEKERS=150` and original source-measured page matching. Only the specific ACTIVE approved OpenAI use case may call the model; enforce named tool `voorstel` and the original required schema. Do not let invented visitor counts, unmeasured pages, unexpected tool payload or model credits produce a green experiment. No second scheduler. Source tests `tests/brain-experimentcyclus-openai-only-20261103.test.mjs`, learning `brain/learning/2026-11-03-bg-experimentcyclus-openai-only-v1.json`. Migrate original governance only at matched protected release; prove exact Supabase provider source and next actual natural result. Any no-experiment/no-traffic early return is not proof of a working OpenAI model call.


## 3 november 2026 — originele website-OpenAI lege output / tokenbudget

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. De bestaande publieke `/api/vraag` heeft originele echte probe `pg_net:19999` HTTP502 met privacy-veilige `X-BG-Recovery-Class: OPENAI_EMPTY_RESPONSE` bevestigd. Historische voorafgaande `OPENAI_PROVIDER_ERROR_400` is een afzonderlijke oorzaak, niet gelijk aan leeg antwoord. De oorspronkelijke gedeelde `netlify/functions/_brain-ai.mjs` had `max_completion_tokens:600` voor GPT-5-mini website-antwoorden, `500` voor portal; onzichtbare redeneringstokens vallen onder hetzelfde budget. Elke bestaande website/portal AI-agent moet daarom het modelbudget en `reasoning_effort` afstemmen op korte zichtbare tekst, een echte API-respons met `finish_reason=length` zonder tekst als `OPENAI_OUTPUT_BUDGET_EXHAUSTED` classificeren en anders `OPENAI_EMPTY_RESPONSE` rood houden. Geen ruwe providerfout, prompt, profiel, geheim of klantcontext in logs/headers. Geen stil alternatief model of ongeautoriseerde terugval. Verplichte eindproef: exact beschermde Required/BRAIN/CodeQL, Netlify deployed `commit_ref` en echte openbare HTTP200 met niet-lege, brongetrouwe tekst; geen omzetclaim uit Q&A. Volg originele regressie `tests/brain-netlify-openai-website-output-budget-20261103.test.mjs` en leerrecord `brain/learning/2026-11-03-website-openai-empty-response-recovery-v1.json`. Case https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198.

## 4 november 2026 — GA4 Data Spine: herstel geen vrijblijvende melding

Fingerprint: `powerhouse|ga4|empty-success-without-resolve|20261104-v1`. Oorspronkelijke bron: `bg-analytics-sync-composio`, originele 6-uurscron `#42`, exact één GA4-source owner. Historische `HTTP200 + status=ok + pages_opgehaald=0 + metingen_ingevuld=0` gaf geen verse Data Spine-waarneming en geen actieve reparatie, hoewel de data voor CRO noodzakelijk is.

Operationele permanente correctie voor alle agents: **elke rode, ontbrekende of verouderde noodzakelijke bron** vereist binnen dezelfde ONE BRAIN-owner een idempotente, CAS-bewaakte herstelverplichting, een uitvoerbare diagnose en een onvervalste onafhankelijke eindmeting. Een GitHub-commentaar, geslaagde synchronisatie, lege CSV, incidentticket of PR-merge is nooit een hersteluitkomst. Ontbrekende optionele consent-afhankelijke GA4-data mag niet als nul bezoekers, mislukte marketing of echte conversie worden verzonnen. Onderscheid onafhankelijk provideraggregaat, dimensie-/campagne-attributie en site-consent; houd datakwaliteit RED/UNOBSERVED zonder echt actueel bronbewijs. In de eigen GA4-functie wordt lege providerdata nooit als bruikbare meting gemeld: na een onafhankelijke aggregaat- en consent-aware eerste-partijprobe onderscheidt de owner `CONSENT_LIMITED` (HTTP200 transport maar `source_data_available=false`, `bg_bewijs(false)` en géén tracking zonder toestemming) van `NO_SOURCE_DATA` (HTTP503, werkelijke te onderzoeken afwijking). Beide houden de bestaande datawaarheid eerlijk en actualiseren uitsluitend de originele `brain_create_obligation` + `brain_transition_obligation`-CAS. Wanneer er nul consented niet-robot website-events waren, is 0 GA4-rijen niet automatisch een Google-defect; de bestaande privacyarme eigen interactiedata is gescheiden bruikbaar voor CRO, nooit als GA4-sessies.

Bestaande `MEASUREMENT_REPAIR`-verplichting `dee955d9-9e90-43f3-9b8a-2257bce3f1a5`, status `READY` bij deze bronkandidaat. Beschermde merge, originele Supabase Edge runtimeversie/hash, natuurlijke cron #42, actuele GA4-bron/portaaldata, uitkomst en leervastlegging zijn pas terminal bewijs. Test: `tests/brain-ga4-empty-source-autonomous-owner-20261104.test.mjs`; learning: `brain/learning/2026-11-04-ga4-empty-provider-source-owner-repair-v1.json`.

## 4 november 2026 — privacygrens is géén herstelbare GA4-storing

ONE BRAIN fingerprint `powerhouse|ga4|source-health-privacy-limited-misclassified-as-recoverable-failure|20261104-v1`. Original collector-proef na beschermd gemergede #5400: Edge v15 `bg-analytics-sync-composio`, originele provider-request #20617, echte Google GA4-sessies/events 0, menselijke website-events mét analytics-toestemming 0 voor 3 november. `bg_ga4_sync=privacy_limited`; `source_data_available=false`. De originele Data Spine had daardoor `RECOVERY_DUE/STALE` als generieke technische reparatie, zonder te kunnen zien dat **de privacygrens** de oorzaak is.

Dezelfde originele read-only `powerhouse_data_spine_health_v1` moet voortaan onderscheiden: bij **laatste** native GA4-syncreceipt `privacy_limited` binnen acht uur, exact gekoppelde `ga4_source_empty_observed` met onafhankelijk Google-aggregaat0 en consented-first-party-presence=false, luidt `operational_state=CONSENT_LIMITED`, maar `freshness=STALE` blijft ongewijzigd. Bij ontbrekend bewijs, nieuwe fout of verstreken ouderdom wordt het oorspronkelijke `RECOVERY_DUE`. Geen schijnbare GA4-sessies, nieuw bronbewijs, dwang tot toestemming, verhullend groen, publicatie of tweede scheduler. Laat de oorspronkelijke CRO-owner de privacyvriendelijke eigen web-events gebruiken voor praktische verbetering waar toegestaan.

Migratie `supabase/migrations/20261104090000_ga4_consent_limited_data_spine_truth_v1.sql` en `tests/brain-ga4-consent-limited-data-spine-state-20261104.test.mjs` zijn alleen origineel `LIVE` na Required/BRAIN/CodeQL, beschermde merge, originele Supabase migratie/provider-readback, natuurlijke #42 en terugschrijving in ONE BRAIN.

## Permanent migration history drift prevention — provider version/name authority (2026-11-04)

Before promoting any original migration/GA4/experiment candidate to global green, compare **all** `supabase_migrations.schema_migrations` rows against `supabase/migration-history.lock.json` and `supabase/migrations/*.sql` by exact version **and** name. A provider-applied version missing from source must be included by the same original owner with true source-readback timestamp and protected BRAIN historical replay; never reapply migrations or fake lock data. Historical test baselines are minimums, not caps. Evidence: provider 801, historical Git 800 with zero 800-row identity changes and new applied `20261104090000:ga4_consent_limited_data_spine_truth_v1`; original BRAIN run 41830031893/job 126574955004. Original ONE BRAIN `supabase|migration-history|provider-801-source-800|20261104-v1`; single canonical release writer only.

## 2026-11-04 — Original CI browser proof for evidence-only GitHub merges

A protected main merge of only the original Portal Playwright spec must not disappear from browser verification merely because `portal-v2/**` runtime source is unchanged. Keep the **existing** Portal V2 Production DOM Readback workflow as sole browser authority; trigger on its original integration specs and same workflow YAML. Preserve exact Netlify immutable deployed SHA, protected-main ancestor, strict repeated CI-only file allowlist, full original browser/visual/role tests and fail-closed runtime SHA drift. Never fake main deployment identity for docs/tests/agent source commits. Original PR #5412 had no natural browser run after its test fix; previous original #41832239828 had 1 failure. Canonical ONE BRAIN `portal|browser-readback|test-only-main-not-triggered|20261104-v1`; no duplicate workflow/scheduler or waivers.

## Migration lock must move with the migration (2026-11-05)

Provider 805 versus lock 801 after four official migrations on 5 November. Before reporting BRAIN or terminal closure green, compare all `supabase_migrations.schema_migrations` rows with `supabase/migration-history.lock.json` and `supabase/migrations/*.sql` by exact version and name, and append the missing lock rows in the same lineage. Fingerprint `supabase|migration-history|provider-805-source-801|20261105-v1`; evidence original BRAIN run 42020903893.

- Migration-lock tests now run in the required PR check before merge (5 Nov 2026, fingerprint `supabase|migration-history|pre-merge-lock-gate|20261105-v1`); provider-only migrations outside Git still need provider readback.

- Content chain has a measurement stage (5 Nov 2026, fingerprint `content|publication-chain|measurement-stage|20261105-v1`): LEARNED only from a SUFFICIENT measurement.

- A skill that gains the incident-loop marker leaves loop_debt_baseline in the same change (5 Nov 2026, fingerprint `brain|incident-self-fix|loop-debt-baseline-marker-parity|20261105-v1`).

- Internal-link assertions accept the site origin or a relative path to the same target (5 Nov 2026, fingerprint `seo|afas-oci|internal-link-origin-agnostic-test|20261105-v1`).

- The PR check runs tests that reference changed files; a test already red on the base is reported (KNOWN_RED_ON_BASE), a new failure blocks (5 Nov 2026, fingerprint `ci|required-test|changed-path-test-selection|20261105-v1`).

- Daily qualified-visits target (`config/visitor-growth-target.json`): indexing and technical SEO first, then keyword-to-page match, internal links, LinkedIn links with UTM; new content only for a proven intent gap (5 Nov 2026, fingerprint `seo|visitor-growth-target|daily-qualified-visits|20261105-v1`).

- Skills growth-swarm, seo-conversion-orders and linkedin-company-growth now carry the visitor target and LinkedIn UTM rule (5 Nov 2026, fingerprint `seo|visitor-target-skill-sync|20261105-v1`).

- LinkedIn links with UTM go in the first comment, never in the post text (5 Nov 2026, fingerprint `seo|linkedin-link-in-comment|20261105-v1`).

## 2026-11-05 — oorspronkelijke data-spine beslissing mag niet verouderen tussen twee bron-ticks

Source-backed incident `powerhouse|heartbeat|data-spine-10m-watchdog-missing-native-decision-stage|20261105-v1`. Native `powerhouse_data_spine_watchdog_v1` heeft bronwaarheid en guard elke 10 minuten, maar miste de `decision`-fase. Een 30-minutenbrug was geen actuele bron-eigenaar voor een 10-minuten-evidence contract: 13:44 UTC was guard 13:41 groen met `unhealthy_sources=0`, decision 12:51, echte loop AMBER.

Dezelfde bestaande native watchdog registreert voortaan de expliciete `decision` met **dezelfde bron `v_gaps` en exact `p_now`** als haar action/outcome/learning/guard. Een no-op is alleen `VERIFIED_NO_SOURCE_REPAIR_REQUIRED` bij 0 slechte bronnen; bij >0 `ORIGINAL_SOURCE_REPAIR_REQUIRED` zonder groen. Bewaar `customer_outcome_verified=false` en `causal_learning_verified=false`, bewaak service-role-only execute, geen aparte cron/agent/bron. Dit is Heartbeat/ONE BRAIN bronintegriteit, NIET bewijs van klantimpact, SEO-effect of omzet. Na protected merge alleen afronden bij onafhankelijke originele migratie + definitie- en volgende natuurlijke stage-readback; log aparte downstream resultaten onder bestaande ONE BRAIN fingerprint. Regressie `tests/brain-original-data-spine-decision-same-tick-20261105.test.mjs`.

- Migration 20261105134200 added to the lock after #5450 (provider 808 = lock 808) (5 Nov 2026, fingerprint `ci|migration-lock|data-spine-decision-receipt|20261105-v1`).

- GitHub/CI/credential error lessons (6 Nov 2026, fingerprint `github|delivery|error-register-gap-lessons|20261106-v1`): 15 PROVEN lessons with active rules in the delivery preflight; read them before any branch, commit, merge, workflow or token action.

- i18n patch keys vs build segments (6 Nov 2026, fingerprint `i18n|cache|blog-2026-11-06-segment-keys|20261106-v1`): after any public text change verify the patch against `STATIC_I18N_CACHE_MISSING`; the build looks up final page blocks, not sentences.

- Site, CSS, schema, test and CI error lessons (6 Nov 2026, fingerprint `site|delivery|site-and-ci-error-lessons|20261106-v1`): 11 PROVEN lessons with active rules in the delivery preflight; read them before any site, generator, test or learning-record change.

- Planned-action-triggers, tweede golf (6 Nov 2026, fingerprint `delivery|preflight|planned-action-triggers-wave2|20261106-v1`): 17 regels vuren nu op de geplande actie; zoek open PR's op head en bestandspad vóór een nieuwe branch of PR en vóór wijzigingen aan lessen, regels of triggers.

- Daglijkse blog-renderer (6 Nov 2026, fingerprint `powerhouse|daily-blog|markdown-list-in-heading-and-paragraph|20261106-v1`): een kop is alleen zijn eerste regel en `assert_rendered_body_clean` blokkeert markdown-lijsten in `p`/`h2`; lees het blokkaderegister vóór blogwerk. Gepubliceerde artikelen zijn niet hersteld.

- Zeven gepubliceerde blogartikelen hersteld (6 Nov 2026, fingerprint `powerhouse|daily-blog|published-articles-markdown-repair|20261106-v1`): een corpustest controleert elk gecommit artikel op lijstregels in p/h2/h3, meerregelige koppen en ongeldige JSON-LD; voeg bij nieuwe blogwijzigingen de Engelse cache aan voor elke nieuwe tekstknoop.

- Daily blog candidate paths vs closure policy (7 Nov 2026, fingerprint `powerhouse|daily-blog|i18n-patch-closure-exemption|20261107-v1`): every path the daily blog workflow stages must be in `runtimeClosurePathPrefixes`; the English cache patch `powerhouse-blog-<date>.json` is now covered and a test reads the workflow paths.

- i18n blog patch keys, repeat (7 Nov 2026, fingerprint `i18n|cache|blog-2026-11-07-segment-keys|20261107-v1`): the daily blog patch again missed two build keys (whole paragraph and intro excerpt); after a daily blog merge check the BRAIN backend lane and add exact keys from `STATIC_I18N_CACHE_MISSING`; the generator is not fixed.

- Daily blog i18n, both key views (7 Nov 2026, fingerprint `i18n|cache|daily-blog-two-key-views|20261107-v1`): the workflow now also prepares and validates the English cache on the clean committed tree (`--prepare-cache=powerhouse-blog-<date>-committed.json`) in both candidate steps; a test pins the order; not proven until the blog run of 8 Nov.

- Git file listing buffer (8 Nov 2026, fingerprint `ci|git|shared|ls-files-default-maxbuffer|20261108-v1`): `execFileSync`/`spawnSync` default to a 1 MiB output buffer and `git ls-files -s` of this repo passed it, which turned the required `test` red on every PR (`ENOBUFS` in `tools/build/artifact-id.mjs`); the git listings in `tools/build/artifact-id.mjs` and the delivery test-coverage guard now set `maxBuffer` and a test pins both; not proven until a PR merges green with the fix.

- Required test npm install (8 Nov 2026, fingerprint `ci|npm|required-test|ffmpeg-static-postinstall-504-repeat|20261108-v1`): root `ffmpeg-static` downloads a binary in its postinstall and a GitHub 504 failed `npm install` in the required-test preflight; the same fix existed only in `lane-backend.yml` since 5 Nov, so after fixing an incident search every workflow for the same command; preflight and the Netlify parity install now use `--ignore-scripts`; not proven until a PR merges green.

## 2026-11-11 — Portal V2 klantinvoer is geen Brain/Heartbeat-uitkomst (#4215)

- Wanneer het portaal een veld wijzigt, respecteer de **oorspronkelijke** tenant-bound `/api/portal-state` en `createPortalDomainState` bron. Geen Heartbeat-succes zonder exact bijbehorende durable BusinessInput/causal generation ACK; geen Powerhouse-gebruik, adviesverbetering, actie of geleerde les claimen zonder onafhankelijke consumer-/outcome-readback op dezelfde principal en revision.
- Unknown/lege input `null` ≠ gemeten nul. Het wissen van een verplichte waarde trekt de oude fact terug; impact mag de afhankelijke pagina's invalidateren, maar ontbrekende data nooit als besparing, omzet, 0-evaluatie of succes classificeren.
- Meerdere nog niet ingediende ouder-/kindveld-wijzigingen delen de meest actuele originele sectiesnapshot. Eerdere server-durable journaals van een ander/eerder writer mogen niet door de volgende klantupdate worden overreden: `PORTAL_BRAIN_REPLAY_SOURCE_CONFLICT` blijft hard stop voor conflicterende source, met eigenaar en incidentbewijs.
- Demo-only input is lokaal, heeft geen providerrecord, mag geen Brain-pending queue/ACK, runtime-outcome of sociale/commerciële omzetresultaten aanmaken. Bij echte identiteitsovergang privé-DOM en transient evidence opruimen; init-anonymous is geen tenant-switch.
- Publicatiebron na PR #5598: main `8e291bf3493fdb87d052712e97c5a8126984a3fd`; Netlify `6af411b8d9fee5cd23a504b1`; oorspronkelijke productie-browser https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/42975963909: 16 PASS, 1 SKIP, 0 FAIL. Bewijs = browser/demoscenario's en visuele pariteit, **niet** geauthenticeerde klant→ONE BRAIN→Heartbeat-conclusie. #4215 blijft OPEN/EVIDENCE_DUE.
- Hanteer original-owned customer/tenant canary tests, waaronder `tests/brain-portal-agent-skill-causal-truth-20261111.test.mjs`, `tests/brain-portal-server-durable-replay-20261110.test.mjs` en `tests/brain-portal-demo-no-false-handoff-20261111.test.mjs`. Na protected check en echte productie-readback autonoom deployen; geen tweede executor, scheduler, provider of backup-writer.

## 2026-11-11 — No overwrite of unacked Portal runtime handshake (#4215)

- Existing runtime Powerhouse bridge is a transient projection/evidence handoff, not a second Brain and not proof of the durable original customer BusinessInput. A ready/in-flight or failed-ACK original UI message may **never be overwritten** by a newer event of the same kind. Repeated exact idempotency key is de-duplicated; genuinely different events retain distinct immutable message IDs; original 45s/focus/identity refresh retries an unchanged payload.
- Verify the identical ID and correlation echoed by the original `/api/brain-operating-loop` handler, not merely a POST status. The consumer must separately produce true source-backed Powerhouse/Heartbeat action/outcome/learning evidence; no synthetic sent, measured, published or revenue-green.
- The UI runtime principal uses the same identity **and server-issued tenant membership** as the original portal customer domain. Same authenticated user under a different company cannot replay queued data, send a prior company action, retain last action correlation or count a former company ACK.
- Regression `tests/brain-portal-runtime-bridge-handshake-no-loss-20261111.test.mjs` and `portal-v2/tests/powerhouse-runtime-bridge.test.mjs`. Same-session retry and existing customer server-journal are distinct proven scopes; process crash/closed-tab UI intent durability, all consumer ACKs and the 432 source-open content obligations remain EVIDENCE_DUE to their respective original owner. No new scheduler, queue, side-effect publisher, sender, storage engine or authorization bypass.

## 2026-11-11 — Onafhankelijke receiver-readback voor het originele Portal Brain record

`POST /api/brain-operating-loop` met 200/201 en correct geretourneerde `record.id`/`correlationId` is **geen** volledige handshake zonder een daaropvolgende geautoriseerde `GET` van hetzelfde bestaande endpoint met hetzelfde immutable record-ID, type, brontijd, Portal provenance en correlatie. Ontbrekende/onjuiste GET-records houden oorspronkelijke handoff pending voor idempotente retry op de reeds bestaande Portal runtime-refresh; daarmee wordt een verloren of verkeerde ACK nooit groen. De readback-GET is een onderdeel van de bestaande overdracht, geen tweede timer of uitvoerder. Regressies `portal-v2/tests/powerhouse-runtime-bridge.test.mjs` en `tests/brain-portal-runtime-bridge-handshake-no-loss-20261111.test.mjs`.

Belangrijk: zelfs bij exacte POST én GET is een Action slechts `REQUESTED`. Uitvoering, Heartbeat-consumptie, economisch resultaat en learning blijven afzonderlijk onbewezen totdat de oorspronkelijke eigenaar per stap een onafhankelijke ontvanger-/provider-ID vastlegt. Het serverduurzame BusinessInput-journal blijft exclusief bronautoriteit voor geauthenticeerde klantinvoer; een gesloten browser vóór ontvangst van een generieke UI-intentie valt buiten deze patch. Origineel #4215 blijft EVIDENCE_DUE.


## 2026-11-11 — All-15-loop fault isolation and no-drop original consumer handshakes

Fingerprint: `powerhouse|15-loop|unisolated-handoff-fault-blocks-other-owners|20261111-v1`. Original owner: native `powerhouse_refresh_loop_assurance_v1` / cron #171 / ONE BRAIN #4198, linked Portal #4215. Do NOT create an agent, cron, executor, publisher, provider fallback, unowned task or second obligation registry.

Within the original 15-loop assurance refresh, stage-receipt synchronization failure is **RED for all** registered active loops: the old receipts are not current proof. A failure confined to the original content handoff reconciliation is **RED for content-closed-loop**, while unrelated original loops must still receive their own independently verified stage updates and owner duties. Use bounded PL/pgSQL exception subtransactions for only these two internal, non-provider helpers; do not swallow send, content, security, auth, provider or consumer failures as success. Capture bounded SQLSTATE without customer data in original assurance state and same original Brain obligations. Existing unresolved content obligations and original provider IDs remain untouched; unknown external result is never eligible for blind replay.

The active #171 cron is a liveness witness, not a publication or customer-outcome ACK. Every original handoff must retain business timezone + tenant + source revision + immutable producer/consumer/provider ID + original recovery_owner/recovery_action, due timestamp, independent consumer readback, retry/lease and evidence stage; if missing, keep OPEN/EVIDENCE_DUE, not green. No aging-out, mass close, fake experiment effect or loss of cross-tenant isolation. Independently observe 2 real authenticated Portal clients, content/email/social and SEO/CRO outcomes before claiming full chain health.

New protected regression: `tests/brain-15-loop-assurance-isolated-failure-20261111.test.mjs`. Source owner may autonomously deploy through original Required/BRAIN/CodeQL, unmodified provider-applied lock during PR, protected preview and actual Supabase provider migration/lock reconciliation and original cron natural readback; new candidate source alone does NOT prove the migration is applied or that all loops are healthy. Preserve 403 historical overdue content records and two escalated `RESULT_UNKNOWN` jobs until actual original-owner readback provides safe resolution.

## 2026-11-11 — Native Supabase dubbele toegepaste migratieversie, 826/826 bronlock (#4198)

Fingerprint `powerhouse|migration|native-second-version-source-lock-drift|20261111-v1`. De echte provider bevat twee versies `20261111093500` en `20261111094222` met dezelfde naam `original_loop_assurance_fault_isolation_v1`, en 826 werkelijk toegepaste version/name-paren. De native tweede versie heeft 1 statement dat byte-exact gelijk is aan de bestaande beschermde bron; de eerste bestaat uit 3 originele statements. Bij bron-/provider-pariteitsverschil blijft **exact provider source** leidend. Herstel uitsluitend via dezelfde beschermde source history lineage, voeg een exacte tweede bronfile en append-only immutabele lockregistratie toe, test historische prefixes, behoud oorspronkelijke productie-registraties en registreer oorzaak als onbekend als de extra dispatch niet onafhankelijk te achterhalen is. Geen productiedatabase-history herschrijven/verwijderen of SQL replay puur om de telling groen te maken, **no second scheduler**, geen nieuwe agent, executor, publisher of provideractie. SOURCE/LOCK_PARITY ≠ klant-/provider-handoff-succes. Houd 15-loop/CONTENT_HANDOFF/Portal/CRO-resultaten `EVIDENCE_DUE` tot afzonderlijke originele consumer/provider-readback en gemeten learning; sluit nooit massa-openstaande verplichtingen administratief.

Regression: `tests/brain-native-826-provider-source-migration-parity-20261111.test.mjs`; machine learning `brain/learning/2026-11-11-native-second-provider-migration-parity-v1.json`; bronrunbook `docs/changes/2026-11-11-native-826-migration-provider-parity.md`. De oorspronkelijke eigenaar moet duplicate native version dispatchoorzaak opsporen en de bestaande protected release/admission waar nodig herstellen; zonder bewezen oorzaak geen fictieve preventieve complete-status.

## 2026-11-11 — Eén blijvend controleerbare handoff per actieve Powerhouse-lus en autonome veilige CRO-keuze

**Fingerprint:** `powerhouse|all-loops|one-owner-receipt-cro-autonomous-decision-continuity|20261111-v1`. Deze regel bindt ALLE bestaande 14 agent-specialisten en de bestaande 15 Powerhouse Loop Assurance-registraties. Er komt **geen tweede scheduler, agent, writer, publisher, store, emailverzender, Make/Buffer fallback of shadow Brain**. De enige autonome uitvoeringsroute blijft de reeds geregistreerde oorspronkelijke eigenaar in `powerhouse_loop_assurance_registry_v1` → originele `powerhouse_loop_assurance_state_v1` → `brain_obligations`, met natuurlijke runtime #171 en bestaande bevoegde andere bronjobs. Groen betekent ontvangst plus werkelijk afgedekte uitkomst; een draaiende cron of bron-ACK betekent nooit voltooid bedrijfseffect.

**Verplicht causale overdrachtrecord:** (1) unieke, onveranderlijke capability/tenant/sourceRevision en provider/event-/operation-ID, herkomst en toestemming; (2) producer-write plus server/provider-readback; (3) exacte gewenste consumer en bestaande writer-lease, expliciete claim/RECEIVED_NOT_PROCESSED; (4) feitelijk consumer-resultaat, onafhankelijke stage-ACK met UTC-brontijd, meet- en evaluatie-ID; (5) impact op andere relevante Portal-pagina's en modellen; (6) vastgelegde volgende originele actor, volgende natuurlijke uitvoermogelijkheid en einduitkomst; (7) ONE BRAIN-learning die in een latere echte uitvoer is teruggelezen en toegepast. Als één schakel ontbreekt blijft de originele verplichting `OPEN` of `EVIDENCE_DUE`; herstart mag uitsluitend dezelfde idempotente operatie na onafhankelijke provider-readback betreffen. Bij onbekend outbound resultaat nooit blind resend of republish, en bestaande `RESULT_UNKNOWN`/ESCALATED records niet verwijderen of massaal groen markeren.

**Per-lus foutisolatie en watchdog:** bij elke bestaande natuurlijke uitvoer alle 15 actieve lussen en alle open verplichtingen controleren, inclusief oudere dan acht dagen; geen age-out of stille wachtrij. Gebruik de al live original `powerhouse_refresh_loop_assurance_v1` met afzonderlijke `v_receipt_sync_failure_sqlstate` en `v_content_handoff_failure_sqlstate` fault isolation: falende centrale receipt-sync geeft eerlijk RED voor alle 15, falende contentconsumer geeft RED voor die ene contentlus terwijl de onafhankelijke oorspronkelijke uitvoerders doorgaan. Koppel iedere rood/oranje-status aan `recovery_owner`, `recovery_action`, `checked_at`, bewijs/reden en originele bounded CAS retry. Beveiligings-/consentgrenzen nooit omzeilen; geen tweede cron of handmatig proces dat originele producer kan dupliceren.

**Autonoom CRO, geen automatische fictieve uplift:** de originele Growth/SEO/UX-specialisten mogen een kleine, veilige, omkeerbare actie **zelf kiezen en via de bestaande beschermde CI/CD-keten live zetten zonder opnieuw toestemming te vragen**, maar alleen als de originele bron- en tenancy-consumer-ACK, echte vraag/gedragsdata, consent, risico-budget, originele writer-lease, versie/baseline, bevoegde uitgever en meetplan aantoonbaar geldig zijn. Lees bestaande `powerhouse_optimization_candidate_v1`, `powerhouse_optimization_closure_truth_v1`, `powerhouse_autonomous_experiment_readiness_v1`, `powerhouse_cro_experiment_evidence_v1`; rangschik op gerealiseerde klantimpact en meetbare website→lead→orderwaarde. Kies maximaal één bronverifieerbare kandidaat per originele lease, met gescheiden treatment/holdout, vooraf bepaalde beslisregel, protected Required/CodeQL/preview/merge, exacte productie-readback en niet-gecontamineerde sample. Pas bewezen verbetering pas later toe na echte volwassen resultaatmeting en expliciete originele ONE BRAIN/Heartbeat-leerontvangst. Zonder bevoegd of veilig experiment: autonoom `NO_SAFE_CHANGE_WITH_EVIDENCE` plus originele oorzaak en volgende source-fix; `REVIEW_REQUIRED` blijft open, nooit 'klaar', en nul assignments is geen uitgevoerde test.

**Onveranderlijke oorspronkelijke migratiebron:** originele native Supabase heeft 826 werkelijk toegepaste version/name-paren, inclusief 09:35 en 09:42 onder dezelfde echte naam; oorspronkelijke 825-prefix blijft ongewijzigd, exacte 09:42-SQL bestaat reeds na beschermd PR #5607. Deze broncorrectie borgt 826/826 in `supabase/migration-history.lock.json` zonder extra migration apply, geen native ledger overwrite en zonder job/herstart. Migratiepariteit is uitsluitend releasebewijs; geen klantuitkomst. De onafhankelijke acceptatie blijft: 2 echte geauthenticeerde tenant-proeven en daadwerkelijk nieuwe klantinvoer→Portal→ONE BRAIN→Powerhouse/Heartbeat→original CRO action→measured treatment/control→outcome→next-run learning. Originele issues #4198 en #4215 blijven open tot dat bewijs er is.

**Regression/learning:** `tests/brain-original-all-loop-cro-handoff-continuity-20261111.test.mjs`; `brain/learning/2026-11-11-original-all-loop-cro-handoff-continuity-v1.json`; menselijke bron `docs/changes/2026-11-11-original-all-loop-autonomous-cro-handoff.md` en ledger. Na wijziging: eerst originele protected Required/BRAIN/CodeQL, beveiligde main merge, daarna onafhankelijk Supabase-versie/bron/15-lussen-readback, en originele downstream stage-ACK. Nooit preventief alle statuswaarden wijzigen om te 'fixen'.


## 2026-11-12 — original Supabase native provider migration #828 closure

Provider `supabase_migrations.schema_migrations` independently reports **828** exact applied version/name identities, ending in `20261112140500/original_blog_provider_identity_handoff_v1`, attested 2026-11-12T13:37:15.498091Z. Any original protected SQL merge that applies in Supabase must be followed by the same original migration owner reconciling `supabase/migration-history.lock.json`, preserving prior provider identities and exact source SQL. No candidate may predeclare unapplied SQL as applied. On disagreement, fail protected admission, read authoritative provider ledger, update original source lock via protected Required + CodeQL and recheck parity; never rerun completed DDL or create a second migration worker. This closure is release-data parity only, not a blog analytics, historical social-learning or CRO business outcome. Regression tests/brain-production-supabase-790-provider-source-parity-20261102.test.mjs, tests/brain-supabase-migration-lock-provider-20261029.test.mjs.

## 12 november 2026 — providerverifieerde 830e migratie en verplichte bronlock-consumer-ACK
- Originele beveiligde #5652 is via Required/CodeQL/Supabase Preview naar main 6c67120161a891c3434032a5418afdc8d9cbc8d5 gemerged en de bestaande native Supabase-provider heeft daadwerkelijk **830** versies met terminal `20261112162500/original_metric_source_temporal_handoff_v1` (exact één keer) bevestigd op 2026-11-12T15:15:55.802Z. Oorspronkelijke `supabase/migration-history.lock.json` hield nog 829; dit is een herhaling van het 827→828→829-probleem, niet een ontbrekende native provider-DDL.
- Alleen de originele migratie/ONE BRAIN source writer mag deze bestaande lock append-only synchroniseren. Hij ontvangt expliciete provider-versie, naam, eigen bron/commit, idempotente correlatie en onafhankelijke readback; pas na een **PROCESSED**-ACK voor dezelfde originele lock-edit, beschermd Required/CodeQL/preview en daadwerkelijke main/providerversiepariteit is de overdracht voltooid. De native migratie wordt nooit opnieuw afgespeeld en de native history wordt nooit gewijzigd voor een groene status.
- Source-contract en preventie: `tests/brain-production-supabase-790-provider-source-parity-20261102.test.mjs`, `tests/brain-supabase-migration-lock-provider-20261029.test.mjs`, ONE BRAIN learning `brain/learning/2026-11-12-provider-830-migration-lock-parity-v1.json`. Geen parallelle executor, Supabase-migratieworker, Make/Buffer-route, onbewijsbare claim van provider-/CRM-uitkomst of kunstmatige afsluiting van de 439 originele contentverplichtingen. Dit herstel is migratiereleasepariteit; Portal UX en commerciële consumentbewijzen blijven aparte eindcontroles.

## 12 november 2026 — native #833 provider-naar-bronlock verwerking, zelfde oorspronkelijke eigenaar
- Originele beschermde #5667 bevat de definitieve uitvoerbare source/consumer/Heartbeat-correctie voor `OBLIGATION_IDENTITY_IMMUTABLE`; native Supabase `schema_migrations` heeft `20261112194500/original_growth_source_revision_identity_fix_v1` exact éénmaal toegepast en heeft **833** migraties. De originele GitHub-lock bleef 832. De originele migratiegeschiedenis blijft append-only en de native toegepaste SQL/trigger worden **nooit opnieuw afgespeeld of overschreven** om een status groen te maken.
- De al bestaande Supabase native provider→originele `supabase/migration-history.lock.json` consumer moet exact provider-versie+naam+SQL source+observed_at ontvangen, onder dezelfde oorspronkelijke owner/lease die bronlock bijwerken, onafhankelijk beschermd Required/CodeQL/Preview+main bevestigen en exact 833/833 teruglezen. Deze PROCESSED-ACK is verplicht vóór een opvolgende portaal-/SEO-/AI-release op die provider-epoch. Elke nieuwe release herhaalt dezelfde provider-versie-handoff, met ingestelde fout/oorzaak/owner/CAS-retry; geen nieuwe cron, second writer, Make/Buffer-fallback of security bypass.
- Originele autonome daglus #175→#140→ONE BRAIN→Heartbeat heeft 11 en 12 november de herziene 20 brononderdelen en exact actuele SHA-readbacks bewezen; gedeeltelijke provider-postmetingen, vier externe brongaten, onbewezen CTA-experimenten en commerciële uitkomsten blijven OPEN. Regressie `tests/brain-original-provider-833-immutable-replay-lock-20261112.test.mjs`, machine learning `brain/learning/2026-11-12-original-provider-833-source-lock-v1.json`, incident #4198.

## 12 november 2026 — historische Supabase-migratietests bewaken de onveranderlijke prefix

Een historische BRAIN-test die een eerder werkelijk toegepast migratieaantal van **826, 831 of 832** controleert, mag een geautoriseerde append-only provideruitbreiding naar 833 of hoger **niet** als regressie afkeuren. De test moet zowel de oude minimale prefixlengte als de exacte oorspronkelijke versie/naam/order-ankers (bij 826: de twee fault-isolation migraties; bij 831/832: de originele eindmigratie) controleren, plus uniciteit van de volledige actuele geschiedenis. Verplaatsing, verwijdering, duplicatie of herschrijving van een prefix blijft HARD RED. Een eerder toekomstige versie mag niet binnen die historische prefix voorkomen, maar mag na beschermde provideruitrol aan het einde worden toegevoegd.

De *actuele* complete migratiegeschiedenis blijft apart te verifiëren tegen `supabase/migration-history.lock.json` én de echte provider `supabase_migrations` geschiedenis; een test mag een provider/lock-afwijking nooit door `>=` goedkeuren. Herstel alleen de oorspronkelijke testasserties; nooit migrations, provider-state, RLS, permissions, protected Required/CodeQL of deployment-autoriteit aanpassen. Bij een echt verschil stop met fail-closed origineel BRAIN/supabase-authority herstel.

Historische regressies: `tests/brain-15-loop-assurance-isolated-failure-20261111.test.mjs`, `tests/brain-original-all-loop-cro-handoff-continuity-20261111.test.mjs`, `tests/brain-original-source-831-migration-lock-20261112.test.mjs`, `tests/brain-native-832-original-post-migration-lock-20261112.test.mjs`. Bronbewijs: native Supabase provider + originele lock 833/833 op 12 november; één bestaande ONE BRAIN en #4198, geen nieuwe scheduler/parallel delivery.


## 12 november 2026 — BRAIN flight HTTP 504: volledige, maar PR-tijdgefilterde GitHub-readback

Incident `powerhouse|terminal|unbounded-brain-flight-history-http504|20261112-v1`: de oorspronkelijke terminal-closure gebruikt na merge `gh api --paginate --slurp` over alle vroegere `workflow_dispatch`-runs en kreeg op 12 november voor PR #5673 een echte HTTP 504. Dit is geen bewijs voor een geslaagde terminale overdracht. De originele eigenaar `.github/workflows/obligation-terminal-closure.yml` gebruikt daarom de immutabele GitHub `pulls/<PR>.created_at` als ondergrens min tien minuten klokmarge. Een exact PR-nummergebonden BRAIN-flight kan niet vóór de PR bestaan. De origineel hoofdbranch-geïndexeerde workflow blijft met volledige GitHub-providerpaginering, twee onafhankelijke checks en exacte PR/head/merge-identiteit worden geverifieerd. Het oorspronkelijke indexscript weigert ontbrekende pagina's, dubbele IDs, verspringende totals, oudere resultaten en de GitHub-searchcap van 1.000 resultaten. Bij HTTP-fout blijft de afsluiting ROOD; geen fallback zonder providerbewijs, geen extra verifier-executor of scheduler.

Regressie: `tests/brain-terminal-canonical-verify-only-dispatch-20261102.test.mjs`. Code, ONE BRAIN learning, menselijke release-notitie en ledger zijn onderdeel van hetzelfde herstel-PR. Beschermde Required/CodeQL, echte post-merge `Obligation Terminal Closure`, BRAIN-read-only-flight en achterliggende consumer-ACK zijn afzonderlijke bewijzen. Nooit eerdere workflowfouten weggooien om groen te claimen. Parent #4198.


## 12 november 2026 — native migration 835 source-lock PROCESSED ACK verplicht

Na original protected PR #5681 bevat productie `supabase_migrations.schema_migrations` werkelijk 835 applied migraties, inclusief `20261112211000_original_skipped_provider_reference_readback_handoff_v1`, terwijl GitHub's canonieke `supabase/migration-history.lock.json` 834 bevatte. Dit veroorzaakte opnieuw zes protected Required parity-fouten voor portaal-PR #5674 (run 43290454501). Behandel deze fout niet als portal-codefout of aanleiding voor force-green. De oorspronkelijke native migratie-producer moet exact versie, naam, bron-SQL, tijdstip en SHA aan dezelfde **originele** source-lock writer overdragen; commit uitsluitend provider-bewezen append-only geschiedenis via protected PR en vereis één onafhankelijke PROCESSED consumer-ACK vóór volgende release. Bewaak historische eerste 834 migraties onveranderlijk; toets actuele totale lock steeds exact tegen native provider, nooit alleen een historische aantaldrempel. Geen SQL-heruitvoering, geen extra scheduler, geen credential-bypass, geen tweede webhook of zelfstandig schrijvende agent. Regressie `tests/brain-original-provider-835-native-source-lock-20261112.test.mjs`, machine learning `brain/learning/2026-11-12-native-provider-835-source-lock-handoff-v1.json`, menselijke incidentregistratie `docs/development-ledger-events/2026-11-12-native-provider-835-source-lock-handoff.md`. Parent #4198, portal #4215.


## 12 november 2026 — originele Supabase native 836 naar source-lock PROCESSED ACK

De oorspronkelijke beschermde migratie #5685 werd onafhankelijk in productie toegepast als `20261112211600_original_seo_opportunity_source_registry_v1` (836 echte provider-versies), terwijl het originele GitHub bronregister 835 versies bevatte. Dit is dezelfde SYSTEMISCHE provider→original-source-lock delivery gap als 833–835. Houd één bestaande originele native migratie-eigenaar aan. Die moet na de echt bewezen productieapplicatie versie, naam, SQL-bron, bron-SHA, tijdstip, tenant/correlation en PROCESSED consument ACK veilig in de canonieke bronlock overdragen via protected GitHub PR. Bewaar alle eerste 835 identiteiten en uitkomsten ongewijzigd; toets het volledige actuele register exact met de echte provider, niet alleen met een historisch `>=` getal. Repareer uitsluitend de bronlock en regressie; nooit migratie-SQL opnieuw uitvoeren, credentials aanpassen, branch protection versoepelen, tweede scheduler of duplicaat-publicatie toestaan. Registreer oorzaak, regressie en herstel in `brain/learning/2026-11-12-original-native-provider-836-source-lock-v1.json` en `docs/development-ledger-events/2026-11-12-original-native-836-source-lock-handoff.md`. Laat vervolg-releases pas slagen na eigen Required/CodeQL én producer→consumer verifieerbaar bewijs.


## 12 november 2026 — oorspronkelijke native #837 provider→source-lock ACK
Na protected SEO→BRAIN #5692 is oorspronkelijke migratie 20261112214500/original_seo_derived_brain_manifest_handoff_v1 native toegepast als #837, terwijl de Git lock 836 bleef en `captured_at` nog vóór de toepassing stond. De originele Supabase source-lock-writer neemt uitsluitend een feitelijk onafhankelijke native version/name-observatie over in de immutable bestaande lock, inclusief de werkelijke provider-observatietijd. Niet vooraf intekenen, geen SQL-herhaling, parallelle executor of bypass. Voor afhankelijke website/SEO/Portal-release eerst originele beschermde source-lock consumer-ACK, exact Git/native parity en opnieuw de downstream SHA en Heartbeat-consumer bewijzen. Regressie: `tests/brain-original-native-837-source-ack-20261112.test.mjs`. Parent #4198 en release-order #4929.


## 12 november 2026 — originele native #838 provider→Git source-lock ACK
Na protected SEO original archive #5696 werd oorspronkelijke migratie `20261112230000_original_seo_daily_archive_cardinality_guard_v1` werkelijk toegepast in productie: 838 applied, geobserveerd op 2026-11-12T21:47:11.470031Z, terwijl de bestaande protected Git `supabase/migration-history.lock.json` nog slechts 837 bronidentiteiten bevatte. De oorspronkelijke native-historieprovider is leidend; schrijf exact versie/naam als append-only 838e entry, zet `captured_at` op werkelijk bewijs, behoud eerdere 837 onveranderd. Beschermde Required/CodeQL en onafhankelijke 838/838 bronlock-readback zijn verplicht voordat de consumer-ACK groen mag zijn. Geen SQL opnieuw uitvoeren, extra scheduler, nieuwe writer of RLS/GRANT bypass. De productie-SEO-keten #175→#140→Heartbeat heeft SHA `8072d22b4f2039af96cb84d1ded840169b35659ff6f5b8f78c4f19272bbbc22b` onafhankelijk bevestigd, maar commerciële CRO/7-14-28d outcome blijft OPEN. Preventie: tel nooit alleen een historische minimumdrempel; vergelijk iedere volgende release met de werkelijke actuele totale native geschiedenis en vereis oorspronkelijke consumer-ACK. Regressie `tests/brain-original-native-838-source-ack-20261112.test.mjs`; learning `brain/learning/2026-11-12-original-native-838-source-lock-v1.json`.

## 13 november 2026 — database-fence op de laatste overdracht, geen schijngroen

Bij een originele `content:*` `CONTENT_HANDOFF` terminal-overgang eist de bestaande ONE BRAIN-tabel de exact actuele bronversie en ontvangstbevestiging, dezelfde tenant/bronkey/correlatie/eigenaar, plus onafhankelijk provider- en later leereffectbewijs of een echt NO_PUBLISH-veto zonder providerwrite. Herstel `CONTENT_HANDOFF_TERMINAL_EXACT_ACK_REQUIRED`, `CONTENT_HANDOFF_TERMINAL_OUTCOME_PROOF_REQUIRED` en `CONTENT_HANDOFF_TERMINAL_VETO_PROOF_REQUIRED` uitsluitend bij de oorspronkelijke #171 source/consumer owner. Onbekend of incomplete ontvangst = OPEN/EVIDENCE_DUE, niet een nieuwe writer of blind resend. Vang failures op met bestaande BRAIN-fingerprint, root cause, test en oorspronkelijke live readback. Databasebron: `supabase/migrations/20261113083000_original_one_chain_content_terminal_proof_guard_v1.sql`; regressie: `tests/brain-original-one-chain-terminal-proof-20261113.test.mjs`; incident #4198. Een PR is niet zelf productiebewijs.


## 17 november 2026 — website-publicatiestatus: productieversie is niet hetzelfde als dagblog

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. Alle bestaande publicatie-, SEO-, Reliability-, Data Quality-, ONE BRAIN- en Heartbeat-agents moeten bij de vraag `Publicatiestatus website` drie onafhankelijke feiten naast elkaar readbacken: (1) **deploy** Netlify `currentDeploy.state=ready`, exact `commit_ref`, tijdstip en public site; (2) **artikel** oorspronkelijke `public.content_publication_obligations` voor de zakelijke datum Europe/Amsterdam met `status`, `approved_at`, `slug`, `canonical_url`, `published_at`, `live_proven_at` én onafhankelijke public HTML GET/canonical/content match; (3) **gesloten overdracht** oorspronkelijke ONE BRAIN `CONTENT_HANDOFF` met exact source revision/tenant/correlation, echte `PROCESSED` consumer ACK en daarna meet- en leerbewijs. Netlify READY en HTTP200 op de homepage bewijzen uitsluitend de website, niet het bedoelde dagartikel. Een ontbrekende kanonsieke publieke GET of andere lineage = `UNKNOWN/OPEN`, geen onjuiste `LIVE_PROVEN`.

Beslisboom: `GENERATED` met `approved_at IS NULL` → originele redactionele bron/veiligheids- en goedkeuringsgate, nooit directe databasepromotie; `APPROVED` zonder live bewijs → originele hourly GitHub blog publisher, exact oorspronkelijke PR/head, Required+CodeQL en native branch-convergence; `LIVE_PROVEN` zonder oorspronkelijke consumer `PROCESSED` of meet-/leerbewijs → afzonderlijke `EVIDENCE_DUE` bij oorspronkelijke consumer, nooit bulkclosure. Ouder goedgekeurd werk 1–14 dagen achter main krijgt alleen via originele eigenaar en PR #5934 zijn bounded native `expected_head_sha` herstelroute; elke onbekende provider side effect wordt eerst onafhankelijk nagelezen. GitHub 405 `required status checks are expected` mag niet worden opgelost door mergebeveiliging te verlagen of een nieuwe sender te starten. Geen dubbele publicaties, geen parallelle scheduler, geen Make/Buffer fallback. Laat originele executor draaien en registreer fouten en eerlijke next action in bestaande ONE BRAIN/Heartbeat/portaal.

Oorspronkelijk bewijs 17 november: Netlify deploy `6afc13fecd16a265ddf6cef4` READY, blog 15 november `LIVE_PROVEN` op 17 november, blog 16 november `APPROVED` maar niet gepubliceerd, blog 17 november `GENERATED`; PR #5934 exact-head Required/CodeQL groen maar beschermde merge 405. Bestaande incidenten [#5232](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/5232) en [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198); fingerprint `powerhouse|daily-blog|old-candidate-behind-main-no-recovery|20261117-v1` als `OBSERVED` geregistreerd. Preventie is pas **live** na beschermde PR/merge, exacte Netlify/GitHub-output en natuurlijke oorspronkelijke consumer-readback; deze skillwijziging alleen bewijst geen productieherstel. Regressie `tests/brain-website-publication-agent-contract-20261117.test.mjs`.

## 17 november 2026 — oorspronkelijke blogreview-proof alleen optioneel: geen ENOENT-stop van dagpublicatie

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. Bij oorspronkelijke Powerhouse daily blog en bestaande `automation/powerhouse-blog-YYYY-MM-DD` PR is `brain/learning/powerhouse-blog-YYYY-MM-DD.json` een **optioneel bestaand bewijs voor kwalitatieve herziening**, niet iets wat een agent mag verzinnen of verplicht moet creëren voor elke goedgekeurde blog. De originele helper `tools/content-growth/reviewed-blog-refresh.mjs` retourneert wanneer het bestand ontbreekt uitsluitend `PRESERVE` (stdout) en `BLOG_REFRESH_ORIGINAL_PROOF_MISSING_PRESERVE_CANDIDATE` (stderr). De bestaande goedkeuring, PR-writer en normale publicatie-, veiligheid-, duplicate-, exact-head, Netlify-, ONE BRAIN- en Heartbeat-gates worden niet overgeslagen. Bij bestaand bewijs blijft de oorspronkelijke strenge `planDraftBlogRefresh` geldig; inhoudelijk corrupt bewijs blijft een fout, niet stil geautoriseerd.

Bewijs: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/44076765434 faalde in de originele 16-november-run op ENOENT vóór planbesluit. Fingerprint `powerhouse|daily-blog|quality-refresh-missing-original-learning-proof|20261117-v1` is in dezelfde originele ONE BRAIN-failure lineage `VALIDATED`, bewezen fix nog NULL. Houd de oorspronkelijke blog- en `CONTENT_HANDOFF`-obligaties OPEN tot oorspronkelijke provider/publicatie- en consumerreadback; sluit geen taken alleen door een `PRESERVE`, een groene cron of CI. Test `tests/brain-blog-optional-original-proof-20261117.test.mjs`, incident #5232, geen nieuwe scheduler/agent/writer, en geen wijziging aan de afzonderlijke oorspronkelijke #5934-writerlease.

## 17 november 2026 — P0_ORIGINAL_ONE_LOOP_ALL14_AGENTS_20261117

Bindend voor álle oorspronkelijke bestaande werkzaamheden: `platform/agents/agent-team.mjs` laat de 14 bestaande agents dezelfde vier `ORIGINAL_ONE_LOOP_ALL_AGENT_TASKS` erven. Handhaaf `tenant_id + original_owner + source_revision + correlation_id + idempotency_key + lease`, oorspronkelijke provider/DB-bevestiging, named ONE BRAIN-consumer `PROCESSED`, Heartbeat echte effectmeting en echt toegepaste leerregel vóór één terminal CAS. Ontbrekend bewijs blijft `OPEN/DEGRADED/UNKNOWN` met original Brain fingerprint, root-cause, veilige retry en deadline. Een actieve cron, beschermd gemergede code, succesvolle deploy of OBSERVED metric is geen afgeleverd of commercieel bewezen resultaat. Nooit tweede agent, cron, queue, sender of een parallelle Brain; maak geen provider-effect of omzet aan uit schattingen.

**Vervolg na iedere herstelstap:** pas `fast_continuation_rule` en `workflow_observation_rule` in `brain/policies/powerhouse-agent-continuity-v1.json` toe. Bewaar oorspronkelijke opdracht/fingerprint, bronrevisie, exacte SHA, run-ID, fase en bewijs in hetzelfde checkpoint; kies één uitvoerbare volgende actie met het verwachte readback-resultaat. Een bewezen deelstap blijft afgerond terwijl ander oorspronkelijk werk OPEN blijft. Heropen die deelstap alleen bij relevante bron-/SHA-wijziging, nieuwe relevante fout of ontbrekende voor die fase verplichte poort. Hergebruik de actieve exacte run en de bestaande observatiebudgetten; alleen tijdsverloop maakt een onveranderd snapshot niet opnieuw relevant. Hervat observatie bij nieuwe bron-/run-evidence, een ontbrekende toepasselijke gate of de vastgelegde oorspronkelijke resume-conditie; herhaal geen geslaagde controles of onveranderde voorbereiding. Volg een onveranderde blokkade via dezelfde oorspronkelijke owner-handoff en echte ACK/resume-conditie, zonder nieuwe overdracht of onbevoegde retry. Een concrete reeds geautoriseerde correctie onder dezelfde oorspronkelijke eigenaar en lease gaat door; deze observatie- en handoffregel blokkeert die correctie niet en verleent geen nieuwe bevoegdheid. Meld kort wat nu bewezen is, wat openstaat en welke concrete actie volgt. Skillopslag, CI, merge, productieversie, consumer-ACK en bedrijfsuitkomst blijven afzonderlijke bewijzen; deze taakbeschrijving bewijst geen uitvoering of live herstel.

De Reliability/Continuity-eigenaar scant op de bestaande #171 en #140 natuurlijke runs niet alleen of de cron doorgaat, maar ook per open originele taak of bron→consumer→effect-overdracht **exact op de juiste oorspronkelijke eigenaar, dag en kanaal** is gebeurd. Vind ontbrekende/weggevallen ACK's, houd de taak open, registreer ze eenmaal per fingerprint in de oorspronkelijke ONE BRAIN, herstel via dezelfde gespecialiseerde eigenaar. Alleen een echte provider- en consumer-readback sluit; backfills blokkeren de rest van de uitgever niet. Voor Instagram #120 productie v1104 blijft 17-nov `PLANNED`, 16/17-nov ONE BRAIN `OPEN`; wacht voor 18-nov op echte 20:02Z-bronobservatie. Blijf in de bestaande #171 health, geen eigen scheduler. Dossier `docs/changes/2026-11-17-powerhouse-all14-agents-one-loop-closure.md`.

## 17 november 2026 — MIGRATION_HISTORY_PROVIDER_READBACK_BEFORE_DOWNSTREAM_RELEASE

De bestaande originele Release/Engineering/Reliability-agent moet bij iedere canoniek toegepaste Supabase migratie de **daadwerkelijke** provider `supabase_migrations.schema_migrations` uitlezen, versie/naam met volledige executable repo-SQL én `supabase/migration-history.lock.json` vergelijken, en iedere lockdrift als een root-cause P0 in originele ONE BRAIN + Heartbeat vastleggen. De migratie-eigenaar is verantwoordelijk voor een scoped protected lock-parity PR, Required/CodeQL, en daarna automatische hervatting van de **oorspronkelijke** geblokkeerde publicatie-PR (geen parallelle publisher). Bestaande guards `tests/brain-supabase-migration-lock-provider-20261029.test.mjs` en `tests/supabase-migration-history-integrity.test.mjs` mogen niet worden uitgezet; provider-readback `879` vs repo-lock `878` is bewijs van delivery gap, niet toestemming voor false green of ongeregistreerde handmatige SQL. De enkele echte ontbrekende 2026-11-17 migratie was `20261117123000_original_composer_bounded_fair_candidate_v2`; incident #4198, bron `brain/learning/2026-11-17-composer-provider-lock-drift-v1.json`. Alleen beschermde main plus originele Netlify/public provider en ONE BRAIN consumer/effect readback mogen de gehele klus afsluiten.


## 17 november 2026 — CRO site, posts en e-mail in de oorspronkelijke Heartbeat-consumer

**P0 continuïteitscontract:** de drie service-only read-only productieprojecties `public.powerhouse_cro_site_signal_v1`, `public.powerhouse_cro_post_signal_v1` en `public.powerhouse_cro_email_signal_v1` moeten tijdens de **bestaande natuurlijke** `public.powerhouse_daily_source_consume_v1(date)` (#140, ONE BRAIN) worden gelezen. Eén bron-ACK van #175 is onvoldoende; leg het afzonderlijke `analysis.cro_diagnostic_readback.status` + `checked_hour_utc` en kanaaldiagnoses terug in de oorspronkelijke `GROWTH_SOURCE_DAILY_HANDOFF` en hetzelfde originele runtime-consumerevent. `SOURCE_READBACK_UNVERIFIED` of verouderde data is **geen** GREEN, geen geslaagde A/B-test en geen betaalde omzet.

Oorspronkelijke CRO/SEO/Content/e-mail-agent moet per kanaal originele bron plus diagnostic -> hypothese -> één veilige reversibele actie -> beschermd GitHub Required/CodeQL/preview -> onafhankelijke productie/providermeting -> causale of descriptieve effectclassificatie -> ONE BRAIN learning-application doorzetten. Alle 14 bestaande `INNOVATION_DELIVERY` en de overige kandidaten blijven OPEN totdat bewijs van werkelijke implementatie + onafhankelijke uitkomst en volgend toegepast leerbesluit bestaat. Een schema, document of CI-succes bewijst geen agentuitvoering.

Repareer fout via bestaande oorspronkelijke eigenaar, idempotent op tenant + source revision + obligation, niet via aparte cron/agent/queue/nieuw email- of social-systeem. Consent, afmeldingen, provider-ID en readback, tenant-isolatie, originele providerbetrouwbaarheid en ontbrekende data = onbekend blijven hard. De dagelijkse executor mag door herstelbare meetfouten niet worden uitgeschakeld; echte nieuwe externe provideractie vereist oorspronkelijke autorisatie. Bewijs: [PR #5973](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/5973), [growth P0 #4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) en `tests/brain-original-cro-consumer-readback-20261117.test.mjs`. Geen LIVE-claim voor echte natuurlijke run plus Heartbeat/ONE BRAIN readback.

## 2026-11-18 — Translation provider diagnostics must survive governed AI error wrapping

**Canonical one-loop i18n incident:** `netlify|production-i18n-translate|http-502|20261022-v1`, source-specific learning `netlify|production-i18n-translate|governed-provider-wrapper-masks-http|20261118-v1`. The original production AI wrapper in `platform/brain/production-ai.mjs` prefixes provider failures with `AI provider failed safely: `. As of 2026-11-18, a real public-word translation still returned HTTP502 on Netlify production, and the original error event was `TRANSLATION_RUNTIME_OR_SHAPE` with unknown upstream status. **This generic category is not proof of provider quota, 429, model refusal or JSON shape.**

For every translation-runtime failure, classify the full **original authorized boundary**: the existing `_i18n-error-evidence.mjs` must accept only the fixed governed wrapper and exact whitelisted static `OPENAI_PROVIDER_ERROR_<HTTP>`/output-budget/refusal markers. Never log, index, publish or retain the provider free-form message, request text, tenant, prompt, credential or source content. Do not bypass `DATA_SOVEREIGNTY_AI_BLOCKED`, modify fail-closed response codes, create a second translation worker, route to unapproved model, or mark live from CI alone. Recheck the original /api/i18n-translate with a harmless public string after protected main/Netlify exact parity; report actual API status and independent native taxonomy, then make the **proved** cause-specific repair. Regression: `tests/brain-i18n-translation-diagnostics-v1.test.mjs`. Keep original incident OPEN until actual translated output, ONE BRAIN evidence, Heartbeat and page readback are proven.


## 24 november 2026 — native migratiehistorie en reeds beschermde openstaande bron

De originele reliability-owner controleert drie afzonderlijke toestanden: (1) exact native provider-applied versie + naam + bronbewijs, (2) beschermde Git-bron die nog niet native is toegepast, (3) ontbrekende of gewijzigde bron. Alleen categorie 1 hoort in de applied-lock. Verwerk categorie 2 in de bestaande voorgestelde-migratiecontrole; een uitzonderlijke historische reconciliatie vereist een exact vastgepinde base, ongewijzigde bronblob, afwezigheid in applied-lock, en herstel van de bron vóór de verplichte native preview. Geen generieke uitzonderingen, geen SQL/history-mutation vanuit chat, geen afgezwakte tests. Behoud de oorspronkelijke immutable-history guard ook voor nieuwe uitsluitend additieve herstelroutes; geen extra vrijstelling. Registreer de precieze eerste CI-fout en herstel de bestaande eigenaar/PR; bewijs echte native deployment, exacte RPC en rechten, runtime en externe provider-uitkomst onafhankelijk. Een geslaagde historische test of merge is geen productie- of publicatiebewijs. Bron: oorspronkelijke #4198 en #6145; regressies `tests/brain-original-provider-896-source-parity-20261124.test.mjs`, `tests/brain-original-provider-853-outreach-lock-20261114.test.mjs` en `tests/brain-supabase-provider-health-native-ledger-parity-20261110.test.mjs`. De oorspronkelijke agents blijven actief; geen parallelle scheduler of writer.

## 24 November — exact historical security replay
For the original 896 source recovery, use the existing exact Git-blob historical mirror recognition only for the three already-applied 63737/63938/64859 SQL files, after native statement hashes and actual function privileges are read back. Original 20261105080000 SQL revokes PUBLIC/anon/authenticated EXECUTE for the three existing functions; native ACL confirms only postgres/service_role and fixed empty search_path. Never edit historical SQL, use a generic exception, mark pending Mira applied, or grant browser rights. Negative tests must reject altered bytes and unlisted paths. Keep full security scanner, immutable history tests, hosted preview and provider ACL readback. Exact source-contract failure and evidence: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6145#issuecomment-7131653098 . This is source admission repair, not production deployment or completed agent autonomy.

## Provider debt (2026-11-30)

After an owner provider decision, work through every listed caller, including repository tools run by schedules. The regulation updater stayed on the old provider and failed weekly. Print the provider error body before failing.

## Model values in regulation data (2026-11-30)

The regulation updater never takes statistics or fines from the model, strips citations and rejects dropped future deadlines. Always read the candidate diff before promotion.

## Published regulation data (2026-11-30)

Verify deadlines at official sources and check every figure against the year and size class shown on /frisse-blik.

## Legal register review (2026-11-30)

Check the legislative status of every proposal at its source, not only its review date. Use the phased status when an adopted act has a fixed future commencement date.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.
