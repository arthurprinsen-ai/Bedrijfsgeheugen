import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const agents = readFileSync('docs/brain/agent-rules-archive-2026.md', 'utf8');
const start = agents.indexOf('GROEIDOEL 12 MAANDEN');
const section = agents.slice(start, agents.indexOf('\n## ', start + 10));

test('the growth goal is the first section every agent reads', () => {
  assert.ok(start > 0 && agents.slice(0, start).split('\n').filter((l) => l.startsWith('## ')).length === 1);
});

test('the goal is framed as ambition with guardrails against fake growth', () => {
  assert.match(section, /100\.000 bezoekers/);
  assert.match(section, /€ 10 mln/);
  assert.match(section, /ambitie en geen prognose/);
  assert.match(section, /nepverkeer/);
});

test('the section points agents at existing stores and the human-traffic filter', () => {
  for (const store of ['bg_interacties', 'is_robot=false', 'growth_events', 'bg_zoekprestaties', 'growth_outcomes', 'revenue_learnings', 'social_learnings']) {
    assert.ok(section.includes(store), store);
  }
});
