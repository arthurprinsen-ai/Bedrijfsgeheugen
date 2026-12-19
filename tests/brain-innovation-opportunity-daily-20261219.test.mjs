import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const skill = readFileSync('.agents/skills/powerhouse-innovation-opportunity/SKILL.md', 'utf8');
const team = readFileSync('.agents/skills/powerhouse-agent-team/SKILL.md', 'utf8');

test('innovation duty is daily and executed, not a weekly proposal', () => {
  assert.doesNotMatch(team, /at most one small experiment proposal per week/);
  assert.match(team, /innovation \| one implemented, differentiating improvement per day/);
});

test('the skill closes backlog on evidence and keeps every gate', () => {
  for (const rule of [/powerhouse_optimization_candidate_v1/, /Never mark anything closed without evidence/, /No new scheduler or publisher/, /No `human_approved`/, /Do not invent probabilities or euro values/, /at least 14 days/]) {
    assert.match(skill, rule);
  }
});
