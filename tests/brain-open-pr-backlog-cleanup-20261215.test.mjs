import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const playbook = readFileSync(new URL('../docs/brain/groen-draaiboek.md', import.meta.url), 'utf8');

test('green playbook documents the open PR backlog cleanup route', () => {
  assert.match(playbook, /## 8\. Open-PR-achterstand opruimen/);
  for (const needle of ['TERMINAL_CANDIDATE_MUTATED_WITHOUT_LEASE_TRANSITION', 'Writer-Lease-Head', 'reset_branch', 'release.json', '-F body=@bestand']) {
    assert.ok(playbook.includes(needle), `missing ${needle}`);
  }
});
