import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('one commercial goal is recorded for all agents', () => {
  const star = JSON.parse(readFileSync('config/growth-north-star-v1.json', 'utf8'));
  assert.match(star.single_commercial_goal.statement, /100000 human visitors per month and EUR 1000000 revenue per month/);
  assert.equal(star.single_commercial_goal.status, 'UNPROVEN_TARGET');
  assert.match(readFileSync('AGENTS.md', 'utf8'), /100\.000 bezoekers per maand en € 1 mln omzet per maand/);
  assert.match(readFileSync('.agents/skills/powerhouse-agent-team/SKILL.md', 'utf8'), /One commercial goal for all 12 agents/);
});
