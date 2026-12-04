import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';

const sql = readFileSync(new URL('../supabase/migrations/20261204213500_cro_planner_original_intake_v1.sql', import.meta.url), 'utf8');

test('uses the exact reviewed CRO migration and refuses a changed base view', () => {
  const originalReview = sql.replace('REVOKE ALL ON public.powerhouse_control_plane_next_action_v1 FROM PUBLIC, anon, authenticated;\n\n', '');
  assert.equal(createHash('sha256').update(originalReview).digest('hex'),
    '0c1a3c310c98819b8190bd9fdb0e1adf264b514324755b810f12e3e00a0e37b0');
  assert.match(sql, /pg_get_viewdef[\s\S]*IS DISTINCT FROM[\s\S]*CONTROL_PLANE_VIEW_REVIEW_BASE_CHANGED/);
});

test('recognizes the exact owner decision and keeps the mismatched route blocked for review', () => {
  assert.match(sql, /bo\.owner = 'original-agent:cro'[\s\S]*IS DISTINCT FROM bo\.business_entity THEN 'BLOCKED_REVIEW'/);
  assert.match(sql, /o1\.capability_id = 'agent:agent-growth-market'/);
  assert.match(sql, /o1\.payload_sha256 = bo\.payload_sha256/);
  assert.match(sql, /source_revision.* = bo\.evidence->>'source_revision'/);
  assert.match(sql, /ORDER BY \(o1\.correlation_id = bo\.business_entity\) DESC/);
  assert.match(sql, /WITH \(security_invoker=true\)/);
  assert.match(sql, /REVOKE ALL ON public\.powerhouse_control_plane_next_action_v1 FROM PUBLIC, anon, authenticated;/);
  assert.doesNotMatch(sql, /^\s*(GRANT|INSERT|UPDATE|DELETE)\b/im);
});
