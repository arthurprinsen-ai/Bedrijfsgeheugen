import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql=readFileSync(new URL('../supabase/migrations/20261130111000_company_name_lookup_indexes_v2.sql',import.meta.url),'utf8');
const statements=sql.split('\n').filter(line=>!line.startsWith('--')).join('\n');

test('historical replay: indexes use the whitespace pattern the consumers query',()=>{
  assert.equal((statements.match(/'\\s\+'/g)||[]).length,2);
  assert.ok(!statements.includes("'\\\\s+'"),'double backslash never matches the queried expression');
});

test('shadow: additive only, no data or object removal',()=>{
  assert.doesNotMatch(statements,/\b(insert|update|delete|drop|truncate|alter)\b\s/i);
  assert.equal((statements.match(/create index if not exists/g)||[]).length,2);
});

test('canary: both lookup tables are covered with the queried columns',()=>{
  assert.match(statements,/on public\.powerhouse_runtime_events\s+\(lower\(regexp_replace\(trim\(coalesce\(company_key,''\)\)/);
  assert.match(statements,/on public\.powerhouse_predictive_signals\s+\(lower\(regexp_replace\(trim\(entity_key\)/);
  assert.match(statements,/where entity_scope = 'company'/);
});
