import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assessDailyPublicationRecovery,assessPreventivePublicationReadiness} from '../supabase/functions/_shared/daily-publication-recovery.mjs';

const runDate='2027-01-01',now='2027-01-01T11:00:00Z';
const live=o=>o.status==='LIVE_PROVEN'&&Boolean(o.external_id);
const decisions=['linkedin_personal','linkedin_company','blog','instagram_company','email_newsletter']
  .map(channel=>({channel,decision:'publish',state:'decided',scheduled_for:'2027-01-01T07:00:00Z',delivery_evidence:{}}));
const skipped=(evidence={})=>({channel:'instagram',status:'SKIPPED',external_id:null,
  evidence:{decision:'NO_PUBLISH',decision_code:'REPEATED_SCENE',veto:{active:true},...evidence}});
const day=instagram=>['linkedin_personal','linkedin_company','blog']
  .map(channel=>({channel,status:'LIVE_PROVEN',external_id:channel})).concat(instagram);
const overdue=instagram=>assessDailyPublicationRecovery({runDate,now,obligations:day(instagram),decisions,isTerminal:live})
  .overdue.map(x=>x.channel);

test('a recorded no-publish decision is not a missed publication',()=>{
  assert.deepEqual(overdue(skipped()),['email_newsletter']);
  const early=assessPreventivePublicationReadiness({runDate,now,obligations:day(skipped()),decisions,isTerminal:live});
  assert.equal(early.atRisk.some(x=>x.channel==='instagram'),false);
  assert.equal(early.ready.find(x=>x.channel==='instagram').proof,'RECORDED_NO_PUBLISH_DECISION');
});
test('an incomplete decision, a block or silence still counts as missed',()=>{
  assert.ok(overdue(skipped({decision_code:''})).includes('instagram'));
  assert.ok(overdue(skipped({veto:{active:false}})).includes('instagram'));
  assert.ok(overdue({...skipped(),status:'BLOCKED'}).includes('instagram'));
  assert.ok(overdue({channel:'instagram',status:'PLANNED',external_id:null}).includes('instagram'));
});
test('the newsletter stays listed as an action only the owner can take',()=>{
  const item=assessDailyPublicationRecovery({runDate,now,obligations:day(skipped()),decisions,isTerminal:live}).overdue[0];
  assert.equal(item.code,'EMAIL_CANONICAL_AUTHORIZATION_REQUIRED');
  assert.equal(item.requiresAuthorization,true);
});

const sql=readFileSync(new URL('../supabase/migrations/20270101123000_blog_proof_and_owner_boundary_v1.sql',import.meta.url),'utf8');
test('the blog counts only with its complete own live proof',()=>{
  for(const rule of ["channel='blog'","live_proven_at IS NOT NULL","delivery_ref=external_id","'netlify_deploy_id'=external_id",
    "'public_http_status'='200'","'public_canonical'=canonical_url","'github_merge_sha' ~","'netlify_production_sha' ~"])
    assert.ok(sql.includes(rule),rule);
});
test('waiting for the owner is never success and allows nothing else to be open',()=>{
  for(const rule of ["'{recovery,overdue}')=1","(g->>'blocked')::integer=0","'recent_overdue')::integer=0","interval '90 minutes'"])
    assert.ok(sql.includes(rule),rule);
  assert.doesNotMatch(sql,/'GREEN'/);
});
test('the change refuses an unknown or already changed function body',()=>{
  assert.equal((sql.match(/SOURCE_DRIFT/g)||[]).length,2);
  assert.match(sql,/strpos\(d,'OWNER_EMAIL_AUTHORIZATION_PENDING'\)>0/);
});
