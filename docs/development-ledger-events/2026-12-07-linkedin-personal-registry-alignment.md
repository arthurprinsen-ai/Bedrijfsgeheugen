# 2026-12-07 — oorspronkelijke persoonlijke LinkedIn-registratie

Status: lokale persoonlijke herstelkandidaat op geverifieerde beschermde author-base; persoonlijke merge, native CI, productie en natuurlijke meetuitkomst blijven open.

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

Verificatie: eigen en onafhankelijke PostgreSQL19/WASM+pgcrypto-replay elk 19/19, 0 skips. De oorspronkelijke bron-/tijdsfouten zijn vooraf werkelijk gereproduceerd. De publisherbaseline faalt inhoudelijk 7 van 10 gevallen; de kandidaat slaagt 10/10, 0 skips, met syntax 1/1. De runtimecases gebruiken expliciete externe provider/account/source-testdoubles en echte bestaande attachmenthelpers; geen live provider-call. Een onafhankelijke publisherreview herhaalt de 10/10 gevallen en geeft GO; de finale learning-evaluatie blijft vereist.

De learningcompilerklasse is RUNTIME_INVARIANT/RUNTIME. Historische replay en componentcanary gebruiken de persoonlijke publisher-tijdtest. De SQL-regressie en runtime-test blijven beide geregistreerd in dezelfde bestaande Required-PostgreSQL17-job. Alle vier documenttests blijven behouden.

Open gates voor de persoonlijke kandidaat: exacte native PostgreSQL17/Required/CodeQL/Supabasepreview; BG169 en merge; productiebron-, SQL-, ACL- en terminalreadback; eigen toegepaste providerhistory/source-lockpariteit; natuurlijke oorspronkelijke registry- en metricreceipts. De afzonderlijke terminalclosures van #6385 en #6386 blijven PENDING. Ontbrekende publicatietijden creëren geen meetcohort, onbekende metrics worden geen 0. Er is geen retroactieve copygoedkeuring, herpublicatie, nieuwe scheduler of bewezen engagementverbetering.

De author-base is werkelijk teruggelezen op `721cd91404bbb838faec22382c5daa84a87190e6` (tree `570dbb0c81af58c0bdc62bc5995b45228a033572`): twee bestaande bestanden exact, zes nieuwe paden afwezig. De code-, workflow- en testfreeze van vijf bestanden blijft ongewijzigd.

Afhankelijke [#6385](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6385): merge `99024b6e4711669b1d91d87b063735ed8655150c`, [native Required 67/67](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47843800103) en [oorspronkelijke productieattestatie van 48 functies](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47847553040) bewezen; vier relevante Edge-bundels inclusief gedeelde importclosure teruggelezen. Afhankelijke [#6386](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/6386): geteste head `5683cf80242dcb99098a181b40cd92a10c6641b5`, beschermde merge `721cd91404bbb838faec22382c5daa84a87190e6` met exact dezelfde tree, [BG169 47856031732](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/47856031732) geslaagd en volledige provider/source-lockpariteit 912/912. Deze bewijzen gelden voor de afhankelijke basis, niet als persoonlijke PostgreSQL17-, productie- of outcomeproof.

Learning: brain/learning/2026-12-07-linkedin-personal-registry-alignment.json
Human-Documentation: docs/changes/2026-12-07-linkedin-personal-registry-alignment.md
