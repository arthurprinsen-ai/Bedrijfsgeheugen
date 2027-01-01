import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../supabase/migrations/'+name,import.meta.url),'utf8');
const body=sql=>{const i=sql.indexOf('create or replace function public.powerhouse_loop_wait_evidence_v1');return sql.slice(i,sql.indexOf('$function$;',i));};
const before=body(read('20270101100000_loop_waiting_versus_failure_v1.sql'));
const sql=read('20270101113000_loop_wait_late_daily_sources_v1.sql');
const after=body(sql);

test('each own source is judged on its latest good row of the last two days',()=>{
  assert.match(after,/metric_date between v_day-2 and v_day/);
  assert.match(after,/not exists \(select 1 from public\.powerhouse_growth_source_daily_v1/);
  assert.match(after,/and v_bad=0/);
});
test('every other rule is unchanged',()=>{
  const cut=s=>s.slice(0,s.indexOf('into v_bad')).split('\n').slice(0,-2).join('\n');
  const tail=s=>s.slice(s.indexOf("v_waiting := coalesce(g->>'consumer_ack_exact'"));
  assert.equal(tail(after),tail(before));
  assert.ok(cut(before).startsWith(cut(after).slice(0,4000)));
});
test('access stays with the service role',()=>{
  assert.match(sql,/revoke all on function[^;]+from public,anon,authenticated;/);
  assert.equal(/grant[^;]*\b(anon|authenticated)\b/i.test(sql),false);
});
