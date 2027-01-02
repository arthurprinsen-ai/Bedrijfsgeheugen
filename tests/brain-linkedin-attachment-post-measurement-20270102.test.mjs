import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildPublicCopyOnlyProof,publicCopyOnlyPublishedAt,publicCopyOnlyReadDue,PUBLIC_COPY_ONLY_SCOPE} from '../supabase/functions/_shared/linkedin-personal-public-copy-proof.mjs';
import {verifiedPersonalPost} from '../supabase/functions/_shared/verified-personal-publication-registry.mjs';
import {identifyOriginalPublicationHandoff} from '../supabase/functions/_shared/original-publication-metric-handoff.mjs';

const publisher=readFileSync(new URL('../supabase/functions/powerhouse-social-publisher/index.ts',import.meta.url),'utf8');
const sync=readFileSync(new URL('../supabase/functions/bg-social-metrics-sync/index.ts',import.meta.url),'utf8');
const id='7500000000000000009',urn='urn:li:ugcPost:'+id,day='2027-01-02';
const url='https://www.linkedin.com/feed/update/'+urn+'/';
const body='Fixture opening of a carousel post. '.repeat(8).trim();
const clean=v=>String(v??'').trim();
function reader(post={},attachment=true,ref=urn){
 const from=publisher.indexOf('async function originalLinkedInPersonalPublicReadback('),to=publisher.indexOf('async function reconcileExistingProviderTruth(',from);
 const db={from:table=>{const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:table==='brain_records'?{result:{user_id:'fixture'}}:{body},error:null})};return q;}};
 const data={success:true,description:body,author:{name:'Arthur Prinsen',url:'https://nl.linkedin.com/in/arthurprinsen'},
  date_published:'2027-01-02T07:05:10.000Z',url:'https://nl.linkedin.com/posts/arthurprinsen_fixture-ugcPost-'+id+'-AbCd',...post};
 const load=new Function('clean','jsonObject','secret','COMPOSIO_BASE','fetch',publisher.slice(from,to)+';return originalLinkedInPersonalPublicReadback;');
 return load(clean,x=>x,async()=>'key','https://example.invalid',async()=>({ok:true,json:async()=>({successful:true,data})}))(db,ref,day,'https://www.linkedin.com/feed/update/'+ref+'/',attachment);
}
const proof=async()=>({...buildPublicCopyOnlyProof(await reader()),checked_at:'2027-01-02T08:00:00.000Z'});
const row=async(over={},ev={})=>({tenant_id:'canonical',channel:'linkedin_personal',status:'PUBLISHED',publication_date:day,external_id:urn,
 published_at:null,live_proven_at:null,metrics:{},evidence:{author_urn:'urn:li:person:fixture',provider_create_success:true,provider_publication_ack_verified:true,provider_truth_verified:false,public_copy_only_proof:await proof(),...ev},...over});
const snapshot=post=>({tenant_id:'canonical',post_id:post.post_id,source:'composio-linkedin',data_quality:'OBSERVED_PARTIAL_SCOPE',
 observed_at:'2027-01-03T12:18:00.000Z',source_event_id:'composio:linkedin:'+urn+':2027-01-03T12:00:00.000Z',metrics:{metric_scope:'reactions_only',views_unavailable:true,reactions:3}});

test('an exact public copy read proves text and time of an attachment post, never the attachment',async()=>{
 const p=await proof();
 assert.equal(p.attachment_verified,false);assert.equal(p.scope,PUBLIC_COPY_ONLY_SCOPE);
 assert.equal(Object.hasOwn(p,'provider_truth_verified'),false);
 assert.equal(publicCopyOnlyPublishedAt(await row()),'2027-01-02T07:05:10.000Z');
});
test('the carousel that had no publication time is registered and measured while it stays PUBLISHED',async()=>{
 const ob=await row(),now='2027-01-03T12:20:00.000Z';
 assert.equal(verifiedPersonalPost({...ob,evidence:{...ob.evidence,public_copy_only_proof:undefined}},new Date(now)),null,'the original defect');
 const post=verifiedPersonalPost(ob,new Date(now));assert.equal(post.external_post_id,urn);
 const result=identifyOriginalPublicationHandoff(ob,[post],[snapshot(post)],now);
 assert.equal(result.reason,'VERIFIED_MATURED_PROVIDER_METRIC');assert.equal(result.patch.status,'PUBLISHED');
 const m=result.patch.metrics.original_provider_metric_handoff;
 assert.equal(m.attachment_verified,false);assert.equal(m.publication_proof_scope,PUBLIC_COPY_ONLY_SCOPE);
 assert.equal(m.account_id,'urn:li:person:fixture');assert.match(m.account_url,/arthurprinsen/);assert.deepEqual(m.observed_metrics,{reactions:3});
 const young={...snapshot(post),observed_at:'2027-01-02T18:18:00.000Z'};
 assert.equal(identifyOriginalPublicationHandoff(ob,[post],[young],now).patch,undefined);
});
test('a PUBLISHED post without this exact proof is still not measurable',async()=>{
 const good=await row(),p=good.evidence.public_copy_only_proof;
 const bad=[{status:'FAILED'},{channel:'linkedin_company'},{publication_date:'2027-01-01'},{external_id:'urn:li:ugcPost:7500000000000000010'},
  {evidence:{...good.evidence,provider_create_success:false}},{evidence:{...good.evidence,public_copy_only_proof:{...p,full_copy_matched:false}}},
  {evidence:{...good.evidence,public_copy_only_proof:{...p,attachment_verified:true}}},{evidence:{...good.evidence,public_copy_only_proof:null}}];
 for(const over of bad){const ob={...good,...over};assert.equal(publicCopyOnlyPublishedAt(ob),null,JSON.stringify(over).slice(0,80));
  assert.equal(identifyOriginalPublicationHandoff(ob,[],[],'2027-01-03T12:20:00Z').reason,'ORIGINAL_NOT_LIVE_PROVEN');}
});
test('wrong copy, author, day or another ugcPost id fails closed and names what differed',async()=>{
 for(const [post,name] of [[{description:'Different text'},'copy'],[{author:{name:'Someone Else',url:'https://nl.linkedin.com/in/other'}},'author'],
  [{date_published:'2027-01-01T07:05:10.000Z'},'day'],[{url:'https://nl.linkedin.com/posts/arthurprinsen_x-ugcPost-7500000000000000010-AbCd'},'permalink']]){
  const r=await reader(post);assert.equal(r.ok,false);assert.deepEqual(r.mismatch,[name]);assert.equal(buildPublicCopyOnlyProof(r),null);
 }
 assert.equal((await reader({},false)).ok,false,'text posts keep the existing activity permalink rule');
});
test('the public page is read at most hourly while proof is missing and never again once held',async()=>{
 const now=Date.parse('2027-01-02T10:00:00Z');
 assert.equal(publicCopyOnlyReadDue({},urn,now),true);
 assert.equal(publicCopyOnlyReadDue({public_copy_only_attempt:{urn,checked_at:'2027-01-02T09:30:00Z'}},urn,now),false);
 assert.equal(publicCopyOnlyReadDue({public_copy_only_attempt:{urn,checked_at:'2027-01-02T08:59:00Z'}},urn,now),true);
 assert.equal(publicCopyOnlyReadDue({public_copy_only_proof:await proof()},urn,now),false);
});
test('runtime keeps the strict live proof gate and only adds the measurement route',()=>{
 assert.match(publisher,/const independentPublicProof=!expectedImageUrn && !expectedDocumentUrn/);
 assert.match(publisher,/const verifiedPublicPage=!expectedImageUrn && !expectedDocumentUrn/);
 assert.match(publisher,/\.\.\.previous,\.\.\.copyOnlyEvidence,[^\n]*provider_truth_verified:false/);
 assert.match(sync,/\.eq\('status','PUBLISHED'\)\.eq\('channel','linkedin_personal'\)\s*\.not\('evidence->public_copy_only_proof','is',null\)/);
 assert.match(sync,/\.eq\('status',ob\.status\)\.eq\('updated_at',ob\.updated_at\)/);
});
