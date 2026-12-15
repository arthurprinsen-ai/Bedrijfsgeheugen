import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const migration = readFileSync(new URL('../supabase/migrations/20261203185000_original_handoff_cockpit_identity_v1.sql', import.meta.url), 'utf8');

test('handoff family label cannot attach another obligation’s delivery proof', () => {
  assert.match(migration, /when obligation\.business_entity = 'original-provider-to-learning-chain'\s+then obligation\.id::text\s+else obligation\.business_entity/);
  assert.match(migration, /lo\.correlation_id=bo\.evidence_key/);
  assert.match(migration, /er\.obligation_key=bo\.evidence_key/);
  assert.match(migration, /rr\.obligation_key=bo\.evidence_key/);
});

test('open source handoffs expose their recorded next action until an operation owns it', () => {
  assert.match(migration, /bo\.state in \('OPEN', 'READY', 'RUNNING', 'BLOCKED'\)\s+and lo\.id is null\s+then coalesce\(nullif\(btrim\(bo\.evidence->>'next_action'\), ''\), na\.next_action\)/);
  assert.match(migration, /bo\.business_entity as obligation_key/);
  assert.match(migration, /with \(security_invoker = true\)/);
  assert.match(migration, /revoke all .* from public, anon, authenticated/);
});
