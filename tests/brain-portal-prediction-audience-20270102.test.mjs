import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isPowerhouseAdmin } from '../platform/auth/powerhouse-admin.mjs';

const api = readFileSync(new URL('../netlify/functions/portal-prediction-intelligence.mjs', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../portal-v2/foresight-context-ui.js', import.meta.url), 'utf8');

test('the improvement loop is read for the owner only', () => {
  assert.match(api, /isPowerhouseAdmin\(user\)\?await readSelfImprovement\(key\):null/);
  assert.equal(isPowerhouseAdmin({ id: 'customer', app_metadata: { roles: ['customer'] } }), false);
  assert.equal(isPowerhouseAdmin({ id: 'customer', user_metadata: { roles: ['admin'] } }), false);
  assert.equal(isPowerhouseAdmin({ id: 'owner', app_metadata: { roles: ['admin'] } }), true);
});

test('a failed read never returns the provider message', () => {
  assert.doesNotMatch(api, /return json\(\{[^}]*message:/);
});

test('the page leaves the panel out when there is nothing to show', () => {
  assert.match(ui, /if\(!s\|\|typeof s!=='object'\)return '';/);
});
