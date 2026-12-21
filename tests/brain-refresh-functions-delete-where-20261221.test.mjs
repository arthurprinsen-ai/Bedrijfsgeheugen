import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// PostgREST runs as `authenticator` with pg_safeupdate preloaded: a bare DELETE inside a function
// called over REST fails with 21000. The latest definition of each refresh function must use WHERE.
const DIR = 'supabase/migrations';
const FUNCS = [
  'powerhouse_refresh_revenue_intelligence_snapshot_v1',
  'powerhouse_refresh_freshness_contradiction_cache_v1',
];

function latestBody(name) {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort();
  let body = null;
  for (const f of files) {
    const sql = readFileSync(`${DIR}/${f}`, 'utf8');
    const re = new RegExp(`create or replace function public\\.${name}\\(\\)[\\s\\S]*?\\$function\\$;`, 'gi');
    for (const m of sql.matchAll(re)) body = m[0];
  }
  return body;
}

for (const name of FUNCS) {
  test(`${name}: latest definition has no bare DELETE`, () => {
    const body = latestBody(name);
    assert.ok(body, `no definition found for ${name}`);
    const deletes = body.match(/delete\s+from\s+[^;]+;/gi) || [];
    assert.ok(deletes.length >= 1, 'expected a delete statement');
    for (const d of deletes) assert.match(d, /\bwhere\b/i, `bare DELETE: ${d}`);
  });
}
