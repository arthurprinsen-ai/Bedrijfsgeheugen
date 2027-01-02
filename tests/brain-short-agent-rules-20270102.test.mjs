import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const rules = readFileSync('AGENTS.md', 'utf8');

test('the rules every agent loads stay small enough to be read', () => {
  assert.ok(rules.length <= 12000, `AGENTS.md has ${rules.length} characters; move topic rules to their skill or test`);
  assert.ok(rules.slice(0, 600).includes('docs/brain/groen-draaiboek.md'));
});

test('every file the rules point to exists', () => {
  const paths = [...rules.matchAll(/`((?:\.agents|docs|brain|config|site|supabase|tools)\/[\w./-]+\.(?:md|json|mjs))`/g)].map(m => m[1]);
  assert.ok(paths.length >= 12);
  for (const path of paths) assert.ok(existsSync(path), path);
});

test('the earlier rules are kept and remain binding', () => {
  const archive = readFileSync('docs/brain/agent-rules-archive-2026.md', 'utf8');
  assert.ok(archive.length > 300000);
  assert.match(rules, /agent-rules-archive-2026\.md` en blijven gelden/);
});

test('rules and team skill name the same enforced limits', () => {
  const skill = readFileSync('.agents/skills/powerhouse-agent-team/SKILL.md', 'utf8');
  for (const text of [rules, skill]) for (const term of ['powerhouse_agent_tasks_v1', 'AGENT_TASK', 'CANCELLED']) assert.ok(text.includes(term), term);
});
