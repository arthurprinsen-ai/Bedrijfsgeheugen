import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const sql = read('supabase/migrations/20270102210000_post_follows_its_own_publication_v1.sql');
const selection = sql.slice(sql.indexOf('$new$') + 5, sql.lastIndexOf('$new$'));

test('the publication record comes before any choice by date', () => {
  const own = selection.indexOf('from public.content_publication_obligations o');
  const byDay = selection.indexOf('e.calendar_date = v_date');
  assert.ok(own > 0 && byDay > own);
  assert.match(selection, /o\.external_id = new\.external_post_id and o\.published_at is not null/);
});

test('an existing link beats a later update of another experiment', () => {
  const order = selection.slice(selection.lastIndexOf('order by'));
  assert.ok(order.indexOf('k.post_key is not null') < order.indexOf('e.updated_at'));
});

test('an experiment for another channel is never linked', () => {
  assert.match(selection, /coalesce\(e\.comparison_scope->>'kanaal', new\.channel_kind, ''\) = coalesce\(new\.channel_kind, ''\)/);
});

test('an unreviewed live function is not overwritten, and no post text or metric changes', () => {
  assert.match(sql, /RAISE EXCEPTION 'SYNC_SOCIAL_POST_CONTENT_CHAIN_CHANGED/);
  const repair = sql.slice(sql.indexOf('UPDATE public.bg_post_kenmerken'));
  assert.deepEqual([...repair.slice(0, repair.indexOf('FROM')).matchAll(/(\w+) = /g)].map(m => m[1]),
    ['experiment_id', 'commercial_hypothesis', 'source_signal', 'bijgewerkt_op']);
});

test('the skills hold the rule', () => {
  assert.match(read('skills/powerhouse-experiment-calendar-closure.md'), /Kies nooit op `updated_at`/);
  assert.match(read('.agents/skills/powerhouse-agent-team/SKILL.md'), /search every reader of the columns it touches/);
});
