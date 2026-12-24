import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const skill of ['powerhouse-innovation-opportunity', 'powerhouse-agent-team']) {
  test(`${skill} tells agents to run the PR admission preflight`, () => {
    const text = readFileSync(new URL(`../.agents/skills/${skill}/SKILL.md`, import.meta.url), 'utf8');
    assert.match(text, /tools\/delivery\/pr-admission-preflight\.mjs --body-file/);
  });
}
