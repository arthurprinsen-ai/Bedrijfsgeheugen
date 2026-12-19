import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('autonomy and cooperation rule is recorded without lowering gates', () => {
  const skill = readFileSync('.agents/skills/powerhouse-agent-team/SKILL.md', 'utf8');
  assert.match(skill, /Autonomy and cooperation rule/);
  assert.match(skill, /never end a run with a question/);
  assert.match(skill, /Autonomy never lowers a gate, invents an outcome, or sets `human_approved`/);
  assert.match(readFileSync('AGENTS.md', 'utf8'), /Alle agents handelen zelfstandig én samen/);
});
