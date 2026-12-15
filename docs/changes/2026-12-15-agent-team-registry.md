# 2026-12-15 — agent-team: registry, overdrachten en gezondheid

Fingerprint: `powerhouse|agents|team-registry-handoff-health|20261215-v1`.

**Waarom.** De agents deden wel werk, maar CRO, SEO, data science/ML, innovatie, sales en marketing hadden geen eigen doel of eigenaar. Daardoor was niet te zien of ze doen wat ze moeten, en of ze elkaar voeden.

**Wat er verandert.** Het bestaande agentregister gaat van 6 naar 12 agents, met per agent een meetwaarde, guardrails, rolbeschrijving en eigenaar-componenten uit de heartbeat. Het handoff-contract legt 15 overdrachten vast (wie levert welk artefact aan wie, en in welke tabel dat bewijs staat). De gezondheidsview leest per agent de laatste heartbeat van zijn eigenaar-componenten; een rol zonder component toont `no_owner` in plaats van gezond.

**Niet bewezen.** De views bestaan pas na provider-readback in productie. Een overdracht telt pas als de bewijsrelatie een geverifieerde rij bevat; dat meet deze PR nog niet.
