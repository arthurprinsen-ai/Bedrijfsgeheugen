# 2026-12-15 — IMPROVEMENT — agent team registry, handoff contract and health view

- **Fingerprint:** `powerhouse|agents|team-registry-handoff-health|20261215-v1`
- **Signal:** CRO, SEO, data science/ML, innovation, sales and marketing werkten zonder doel, eigenaar of overdrachtscontract; handoff scorecard DEGRADED.
- **Impact:** geen manier om te zien of agents doen wat ze moeten of elkaar voeden.
- **Final change:** registry uitgebreid van 6 naar 12 agents, handoff-contract (15 overdrachten met bewijsrelatie) en gezondheidsview op de heartbeat. Geen nieuwe leerstore.
- **Owner:** originele ONE BRAIN agent objective registry.
- **Regression gate:** `tests/brain-agent-team-registry-20261215.test.mjs`.
- **Verification boundary:** repository candidate. Provider-readback van de drie views en de lock-reconciliatie volgen in een aparte PR.
- **Rollback/last-known-good:** `create or replace view` terug naar de zes agents uit 20260928182014; de twee nieuwe views droppen.
