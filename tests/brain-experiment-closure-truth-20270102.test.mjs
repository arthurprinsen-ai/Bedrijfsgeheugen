import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const sql = read('supabase/migrations/20270102180000_experiment_closure_truth_v1.sql');
const fn = sql.slice(sql.indexOf('CREATE OR REPLACE FUNCTION'), sql.indexOf('END $$;'));
const unstarted = fn.slice(fn.indexOf("NOT LIKE 'rci-%'") - 900);

test('not carried out is only the fallback, after duplicate and publication evidence', () => {
  const at = s => fn.indexOf(`THEN '${s}'`);
  assert.ok(at('dubbele_kalenderregel') > 0);
  assert.ok(at('uitgevoerd_zonder_meetpunt') > at('dubbele_kalenderregel'));
  assert.ok(fn.indexOf("ELSE 'verlopen_zonder_uitvoering'") > at('uitgevoerd_zonder_meetpunt'));
  assert.match(fn, /social_posts p ON p\.post_id = k\.post_key/);
  assert.match(fn, /content_publication_obligations o/);
});

test('a planned experiment outside the calendar ends, but approved and controlled ones stay', () => {
  for (const guard of ["e.status = 'PLANNED' AND e.besluit IS NULL", "IS DISTINCT FROM 'controlled_only'", 'e.looptijd_dagen > 0', 'make_interval(days => e.looptijd_dagen) < p_now', 'AND NOT EXISTS (']) {
    assert.ok(unstarted.includes(guard), guard);
  }
});

test('closing never claims, starts or approves anything', () => {
  assert.deepEqual([...new Set([...fn.matchAll(/SET status = '(\w+)'/g)].map(m => m[1]))], ['INSUFFICIENT_EVIDENCE']);
  assert.doesNotMatch(fn, /'COMPLETE'|'ROLLED_BACK'|'goedgekeurd'|revenue_learnings|learning_id/);
  assert.doesNotMatch(sql, /DELETE FROM|cron\.schedule|net\.http_post/i);
});

test('the previous decision can be recovered', () => {
  assert.match(fn, /'previous_besluit', x\.besluit/);
  assert.match(fn, /'previous_status', e\.status/);
});

test('the health view keeps its columns and shows the group that was missed', () => {
  const view = sql.slice(sql.indexOf('CREATE OR REPLACE VIEW'));
  const order = ['stale_planned', 'stale_active', 'stale_unstarted', 'not_carried_out', 'duplicate_rows'].map(c => view.indexOf(`AS ${c}`));
  assert.ok(order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])));
  assert.match(sql, /REVOKE ALL ON FUNCTION[^;]+FROM public, anon, authenticated/);
});
