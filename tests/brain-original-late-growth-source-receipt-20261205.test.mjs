import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL(
  '../supabase/migrations/20261205075100_original_late_growth_source_receipt_v1.sql',
  import.meta.url,
), 'utf8');

test('only matching superseded receipts can enter the original bounded recovery', () => {
  const selector = migration.match(/SELECT candidate\.business_period::date[\s\S]+?(?=\s+LOOP)/)?.[0];
  assert.ok(selector);
  assert.match(selector, /previous_consumer_ack,accepted.*'true'/);
  assert.match(selector, /previous_consumer_ack,consumed_revision.*previous_source_revision/);
  assert.match(selector, /archive\.source_count>=8/);
  assert.match(selector, /archive\.revision=candidate\.evidence->>'source_revision'/);
  assert.match(selector, /ORDER BY updated_at,id\s+LIMIT 2/);
  assert.match(migration, /FOR UPDATE;[\s\S]+?IF v_historical AND NOT EXISTS/);
  assert.match(migration, /IF v_historical AND NOT v_accepted THEN\s+RAISE EXCEPTION 'HISTORICAL_GROWTH_REVISION_READBACK_MISMATCH'/);
});

test('accepting source evidence never promotes historical or unmatched CRO advice', () => {
  assert.match(migration, /WHEN v_historical THEN 'HISTORICAL_SOURCE_RECEIPT_ONLY'/);
  assert.match(migration, /WHEN v_views>=10 THEN 'WAIT_COMPARABLE_CONSENTED_CRO_SAMPLE'/);
  assert.match(migration, /'comparable_consent_cohort_verified',false/);
  assert.match(migration, /'actual_experiment_not_claimed',true/);
  assert.doesNotMatch(migration, /PROPOSE_REVERSIBLE_(CTA_VISIBILITY|CONTACT_FORM_FRICTION)|cron\.schedule\s*\(/);
});

test('the existing functions retain service-only execution', () => {
  assert.match(migration, /REVOKE EXECUTE ON FUNCTION public\.powerhouse_daily_source_consume_v1\(date\) FROM PUBLIC, anon, authenticated;/);
  assert.match(migration, /REVOKE EXECUTE ON FUNCTION public\.powerhouse_content_closed_loop_tick_v1\(timestamp with time zone\) FROM PUBLIC, anon, authenticated;/);
  assert.doesNotMatch(migration, /\bGRANT\s+EXECUTE\b/i);
});
