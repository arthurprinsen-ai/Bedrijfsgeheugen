# 2026-12-07 — oorspronkelijke persoonlijke LinkedIn-registratie

Status: lokale gerichte correctie voor open PR #6389 op dezelfde geverifieerde author-base. Eerste native CI-resultaten zijn hieronder historisch vastgelegd; controles van de gecorrigeerde head, persoonlijke merge, productie en natuurlijke meetuitkomst blijven open.

Parent-Issue: #4198
Related: #6165, #6324, #6385, #6386
Obligation-ID: powerhouse|linkedin-personal|founder-gate-alignment|20261124-v1
Fingerprint: powerhouse|linkedin_personal|founder-obligation-gate-rejects-existing-receipt|20261125-v1
Owner: original migration and integration owner
Recovery-Owner: agent-social-delivery-recovery
Original-Publisher: powerhouse-social-publisher
Original-Metrics-Owner: bg-social-metrics-sync
Base-SHA: 721cd91404bbb838faec22382c5daa84a87190e6
Base-Tree: 570dbb0c81af58c0bdc62bc5995b45228a033572
Source-Observation-SHA: 8f7ebf3e766e1ce8498b10393930e5b25ce870b5
Delivery-Lane: backend
Candidate-Type: recovery
Scope-Budget: 8

De huidige bronregel accepteert de geverifieerde eigen zakelijke ik-blik, maar de oorspronkelijke obligation-trigger mist deze branch. Zes actuele bron-/artifactparen slagen voor de ongewijzigde bronpredicates. De kandidaat sluit deze bestaande bronbranch aan op dezelfde actuele recommendation en behoudt de overige bron- en reviewweigeringen.

De oorspronkelijke persoonlijke publisher, state-RPC, reconciler en social-post-callback krijgen dezelfde waarheidsgetrouwe tijdsgrens: nieuwe publicatietijd komt uitsluitend uit exact native bewijs of het volledige bestaande publieke readbackreceipt. Ontbrekende tijd blijft NULL. Een opgeslagen tijd kan alleen met hetzelfde niet-lege post-ID worden behouden, ook via FAILED/BLOCKED. De originele callback-no-op en andere kanalen blijven gelijk.

Dit vervolgt de bestaande cause en obligation. [#6165](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6165) blijft CLOSED UNMERGED / RELEASED, met afsluitreden `OWNER_REQUEST_CLOSED_UNMERGED_20261130` en zijn twee historische main-refreshes intact. De oude branch, lease en [#6324](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6324) worden niet gewijzigd. De bestaande incidentregistratie is bij lezing OBSERVED, versie 1, occurrence_count 1, proven_fix NULL; er is geen nieuwe observation geschreven.

Verificatie: eigen en onafhankelijke PostgreSQL19/WASM+pgcrypto-replay elk 19/19, 0 skips. De oorspronkelijke bron-/tijdsfouten zijn vooraf werkelijk gereproduceerd. De publisherbaseline faalt inhoudelijk 7 van 10 gevallen; de kandidaat slaagt 10/10, 0 skips, met syntax 1/1. De runtimecases gebruiken expliciete externe provider/account/source-testdoubles en echte bestaande attachmenthelpers; geen live provider-call. Een onafhankelijke publisherreview herhaalt de eerdere 10/10 gevallen en geeft GO. Op de gecorrigeerde learning- en publisherbytes slaagt de ongewijzigde canonicalization-gate voor historische replay 13/13 en componentcanary 10/10, beide 0 failures en 0 skips.

De learningcompilerklasse is RUNTIME_INVARIANT/RUNTIME. Historische replay omvat de persoonlijke publisher-tijdtest en de drie gevallen van de ongewijzigde bestaande public-proof-test; de componentcanary blijft alleen de tien persoonlijke tijdgevallen. De SQL-regressie en runtime-test blijven beide geregistreerd in dezelfde bestaande Required-PostgreSQL17-job. Alle vier documenttests blijven behouden.

Eerste head `9c52339a4c20005ce6067f2bc00da2c4f6d64f37`: [Required 47862813955](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47862813955) FAILURE door één bestaande public-proof-harnesscase; zijn PostgreSQL17.12-job haalt persoonlijke 29/29 en document 67/67, beide 0 skips. [CodeQL 47862813817](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47862813817) en de bijbehorende Supabase Preview slagen. De onveranderde oude harness gaat lokaal van 2 PASS / 1 FAIL naar 3 PASS / 0 FAIL na uitsluitend relocatie van dezelfde tijdhelper en verwijdering van haar typeannotatie. Broncontroles en helperbody blijven gelijk; datum-only en tijd zonder tijdzone blijven publicatietijd NULL. Er wordt geen productiefout uit deze harnessdiagnose afgeleid.

Open gates voor de gecorrigeerde persoonlijke head: eigen native PostgreSQL17/Required/CodeQL/Supabasepreview; BG169 en merge; productiebron-, SQL-, ACL- en terminalreadback; eigen toegepaste providerhistory/source-lockpariteit; natuurlijke oorspronkelijke registry- en metricreceipts. De oorspronkelijke terminalclosures zijn inmiddels daadwerkelijk voltooid: [#6385 via run 47860223432](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47860223432) met terminal-main `99024b6e4711669b1d91d87b063735ed8655150c` en controller-main `721cd91404bbb838faec22382c5daa84a87190e6`, en [#6386 via run 47858864434](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47858864434) met terminal-main `721cd91404bbb838faec22382c5daa84a87190e6`. Beide hebben `LIVE_BEWEZEN`, writer-lease `RELEASED` en BRAIN `FULFILLED`. Deze technische oplevering en delivery-skillprojectie bewijzen geen natuurlijke PDF-publicatie, toegepaste contentles, consumer-ACK of engagementwinst. Ontbrekende publicatietijden creëren geen meetcohort, onbekende metrics worden geen 0. Er is geen retroactieve copygoedkeuring, herpublicatie, nieuwe scheduler of bewezen engagementverbetering.

De author-base is werkelijk teruggelezen op `721cd91404bbb838faec22382c5daa84a87190e6` (tree `570dbb0c81af58c0bdc62bc5995b45228a033572`): twee bestaande bestanden exact, zes nieuwe paden afwezig. De vier workflow-, SQL- en testbestanden blijven gelijk aan de eerste PR-head. Alleen de publisher bevat de beschreven minimale helperrelocatie; de bevroren author-scope blijft acht bestanden.

Afhankelijke [#6385](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6385): merge `99024b6e4711669b1d91d87b063735ed8655150c`, [native Required 67/67](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47843800103) en [oorspronkelijke productieattestatie van 48 functies](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47847553040) bewezen; vier relevante Edge-bundels inclusief gedeelde importclosure teruggelezen. Afhankelijke [#6386](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6386): geteste head `5683cf80242dcb99098a181b40cd92a10c6641b5`, beschermde merge `721cd91404bbb838faec22382c5daa84a87190e6` met exact dezelfde tree, [BG169 47856031732](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47856031732) geslaagd en volledige provider/source-lockpariteit 912/912. Deze bewijzen gelden voor de afhankelijke basis, niet als persoonlijke PostgreSQL17-, productie- of outcomeproof.

Learning: brain/learning/2026-12-07-linkedin-personal-registry-alignment.json
Human-Documentation: docs/changes/2026-12-07-linkedin-personal-registry-alignment.md
