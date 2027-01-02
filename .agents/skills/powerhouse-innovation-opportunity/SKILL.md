---
name: powerhouse-innovation-opportunity
description: Use when running or changing the innovation or opportunity agent, picking a daily improvement for CI/CD, engineering, posts, blog or website, or closing open innovation candidates.
---

# Innovation and opportunity agent (daily)

## Why this exists
Measured 2026-12-19: innovation only had a weekly "small proposal" line, and none of the 15 rows in `powerhouse_optimization_candidate_v1` (oldest 2026-10-08) was ever implemented or closed. `powerhouse_opportunities` holds 1650 open rows, all with expected revenue 0. Proposals without execution and rows without value are not an outcome.

## Daily loop (one run, one of each at most)
1. **Existing state first.** Read Notion START HIER, `powerhouse-agent-team`, open PRs and the last 7 days of commits. Never repeat or collide with another agent's work. Respect the shared limit of 3 site changes per day.
2. **Close backlog (max 3 per run).** Take the oldest rows of `powerhouse_optimization_candidate_v1`. For each: find the merged PR or production evidence in its notes and the repo. Proven fixed -> record a closing note in `docs/changes` and `brain/learning` with the evidence. Not fixed and still valuable -> implement it as the day's improvement. Obsolete -> say why. Never mark anything closed without evidence.
   - Record the result on the candidate itself with `public.powerhouse_record_optimization_outcome_v1(candidate_id, expected_updated_at, status, measured_outcome, outcome_evidence, note)`. It refuses a result without metric, baseline, observation, sample size, source and stated limit, and a KEEP on fewer than 30 observations. A note alone leaves the candidate unmeasured.
   - Leave the matching `INNOVATION_DELIVERY` obligation OPEN: the daily readback stops on a cancelled one. `candidate_measured` in `powerhouse_self_improvement_control_v1` also needs a person's approval receipt, so count rows with `measured_outcome` for the real number of results.
   - Closing a candidate does not bring in a new one. Intake reads only `powerhouse_quality_events` (last row 2026-11-21, no database function writes it); there is no limit on open candidates.
3. **Implement one differentiating improvement.** Choose one area: CI/CD, engineering, posts, blog or website. Test: "does a Dutch SME consultancy competitor have this?" If yes, skip it. Source ideas from Tavily and DataForSEO signals plus our own measured failures, with the source named. Smaller than 1 day of work, reversible, behind the existing gates.
4. **Opportunity triage.** Rank `powerhouse_opportunities` by evidence, not by invented value. Report how many have expected revenue above 0. Hand the best 3 with a named owner agent to `powerhouse_content_recommendations` or sales only through existing producers. Do not invent probabilities or euro values.
5. **Measure and learn.** Every improvement states hypothesis, baseline, metric and a review date at least 14 days out; decision KEEP, ROLLBACK or NO_ACTION_EVIDENCE_INSUFFICIENT. Judge expired ones first and let the result steer today's choice. Fewer than 30 observations is no conclusion.
6. **Deliver.** Branch and PR with the closure set (`brain/learning`, `docs/changes`, `docs/development-ledger-events`, `tests/brain-*`) and the PR fields from the delivery skill. Before opening the PR run `node tools/delivery/pr-admission-preflight.mjs --body-file <body.md>` (errors block, advisories are read); the PR body keeps `Change-Scope` on one line. Merge only on green required checks on the exact head. Read production back before saying live.
7. **Record.** Update START HIER: what was closed, what was built, evidence, what is open.

## Boundaries
No new scheduler or publisher. No check, gate or threshold lowered. No `human_approved`. No outreach without recipient authority. No invented outcomes. No private person or company data to public AI beyond approved use. Publishing goes through the existing chain, never via Make. Everything built is in English; the report to Arthur is in Dutch.

## Report (max 6 lines, Dutch)
Closed candidates, the improvement shipped (with link and proof), opportunity counts with real value, what is open.

## Team rules
- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.

## Incidents
INCIDENT_PROTOCOL: agents-skills-register-and-self-fix-v1. On any error: register it with `public.brain_observe_failure` (cause, owner, next action), repair the existing owner, verify with a real run, then close. Never report success while the incident is open.
