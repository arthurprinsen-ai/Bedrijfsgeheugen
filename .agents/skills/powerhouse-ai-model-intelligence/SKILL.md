---
name: powerhouse-ai-model-intelligence
description: Use whenever Powerhouse compares, recommends, prices, filters or publishes information about AI models, providers, model routing, data residency, governance or sovereignty.
---

# Powerhouse AI Model Intelligence

Fingerprint: `powerhouse|ai-model-intelligence|goal-cost-governance-sovereignty|v1`.

## Canonical authority
- Catalog: `data/ai-model-catalog-v1.json`
- Runtime policy: `config/powerhouse-ai-model-intelligence-v1.json`
- Public advisor: `/ai-modelwijzer`
- Commercial capture: `/api/ai-modelwijzer-lead`
- Outcome loop: existing Powerhouse qualified-lead -> order -> realized revenue lineage.

## Decision contract
Never claim one globally best model. Start from the user's job-to-be-done and hard constraints. Score at minimum capability fit, expected task cost, latency, context, lifecycle status, modalities, governance, storage residency, inference residency, provider jurisdiction, open weights/self-hosting and deployment path. Explain trade-offs.

Data residency is not data sovereignty. Always distinguish storage location, inference location, legal/provider jurisdiction, subprocessors and whether the workload can be run under the customer's own cloud/on-prem boundary.

Prices and lifecycle state are perishable evidence. Official provider documentation is primary. If evidence is stale or unknown, mark it unknown rather than infer it.

## Revenue contract
The advisor is value-first and ungated. Give useful recommendations before asking for details. Commercial progression may then offer a saved recommendation, architecture review, Bedrijfslek/Frisse Blik or implementation route. Optimize to qualified leads, orders and realized revenue, never raw clicks.

## Powerhouse closure
Material changes require System Map, Brain learning, human change documentation, regression coverage, protected delivery and production readback.


## V2 completeness contract — 30 september 2026
Fingerprint: `powerhouse|ai-model-intelligence|broad-specialist-coverage|v2`.

The canonical catalog is not a shortlist of chatbots. It must cover decision-relevant model classes across:
- frontier/general reasoning;
- economy/high-volume;
- coding;
- image generation/editing;
- realtime/voice;
- transcription and TTS;
- OCR/document AI;
- embeddings/RAG/reranking;
- moderation/safety;
- video;
- open-weight/self-host/private deployments.

Every model record must expose an official provider source, verification date, explicit limitations/less-suitable use cases, deployment path and governance fields for storage residency, inference residency, training, retention, zero-retention and subprocessors. Unknown remains UNKNOWN.

The advisor must use specialist-intent gating: a specialist model may not outrank a general model merely because of speed/cost unless the user's goal actually matches that specialist task.

Public filters must include at least provider, tier, governance profile, modality and task/use case. The public page must display both strengths and limitations.

Coverage is continuously expanded from official sources. “Complete” means the broadest maintained decision catalog with explicit freshness/provenance, not a frozen claim that every model in existence is known forever.


## Provider/deployment governance authority
Fingerprint: `powerhouse|ai-model-governance|deployment-path-not-provider-label|v1`.

Canonical source: `data/ai-provider-governance-v1.json`.

Model selection for sensitive data MUST evaluate deployment-path evidence separately from model quality:
- storage residency;
- inference residency;
- provider jurisdiction;
- customer-data training policy;
- default retention;
- zero-data-retention availability;
- customer-managed keys;
- private networking;
- self-host/customer-cloud availability;
- sovereignty level.

A provider being European, a model being open-weight, or storage being in the EU never proves EU inference or full sovereignty. The public advisor must surface the matching deployment path and official governance source when available.


## Falcon/TII coverage contract — 30 september 2026
Fingerprint: `powerhouse|ai-model-intelligence|falcon-selfhost-sovereignty|v1`.

TII/Falcon is a required open-weight/self-host provider family in the canonical model catalog. Falcon must never disappear from model discovery merely because it has no single canonical managed-API price.

For Falcon and comparable open-weight families:
- represent self-host, customer-cloud and on-prem as deployment paths rather than pretending one provider-hosted API is canonical;
- customer-controlled storage/inference only means the customer can choose and operate that boundary; it does not imply that every Falcon deployment runs in the EU;
- managed-hosting price, retention, subprocessors and residency remain provider-dependent until an official hosting path is selected;
- official TII and official TII Hugging Face sources are authoritative for family/model existence;
- public recommendations must explain that sovereignty comes from the selected deployment path, not from the model name or provider nationality.

Regression coverage must keep at least one current Falcon reasoning/general model and one specialist Falcon model represented, with explicit source and governance evidence.


## V3 novice outcome-first advisor contract — 30 september 2026
Fingerprint: `powerhouse|ai-model-intelligence|novice-outcome-volume-risk|v3`.

The public Modelwijzer must work for a visitor who does not know model names, tokens, context windows, APIs or hosting terminology.

The primary path MUST start with ordinary business questions, in this order:
- desired business outcome / job-to-be-done;
- one-off, periodic, daily or continuous use;
- number of users/employees involved;
- approximate workload/volume, with a safe estimate option;
- data sensitivity (public, internal, personal/customer, highly confidential);
- consequence if the AI is wrong;
- interaction/deployment pattern (chat, office work, API, agents/workflow);
- priority (quality, cost, speed, privacy/control, balanced);
- approximate monthly budget;
- cloud/EU/customer-controlled preference.

Technical token and governance controls remain available as an advanced path, never as the first hurdle.

The advisor translates simple answers into an explicit workload profile and shows that profile back to the visitor before/with the recommendation. Recommendations must explain in plain language:
1. what to start with;
2. why it fits the user's goal and scale;
3. indicative monthly workload/cost;
4. when to use a cheaper fallback versus a stronger model;
5. what human control is needed when errors have high impact;
6. what data/privacy controls must be checked.

Employee count and cadence are decision inputs, not vanity fields: they influence workload scale and therefore cost/throughput trade-offs. High-impact use cases increase the weight of quality/reasoning and require human approval guidance. Personal/customer data increases privacy/residency weighting. Highly confidential data increases customer-controlled/self-host weighting.

The Modelwijzer must never assume a novice knows what they need. “Weet ik niet / adviseer mij” is a valid answer and must still produce a useful, explainable recommendation.


## V3 public-copy i18n closure

Fingerprint: `ai-modelwijzer-novice-static-i18n-v1`.

Every public Dutch string added or changed in the novice Modelwijzer flow must receive an exact deterministic English cache entry in the same candidate lineage. Source-level content tests are not enough: final production build parity with `STATIC_I18N_NETWORK=0` and `STATIC_I18N_REQUIRE_CACHE=1` is the acceptance boundary.

Required:
- cache every visible label, help text, option, CTA and accessibility string introduced by the advisor;
- validate the final post-shell/public artifact, not only the source page;
- never weaken fail-closed translation behavior to ship a Modelwijzer feature;
- if the advisor copy changes after cache generation, reopen the same delivery obligation and repair the cache before production promotion.

## Re-verification rules (25 December 2026)

- Date a receipt with the day the supplier page was retrieved. A stored copy from last month is last month's evidence, not today's.
- Verify only what the page shows. A missing price or status goes to `not_verified`; older receipts keep their dates. Never move `verified_at` on a partial check.
- After changing evidence, run `reconcileSupplierEvidenceCatalog` from `tests/ai-model-supplier-evidence-reconcile.mjs`; do not edit the derived audit counts by hand.
- The daily audit is red when a recommendable model is stale or the record contract is broken. Research-only stale records give `RESEARCH_ONLY_STALE` with a warning (product decision 15 October 2026).

## Adding models (26 December 2026)

- Read a live supplier page before adding a model. Gemini 4 Argon was still "new" in a stored November copy, while Google already routed it to Gemini 4 Carbon.
- Set `score_basis` when scores are carried over from a predecessor, and say so in `limitations`. A new record starts as `PARTIAL` and is never recommendable.
- Put retention duties in `limitations`: Claude Opus 5.6 and Fable 5.2 require 30-day retention by default.
- Update `coverage.model_count`, the portal status file and its `additions`, and the page description together. The portal compares the files with each other, not with a fixed number.

## Orientation list on the Modelwijzer (26 December 2026)

- Without an approved model the page shows at most three models "ter oriëntatie, niet onafhankelijk goedgekeurd", one per supplier. This is not an approval: never set `automatic_recommendation_eligible` to fill the list.
- A model needs active status and same-day receipts for ID, status and price of at most 14 days old. EU, zero-retention and own-control requirements keep the list empty.
- When a successor arrives, list its predecessors in `replaces` and write a Dutch `orientation_note_nl`. Re-verify prices within 14 days, or the list empties itself.

## Where to check, and what moves (26 December 2026)

- Google moved its API docs to aistudio.google.com. Its deprecations page gives release date, shutdown date and replacement for every model in one table; start there. xAI moved to docs.grok.com.
- A model that the supplier calls previous generation becomes `legacy`; an announced shutdown or automatic rerouting makes it `deprecated`. Add the old ID to `replaces` of the successor.
- The number of models is pinned once, in `tests/brain-ai-model-catalog-additions-20261226.test.mjs`. Other tests follow `coverage.model_count`.
- After every change, simulate the orientation list for each goal card. Image and video questions may only list models that make images or video.
- Models from China that can appear in the list need a Dutch `orientation_note_nl` warning.
- Announced price change: put it in `limitations` and schedule a check for that day. Then update the price fields, add a receipt, rewrite the limitation as history and update any `price_label`. Include older models that are routed to the changed model (done for Google Flash on 2 January 2027).
- A model without both token prices needs a `price_label` (`nl`, `en`, `checked_on`, `source`). Every amount must be in a supplier receipt of that date. Never use third-party prices.

## A page can lose its script in the build (26 December 2026)

- The build drops inline scripts without `data-bg-page-runtime` and removes empty elements. The Modelwijzer lost both and did nothing on the live site, while source tests passed.
- After a change, open the live page in a browser, choose a goal and read the answer. A source test or a matching catalogue file does not prove that the page works.
- The build also wraps page scripts in a function. Code that HTML attributes call, such as `onsubmit`, must be set on `window`. Option values on translated pages need an explicit `value`.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.
- Page scripts are not translated by the build: write each text as a Dutch and English pair, and keep stored and submitted values Dutch. A new `orientation_note_nl` needs an `orientation_note_en`.
- Retiring a page: replace it with a short noindex notice, remove its links, and force a redirect in both languages. Deleting a root page cannot be delivered: admission needs its path registered, while the registration test forbids a missing page.
