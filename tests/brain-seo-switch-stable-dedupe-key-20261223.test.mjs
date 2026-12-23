import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(new URL('../supabase/migrations/20261223140000_seo_switch_action_stable_dedupe_key_v1.sql', import.meta.url), 'utf8');

test('seo-switch dedupe key no longer contains the run date', () => {
  assert.match(sql, /\$new\$'growth-play:seo-switch:'\|\|md5\(p\.trigger_type\)\$new\$/);
  const newKey = sql.match(/\$new\$(.*?)\$new\$/s)[1];
  assert.doesNotMatch(newKey, /p_run_date/);
});

test('migration patches only the expected expression and refuses to guess', () => {
  assert.match(sql, /raise exception 'seo-switch dedupe key expression not found/);
  assert.match(sql, /replace\(v_def, v_old, v_new\)/);
});

test('migration never deletes or updates existing rows', () => {
  assert.doesNotMatch(sql, /\b(delete\s+from|update\s+public\.|truncate)\b/i);
});
