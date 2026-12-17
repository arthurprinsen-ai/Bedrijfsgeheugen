---
name: powerhouse-toolchain-authority
description: Mandatory connector and external-tool routing policy for every Powerhouse chat, agent, skill, workflow and recovery path.
---

# Powerhouse Toolchain Authority

Fingerprint: `powerhouse|toolchain-authority|composio-no-make|v1`.

## Non-negotiable rule

Make is retired. It has **no** execution, orchestration, fallback, recovery or future-default authority. Do not call it, recommend it, reactivate it, rebuild a Make scenario, or transfer a blocked workflow back to Make. Legacy Make references may remain only as historical provenance/audit evidence.

## Canonical active stack

| Capability | Canonical tool |
|---|---|
| Multi-app connector/orchestration | Composio |
| Source, PR, CI/CD lineage | GitHub |
| Web deploy/runtime | Netlify |
| Knowledge, operational projection | Notion |
| Data/backend/state | Supabase |
| Web research/search enrichment | Tavily |
| General web/search evidence | Google Search |
| Social publishing/distribution | Composio primary for Instagram; Buffer bounded fallback where explicitly authorized |
| SEO/SERP intelligence | DataForSEO |
| Generative images/video/media | OpenArt |
| Template-based creatives | Placid |
| Web analytics/outcome evidence | Google Analytics |

## Routing rules

1. Prefer the direct specialist connector when it owns the capability and provides authoritative readback.
2. Use Composio to bridge supported app actions or orchestrate multi-app steps; never use it as a parallel source of business truth.
3. Before side effects, read canonical state/obligation and dedupe/idempotency identity.
4. After side effects, read back the provider result and write evidence/outcome to the canonical Powerhouse lineage.
5. A connector transport success is not completion. Terminal status requires provider/runtime readback plus outcome and learning writeback.
6. If a legacy instruction says “use Make”, migrate that instruction to this stack rather than executing it literally.
7. Do not silently substitute an unapproved connector. New tools need runtime authority, security/cost governance, dedupe, rollback/recovery, readback and learning writeback first.
8. If a named canonical connector is temporarily unavailable, continue on another already-authorized direct route only when the same capability and evidence contract are preserved. Otherwise classify the exact hard boundary; never fall back to Make.

## Chat and agent behavior

Every chat/agent must resolve tool choice from this skill before suggesting architecture or taking an external action. Prompts, skills, docs and workflow templates that conflict with this authority are stale and should be repaired in the same canonical learning/writeback lineage.

## Prevention rule

Any newly introduced active Make execution reference is a regression. Treat it as a policy defect and replace it with the canonical active connector/tool before terminal delivery.

## Instagram-specific transport rule

For Instagram, Composio is the canonical primary write transport. The publisher must preserve exact-final-media + Mira proof, create/publish through Composio, perform provider readback, and only then write external_id/permalink. Buffer is a bounded secondary fallback only when explicitly authorized by the active transport policy. Make is permanently forbidden as execution, orchestration, recovery or fallback. Missing Composio authorization is a recoverable auth state, never a reason to regenerate media or route through Make.

Fingerprint: `instagram-composio-primary-v1`.

## Release/recovery lessons

The 2026-09-18 production closure proved three additional invariants:

1. **Production descendant readback is required.** A protected merge is not terminal evidence. Keep ownership open until the production provider reports the exact candidate or a verified descendant that contains it. Fingerprint: `delivery|production-parity|main-vs-deploy-sha-mismatch|toolchain-authority-v1`.
2. **Recovery PR metadata is preflight input.** Before opening or running CI for a recovery candidate, include and validate `Obligation-ID`, `Delivery-Lane`, `Candidate-Type` and `Base-SHA`. Fingerprint: `delivery|recovery-pr|metadata-preflight-required-v1`.
3. **Evidence paths must already be classified.** Before writing a new log/proof/document path, resolve it against Brain delivery membership. Prefer an existing classified canonical learning/ledger path; otherwise add classification deliberately in the same governed change. Fingerprint: `delivery|brain-classification|resync-proof-unclassified-path-v1`.

Canonical machine-readable learning: `brain/learning/2026-09-18-toolchain-authority-release-learning-v1.json`.


## Workshopscan → klantportaal persistentie

Fingerprint: `workshop-scan|persistent-intake|portal-preprovision|identity-claim|v2`.

Voor workshopscans geldt één submission-lineage. Na expliciete toestemming moeten de scanantwoorden duurzaam worden opgeslagen, persoonsgegevens gescheiden in een private service-only portal-intake blijven, en dezelfde `submission_key` direct een vooraf gevulde canonical-brain klantportaalstate creëren. PDF, scanstore, portal en latere identity claim mogen geen parallelle klantrecords of nieuwe scan-id's maken. Bij authenticated claim wordt de vooraf gevulde state naar de identity-backed tenant overgezet. PII mag nooit naar aggregate benchmark- of growth-learning events lekken.

Verplicht voor iedere huidige en toekomstige chat, agent, skill en workflow die de workshopscan raakt:
1. lees vóór wijziging de bestaande `scan_inzendingen`, `workshop_portal_intakes` en `portal_state_layers` contracten;
2. behoud één `submission_key` over scan, PDF, portalstate en claim;
3. sla ingevulde scan- en bedrijfsdata server-side op; browser/localStorage is alleen tijdelijke transport/cache en nooit de enige waarheid;
4. preprovision het klantportaal onmiddellijk na een geldige, consented scan;
5. vraag voor een consented workshopscan minimaal bedrijfsnaam, contactnaam, e-mailadres en telefoonnummer; toon bedrijfsnaam + contactnaam + e-mail + telefoon in het persoonlijke PDF; toon klantlogo alleen wanneer het betrouwbaar vanaf het opgegeven/afgeleide bedrijfsdomein komt, anders geen logo-placeholder;
6. claim na authenticatie exact de bestaande preprovisioned portalstate; nooit een tweede klantrecord of lege nieuwe portalstate aanmaken;
7. test minimaal persistent scan write, private intake write, portalstate write, identity claim, idempotency en PII-isolatie;
8. productie is pas groen na runtime readback van de scan-ingest route én bewijs dat dezelfde `submission_key` in portalstate terugkomt;
9. iedere materiële wijziging schrijft skill + Brain learning + ledger + menselijke documentatie + System Map terug in dezelfde lineage.

Chats mogen deze flow niet reduceren tot advies of losse mock-up. Als de gebruiker vraagt om opslaan, portalvorming, PDF of workshopscan-personalisatie, behandelt de chat dit als één bestaande Powerhouse capability en werkt hij binnen deze canonieke lineage door tot terminale verificatie.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.
