import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../supabase/migrations/', import.meta.url);
const name = 'powerhouse_unit_economics_v1';
const creates = new RegExp(`create\\s+or\\s+replace\\s+view\\s+public\\.${name}\\b`, 'i');
// Always judge the newest definition, so a later migration cannot bring the fault back.
const latest = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
  .map((f) => readFileSync(new URL(f, dir), 'utf8')).filter((sql) => creates.test(sql)).at(-1);
const view = latest.slice(latest.search(creates), latest.indexOf(';', latest.search(creates)));

test('unit economics selects a status that an action can really have', () => {
  const allowed = ['suggested', 'prepared', 'waiting', 'done', 'skipped', 'expired', 'error'];
  const used = [...view.matchAll(/\bstatus\s*=\s*'([a-z_]+)'/g)].map((m) => m[1]);
  assert.deepEqual(used, ['done']);
  assert.ok(used.every((s) => allowed.includes(s)));
});

test('costs come from the economics table and unknown is not zero', () => {
  assert.match(view, /FROM public\.powerhouse_action_economics/);
  assert.match(view, /sum\(e\.observed_cost_eur\)::numeric AS observed_cost_eur/);
  assert.match(view, /count\(e\.provider_cost_eur\)\+count\(e\.external_cost_eur\)>0/);
  assert.match(view, /count\(e\.observed_cost_eur\)=count\(\*\) AND sum/);
  assert.match(view, /'partial'/);
});

test('the cfo handoff counts only rows with a cost and both views stay private', () => {
  assert.match(latest, /WHERE powerhouse_unit_economics_v1\.observed_cost_eur IS NOT NULL/);
  assert.match(latest, /UNIT_ECONOMICS_HANDOFF_ANCHOR_NOT_UNIQUE/);
  for (const v of [name, 'powerhouse_agent_handoff_status_v1']) {
    assert.match(latest, new RegExp(`VIEW public\\.${v}\\s+WITH \\(security_invoker=true\\)`));
    assert.ok(latest.includes(`REVOKE ALL ON public.${v} FROM PUBLIC,anon,authenticated;`));
  }
});
