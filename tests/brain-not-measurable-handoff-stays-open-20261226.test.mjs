import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../supabase/migrations/'+name,import.meta.url),'utf8');
const broken=read('20261226190000_not_measurable_end_state_v1.sql');
const repair=read('20261226220000_not_measurable_handoff_stays_open_v1.sql');
const guard=read('20261113083000_original_one_chain_content_terminal_proof_guard_v1.sql');
const pairs=[...repair.matchAll(/v_old:=\$q\$([\s\S]*?)\$q\$;\s*v_new:=(?:v_old\|\|)?\$q\$([\s\S]*?)\$q\$;/g)].map(m=>[m[1],m[2]]);

test('the repair changes exactly the live expression that broke the terminal guard',()=>{
  assert.match(guard,/<> 'NO_PUBLISH_POLICY_ACK'/);
  const [oldState,newState]=pairs[0];
  assert.equal(broken.split(oldState).length,2);
  const fixed=broken.replace(oldState,newState).replace(pairs[1][0],pairs[1][1]);
  const cancelled=[...fixed.matchAll(/CASE WHEN ([^\n]*) THEN 'CANCELLED'/g)].map(m=>m[1]);
  assert.deepEqual(cancelled,['v_no_publish']);
  assert.match(fixed,/v_stage:='NOT_MEASURABLE_ACK'/);
});
test('a failed reconciliation becomes a counted error under the same hourly receipt',()=>{
  const [,failure]=pairs[2];
  assert.match(failure,/'original-handoff-assurance:'\|\|to_char\(date_trunc\('hour',p_now\)/);
  assert.match(failure,/'original_content_handoff_assurance','powerhouse-loop-assurance-v2'/);
  assert.match(failure,/'error',p_now,p_now/);
});
test('no gate, trigger, schedule or public access changes, and a missing expression stops the migration',()=>{
  assert.doesNotMatch(repair,/create\s+(or replace\s+)?trigger|drop\s|cron\.schedule|brain_guard_content_terminal_proof_v1/i);
  assert.equal((repair.match(/raise exception/g)||[]).length,3);
  assert.doesNotMatch(repair,/grant[^;]*\b(anon|authenticated)\b/i);
});
