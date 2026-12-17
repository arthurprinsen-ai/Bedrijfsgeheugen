import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const skill = fs.readFileSync(new URL('../.agents/skills/powerhouse-agent-team/SKILL.md', import.meta.url), 'utf8');

test('the agent team skill tells agents how to unblock without bypassing gates', () => {
  const section = skill.slice(skill.indexOf('## Stuck or blocked work'));
  for (const rule of [/another session/, /never force-push/, /read production back/, /Never bypass a gate/]) {
    assert.match(section, rule);
  }
});
