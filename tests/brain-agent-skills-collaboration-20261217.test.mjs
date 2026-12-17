import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../.agents/skills/', import.meta.url);

test('every agent skill points to the team rules and the handoff watch', () => {
  const skills = readdirSync(root).filter(name => name !== 'powerhouse-agent-team' && existsSync(new URL(`${name}/SKILL.md`, root)));
  assert.ok(skills.length > 0);
  for (const name of skills) {
    const text = readFileSync(new URL(`${name}/SKILL.md`, root), 'utf8');
    assert.match(text, /powerhouse-agent-team\/SKILL\.md/, name);
    assert.match(text, /powerhouse-handoff-watch-v1/, name);
    assert.match(text, /Never bypass a gate/, name);
  }
});
