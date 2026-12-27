---
name: powerhouse-delivery-concurrency
description: Use for GitHub delivery when multiple chats, agents, workflows or writers can move main concurrently or race at protected merge.
---

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1

# Powerhouse Delivery Concurrency

Fingerprint: `delivery|merge-epoch|optimistic-cas|v1`.

## 17 november 2026 — bewaak iedere GitHub-runpoging, óók na succesvolle herstart

Incident `github|janitor|rerun-history-failure-disappears-after-green|20261117-v1`, oorspronkelijke P0 https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198.

Een `workflow_run` kan meerdere `run_attempt`-versies hebben. De gewone GitHub-workflowlijst bevat de actuele poging: een mislukte poging 1 kan uit die projectie verdwijnen zodra poging 2 slaagt. **Dat is geen verdwenen incident.** De bestaande Repository Janitor (zelfde `cron: 17 * * * *`, geen tweede monitor) moet bij iedere volledig uitgelezen workflow-run met `run_attempt > 1` ook de afzonderlijke door GitHub bewaarde oorspronkelijke pogingen via het native `/actions/runs/{run_id}/attempts/{number}` ophalen. Registreer elke werkelijk mislukte oude poging met dezelfde ongewijzigde provider-run-ID + pogingnummer + classificatie + bronhash in `public.brain_observe_failure`. Reageer niet op synthetische of succesvol afgeronde pogingen alsof ze fouten zijn.

Een ontbrekende poging, afwijkende oorspronkelijke workflow-ID of source SHA, onvolledige bron of overschreden **beperkte** aanvraagcapaciteit veroorzaakt `SOURCE_COVERAGE_UNVERIFIED` en een bewijsbaar partial checkpoint; niets vals sluiten. De bestaande Janitor schrijft alleen volledig gecontroleerde vensters, met native Supabase read-after-write en idempotency; hij begint nooit een tweede job of verzendt nooit extra berichten. Een handmatig bevestigd incident met exact dezelfde evidence-hash telt als `ALREADY_VERIFIED`; een andere hash is een conflict dat eerst door de oorspronkelijke eigenaar moet worden herleid.

**Herstel betekent meer dan opnieuw een groene CI-run:** originele eigenaar, bronoorzaak, regressie, versie van deze skill, beschermd herstelrelease-SHA, exact herstelde workflow-run, en op een volgende natuurlijke oorspronkelijke Janitor-run een independently confirmed ONE BRAIN occurrence voor oude en nieuwe fouten. Houd originele incidenten open zonder bewijs. Gerichte regressies: `tests/brain-github-actions-rerun-attempt-history-20261117.test.mjs`, `tests/brain-github-actions-observer-durable-window-20261117.test.mjs`, `tests/brain-github-actions-failure-observer-20261104.test.mjs`.

## Goal

Keep development parallel, but make terminal landing deterministic. Main may move at any time. A green gate on an older main epoch is never enough by itself to authorize a protected merge.

## Mandatory protocol

1. Work in parallel while scopes do not conflict.
2. Before terminal merge, acquire one short-lived landing lease bound to:
   - obligation;
   - exact candidate head SHA;
   - exact current main SHA.
3. Re-read current main immediately before merge.
4. Require candidate head = tested head.
5. Require `behind_by = 0` for the landing candidate.
6. Require GitHub to report no merge conflict.
7. Require the landing lease to still match the same candidate head and main SHA.
8. If main moved after the gate, do not merge. Reconcile onto current main, preserve the full current-main union, rerun the required exact-head gates, then reacquire the landing lease.
9. Protected merge must use expected-head/CAS semantics. A failed CAS or conflict is recovery input, never a terminal failure.
10. After merge, continue through production readback, outcome evidence, learning writeback and skill projection.

## Parallel-agent rules

- One active executable candidate per obligation.
- Duplicate same-obligation PRs are superseded/closed; they never race independently.
- Integration is serialized only for the short terminal landing window, not for development.
- Non-overlapping agents keep working while another candidate owns the landing lease.
- Overlap is determined from changed paths, contracts, dependencies and mutable external resources.
- Main drift without terminal intent is informational; main drift during landing invalidates the landing proof.
- Never keep a stale green result authoritative after the main epoch changed.

## Prediction and prevention signals

Treat these as leading indicators before a conflict occurs:

- rising `behind_by`;
- more than one TERMINAL_DELIVERY candidate;
- duplicate Obligation-ID across open PRs;
- merge-base older than the gate main SHA;
- main moving during Required/BRAIN execution;
- repeated rebase/retest cycles for the same obligation;
- changed-path or contract overlap between terminal candidates.

When these signals appear, Powerhouse should prioritize the candidate closest to terminal completion, defer duplicate same-obligation writers, and serialize only the landing boundary.

## Incident rule

PR #2074 on 2026-09-18 is the reference incident: exact-head gates became green, main moved, and the candidate became 10 commits behind with a real merge conflict. The prevention rule is not “retry merge”; it is “green must be bound to a current main epoch plus a landing lease before protected merge.”


## User-facing terminal-state rule

Delivery ownership does not end when CI is queued/running, auto-merge is armed, branch protection is waiting, the merge is pending, deployment is pending, or production readback is pending. Those states are recoverable execution states inside the same canonical lineage.

The executing/recovering node must continue or resume until one of these is evidenced: `LIVE_BEWEZEN`, `ROLLED_BACK_GREEN`, or `BLOCKED_HARD_BOUNDARY`. Intermediate progress may be reported, but it may not transfer responsibility back to the user or require a “continue” prompt.

Canonical fingerprint: `delivery|no-pending-final-output|v1`.
Canonical authority: `brain/policies/powerhouse-agent-continuity-v1.json`.


## Borging closure invariant

Borging is not post-processing. When a delivery creates a canonical learning/prevention rule, the same lineage owns its durable writeback into the relevant documentation and skills and must prove that writeback on current main before terminal completion. A merged implementation with stale learning/skill surfaces is non-terminal.

Fingerprint: `delivery|borging-closure|material-writeback|v1`.

## Canonical connector/toolchain authority

Before choosing an external execution route, apply `powerhouse|toolchain-authority|composio-no-make|v1` from `.agents/skills/powerhouse-toolchain-authority/SKILL.md`.

Make is retired and forbidden as execution, orchestration, fallback or recovery. Use the canonical active stack instead: Composio where orchestration is needed; GitHub, Netlify, Notion, Supabase, Tavily, Buffer, DataForSEO, OpenArt, Placid, Google Search and Google Analytics for their specialist capabilities. Historical Make references are provenance only and must never reactivate authority.


## GitHub delivery state machine v1

Fingerprint: `github|delivery-state-machine|parallel-build-serialized-landing|v1`.

GitHub is an executable delivery state machine, not a chat archive, parking lot or second learning database.

- Every product PR carries exactly one `Obligation-ID`, `Delivery-Lane`, `Candidate-Type` and `Base-SHA`; `Supersedes` is absent/none or exactly one direct predecessor.
- Candidate identity is obligation + exact head SHA + main epoch. Branch names are secondary labels and may be rebuilt without creating a new obligation.
- Cheap gates run before expensive CI: metadata/schema, branch hygiene, classifier completeness, test-to-workflow coverage, static security and writer lease.
- Product WIP is conflict-aware: the WIP budget applies to candidates sharing an explicit conflict contract, while unrelated agents and branches do not consume each other's integration budget; docs/dependency maintenance stays outside product WIP.
- Exactly one terminal writer may exist for an obligation. Its lease binds owner, obligation, exact head and exact main epoch.
- Landing is allowed only when `behind_by=0`, the tested head is unchanged, required checks are green, the lease still matches, no newer canonical successor exists and the main epoch has not moved.
- A merge is non-terminal. The lineage must still prove main containment, deploy/promotion readback, runtime behavior, outcome evidence, learning projection and skill projection.
- Normal operation is parallel build + serialized landing. Do not create a fresh recovery PR merely because another chat or agent resumed the same obligation.

## Proven terminal closure authority

For fingerprint `github|delivery-state-machine|parallel-build-serialized-landing|v1`, terminal closure is now production-proven. Every merged obligation must continue through the canonical `Obligation Terminal Closure` workflow and may become `LIVE_BEWEZEN` only after main containment plus the existing Production Release Readback have succeeded. If canonical learning changed, the same lineage must also prove Powerhouse Skill Projection before lease release. The merge itself is never terminal evidence.


## Nonstarving admission under parallel main movement

Fingerprint: `github|delivery-admission|head-bound-ci-terminal-main-cas|v1`.

Admission and landing are different safety phases.

- Admission is bound to the canonical obligation and exact candidate head. A syntactically valid `Writer-Lease-Main-Epoch` remains provenance, but unrelated main movement alone must not fail admission or restart expensive CI.
- Writer-lease admission still fails closed on owner/scope/obligation/head drift.
- Current-main equality is enforced at the terminal landing boundary, not continuously during CI.
- Terminal merge remains strict: exact validated head, current lease epoch = current main, `behind_by=0`, mergeable=true, required checks green, no newer canonical successor, then expected-head/CAS merge.
- If main moves during CI, keep the existing exact-head evidence unless an actual conflict contract/path dependency invalidates it. Reconcile at landing or when impact analysis says the candidate is affected.
- Repeated sync → full rerun → sync loops caused only by unrelated main movement are delivery starvation and must be prevented, not normalized.

This refines `github|delivery-state-machine|parallel-build-serialized-landing|v1`: parallel build and CI remain useful while only the short landing boundary is serialized on current main.

## Canonical single-flight PR CI

Fingerprint: `delivery|agent-factory|single-flight-pr-gate|v1`.

For parallel chats and agents, runner capacity is protected by a single canonical PR orchestration rule:

- `Required test` is the canonical aggregate PR gate.
- Heavy verification belongs in reusable, change-scoped lanes and must not be duplicated as independent automatic PR entrypoints.
- The aggregate gate must never poll a sibling workflow that repeats coverage already available in its selected lanes.
- Specialist workflows may remain manual/reusable for diagnostics, recovery, or explicit deep verification.
- Pricing/SEO/browser/database checks are selected by affected scope; unrelated contracts are skipped.
- `cancel-in-progress: true` remains latest-head-wins for PR work.
- Independent conflict contracts may build/test in parallel; only overlapping integration pressure and terminal landing are serialized.
- Never solve CI fan-out by adding more runners before redundant workflow entrypoints are removed.

Canonical learning: `brain/learning/agent-factory-single-flight-ci-20260925-v1.json`.

## Supabase + Notion external fast path

Fingerprint: `delivery|agent-factory|supabase-notion-fast-path|v1`.

- Supabase preview environments are database-specific capacity. Repository preview checks trigger only for `supabase/**` changes (plus the workflow definition itself).
- The Supabase GitHub integration must use Automatic branching with **Supabase changes only** before its hosted preview check is treated as a required PR signal.
- Never infer schema truth from migration-history rows alone. If Git migration files and `supabase_migrations.schema_migrations` diverge, first reconcile actual schema semantics; never bulk-apply missing files or bulk-run `migration repair` from counts alone.
- Production migrations are serialized from `main`. Independent agents may test database changes in isolated preview branches.
- Notion is a projection/documentation sink, never merge authority, deploy authority or production-readback authority.
- A Notion outage, rate limit or write failure may create a retryable projection obligation but must not block the canonical code-to-production critical path.
- Explicit user-initiated Notion sync endpoints may remain synchronous for truthful request feedback; background projection needs a separate authenticated enqueue/outbox boundary rather than weakening endpoint authorization.

Canonical learning: `brain/learning/agent-factory-supabase-notion-fast-path-20260925-v1.json`.

## Supabase archived migration two-authority gate

Fingerprint: `supabase|archived-migration-replay|source-drift|fail-closed|v1`.
Verified incident: PR #4479 / issue #3742 on 2026-10-19; hosted branch replay stopped with `CRON_PRESSURE_CONTRACT_JOB_MISSING:powerhouse-identity-graph-v1` at migration `20261006085416` (SQLSTATE `P0001`), even though the version-controlled file with the same version had been changed to skip absent jobs. Provider archived statement MD5 `6e4aa572b4c8f5bb4091958db833eba3`, confirmed independently in the live database. The provider record and Git source are **two different authorities**, not interchangeable. On the same date, two GitHub-linked preview databases independently contained the corrected migration SQL while production and a manually created branch contained the older hard-abort body. The same migration version can have different archived SQL between environments; version parity is not semantic parity. Do not mistake a manual branch failure for GitHub PR preview failure.

Prevention and learning closure:
- Before authoring a schema replay fix, inspect **both** the repository SQL and the actual `supabase_migrations.schema_migrations.statements` payload for the exact migration version and compare relevant semantics. Version/name alone are not proof of parity; a later edit to an already-applied migration does not change the remote archived SQL.
- For a historical prerequisite error, capture the first real SQLSTATE, failing archived version **and branch creation route**; compare the actual SQL body from the production parent, a manually created branch and a GitHub-connected PR branch before inferring they have the same replay authority. A workaround observed only on a manual branch is **not** authorization to create extra cron jobs in a GitHub PR.
- A temporary SQL test under `BEGIN ... ROLLBACK`, static test or successful CodeQL does not prove provider-owned full-history preview. Supabase Preview must be `success` from the Supabase app on the exact candidate SHA, not `skipped` or a GitHub-authored lookalike.
- Distinguish `MIGRATION_ARCHIVED_CRON_PRECONDITION` from `PREVIEW_CAPACITY_EXHAUSTED`, and treat both as fail-closed. Never delete another writer's preview branch to free capacity, silently raise paid quota, alter applied Supabase migration-history rows, add fake no-op cron entries, weaken production RLS or skip a required check.
- Migration replay parity must pass before protected merge; preserve a single canonical scheduler, only deploy from merged main, and demand production cron readback plus source-evidence verification. If provider APIs cannot reconcile a divergent archive through supported means, report `BLOCKED_HARD_BOUNDARY`, not live/green.
- Keep reproducible tests in `tests/brain-supabase-preview-diagnosis-v1.test.mjs` and the scheduler reachability regression; write root cause, competing branch-source evidence and corrected diagnosis into Brain learning and append-only ledger in the same obligation.

## Mandatory material-run closure gate

Fingerprint: `powerhouse|material-run|closure-artifacts|required|v1`.

Every material delivery candidate must carry canonical Brain learning, an append-only activity/development ledger event, and human-readable documentation in the same lineage before Required may pass. This is machine-enforced by `scripts/brain/material-writeback-closure-guard.mjs`; missing closure evidence is a delivery failure, not optional documentation debt. Automatic skill projection and terminal production/readback remain mandatory downstream.

## Terminal recovery diagnostics under parallel delivery

Fingerprint: `github|chat-terminal-recovery|exact-head-observability|v1`.

Concurrency safety includes diagnostic correctness:
- never let an expected early consumer exit under `pipefail` create a false producer failure; prefer process substitution for bounded selection;
- a failed workflow with zero jobs is syntax/parse evidence until disproven, not a reason to rebuild the candidate;
- exact-head merge authority is incomplete until BRAIN, Powerhouse CodeQL and Required are all terminal green for the same head;
- for `github_main` evidence, `production_observed_sha` must equal `main_sha` exactly;
- preserve HTTP status + sanitized response body on terminal evidence writes so retries are cause-directed rather than blind.

Canonical source: `brain/learning/2026-09-19-chat-github-terminal-recovery-prevention-v1.json`.
- During same-lineage current-main reconciliation, never create a transient state where the open PR branch equals `main` and the candidate delta is reapplied later. Construct the full current-main tree plus candidate delta first, create one commit with current main as parent, then move the branch ref atomically. Transient equality can auto-close the PR and is a recoverable delivery defect.
- For GitHub tree-based reconcile, `base_tree_sha` is mandatory and must equal the tree SHA of the exact current-main parent. Never create a replacement root tree from only the touched files. Before moving the branch ref, enforce expected changed-file/deletion budgets; repository-wide amplification is fail-closed and must leave main untouched.
## Predictive landing coalescing

Fingerprint: `delivery|predictive-landing-coalescing|v1`.

To reduce repeated rebase/retest churn without weakening `behind_by = 0`:
- allow independent candidates to build and prove their own exact heads in parallel;
- do not reconcile a healthy candidate merely because main moved while its gates are still running;
- immediately before terminal landing, read current main and overlap; if the candidate is behind, rebuild exactly once onto the freshest current-main tree, preserving the full union and bounded delta;
- if several ready candidates touch disjoint paths, order landings by shortest remaining terminal critical path and downstream fan-out cost; after each landing, reconcile only the candidates that became behind and are next to land;
- forecast repeated-main-movement risk from recent merge velocity and gate duration; delay only the short landing lease, never the development work;
- keep one canonical candidate per obligation and never create duplicate PRs to escape a moving main.



## External side-effect single-writer rule

Fingerprint: `side-effect|atomic-claim-before-provider|v1`.

GitHub landing serialization is not enough for external actions. Any workflow that can publish, send, create, charge, mutate an external system or otherwise produce a non-trivial side effect must acquire a canonical compare-and-set claim before the provider call. The claim key must bind the business obligation plus the specific channel/resource/date or equivalent idempotency domain. Concurrent losers stop without side effects. A retry is permitted only when evidence proves the previous attempt did not cross the external side-effect boundary; otherwise provider reconciliation is mandatory before any retry.

Reference incident: social publisher duplicate publication on 2026-09-19. Root cause was two runs reading `content_ready` before either persisted delivery state. Prevention is enforced in `powerhouse-social-publisher` and its social-learning regression suite.

## Universal error + live learning closure v2

Fingerprint: `powerhouse|error-live|semantic-learning-closure|required|v2`.

This is mandatory for every current and future chat, agent, workflow and Powerhouse execution node.

- Every material error is written durably in the same obligation lineage with a stable fingerprint, concrete symptom/failure class, root cause (or an explicit still-open root-cause obligation), failed approaches where relevant, fix/recovery, regression/test evidence and a machine-actionable prevention rule.
- A known fingerprint must be reused before inventing a fresh diagnosis. Repeating the same error without reusing or strengthening the prior prevention is itself a learning failure.
- Presence of a learning file is not sufficient. Required must fail closed when the learning is checkbox-only and lacks semantic root-cause, prevention and evidence content.
- Every material delivery also carries activity/development ledger evidence and human-readable documentation in the same lineage.
- After protected merge, `LIVE_BEWEZEN` is forbidden until production/provider readback is verified, outcome evidence is present, canonical learning is durable, automatic skill projection is green/read back, and terminal evidence releases the writer lease.
- Terminal evidence is part of the learning loop: live success, recovery and failure outcomes must remain discoverable by the next worker; no chat-local success claim may outrank the canonical evidence.
- If a prevention can be machine-enforced, prefer code, tests, constraints, CI/runtime assertions or policies over prose-only guidance.

Canonical enforcement: `scripts/brain/material-writeback-closure-guard.mjs`, `.github/workflows/required-test.yml`, `.github/workflows/powerhouse-skill-projection.yml`, and `.github/workflows/obligation-terminal-closure.yml`.


## CI admission / runner single-flight invariant

Fingerprint: `github|ci-admission|single-flight-runner-budget-v1`.

Parallel development is encouraged; duplicate execution is forbidden.

- One active Required run per PR across native `pull_request` and recovery `workflow_dispatch`.
- One active BRAIN delivery run per PR across those same trigger types.
- Repository-wide recovery may run on `main`, explicit dispatch and the bounded schedule, never on every feature-branch push.
- Superseded same-PR/ref work uses `cancel-in-progress: true`; healthy current-head work is reused, not redispatched.
- Auxiliary PR workflows require bounded PR/ref concurrency and path-scoped admission where scope is statically knowable.
- Multiple independent obligations may execute simultaneously; a second executable lineage for the same Obligation-ID is forbidden.
- Serialize only the mutable landing boundary. Keep independent development and gates parallel.

Optimize time-to-terminal-proof per runner/credit/energy unit: reuse, dedupe, cheap admission first, then bounded parallel expensive work.


## User-visible interaction production proof

Fingerprint: `pricing-toggle-i18n-runtime-20260924-v1`.

When the defect is an interaction, delivery proof must exercise the interaction. Marker-presence, source inspection, successful build, exact SHA deployment and generic route health are necessary but not sufficient.

Required for pricing/i18n-class defects:
- state-change assertions for the affected toggle/tab/control;
- mobile production browser coverage when the defect was reported on mobile;
- static localized public language navigation rather than provider-dependent runtime switching;
- English route/content verification and explicit rejection of the known runtime translation failure state;
- exact interaction proof on the deployed production SHA before `LIVE_BEWEZEN`.

Production browser verifier: `tools/site-shell/verify-pricing-i18n-production.mjs`.


## Queue-pressure and fan-out admission

Fingerprint: `github|actions-queue-pressure-governor|predict-before-dispatch|v1`.

Concurrency includes runner capacity. Before any write/dispatch that can trigger CI, compute total non-terminal pressure (`queued + in_progress + pending + waiting + requested`) and projected fan-out. At >=8 total active or >=5 queued, allow only essential single-flight work and batch related writes. At >=12 total active or >=8 queued, open the circuit: no new recovery/optional runs. Never intentionally create >3 new runs from one action. One canonical PR per obligation and one active Required/BRAIN instance per PR/head are hard limits. Proven obsolete queued runs may be reaped after 60 seconds; proven obsolete in-progress runs after 300 seconds. Age alone never authorizes cancellation.

## Obsolete Actions-run identity

Fingerprint: `github|actions-obsolete-run-identity|sha-bound|v1`.

Queue/run authority is bound to the exact run SHA, not merely to a branch name. A stale queued or in-progress run may be reaped only when its identity is provably obsolete: closed PR, PR-head mismatch, branch-head mismatch, missing non-main branch, or old main SHA. In-progress cleanup additionally requires at least 1800 seconds without update.

Unexpected candidate-head movement is fail-closed. Before a new head inherits authority, compare it to the last trusted head and verify that the diff is exactly the intended recovery delta. Never silently follow a moved branch.


## Fast obsolete-run drainage invariant

Fingerprint: `github|actions-obsolete-run-fast-drain|v1`.

Runner capacity is a development resource and stale queue occupancy is a delivery defect. Once a GitHub Actions run is proven obsolete by exact identity (closed PR, PR-head mismatch, branch-head mismatch, missing non-main branch, or old main SHA), queued work is eligible for cancellation after a short 60-second grace period and obsolete in-progress work after 300 seconds without authoritative identity. The recovery supervisor runs every five minutes, may reap up to 100 proven-obsolete runs per cycle, and opens its recovery circuit at 12 total non-terminal runs so recovery cannot amplify saturation. Never cancel healthy current-head work merely to reduce the count.


## Queue census identity invariant

Fingerprint: `github|actions-pressure-census|same-universe-pagination|v1`.

Raw active pressure and the obsolete/provider-zombie deductions must be computed from the same fully paginated status universe. Never subtract a paginated stale/zombie count from an unpaginated recent-run sample. Count `queued`, `in_progress`, `pending`, `waiting` and `requested` with pagination before deriving effective pressure. Clamp-to-zero is only a safety guard, never a substitute for census correctness.


## Production i18n fail-closed landing rule

Fingerprint: `i18n-production-fail-closed-20260924-v1`.

An i18n candidate may land only if the exact head preserves production fail-closed semantics: `STATIC_I18N_NETWORK=1` cannot fall back to untranslated `/en/*` output. Provider resilience is allowed only around retries/backoff, never around the success criterion. Terminal proof must include exact production SHA plus visible-English browser evidence.


## Stable auxiliary-workflow concurrency identity

Fingerprint: `github|auxiliary-pr-workflow|stable-logical-flight-key|v1`.

For every supersedable PR/ref workflow, `cancel-in-progress: true` only works when the concurrency group represents a reusable logical flight. Never use `github.run_id`, timestamps, random IDs or other per-run values in that group. Prefer `github.event.pull_request.number` for PR context with `github.ref_name` as the stable manual/ref fallback.

Canonical regression: `tests/brain-actions-pr-single-flight-v1.test.mjs`.
Canonical incident learning: `brain/learning/2026-09-25-pricing-hero-single-flight-recovery-v1.json`.

## Moving-main terminal proof is descendant-aware, single-lineage

Fingerprint: delivery|terminal-proof|moving-main-single-lineage|v1.

During terminal verification, another protected merge may advance main. Treat that as a lineage update, not as permission to create parallel deployment work.

- Keep exactly one canonical production lineage.
- Re-read main before final closure and require Netlify current commit_ref to equal that current SHA.
- Proof for an earlier ancestor remains useful historical evidence but cannot authorize LIVE_BEWEZEN after main has advanced.
- Reuse already-green functional proof only when the newer main is proven to contain the verified behavior and the canonical current-SHA Production Release Readback/Source Snapshot confirms the descendant; otherwise rerun the affected browser gate.
- Do not increase CI/deploy fan-out just to chase a moving pointer.

Regression: tests/brain-live-bewezen-exact-main-atomic-proof-v1.test.mjs.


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


## Fan-out aware daily concurrency tuning

Fingerprint: `github|ci-autonomous-optimizer|fanout-skip-aware-tuning|v1`.

Daily concurrency tuning MUST consider workflow fan-out p95 and skipped-job ratio in addition to queue pressure and failures.

- High fan-out or skipped-job waste reduces autonomous parallelism and increases batching.
- Increasing parallelism requires low queue, low failure, low fan-out and low skip pressure.
- Observations remain telemetry; only bounded approved tuning fields persist.
- Protected merge, exact-SHA, security and production readback are immutable safety constraints.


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

## Non-blocking remote gate rule

Fingerprint: `delivery|async-continuation|nonblocking-workflow-wait|v1`.

The current queue-pressure authority is deliberately strict: soft pressure at 8 active or 5 queued runs, hard circuit at 12 active or 8 queued runs, and at most 3 projected new runs for one mutation. These values must match `brain/policies/powerhouse-agent-continuity-v1.json#queue_pressure_governor`; documentation drift is a control-plane defect.

A queued/running remote gate never makes the owning chat or agent idle. Persist a checkpoint, continue independent work, reuse the active exact-head run, and resume terminal delivery automatically. Newer authoritative main may supersede stale reversible production waits; never use this rule to bypass required quality/security gates.

## Predictive multi-agent scheduler

Fingerprint: `powerhouse|multi-agent-delivery-scheduler|predict-conflict-capacity-before-write|v1`.

Before every material write, predict obligation ownership, path/contract/resource overlap, current queue pressure and projected workflow fan-out. Same obligation has exactly one active writer. Different non-conflicting obligations build in parallel. Serialize only the shortest overlapping terminal landing boundary.

Remote workflow states are asynchronous continuation states, never chat wait points. Persist `POWERHOUSE-ASYNC-CHECKPOINT-v1`, continue independent work, reuse the exact-head single-flight CI, and resume automatically without asking the user to continue.


## Single automatic terminal closure + no-op production trigger rule

Fingerprint: `delivery|terminal-closure-single-owner|governance-noop-production|v1`.

- A merged PR with `Writer-Lease-State: TERMINAL_DELIVERY` has exactly one automatic post-merge owner: `Powerhouse Obligation Terminalizer`.
- `Obligation Terminal Closure` is fallback/manual for lineages not owned by that terminal writer lease; it must not race the canonical terminalizer.
- Governance-only scheduler config, System Map and delivery-classifier changes must not start Netlify production snapshot/readback.
- Runtime, website, portal, Netlify-function or Supabase-function changes keep their normal production/provider proof.


## Canonical Netlify deployment applicability

Fingerprint: `main-push-fanout-budget-20260925-v1|netlify-applicability-v2`.

All Netlify build/deploy decisions use `tools/delivery/netlify-deployment-applicability.mjs`:
- Required pre-merge parity, native Netlify build-ignore, Production Source Snapshot and Production Release Readback share this authority;
- pure Supabase/provider/backend changes that do not alter Netlify-hosted runtime never trigger a Netlify production deploy or browser proof;
- website, Portal V2 and Netlify-hosted runtime changes remain fail-closed and require their normal exact-SHA production evidence;
- manual production dispatch may explicitly force deployment; a manual snapshot with deploy=false remains non-mutating;
- static `paths-ignore` is only an early fan-out optimization, never the canonical applicability decision.

## Productiebron-pariteit van al toegepaste Supabase-migraties — 2026-11-02
**Fingerprint:** `powerhouse|delivery|prod-applied-20261031135451-migration-absent-source|20261102-v1`. Na een beschermde source-merge is Supabase-**productie** nooit vanzelf bewezen. Bij de originele release PR #5252 faalde de productie-GitHub/Supabase-integratie omdat migratie `20261031135451_publication_sync_preserve_recovery_handoff_v1` in `supabase_migrations.schema_migrations` bestond maar het identieke .sql-bestand in de uitvoerbare Git-bron ontbrak. De officiële providerstatements[1] waren 2875 bytes **exact identiek** aan reeds getrackte versie `20261031133000`; beide versies zijn echt toegepast en horen als afzonderlijke historische bestanden in de uitvoerbare source history.
Voor **iedere** toekomstige migration- of edge-release moet de oorspronkelijke database-eigenaar vlak vóór productie-promotie `version+name` van **alle** officiële productie-registraties exact matchen met Git `supabase/migrations/*.sql`. Bij een ontbrekende reeds toegepaste versie: haal uitsluitend de authentieke SQL uit het originele providerledger, verifieer bytes/hash, herstel de file onder de juiste toegepaste versie op een protected candidate, doe de volledige oorspronkelijke preview-, lease-, security- en regression-controles. **Nooit** productiehistorie verwijderen of een stub/alias verzinnen. Een geldige bronmirror creëert geen extra publicatie-/writerautoriteit. Keep `proven_fix=null` totdat zowel de oorspronkelijke provider-deployment als het daadwerkelijke functie-/ACL-readback op productie zijn bevestigd. Machine/HTML: `brain/learning/2026-11-02-prod-applied-publication-migration-missing-source-v1.json`, `docs/changes/2026-11-02-prod-applied-publication-migration-source-mirror.md`, `tests/brain-production-publication-sync-migration-mirror-20261102.test.mjs`. Voorkom elke false-green liveclaim op alleen main SHA of groene PR Preview.

## P0 2026-11-02 — BRAIN backend historical source-contract replay
- Original failure register: `powerhouse|brain|postmerge-backend-suite-34-failures|20261102-v1` and `powerhouse|delivery|merged-migration-blocked-by-unrelated-brain32|20261102-v1` under P0 #4439/#4198. The original protected PR #5252 merged, but the separate original 5,358-case BRAIN backend ran 5,324 pass, 32 fail, 2 skip (GitHub run 41409975773). Production migrations 20261102074013 and 20261102075243 remain NOT APPLIED. Do not mark LIVE, original paid revenue or BRAIN GREEN.
- Before blaming runtime, classify **semantic historical test drift** vs an actual failed behavior. A source may correctly evolve: `let editorialSystem` is still initialized after `verifiedBrandLearningGuide` and before generation; `outboundDeliveryGap` was extracted to original shared `_shared/outreach-composer-hold.mjs`; `loadOneLoopAssuranceWithDiagnostics` is the original admin-only CRO readback consumer. Never let tests require obsolete literal inline text when the invariant is preserved in the original shared module.
- To repair such a test, prove source ownership, gate authority and **runtime behavior** in the original test: no-recipient/no-provider/uncertain Gmail returns proper gap classification with `sent=0`; original `status=sent===0?waarschuwing` and `external_outreach_executed:sent>0` persist; customer/marketing source truth and content quality remain validated; CRO uses only the original 15-loop provider readback with admin authorization, no duplicate provider, cron or storage.
- These four targeted regressions are part of `tests/brain-brand-learning-editorial-tdz-v1.test.mjs`, `tests/brain-commercial-independent-readback-p0-v1.test.mjs`, `tests/brain-commercial-pressure-rank-and-outbound-proof-v1.test.mjs`, `tests/brain-cro-one-loop-portal-20261030.test.mjs`. This repairs **only four documented assertions**, not the other original 28 failures; verify full BRAIN at exact head and keep the blocked original production release in the original incident register.
- No modification of the canonical runtime, a publisher, a customer identity, permissions, BRAIN admission, workflow approval, BRAIN test inclusion or source migration history is allowed as a shortcut. No unconditional green; only independently observed post-merge source replay and real Supabase product-readback establish success. Human ledger: `docs/changes/2026-11-02-brain-backend-source-contract-replay.md`.

## P0 2026-11-02 — native provider migration ledger MUST update original ONE BRAIN source lock
Canonical incident: `supabase|revenue-learning|migration-history-lock-stale-after-production-20261029` (same original fingerprint, no duplicate incident). Original backend BRAIN postmerge run #41412246916 passed 5,330 of 5,364 tests and failed 32. The existing provider-history lock was captured 29 Oct and listed **784** applied versions while the original Supabase native production ledger and all executable Git SQL files each had **790 exact matching version/name identities** on 2 Nov. Verified source includes both previously recorded identical publication handoff versions 20261031133000/20261031135451 and live verified claim/ACL versions 20261102074013/20261102075243. Existing historical test hardcoded 774 and incorrectly interpreted a later legitimate provider release as failure. This is not a paid-order fix; no customer revenue or new identity claim was observed.

**Permanent original-writer procedure:** whenever native protected-main Supabase GitOps applies or independently records migrations, the *same original migration/release owner* obtains the entire official `supabase_migrations.schema_migrations` version/name set through the original Supabase management provider, compares it bi-directionally and exactly to Git `supabase/migrations/*.sql`, proves there are zero missing, extra or duplicate identities, and refreshes `supabase/migration-history.lock.json` with official `source= supabase_migration_history`, complete applied set, observed provider timestamp and original project ref. No synthetic/manual applied record, truncated first-page query, deleted historical version, forged migration SQL or third authority. If any unmatched identity exists, stop and open/reopen same original ONE BRAIN incident with provider evidence; *never* write a lock merely to placate a test.

**Prevention:** BRAIN asserts official provider source snapshot identities against all 790 executable Git SQL (and their 2 Nov immutable history), not obsolete 774/784 literals. CI cannot fetch live provider secrets, so its source parity validates only the **captured provider-backed snapshot**; separate original provider API readback is mandatory after each new merge. Preserve history and privacy; fail-closed until independent production+original postmerge BRAIN run. Source replay `tests/brain-production-supabase-790-provider-source-parity-20261102.test.mjs`; human runbook `docs/changes/2026-11-02-supabase-native-provider-lock-790.md`; learning `brain/learning/2026-11-02-production-migration-lock-provider-790-v1.json`. Existing portal surfaces recoverable evidence and remaining debt from original `public.brain_failure_registry`; do not mark all 15 Powerhouse loops or paid orders green on migration parity alone.


## 2026-11-05 — Skills/agents borging hoort bij dezelfde originele beschermde release
Source van de geïmplementeerde owner-route: originele PR #5441 MERGED (head `4288508af43763a58855a29f7bb181b002d4dd7d`, merge `ba2578ddac8bca0f69207f618a24c04e3e1bf7a0`); native Supabase-migratie `20261105111500` toegepast; originele Netlify `bedrijfsgeheugen` READY op **dezelfde merge-SHA**; onafhankelijke natuurlijke Heartbeat + ONE BRAIN-readback 15/15 owner en 15/15 action. De huidige operationele status blijft 8/3/4 en mag door documentatie of agents-registratie **niet** veranderen.

Iedere opvolgende agentwijziging aan original `DEFAULT_AGENT_TEAM`, `AGENTS.md`, bestaande `.agents/skills/**/SKILL.md`, Brain learning JSON en menselijke ledger is ONE reviewbare originele GitHub-kandidaat. Vereis verplichte `INCIDENT_PROTOCOL` in aangeraakte skills, match met originele operationele owner i.p.v. zelf rol toekennen, exact-head Required, CodeQL, Netlify-applicability, system-map-integrity waar toegepast, protected merge en echte bijpassende provider/production readback. **Skills maken geen uitvoerder**; activiteit/outcome en later leerbewijs zijn losse acceptance gates. Registreer onder bestaande #4198 met source-ID, bewezen/falende controle en eigenaar; bij herhaling dezelfde fingerprint heropenen, geen duplicaat en geen branch-protection bypass. Geen tweede scheduler/CRM/social sender of agent-autoriteit.

## 2026-11-10 — native migration version reconciliation after provider applied SQL
Even after a fully protected GitHub merge, the canonical Supabase `apply_migration` provider may assign a **new native timestamp version** to a submitted source SQL. The exact native `supabase_migrations.schema_migrations.version + name + statements` is authoritative for applied migration history, not an earlier Git proposal filename. The original GitOps/migration-history owner MUST independently read back the complete provider set and exact original SQL statement bytes; compare with source files and `supabase/migration-history.lock.json`. When proposal version and native version differ, correct the SAME source lineage with a protected source filename alignment and append-only provider-backed lock update. Avoid duplicate SQL replay, fabricated history, direct production ledger manipulation, deleted applied SQL, bypass of Required/CodeQL/Preview, or any parallel migration runner. The canonical source is not parity-green until exact identical source/lock/provider version+name sets are independently proven. Record the mismatch in ONE BRAIN original issue #4198. Reference: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/5586; actual native `20261110160055`, proposed name before correction `20261110153331`.


## 17 november 2026 — incidenten blijven duurzaam bij een volgende GitHub-bronfout

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. De enige GitHub Actions-foutobserver blijft de bestaande **uurlijkse** Repository Janitor met tools/delivery/github-actions-failure-observer.mjs en de bestaande Supabase-RPC public.brain_observe_failure. Geen extra scheduler, foutentabel, writer, webhooks, provider-sender of autonome PR-fanout.

**Waargenomen dekkingstekort, geen onbewezen oorzaakclaim:** oorspronkelijke ONE BRAIN registreerde 2.554 GitHub Actions-bewijzen, laatste om 17 november 04:32 UTC, terwijl GitHub later exact run 44053428979 als completed/failure bevestigde en die originele occurrence ontbrak. Exacte occurrence github-actions:workflow:347590495:run:44053428979:attempt:1:failure werd vervolgens met zijn originele JSON/SHA-256 via dezelfde Brain-RPC vastgelegd en onafhankelijk teruggelezen. Het aparte incident github|janitor|native-actions-observer-freshness-gap|20261117-v1 blijft OPEN: zonder echte Janitor-runlog is niet bewezen waarom de observer daarna geen nieuwe gegevens schreef.

**Codebewezen preventie:** de historische originele scanner verzamelde eerst alle twaalf 4-uurs bronvensters en schreef daarna pas éénmaal de volledige lijst. Eén late onvolledige providerpaginering kon daardoor álle eerdere complete vensters vóór de Brain-schrijfstap afbreken. Vanaf deze kandidaatreparatie scant dezelfde originele owner de oudste volledige vensters eerst en bewaart na **ieder** bewezen compleet bronvenster de nieuwe onveranderlijke run/attempt-occurrences via dezelfde originele idempotente Brain-RPC met read-after-write. Bij mislukking van een later venster: geen readback_complete, global_green blijft false, oorspronkelijke Janitor-job faalt, eerder bewezen records blijven bestaan. Het oorspronkelijke artifact bevat alleen niet-gevoelige aantallen partial_checkpoint, nooit ruwe secrets of brondata. De volgende oorspronkelijke natuurlijke run hervat source-readback en ziet dezelfde immutable occurrences als ALREADY_VERIFIED, zonder dubbel incident.

**Afsluiting:** Required/CodeQL/protected merge en echte oorspronkelijke Janitor-run met zowel oudere als nieuwe fouten, originele ONE BRAIN-occurrence_id/SHA, daarna een tweede natuurlijke run zonder ontbrekende observaties. Een geslaagd unit-testscenario of een enkele handmatige backfill sluit het dekkingsincident niet; onduidelijke providerbereiken en te oude historische fouten houden een expliciete oorspronkelijke OPEN-verplichting. Regressie: tests/brain-github-actions-observer-durable-window-20261117.test.mjs. Menselijk verslag: docs/changes/2026-11-17-original-github-observer-durable-window.md. P0: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198.

## Immutable receipts and provider projections (2026-12-01)

GitHub returns different `created_at`/`updated_at` for one run attempt on the run listing and the attempt endpoint. Compare stored failure receipts on identity fields; never require these timestamps to be equal.

## 2026-12-11 — BG169 admission race: pending wacht duurzaam, hervat dezelfde exacte head

INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. Bewijs #6394: BG169-run 48014485052 las de verplichte checks terwijl een nieuwe exact-head `hygiene / admission` nog `in_progress` was, behandelde dat als rood (exit 78) en liet de verplichting zonder checkpoint vallen; native auto-merge landde de PR daarna buiten BG169. Regel voor iedere delivery-agent:
- `evaluateTerminalMergeGuard` onderscheidt `TERMINAL_MERGE_ADMISSION_PENDING` (pending/ontbrekende Required, admission of CodeQL, of `mergeable=null`; exit 75) van `BLOCKED_TERMINAL_MERGE` (mislukt, conflict, achter main, head-/epoch-drift, opvolger; exit 78). Pending is nooit groen en nooit falen.
- De bestaande BG169-stap wacht begrensd (`BG169_ADMISSION_MAX_ATTEMPTS`, standaard 24×30s) op dezelfde obligation + exacte head + main-epoch en hervat dan de bestaande exact-sha squash-merge. Blijft het pending: `bg169-admission-checkpoint` (POWERHOUSE-ASYNC-CHECKPOINT-v1) met eigenaar `powerhouse-repository-janitor/backlog-promotion-continuation`; die herstart dezelfde BG169 met alle poorten opnieuw. Geen tweede writer, scheduler of merge-route.
- Een ongewijzigde lease wordt niet opnieuw ge-PATCHt, zodat BG169 zelf geen nieuwe admission veroorzaakt.
Regressie `tests/brain-bg169-admission-race-resume-20261211.test.mjs`; learning `brain/learning/2026-12-11-bg169-admission-race-resume-v1.json`; P0 #4198. Pas bewezen na beschermde merge en een volgende natuurlijke BG169-flight die via pending → resume tot `bg169-production-evidence` komt.

**PR #6402 admission learning:** Native Required run [48747602776](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/48747602776) rejected a noncanonical canary test path. Before dispatch validate every required mode using the existing `validateEvaluationContract`; preserve the original noncanonical regression suites through the canonical `tests/brain-*.test.mjs` entry point. Keep historical replay, shadow, canary and all security-sensitive gates intact. Material delivery changes require separate learning, development-ledger and `docs/changes/` or `docs/learning/` artifacts. No proof of repaired admission or LIVE until fresh native checks and original production readback.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.

For #4661, require the independent read-only App pins, exact-head independent review and current four provider checks on every reviewed-execution admission. Keep MAIN_SYNC, the original writer, release fence and separate signatures. A successful observation grants no authority. Compare proposal SQL hashes and provider history before renumbering. Never modify production history.

Default to the existing human route. Only an external policy pinned to one obligation and manifest digest can allow the independent signed App assessment when no human duty applies. Require a fresh challenge, pinned bot, installation and third Ed25519 public key. Preserve every native, security, owner and protected approval. Unknown requirements block App mode. Never submit a GitHub approval on behalf of the reviewer.

**Stopped (Arthur, 2026-12-27):** the V2 reviewed patch route, its verification service and any paid Vault. Do not resume, provision keys or ask again; deliver through the normal PR, required checks and BG169. The rules below stay as reference and stay fail-closed.

#4661 installation evidence is recorded in comment 7892967623. Match App 6315754 (bedrijfsgeheugen-review-4661), installation 195345752, bot 371556927 and sole repository 1303700955 against fresh signed GET projections. Only the external reviewer handles App authentication. Require separate policy, admission, review and provider keys. Missing, stale or mismatched evidence stops before mutation. Keep the existing protected job and original lease. BG169 remains separate and V2 cannot carry workflows or migrations.

## PR's van de Actions-token (26 december 2026)

GitHub houdt controles op een PR van `github-actions[bot]` vast als `action_required`. De workflow die de PR opent, start daarom zelf elke verplichte controle uit de branchbescherming op dezelfde commit (`test`, `hygiene / admission` en beide CodeQL-controles) en werkt de branch bij als main verder is. Auto-merge doet dat niet.

Staan de gewone PR-controles op `action_required`, dan wacht GitHub op goedkeuring door een persoon. Groene, zelf gestarte controles heffen dat niet op. Vraag om die goedkeuring en bouw er niet omheen. Lees bij een geweigerde samenvoeging eerst de foutmelding van GitHub.

Kijk voor het starten van een controle of er al een run loopt op dezelfde commit. De eindcontrole `test` verschijnt pas aan het eind; een tweede start breekt de lopende run af.
