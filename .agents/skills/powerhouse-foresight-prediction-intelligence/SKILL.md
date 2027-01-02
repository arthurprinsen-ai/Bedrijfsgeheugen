---
name: powerhouse-foresight-prediction-intelligence
description: Use for Powerhouse future prediction, foresight, forecast quality, calibration, scenario ensembles, leading indicators, forecast resolution, signal diversity and autonomous prediction improvement.
---

# Powerhouse Foresight & Prediction Intelligence

Fingerprint: `powerhouse|foresight|prediction-calibration-resolution-compounding|v2`.

## North Star

Powerhouse must become measurably better at anticipating future company, customer, market, technology, regulation and operational outcomes every day.

## Canonical prediction loop

`Signals → Leading indicators → Forecast → Scenarios → Action → Outcome → Resolution → Calibration → Challenger → Better forecast`

## Required quality metrics

- Brier score.
- Calibration error.
- Timing MAE.
- Forecast resolution coverage.
- Independent signal-source diversity.
- Horizon-specific quality.
- Scope/method-specific quality.

## Hard rules

- Prediction is never fact.
- Unresolved due forecasts are explicit learning debt.
- Forecast changes require resolved-outcome evidence.
- Material forecasts use scenario ensembles, not one brittle point estimate.
- Probability mappings and horizon estimators may self-improve only through backtest → shadow → canary → promote/rollback.
- No direct autonomous production self-rewrite.
- Revenue or business value is never invented from predictive probability alone.
- Sensitive-person inference remains forbidden.
- Existing `powerhouse_forecasts`, `powerhouse_predictive_signals` and `powerhouse_forecast_calibration` remain canonical; no parallel forecast store.

## Runtime authorities

- `public.powerhouse_forecast_quality_v2`
- `public.powerhouse_forecast_resolution_debt_v2`
- `public.powerhouse_prediction_intelligence_control_v2`
- `public.powerhouse_prediction_improvement_queue_v2`
- `public.powerhouse_prediction_learning_audit_v2()`
- `scripts/brain/foresight-autonomy.mjs`
- `config/powerhouse-foresight-autonomy.json`

## Self-improvement bridge

Prediction quality is an explicit Self-Improvement objective. Degradation produces bounded challenger hypotheses; only evidence-backed winners may be promoted through existing protected delivery.

## Terminal production proof

This capability is LIVE_PROVEN_RUNTIME. Production readback on 2026-09-28 verified 1,177 forecasts, 3 resolved outcomes, zero resolution debt for currently due forecasts, Brier score 0.1092, calibration error 0.3297, timing MAE 8.9 days, 143 predictive signals and 3 independent source types. The current state is intentionally CALIBRATION_DEGRADED, which creates bounded improvement work rather than falsely reporting prediction quality as green. The prediction learning audit runs daily at 06:35 and reuses the existing predictive engine and forecast calibrator.


## Portal visibility contract

Foresight is not a detached dashboard. It must be projected contextually wherever it changes a decision.

Required customer-facing placements:
- Executive overview: "Wat zien we aankomen?" with the top evidence-backed goal forecasts.
- Bedrijfssituatie, Cijfers en Branche/markt: current → expected → uncertainty band → target.
- Businesscase, Waarde/financiering, Due diligence and Exit: forecast plus scenario/what-if impact.
- Roadmap and Actieve acties: at-risk/off-track forecasts and the corresponding next-best actions.
- Outcomes, Learning, Brain and Trust Center: forecast-quality evidence including Brier score, calibration error, timing MAE, resolution coverage and signal diversity.

Visual rules:
- Never fabricate a forecast when there are fewer than the required observed history points.
- Always distinguish forecast from what-if scenario.
- Always show uncertainty and evidence state.
- Prediction-quality metrics are operational evidence, not customer-specific predictions.
- Contextual projection must reuse the canonical business-context goal forecasts/scenarios and the canonical prediction-control view; no second forecasting model in the portal.


## Contextual portal production proof

The contextual foresight projection is LIVE_PROVEN_RUNTIME. Portal V2 production deploy `602973dace20523c20f0b656713243c5c6408f72` is a descendant of the contextual-foresight merge and production readback passed both **Production Release Readback** and **Portal V2 Production DOM Readback**. The authenticated `portal-prediction-intelligence` function is present in the live Netlify deployment. Required placements and truth rules in the Portal visibility contract are therefore production obligations, not optional presentation guidance.


## Compound intelligence visibility contract

The contextual foresight surface must also show whether Powerhouse itself is improving. On Overview and the prediction-quality surfaces, render the canonical self-improvement control state from `public.powerhouse_self_improvement_control_v1` alongside prediction quality.

Required visual evidence:
- current self-improvement state;
- verified outcomes and number of learning companies;
- measured versus total optimization candidates;
- compiler-ready items and evidence/regression debt;
- model-health/guardrail issues;
- the explicit `observe → detect → hypothesize → build → test → evaluate → compare → promote → measure → learn` loop.

This projection is evidence-only. It must never claim that Powerhouse became smarter merely because code changed or a model was added.

## Automatic evidence-backed resolution

Forecast resolution consumes the existing canonical Outcome Memory through `public.powerhouse_forecast_resolution_candidates_v3` and `public.powerhouse_resolve_forecasts_from_outcomes_v3()`.

Rules:
- eligible commercial-progression forecasts may resolve positively from a matching verified outcome inside their horizon;
- a missing outcome is never auto-resolved as failure;
- no parallel forecast or calibration store is allowed;
- forecast-resolution coverage is part of the daily compound-learning control plane;
- resolved outcomes feed calibration and the next prediction-learning cycle automatically.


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

## Foresight as a lead-magnet product (2026-09-30)

Fingerprint: `powerhouse-foresight-lead-magnet-v1`.

Prediction intelligence may be packaged as a public value asset when:
- each prediction is directional, not guaranteed fact;
- observable signals and reputable external research are cited;
- confidence/uncertainty is preserved;
- predictions are translated into concrete MKB/SME implications and actions;
- NL and EN variants exist where relevant;
- engagement and downstream commercial outcomes are written back to the canonical learning loop.

Preferred framing: what changes next + what should you stop doing manually + what to prepare now.

## Future Lens DOM source truth — 19 oktober 2026

Fingerprint: `portal|foresight|no-dom-derived-confidence-or-forecast|v1`.

- KPI DOM text is presentation, never forecast evidence. Do not extrapolate scraped visible values, arbitrary monthly deltas or 0–100 clamps into forecasts.
- Do not compute 'confidence' from DOM data attributes, chart presence or the number of rendered cards. Show `Niet vastgesteld` until canonical quality/verification exists.
- Portal Future Lens may render numeric forecasts only from authenticated tenant-bound, source-referenced, backtested canonical forecasts, independently verified within 30 days. Never reinterpret a what-if multiplier as an empirical prediction.
- On insufficient evidence, preserve the navigation to the existing source-bound Foresight scenario studio and do not silently generate a canonical action from an illustrative trend.
- A cron green result says an invocation finished, not that an external source was updated. Validate original source observation timestamps and upstream provider response: Tavily returned HTTP 432 usage limit on 2026-10-19. Do not upgrade the account, create a parallel scheduler or fabricate source rows.
- Current implementation: `portal-v2/nextgen-intelligence.js`; regression: `portal-v2/tests/nextgen-intelligence.test.mjs`; writeback: `brain/learning/2026-10-19-portal-future-lens-source-truth-v1.json`.

## Calibration scope truth — 29 oktober 2026

Fingerprint: `calibration|public-scope-empty|private-due-unreported|20261029`.

The existing `powerhouse-forecast-calibrator` intentionally reads only public-eligible market, segment, technology, regulation and behavior forecasts using `powerhouse_public_market_calibration_due_v1`. An empty result proves only that this **public queue** is empty. It does not prove company/person or the entire revenue learning obligation backlog is empty.

- The same canonical Edge Function must record an aggregate read-only due-obligation count in `bg_gezondheid` as `out_of_public_scope_due`; it must mark `NON_PUBLIC_SCOPE_BACKLOG` when nonzero.
- No person/company forecast text, identifiers, payload, source data, customer evidence, or recipient data may be forwarded to public OpenAI calibration simply to reduce the counter.
- Keep all truly overdue private obligations OPEN until a separate canonical, tenant-bound, independently evidenced outcome path resolves them. No fabricated materialization, failed/missed outcome, revenue impact, or approval.
- A successful cron invocation or `PUBLIC_SCOPE_IDLE` is not a whole-system green verdict. Show both per-lane operational health and overall overdue debt, then feed a private-lane recovery obligation to the **existing** ONE BRAIN/Heartbeat owner. Do not create a new scheduler, parallel publisher, memory, or writer.
- Run an exact-head protected release and authorized production readback before marking this rule live.

## 2026-11-02 — Original private-forecast + economics recovery routing (evidence truth)
Read ONLY original source rows for `powerhouse_one_brain_runtime_health_v1`, the latest unique runtime events by exact `event_type + source + subject_key`, original `powerhouse_forecast_resolution_candidates_v3` and guarded per-action economics readback. A same-key event from any other source never overrides the original producer. Use `planOriginalPowerhouseEvidenceRecovery` from `brain/observability/runtime-evidence-debt-classification.mjs` as an **advisory, read-only** owner router, not an executor. 2026-11-02 independent counts: 2,286 private person + 661 private company = 2,947 overdue calibration obligations; 0 public eligible and 0 positive first-party outcome candidates; 7 completed actions missing independent costs (5 SalesRobot DMs, 2 email followups), all 7 have provider IDs and linked outcomes, which do NOT establish costs. Route private matches to existing first-party outcome resolver, cost evidence to original economics owner, public market only to public calibrator. No simulated negative outcomes, zero costs, customer consent, public AI on private scopes or second scheduler. Original incidents `powerhouse|revenue-flywheel|forecast-calibration-evidence-due|20261029-v1`, `powerhouse|full-cycle|publication-predictive-proof-gaps|20261029-v1`, `powerhouse|economics|completed-actions-missing-observed-cost-evidence|20261029-v1` remain open until independent provider/tenant readback and production proof. Mandatory replay: `tests/brain-powerhouse-runtime-evidence-debt-20261030.test.mjs`, learning: `brain/learning/2026-11-02-private-recovery-routing-v1.json`, human source: `docs/changes/2026-11-02-private-recovery-routing.md`. Never claim green merely because this source or test merges.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.

## Forecast calibration debt classification

In the original Revenue Flywheel, retain the horizon-ended uncalibrated count and original calibration gap. Distinguish exact ID/key/revision lineage, genuine current deadline due, private waiting, public reported uncertainty, missing evidence and missing lineage. None is observed calibration outcome or permission to change a forecast. Reuse the original forecast expiry/review and health-event cadence, no extra scheduler. Verify exact protected PostgreSQL replay, source/consumer and provider readback before operational claims.

## Portal pages (2 January 2027)

Before you add or change a portal page, read `docs/brain/portaal-ux-norm.md` and the UX norm in `.agents/skills/portal-living-interface/SKILL.md`. One next step, plain language, no internal codes, fits 390px.

## Verdict evidence (2 January 2027)

Fingerprint: `powerhouse|forecast-calibration|verdict-without-admissible-evidence|20270102-v1`.

- Report reliability from `powerhouse_forecast_verdict_report_v1`, always with counts. Public forecasts can only be proven as hits, so "100% hit" there says nothing about quality.
- `powerhouse_calibration_fault_v1` is the one rule for an admissible verdict; a trigger enforces it for every writer. Change the calibrator rule and this function together, and test the stored rows against the new rule.
- An ended forecast within 37 days is in its review time. Repair only `overdue`.
