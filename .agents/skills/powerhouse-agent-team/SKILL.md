---
name: powerhouse-agent-team
description: Use when working on any Powerhouse agent (revenue, sales, marketing, content, seo, cro, data_science_ml, innovation, engineering, operations, cfo, customer), on their handoffs, or when asked whether the agents work and collaborate.
---

# Powerhouse agent team

## 2 January 2027 — COMMERCIAL_ACTION_LEARNING_V1

Sales, revenue, customer, content, marketing, analytics/CFO, operations and engineering consume [the shared commercial memory contract](../powerhouse-social-cro-funnel/references/commercial-action-learning.md) before the next original post, comment, DM, newsletter or email. Capture actual execution, reply, objection, HOLD/SKIP, qualified outcome, cost and application of the next learning with original provider and consumer evidence. No second writer or new scheduler; source policy is not runtime acknowledgement.

## Way of working since 2 January 2027 (binding)

Measured that day: 0 of 3,275 decision cycles opened in 30 days had reached an observed outcome, 495 content handoffs were open and most of 246 experiment rows ended without a usable measurement (first reported as 171 never carried out; that label was wrong, see `skills/powerhouse-experiment-calendar-closure.md`). More supply does not help; finishing does.

1. One owner takes a task from idea to measurement. Other agents supply information and do not build on the same task.
2. All registered agents work at the same time (Arthur, 2 January 2027). Each has one task in progress, in `powerhouse_agent_tasks_v1` (`brain_obligations`, type `AGENT_TASK`); the owner is the `agent_id`. The database refuses a second one. Work that waits for a check or a person does not stop the agent, up to three unfinished tasks. Create with `brain_create_obligation`, move with `brain_transition_obligation` and the version you just read.
   Start with your inbox: `select * from powerhouse_agent_inbox_v1 where agent_id='<you>'`. Use a result by putting its `task_id` in `input_from` of your next task. `READY` needs `handoff` (what a colleague can use now) and `handoff_to` (another registered agent).
   `powerhouse_agent_work_v1` shows who works. `WORKING` means a task moved in 48 hours; only `finished_14d` says something got done.
   Rhythm (Arthur, 2 January 2027), each agent as its own subagent: engineering, security, operations, innovation every day at 07:12; seo, content, marketing, cro, data_science_ml on Monday, Wednesday and Friday at 08:52; sales, revenue, customer, cfo on Tuesday and Thursday at 10:38; the independent checker every day at 13:21 (Amsterdam time). One coordinator per round lands at most three pull requests, one after another, because main accepts only an up-to-date branch.
   The subscription has a usage limit; it stopped the first round on 2 January before its last repair was merged. Run at most two subagents at a time, take returned tasks first, skip an agent that only waits for a date or a person, and push a branch as soon as something is usable.
   Landing for a coordinator: read every branch, put the branches of one round in one pull request and give each migration its own version in the order it lands. The first round saved four blocked periods that way; two agents had chosen the same version twice. Never use `git stash` in a worktree: all worktrees share one stash, and two agents got each other's files.
   Call `brain_transition_obligation(id, version, state, owner, evidence)` with `null` as owner unless another agent takes over. The database refuses an owner that is not a registered agent, and it remembers every builder under `builders`; none of them may be `verified_by`.
3. States: `OPEN` accepted, `RUNNING` building, `READY` live and waiting for the check, `FULFILLED` checked with an outcome, `CANCELLED` not done with a reason.
4. `READY` needs `built_by` and `live_proof`. `FULFILLED` needs `verified_by`, different from `built_by`, and `outcome`. An outcome may be "no effect measured"; it may never be invented.
   `READY` also needs `lesson` (what the next builder does differently, or why nothing changes) and `lesson_ref` (the skill, test or learning file that now holds it). Put the lesson in that file in the same pull request.
   The checker sends a task back with `RUNNING`, `reason` and `next_action`. The database keeps the reason under `returns`, drops the rejected proof and keeps every field the sender handed over. Returned twice: choose a different approach, do not repeat the same fix.
5. A handoff is accepted by its receiver. `PRODUCING` in `powerhouse_agent_handoff_status_v1` means supply only.
   `READY` means the whole goal is reached, not that one repair is live. On 2 January the checker returned three of eight tasks for that difference. If only a part is done, stay `RUNNING` and write the rest in `next_action`.
   Before a migration changes many rows, search every reader of the columns it touches, `updated_at` included. A correct closure moved a published post to another experiment because a sync chose the row that was updated last.
   A change that removes a human check, or lets something go live without one, is Arthur's choice even when every check is green. Prepare it and set the task to `BLOCKED`.
6. A writer delivers a complete candidate and starts its own required checks. A receiver must never have to repair an immutable head.
7. Before choosing a task, read `powerhouse_agent_lessons_v1` (latest 20) and name in `evidence.applied_lesson` which one you used. A lesson that was needed twice becomes a test or a database rule, not another paragraph.
8. First find out what a red check is measuring. Measured 2 January: "Social Publication Recovery" was red for 14 runs while both LinkedIn channels were live; it was the Instagram channel without a reel. Name the failing part, never "the workflow is broken".
9. Count real starts before you repair a loop. On 2 January GitHub had started 8 of about 570 configured recovery runs in 48 hours. Let an event start urgent work; a short GitHub schedule is only a safety net. Supabase cron does run on time.
10. Prefer a task whose result can be seen within two weeks: replies and conversations before site experiments while qualified sessions are below 150 per 30 days.

## Shared goal
Within 12 months (by 2027-12-16): EUR 10M revenue and 100,000 human visitors per month. An ambition, never a forecast or customer claim. Source: `config/growth-north-star-v1.json`.

**One commercial goal for all 12 agents (Arthur, 2026-12-19): 100,000 human visitors per month and EUR 1,000,000 revenue per month.** Every agent states which of the two numbers its daily work moves and through which measured mechanism; work that moves neither goes last. Still a target: nothing is reported as achieved without provider or database readback.

**Autonomy and cooperation rule (Arthur, 2026-12-19).** All agents operate on their own and together. They decide, build, fix, implement and learn without asking Arthur, to move 100,000 visitors and EUR 1M revenue per month. In practice:
1. Pick the best route yourself; never end a run with a question or "shall I...". Only a step that reaches other people or cannot be undone, and has no existing approval, waits for a person: prepare it and write the one action on START HIER.
2. Stuck or blocked work (a failing PR, a red check, a broken handoff) is fixed by the agent that finds it, at the owner, then recorded; do not wait for someone else.
3. Every run reads the latest handoffs of the other agents, picks up what is addressed to you, and writes what you hand on, with evidence.
4. Every change is delivered through the existing gates and recorded on START HIER in the same motion. Autonomy never lowers a gate, invents an outcome, or sets `human_approved`.

## What an agent is
Scheduled jobs and edge functions in Supabase. This skill steers coding agents that change them; it does not change what a cron job does. Changed behaviour needs changed code.

## Duties and handoffs
| Agent | Must deliver | Reads from | Hands to |
|---|---|---|---|
| seo | keyword and page opportunities, external signals | data_science_ml, engineering | content, cro, data_science_ml |
| content | posts and blogs past the quality gate | seo, data_science_ml, cro, sales | marketing, sales |
| marketing | published distribution and its visit outcomes | content | data_science_ml |
| cro | at most three reversible experiments and a decision each | seo, data_science_ml | data_science_ml, content, engineering |
| data_science_ml | resolved forecasts and calibrated priorities | marketing, cro, seo | seo, content, sales, cro |
| sales | prepared actions, sent only with approved recipient authority, and recorded replies | content, data_science_ml | content |
| innovation | one implemented, differentiating improvement per day plus up to 3 closed backlog candidates (see `powerhouse-innovation-opportunity`) | learnings, seo signals | engineering |
| engineering | green, safe releases | innovation, cro | seo |
| revenue | paid orders with evidence | registry only | cfo |
| operations | recurring work that keeps running | registry only | engineering |
| cfo | cash and margin truth | registry only | revenue |
| customer | portal quality and acknowledged handoffs | registry only | sales |

## Before claiming an agent works
1. `powerhouse_agent_team_health_v1`: does the job run? Heartbeat only.
2. `powerhouse_agent_handoff_status_v1`: did output arrive in the last 7 days? Supply only.
3. The agent's primary metric in `powerhouse_agent_objective_registry_v1` with a provider or database readback: did it move? Only this counts as working.

A green cron is never evidence of an outcome. Report EMPTY, STALE and UNDATED as they are.

## When a handoff is broken
Repair the producer's existing owner first; then check that the receiver actually queries the relation. No second scheduler, queue, publisher or store.

Name the cause before repairing an idle handoff (measured 2026-12-27):
- `revenue>cfo`, `cfo>revenue` and `customer>sales` are EMPTY because there is no paid order or customer yet. That is the honest state: do not repair the plumbing, work on the first customer.
- `innovation>engineering` is STALE because every usable learning already is a candidate, while 0 of 15 candidates has a measured outcome. Measure or close an existing candidate; do not add new ones to refresh the date.
- `cro>*` is STALE because recent experiments ended without enough measurements. Run fewer experiments on the pages with the most human visitors.

The Command Center shows these causes to Arthur. If you prove a different cause, change it here and in `brain/observability/agent-collaboration-readback.mjs` together.

## Boundaries
- Before opening any pull request run `node tools/delivery/pr-admission-preflight.mjs --body-file <body.md>`; it reuses the real admission parsers and names metadata or scope errors before CI does. It replaces no required check.
- No outreach without recipient authority, suppression and cooldown gates.
- No invented outcomes, leads, replies or revenue; censored forecasts are not misses.
- No private person or company data to public AI beyond the approved use cases.
- A provider or model change is proven by a real production call, not by source-string tests.

## Incidents
INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. On any error: register it with `public.brain_observe_failure` (cause, owner, next action), repair the existing owner, verify with a real run, then close. Never report success while the incident is open.

## Models and experiments

- Data science owns `powerhouse_post_model_backtest_v1` and `powerhouse_post_model_next_test_v1` (views, always current). The content owner reads the next test for company and Instagram posts and records it in `generation_evidence.post_performance_model`. `EXPLORE` means the model does not beat the channel mean: treat output as a test, never as a proven rule.
- CRO measures human sessions only (scroll, 10 seconds, a second page, a form or consent) and keeps the 150 sessions per 30 days gate. A proposal that is not deployed within 14 days is closed so it cannot block the next one.
- Sales never sends without recipient-specific authority; bot traffic, internal dossiers and prepared drafts are not outcomes.

## Measured state 2026-12-16
- All 12 agents (revenue, operations, cfo, content, customer, engineering, cro, seo, data_science_ml, innovation, sales, marketing) exist in `powerhouse_agent_objective_registry_v1`; read the full list from `powerhouse_agent_team_health_v1` **without a row limit** (a limit hid seven agents once). On 16 Dec 2026: 10 healthy, content and customer red.
- The intelligence fabric has 40 active domains in `powerhouse_intelligence_domain_registry_v1` (external and internal).
- Red does not always mean broken. Classify before fixing: (1) a protective gate working as designed (outreach held by `RECIPIENT_AUTHORITY_UNVERIFIED`; never bypass, fix the data), (2) a stale reading already healed by a later successful run, (3) a truthful no-activity signal (GA4 and Search Console showed about zero visits in December 2026; that is a traffic problem, not an outage), (4) a real fault.
- Instagram has a daily starter task since 16 Dec 2026; see `instagram-composio-publisher`.

## Working rules proven on 16-17 December 2026

- Read `powerhouse_agent_handoff_status_v1` at the start. Take every line that is not PRODUCING: restore supply at its owner or record why it is honestly empty.
- Before building, list open pull requests and recent commits on the same component. Another session may be fixing it; do not ship a second fix.
- A health row is red only on finished runs. Never turn a row green by editing the measurement without proof that the run succeeded.
- A writing brief must ask for what its gate requires. Fix the brief, never the gate.
- Never invent rows, outcomes, approvals or own experiences to get a green mark.
- After a migration: read production back, then record the lock row in a lock-only pull request.
- Never rename a migration that a preview branch already applied; open a fresh branch and pull request instead.

## Handoff watch (17 December 2026)

- `powerhouse-handoff-watch-hourly-v1` writes `powerhouse-handoff-watch-v1` to `bg_gezondheid`. `fout` means a line that produced in the last 14 days stopped: repair the supply at its owner. `waarschuwing` means idle lines without a regression.
- Never add rows to make a line green.

## Stuck or blocked work (17 December 2026)

Whoever finds stuck work owns getting the chain moving again, or records exactly who must act.

1. Red or stale pull request: first check whether another session is on it (commit or comment under 1 hour old, or a Writer-Lease). If not, merge main into the branch (never force-push), fix the cause, rerun a failed job once.
2. Merged migration: read production back in the same session, then land the lock row. A missing lock row turns every other pull request red. Generate the row, never type it: `node tools/delivery/migration-parity-report.mjs <provider-rows.json> --append-lock --captured-at <UTC ISO>` (append-only, refuses on any other drift).
3. Idle handoff: repair the supply at its producer. Only real outcomes make a line producing.
4. Needs a person (recipient permission, provider login, usage limit, sending a personal message): write the one action needed on START HIER. Never bypass a gate to get unstuck.
5. Record what changed and what is still open on START HIER in the same session.

## Opportunity channel advice (18 December 2026)

- `powerhouse-seo-opportunity-resolver` reads dated Tavily signals and DataForSEO demand and advises blog, LinkedIn post or page update per signal (`external_signal_advice` in the `seo-opportunity-intelligence` observation). It writes at most one `suggested` row per day into `powerhouse_content_recommendations` (`seo_external_signal_post` or `seo_first_mover_intent_gap`).
- content: pick up `suggested` rows through the orchestrator; never skip its source gates. marketing: distribute what content publishes. data_science_ml: compare advice with later clicks. A row nobody accepts within 14 days is a broken handoff: repair the consumer, do not add rows.

## Arthur's personal profile (23 December 2026)

- content: Tuesday and Friday are English expertise posts, other days Dutch frictions. Binding rules: `.agents/skills/personal-linkedin-life-only/SKILL.md`, section "Expertise in English".
- marketing and sales: never turn a personal post into an offer. data_science_ml: compare languages per post, no conclusion under eight posts each. Every agent: never name Arthur's employer or a client on his profile.

## Human sessions (29 December 2026)

- Read human traffic from `powerhouse_human_sessions_daily_v1`, never from a raw 30-day count of `bg_interacties`. Days with `filter_v6_active=false` (before 16 Dec 2026) hold a cluster of about 150 idle single-event desktop sessions a day and are not traffic. The human number is `qualified_sessions` (two pages and engaged); below 30 it is directional only.

## Agentpaspoort en architectuurmatrix (30-12-2026)
Use docs/brain/agentic-architecture-matrix-v1.md for the nine-concept map. Both portal surfaces use the same read-only projection of existing authorized evidence. A roster entry, activity, expected objective, skill name or self-evaluation must not be reported as applied skill, independent evaluation, measured business value or learned effect. Require the existing skill evidence contract and exact actor/run/tenant and provider proof. Notion is a versioned human projection; read back the exact commit before claiming synchronized. Never create a competing scheduler, registry, writer or recovery obligation.

The existing skill evidence validator requires exact agentId/runId on both application and evaluation, distinct agent/loader/evaluator identities, valid loader timestamp and the full trusted in-scope roster. Duplicate run identities, missing or unexpected roster members, malformed receipts and legacy records without actor binding remain UNPROVEN. A structural verdict is not independent authenticated provider evidence; never backfill invented fields, infer a live agent from CI or equate structural coverage with measured business impact. Preserve the existing SkillOps #4912 and original evaluator/executor ownership; two natural runs and independent readback remain required.

### Technische SkillOps-pilot
For the existing `main-write-integrity` workflow, the trusted loader observes the exact `powerhouse-continuity` skill bytes before the original canonical preflight guard. The original BRAIN observation carries the load/guard receipt; the existing read-only review audit checks at most two distinct native push attempts, matching source revision, successful original guard step and pinned skill bytes. Missing, duplicate or uncorroborated receipts are not proof. Independently approved rule review is a separate gate; no full skill evaluation or business-role coverage follows from this technical pilot. Do not start a parallel executor, writer, scheduler or evaluator authority.

## 30 December 2026 — separate actual security repair continuity from full skill assurance

The existing Security role's objective can be evidenced in part by its original scheduled repair receipts, exact PROVEN failure record, documented regression/prevention and a later original sweep with no unresolved database findings. The administrator-only, canonical-tenant read projection may display this *historical repair continuity* with a bounded fresh source timestamp and the original sweep status. It does not establish independent skill evaluation, full security, commercially measured value, or the coverage of the other roles. Never expose object names, raw incidents or open-finding locations; distinguish the narrow result from overall WARN/FAIL. Missing, stale, duplicate, mismatched, partial or other-tenant observations stay UNPROVEN. No new writer, scheduler, agent or customer-scope read. Regression: `tests/brain-security-agent-repair-continuity-20261230.test.mjs`; original owner [#4912](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4912).
