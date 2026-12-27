import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {findAdministeredOrganization,mentionsOrganization} from '../supabase/functions/_shared/linkedin-organization-acl.mjs';
import {isLinkedInPostNotFound,classifyMissingPosts,isUnresolvableLegacyIdentity,settleMissingPostHandoffs} from '../supabase/functions/_shared/provider-post-availability.mjs';

const OURS='urn:li:organization:18234216';
const org=id=>({id,localizedName:'page '+id});

test('our page is found when LinkedIn lists another administered page first',async()=>{
  const pages=[org(144320152),org(18234216)];
  const found=await findAdministeredOrganization({first:pages[0],targetOrg:OURS,readPage:async start=>{
    if(!pages[start])throw new Error('No organizations found');
    return pages[start];
  }});
  assert.equal(found.verified,true);
  assert.equal(found.page.id,18234216);
  const direct=await findAdministeredOrganization({first:pages[1],targetOrg:OURS,readPage:()=>assert.fail('no extra read needed')});
  assert.equal(direct.reads,0);
});

test('a missing role stays unproven and the number of reads is bounded',async()=>{
  let reads=0;
  const absent=await findAdministeredOrganization({first:org(1),targetOrg:OURS,readPage:async()=>{reads++;return org(1);}});
  assert.equal(absent.verified,false);
  assert.ok(reads<=16);
  const denied=await findAdministeredOrganization({first:org(1),targetOrg:OURS,readPage:async()=>{throw new Error('403');}});
  assert.equal(denied.verified,false);
  assert.equal(mentionsOrganization({id:'118234216'},OURS),false,'a longer id is another page');
  assert.equal(mentionsOrganization({text:'about 18234216 things'},OURS),false);
  assert.equal(mentionsOrganization({id:1},''),false);
});

test('a removed post is not a failed measurement, unless access itself is unproven',()=>{
  const gone=new Error("LINKEDIN_LIST_REACTIONS:Entity not found. The entity URN 'urn:li:share:1' does not exist");
  assert.equal(isLinkedInPostNotFound(gone),true);
  for(const other of [null,new Error('COMPOSIO_HTTP_404'),new Error('LINKEDIN_LIST_REACTIONS:Forbidden'),new Error('timeout')])
    assert.equal(isLinkedInPostNotFound(other),false);
  assert.deepEqual(classifyMissingPosts({candidates:['a'],observed:7}),{notFound:['a'],failures:[]});
  assert.equal(classifyMissingPosts({candidates:['a'],observed:0}).failures.length,1);
});

test('only an old identity collision is set apart; a recent one stays a failure',()=>{
  const error=new Error('IG_LEGACY_ALIAS_NATIVE_PROOF_REQUIRED'),now=Date.parse('2026-12-27T00:00:00Z');
  assert.equal(isUnresolvableLegacyIdentity({error,publishedAt:'2026-09-29T07:15:50Z',now}),true);
  assert.equal(isUnresolvableLegacyIdentity({error,publishedAt:'2026-12-20T00:00:00Z',now}),false);
  assert.equal(isUnresolvableLegacyIdentity({error,publishedAt:'',now}),false);
  assert.equal(isUnresolvableLegacyIdentity({error:new Error('IG_INSIGHTS_UNAVAILABLE'),publishedAt:'2026-09-29T07:15:50Z',now}),false);
});

test('settling a removed post never touches another overdue post or claims a measurement',()=>{
  const handoff={overdue_count:2,recorded:6,results:[
    {stage:'PROVIDER_MEASUREMENT_HANDOFF_OVERDUE',external_id:'gone'},
    {stage:'PROVIDER_MEASUREMENT_HANDOFF_OVERDUE',external_id:'late'},
    {stage:'ALREADY_RECONCILED',external_id:'gone'}]};
  const settled=settleMissingPostHandoffs(handoff,['gone']);
  assert.equal(settled.overdue_count,1);
  assert.equal(settled.recorded,6);
  assert.deepEqual(settled.results.map(r=>r.stage),
    ['PROVIDER_POST_NOT_FOUND','PROVIDER_MEASUREMENT_HANDOFF_OVERDUE','ALREADY_RECONCILED']);
  assert.equal(handoff.overdue_count,2);
  assert.equal(settleMissingPostHandoffs({state:'ORIGINAL_PUBLICATION_HANDOFF_ERROR'},['gone']).state,'ORIGINAL_PUBLICATION_HANDOFF_ERROR');
});

test('the migration changes no guard, schedule or stored row and stops on a changed base',()=>{
  const sql=readFileSync(new URL('../supabase/migrations/20261227213000_repeated_evaluation_repair_v1.sql',import.meta.url),'utf8').replace(/--.*$/gm,'');
  assert.match(sql,/REPEATED_EVALUATION_PATCH_BASE_CHANGED/);
  assert.doesNotMatch(sql,/create\s+(or replace\s+)?trigger|drop\s+trigger|disable\s+trigger|cron\.|http_post|delete\s+from|update\s+public\.|truncate/i);
  assert.doesNotMatch(sql,/function\s+public\.enforce_linkedin_company_live_proof/i);
  assert.match(sql,/from public,anon,authenticated/);
});
