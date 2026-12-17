---
name: powerhouse-post-merge-codeql
description: Use whenever CodeQL or another post-merge security workflow is queued, running, superseded, cancelled, or completing on main during Bedrijfsgeheugen delivery.
---

# Powerhouse Post-Merge CodeQL

## 2026-11-14 — terminale BRAIN-leespoort moet exact dezelfde volledige vlucht vinden

Na de oorspronkelijke volledige, op PR-aanmaakdatum begrensde `unified-brain-delivery.yml`-zoekactie mag de **laatste** originele `obligation-terminal-closure.yml`-acceptatie niet terugvallen op `per_page=100` zonder paginatie. De testbare bug is het verschil tussen preflight-dispatchbewijs en terminal-acceptatie: bij veel latere GitHub-runs kan de exacte originele BRAIN-run buiten de eerste 100 resultaten vallen, terwijl het workflowbewijs wel bestaat. De originele terminale guard hergebruikt daarom `originalBrainFlightSince` en `brain-verification-flight-index.mjs` met dezelfde PR-era `created`-filter, alle native pagina's, identieke exacte titel `BRAIN delivery PR #<pr> <head_sha>`, uniek echt `run_id`, volledig providerbewijs en vervolgens de al bestaande `success`- en protected-main-broncontrole. Onvolledig, verschoven, onbekend, >=1000 resultaten, API-fout, oudere/andere candidate of run zonder success blijven **niet groen**. De eerste dispatch mag nooit dubbel worden gedaan wegens een zoekresultaat dat slechts een deel van de geschiedenis beslaat.

Bij geannuleerde oude terminalrun: leg originele run, job, foutstap, kandidaat en merge-SHA in dezelfde oorspronkelijke P0-incidentlineage vast. De eerdere succesvol gepubliceerde Netlify-code wordt niet teruggedraaid op basis van ontbrekende terminale boekhouding. Een herhaalde **bestaande** verificatie mag geen tweede publisher of Brain-workflow-executor worden. Bewijs van terminale afsluiting volgt pas na beschermde code-release, exacte originele BRAIN-verificatierun, onafhankelijke provider-/productie-readback en de oorspronkelijke leerregistratie. Regressie: `tests/brain-terminal-canonical-verify-only-dispatch-20261102.test.mjs`; huidige observatie `#5816`, geannuleerde terminal run `43642425605`, oorspronkelijk P0 `#4198`.


## 2026-11-02 — keep recovered 0-failure BRAIN software truth visible, without false business green

- Original protected ONE BRAIN backend run `41430758451`, job `125229059857`, independently reported 5,392 total, 5,390 passed, 0 failed, 2 skipped. Original protected main `79d99ce9d03068dae3c909707d00dde1933f9d78` reached Netlify provider READY deploy `6ae8689d8166870bb317e761`; original `public.brain_failure_registry.evidence.software_recovery_20261102` already records this separate software milestone.
- The original owner-only Portal `Andere data` must show this as `ORIGINAL_SOFTWARE_PASS_RECORDED` next to historical 34/32/23 failed test runs, not overwrite or suppress the older incident. The admin API must fail closed if any pinned run/job/SHA/deploy, 5392=5390+0+2, or negative commercial/no-recurrence field differs. Do not derive independent terminal pass, software production effect, real buyer orders, content sends or future no-recurrence from a registry row alone.
- Preserve one ONE BRAIN/Powerhouse/Heartbeat lineage, its existing admin access and the existing Portal API; no second scheduler, writes, provider receipts or synthetic revenue. Regression: `tests/brain-portal-zero-software-proof-20261102.test.mjs`; learning fingerprint `powerhouse|brain|software-pass-portal-observation-parity|20261102-v1`. Complete Required/CodeQL/full BRAIN, protected merge, Netlify exact production SHA and authenticated owner portal readback before claiming the UI change live. Natural subsequent run must independently prove no recurrence.

## Original Portal seven-source readback regression — 2 November 2026

- Original full BRAIN run `41413309140` identifies two related regressions in `tests/brain-powerhouse-existing-systems-portal-readback-20261029.test.mjs`: historic fixture listed five source views but original `powerhouse-existing-integration-read-model.mjs` already reads **seven** authenticated read-only views (health, capabilities, layers, experiments, revenue, loops and terminal). A fixture lacking loops/terminal is legitimately `PARTIAL`, never `READABLE`.
- Never delete the extra original loop-integrity and terminal-health readbacks, or fake their return rows to satisfy a five-view fixture. Tighten test to seven scoped views, verify each real GET and role-only/same-origin boundary, and explicitly inject missing sixth or seventh provider data; display `x/7` observed source coverage and preserve `END_TO_END_UNPROVEN` even when all seven source reads succeed.
- Fingerprint `powerhouse|brain|portal-seven-source-fixture-stale|20261102-v1`; parent #4439. Original ONE BRAIN learning, human change/ledger, protected Required/CodeQL and full original exact-head BRAIN/terminal verification required. Netlify exact deployed commit and logged-in private portal readback required to claim live UI. This neither proves a paid order nor authorizes a second writer or scheduler.

Fingerprint: `delivery|post-merge-codeql|single-flight-terminality|v1`.

A post-merge CodeQL status is internal execution state, never a user handoff.

- Bind verification to the exact authoritative commit SHA.
- Use stable PR/ref concurrency; never `github.run_id`.
- Newer same-ref runs supersede stale work.
- Only the newest relevant exact-SHA run decides security terminality.
- Do not end with “CodeQL still running” or equivalent.
- Required failures stay on the same obligation lineage until repaired and re-proved.
- If path filters make CodeQL inapplicable, record `SECURITY_NOT_APPLICABLE` from configuration evidence.
- LIVE_BEWEZEN still requires exact-main production/provider readback.

Valid terminal security states: `SECURITY_GREEN`, `SECURITY_NOT_APPLICABLE`, or evidenced `BLOCKED_HARD_BOUNDARY`.

## Client transport continuation

A client-side response transport interruption is non-terminal delivery state. On the next executable turn, resume the existing canonical branch/PR, re-read current main and exact workflow state, and continue to the normal terminal contract. Do not create a replacement lineage solely because the response channel ended.

## 2026-11-02 — recurring exact-head BRAIN terminal handoff

CodeQL success alone cannot close a merged PR obligation. Original terminal PR #5246 failed with `TERMINAL_CRITICAL_GATE_NOT_TERMINAL:BRAIN` despite Required/CodeQL success, because no exact candidate `unified-brain-delivery.yml` workflow_dispatch had completed. The existing trusted `obligation-terminal-closure.yml` must request exactly one preflight `verification_only=true` BRAIN dispatch for a merged, same-repository PR with verified original head/merge SHA and protected main ancestry, unless that exact run already exists. Recheck run title and protected workflow-source commit. A previous run that failed is not a reason to create an endless retry loop. The original BRAIN workflow cannot hand off BG169 production in verify-only mode. Existing final required gate remains fail-closed: BRAIN, runtime provider readback, next natural execution and independently proven customer outcome remain separate. Record recurrence in the existing ONE BRAIN fingerprint `powerhouse|terminal|exact-head-unified-brain-run-missing|20261029-v1`, with original owner, regression and prevention. Never create a new scheduler or parallel terminal executor.

## 2026-11-02 — independent full BRAIN backend debt after CodeQL/Required green

Original protected PR #5250 merged, then exact-head BRAIN run `41406918918` failed its backend lane: **34 failing assertions from 30 test files**; independent portal/automation lanes passed. Original terminal `41406888278` failed as it should. Never mark `SECURITY_GREEN` or `Required SUCCESS` as full BRAIN/terminal close. Persist source list and exact failed job in original ONE BRAIN fingerprint `powerhouse|brain|postmerge-backend-suite-34-failures|20261102-v1`, assign to original source owners and repair each root cause with historical replay. A compliant existing skill must immediately leave the incident-protocol debt baseline; the admin portal `app.js` version must match the generated System Map digest to prevent old UI being cached. Do not change provider migration locks, history counts, portal security, test expectations, or direct publishing merely to get a green CI badge. Preserve non-terminal failures, never add parallel scheduler/publisher. One owner-only Portal card must show actual backend failure count and explicit `verifiedPassed=false`; only original successful BRAIN + terminal and independent provider readback may close the loop.

## 2026-11-02 — latest original BRAIN run must supersede display only, never evidence history

For owner-only Portal BRAIN status, retain the original historical run `41406918918` (34 failures) and the more recent original full-suite run `41409216287` (32 failures) as independently distinguishable measurements. Original ONE BRAIN evidence field `latest_original_brain_run` is canonical for future per-run writes; if absent use the expressly recorded `second_full_brain_run` as one-time legacy fallback. Missing, malformed or non-original counts must remain UNKNOWN. Render the latest failure count with safe absolute GitHub Actions source URL, while `verifiedPassed=false`, commercial attribution FALSE, and original terminal remains failed until exact-head full backend and protected Required/CodeQL truly pass. This is an invariant of original ONE BRAIN/Heartbeat/SkillOps; never add an alternative poller, scheduler, social publisher, or independent state store.

## 2026-11-02 — original ONE BRAIN admin incident-readback contract
Original failure `powerhouse|brain|postmerge-backend-suite-34-failures|20261102-v1` included backend test `tests/brain-portal-failure-coverage-readback-20261029.test.mjs` index 2994 (`expected one HTTP fetch, actual two`). The original `brain/observability/failure-coverage-projection.mjs` intentionally performs **two** server-side, owner-only GET reads: first the bounded exact-count `brain_failure_registry` completeness aggregate, then **one** allowlisted fingerprint incident for predictive recovery. This second read must remain protected; neither a second read nor a green HTTP code is proof of a recovered forecast or an actual company outcome.

Future original agents and skills must not "repair" a historical fixture by deleting the targeted query, widening tenant/API access, changing provider count, removing `READBACK_COMPLETE`/UNVERIFIED separation, or disabling tests. Require a regression that asserts exactly two authorized reads only after successful aggregate, a bounded exact-count header on the first, exact allowlisted fingerprint on the second, explicit `UNVERIFIED` when second provider data is missing/denied, and no raw incident/secret text in portal response. If initial aggregate is denied, only one request should occur. Keep this source fix within the original `#4439` failure fingerprint, protected PR, Required/CodeQL, next genuine full BRAIN run and production admin-portal readback. Never claim all 32 residual BRAIN failures solved from one test.

## 2026-11-02 — preserve two distinct original BRAIN observations after software-zero release

The original admin-only `Andere data` view intentionally names the *historical last failed full BRAIN source* `Laatste vastgelegde mislukte BRAIN-run` and the *subsequent provider-backed software-only recovery* `Geregistreerde latere BRAIN-herstelproef`. Any original test that checks UI copy must assert BOTH explicit source labels and both safely escaped absolute GitHub run links. An obsolete singular `Laatste vastgelegde BRAIN-hertest` assertion falsely rejects the safer two-measurement portal, even when the original 0-failure backend source (run 41430758451, job 125229059857) is intact. Preserve all authorization/tenant/access-denial, negative unverified-source and no-business-green tests. Before each original PR/merge, execute the older observation test and newer software-pass test together in historical/shadow/canary and run the complete exact-head BRAIN suite after the protected release. If a later original BRAIN run fails even one test, retain the precise latest failed count and keep terminal RED; never overwrite a historical zero with a false current all-green or start another writer.

## 2026-11-04 — post-merge BRAIN backend fails despite successful Portal/production SHA

For PR #5399 source commit `8226eb4b360ba129f7b8680f8c274689ef50b252`, original Required and CodeQL succeeded, protected merge `481fbf260896cdb961b45204013214bf363fb044` is the published Netlify commit. The original BRAIN post-merge run `41804969879` reported Portal PASS and Automation PASS, but Backend FAIL (11 assertions in five test files); original terminal closure run `41804876879` therefore failed. Do not interpret a published SHA as complete workflow closure. The original ONE BRAIN idempotent observation fingerprint is `github|brain|postmerge-backend-regression|20261104-v1`.

Reconcile *executed product safeguards*, not literal old formatting: keep 30-day exact bounded personal-story dedupe including leap-day/cross-year; preserve only original tenant and channel, approved status, bound SQL placeholders; keep OpenAI artifact schema validation, bounded incomplete retry and independent editorial truth gate; keep the immutable GitHub rate-limit classifier fallback even when first-time-right fingerprint precedence is added; shrink explicit incident skill debt if the skill already has the required marker. Neither mock statuses nor remove-on-failure tests are acceptable. Original protected PR / Required / CodeQL / BRAIN / exact production deploy / ONE BRAIN readback must remain evidence-bound.

## 2026-11-15 — vier legacy BRAIN-terminaltestcontracten moeten dezelfde werkelijke volledige paginatie verifiëren

Oorspronkelijke beschermde terminalrelease PR #5821 bevat echte volledige PR-era `gh api --paginate --slurp` en behoudt exacte originele BRAIN-run, `success`, trusted main en geen foundation/descendant-substitutie; exact-head Required/CodeQL en merge zijn bewezen. De originele postmerge `Unified Brain Delivery` run `43695381458` faalde echter **4 van circa 6.000 backendtests**. Vier legacy tests controleerden nog de oude onveilige eerste-pagina-query `runs?branch=main&event=workflow_dispatch&per_page=100`, die terecht niet meer in de finale poort staat. Oorspronkelijke terminalrun `43695356905` faalde daarop terecht: `TERMINAL_CRITICAL_GATE_FAILED:BRAIN`. Dit is een echte test-contractmismatch, geen toestemming de BRAIN-vereiste over te slaan.

Deze zelfde oorspronkelijke terminale skill vereist vanaf nu bij iedere verandering aan BRAIN-flight-opzoeking: update **alle** afhankelijke trigger- en runtime-executietests naar de werkelijke originele PR-created bounded, volledig gepagineerde API + index; toets ook een echte run buiten de eerste 100, onvolledige/stale provider, mismatch van PR+HEAD, de onbetrouwbare main-oorsprong, failure/skipped/cancelled/in_progress; houd afwezig bewijs rood. De vier concrete tests zijn `brain-terminal-brain-gate-trigger-parity-v1`, `brain-terminal-descendant-evidence-recovery-v1`, `brain-terminal-gate-trigger-awareness-v1` en `brain-terminal-runtime-authority-v1`. Geen dummy-success, verwijderde negatieve test, tweede scheduler, verzwakte consent/CodeQL/Required of verzonnen originele agent-ACK.

Eerst exact-head Required en CodeQL, vervolgens **volledige exacte** BRAIN-verificatie op de volgende beschermde kandidaat en terminale productie-/learning-readback. Historische roodblijvende PR #5821 wordt niet herschreven of groen verklaard uit een latere commit. P0 #4198 behoudt de 14 open innovatie-intakes en oorspronkelijke agentverantwoordelijkheid totdat echt werk is bewezen.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.
