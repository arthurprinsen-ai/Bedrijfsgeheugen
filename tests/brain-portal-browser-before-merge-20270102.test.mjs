import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkPortalUxNorm } from '../scripts/brain/portal-ux-norm-check.mjs';
import { DEFAULT_AGENT_TEAM } from '../platform/agents/agent-team.mjs';
import { resolveRequest } from '../tools/ci/serve-portal-candidate.mjs';

const root = resolve('.');

test('the required portal lane taps through the candidate before a merge', () => {
  const lane = readFileSync('.github/workflows/lane-portal.yml', 'utf8');
  const job = lane.slice(lane.indexOf('\n  browser:'));
  assert.match(job, /ref: \$\{\{ inputs\.head_sha \}\}/);
  assert.match(job, /serve-portal-candidate\.mjs/);
  assert.match(job, /portal-v2-production-\*\.spec\.js/);
  assert.doesNotMatch(job, /continue-on-error|bedrijfsgeheugen\.nl|\|\| true/);
});

test('the candidate server knows the portal routes and stays inside the repository', () => {
  for (const path of ['/portal-v2/', '/portaal/demo', '/klantportaal']) assert.equal(resolveRequest(path, root), `${root}/portal-v2/index.html`, path);
  for (const path of ['/../etc/passwd', '/%2e%2e/%2e%2e/etc/passwd', '/.git/config', '/api/portal-state']) assert.equal(resolveRequest(path, root), null, path);
});

test('the daily check catches a leaking signal, a second scheduler and a remote voice', () => {
  assert.deepEqual(checkPortalUxNorm().violations, []);
  const rules = options => checkPortalUxNorm(options).violations.map(item => item.rule);
  assert.deepEqual(rules({ message: items => items.length ? { count: items.length, title: items[0].title } : null }), ['lock-screen-shows-no-customer-detail']);
  assert.deepEqual(rules({ message: items => ({ count: items.length }) }), ['nothing-waiting-is-no-message']);
  assert.deepEqual(rules({ heartbeat: '' }), ['signals-use-existing-heartbeat']);
  assert.deepEqual(rules({ pickVoice: voices => voices[0] }), ['voice-stays-on-device']);
});

test('the agents that own the portal carry the lessons', () => {
  const tasks = id => DEFAULT_AGENT_TEAM.find(agent => agent.id === id).tasks.join(' ');
  assert.match(tasks('agent-website-ux'), /every-registered-portal-page.*all-portal-browser-specs.*one-attention-source/);
  assert.match(tasks('agent-code-quality'), /own-colors-own-disclosure/);
});
