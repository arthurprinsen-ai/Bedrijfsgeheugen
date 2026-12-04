import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL(
  '../supabase/migrations/20261204214400_original_cro_owner_handoff_projection_v1.sql',
  import.meta.url,
), 'utf8');

test('only the existing original CRO operation can match the fallback', () => {
  const match = migration.match(/OR \(bo\.id =[\s\S]+?(?=\s+ORDER BY)/)?.[0];
  assert.ok(match);
  assert.match(match, /24ebb044-1af9-40ea-ab42-ec974fbe7948/);
  assert.match(match, /a0807c7b-b7d6-43e2-b934-7b18024a407a/);
  assert.match(match, /o1\.capability_id = 'agent:agent-growth-market'/);
  assert.match(match, /o1\.change_id = bo\.change_id/);
  assert.match(match, /o1\.payload_sha256 = bo\.payload_sha256/);
  assert.match(match, /original_owner_decision,source_revision.*bo\.evidence->>'source_revision'/);
});

test('the fallback stays in review while the authoritative route retains precedence', () => {
  assert.match(migration, /o\.correlation_id IS DISTINCT FROM bo\.business_entity THEN 'BLOCKED_REVIEW'[\s\S]+?WHEN o\.id IS NULL THEN 'PLAN'[\s\S]+?WHEN o\.status = 'PLANNED'::text THEN 'DISPATCH'/);
  assert.match(migration, /ORDER BY \(o1\.correlation_id = bo\.business_entity\) DESC/);
  assert.match(migration, /CREATE OR REPLACE VIEW public\.powerhouse_control_plane_next_action_v1\s+WITH \(security_invoker=true\)/);
  assert.doesNotMatch(migration, /\bGRANT\b|\bINSERT INTO\b|\bUPDATE public\./i);
});
