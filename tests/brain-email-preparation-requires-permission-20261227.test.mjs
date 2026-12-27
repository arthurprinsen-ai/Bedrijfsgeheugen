import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const sql=await read('supabase/migrations/20261227233000_email_preparation_requires_permission_v1.sql');
const guard=await read('supabase/functions/_shared/outreach-human-copy-guard.mjs');
const patches=[...sql.matchAll(/\((\d),'([^']+)',\s*\$o\$([\s\S]*?)\$o\$,\s*\$n\$([\s\S]*?)\$n\$\)/g)].map(m=>({fn:m[2],old:m[3],next:m[4]}));
const bases={
  'public.powerhouse_prepare_connection_email_activation_v1(date,integer)':await read('supabase/migrations/20261027171500_connection_email_activation_v1.sql'),
  'public.powerhouse_prepare_connection_relationship_email_v1(date,integer)':await read('supabase/migrations/20261119090000_connection_relationship_email_activation_v1.sql'),
  'public.powerhouse_email_execution_watchdog_v1(timestamptz)':await read('supabase/migrations/20261110120000_powerhouse_outreach_research_wait_handoff_v1.sql')
};

test('both producers require recorded permission before an action is written',()=>{
  assert.equal(patches.length,6);
  for(const fn of Object.keys(bases).slice(0,2)){
    let def=bases[fn];
    for(const p of patches.filter(p=>p.fn===fn)){assert.equal(def.split(p.old).length-1,1,fn);def=def.replace(p.old,()=>p.next);}
    const check=def.indexOf('powerhouse_has_commercial_email_permission_v1(c.extra)');
    assert.ok(check>0&&check<def.indexOf('insert into public.powerhouse_sales_actions'));
    assert.match(def,/human_approved/);assert.match(def,/powerhouse_email_contact_suppressions/);
  }
});

test('every condition of the sender rule is in the database rule',()=>{
  const rule=guard.slice(guard.indexOf('export function hasDocumentedCommercialEmailAuthority'),guard.indexOf('export function classifyFounderOutreachSegment'));
  const helper=sql.slice(0,sql.indexOf('do $patch$'));
  for(const key of ['approval_revoked','email_marketing_permission','observed_at','granted_at','recorded_at','evidence_ref','explicit_opt_in','commercial_email',
    'existing_customer_soft_opt_in','existing_customer_verified','similar_products_or_services','opt_out_offered_at_collection','opt_out_available_now','transaction_ref'])
    assert.ok(rule.includes(key)&&helper.includes(key),key);
  assert.match(rule,/length<12/);assert.match(helper,/<12 then return false/);
  assert.match(rule,/length>=5/);assert.match(helper,/>=5/);
  assert.match(helper,/>now\(\) then return false/);
});

test('without permitted contacts the health row stays a warning and says why',()=>{
  const fn='public.powerhouse_email_execution_watchdog_v1(timestamptz)';
  const mine=patches.filter(p=>p.fn===fn);assert.equal(mine.length,2);
  for(const p of mine)assert.equal(bases[fn].split(p.old).length-1,1);
  assert.match(mine[0].next,/No contact has a recorded email permission; nothing is prepared or sent\./);
  assert.match(mine[1].next,/'authorized_recipients'/);
  // Only a proven delivery is healthy; an empty queue never is.
  assert.match(bases[fn],/not in \('PROVIDER_DELIVERY_PROVEN_OUTCOME_LEARNING_SEPARATE'\) then 'waarschuwing'/);
  assert.doesNotMatch(sql,/v_status/);
});

test('the migration records no permission, sends nothing and opens nothing',()=>{
  assert.doesNotMatch(sql,/\b(update|delete from|insert into)\b|http_post|cron\.schedule/i);
  assert.match(sql,/revoke all on function public\.powerhouse_has_commercial_email_permission_v1\(jsonb\) from public,anon,authenticated/);
  assert.match(sql,/EMAIL_PERMISSION_PATCH_BASE_CHANGED/);
});
