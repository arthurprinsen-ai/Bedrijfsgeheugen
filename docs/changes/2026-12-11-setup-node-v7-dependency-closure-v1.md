# Setup-node v7 — original dependency PR #6306

The existing candidate upgrades 35 v4 and 93 v5 references to v7 in 97 workflow files. Independent readback of its complete PR patch showed 128 additions and 128 removals, all exact setup-node action reference lines. This is source-delta evidence, not proof of runner compatibility.

The initial failure was missing PR metadata (https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48353603111/job/148480593380). After the metadata correction, admission reached the integration bundle gate and rejected three absent closure artifacts (https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48353603111/job/149862834648). This candidate retains the original dependency delta; adds the canonical learning, ledger and documentation; adds a regression for the exact workflow inventory with a negative control; and updates only the obsolete setup-node minimum assertion in tests/brain-outcome-obligation-workflow.test.mjs, preserving all other assertions and no-mutation safeguards.

The new test and every applicable Required/CodeQL lane must run on the exact new head. Main synchronization, protected merge, applicable deployment/readback and terminal evidence are pending. No general writer entitlement, direct main write or production success is asserted.


## Sequential scope repair — 2026-12-11

Required preflight rejected the full candidate (https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48752918741/job/149873383715): 96 material paths, hard maximum 40. Retain the immutable full inventory at https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/commit/0b0e6a50c63c95ad6f71d2838ac5ffad2dcf3d4f. Batch 1 contains 16 workflow paths (16 upgraded references), three required closure artifacts and one verification test. The other 81 workflows remain OPEN in `brain/learning/2026-12-11-setup-node-v7-dependency-closure-v1.json`. The deferred outcome-obligation workflow and its v5 assertion are restored together to their exact baseline. Preserve any newer main changes through the original protected synchronization route. Every batch requires actual Required/CodeQL and applicable production proof. A successful first batch cannot close the entire upgrade. No scope exemption or guard change.
