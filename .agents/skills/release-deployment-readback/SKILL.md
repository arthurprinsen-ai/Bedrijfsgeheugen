# Release, Deployment and Production Readback

## Objective
Never conflate a successful GitHub CI/release with an actual Netlify deployment, or a deployment with verified production health.

## Required three dimensions
1. GitHub release: merged AND required checks passed (otherwise pending/failed).
2. Netlify deployment: required? If explicitly false, show NOT_REQUIRED (neutral, not an incident) with a reason. If true, report provider-verified success, pending or failure. If unknown, report UNKNOWN.
3. Production readback: if deployment not required, NOT_REQUIRED. Otherwise PASS only when a recent independent production fetch matches the expected release identifier; a successful CI run or Netlify API response is insufficient.

## Source of truth and UI contract
Use `tools/netlify/release-status.mjs` as the common status classifier; UI should render three individually labeled indicators plus overall. Status values: passed, pending, failed, not_required, unknown.
Display timestamp, GitHub SHA, Netlify deploy ID, production release ID when available; never invent them. Document no-deploy reason. Treat unknown as neutral/pending, not green. Never bypass required checks or fabricate readback.

## CI/CD agent behavior
- Determine whether changes affect deployable output using the existing repository-specific deployment policy and diff/build evidence. Do not guess from commit title.
- When no production deployment is needed, set `deployment.required=false` and a concrete reason. Do not trigger Netlify; do not page on this skip.
- When required, deploy through authorized protected process and independently validate production before green.
- Run `node --test tests/netlify/release-status.test.mjs`.
- Integrate this classifier into the existing dashboard adapter and replace any legacy boolean 'deployment failed when skipped' logic; use the same contract in the agent reporting layer.

## Acceptance criteria
A merged green docs-only CI run has three clear statuses PASS / NOT_REQUIRED / NOT_REQUIRED and green overall, while required-but-missing deploy or readback cannot be green. Failed provider deployment or fresh production mismatch is red. Stale readback stays pending.

## P0 #4215 — original Supabase migration history to ONE BRAIN acceptance

Every original protected SQL release keeps ONE provider authority, ONE canonical GitHub `supabase/migration-history.lock.json`, and the original ONE BRAIN consumer. On each postmerge run, independent read-only Supabase `supabase_migrations.schema_migrations` readback is required before the existing owner appends exactly that applied version/name to the lock. Preserve the entire immutable applied prefix and validate every executable `supabase/migrations/*.sql` file against that version/name; a SQL source file or Required/CodeQL success is not evidence that its migration was applied. A provider-applied SQL migration absent from the current source lock is a typed `SOURCE_LOCK_DRIFT` incident; repair by the SAME protected owner and one source-only PR, never by re-applying SQL or bypassing BRAIN.

The original `agent-data-quality` performs `reconcile-native-applied-supabase-migration-lock-before-postmerge-brain-green` and verifies exact source-prefix/CI parity on the merged main SHA. Run existing full BRAIN delivery after the protected source-only merge and preserve exact root-cause, regression, source and consumer receipts in ONE BRAIN plus the existing human change/ledger. The real canonical `powerhouse_content_handoff_receipts_v1` source-revision tenant/correlation consumer ACK is independent proof; provider migration parity alone never implies Instagram publish, LinkedIn performance measurement, Heartbeat processing, Portal customer effects or CRO learning. Never create a second scheduler, table, agent, worker, migration or publisher. Reference: `tests/brain-native-841-source-lock-original-consumer-ack-20261113.test.mjs`; original P0 #4215 / #4198.

## 13 November 2026 — permanent original ONE BRAIN terminal migration readback

The original production terminal workflow `.github/workflows/obligation-terminal-closure.yml` already invokes `tools/delivery/supabase-migration-production-readback.mjs`; do **not** introduce another watcher, cron, scheduler, sender or writer. This original verifier must now accept a Supabase migration only after independent provider `supabase_migrations.schema_migrations` matches both the exact `version` **and** exact `name` from the protected merge diff; versions alone are never sufficient. From migration `20261113083000` onward, every migration-only terminal readback must additionally verify on the real production provider that `brain_content_handoff_terminal_proof_guard_v1` is installed and **enabled** on `public.brain_obligations`, calls `public.brain_guard_content_terminal_proof_v1` as an invoker function, denies `anon/authenticated` invocation, and still contains the exact consumer ACK, veto and outcome rejection classes. If anything is absent, respond `SUPABASE_ONE_CHAIN_TERMINAL_GUARD_NOT_ACTIVE` and preserve P0 #4198 as EVIDENCE_DUE, never merge an invented provider success or close the original obligation.

The native migration/source-lock writer remains the **only** owner for applying missing migrations or restoring true provider/source parity. Reconcile original production readback, provider-applied identity, protected migration source lock, then repeat the original postmerge terminal/Brain receipt without blind provider replay or a new scheduler. A successful trigger-proof readback still does not prove all Instagram/LinkedIn/blog publications, tenant Portal consumer effects, CRO outcomes, learning or revenue. Source regression: `tests/brain-supabase-migration-production-readback-v1.test.mjs`. This rule is a fail-closed release gate, not a promise of zero future incidents.


## 13 november 2026 — historische provider-lock-replay forward-compatible met echte later toegepaste migraties

De originele Supabase-applied geschiedenis is immutable én append-only. Een oude native bronbewijscontrole voor versie N mag dus niet `applied.length===N` of `at(-1)` gebruiken: na een correct toegepaste N+1 verwijst de laatste rij naar een ander, eveneens geldig providerbewijs. EIS altijd `applied.length>=N`, vaste historische index `applied[N-1]` met exact versie+naam, voorganger `applied[N-2]`, globale unieke oplopende versies en minimaal de oorspronkelijke `captured_at`-observatiedatum. Toon in negatieve regressie dat ongeautoriseerde wijzigingen aan historisch index N wél falen; in positieve regressie dat een **in-memory** toekomstige recordappend historisch bewijs NIET ongeldig maakt. Het lopende actuele productiereadback houdt strenge gelijkheid van alle provider `version/name` met alle oorspronkelijke SQL-bestanden en het enkele Git-source-lock-register. Deze correctie wijzigt geen provider, database, release-gate, policy, terminale BRAIN-ACK, cron of oorspronkelijke sender. Onderliggende bronprovider/klantuitkomst wordt niet groen door een geslaagde release-test. Incident #4198; machine learning `brain/learning/2026-11-13-original-historical-844-845-prefix-forward-compat-v1.json`.


## 2026-11-14 — Historical 841/853 receipts must survive real, append-only provider history

**Original owner:** existing `agent-data-quality`, task `reconcile-native-applied-supabase-migration-lock-before-postmerge-brain-green`, plus its exact historical-prefix proof task `verify-historical-841-and-853-provider-prefix-after-append-without-replaying-migrations`. Do NOT create a new migration writer, daily scheduler, service-role grant, publisher, production migration or agent. Source of truth remains `supabase/migration-history.lock.json` reconciled with the real provider `supabase_migrations.schema_migrations` version AND name.

Incident: original complete BRAIN Delivery run **43607605829** failed *two historical source-contract tests* even though the existing live 857-entry provider lock has a unique, immutable 840-prefix and correct original 841 at index 840 plus exact 852/853 at indexes 851/852. The first regression was incorrectly bound to `captured_at` DATE = 2026-11-13, although a legitimate later 2026-11-14 provider recapture advances it. The second gave the live **857-row lock** to one-time `verifyAlreadyApplied853OutreachMirror` which correctly requires EXACT 853 rows for the original protected candidate. Those failures **do not** prove SQL drift, loss of provider state, failed public social posts, or healthy end-to-end learning.

**Correct, fail-closed evidence rules:** (1) native full current lock remains singular, provider-authenticated and append-only; no version rewriting or fixture replacement; (2) historic #841 is exactly at immutable zero-index 840 with exact `version=20261113071500`, exact name and predecessor; timestamp must be valid ISO and >= original capture date, not equal to obsolete day; (3) historical 852/853 mirror validation uses the in-memory immutable prefix `lock.applied.slice(0,853)` against exact old base, exact SHA, exact SQL content/native MD5, exact source and no unsafe provider grants; (4) independent negative tests still reject tampered version/name/MD5/unauthorized migration or wrong protected base; (5) an in-memory later synthetic append must not invalidate historical prefix, but the *original one-time strict 853 verifier must continue rejecting a full future snapshot* rather than generalizing approval to arbitrary migrations. (6) full current provider-source history remains required for *current* migrations; a historical test cannot claim all modern migrations green, nor close ONE BRAIN source-to-consumer ACK, Heartbeat, Instagram, email or revenue proof.

Protected regression: `node --test tests/brain-native-841-source-lock-original-consumer-ack-20261113.test.mjs tests/brain-original-provider-853-outreach-lock-20261114.test.mjs`; run full BRAIN Delivery on the exact merged main SHA and independently verify historical provider lock + unchanged source hash + actual production sender proof. Preserve original outstanding incident #5232 and separate previous protected PR #5778 code status. Do not rewrite migrations or replay already applied history.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.

## Bounded visual readback test budget (2026-12-30)

For the existing Portal V2 approved Canvassen comparison, the outer Playwright budget must cover 45s navigation + 30s hydration + 3 x 10s checks + 45s capture reserve (150s total). Preserve the approved baseline identity, selection, strict pixel comparison and failure classification. A timeout is not a mismatch and never a pass; require the original native visual workflow to actually compare. See [production readback](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/52798554887) and tests/brain-portal-visual-readback-budget-20261230.test.mjs.
