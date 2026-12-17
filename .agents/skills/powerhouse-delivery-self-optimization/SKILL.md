---
name: powerhouse-delivery-self-optimization
description: Use when optimizing Powerhouse delivery for first-time-right execution, proactive failure prevention, low-friction parallel delivery, and terminal proof without avoidable retries.
---

# Powerhouse Delivery Self-Optimization

Fingerprint: `delivery|first-time-right|terminal-preflight|v1`.

## Purpose

Make the delivery system predict likely failure modes before they happen. Optimize for fewer avoidable retries, stale-head reconciliations, merge conflicts, queue churn and incomplete delivery while preserving exact-head gates, protected merge and production readback.

## Anticipate-before-act contract

Before every material write, reconcile, retry, merge or promote step:

1. Refresh current `main`, current PR head, merge-base, ahead/behind, mergeability and active workflow state.
2. Build a short failure forecast for the next delivery horizon:
   - main likely to move before merge;
   - overlapping open PR/writer-lease scope;
   - hot shared surfaces;
   - missing workflow/classifier coverage;
   - metadata/admission mismatch;
   - scheduler/capacity risk;
   - post-merge deploy/readback dependency;
   - learning/skill projection still required.
3. Choose the narrowest action that minimizes expected rework while preserving all safety invariants.
4. Re-read authoritative state immediately before any irreversible action. Never act on cached mergeability, cached head or old CI evidence.
5. After state movement, re-plan from the new epoch instead of replaying an old plan.

## First-time-right rules

- Validate the PR delivery envelope with the same canonical parser and allowed-value policy used by admission before expensive CI starts.
- Require `Obligation-ID`, `Delivery-Lane`, `Candidate-Type`, `Base-SHA`, and the full writer-lease tuple when terminal delivery is active.
- Every new executable test must have workflow/classifier coverage in the same candidate.
- Preflight the candidate contract against the regression assertions that will judge it; schema/test drift must be found before remote CI.
- A cancelled GitHub job without a concrete failing assertion is scheduler/concurrency recovery input, not evidence that product code is wrong.
- Retry only the missing cancelled job on the same exact head before considering code mutation.
- Inspect main drift and shared-surface overlap before reconciliation; preserve the full current-main union and keep the same obligation/PR lineage.
- Prefer a dedicated skill/projection over editing a concurrently owned hot shared skill when the knowledge can be represented without changing authority.
- Never spawn a duplicate PR merely because main moved. Reconcile or rebuild the same obligation lineage from fresh main according to the writer-lease/supersession policy.
- Green evidence belongs to an exact head. Reuse it only when the exact candidate identity and applicable gate contract remain unchanged.
- Plan terminal delivery all the way through protected merge, deploy/readback, outcome evidence and learning/skill writeback before starting the mutation.

## Predictive telemetry

Track per obligation:

- `metadata_admission_reject_count`
- `orphan_test_preflight_count`
- `scheduler_cancel_retry_count`
- `main_epoch_reconcile_count`
- `shared_surface_overlap_count`
- `hot_surface_avoidance_count`
- `green_gate_reuse_ratio`
- `time_to_terminal_proof`
- `stale_state_prevented_count`
- `predicted_collision_avoided_count`
- `pre_ci_contract_defect_count`
- `duplicate_lineage_prevented_count`

Repeated friction is a generator/template/scheduling defect to eliminate, not normal noise. Prediction quality must itself be calibrated: record predicted failure modes, observed outcomes, false positives and misses, then tighten the planning rule.

## Decision rule

Use the narrowest safe repair:
- metadata reject -> repair metadata/template;
- orphan test -> add workflow/classifier coverage;
- stale test/schema expectation -> align implementation and contract before CI;
- cancelled job without assertion -> retry the missing job;
- main moved -> refresh, forecast and reconcile same lineage;
- merge-base diverged materially -> rebuild only the obligation delta from fresh main and supersede stale lineage;
- hot shared surface -> avoid it when a dedicated projection can carry the knowledge;
- concrete failing assertion -> repair only that root cause;
- post-merge/readback dependency missing -> keep ownership and continue terminal delivery, never return it as user follow-up.

## Agent behavior

The agent is expected to think one or more state transitions ahead. It must ask: “what is most likely to invalidate this candidate next?” and remove that preventable cause before spending another CI/deploy cycle. Reactive recovery remains the fallback; proactive prevention is the default.


## Proven production lineage

Status: `ACTIVE_PROVEN`.

- Source PR: #2114
- Candidate head: `87ac4eb16ae5e78ac54f45603f06b5086858c80c`
- Protected merge: `f76bfbbccbc6dd256590dad1e95bc75985d9a351`
- Required: success
- Unified BRAIN: success
- CodeQL: success
- Main readback: verified on 2026-09-18

Terminal proof includes canonical learning-to-skill writeback and readback; delivery is not complete before that projection is proven current.

## Canonical connector/toolchain authority

Before choosing an external execution route, apply `powerhouse|toolchain-authority|composio-no-make|v1` from `.agents/skills/powerhouse-toolchain-authority/SKILL.md`.

Make is retired and forbidden as execution, orchestration, fallback or recovery. Use the canonical active stack instead: Composio where orchestration is needed; GitHub, Netlify, Notion, Supabase, Tavily, Buffer, DataForSEO, OpenArt, Placid, Google Search and Google Analytics for their specialist capabilities. Historical Make references are provenance only and must never reactivate authority.

## Capacity, candidate-type and owner-head authority

Fingerprint: `delivery|capacity-owner-authority|v1`.

- `WAITING_CAPACITY` / `FINISH_EXISTING_WORK_FIRST` is deliberate backpressure, not a code failure. Do not mutate product code to clear it.
- Candidate type is behavioral metadata: use `promotion` only for actual promotion/transport work; use `implementation` for implementation/learning changes and `recovery` only for genuine recovery lineage.
- Promotion serialization must never be bypassed by relabeling a real promotion; fix misclassification only when the candidate semantics are genuinely different.
- When another active owner keeps advancing the same obligation head, treat the newest owner head as authoritative. Older heads and their green runs become audit evidence, not merge authority.
- Never create writer-head thrash by force-updating a branch that an active canonical owner is already reconciling. Observe first; intervene only on concrete failure or owner stagnation.
- Capacity backpressure, head supersession and owner activity are scheduling signals. Persist them so future planning can avoid starting expensive work that cannot enter terminal delivery yet.

Additional metrics:
- `capacity_backpressure_count`
- `promotion_serialization_block_count`
- `candidate_type_reclassification_count`
- `owner_head_supersession_count`
- `writer_head_thrash_avoided_count`


## Successor PR coverage integrity

Fingerprint: `delivery|successor-pr|coverage-integrity|v1`.

When a PR or branch supersedes an earlier lineage:
- compare predecessor and successor changed-file sets; do not rely on squash ancestry;
- inspect predecessor-only deltas across implementation, executable tests, workflow registration, classifier coverage, security/governance, docs and skills;
- require every predecessor-introduced executable regression test to remain wired into an applicable canonical workflow/classifier unless explicitly retired with evidence;
- treat `Supersedes` as lineage metadata, not completeness proof;
- do not close cleanup as safe until successor/main containment **and** coverage integrity are proven;
- if a required predecessor-only delta is found, classify the obligation as `RECOVERABLE_INCOMPLETE` and repair the current canonical lineage before terminal completion.

Reference incident: #2129 → #2148 silently lost the backend registration of `tests/supabase-instagram-media-job-materializer-v1.test.mjs`; #2158 restored it and production-readback proved the exact merged SHA.

## First-time-right terminal diagnostics

Fingerprint: `github|chat-terminal-recovery|exact-head-observability|v1`.

Predict and remove these avoidable delivery failures before another CI cycle:
- shell pipeline can generate SIGPIPE because a bounded consumer exits early under `pipefail` → replace with process substitution or equivalent;
- workflow can fail before job creation because YAML parses an unquoted Actions expression containing significant `: ` text → quote/validate the complete expression;
- terminal `github_main` proof can drift because observed SHA is only “verified” → require the exact invariant `production_observed_sha === main_sha`;
- terminal API error handling hides the server rejection body → capture status + sanitized response body, then fail closed;
- Required can outpace critical sibling workflows → aggregate existing exact-head BRAIN and Powerhouse CodeQL terminal outcomes instead of launching duplicate heavy CI.

These are cost, latency and correctness signals. A blind retry without new diagnostic evidence is a self-optimization failure.
- For policy/skill regression tests, assert semantic invariants rather than incidental prose word order; brittle wording regex is avoidable CI churn.

Canonical source: `brain/learning/2026-09-19-chat-github-terminal-recovery-prevention-v1.json`.
- During same-lineage current-main reconciliation, never create a transient state where the open PR branch equals `main` and the candidate delta is reapplied later. Construct the full current-main tree plus candidate delta first, create one commit with current main as parent, then move the branch ref atomically. Transient equality can auto-close the PR and is a recoverable delivery defect.
- For GitHub tree-based reconcile, `base_tree_sha` is mandatory and must equal the tree SHA of the exact current-main parent. Never create a replacement root tree from only the touched files. Before moving the branch ref, enforce expected changed-file/deletion budgets; repository-wide amplification is fail-closed and must leave main untouched.

## Fast terminal delivery / predictive critical path

Fingerprint: `delivery|fast-terminal|critical-path|v2`.

Speed is a governed engineering objective, not permission to skip evidence. Every material chat/agent must minimize **time-to-terminal-proof** while preserving exact-head, security, protected merge and production/provider readback.

Mandatory:
- compute the likely delivery critical path before mutating: admission → classifier → affected cheap tests → independent expensive gates → landing → production readback → writeback;
- run cheap fail-fast metadata/schema/classifier/security checks before expensive browser, full-build, CodeQL or provider work;
- fan out independent expensive gates as soon as cheap admission is green; do not serialize unrelated work;
- never redispatch a healthy exact-head gate merely because another gate is queued/running;
- do not chase every main movement while CI is healthy; keep building/testing in parallel and reconcile **once at the terminal landing boundary** onto the freshest current main when `behind_by > 0` or overlap requires it;
- terminal reconciliation must be full-current-main-union, bounded by expected changed-file/deletion budgets, followed by exact-head re-proof;
- if a canonical production-readback run is already terminal but non-green, immediately attempt authoritative current-production descendant proof instead of waiting/retrying the known failed run;
- prefer event-driven continuation and bounded polling; polling windows must have an explicit evidence purpose and small cadence;
- reuse deterministic caches/artifacts where supported, keyed by exact candidate SHA plus dependency/lockfile identity; never reuse stale evidence as gate proof;
- predict hot-surface collisions from changed paths, obligation/lease ownership, historical gate duration and main-movement velocity, and serialize only the short conflicting boundary;
- record delivery latency and avoidable-work metrics so future planning can choose the lower-cost/faster path automatically.

Required metrics: `time_to_first_failure`, `time_to_required_green`, `time_to_protected_merge`, `time_to_production_proof`, `queue_wait_seconds`, `duplicate_gate_dispatch_prevented_count`, `main_reconcile_count`, `known_failed_readback_wait_avoided_seconds`, `critical_path_seconds`.

## Specialist workflow path-scope discipline

Fingerprint: `github|ci-path-scope|specialist-fanout-v1`.

Specialist workflows must subscribe only to their owned implementation, tests and schema surfaces. Do not use broad `supabase/migrations/**` triggers in a specialist workflow merely to obtain generic migration safety; that proof belongs in the canonical Supabase/Required gates. Remove duplicate path entries, keep bounded PR/ref concurrency, and treat unnecessary workflow starts as runner/credit/energy waste.

When adding a migration-triggered specialist workflow:
- prefer stable semantic filename patterns such as `*linkedin*.sql`, `*revenue*.sql` or the owned function directory;
- use a broad migration glob only when every migration is genuinely in-scope and document why;
- add a regression that fails if the trigger widens unintentionally.
- wire every directly-read runtime/function directory explicitly into the specialist workflow path filter; do not rely on unrelated schema globs as a proxy.
- use one PR/ref single-flight concurrency key without event-type splitting when event type is not a distinct delivery lineage, and bound auxiliary job runtime with an explicit timeout.


## Squash-merge terminal lineage proof

Fingerprint: `github|terminalizer|squash-tree-equivalence-v1`.

Post-merge terminal proof must not assume the candidate commit is an ancestor of the merge commit. GitHub squash merges create a new commit, and branch cleanup may remove the candidate ref before the terminalizer runs.

Mandatory:
- fetch the candidate SHA explicitly before lineage validation;
- accept direct ancestry when present;
- otherwise accept only exact candidate-tree == merge-tree equivalence as squash-merge containment proof;
- require the merge SHA itself to be contained in current `origin/main`;
- fail closed when neither ancestry nor exact tree equivalence can be proven;
- record the lineage proof mode in terminal evidence so later readback can distinguish `ancestor` from `squash_tree_equivalent`.


## Supabase provider runtime terminal truth

Fingerprint: `delivery|terminal-supabase-provider-readback|v1`.

A website/main descendant is **not** sufficient production proof for changes under `supabase/functions/<slug>/`.

Mandatory:
- every changed Supabase Edge Function must have explicit provider readback before terminal `LIVE_BEWEZEN`;
- terminal PR metadata must contain one line per changed function in the exact form `Terminal-Supabase-Provider-Readback: function=<slug>;version=<positive-int>;runtime_sha256=<64hex>`;
- the evidence must come from the active Supabase provider runtime after deployment, not from repository source, preview, merge state or website release state;
- missing, stale or incomplete provider evidence is `RECOVERABLE_INCOMPLETE`, never terminal success;
- agents must deploy/read back the exact current-main function, append the provider version/hash to the same PR lineage, then resume terminal closure;
- provider-runtime truth must remain distinct from Netlify/website production truth.

Reference incident: PR #2465 was marked `LIVE_BEWEZEN` while the active `powerhouse-social-publisher` runtime still contained `RuntimeState/runtime_state`. Direct provider readback exposed the mismatch; Supabase v26 was then deployed from exact main and verified with `CurrentState/current_state`.


## Durable provider readback evidence

Fingerprint: `delivery|provider-readback|durable-terminal-evidence|v1`.

Provider-runtime proof is not complete when it exists only in PR prose. For every terminal delivery that changes `supabase/functions/<slug>/`:
- parse the exact function/version/runtime SHA evidence from the canonical PR lineage;
- include those readbacks in the OIDC-authenticated terminal payload;
- bind them into the terminal payload hash;
- persist them in append-only `brain_delivery_evidence.evidence.provider_readbacks`;
- require durable Supabase readback to return `provider_readback_verified=true` before `LIVE_BEWEZEN`;
- reject missing, duplicate, malformed, non-ACTIVE or hash-invalid provider identities fail-closed.

This complements direct provider inspection: the deployment/readback actor establishes provider truth; the canonical control plane immutably binds that truth to the exact terminal obligation and main SHA.


## Exact-head merge admission; generic status contexts are not authority

Fingerprint: `delivery|exact-head-required-workflow|no-generic-context-merge|v1`.

A GitHub branch-protection status named `test`, mergeability, or a stale green check is never sufficient merge authority.

Before every protected merge, the executing agent/writer must independently prove on the **current PR head SHA**:
- the canonical `Required test` workflow run for that exact SHA is completed with `success`;
- canonical BRAIN and CodeQL are completed with `success` when applicable;
- any fail-closed domain workflow relevant to the mutation has not completed red;
- the PR head has not moved since those checks were read.

If Required is queued/in-progress, if the head moved, or if a relevant Supabase security/preview workflow is red, merge is forbidden even when GitHub reports the PR as mergeable.

Reference incident: PR #2475 merged at head `539a9a934d11f6373636da6144a38e76b8f28e46` while its Supabase Security Contract and Supabase PR Preview were red and Required was still in progress. The generic protected context name `test` was therefore not adequate evidence of canonical Required completion.


## Production migration identity mirroring

Fingerprint: `delivery|supabase-migration-identity|production-mirror|v1`.

When a Supabase migration has already been applied in production, production migration history is the canonical identity. The repository must mirror the exact production `version` and `name` before terminal success.

Mandatory:
- compare migration version, name, and effective contract semantics;
- never mutate production migration history just to fit a stale repo filename;
- if a direct production apply generated a different version, rename/reconcile the repository migration to that exact production version;
- when multiple applied versions share the same semantic migration name, identify the latest effective applied version whose statements match the current production contract; never stop at the first matching name;
- reject repository filenames that represent superseded production identities for the same semantic migration;
- treat version/name/semantic drift as recoverable incomplete state, not `LIVE_BEWEZEN`.


## Problem-library delivery prevention — 24 september 2026

Fingerprint: `delivery|problem-library|stale-main-duplicate-obligation|v1`.

Learning uit Powerhouse 50:
- een mislukte preview op current main bewijst niet dat de feature stuk is wanneer een geïsoleerde exact-delta preview vanaf de laatste bewezen productie-baseline groen is; classificeer eerst inherited main regression versus feature regression;
- iedere nieuwe executable regression test moet vóór remote CI onder een bestaande delivery-lane namespace vallen; voor Brain/backend tests is `tests/brain-*` de voorkeursroute;
- nooit parallelle PR's met dezelfde `Obligation-ID` laten bestaan; duplicate obligation is governance-noise en blokkeert admission;
- wanneer automation een successor PR aanmaakt, behandel de nieuwste canonieke obligation-owner als authority en sluit stale duplicaten pas na containment-check;
- skill/learning/change/ledger writeback hoort in dezelfde lineage als de feature en moet vóór terminal completion aanwezig zijn.

Doel: stale-main regressies, unclassified tests en duplicate-obligation thrash niet opnieuw laten leiden tot onnodige rebuilds of foutieve productdiagnoses.


## Queue forecast before mutation

Fingerprint: `github|actions-queue-pressure-governor|predict-before-dispatch|v1`.

The anticipate-before-act forecast includes current queued/in-progress/pending/waiting/requested runs plus projected new runs. Soft thresholds are 12 active / 10 queued; hard thresholds 20 / 20; projected fan-out budget is 6. Under pressure prioritize: exact-head reuse -> dedupe -> batch writes -> skip optional lanes -> reap proven orphaned stale queue -> dispatch only missing critical single-flight work. Never use a fresh PR, fresh commit series or broad retry as a queue escape mechanism.

## Workflow structural-anchor preservation

Fingerprint: `github|workflow-structural-anchor|preserve-tested-order|v1`.

A syntactically valid GitHub Actions edit can still be a regression when canonical tests intentionally assert neighboring job keys or structural anchors. Before inserting controls such as `timeout-minutes`, concurrency, permissions or conditions, inspect the contract tests for that workflow. If semantics allow, place the new key without disturbing an already-tested anchor. Never dismiss a structural test as cosmetic when it protects release-control composition.
## Problem Radar delivery learnings — 24 september 2026

Fingerprint: `delivery|problem-radar-first-time-right|v1`.

Observed avoidable retries and permanent prevention:
- missing `Base-SHA` in the PR envelope blocked admission: validate all required delivery metadata before first remote CI;
- material implementation without Brain learning + activity ledger blocked closure: create learning, ledger and human docs in the same candidate before opening/refreshing the PR;
- learning without `evaluation.historical_replay` failed canonicalization: bind every material learning to an executable regression/historical replay before projection;
- a green merge did not imply current production: compare provider `commit_ref` with feature merge/current main before making a live claim;
- when production commit is newer than the feature merge, use ancestry to prove feature inclusion;
- when exact-current-main promotion is required, use the canonical Production Source Snapshot rather than a second deploy mechanism.

Preflight these conditions before consuming a full CI/browser cycle.

## GitHub control-plane payload and reconcile-race prevention

Fingerprint: `delivery|github-api-buffer-pr-reconcile-race|v1`.

- GitHub API collectors that enumerate many PRs/files must use an explicit bounded process-output buffer; Node `execFileSync` defaults are not safe for a growing repository control plane.
- A buffer overflow that includes valid JSON in stdout is an execution-envelope failure, not evidence that the returned PR is malformed.
- Persist only a sanitized bounded error summary; never dump an entire open-PR payload as the diagnostic.
- During full-main-union reconciliation, avoid exposing an intermediate branch state that is byte-identical to base. GitHub may auto-close the PR as zero-diff.
- If a canonical PR is auto-closed during such a transient state, replay the preserved obligation delta, verify the branch head, reopen the same PR, refresh Base-SHA, and re-enable auto-merge. Never create a duplicate obligation PR solely because of this race.

## Runner leak prevention

Fingerprint: `delivery|runner-leak|job-timeout|required|v1`.

- Internal retry loops are insufficient protection against a hung browser, child process, package install or provider readback.
- Every long-running browser verification and production readback job must also define a job-level `timeout-minutes`.
- Timeout expiry is fail-closed evidence, not success; preserve logs/artifacts and route it into recovery learning.
- Prefer bounded jobs that release hosted runners predictably over indefinite verification that starves unrelated protected delivery.
- Current guard: `tests/brain-delivery-runner-leak-timeout-v1.test.mjs`.

### Do not use PR reopen/close as runner cancellation

Fingerprint: `delivery|runner-recovery|no-pr-churn-cancellation|v1`.

Reopening a closed PR can enqueue a new PR-scoped workflow run, but it is not a reliable way to terminate an already running reusable-workflow child job. Therefore:
- never use PR reopen/close churn as the primary mechanism to reclaim runner capacity;
- keep superseded PRs closed;
- prevent leaks with job-level timeouts and workflow concurrency before execution gets stuck;
- when cancellation APIs are unavailable, classify remaining stuck historical jobs as external runtime debt and keep current delivery fail-closed rather than mutating unrelated PR state.

## Production readback single-flight

Fingerprint: `delivery|production-readback|single-flight-supersession|v1`.

Production readback verifies current deployment truth. Therefore a newer `main` push supersedes an unfinished readback for an older main commit unless a specific historical audit contract explicitly requires both.

Mandatory:
- canonical production readback workflows use a stable concurrency group for the production target;
- `cancel-in-progress: true` for obsolete current-state readbacks;
- retain immutable artifacts from completed runs, but do not let stale in-progress readbacks consume runner capacity;
- combine single-flight concurrency with job-level timeouts;
- regression coverage must assert both the timeout and concurrency contract.

### Concurrency contract migrations must migrate regressions

Fingerprint: `delivery|concurrency-contract|regression-migration|required|v1`.

When a workflow concurrency invariant changes intentionally, every regression that asserts the old value must be migrated in the same candidate. A stale regression is not evidence that the new runtime contract is wrong.

Required:
- change runtime contract and its historical assertion together;
- preserve the intent of the test while updating the expected invariant;
- never weaken the runtime fix merely to satisfy stale test text;
- include the migrated regression in canonical learning evidence.

### Imported contract must match runtime representation

Fingerprint: `delivery|imported-contract|runtime-derivation-required|v1`.

When a canonical contract exports relative route/state identifiers but a runtime consumer works with absolute URLs or another transformed representation, the consumer must derive that representation explicitly before use. An import-presence test alone is insufficient; regressions must verify the runtime derivation used by the failing path.

## Netlify linked-deploy Skipped fallback

Fingerprint: `delivery|netlify-skipped|fallback-authority|v1`.

- Netlify `state=error` with `error_message=Skipped` is not production success, but it is also not equivalent to a failed provider build.
- When a linked deploy is explicitly skipped, continue only to the already-authorized canonical exact-source deployment transport.
- Do not introduce a second deploy authority or silently mark the skip green.
- Real Netlify error states remain fail-closed and preserve provider diagnostics.
- Production completion still requires provider `ready`, `production`, and exact `commit_ref`.
- Regression: `tests/brain-netlify-linked-skipped-fallback-v1.test.mjs`.



## Pricing/i18n terminal recovery composition

Fingerprint: `delivery|pricing-i18n|terminal-composed-contract|v1`.

When pricing or public-i18n delivery fails, optimize for the first proven failing layer instead of repeatedly mutating the candidate.

Mandatory order:
1. classify source/build/runtime/provider/control-plane failure;
2. repair only the concrete failing layer;
3. bind the repair to an executable historical regression;
4. keep the exact candidate head immutable while checks are merely queued/pending;
5. require material writeback completeness before expensive terminal proof;
6. merge through protected gates;
7. prove provider production identity;
8. prove the actual pricing lifecycle/plan/billing and locale interaction in a browser;
9. persist terminal evidence and release the writer lease.

A green result at any intermediate layer is not permission to skip later layers. Do not create parallel recovery PRs or deploy authorities unless the canonical lineage is provably unrecoverable.

## Production browser DOM geometry + real pointer

Fingerprint: `delivery|browser-readback|dom-geometry-real-pointer|v3`.

When exact production, route rendering and product-specific readiness are proven but Playwright locator auto-waits fail on `waitFor(visible)`, `scrollIntoViewIfNeeded` or `boundingBox()`:
- do not classify the application as broken from locator auto-wait alone;
- prove control visibility with computed `display`, `visibility`, `opacity` and non-zero `getBoundingClientRect()`;
- use DOM `scrollIntoView({block:'center', behavior:'instant'})` only for positioning;
- derive click geometry from `getBoundingClientRect()` inside page evaluation;
- perform the interaction with `page.mouse.click` at the measured center so it remains a real pointer event;
- genuine hidden/zero-size controls stay fail-closed;
- never substitute `force:true` or DOM `.click()`;
- retain semantic postconditions after the click.
Regression: `tests/brain-pricing-production-dom-geometry-pointer-v1.test.mjs`.

## Browser readiness must include the concrete pointer target

Fingerprint: `delivery|browser-readiness|target-presence-before-pointer|v1`.

A product-level readiness marker is necessary but not always sufficient for a real-pointer production proof.

For interaction verifiers:
- couple readiness to the concrete target element required by the next interaction;
- prefer a bounded `page.waitForFunction` that proves both runtime readiness and `document.querySelector(target)` presence;
- once that condition is true, use direct DOM reads for computed visibility, scroll and geometry when Locator auto-wait is the observed failure class;
- keep a real pointer event for the interaction itself;
- fail explicitly if the target disappears between readiness and pointer geometry;
- do not hide genuine missing controls with `force:true`, DOM `.click()`, or indefinite Locator waits.

Reference: pricing production lifecycle control recovery, run `36056415545`.

## Content-addressed runtime cache identity

Fingerprint: `delivery|static-runtime-cache|content-addressed-key|required|v1`.

For static JavaScript/CSS that establishes product runtime readiness or interaction behavior:
- never rely on a date/time query key that can outlive later asset mutations;
- derive the public cache-busting key from the exact asset content identity (Git blob SHA prefix is acceptable);
- regression must calculate that identity from file bytes and assert the HTML reference matches it;
- production content proof must assert the same key;
- Every build/transform/restoration path that can inject or restore the runtime tag must use the same key;
- if exact provider deployment is green but a runtime readiness marker is absent, inspect HTML/asset cache identity before mutating interaction logic or weakening the verifier.

Reference incident: pricing rescue runtime remained referenced as `v=20260924-0750` after later JS mutations, causing exact new HTML to be compatible with a stale cached runtime.

## Regression-contract drift after canonical verifier changes

Fingerprint: `delivery|regression-contract-drift|canonical-verifier|v1`.

When a canonical implementation/verifier is intentionally replaced and a new regression test codifies that replacement:
- search for older tests that assert the superseded mechanism;
- treat mutually contradictory assertions as test-contract drift, not as an implementation failure;
- update stale tests in the same recovery lineage so all tests enforce one canonical mechanism;
- never weaken semantic postconditions merely to make CI green;
- preserve fail-closed safety conditions and real production interaction requirements.


## Expensive PR workflow single-flight

Fingerprint: `github|actions|expensive-pr-single-flight|v1`.

Every expensive PR-scoped workflow must use a stable per-PR concurrency group with `cancel-in-progress: true`. A new head supersedes older queued/in-progress runs for the same PR. Every expensive job also has an explicit `timeout-minutes`.

Do not key PR concurrency by commit SHA or `github.run_id`; those identities prevent supersession and create queue storms. Use the PR number, with a ref fallback only outside PR events.

Canonical regression: `tests/brain-actions-pr-single-flight-v1.test.mjs`.


## Main push fan-out governor

Fingerprint: `github|actions|main-push-fanout-governor|v1`.

A specialist workflow that is path-scoped on pull requests must normally use the same semantic path scope on `push: main`. Do not run specialist suites for unrelated merges merely because they reached main.

Where newer current-state work supersedes older work, concurrency keys must be stable by PR/ref. Never use `github.run_id` as a concurrency identity when cancellation of stale runs is intended.

Keep repository-wide invariants such as Main Write Integrity and canonical security/production authorities global when they genuinely must observe every main write.


## Readiness marker authority

Fingerprint: `delivery|runtime-readiness|same-authority|v1`.

When production verification waits for a readiness marker:
- the runtime that establishes the verified behavior must publish the marker itself;
- do not make a rescue, fallback, analytics, or secondary asset the sole readiness authority;
- publish readiness only after the initial semantic state is established;
- keep fallback assets additive and independently safe;
- if exact deploy + routes are healthy but readiness times out, inspect authority and asset execution before weakening the verifier.

Reference regression: `tests/brain-pricing-inline-readiness-authority-v1.test.mjs`.

## Unresponsive Actions-run escalation

Fingerprint: `github|actions-zombie-escalation|cancel-force-delete|v1`.

For a run whose delivery identity is already proven obsolete, cleanup is bounded and deterministic: first normal cancel, then GitHub Actions force-cancel, then delete only as a last fallback if the run is still active. Never apply force/delete escalation to current-main or the current head of an open PR.

Recovery-budget loops must not pipe a producer such as `jq` into a consumer that intentionally `break`s. Use process substitution or another bounded iterator so budget exhaustion cannot create SIGPIPE and turn a safe cycle red.

Terminal closure should distinguish a failed gate from a gate that is merely still running. Keep a bounded wait long enough for the normal protected Required duration and keep the job itself time-bounded.


## Reusable pricing surfaces share one commercial truth

Fingerprint: `pricing|component-drift|canonical-commercial-truth|v1`.

When a canonical public price changes or pricing↔Portal parity is reviewed:
- include reusable pricing components, embeds and fragments in the audit boundary, not only `/prijzen`;
- compare price amount, cadence and commercial variants against the canonical public pricing source;
- remove stale or unsupported alternative prices instead of preserving them as hidden legacy copy;
- bind the comparison to an executable regression so an old component cannot later reintroduce commercial drift.


## Component tests inherit component delivery ownership

Fingerprint: `delivery|component-tests|same-lane-as-component|v1`.

When a reusable website component has regression tests under `tests/components/`:
- classify those tests as website delivery work, just like the component source under `components/`;
- never leave a component regression family outside the delivery classifier;
- add a delivery-plan regression whenever a new component-test root is introduced;
- treat an `unclassified delivery path` for an owned component regression as a classifier gap to repair, not as a reason to bypass the gate.

## Prefer authoritative proof composition over repeated redeploys

Fingerprint: delivery|proof-composition|avoid-redeploy-chasing|v1.

When source is already protected and production pointers are advancing:
- inspect current GitHub main, current provider identity and existing same-SHA readback runs before triggering any deployment;
- use successful same-SHA Production Release Readback, Production Source Snapshot and canonical browser evidence as first-class terminal evidence;
- a tool/orchestration timeout is not an application failure unless authoritative provider or browser evidence reports a failure;
- after a timeout, re-read provider state before retrying;
- only deploy when current production is genuinely behind current main and the canonical deployment lineage is not already progressing;
- never turn a text crawler's match of hidden fallback/error copy into a product regression without a user-visible behavioral oracle.

This reduces duplicate builds, queue pressure and false repair work while preserving fail-closed terminal proof.


## GitHub expression assertions must be literal-safe

Fingerprint: `github|actions-test|literal-expression-assertion|v1`.

When a regression test verifies literal GitHub Actions expressions such as `${{ ... }}`, do not encode the whole YAML fragment as an unescaped regular expression. GitHub expression delimiters contain regex metacharacters and can create a false negative even when the workflow is correct.

Mandatory:
- prefer exact string containment/equality for fixed workflow expressions;
- use regex only when the regex adds real semantic value and all metacharacters are deliberately escaped;
- when CI reports a mismatch but the emitted input visibly contains the expected literal, classify the test oracle before changing the workflow;
- repair the assertion in the same canonical lineage rather than mutating working delivery logic;
- keep historical replay fail-closed after the assertion is corrected.

Reference incident: PR #3096, where the intended CodeQL concurrency expression was present exactly but a regex-based assertion falsely failed Skill Projection.

Regression: `tests/brain-github-expression-literal-assertion-v1.test.mjs`.
Learning: `brain/learning/github-expression-literal-assertion-20260925-v1.json`.

## Fan-out optimization requires post-merge measurement

Fingerprint: `github|actions|fanout-postmerge-observation|v1`.

A fan-out optimization is not proven by workflow YAML inspection alone. After protected merge:
- enumerate workflow runs bound to the exact resulting `main` SHA;
- compare the observed run set against the intended trigger budget;
- confirm removed/paths-scoped workflows did not start for an inapplicable change;
- keep global invariants only when they are intentionally repository-wide;
- treat the observed exact-main run count and names as closure evidence for the optimization.

Reference proof: the Rocket Delivery v1 merge `e8054fc35dc2d824afa87a417790a2c3e073062f` produced seven main-bound runs and avoided the prior broad production fan-out for a workflow/tests/docs/Brain-only change.


## Browser verifier: settled document request failure

Fingerprint: `delivery|browser-verifier|settled-document-request-failure|v1`.

A Playwright `requestfailed` event for the same top-level document path is not by itself a release defect when the final navigation response is successful, route identity/canonical is correct, visible content is present and page errors are empty. Browsers/preview infrastructure can abort a duplicate or superseded document request while the settled navigation succeeds.

Therefore the targeted route verifier may suppress only `document:<final-path>` after a successful final HTTP response. Script and stylesheet failures always remain hard failures. Any document failure without a successful final response remains fail-closed.

Never broaden this into generic request-failure suppression. Preserve route identity, visible-content, page-error and asset integrity checks.


## Production readback safe supersession

Fingerprint: `delivery|production-readback-safe-supersession|v1`.

A production readback may accept a release marker newer than its triggering merge SHA only when the observed SHA is a Git descendant of the expected SHA and every path changed between them is explicitly non-production-affecting: `docs/**`, `.agents/**`, `tests/**`, `.github/**`, `brain/learning/**`, or `config/delivery-prevention-rules.json`.

Any runtime/website/backend/tool/source change between expected and observed keeps the readback fail-closed. A non-descendant SHA is always rejected. Apply the same rule to Source Snapshot, Production Release Readback and Canonical brand shell live readback.


## Learning replay paths must be canonical before CI

Fingerprint: `delivery|learning-replay-path|brain-prefixed|v1`.

Before a material learning change reaches Skill Projection, validate every `evaluation.historical_replay` path against the learning-canonicalization contract. Historical replay must point to an accepted Brain-prefixed regression path rather than a general test file.

If a general regression already exists, add a narrow Brain replay wrapper that proves the same invariant and reference that wrapper from the learning. Do not wait for Skill Projection to discover the path-shape defect after merge.


## Terminal Brain gate trigger parity — 2026-09-25

Fingerprint: `terminal-brain-gate-trigger-parity-v1`

- Terminal closure MUST NOT require an event type that the referenced workflow cannot emit.
- Prefer successful exact-head Unified Brain Delivery evidence when present, regardless of whether it was dispatched manually or by an authorized automation.
- If no exact-head Unified Brain Delivery run exists, require successful exact-merge `Brain foundation verify` push evidence before terminal closure.
- Failed Brain evidence remains fail-closed; absence of both evidence paths is `TERMINAL_BRAIN_EVIDENCE_NOT_TERMINAL`.


## Terminal live proof must be written back in the same delivery lineage

Fingerprint: `delivery|terminal-live-proof-writeback|v1`.

When a chat or agent establishes that a change is live, the proof is not considered fully closed until the result is written back to the canonical repository in the same obligation lineage.

Mandatory:
- capture the authoritative production identity used for the live claim (provider deploy id and commit SHA where available);
- distinguish exact-current-main proof from safe non-runtime descendant proof; never present ancestry alone as runtime equivalence;
- require browser/function readback for the affected functional surface before a user-facing LIVE claim;
- after LIVE is proven, persist the learning in four repository surfaces: skill projection, machine-readable Brain learning, append-only development ledger, and human-readable change documentation;
- bind the writeback to the production evidence and source lineage that was actually verified;
- if `main` advances after proof only through explicitly non-production paths, reuse the existing functional proof under the safe-supersession rule instead of redeploying purely for documentation/learning;
- if runtime-affecting paths advance, obtain new production proof before repeating a LIVE claim;
- do not leave this writeback as chat-only state.

Reference closure: 25 September 2026 production deployment and NL/EN/pricing browser proof followed by repository learning/skill/documentation writeback.
Regression: `tests/brain-terminal-live-proof-writeback-v1.test.mjs`.
Learning: `brain/learning/2026-09-25-terminal-live-proof-writeback-v1.json`.

## Production trigger ownership for control-plane paths

Fingerprint: `delivery|production-trigger|control-plane-path-ownership|v1`.

Production Source Snapshot and Production Release Readback must not start for changes that only alter delivery/governance control-plane surfaces. At minimum these paths are non-runtime for production-trigger ownership:
- `AGENTS.md`;
- `brain/policies/**`;
- `tools/delivery/**`;
- `tools/site-shell/verify-targeted-website-routes.mjs`.

These paths remain fully validated in PR Required/automation/browser suites. Excluding them from production push triggers prevents unnecessary Netlify promotions, stale-release wait loops, and CI fan-out. Never generalize this rule to deployable site, portal, API, Netlify function, connector runtime, or other production-bearing paths.


## CI critical-path acceleration

Fingerprint: `github|ci-critical-path-acceleration|build-once-preview-reuse|v1`.

For every PR delivery:
- preserve one PR-scoped canonical `Required test` authority and cancel superseded same-PR work;
- run admission/classification before expensive lanes and execute only affected lanes;
- never repeat Portal/Supabase domain tests unconditionally in generic preflight when the owned lane/specialist contract already provides that proof;
- when no lockfile exists, use package-manifest-keyed npm download caching with `npm install --prefer-offline`; when a lockfile is introduced, prefer lockfile-bound deterministic installs;
- do not rebuild the website merely to run page/SEO artifact contracts after the canonical parity build;
- use the exact-SHA Netlify deploy preview for browser verification when it is route-ready; build/serve locally only as a fail-safe fallback;
- measure queue wait, execution duration, fan-out per SHA, failure/cancel/skip counts and use those observations to remove recurring runner waste;
- optimization may remove duplicate work only; exact-head identity, security, protected landing and production/provider readback remain fail-closed.

Canonical telemetry: `.github/workflows/powerhouse-ci-intelligence.yml` and `scripts/brain/powerhouse-ci-intelligence.mjs`.
Canonical learning: `brain/learning/2026-09-28-ci-critical-path-acceleration-v1.json`.


## Adaptive delivery impact routing

Fingerprint: `github|adaptive-delivery|impact-risk-capability-routing|v1`.

Before expensive PR validation, compile the exact changed paths into a risk class R0-R4 and capability-specific test impact set.

Mandatory:
- R0/R1 non-runtime work may use the fast impact gate instead of the full generic shared suite;
- hot control-plane files automatically escalate to at least R2;
- portal, website, Netlify runtime and other production-bearing changes remain R3 or higher;
- Supabase schema/migrations and production authority surfaces remain R4;
- unknown executable paths fail closed to R3 instead of receiving a cheap path;
- capability routing selects historical regressions for the affected subsystem;
- the canonical `Required test` remains the single PR authority; this optimization changes evidence selection, not merge authority;
- exact-head identity, security, production promotion and provider/browser readback are never weakened.

Canonical policy: `config/powerhouse-adaptive-delivery-v1.json`.
Compiler: `tools/delivery/adaptive-delivery-engine.mjs`.
Regression: `tests/brain-adaptive-delivery-engine-v1.test.mjs`.


### Preview-provider backpressure

For broad browser verification against a Netlify deploy preview:
- do not treat a burst of preview-only HTTP 403/429/5xx responses as application evidence before bounded retry;
- use lower default route and viewport concurrency on deploy-preview hosts than on local/production verification;
- retry only explicit transient HTTP classes with a small deterministic backoff budget;
- persistent 403/429/5xx responses remain fail-closed;
- targeted route checks, exact candidate identity and semantic browser assertions remain mandatory.


### Risk-rule specificity

Adaptive risk classification is specificity-first, not declaration-order-first.

- Evaluate all matching risk patterns for each changed path.
- Select the most-specific matching path rule.
- Apply hot-path escalation only after that selection; escalation may raise but never lower risk.
- Unknown executable surfaces remain R3 fail-closed.
- Nested closure/learning paths may therefore remain R0/R1 even when their parent directory is runtime-classified.


## One-write Integration Bundle Compiler

Fingerprint: `github|integration-bundle|one-write-closure-compiler|v1`.

Before expensive delivery work, Powerhouse MUST compile one deterministic Integration Bundle from the immutable candidate scope.

The bundle is the shared derivation source for:
- exact candidate identity;
- adaptive R0-R4 risk and affected capabilities;
- capability-specific tests;
- material-writeback closure readiness;
- canonical PR contract fields;
- exactly one terminal writer intent per obligation.

Rules:
- never create a second integration writer or parallel mutation authority;
- Repository Writer / terminal writer lease remain the only repository mutation authorities;
- bundle identity must be deterministic for the same base/head/scope;
- material candidates fail fast when Brain learning, human documentation or activity-ledger evidence is missing;
- `mainEpoch` remains late-bound at terminal handoff so moving-main does not force speculative duplicate candidates;
- the compiler may consolidate derivation, but may never weaken exact-head, security, protected merge, production or provider/browser readback gates.

Canonical policy: `config/powerhouse-integration-bundle-v1.json`.
Compiler: `tools/delivery/integration-bundle-compiler.mjs`.
Regression: `tests/brain-integration-bundle-compiler-v1.test.mjs`.


## Delivery Pattern Memory

Fingerprint: `github|delivery-pattern-memory|historical-regression-routing|v1`.

Powerhouse MUST reuse proven regression evidence from canonical `brain/learning/*.json` when a new candidate touches the same enforcement surface.

Rules:
- Brain learning remains the only truth source; do not create a second CI-memory database;
- match current changed paths against prior learning enforcement paths;
- merge only repository test files into the Integration Bundle;
- bound historical additions to prevent fan-out growth;
- record matched learning fingerprints in the bundle for explainability;
- pattern memory may add evidence but never remove adaptive, security, exact-head, production or readback gates;
- unreadable learning records are skipped by Pattern Memory but remain subject to the existing semantic-learning/JSON guards.

Canonical implementation: `tools/delivery/delivery-pattern-memory.mjs`.
Regression: `tests/brain-delivery-pattern-memory-v1.test.mjs`.


## Delivery Dependency Graph

Fingerprint: `github|delivery-dependency-graph|hot-root-propagation|v1`.

Shared control-plane and manifest roots MUST propagate their downstream impact explicitly.

Rules:
- maintain dependency nodes in `config/powerhouse-adaptive-delivery-v1.json`;
- each node declares roots, a risk floor, downstream capabilities and named regressions;
- matching a node may only add tests/capabilities or raise risk;
- dependency propagation never lowers adaptive risk or removes security/production/readback evidence;
- prefer graph nodes over ad-hoc hot-file exceptions when a shared root affects multiple capabilities;
- keep roots narrow and explainable to avoid accidental CI fan-out.

Regression: `tests/brain-adaptive-delivery-engine-v1.test.mjs`.


## CI Telemetry Calibration

Fingerprint: `github|ci-calibration|telemetry-feedback-shadow|v1`.

Powerhouse CI Intelligence MUST translate recent CI telemetry into bounded calibration recommendations.

Rules:
- canonical inputs are queue p95, execution p95, workflow fan-out, failure rate and cancellation rate;
- calibration runs in `SHADOW_RECOMMENDATIONS` until a protected candidate explicitly changes configuration;
- recommendations may reduce waste, tighten impact routing or increase regression evidence;
- recommendations may never weaken Required, CodeQL, security, exact-head, production promotion or provider/browser readback;
- the CI Intelligence workflow remains read-only;
- repository mutation authority remains `PROTECTED_CANDIDATE_ONLY`;
- do not create a parallel optimizer state store: calibration is embedded in the canonical CI Intelligence artifact.

Canonical policy: `config/powerhouse-ci-calibration-v1.json`.
Engine: `tools/delivery/ci-calibration-engine.mjs`.
Regressions: `tests/brain-ci-calibration-engine-v1.test.mjs` and `tests/brain-ci-calibration-wiring-v1.test.mjs`.


## Autonomous CI tuning from orchestration waste

Fingerprint: `github|ci-autonomous-optimizer|fanout-skip-aware-tuning|v1`.

The daily autonomous engineering optimizer MUST tune from queue pressure, execution time, failure rate, workflow fan-out and skipped-job ratio.

- High fan-out or skip waste must bias toward more batching and less parallelism.
- Parallelism may increase only when queue, failure, fan-out and skip pressure are all low.
- Telemetry observations are not persistent tuning fields.
- Auto-tuning may never weaken Required, security, exact-SHA, protected merge or production-readback invariants.
- Every tuning change still lands only through a protected PR.


## Control-plane lane scoping

Fingerprint: `github|delivery-lane-scope|control-plane-no-runtime-fanout|v1`.

Known engineering control-plane files MUST be assigned to their owned delivery lane before generic shared-path expansion.

- autonomous engineering optimizer/config/tuning/test → automation;
- CI intelligence/calibration → backend;
- `docs/brain/component-registry.json` → governance-only/non-executable;
- skills remain backend-governed;
- a control-plane-only change MUST NOT activate portal or website/Netlify/browser lanes;
- if any real portal/website/runtime path is also changed, its normal lane remains mandatory;
- unknown shared executable surfaces remain fail-closed under the broad shared rule.

Canonical classifier: `tools/brain-delivery-system.mjs`.
Regression: `tests/brain-change-scoped-release-lanes.test.mjs`.


## Auxiliary workflow trigger ownership

Fingerprint: `github|auxiliary-workflow-trigger|generic-control-plane-decoupling|v1`.

Auxiliary GitHub workflows MUST trigger from owned domain inputs, not generic delivery policy/classifier roots.

- Delivery-policy/classifier changes are validated by canonical Required regressions.
- SEO growth intelligence must not trigger merely because the generic delivery policy changed.
- Fresh-device certification must not trigger merely because the generic delivery policy changed.
- Powerhouse Assurance must not trigger merely because the generic delivery classifier changed.
- A workflow's own definition remains a valid trigger and receives an explicit owned delivery lane.
- Domain-specific inputs remain mandatory triggers; this optimization removes unrelated fan-out only.


## Calibration → optimizer advisory handoff

Fingerprint: `github|ci-calibration|optimizer-advisory-handoff|v1`.

CI Calibration remains read-only and has no repository mutation authority. The Autonomous Engineering Optimizer may consume calibration only as advisory safety evidence.

- High-priority calibration may veto upward parallelism or speculation.
- Calibration may never directly set persistent tuning values.
- Downward/defensive tuning remains metric-derived and bounded to the existing tuning allowlist.
- Calibration observations remain non-persistent signals.
- Every persistent tuning change still requires the existing protected optimizer PR and all Required/security/exact-SHA/production gates.


## Janitor HTTP 422: bounded history is never negative lineage proof (2026-11-02)

Fingerprint: `github|janitor-terminal-lease|bounded-successor-history|http422-sigpipe|20261101-v1`. Canonical incident: #5320.

- A snapshot of the 100 most recently updated **closed** PRs can prove a merged successor only when that successor is present. Its absence cannot prove no older successor exists. Historical replay: closed PR #2225, merged superseding #2353 outside the snapshot.
- In existing repository Janitor, when a closed `TERMINAL_DELIVERY` PR has no active successor and the bounded closed sample lacks a merged successor, record `TERMINAL_LEASE_REOPEN_DEFERRED_HISTORY_UNPROVEN`; do not `PATCH state=open`. The canonical delivery owner alone resolves full lineage and exact ref, lease and branch evidence before considering a new authorized action.
- Materialize `jq` and `gh api --jq` producer output before a fallible `while` consumer under `set -euo pipefail`. For mutation failures include operation/ref/PR identity and sanitized provider status/body; never treat a secondary SIGPIPE as the primary defect.
- Preserve independent branches, queues, protection and required checks. Mark portaal run-local janitor `PARTIAL_FAILURE` until native repair-run and actual readback; do not collapse 133 sampled supervisor drift observations into 133 resolved defects or global green.
- Mandatory replay: `tests/brain-janitor-terminal-lease-422-20261101.test.mjs`. End-to-end only after protected exact-head merge and next existing Janitor job + readback; no parallel cron.


## Canonical Janitor agent: detect → prove → safe reconcile → log → learn (2026-11-02)

- Incident authority: existing issue #5320 and existing ONE BRAIN failure fingerprint `github|janitor-terminal-lease|bounded-successor-history|http422-sigpipe|20261101-v1`. Prevention upgrade fingerprint `github|janitor-agent|self-observation-positive-successor-proof|20261102-v1`.
- The **existing** hourly Powerhouse Repository Janitor, never a second job/scheduler/writer, performs a positive-only GitHub merged-PR search and direct readback for a closed `TERMINAL_DELIVERY` lease when the last-100-closed-PR list lacks an already merged successor. Require exact `Obligation-ID`, `Supersedes` predecessor number, merged flag, merged timestamp, closed state and a newer PR number. Example #2225 → verified merged #2353. A search miss, 403, partial index or missing branch never authorizes reopen, merge, deletion or success.
- Every Janitor cleanup/readback failure triggers `tools/delivery/janitor-incident-agent.mjs --observe` via `if: always()` and original `GITHUB_TOKEN`. The agent records exact run, attempt, SHA, failed step(s), typed status, owner and safe next action in the existing run artifact and original GitHub incident, with independent issue-comment readback. Replays use an immutable run-attempt marker; a failed issue writeback fails closed and cannot be reported as green.
- A successful incident comment, CI pass, verified historical successor or code deployment is **not** systemwide healing. Native same-run cleanup/readback, protected main, original Brain/Skill Projection and appropriate independent portaal/runtime readback must be proven separately. Keep 133 previously sampled drift *observations* unresolved until original per-obligation verification. Never invent Green, ignore broken pipes, mute errors, skip Required/CodeQL, weaken branch protection or write customer-side data.
- Each new recurrence has the same incident owner until root cause, safe patch/rollback, targeted historical regression, original protected merge, native next-run readback, learning and portal truth are confirmed. Do not create autonomous PRs that collide with active writers. Explicit human approval remains mandatory where provider/security policy requires it.
- CI safety replay: `tests/brain-janitor-agent-self-recovery-20261102.test.mjs` plus prior `tests/brain-janitor-terminal-lease-422-20261101.test.mjs`. Current execution remains the single existing hourly Janitor; no second scheduler, workflow or Supabase writer.

## 2026-11-02 — native GitHub run ID is not a PR number
- Incident #5320, exact native run #41508842023, original cleanup and independent readback **success**, but same-run incident observer **failure**: `JANITOR_AGENT_WRITEBACK_OR_SOURCE_FAILED:RUN_IDENTITY_INVALID`.
- Direct proven cause: agent reused PR number bound `numberOk(x)<1_000_000_000` to reject the real **11-digit GitHub Actions run ID** before writing its artifact and Brain occurrence. Do not confuse entity identifier types. New `runIdOk` allows positive safe integers; PR successor validation retains its own bound. Reuse the original hourly Janitor; no extra cron, permission relaxation, bypass or false green. 
- Same-lineage regression `tests/brain-janitor-agent-self-recovery-20261102.test.mjs` must replay run #41508842023 and reject invalid run IDs as well as run IDs misused as PR numbers. Fail-closed original issue/Brain occurrence proof remains mandatory on any actual cleanup/readback failure. Fingerprint `github|janitor-agent|github-run-id-over-billion-rejected-by-pr-validator|20261102-v1`. Only claim agent runtime green after protected merge, a fresh native Janitor and artifact/readback.
## 2026-11-02 — Original Janitor step-ID/name regression guard (P0)
Original BRAIN delivery run #41518702294 (backend job #125529347516) failed **five** Janitor regression tests, not the live cleanup: two tests in `tests/brain-janitor-bounded-cleanup.test.mjs` and three in `tests/brain-janitor-final-readback.test.mjs` searched the obsolete YAML text `- name: ...` and sliced the empty string because the ORIGINAL protected Janitor now has stable YAML `- id: janitor_cleanup_reconcile` and `- id: janitor_cleanup_readback` lines immediately before the names. This is a regression-test selector defect, NOT evidence that bounded provider-page scanning, live PR head checks, terminal-lease reopen safety or readback disappeared. Every Janitor/Brain/delivery agent must require a unique step-id anchor, exact expected display-name, non-empty bounded original step range and preserve every security invariant assertion. Do not change the actual workflow, token permissions, scheduler, cleanup/readback implementation or security gates to satisfy a stale text selector. Register once under fingerprint `github|brain-janitor|source-step-id-breaks-name-only-regression-fixture|20261102-v1`, append exact original job/run, preserve failure and test replay, and independently verify postmerge BRAIN plus unchanged native Janitor runtime after the next original execution. Learning `brain/learning/2026-11-02-janitor-step-id-regression-v1.json`; original #5320 belongs to the Janitor lineage. No false claim of fully green production.

## 2026-11-03 — bewijs van transitive opvolging voor 19 oude terminal PR's
- Native Janitor run `41546047078` registreerde 19 `HISTORY_UNPROVEN_DEFER` bij zeven verplichtingen. GitHub REST laat zeven gemergede eindopvolgers zien: #3981, #3994, #3980, #3947, #3974, #4007 en #3952. Directe `Supersedes`-controle dekte de tussenschakels niet. Sommige intermediates zijn nog open maar expliciet `RETIRED`.
- Gebruik uitsluitend de **bestaande** `tools/delivery/janitor-incident-agent.mjs`: zoek positieve gemergede tips en lees iedere `Supersedes`-schakel rechtstreeks terug bij GitHub. Eis exact gelijkblijvende `Obligation-ID`, strikt aflopende PR-nummers, gemergede/gesloten tip met `merged_at`, en gesloten tussenkandidaten of uitdrukkelijk `RETIRED` open tussenkandidaten. Een afwezige link, API 403, cyclus, verkeerd obligation, onbeschermde open tussenkandidaat of onvolledige index blijft **deferred**. Geef nooit toestemming om de oude PR automatisch te heropenen.
- Leg de volledige bewijsroute vast in bestaande `janitor-runtime-actions.json`, niet alleen het nummer van de eindopvolger. Klassificeer dit als herstel van *opvolgingsbewijs*, niet als nieuw bewezen productieresultaat. Reproduceer exact de 19 historische gevallen en negatieve tests via `tests/brain-janitor-transitive-19-20261103.test.mjs` (historical/shadow/canary).
- Definitieve sluiting uitsluitend na exact-head Required, CodeQL, volledige BRAIN, beschermde merge, nieuwe originele Janitor-run met **0** onverklaarde history-deferrals, artifact- en Brain/portaal-readback en ongewijzigde bescherming. Het aparte archive HTTP403-incident #5333 en provider-drift blijven afzonderlijke blockers. Geen tweede scheduler, writer, heropening, permissie-omzeiling of cosmetische groene status.

## 2026-11-03 — Janitor archive provider 403 is never green

Fingerprint `github|janitor-archive-sweep|tag-ref-create-403-masked-as-success|20261102-v1` (original issue #5333). The existing hourly Janitor `branch_archive_sweep` uses the original protected workflow; it does not own a new scheduler or writer. Before any archival cleanup re-read the exact branch SHA, open PRs, and existing tag, and require a successful native `POST refs/tags/archive/...` plus exact SHA tag readback before deleting a unique-work branch. On HTTP 403 `Resource not accessible by integration`, classify `PARTIAL_FAILURE / PROVIDER_PERMISSION_DENIED`, leave the unique branch unchanged, emit run/job SHA, phase, 403 and branch in immutable evidence, return nonzero job result and preserve `if: always()` artifact upload. A green sibling Janitor job cannot mask the failed archive job. Three consecutive archive denials trigger the existing circuit breaker. Never silently retry revoked authorization, use broad PAT or bypass protection; the original maintainer must prove proper GitHub token permission or accepted archive policy and rerun under its own protected native authority. Keep 19 legacy terminal-lease reopen deferrals without exact positive successor-history proof and the four zero-job cancel-409 GitHub provider records as separately open, owner-evidenced cases. No fabricated zero drift, full green, deletion, production merge, or customer ROI. Regression: `tests/brain-branch-archive-sweep.test.mjs`; source learning `brain/learning/2026-11-03-janitor-archive-403-truth-v1.json`.

## 2026-11-03 — Janitor installation quota: circuit break and no silent failure

Original native GitHub run #41595648620 / archive job #125784745984 (incident #5341) showed three distinct tag-write permission 403s (issue #5333) followed by **installation API rate limit exceeded** during a branch commit lookup. Never conflate quota with tag-write authorization. The original archive process must stop **all** provider reads when the three-tag-failure circuit opens, not merely stop archiving; rotate at most 60 branch probes per original run to stay within the provider's shared budget, keep the scope explicitly `BOUNDED_WINDOW_VERIFIED_NOT_FULL_SWEEP` when incomplete, and log a typed, redacted `PROVIDER_RATE_LIMIT_EXCEEDED` event with native job/run, action phase, SHA, incident link and `if: always()` artifact. Wrap inventory pagination and pre-verdict commit/compare reads as well; no uncaught/error-without-incident exception. Keep unique branches intact until exact SHA archivetag readback. Never blind-retry quota, broaden token scopes, hide job failure, spin second scheduler, or infer all 19 PRs/4 ghosts/25 drift issues are fixed from this one code change. Original owner must validate next scheduled run, actual rate remaining, regression, BRAIN and portal readback before `PROVEN`. Source `tools/ci/branch-archive-sweep.mjs`, replay `tests/brain-branch-archive-sweep.test.mjs`, learning `brain/learning/2026-11-03-janitor-archive-rate-limit-guard-v1.json`.

## 2026-11-03 — original archive worker must report errors to ONE BRAIN
- Failed native `branch_archive_sweep` jobs, HTTP403 `PARTIAL_FAILURE` reports and missing/malformed source artifacts **must not** disappear after status/error annotation. The existing original Janitor owner adds `tools/delivery/janitor-incident-agent.mjs --observe-archive` as an `if:always()` evidence step **within the same original archive job**, after source sweep and before artifact upload. No extra cron, scheduler, owner or parallel registry.
- Require native source run/attempt/SHA and exact `janitor-branch-archive-sweep-v2` artifact identity; separate `ARCHIVE_PROVIDER_FAILURE`, `ARCHIVE_STEP_FAILURE` and `ARCHIVE_EVIDENCE_MISSING`. One idempotent GitHub incident #5333 comment with provider readback + canonical `brain_observe_failure` + exact `brain_failure_occurrences` readback. If either write/read fails, preserve `INCIDENT_OPEN` and fail original observer instead of cosmetic green.
- The source archive worker retains its previous three-strike breaker, nonzero exit on provider errors and **never deletes unique branch commits unless the archive tag was successfully created and independently read back**. A permission-denied `POST /git/refs` requires proper original-provider authorization diagnosis and approved resolution; no broad PAT/token, protection bypass or manual proof fabrication.
- Prevention is measured at original natural-run level: provider failed=0 **or** precisely registered/open/audited blocker, source/incident/Brain/portaal agreement, repeat run, affected regression and skill consumption. Unknown authorizations or uninstrumented agent routes remain explicitly `UNKNOWN`, not zero. Historical/shadow/canary: `tests/brain-janitor-archive-incident-readback-20261103.test.mjs`.

- **Provider-quota inheritance (2026-11-03):** native run #41595648620 proved that the old 3-strike tag-write circuit breaker kept doing unrelated per-branch calls and later hit GitHub installation API limits. The canonical original sweep rotates at most 60 branch probes per run and halts all remaining provider reads when the three-strike breaker opens, emits `JANITOR_ARCHIVE_CIRCUIT_BREAKER_OPEN`, preserves the original bounded window and inventory status, leaves unique work untouched and fails nonzero. No unlimited retries, no second scheduler, no 403/PAT bypass; regressions inspect both original source and archive incident observer. Admission API rate-limit #41597193093 must be treated as a separate fail-closed external read barrier.

- **Dual-report liveness:** GitHub issue API-rate-limit HTTP403 must not prevent the existing ONE BRAIN `brain_observe_failure` writeback, and a Brain RPC503 must not prevent the GitHub incident writeback. The ORIGINAL Janitor archive observer uses independent settled attempts, records both readback receipts or typed failures, and fails the same source job on any partial outcome; no parallel scheduler or alternate registry. Regression proves both outage directions.

## 2026-11-03 — archive BRAIN test must not weaken incident evidence

Original BRAIN backend verification on run #41599748028 for merged PR #5342 failed one stale test (index 465) because `tests/brain-branch-archive-sweep.test.mjs` required `if-no-files-found: warn`, while the *correct* original Janitor archive observer now requires `if-no-files-found: error`. Permanent guard: safety regressions must assert the stricter native production contract, including `if: always()` original incident + ONE BRAIN observer and exact evidence readback. Do not change production from `error` back to `warn`, disable BRAIN, bypass CodeQL, or infer all-green from successful PR Required checks. Machine fingerprint `github|brain-janitor|archive-artifact-warning-fixture-stale-after-failclosed|20261103-v1`; original learning `brain/learning/2026-11-03-archive-evidence-test-drift-v1.json`. Close only after protected merge, new original full BRAIN and terminal readback, plus independently evidenced provider/portal production status. Incident #5333 and installation API quota #5341 remain separate open provider root causes until independently fixed.

## 2026-11-03 — Janitor archive permission 403: total-denial budget (not consecutive)

- The original native postmerge Janitor run `41599769122` proved 6 `POST /git/refs` HTTP403 failures despite a purported three-strike guard: successful **readback of existing tags** reset `consecutiveArchiveFailures`. This is a circuit design defect, not external permission repair.
- Maintain an **in-run monotonic total of native CREATE_ARCHIVE_TAG HTTP403 permission denials**. A successful existing-tag readback, successful safe branch deletion or a non-tag action MUST NOT reset the total. Stop further provider API operations immediately after the third denied tag create in the same original job. Preserve typed per-branch denial events and `archive_tag_denials`/`archive_circuit_open` in the original archive report; never delete a unique-work branch without exact tag SHA readback.
- Regression must replay `deny → verified existing tag → deny → verified existing tag → deny` and prove the circuit opens after exactly three denials. Update both original Brain branch archive and archive/incident observer tests together. The original hourly Janitor, ONE BRAIN failure fingerprint, issue #5333, source artifact and direct readback remain the only operational route: no duplicate scheduler, fabricated clean job, skipped Required/CodeQL, PAT fallback or rights escalation.
- A provider HTTP403 remains OPEN even when the three-denial budget functions; GitHub integration authorization still requires independent provider proof. Brain and GitHub incident can be green for reporting while archive *operation* stays red. Portaal is UNKNOWN until the authorized customer-safe projection and browser readback are verified. Subsequent original production runs must verify cumulative denial count and no fourth denied create.

## 2026-11-03 — preserve native Janitor 403 reason in ONE BRAIN

- Native original run `41603524034` (SHA `029c75ec42653d78648bd82fbcb6b4723c6d35f9`) emitted three typed `CREATE_ARCHIVE_TAG` HTTP403 `PROVIDER_PERMISSION_DENIED` entries. Its original ONE BRAIN incident stored `archive_reason=UNKNOWN_OR_OTHER` because the observer previously inspected only quota signals.
- Permanent rule: `ONE_BRAIN_ARCHIVE_REASON_MUST_MATCH_VERIFIED_SOURCE_ACTION_OR_REMAIN_UNKNOWN`. In the ORIGINAL Janitor `--observe-archive` path, only a structured same-run-ID/same-source-SHA action, exact HTTP403 tag-create operation and `branch_deleted=false` can be promoted to `PROVIDER_PERMISSION_DENIED`. Reject stale, mismatched or malformed actions; preserve `UNKNOWN_OR_OTHER` on missing proof and maintain rate-limit classification separately.
- Replay `tests/brain-janitor-archive-incident-readback-20261103.test.mjs` under historical/shadow/canary and protected Required, CodeQL and BRAIN before merge. Independent original provider + ONE BRAIN readback is required. Provider permission in #5333 and four ghost queues in #4655 remain OPEN; do not convert the truthful failed Janitor job to success or create another scheduler, token or owner.

## 2026-11-04 — First Time Right / pre-build proof, NOT cosmetic green

Every original agent before a material build/AI/provider action: read current Brain lineage and historical failure fingerprints, validate owner/lease, fresh factual source, acceptance criteria, dependency schema, authorization/privacy/security, provider quotas/costs, idempotence, repeat/duplicate avoidance, regression tests, rollback and independent measurable customer outcome. Missing a hard prerequisite fails CLOSED before spending or creating a side effect. Use the EXISTING trusted admission, not another orchestrator. Phase 1 must protect-merge the pure source checker, exact regression, incident learning and agent/skill; Phase 2 must wire it from trusted main SHA into original `.github/workflows/powerhouse-delivery-hygiene.yml`. Same writer/PR and fingerprint for repairs, never fake green or skip human OAuth/content approval. Record cause, owner, fix, regression, prevention and natural provider readback. Refer to `tests/brain-first-time-right-prebuild-v1.test.mjs` and `brain/learning/2026-11-04-first-time-right-prebuild-v1.json`. Known risks: v601 duplicate TypeScript binding HTTP503 and an unbalanced PL/pgSQL function migration. New unforeseen errors remain possible; the original learning loop must catch and repair them.

## 2026-11-04 — native trusted-main admission wiring (First Time Right stage 2)

The ORIGINAL `.github/workflows/powerhouse-delivery-hygiene.yml` must load `tools/delivery/first-time-right-prebuild-gate.mjs` from the exact protected `currentMainSha`, NEVER from the candidate PR. It must run before original writer lease and high-cost Required lanes; parse changed original TS/JS and SQL sources without running their code and require same-PR regression. The original admission artifact must preserve the FTR failure fingerprint, accountable writer, root cause, source-path, prevention and terminal provider readback obligations. New problems and their regressed recurrence must be written back through existing ONE BRAIN incident ingester, not claimed closed from compilation. The original Required workflow already calls this reusable hygiene before preflight. Regression `tests/brain-first-time-right-admission-wiring-v1.test.mjs`; learning `brain/learning/2026-11-04-first-time-right-native-admission-stage2-v1.json`. No other scheduler, workflow or publisher is authorized.

## 2026-11-04 — genuinely live First Time Right admission, original negative/positive canary PROVEN

The original protected admission is now **independently proven live** in GitHub, not merely merged. Stage 1 #5392 merged `17959aed661eeea0d44b6aa45f441be1e0ba68a4`; Stage 2 #5393 merged `feb1635b374ed93a5fdacdc498eeefc8b596eb26`. The native **negative** run 41797450956 / hygiene job 126464797844 rejected the real historical duplicate source binding at HEAD `4486b8a` with `FIRST_TIME_RIGHT_PREBUILD_BLOCKED:MODULE_SYNTAX_REJECTED` and root `Identifier 'revisionInput' has already been declared`. It recorded owner, original source path, stable `powerhouse|prebuild|module_syntax_rejected` fingerprint, prevention, regression and provider-side-effect prohibition. The **same PR #5397**, after repairing that source only, HEAD `c81fde8` passed native hygiene job 126465189368/run 41797567508 with `FIRST_TIME_RIGHT_PREBUILD_READY`, `ADMITTED`, `CANONICAL_INTEGRATION_CLOSURE_COMPLETE`. Test-only PR #5397 was CLOSED WITHOUT MERGE; no invalid/temporary tool was shipped.

Actual canonical ONE BRAIN persistence is independently read back: `public.brain_failure_occurrences` has precisely one original `brain_observe_failure` entry for the canary fingerprint, `is_synthetic=true`, `terminal_status=CANARY_PASS_NEGATIVE_AND_POSITIVE_VERIFIED`, original GitHub run/HEAD and cause/effect evidence. See original issue #4198 comment 6625978999 and `brain/learning/2026-11-04-first-time-right-native-admission-stage2-v1.json`. **This canary registration was explicitly invoked, not automatically bridged from GitHub.** Do not claim every future GitHub failure automatically reaches Supabase; auto-ingestion remains independently unproven. Do not claim zero future incidents or all Powerhouse/commercial channels green. Preserve original event owner, exclusive writer, human approvals, Mira identity, readback/ROI and duplicate protections.


## 4 november 2026 — First Time Right incident- en afsluitlevenscyclus (verplicht)

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1
Alle oorspronkelijke ONE BRAIN, Powerhouse, Heartbeat, Portal-, security-, content- en engineeringagents passen vóór iedere materiële bouw- of provideractie dezelfde toets toe: oorspronkelijke exclusieve owner/lease, klantwaarde en acceptatiecriteria, exact herleidbare verse bron, historisch incidentfingerprint, data- en afhankelijkheidscontract, toestemming/privacy/security/credential-grens, quota/kosten, idempotentie en anti-duplicaat, herstel/rollback, test en onafhankelijke resultaatmeting. Ontbrekende **harde** voorwaarde = `BLOCKED_BEFORE_BUILD`, originele owner registreert één deduplicated verplichting; geen tweede scheduler, writer of bypass.

Iedere fout, afkeuring, near miss, test-only canary, incident en onbewezen resultaat: bronrun + datum + SHA, stabiele fingerprint, tenant/scope (geen secrets of persoonsgegevens), categorie en ernst, origineel eigenaar/agent/skillversie, exacte bron en oorzaak of UNKNOWN, corrigerende maatregel, preventieregel, regressietest, beveiligde release, originele natuurlijke uitvoering, onafhankelijk provider-/klantresultaat, herhalingscontrole en eventuele menselijke autorisatie. Ingest via de **bestaande** `public.brain_observe_failure` wanneer bevoegd, en verifieer `public.brain_failure_occurrences` onafhankelijk; oorspronkelijke GitHub-incident #4198 is het menselijke changelog. Is de writer niet beschikbaar? Hou `INCIDENT_LOG_WRITEBACK_UNVERIFIED` zichtbaar en escaleer naar dezelfde owner; een GitHub-artifact alleen is geen volledig ONE BRAIN-ingestbewijs.

Statusdiscipline: `OBSERVED` → `REGISTERED` → `ROOT_CAUSE_VERIFIED` → `FIX_TESTED` → `PROTECTED_RELEASED` → `PRODUCTION_READBACK` → `PROVIDER_OR_CUSTOMER_OUTCOME_PROVEN` → `LEARNING_WRITTEN` → `RECURRENCE_WATCHED`. Geen `RESOLVED`/groen zonder alle toepasselijke bewijzen; `UNKNOWN`, ontbrekend bewijs, verlopen bron of verlopen rechten blijven OPEN. Type `CONTROLLED_FTR_CANARY` is synthetisch en telt nooit als echte productiestoring of als omzet/publicatie. De geverifieerde native negatieve/positieve FTR-runs #41797450956 en #41797567508 en één canonieke synthetic occurrence zijn bewezen; automatische *toekomstige* GitHub→Brain-doorgifte is **NOT_YET_INDEPENDENTLY_PROVEN** en mag niet als groen worden gepresenteerd. Zie bestaande `brain/policies/powerhouse-incident-register-and-self-fix-v1.json`, test `tests/brain-first-time-right-agent-incident-lifecycle-20261104.test.mjs`, origineel incident https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198.

## Native GitHub Actions failures: automatic ONE BRAIN coverage (2026-11-04)

- The original hourly Repository Janitor must capture real **completed failing GitHub Actions run attempts** by stable provider run ID + attempt and preserve workflow ID, conclusion and immutable head SHA; never substitute a synthetic canary for natural source evidence.
- Use the single canonical `public.brain_observe_failure` RPC and require independent `brain_failure_occurrences` exact occurrence, fingerprint and hash readback. Existing occurrences are idempotent; conflicting hashes are incidents.
- Source-list failure, 48-hour window gaps, bounded pagination truncation, missing credential, RPC error and readback mismatch are `SOURCE_COVERAGE_UNVERIFIED`, not zero failures or success. Do not classify intentional cancellations as production bugs.
- The original owner triages cause with exact native job logs, performs only protected source repair, adds regression, measures a natural recurrence and updates ONE BRAIN / portal; an OBSERVED row cannot be called PROVEN.
- Release evidence: `brain/learning/2026-11-04-github-actions-native-failure-observer-v1.json` and `tests/brain-github-actions-failure-observer-20261104.test.mjs`. No second scheduler, token rights, incident DB, social publisher, fake readback or global green.

- PR metadata for admission (5 Nov 2026): the PR body must carry `Parent-Issue`, `Obligation-ID`, `Delivery-Lane` (backend, automation, portal or website), `Candidate-Type` (implementation or recovery), `Base-SHA` (merge base with main), `Scope-Budget` (number of changed files) and `Change-Scope` (the file list); missing Delivery-Lane, Candidate-Type or Base-SHA fails `hygiene / admission` with `PR_MACHINE_METADATA_INVALID`. Editing the body does not restart the run; re-run the failed jobs once. A migration that is not yet applied on the provider goes into `supabase/migrations-pending/`, never into `supabase/migrations/` or the lock; after the provider applied it, rename the file to the observed provider version; the PR gate (`protected-supabase-pr-migration-tests`) forbids a lock change in the same PR, so append the lock row in a separate follow-up PR after the merge. A `curl: (22) 500` on the GitHub check-runs API inside `supabase_preview` is a platform flake, not a code failure: confirm it with a manual request and re-run once the API is stable.

## 20 november 2026 — Playwright productie-readback: timeoutoptie, nested visibility en brongebonden diagnose

Het bestaande `Production Release Readback` job 136604127596 in run https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/44826573338 verifieerde de beschermde exacte live release `c4dbf300b6b184e94f1f77ab6539a41dc3a0235c`, Netlify `6b00c520879fb38200edd113`, productie-HTTP manifest en authentieke portal cross-tenant proof, maar faalde daarna bij `Verify affected production routes` met `page.waitForFunction: Timeout 30000ms exceeded` op `tools/site-shell/verify-targeted-website-routes.mjs:90`. Dit is **geen** toestemming om browsergates uit te zetten of een code-/businessinnovatie groen te maken.

Preventie in de **bestaande** `tools/site-shell/verify-targeted-website-routes.mjs`: Playwright heeft signatuur `waitForFunction(predicate, arg, options)`; de oude tweede parameter `{timeout:10_000}` werd als *arg* gezien, waardoor feitelijk het standaardbudget van 30 seconden gold. Gebruik expliciet `undefined,{timeout:10_000}` en de bestaande maximaal drie verse pagina-probes. De zichtbare pagina-toets vereist nog steeds werkelijke `body.innerText` plus minimaal één zichtbaar element met niet-nul afmetingen, maar accepteert ook een **zichtbaar tekstdragend afstammelingselement** wanneer een appwrapper `display:contents` of een nulbox heeft. HTML zonder zichtbaar element, verborgen/doorzichtige tekst, route-/canonical-fout, HTTP-fout, hard asset failure, onjuiste tenant of onbewezen deploy blijft rood. Meld na elke fout alleen de **openbare route en viewportbreedte**, foutklasse en poging, zonder tokens of klantdata. Geen tweede workflow, nieuw testkader, publisher of ruimere privileges.

De bestaande originele agent moet deze fout als `PRODUCTION_ROUTE_VISIBLE_READINESS_TIMEOUT` onder zijn huidige learning/incidentlijn vastleggen; pas na protected CI, productie-readback op werkelijke main, onafhankelijke provider-GET en originele ONE BRAIN/Heartbeat-effectmeting is die specifieke herstelactie technisch en zakelijk af te sluiten. Positief/negatief en canary-replay: `tests/brain-production-route-visible-nested-readiness-20261120.test.mjs`; oorspronkelijke P0 https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198.

## 20 november 2026 — Canonical Brand Shell: Netlify-beheerbron en productieverschil

De oorspronkelijke browseragent is in protected PR #6085 gerepareerd (Playwright `waitForFunction(predicate,undefined,{timeout})` en echte nested zichtbaarheid). De merge `92d63c8891132edaebc78dcb0cf01be1c66c0f96` veranderde alleen besturings-/testartefacten; Netlify gaf bij deploy `6b00cac76de18dc69d633a32` `Canceled build due to no content change`, terwijl de actieve productie op eerdere runtime-SHA bleef. De **bestaande** `.github/workflows/canonical-brand-shell-live-readback.yml` beschouwde `.agents/**` en `tools/site-shell/verify-targeted-website-routes.mjs` ten onrechte als website-runtime, omdat haar *eigen* governance-allowlist afweek van `tools/delivery/netlify-deployment-applicability.mjs`. Het originele browserherstel was wel beschermd gemerged en handmatige live-browserreadback was gestart, maar de canonieke shellgate kon onterecht op een nieuw deploy-SHA wachten.

Verplichte preventie: importeer in de oorspronkelijke shellworkflow de **enige** Netlify-classifier-export `NETLIFY_GOVERNANCE_EXACT`, `NETLIFY_GOVERNANCE_PREFIXES` én de hogere prioriteit `NETLIFY_BUILD_RUNTIME_EXACT`. Accepteer alleen een oudere al onafhankelijk gepubliceerde productiecommit als deze een geverifieerde Git-voorouder is en *alle* nieuwe commits exclusief governancebestanden betreffen. Zelfs één `portal-v2/**`, `site/**`, `netlify/functions/**` of `tools/ci/netlify-build-entry.mjs` houdt de exacte nieuwe Netlify-deploymentplicht intact. In beide takken blijven natuurlijke publieke routes, canonical SHA, SEO order contract, growth-event HTTP405 en zichtbare browser/visual regressie verplicht; test-only broncode mag nooit als nieuwe live websiteversie worden geteld.

Vastgelegd: realiteitsbron oorspronkelijke run https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/44829960523; provider-deploy https://app.netlify.com/projects/bedrijfsgeheugen/deploys/6b00cac76de18dc69d633a32; centrale regressie `tests/brain-brand-shell-governance-supersession-20261120.test.mjs`; originele incident #4198. Geen nieuw schema, scheduler, sitekopie, token, force-merge, ontbrekende consent of fictief businessresultaat. Bewijs van `PROTECTED_MERGED` en `PRODUCTION_READBACK` pas na werkelijk groene respectievelijke gates; van 14 OPEN innovaties blijft 0 causale uitkomst bewezen zolang Heartbeat dat niet onafhankelijk aantoont.

## 2026-11-21 — oorspronkelijke release-readback, live Portal V2 en zichtbare CLS-bewijslast

Bronincident: de natuurlijke productie-readback https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/44833465589 faalde op `/portal-v2/` in echte browser op beide viewports, terwijl Netlify exact deploy READY `6b00d10471129b09a539b30f`, de signed geïsoleerde Portal-autorisatie en connector-contract onafhankelijk PROVEN waren. De eerdere natuurlijke Canonical Brand Shell-readback https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/44831421618 verifieerde 291/291 openbare routes bij 3 viewports (873 checks), maar faalde daarna terecht op `/due-diligence phone initial: cls`, met de originele drempel 0,10.

Agentpreventie: wacht voor `/portal-v2/` op een echt door originele `app.js` gemonteerde router/controls-marker, beëindigde `v2-hydrating` en afwezigheid van de zichtbare foutfallback. Meer wachttijd mag slechts begrensd en met een echte positieve app-marker; geen HTTP200/pseudo-element/error-HTML als vervangend UI-bewijs. Observeer op timeout alleen de publieke bootstate, anonieme fouttellingen en een niet-gevoelige route. Voor CLS: log de originele `PerformanceObserver`-entries met selectors, geometrie, viewport en de echte grens; wijzig `clsMax` nooit om de job groen te maken. Repareer pas de bewezen verschuivende site-elementen via een brongebonden patch en eigen regressie, daarna beschermde merge, provider deploy en zowel sitewide als visuele live-replay. De all-page scan en het visuele regressiecontract blijven afzonderlijke vereiste gates.

Technische bundel: `portal-v2/portal-boot-watchdog.js`, `portal-v2/app.js`, `tools/site-shell/verify-targeted-website-routes.mjs`, `tools/site-shell/ui-visual-regression/browser-check.mjs`, `tests/brain-portal-live-boot-recovery-20261121.test.mjs`. Eén oorspronkelijke engineering-/ONE BRAIN-writer, geen parallelle cron, geen nieuwe Netlify-site, geen claims over 14 nog OPEN innovaties of onmeetbare bedrijfswaarde.

## 2026-11-21 — originele releasecorrectie: beschermde Brain/Platform-bron versus publieke portaalmodule

Root cause is nu extern onafhankelijk bewezen: originele Netlify host 404 voor exacte private modulepaden die door de V2-portaalmodulegrafiek werden geïmporteerd. De bestaande beveiligde `_redirects` regels `/brain/* /404.html 404!` en `/platform/* /404.html 404!` zijn correct en mogen nooit voor een browserfix uitgezet worden. De originele code is bron van waarheid; gebruik `tools/ci/build-portal-public-runtime.mjs` als één fail-closed buildtransformatie om **alleen zeven pure, expliciet geauditde** machine-rekenmodulen onder `/portal-v2/browser-runtime/` te publiceren, intern browser-specifiers in gebuilde artefacten te herschrijven, en elke andere server-/private/transitive import of symlink te weigeren. Geen duplicaat van source control of copy/paste van source files; geen private serverbundels, tokens of nieuwe provider.

Zelfde originele `netlify-build-entry.mjs`-fase én originele `verify-targeted-website-routes.mjs` eisen live `manifest.json`, exacte zeven SHA256 bronhashes en werkelijke HTTP 200-modulebytes; daarna moet de portaalapp echt `bgPortalAppBoot=ready` zetten en de loader/foutmelding verwijderen. 404, demo, error panel of alleen API HTTP200 blijven rood; beschermde Required/CodeQL, Netlify exact-SHA, originele Portal/browser, aparte sitewide CLS (0,1) en Heartbeat vormen de verplichte eindcontrole. Incidentbron: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/44839827784, Netlify 404 tijdvak 2026-11-20 23:53–23:56 UTC. Behoud de bestaande originele incident-lineage #4198 en de twee vorige failure records; doe na protected merge nieuwe onafhankelijke provider readback.

## 21 november 2026 — Originele Portal V2: verborgen achtste module-import HTTP404

Na beschermd #6093 werden zeven pure Brain/Platform-calculators veilig gepubliceerd; originele Netlify `_redirects` blokkeert noodzakelijk `/tools/*`, `/brain/*` en `/platform/*` met `404!`. De daaropvolgende werkelijke productie-readback https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/44906714441 faalde voor `/portal-v2/` op zowel 390 als 1440 px, hoewel Netlify exact-SHA READY, 2-tenant authenticated proof HTTP200 en connector-readiness aantoonbaar groen waren. Netlify edge-logs van 21 november 13:08–13:11 UTC bewezen zeven HTTP404's op `/tools/netlify/release-status.mjs`: `portal-v2/modules/powerhouse-observability.js` importeerde `deriveReleaseStatus` rechtstreeks uit `../../tools/netlify/release-status.mjs`, waardoor de complete ESM-boot uitbleef. Het originele boot-watchdog toonde terecht fout en de productietest bleef terecht RED.

Verplichte herstel- en preventieregel: voeg alleen de aantoonbaar pure bestaande classifier `tools/netlify/release-status.mjs` toe als **achtste** expliciete bron in `tools/ci/build-portal-public-runtime.mjs`; kopieer onveranderd op de originele Netlify-build naar `/portal-v2/browser-runtime/tools/netlify/release-status.mjs`, behoud de canonieke import in broncode voor de bestaande Node-regressies en herschrijf uitsluitend in de gegenereerde browserbundle naar de veilige portaalroute, controleer alle acht SHA256's tegen de originele bronnen én valideer de echte appboot. Iedere andere private `tools/`, `brain/`, `platform/` bronimport moet fail-closed worden geweigerd; private 404's blijven exact van kracht. Geen dubbele classifierbron, niet stil een netwerkfout wegfilteren, geen los portaal, nieuwe scheduler/agent, permissieomzeiling of nep-Customer ACK.

De originele test `tests/brain-portal-safe-browser-module-vendor-20261121.test.mjs` bevat replay van deze werkelijk ontbrekende classifier, hash-/manifest-proof en negatieve interne tools-import; compiler-learning `brain/learning/2026-11-21-portal-release-status-public-browser-whitelist-v1.json`. Incident #4198. Alleen beschermd gemergede code, onafhankelijk Netlify productie READY en daadwerkelijke beide viewports met `data-bg-portal-app-boot=ready` mogen als HERSTEL bewezen gelden. De 14 bestaande innovatieverplichtingen blijven OPEN totdat Heartbeat bedrijfsuitkomsten onafhankelijk aantoont.



## Bounded original BRAIN provider-history retry — 2026-11-24

- On interrupted GitHub paginated JSON reads or transient incomplete/invalid history, the original terminal owner retries at most three complete read-only requests, each bounded to 30 seconds, with 2/4-second backoff. This applies to both the original dispatch guard and final exact-head gate. Never dispatch from partial or untrusted history; cap, invalid identity and invalid cutoff remain immediate fail-closed. Reuse existing exact verification; no extra writer or scheduler. Retain the historical error, require full original history and successful source-bound exact BRAIN before LIVE_BEWEZEN.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.
