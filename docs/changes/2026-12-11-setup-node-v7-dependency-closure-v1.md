# Setup-node v7 — original dependency PR #6306

The existing candidate upgrades 35 v4 and 93 v5 references to v7 in 97 workflow files. Independent readback of its complete PR patch showed 128 additions and 128 removals, all exact setup-node action reference lines. This is source-delta evidence, not proof of runner compatibility.

The initial failure was missing PR metadata (https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48353603111/job/148480593380). After the metadata correction, admission reached the integration bundle gate and rejected three absent closure artifacts (https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48353603111/job/149862834648). This candidate retains the original dependency delta; adds the canonical learning, ledger and documentation; adds a regression for the exact workflow inventory with a negative control; and updates only the obsolete setup-node minimum assertion in tests/brain-outcome-obligation-workflow.test.mjs, preserving all other assertions and no-mutation safeguards.

The new test and every applicable Required/CodeQL lane must run on the exact new head. Main synchronization, protected merge, applicable deployment/readback and terminal evidence are pending. No general writer entitlement, direct main write or production success is asserted.


## Sequential scope repair — 2026-12-11

Required preflight rejected the full candidate (https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48752918741/job/149873383715): 96 material paths, hard maximum 40. Retain the immutable full inventory at https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/0b0e6a50c63c95ad6f71d2838ac5ffad2dcf3d4f. Batch 1 contains 16 workflow paths (16 upgraded references), three required closure artifacts and one verification test. The other 81 workflows remain OPEN in `brain/learning/2026-12-11-setup-node-v7-dependency-closure-v1.json`. The deferred outcome-obligation workflow and its v5 assertion are restored together to their exact baseline. Preserve any newer main changes through the original protected synchronization route. Every batch requires actual Required/CodeQL and applicable production proof. A successful first batch cannot close the entire upgrade. No scope exemption or guard change.


## Batch 2 — bounded continuation, 2026-12-11

Batch 1 was merged at 09:56:36 UTC in https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/748a256efa7dad44423468f97003a2941544d05a. Exact-head Required and CodeQL were successful; native BRAIN delivery https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48758939817, terminal workflow https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48758883899 and skill projection https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48758883042 also concluded success. This records those specific observed conclusions, not an assertion of all-workflow runtime compatibility.

This second batch upgrades 12 previously deferred workflow paths (12 action references). For every path the current-main text was transformed solely from setup-node v4/v5 to v7 and compared byte-for-byte to preserved original candidate 0b0e6a50c63c95ad6f71d2838ac5ffad2dcf3d4f. All 12 matched. The same canonical learning record and focused regression retain the original inventory and batch-1 checks; the remaining 81 paths stay unreleased until independently proven, including 12 in this candidate and 69 deferred. The full parent obligation is OPEN. Protected Required/CodeQL and applicable terminal/provider readback for batch 2 remain mandatory; no bypass, scope exemption, or direct main write.

Batch 2 scope:
- `.github/workflows/ai-model-intelligence.yml`
- `.github/workflows/business-os-experience.yml`
- `.github/workflows/business-os-foundation.yml`
- `.github/workflows/business-os-intelligence.yml`
- `.github/workflows/business-os-trust.yml`
- `.github/workflows/canonical-brand-shell-test.yml`
- `.github/workflows/chat-learning-preflight-pr.yml`
- `.github/workflows/content-growth-ci.yml`
- `.github/workflows/engineering-intelligence-trust.yml`
- `.github/workflows/engineering-os-learning.yml`
- `.github/workflows/engineering-supply-chain-trust.yml`
- `.github/workflows/error-learning-contract.yml`


## Batch 3 — bounded continuation, 2026-12-11

Batch 2 PR #6403 merged via protected squash at 10:23:09 UTC: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/decb48411b2af0ab0ba4f7740a5d77cb9438e74b. Required, CodeQL, backend/automation, admission and close-obligation job independently observed successful. This is merge/closure-job evidence, not a claim that every production workflow has executed.

Batch 3 changes 16 deferred workflow paths (19 action references) by exact version-only replacement, matching the preserved original full candidate byte-for-byte. The canonical inventory retains 69 not-yet-released paths, 16 of which are in this candidate; 53 remain deferred. No scope exemption, no guard change or direct main write. Required/CodeQL and applicable terminal/provider proof are pending.

- `.github/workflows/autonomous-improvement-completion-gate.yml`
- `.github/workflows/buffer-social-learning.yml`
- `.github/workflows/business-os-migration.yml`
- `.github/workflows/canonical-brand-shell-full-build.yml`
- `.github/workflows/canonical-brand-shell-live-readback.yml`
- `.github/workflows/completion-supervisor-backfill-shadow.yml`
- `.github/workflows/component-preview.yml`
- `.github/workflows/content-growth-learning.yml`
- `.github/workflows/daily-blog-live-watchdog.yml`
- `.github/workflows/fresh-device-autonomy-canary.yml`
- `.github/workflows/historical-terminal-reconciliation.yml`
- `.github/workflows/native-approved-blog-supply.yml`
- `.github/workflows/paginacontrole-debug.yml`
- `.github/workflows/paginacontrole.yml`
- `.github/workflows/portal-parity.yml`
- `.github/workflows/portal-v2-production-dom-readback.yml`


## Batch 3 post-merge recovery — 2026-12-11

PR #6404 merged at 10:48 UTC into https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/22dd60f858ee65001fd5c5802219788c7bd4029a. Required and CodeQL were successful, but independent BRAIN backend verification failed on the fresh-device canary's exact v5 setup-node assertion after its v7 upgrade (https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48767145347/job/149922291241). Terminal closure failed on that BRAIN run (https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48767089026/job/149921460219). The independent content-growth native job reported nine SEO test entrypoints failing with ERR_MODULE_NOT_FOUND for parse5 (https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48767089732/job/149921460076). The repository already declares exact parse5 8.1.1; the existing SEO-order workflow uses npm install with ignore-scripts, prefer-offline, no-audit, no-fund and loglevel=error. This correction reuses that command before existing native tests; no new dependencies, permissions, test exclusions or changes to lockfiles. The canary assertion changes only the expected setup-node major version. New regression checks install ordering and fails on omitted, late or script-enabled installation. Local negative replay produced two failing tests before correction and positive replay two passing tests after correction. Native backend, content-growth, protected merge, terminal readback and original obligation recovery remain OPEN. Batch 4 stays deferred until original failure is reconciled.


## Numeric-trigger recovery PR #6406 — 2026-12-11

PR #6405 was merged in https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/5beb7f341e9de3d2a0a0a39b8ea7a889e2f4e180. Native backend and content-growth verification succeeded. BRAIN planning incorrectly matched the number 6405 to error code 405: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48769418146/job/149929864534. The two-file correction e538b05ba7b9170555774d3cd8dbc9cc7009cff2 preserves genuine error and conflict guards and distinguishes numeric tokens from PR identifiers. Focused replay: failing before, 11 passing after, zero failures. Admission rejected the invalid candidate type, then missing integration artifacts: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48773769975/job/149997382483. This continuation adds the original learning record, activity ledger and human documentation to the same recovery branch. Future candidates must supply the complete bundle and canonical metadata before admission. Required, CodeQL and terminal verification on the new head remain open; no production claim or bypass.

## Proven corrective release and Batch 4 — 2026-12-11

PR #6406 merged via protected main at 15:22:04 UTC: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/37ca819cf18a1515c62ddf8ee66137d3f426ec71. Required https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48811066833 and CodeQL https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48811066925 succeeded. The original Obligation Terminal Closure https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48812716572 recorded LIVE_BEWEZEN at 15:26:46 UTC, production readback https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48812711170 and skill projection https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48812711350 succeeded. These facts close the corrective release, not the two historical terminal obligations for #6404 and #6405. Keep their original evidence and terminal reconciliation OPEN.

Batch 4 prepares 16 of the 53 remaining workflows (16 exact action references); 37 remain deferred after this candidate. All 16 current-main transformations were checked byte-for-byte against the preserved full candidate 0b0e6a50c63c95ad6f71d2838ac5ffad2dcf3d4f; no other workflow content changed. Changed paths of 25 existing open PRs were inspected; no overlap with this candidate. In particular the original obligation-terminal-closure workflow is excluded because PR #6313 already owns a change to that path. The earlier corrective release is proven; separate historical acceptance is still required. This is a bounded candidate, not an authorization grant or a terminal status change. All prior checks remain mandatory, and protected admission, Required, CodeQL, production readback and original terminal acceptance for batch 4 are pending.

- `.github/workflows/revenue-content-intelligence.yml`
- `.github/workflows/revenue-learning.yml`
- `.github/workflows/seo-growth-intelligence.yml`
- `.github/workflows/seo-order-engine.yml`
- `.github/workflows/unified-content-operations.yml`
- `.github/workflows/universal-closed-loop-learning.yml`
- `.github/workflows/universal-event-retention-contract.yml`
- `.github/workflows/regelgeving-actueel.yml`
- `.github/workflows/regulatory-source-watch.yml`
- `.github/workflows/v18-megamenu-production-readback.yml`
- `.github/workflows/v18-production-promotion.yml`
- `.github/workflows/website-cross-browser-screenshot-assurance.yml`
- `.github/workflows/powerhouse-resource-intelligence.yml`
- `.github/workflows/powerhouse-ci-intelligence.yml`
- `.github/workflows/powerhouse-foresight-autonomy.yml`
- `.github/workflows/powerhouse-quality-surface-gate.yml`

## Batch 4 terminal proof and Batch 5 — 2026-12-11

Batch 4 PR #6410 merged at 20:45:09 UTC into https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/64adae842becd358380805800929c4b3e751083e. Required https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48871521597, CodeQL https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48871521593, terminal closure https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48872093635 and skill projection https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48872092413 succeeded. The original PR body explicitly records LIVE_BEWEZEN, exact main readback and RELEASED writer lease. This proves this batch, not historical terminal closure for #6404 or #6405, which remain OPEN.

Batch 5 contains 12 workflows and 22 version-only replacements, compared byte-for-byte against the preserved full source candidate 0b0e6a50c63c95ad6f71d2838ac5ffad2dcf3d4f. The existing outcome-obligation test is updated with the original reviewed minimum-version assertion while retaining all other source and no-mutation safeguards. The canonical migration inventory test retains every preceding batch and adds the 12-path, 22-reference nonoverlap assertion. The 25 previously inspected open PR path sets plus new #6409 do not overlap this planned scope. The existing exclusively leased terminal closure and daily self-evolution workflow paths remain deferred. No local test-execution claim: native Required, CodeQL, protected merge, terminal acceptance and applicable readback remain mandatory. 25 paths remain deferred after this candidate. No policy change, bypass or new writer.

## Batch 5 terminal proof and Batch 6 — 2026-12-11

Batch 5 PR #6411 merged at 21:36:21 UTC into https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/f20fb60fa1c932121b42db3fef8c908b01a8517a. Required https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48880420195, CodeQL https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48880420170, terminal closure https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48880897348 and skill projection https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48880897230 succeeded. Original PR body confirms LIVE_BEWEZEN, exact main readback and released writer lease. Historical #6404 and #6405 terminal obligations remain OPEN.

The existing security monitor baseline https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48842147450 reported 10 verified, 10 warnings and 1 failed control; subsequent https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48880897394 reported 11 verified, 10 warnings and 0 failed controls, with 10 existing incidents and no new incidents. Existing warning categories persist. Neither the warnings nor fail-closed security monitor are suppressed; separate original incident ownership and provider evidence remain mandatory.

Batch 6 contains 12 workflows and 15 exact version-only replacements compared byte-for-byte to original full candidate 0b0e6a50c63c95ad6f71d2838ac5ffad2dcf3d4f. The original migration regression retains every preceding batch and adds the 12-path, 15-reference nonoverlap assertion. The 26 previously checked open PRs remain the observed set, with no overlapping path. The exclusively leased terminal closure and daily self-evolution workflow paths remain deferred. Native Required, CodeQL, protected merge, terminal acceptance and applicable readback remain mandatory. 13 paths remain deferred after this candidate. No local execution claim, no policy relaxation or new writer.

## Batch 6 terminal proof and Batch 7 — 2026-12-11

Batch 6 PR #6413 merged at 21:50:10 UTC into https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/e9bc7a4c77e200e81e56adb1ef5564dc74aee0ea. Required https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48882647316, CodeQL https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48882648824 and skill projection https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48883164089 succeeded. Original terminal closure https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48883163642 and original BRAIN verification https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48883257596 succeeded. The original PR confirms LIVE_BEWEZEN, exact main readback main:e9bc7a4c77e200e81e56adb1ef5564dc74aee0ea, and released writer lease. Historical #6404 and #6405 terminal obligations remain OPEN.

Batch 7 contains 11 workflows and 21 version-only replacements. Ten match the preserved full source candidate 0b0e6a50c63c95ad6f71d2838ac5ffad2dcf3d4f exactly. Unified Brain Delivery is intentionally derived from the current merged source instead: base blob ff49a1fa31597a16bd274e6de86a3acbbe89be14, upgraded blob 68a50ca6d7e8ba6e9ddd77bf96516c7a86785fa3, exactly three changed lines (120, 162, 286), preserving the newer BG169 idempotent writer lease and resumable admission mechanisms. Existing regression coverage is retained and extended to the 11-path, 21-reference nonoverlap inventory and BG169 recovery markers. No policy relaxation, no new writer, no local execution claim.

The 27 observed open PR path sets show no overlap with this planned scope. The two remaining workflows, obligation-terminal-closure.yml and powerhouse-daily-self-evolution.yml, remain deferred under original PRs #6313 and #6335. Native Required, CodeQL, protected merge, terminal acceptance and applicable readback remain mandatory. Batch 6 terminal closure and released writer lease are independently verified; batch 7 remains an unreleased candidate subject to protected admission.
