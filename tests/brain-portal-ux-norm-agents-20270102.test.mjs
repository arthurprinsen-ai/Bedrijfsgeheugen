import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { DEFAULT_AGENT_TEAM } from '../platform/agents/agent-team.mjs';

const NORM = 'docs/brain/portaal-ux-norm.md';
const agent = id => DEFAULT_AGENT_TEAM.find(item => item.id === id);

test('the UX agent checks portal pages and code quality can refuse them', () => {
  assert.ok(agent('agent-website-ux').tasks.some(task => /portal-ux-norm/.test(task)));
  assert.ok(agent('agent-website-ux').playbooks.includes('portal-page-ux-norm-check'));
  assert.ok(agent('agent-code-quality').tasks.some(task => /portal-page.*ux-norm/.test(task)));
});

test('every skill that sends work to a portal page points to the norm', () => {
  assert.ok(existsSync(NORM));
  const missing = readdirSync('.agents/skills').filter(name => {
    const file = `.agents/skills/${name}/SKILL.md`;
    if (!existsSync(file)) return false;
    const text = readFileSync(file, 'utf8');
    return /portal-v2\/\?page=/.test(text) && !text.includes(NORM);
  });
  assert.deepEqual(missing, []);
  for (const file of ['AGENTS.md', 'skills/website-portal-coherence.md']) assert.ok(readFileSync(file, 'utf8').includes(NORM), file);
});
