import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {linkedInImageReadbackMatches} from '../supabase/functions/_shared/linkedin-single-image-transport.mjs';
import {linkedInDocumentReadbackMatches} from '../supabase/functions/_shared/linkedin-document-media.mjs';
import {readLinkedInPostAttachments} from '../supabase/functions/_shared/linkedin-post-attachment-readback.mjs';

const source=readFileSync(new URL('../supabase/functions/powerhouse-social-publisher/index.ts',import.meta.url),'utf8');
const clean=value=>String(value??'').trim();
const sha=value=>createHash('sha256').update(value).digest('hex');
const urn='urn:li:share:7500000000000000001',author='urn:li:person:fixture-person';
const body='Voor mij begint deze keuze bij één concrete vraag: welke ervaring is voor deze opdracht relevant? Ik wil helder kunnen uitleggen waarom ik die ervaring laat zien. Dat is een afweging over mijn eigen voorstel, met ruimte om de keuze te veranderen.';
const publishedAt=Date.parse('2026-12-07T08:30:45.123Z');
function actualFunction(name,optional=false){
 const match=new RegExp('(?:async )?function '+name+'\\(').exec(source);
 if(!match){if(optional)return '';assert.fail('Original function missing: '+name);}
 const start=match.index,end=source.indexOf('\n}\n',start)+2;
 return source.slice(start,end)
  .replace('(value:any)','(value)')
  .replace('(db:any,art:any,approval:any,image:any=null,document:any=null)','(db,art,approval,image=null,document=null)')
  .replace("(db:any,postUrn:string,expectedCommentary:string='',expectedImageUrn='',expectedDocumentUrn='')","(db,postUrn,expectedCommentary='',expectedImageUrn='',expectedDocumentUrn='')")
  .replace('let createdData:any=null;','let createdData=null;').replace('let postUrn:string;','let postUrn;');
}
function load(deps,name){
 const helpers=['linkedInNativePublicationTime','linkedInExactPublicPublicationTime'].map(name=>actualFunction(name,true)).join('\n');
 return new Function(...Object.keys(deps),helpers+'\n'+actualFunction(name)+';return '+name+';')(...Object.values(deps));
}
function nativeHarness({rb={},readError=null,sourceVeto=[],lastMileVeto=[]}={}){
 const calls=[];const post={id:urn,author,commentary:body,lifecycleState:'PUBLISHED',publishedAt,...rb};
 const deps={clean,digest:async value=>sha(value),personalFounderDecisionSourceScopeViolations:()=>sourceVeto,
  personalLastMilePublicationViolations:()=>lastMileVeto,
  composioLinkedInContext:async()=>({apiKey:'test-only-key',accountId:'test-account',userId:'test-user',personId:'fixture-person'}),
  composioExecuteArgs:async(_key,_account,_user,tool,args)=>{
   calls.push({tool,args});
   if(tool==='LINKEDIN_CREATE_LINKED_IN_POST')return {data:{x_restli_id:urn,publishedAt:Date.parse('2099-01-01T00:00:00Z')}};
   assert.equal(tool,'LINKEDIN_GET_POST_CONTENT');assert.equal(args.post_id,urn);
   if(readError)throw new Error(readError);return {data:post};
  },deepPickLinkedInPostUrn:value=>value?.id||'',
  linkedInImageReadbackMatches,linkedInDocumentReadbackMatches,readLinkedInPostAttachments,
  publishPreparedLinkedInImage:async()=>assert.fail('Image POST is outside this regression'),
  publishPreparedLinkedInDocument:async()=>assert.fail('Document POST is outside this regression')};
 return {post,calls,publish:()=>load(deps,'publishLinkedInPersonalViaComposio')({}, {body},{runDate:'2026-12-07',expectedTextHash:sha(body),sourceVerified:true,evidence:{},review:{}}),
  read:(image='',document='')=>load(deps,'readLinkedInPersonalPostViaComposio')({},urn,body,image,document)};
}
test('original personal publish and reconcile retain the exact native milliseconds and matching UTC time',async()=>{
 for(const method of ['publish','read']){
  const h=nativeHarness();const result=await h[method]();
  assert.equal(result.provider_truth_verified,true);assert.equal(result.provider_post_id,urn);
  assert.equal(result.linkedin_readback.id,urn);assert.equal(result.linkedin_readback.author,author);
  assert.equal(result.linkedin_readback.publishedAt,publishedAt);assert.equal(result.published_at,'2026-12-07T08:30:45.123Z');
  assert.equal(h.calls.filter(c=>c.tool==='LINKEDIN_CREATE_LINKED_IN_POST').length,method==='publish'?1:0);
 }
});
test('missing or malformed native time stays unknown despite a create-ACK time and an observation clock',async()=>{
 for(const value of [undefined,null,'1796632245123',0,-1,1.25,NaN,Infinity,Number.MAX_SAFE_INTEGER]){
  for(const method of ['publish','read']){
   const h=nativeHarness({rb:{publishedAt:value}});const result=await h[method]();
   assert.equal(result.provider_truth_verified,true,'A missing time does not erase the exact existing post');
   assert.equal(result.published_at,null);assert.equal(result.linkedin_readback.publishedAt,null);
  }
 }
});
test('actual provider time is retained verbatim without forcing it to run_date',async()=>{
 const actual=Date.parse('2026-12-08T00:15:00Z');const result=await nativeHarness({rb:{publishedAt:actual}}).publish();
 assert.equal(result.linkedin_readback.publishedAt,actual);assert.equal(result.published_at,'2026-12-08T00:15:00.000Z');
});
test('a successful create followed by 403 stays one known side effect with no invented publication time',async()=>{
 const h=nativeHarness({readError:'403 FORBIDDEN'});const result=await h.publish();
 assert.equal(result.provider_create_success,true);assert.equal(result.provider_truth_verified,false);
 assert.equal(result.provider_publication_ack_verified,true);assert.equal(result.republish_forbidden,true);
 assert.equal(result.readback_permission_limited,true);assert.equal(result.published_at,null);
 assert.equal(result.linkedin_readback,undefined);assert.equal(h.calls.length,2);
});
test('a wrong post, actor, lifecycle or commentary cannot attach its timestamp to the requested publication',async()=>{
 for(const rb of [{id:'urn:li:share:7500000000000000002'},{author:'urn:li:person:someone-else'},{lifecycleState:'DRAFT'},{commentary:'Different text'}]){
  const h=nativeHarness({rb});await assert.rejects(h.read(),/EXACT_RECONCILE_MISMATCH/);
  const p=nativeHarness({rb});const result=await p.publish();assert.equal(result.provider_truth_verified,false);assert.equal(result.published_at,null);
  assert.equal(result.republish_forbidden,true);assert.equal(p.calls.filter(c=>c.tool==='LINKEDIN_CREATE_LINKED_IN_POST').length,1);
 }
});
test('original source and final-copy vetoes still run before the sole provider create',async()=>{
 for(const settings of [{sourceVeto:['UNSUPPORTED_FOUNDER_CLAIM']},{lastMileVeto:['EXACT_COPY_NOT_APPROVED']}]){
  const h=nativeHarness(settings);await assert.rejects(h.publish(),/VETO/);assert.equal(h.calls.length,0);
 }
});
test('a document reconcile still requires the exact real document attachment before retaining time',async()=>{
 const document='urn:li:document:fixture-document';
 const h=nativeHarness({rb:{content:{media:{id:document}}}});const result=await h.read('',document);
 assert.equal(result.published_at,'2026-12-07T08:30:45.123Z');assert.deepEqual(result.linkedin_attachment_readback.asset_urns,[document]);
 await assert.rejects(nativeHarness().read('',document),/EXACT_RECONCILE_MISMATCH/);
 assert.match(source,/const independentPublicProof=!expectedImageUrn && !expectedDocumentUrn/);
 assert.match(source,/const verifiedPublicPage=!expectedImageUrn && !expectedDocumentUrn/);
});
function publicHarness(date,{runDate='2026-12-07',overrides={}}={}){
 const canonicalUrl='https://www.linkedin.com/feed/update/'+urn+'/';const calls=[];
 const post={success:true,description:body,author:{name:'Arthur Prinsen',url:'https://linkedin.com/in/arthurprinsen/'},
  url:'https://linkedin.com/posts/arthurprinsen_fixture-activity-7500000000000000001-test/',date_published:date,...overrides};
 const db={from(table){const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:table==='brain_records'?{result:{user_id:'test-user'}}:{body},error:null})};return q;}};
 const deps={clean,jsonObject:value=>value,secret:async()=> 'test-only-key',COMPOSIO_BASE:'https://example.invalid',
  fetch:async(url,request)=>{calls.push({url,body:JSON.parse(request.body)});return {ok:true,json:async()=>({successful:true,data:post})};}};
 return {calls,read:()=>load(deps,'originalLinkedInPersonalPublicReadback')(db,urn,runDate,canonicalUrl)};
}
test('a complete existing public-page receipt retains only an explicit valid timezone timestamp',async()=>{
 for(const [input,expected] of [['2026-12-07T09:30:45.123+01:00','2026-12-07T08:30:45.123Z'],['2026-12-07T08:30:45Z','2026-12-07T08:30:45.000Z']]){
  const h=publicHarness(input),result=await h.read();assert.equal(result.ok,true,JSON.stringify(result));
  assert.equal(result.evidence.independent_public_published_at,expected);assert.equal(result.evidence.public_linkedin_urn,urn);
  assert.equal(result.evidence.independent_public_full_copy_matched,true);assert.equal(h.calls.length,1);
  assert.equal(h.calls[0].body.arguments.url,'https://www.linkedin.com/feed/update/'+urn+'/');
 }
});
test('date-only and timezone-free public evidence cannot create midnight or a guessed measurement cohort',async()=>{
 for(const input of ['2026-12-07','2026-12-07T08:30:45']){
  const result=await publicHarness(input).read();assert.equal(result.ok,true,'Keep the unchanged exact-copy/day proof');
  assert.equal(result.evidence.independent_public_published_at,null);
 }
 const invalidCalendar=await publicHarness('2026-02-30T08:00:00Z',{runDate:'2026-03-02'}).read();
 assert.equal(invalidCalendar.ok,true);assert.equal(invalidCalendar.evidence.independent_public_published_at,null,'A normalized invalid calendar date is not an exact time');
});
test('public time never bypasses existing full-copy, author or day proof',async()=>{
 for(const options of [{overrides:{description:'Different copy'}},{overrides:{author:{name:'Someone Else',url:'https://www.linkedin.com/in/someone-else/'}}},{runDate:'2026-12-06'}]){
  const result=await publicHarness('2026-12-07T08:30:45Z',options).read();assert.equal(result.ok,false);assert.equal(result.evidence,undefined);
 }
});
