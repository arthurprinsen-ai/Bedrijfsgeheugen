import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chooseCompanyEditorialWindow,chooseLinkedInDocumentEditorialWindow,isLinkedInDocumentCopyFailure,linkedInDocumentCopyRepairRequest,linkedInDocumentRepairHasProviderEffect,claimLinkedInDocumentCopyRepair,persistLinkedInDocumentCopyRepair,failLinkedInDocumentCopyRepair} from '../supabase/functions/_shared/linkedin-company-editorial-window.mjs';
import {arbitrateOriginalEditorialExperiment} from '../supabase/functions/_shared/measured-next-post-challenger.mjs';
import {normalizeRecommendationEvidence} from '../supabase/functions/_shared/recommendation-evidence-normalization.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const publisher=read('supabase/functions/powerhouse-social-publisher/index.ts');
const reviewer=read('supabase/functions/bg-pre-publish-review/index.ts');
const orchestrator=read('supabase/functions/powerhouse-content-orchestrator/index.ts');
const sha=value=>createHash('sha256').update(value).digest('hex');
const runDate='2026-12-07';
const sourceId='11111111-1111-4111-8111-111111111111';
const revision='a'.repeat(64);
const candidate={source_id:sourceId,source_revision:revision};
function sqlFixture({day={state:'decided',decision:'publish'},active=null}={}){
 const calls=[];
 const tx={unsafe:async(query,args)=>{
  calls.push({query,args});
  if(query.includes('for update'))return [day];
  if(query.includes('bg_social_lus_beoordelen'))return [{result:{state:'INSUFFICIENT_EVIDENCE'}}];
  if(query.includes('from public.social_experiments'))return active?[active]:[];
  if(query.includes('bg_social_lus_cyclus'))return [{result:{state:'NIEUW_EXPERIMENT'}}];
  if(query.startsWith('update public.powerhouse_channel_decisions'))return [];
  throw new Error('Unexpected SQL: '+query);
 }};
 return {sql:{begin:async fn=>fn(tx)},calls};
}
for(const channel of ['linkedin_personal','linkedin_company']){
 test(channel+': document reserves original decision only between active copy tests',async()=>{
  const f=sqlFixture();
  const r=await chooseLinkedInDocumentEditorialWindow(f.sql,runDate,channel,candidate);
  assert.equal(r.state,'EDITORIAL_DOCUMENT_WINDOW');
  assert.deepEqual(r.assignment,{...candidate,format:'carrousel'});
  assert.deepEqual(f.calls[0].args,[runDate,channel]);
  assert.ok(f.calls[0].query.includes('for update'));
  assert.equal(f.calls.filter(c=>c.query.startsWith('update')).length,1);
  assert.equal(f.calls.some(c=>c.query.includes('bg_social_lus_cyclus')),false);
  const owner=arbitrateOriginalEditorialExperiment({channel,linkedinLoop:r,measured:{state:'ELIGIBLE_BOUNDED_NEXT_POST_TEST'},creative:{state:'ONE_REVERSIBLE_DAILY_COPY_HYPOTHESIS'}});
  assert.equal(owner.owner,'NO_NEW_EXPERIMENT');assert.equal(owner.max_distinct_experimental_copy_changes,0);
  assert.equal(owner.causal_effect_proven,false);
 });
 test(channel+': active original experiment preempts new document assignment',async()=>{
  const active={experiment_id:'one-original-test',instructie:'Behoud de gekozen opening.'};
  const f=sqlFixture({active});
  const r=await chooseLinkedInDocumentEditorialWindow(f.sql,runDate,channel,candidate);
  assert.equal(r.state,'EXPERIMENT_LOOPT');
  assert.equal(f.calls.some(c=>c.query.startsWith('update')),false);
  assert.equal(arbitrateOriginalEditorialExperiment({channel,linkedinLoop:r}).owner,'ORIGINAL_LINKEDIN_LOOP');
 });
 test(channel+': identical document reservation resumes without creating another experiment',async()=>{
  const f=sqlFixture({day:{state:'decided',decision:'publish',reserved:{...candidate,format:'carrousel'}}});
  assert.equal((await chooseLinkedInDocumentEditorialWindow(f.sql,runDate,channel,candidate)).state,'EDITORIAL_DOCUMENT_WINDOW');
  assert.equal(f.calls.length,1);
  assert.equal((await chooseLinkedInDocumentEditorialWindow(f.sql,runDate,channel,{...candidate,source_revision:'b'.repeat(64)})).state,'SOURCE_UNAVAILABLE');
 });
}
test('different reserved media, no-publish state, invalid source/channel cannot open a document window',async()=>{
 for(const day of [{state:'content_ready',decision:'publish'},{state:'decided',decision:'skip'},{state:'decided',decision:'publish',image_reserved:{source_id:sourceId}}]){
  const f=sqlFixture({day});assert.equal((await chooseLinkedInDocumentEditorialWindow(f.sql,runDate,'linkedin_company',candidate)).state,'SOURCE_UNAVAILABLE');assert.equal(f.calls.length,1);
 }
 for(const [channel,plan] of [['instagram_company',candidate],['linkedin_personal',{...candidate,source_revision:''}]]){
  const f=sqlFixture();assert.equal((await chooseLinkedInDocumentEditorialWindow(f.sql,runDate,channel,plan)).state,'SOURCE_UNAVAILABLE');assert.equal(f.calls.length,0);
 }
 const f=sqlFixture({day:{state:'decided',decision:'publish',document_reserved:candidate}});
 assert.equal((await chooseCompanyEditorialWindow(f.sql,runDate,{source_id:sourceId,media_sha256:revision})).state,'SOURCE_UNAVAILABLE');
});
test('existing company image and plain text windows remain available',async()=>{
 const image=sqlFixture();assert.equal((await chooseCompanyEditorialWindow(image.sql,runDate,{source_id:sourceId,media_sha256:revision})).state,'EDITORIAL_IMAGE_WINDOW');
 const text=sqlFixture();assert.equal((await chooseCompanyEditorialWindow(text.sql,runDate,null)).state,'NIEUW_EXPERIMENT');
});

function planFunction(source){
 const start=source.indexOf('async function readCurrentLinkedInDocumentPlan(');
 assert.ok(start>=0);
 const end=source.indexOf('\n}\n',start)+2;
 const actual=source.slice(start,end).replace('(db:any,art:any,runDate:string,textHash:string)','(db,art,runDate,textHash)');
 return {actual,load:(sourceGate=()=>[])=>new Function('clean','digest','personalFirstPersonSourceViolations',actual+';return readCurrentLinkedInDocumentPlan;')(v=>String(v??'').trim(),async v=>sha(v),sourceGate)};
}
const publishPlan=planFunction(publisher),reviewPlan=planFunction(reviewer);
test('publisher and independent reviewer execute the same strict source binding contract',()=>assert.equal(publishPlan.actual,reviewPlan.actual));
function sourceFixture(channel='linkedin_company'){
 const source={recommendation_id:sourceId,target_channel:channel,run_date:runDate,status:'accepted',reason:'Source-bound business problem.',evidence:{source_text:'A synthetic source used only by this contract test.'}};
 const body=channel==='linkedin_personal'?'Voor mij maakt deze keuze het verschil.':'Een factuur blijft weken onbetaald.';
 const hash=sha(body);const rev=sha(JSON.stringify({id:sourceId,reason:source.reason,evidence:source.evidence}));
 const intent={contract:'LINKEDIN-APPROVED-COPY-DOCUMENT-INTENT-v1',channel,run_date:runDate,source_id:sourceId,source_revision:rev,final_text_hash:hash,template_version:'LINKEDIN-APPROVED-COPY-PDF-v1',editorial_format:'carrousel'};
 const art={channel,body,generation_evidence:{final_copy_approved:true,linkedin_document_preparation_intent:intent,original_editorial_strategy:{contract:'ORIGINAL_LINKEDIN_EDITORIAL_DECISION-v1',channel,runDate,sourceId,sourceRevision:rev,selection:{format:'carrousel'},draft_body_sha256:hash}}};
 const trace=[];const q={select:()=>q,eq:(key,value)=>{trace.push([key,value]);return q;},maybeSingle:async()=>({data:source,error:null})};
 const db={from:table=>{assert.equal(table,'powerhouse_content_recommendations');return q;}};
 return {source,art,hash,db,trace};
}
for(const [name,contract] of [['publisher',publishPlan],['independent reviewer',reviewPlan]]){
 test(name+': current verified source and exact approved body are accepted',async()=>{
  for(const channel of ['linkedin_personal','linkedin_company']){
   const f=sourceFixture(channel);const result=await contract.load()(f.db,f.art,runDate,f.hash);
   assert.equal(result.source_id,sourceId);assert.deepEqual(f.trace,[['recommendation_id',sourceId]]);
  }
 });
 test(name+': changed source and rejected source cannot authorize a stale PDF',async()=>{
  for(const mutate of [f=>f.source.reason+=' changed',f=>f.source.evidence.source_text+=' changed',f=>f.source.status='rejected',f=>f.source.run_date='2026-12-06',f=>f.source.target_channel='instagram_company']){
   const f=sourceFixture();mutate(f);await assert.rejects(contract.load()(f.db,f.art,runDate,f.hash),/LINKEDIN_DOCUMENT_SOURCE_(?:REVISION_DRIFT|REJECTED_OR_STALE)/);
  }
 });
 test(name+': detached intent, unapproved copy and metadata-only carousel are rejected before source read',async()=>{
  for(const mutate of [f=>f.art.generation_evidence.original_editorial_strategy.sourceRevision='b'.repeat(64),f=>f.art.generation_evidence.original_editorial_strategy.sourceId='other',f=>f.art.generation_evidence.original_editorial_strategy.draft_body_sha256='b'.repeat(64),f=>f.art.generation_evidence.original_editorial_strategy.selection.format='video',f=>f.art.generation_evidence.final_copy_approved=false,f=>delete f.art.generation_evidence.linkedin_document_preparation_intent]){
   const f=sourceFixture();mutate(f);await assert.rejects(contract.load()(f.db,f.art,runDate,f.hash),/LINKEDIN_DOCUMENT_SOURCE_BINDING_REQUIRED/);assert.equal(f.trace.length,0);
  }
 });
 test(name+': existing personal source veto still blocks a document',async()=>{
  const f=sourceFixture('linkedin_personal');await assert.rejects(contract.load(()=>['EXISTING_PERSONAL_SOURCE_VETO'])(f.db,f.art,runDate,f.hash),/LINKEDIN_DOCUMENT_PERSONAL_SOURCE_TRUTH_REQUIRED/);
 });
}
test('runtime ordering keeps text review, separate PDF review, single-use capability and original publisher',()=>{
 const finalTextGate=publisher.indexOf('if (gate.http !== 200 || gate.can_publish !== true');
 const renderHandoff=publisher.indexOf('if(pendingLinkedInDocument){',finalTextGate);
 assert.ok(finalTextGate>=0&&renderHandoff>finalTextGate);
 assert.ok(publisher.indexOf('if(linkedinDocumentPlanned&&!linkedinDocument)')<publisher.indexOf('capability=await issuePublishCapability'));
 assert.match(publisher,/mediaSha=.*linkedinDocument\?clean\(linkedinDocument.final_media_sha256\):clean\(linkedinImage\?\.final_media_sha256\)/);
 assert.match(publisher,/if\(linkedinDocument\)await readCurrentLinkedInDocumentPlan\(db,art,runDate,textHash\);\s*await consumePublishCapability/);
 assert.match(reviewer,/wantsLinkedInDocumentReview && blockers\.length===0/);
 assert.match(reviewer,/req\.headers\.get\('authorization'\) !== 'Bearer ' \+ key/);
 assert.match(reviewer,/reviewLinkedInDocumentBytes\(\{manifest:artifact\.generation_evidence/);
 assert.match(reviewer,/documentReview\?\.reason==='DOCUMENT_INDEPENDENT_REVIEW_UNAVAILABLE'\)[\s\S]*?LINKEDIN_DOCUMENT_REVIEW_TRANSIENT_UNAVAILABLE'},503\)/);
 assert.match(orchestrator,/learningApplied:false,authorizesPublication:false/);
 assert.match(orchestrator,/\['tekstpost',\.\.\.\(companyImageSource\?\['afbeelding'\]:\[\]\),\.\.\.\(linkedinDocumentSource\?\['carrousel'\]:\[\]\)\]/);
});
test('permission-limited personal readback never proves a PDF from text-only evidence or republishes',()=>{
 assert.match(publisher,/const independentPublicProof=!expectedImageUrn && !expectedDocumentUrn/);
 assert.match(publisher,/const verifiedPublicPage=!expectedImageUrn && !expectedDocumentUrn/);
 assert.match(publisher,/linkedInDocumentReadbackMatches\(rb,expectedDocumentUrn\)/);
 assert.match(publisher,/linkedInDocumentReadbackMatches\(rb,document\?\.provider_document_urn\|\|''\)/);
 const functionText=publisher.slice(publisher.indexOf('async function publishLinkedInPersonalViaComposio'),publisher.indexOf('async function readLinkedInPersonalPostViaComposio'));
 assert.match(functionText,/provider_create_success:true,[\s\S]*provider_truth_verified:false,[\s\S]*republish_forbidden:true/);
 assert.equal((functionText.match(/publishPreparedLinkedInDocument\(/g)||[]).length,1);
});

test('original handoff preserves actor and attempt through manifest CAS loss, then resumes the same upload',async()=>{
 // Execute the actual runtime orchestration. Rendering and the provider adapter
 // are explicit test doubles here; real PDF bytes are verified by the separate
 // pinned-library rendering and independent-review regression.
 const start=publisher.indexOf('async function prepareLinkedInDocumentHandoff(');
 const end=publisher.indexOf('\n}\n',start)+2;
 const fn=publisher.slice(start,end)
  .replace('(db:any,storageBase:string,row:any,art:any,runDate:string,textHash:string)','(db,storageBase,row,art,runDate,textHash)')
  .replace('const account:any=','const account=')
  .replace('(checkpoint:any,receipt:any=null)','(checkpoint,receipt=null)')
  .replace('(byte:number,index:number)','(byte,index)');
 const f=sourceFixture();
 const initial={channel:'linkedin_company',updated_at:'2026-12-07T08:00:00.000Z',delivery_evidence:{}};
 let stored=structuredClone(initial),manifestAttempts=0,registerCount=0,renderCount=0;
 const media=Uint8Array.from([1,2,3]);
 const actor={account_id:'account-fixture',user_id:'user-fixture',author_urn:'urn:li:organization:18234216'};
 const receipt={contract:'LINKEDIN-VERIFIED-DOCUMENT-UPLOAD-v1',status:'AVAILABLE',provider_document_urn:'urn:li:document:fixture',author_urn:actor.author_urn};
 const db={storage:{from:()=>({upload:async(_path,_bytes,options)=>{assert.equal(options.upsert,false);return {error:null};}})},from(table){
  let update,version;const q={select:()=>q,eq:(key,value)=>{if(key==='updated_at')version=value;return q;},is:()=>q,
   update:value=>{update=value;return q;},maybeSingle:async()=>{
    if(table==='powerhouse_channel_decisions'){
     assert.equal(version,stored.updated_at);
     stored={...stored,...structuredClone(update)};return {data:{updated_at:stored.updated_at},error:null};
    }
    assert.equal(table,'powerhouse_content_artifacts');
    if(update){manifestAttempts++;return {data:manifestAttempts===1?null:{channel:'linkedin_company'},error:null};}
    return {data:{...structuredClone(f.art),updated_at:'2026-12-07T07:59:00.000Z'},error:null};
   }};return q;
 }};
 const deps={
  clean:v=>String(v??'').trim(),
  readCurrentLinkedInDocumentPlan:async()=>f.art.generation_evidence.linkedin_document_preparation_intent,
  renderApprovedLinkedInDocument:async()=>{renderCount++;return {bytes:media,title:'Fixture',page_count:2,template_version:'LINKEDIN-APPROVED-COPY-PDF-v1',final_text_hash:f.hash,final_media_sha256:sha(media)};},
  PDFDocument:{},StandardFonts:{},rgb:()=>{},
  composioLinkedInCompanyContext:async()=>({apiKey:'fixture',accountId:actor.account_id,userId:actor.user_id,organizationAdminVerified:true,organizationWriteScopeAuthorized:true,companyOauthFreshVerified:true,companyReadbackReady:true}),
  composioLinkedInContext:async()=>assert.fail('wrong channel'),
  linkedinCompanyAuthorUrn:async()=>actor.author_urn,
  prepareLinkedInDocument:async({intent,checkpoint,saveCheckpoint})=>{
   if(checkpoint){assert.deepEqual(checkpoint.actor,actor);assert.equal(checkpoint.attempt,1);assert.equal(checkpoint.document_urn,receipt.provider_document_urn);}
   else registerCount++;
   assert.equal(await saveCheckpoint({intent,actor,attempt:1,phase:'AVAILABLE',document_urn:receipt.provider_document_urn}),true);
   return receipt;
  },
  storeLinkedInDocument:async({storage,sha,bytes})=>{await storage.from('linkedin-documents').upload(sha+'.pdf',bytes,{upsert:false});},
  channelIds:{linkedin_company:'6a70381699afb44349f0fb36'},digest:async value=>sha(value),fetch:()=>assert.fail('no network in runtime regression')
 };
 const handoff=new Function(...Object.keys(deps),fn+';return prepareLinkedInDocumentHandoff;')(...Object.values(deps));
 assert.equal(await handoff(db,'https://storage.example',initial,f.art,runDate,f.hash),'LINKEDIN_DOCUMENT_CONCURRENT_PREPARATION');
 assert.deepEqual(stored.delivery_evidence.linkedin_document_upload_checkpoint.actor,actor);
 assert.equal(stored.delivery_evidence.linkedin_document_upload_checkpoint.attempt,1);
 assert.deepEqual(stored.delivery_evidence.linkedin_document_upload_receipt,receipt);
 assert.equal(await handoff(db,'https://storage.example',structuredClone(stored),f.art,runDate,f.hash),'LINKEDIN_DOCUMENT_READY_FOR_INDEPENDENT_REVIEW');
 assert.equal(registerCount,1);assert.equal(renderCount,2);assert.equal(manifestAttempts,2);
});

test('the actual recommendation SELECT and normalizers carry stored string and driver dates into document eligibility',async()=>{
 const selection=orchestrator.match(/db\.from\('powerhouse_content_recommendations'\)\.select\('[^']+'\)\.eq\('run_date',runDate\)\.order\('priority',\{ascending:false\}\)\.limit\(50\)/)?.[0];
 assert.ok(selection,'Execute the actual orchestration query, not a separately invented projection');
 const eligibility=orchestrator.match(/if\(verified&&sourceId&&sourceRevision[\s\S]*?linkedinDocumentSource=\{source_id:sourceId,source_revision:sourceRevision\};/)?.[0];
 assert.ok(eligibility);
 const decide=new Function('source','runDate','channel','verified','sourceId','sourceRevision','clean',
  'let linkedinDocumentSource=null;'+eligibility+';return linkedinDocumentSource;');
 const jsonColumns=orchestrator.match(/const DB_JSON_COLUMNS=new Set\(\[[\s\S]*?\]\);/)?.[0];
 const jsonNormalizer=orchestrator.match(/function normalizeJsonValue\(value:any\)\{[\s\S]*?\n\}/)?.[0]?.replace('(value:any)','(value)');
 const rowNormalizer=orchestrator.match(/function normalizeRowJson\(table:string,row:any\)\{[\s\S]*?\n\}/)?.[0]?.replace('(table:string,row:any)','(table,row)');
 assert.ok(jsonColumns&&jsonNormalizer&&rowNormalizer,'Run the actual DirectQuery row boundary');
 assert.match(orchestrator,/rows\.map\(\(row:any\)=>normalizeRowJson\(this\.table,row\)\)/);
 const normalizeRow=new Function(jsonColumns+'\n'+jsonNormalizer+'\n'+rowNormalizer+';return normalizeRowJson;')();
 const raw=[
  {recommendation_id:sourceId,run_date:runDate,target_channel:'linkedin_company',status:'suggested',reason:'Synthetic current company source.',evidence:'{"source_backed":true}',priority:5},
  {recommendation_id:'22222222-2222-4222-8222-222222222222',run_date:runDate,target_channel:'linkedin_personal',status:'accepted',reason:'Synthetic current personal source.',evidence:'{"source_backed":true}',priority:4},
  {recommendation_id:'33333333-3333-4333-8333-333333333333',run_date:'2026-12-06',target_channel:'linkedin_company',status:'suggested',reason:'Old source.',evidence:'{"source_backed":true}',priority:9},
 ];
 for(const representation of ['string','postgres-date']){
  const db={from:table=>{
   assert.equal(table,'powerhouse_content_recommendations');let columns=[],rows=raw;
   const query={select:value=>{columns=value.split(',');return query;},eq:(key,value)=>{rows=rows.filter(row=>row[key]===value);return query;},order:()=>query,
    limit:async count=>({data:rows.slice(0,count).map(row=>{
     const projected=Object.fromEntries(columns.map(key=>[key,row[key]]));
     // postgres@3.4.7 parses the selected SQL date (OID1082) as new Date(value).
     if(representation==='postgres-date'&&Object.hasOwn(projected,'run_date'))projected.run_date=new Date(projected.run_date);
     return normalizeRow(table,projected);
    }),error:null})};
   return query;
  }};
  const result=await new Function('db','runDate','return '+selection+';')(db,runDate);
  const recs=result.data.map(normalizeRecommendationEvidence);
  assert.equal(recs.length,2,'A stale source is filtered by the actual query');
  for(const source of recs){
   const sourceRevision=sha(JSON.stringify({id:source.recommendation_id,reason:source.reason||null,evidence:source.evidence||null}));
   const check=(row,verified=true,channel=source.target_channel)=>decide(row,runDate,channel,verified,row.recommendation_id,sourceRevision,v=>String(v??'').trim());
   assert.equal(source.run_date,runDate,'The stored '+representation+' date must survive both real normalizers');
   assert.deepEqual(source.evidence,{source_backed:true});
   assert.deepEqual(check(source),{source_id:source.recommendation_id,source_revision:sourceRevision});
   assert.equal(check(source,false),null);
   assert.equal(check({...source,run_date:undefined}),null,'No inferred current date');
   assert.equal(check({...source,run_date:'2026-12-06'}),null);
   assert.equal(check({...source,status:'rejected'}),null);
   assert.equal(check({...source,target_channel:'cross-channel'}),null);
   assert.equal(check(source,true,source.target_channel==='linkedin_personal'?'linkedin_company':'linkedin_personal'),null);
  }
 }
 assert.equal(normalizeRow('powerhouse_content_recommendations',{run_date:new Date('invalid')}).run_date,null,'Invalid source dates cannot become current evidence');
 assert.equal(normalizeRow('powerhouse_content_recommendations',{run_date:new Date('2026-12-06')}).run_date,'2026-12-06');
 assert.equal(Object.hasOwn(normalizeRow('powerhouse_content_recommendations',{}),'run_date'),false);
 const untouched=new Date('2026-12-07');assert.equal(normalizeRow('powerhouse_channel_decisions',{run_date:untouched}).run_date,untouched,'Unrelated table date behavior stays unchanged');
});


const copyCode='LINKEDIN_DOCUMENT_APPROVED_COPY_TOO_SHORT';
function repairFixture(channel='linkedin_company'){
 const f=sourceFixture(channel);
 const request=linkedInDocumentCopyRepairRequest({runDate,channel,plan:f.art.generation_evidence.linkedin_document_preparation_intent,textHash:f.hash,code:copyCode,at:'2026-12-07T08:00:00Z'});
 const state={day:{channel,priority:99,rationale:'Same source',state:'decided',decision:'publish',delivery_ref:null,updated_at:'2026-12-07T08:00:00.000Z',delivery_evidence:{original_proof:{keep:true},linkedin_document_editorial_repair:request,error:'LINKEDIN_DOCUMENT_COPY_REPAIR_REQUIRED'}},
  artifact:{...structuredClone(f.art),status:'content_ready',updated_at:'2026-12-07T07:59:00Z'},source:structuredClone(f.source),capabilities:[],obligation:{status:'BLOCKED',external_id:null,evidence:{}}};
 const calls=[];let queue=Promise.resolve();
 const tx={unsafe:async(query,args)=>{
  calls.push({query,args});
  if(query.startsWith('select')&&query.includes('from public.powerhouse_channel_decisions'))return args[0]===runDate&&args[1]===channel?[structuredClone(state.day)]:[];
  if(query.startsWith('select')&&query.includes('from public.powerhouse_social_publish_capabilities_v1'))return state.capabilities.filter(c=>c.consumed_at||!c.revoked_at);
  if(query.startsWith('select')&&query.includes('from public.content_publication_obligations'))return [structuredClone(state.obligation)];
  if(query.startsWith('select')&&query.includes('from public.powerhouse_content_artifacts'))return [structuredClone(state.artifact)];
  if(query.startsWith('select')&&query.includes('from public.powerhouse_content_recommendations'))return args[0]===state.source.recommendation_id?[structuredClone(state.source)]:[];
  if(query.startsWith('update public.powerhouse_channel_decisions')){
   assert.match(query,/updated_at=\$4::timestamptz/);assert.match(query,/delivery_ref is null/);
   if(args[3]!==state.day.updated_at||state.day.delivery_ref)return [];
   const target=query.match(/set state='([^']+)'/)[1];
   assert.equal(state.day.state,'decided');
   state.day={...state.day,state:target,delivery_evidence:JSON.parse(args[2]),updated_at:new Date(Date.parse(state.day.updated_at)+1).toISOString()};return [{channel}];
  }
  if(query.startsWith('update public.powerhouse_content_artifacts')){
   assert.match(query,/updated_at=\$9::timestamptz/);
   if(args[8]!==state.artifact.updated_at)return [];
   state.artifact={...state.artifact,artifact_type:args[2],title:args[3],body:args[4],cta:args[5],content_brief:args[6],generation_evidence:JSON.parse(args[7]),status:'content_ready',updated_at:'2026-12-07T08:01:00Z'};
   return [{channel}];
  }
  throw new Error('Unexpected SQL '+query);
 }};
 const sql={begin:fn=>{
  const work=queue.then(async()=>{const before=structuredClone(state);try{return await fn(tx);}catch(e){Object.assign(state,before);throw e;}});
  queue=work.catch(()=>{});return work;
 }};
 return {...f,state,calls,sql,checks:{digest:async value=>sha(value),verifySource:source=>source.evidence.source_text===f.source.evidence.source_text}};
}
function revisedPayload(f){
 const body=f.art.body+'\n\nEen tweede brongetrouwe afweging voor deze test.';const hash=sha(body);
 const ge=structuredClone(f.art.generation_evidence);ge.linkedin_document_preparation_intent.final_text_hash=hash;ge.original_editorial_strategy.draft_body_sha256=hash;
 return {artifact_type:'linkedin_post',title:'Fixture',body,cta:'',content_brief:'Same verified source',generation_evidence:ge};
}
test('only the eight permanent copy/layout codes can request one original-editor revision',()=>{
 assert.equal(linkedInDocumentRepairHasProviderEffect(null),false);assert.equal(linkedInDocumentRepairHasProviderEffect(undefined),false);
 for(const suffix of ['APPROVED_COPY_TOO_SHORT','OPENING_PARAGRAPH_TOO_LONG','CLOSING_PARAGRAPH_TOO_LONG','THOUGHT_TOO_LONG','SENTENCE_TOO_LONG','UNSUPPORTED_APPROVED_GLYPH','GLYPH_TOO_WIDE','APPROVED_COPY_PAGE_LIMIT'])assert.equal(isLinkedInDocumentCopyFailure('LINKEDIN_DOCUMENT_'+suffix),true);
 for(const suffix of ['PINNED_PDF_RUNTIME_REQUIRED','RENDER_BINDING_REQUIRED','APPROVED_COPY_LAYOUT_MISMATCH','RENDER_BOUNDS_FAILED','STORAGE_TEMPORARILY_UNAVAILABLE','SOURCE_REVISION_DRIFT','COMPANY_AUTHORITY_REQUIRED','UPLOAD_PENDING'])assert.equal(isLinkedInDocumentCopyFailure('LINKEDIN_DOCUMENT_'+suffix),false);
 const f=repairFixture();assert.equal(f.state.day.delivery_evidence.linkedin_document_editorial_repair.attempts,0);
 const plan=f.art.generation_evidence.linkedin_document_preparation_intent;
 assert.equal(linkedInDocumentCopyRepairRequest({runDate,channel:'instagram_company',plan,textHash:f.hash,code:copyCode}),null);
 assert.equal(linkedInDocumentCopyRepairRequest({runDate:'2026-12-06',channel:f.art.channel,plan,textHash:f.hash,code:copyCode}),null);
});
for(const channel of ['linkedin_personal','linkedin_company'])test(channel+': concurrent original-editor ticks claim the exact failed source only once',async()=>{
 const f=repairFixture(channel);
 const [a,b]=await Promise.all([claimLinkedInDocumentCopyRepair(f.sql,runDate,channel,f.checks),claimLinkedInDocumentCopyRepair(f.sql,runDate,channel,f.checks)]);
 assert.equal(a.claimed,true);assert.equal(b.claimed,false);
 assert.equal(a.claim.attempts,1);assert.equal(a.claim.source_id,sourceId);assert.equal(a.claim.rejected_text_hash,f.hash);
 assert.equal(f.state.artifact.body,f.art.body,'Claiming never edits the approved words');
 assert.equal(f.state.day.state,'decided');assert.deepEqual(f.state.day.delivery_evidence.original_proof,{keep:true});
 assert.equal(f.state.day.delivery_evidence.fallback_recommendation_id,sourceId);
 assert.equal(f.calls.filter(c=>c.query.startsWith('update')).length,1);
});
test('day, source revision, final copy, side effects, existing media and consumed authority veto recovery without state writes',async()=>{
 const mutations=[
  f=>f.state.source.run_date='2026-12-06',f=>f.state.source.target_channel='linkedin_personal',f=>f.state.source.status='rejected',
  f=>f.state.source.reason+=' changed',f=>f.state.source.evidence.source_text+=' changed',f=>f.state.artifact.body+=' changed',
  f=>f.state.artifact.generation_evidence.final_copy_approved=false,
  f=>f.state.artifact.generation_evidence.linkedin_document_manifest=null,
  f=>f.state.artifact.generation_evidence.linkedin_image_preparation_intent={},
  f=>f.state.day.delivery_ref='urn:li:share:7500000000000000001',
  f=>f.state.day.delivery_evidence.republish_forbidden=true,
  f=>f.state.day.delivery_evidence.possible_provider_side_effect=true,
  f=>f.state.day.delivery_evidence.provider_create_success=true,
  f=>f.state.day.delivery_evidence.provider_publication_ack_verified=true,
  f=>f.state.day.delivery_evidence.terminal_provider_side_effect=true,
  f=>f.state.obligation.status='DISPATCHED',
  f=>f.state.obligation.evidence.provider_publication_ack_verified=true,
  f=>f.state.day.delivery_evidence.publication_authority={consumed:true},
  f=>f.state.day.delivery_evidence.linkedin_document_upload_checkpoint={phase:'REGISTERING'},
  f=>f.state.capabilities=[{consumed_at:'2026-12-07T07:00:00Z',revoked_at:'2026-12-07T07:01:00Z'}],
  f=>f.state.capabilities=[{consumed_at:null,revoked_at:null}],
  f=>f.state.obligation.external_id='urn:li:share:7500000000000000001',
  f=>f.state.obligation.evidence.provider_truth_verified=true,
  f=>f.state.day.delivery_evidence.linkedin_document_editorial_repair.attempts=1,
 ];
 for(const mutate of mutations){const f=repairFixture();mutate(f);assert.equal((await claimLinkedInDocumentCopyRepair(f.sql,runDate,f.art.channel,f.checks)).claimed,false);assert.equal(f.calls.some(c=>c.query.startsWith('update')),false);}
 const f=repairFixture();assert.equal((await claimLinkedInDocumentCopyRepair(f.sql,'2026-12-06',f.art.channel,f.checks)).claimed,false);
});
test('the same original editor persists revised copy with CAS and requires fresh text and PDF review',async()=>{
 const f=repairFixture();const claim=await claimLinkedInDocumentCopyRepair(f.sql,runDate,f.art.channel,f.checks);const revised=revisedPayload(f);
 const result=await persistLinkedInDocumentCopyRepair(f.sql,runDate,f.art.channel,claim,revised,{delivery_evidence:{identity_gate_evidence:{source_backed:true}}},f.checks);
 assert.deepEqual(result,{revised:true,independent_review_required:true});assert.equal(f.state.artifact.body,revised.body);
 assert.equal(f.state.day.state,'content_ready');assert.equal(f.state.day.delivery_evidence.pre_publish_gate,'blocked');
 assert.equal(f.state.day.delivery_evidence.reviewed_text_hash,null);assert.equal(f.state.day.delivery_evidence.error,null);
 assert.equal(f.state.day.delivery_evidence.linkedin_document_editorial_repair.status,'REVISED_PENDING_REVIEW');
 assert.equal(f.state.day.delivery_evidence.linkedin_document_editorial_repair.attempts,1);
 assert.deepEqual(f.state.day.delivery_evidence.original_proof,{keep:true});
 assert.equal(Object.hasOwn(f.state.artifact.generation_evidence,'linkedin_document_manifest'),false);
});
test('changed source, lost claim and unchanged copy cannot overwrite the rejected artifact',async()=>{
 for(const mode of ['source','token','unchanged','capability']){
  const f=repairFixture();const claim=await claimLinkedInDocumentCopyRepair(f.sql,runDate,f.art.channel,f.checks);let revised=revisedPayload(f);
  if(mode==='source')f.state.source.reason+=' changed';
  if(mode==='token')claim.claim.claim_token='different';
  if(mode==='unchanged')revised={...revised,body:f.art.body};
  if(mode==='capability')f.state.capabilities=[{consumed_at:'2026-12-07T08:00:00Z',revoked_at:null}];
  await assert.rejects(persistLinkedInDocumentCopyRepair(f.sql,runDate,f.art.channel,claim,revised,{delivery_evidence:{}},f.checks),/LINKEDIN_DOCUMENT_COPY_REPAIR_/);
  assert.equal(f.state.artifact.body,f.art.body);assert.equal(f.state.day.state,'decided');
 }
});
test('a second permanent copy failure exhausts the single revision and keeps original failure history',async()=>{
 const f=repairFixture();const claim=await claimLinkedInDocumentCopyRepair(f.sql,runDate,f.art.channel,f.checks);const revised=revisedPayload(f);
 await persistLinkedInDocumentCopyRepair(f.sql,runDate,f.art.channel,claim,revised,{delivery_evidence:{}},f.checks);
 const previous=f.state.day.delivery_evidence.linkedin_document_editorial_repair;
 const next=linkedInDocumentCopyRepairRequest({runDate,channel:f.art.channel,plan:revised.generation_evidence.linkedin_document_preparation_intent,textHash:sha(revised.body),code:'LINKEDIN_DOCUMENT_OPENING_PARAGRAPH_TOO_LONG',previous,at:'2026-12-07T08:02:00Z'});
 assert.equal(next.status,'EXHAUSTED');assert.equal(next.attempts,1);assert.equal(next.history[0].rejected_text_hash,f.hash);
 f.state.day.state='blocked';f.state.day.delivery_evidence.linkedin_document_editorial_repair=next;
 assert.equal((await claimLinkedInDocumentCopyRepair(f.sql,runDate,f.art.channel,f.checks)).claimed,false);
});
test('an interrupted or rejected revision remains blocked with its exact owner and does not create another automatic attempt',async()=>{
 const f=repairFixture();const claim=await claimLinkedInDocumentCopyRepair(f.sql,runDate,f.art.channel,f.checks);
 assert.equal(await failLinkedInDocumentCopyRepair(f.sql,runDate,f.art.channel,claim,'EDITORIAL_SOURCE_OR_QUALITY_REJECTED'),true);
 assert.equal(f.state.day.state,'blocked');assert.equal(f.state.day.delivery_evidence.error,'LINKEDIN_DOCUMENT_COPY_REPAIR_EXHAUSTED');
 assert.equal(f.state.day.delivery_evidence.linkedin_document_editorial_repair.owner,'powerhouse-content-orchestrator');
 assert.equal((await claimLinkedInDocumentCopyRepair(f.sql,runDate,f.art.channel,f.checks)).claimed,false);
});
test('actual publisher records only the unsent exact copy failure and leaves original approved text intact',async()=>{
 const start=publisher.indexOf('async function recordLinkedInDocumentCopyFailure('),end=publisher.indexOf('\n}\n',start)+2;
 const actual=publisher.slice(start,end).replace('(db:any,row:any,art:any,runDate:string,textHash:string,code:string)','(db,row,art,runDate,textHash,code)').replace('(cap:any)','(cap)');
 const f=sourceFixture();const state={row:{channel:f.art.channel,state:'content_ready',decision:'publish',delivery_ref:null,updated_at:'2026-12-07T08:00:00Z',delivery_evidence:{old_proof:{preserved:true}}},capabilities:[],obligation:{status:'BLOCKED',external_id:null,evidence:{}}};
 const writes=[],records=[];const db={from(table){let patch,filters={};const value=()=>{
  if(table==='powerhouse_content_recommendations')return {data:f.source,error:null};
  if(table==='powerhouse_social_publish_capabilities_v1')return {data:state.capabilities,error:null};
  if(table==='content_publication_obligations')return {data:state.obligation,error:null};
  assert.equal(table,'powerhouse_channel_decisions');assert.equal(filters.updated_at,state.row.updated_at);assert.equal(filters.state,'content_ready');assert.equal(filters.delivery_ref,null);
  writes.push(patch);state.row={...state.row,...patch};return {data:{channel:f.art.channel},error:null};
 };const q={select:()=>q,eq:(key,v)=>{filters[key]=v;return q;},is:(key,v)=>{filters[key]=v;return q;},update:v=>{patch=v;return q;},maybeSingle:async()=>value(),then:(resolve,reject)=>Promise.resolve(value()).then(resolve,reject)};return q;}};
 const deps={isLinkedInDocumentCopyFailure,linkedInDocumentCopyRepairRequest,linkedInDocumentRepairHasProviderEffect,
  readCurrentLinkedInDocumentPlan:publishPlan.load(),clean:v=>String(v??'').trim(),digest:async v=>sha(v),recordObligation:async(...args)=>records.push(args)};
 const record=new Function(...Object.keys(deps),actual+';return recordLinkedInDocumentCopyFailure;')(...Object.values(deps));
 assert.equal(await record(db,state.row,f.art,runDate,f.hash,'LINKEDIN_DOCUMENT_STORAGE_TEMPORARILY_UNAVAILABLE'),false);assert.equal(writes.length,0);
 state.capabilities=[{consumed_at:'2026-12-07T07:59:00Z',revoked_at:null}];
 assert.equal(await record(db,state.row,f.art,runDate,f.hash,copyCode),false);assert.equal(writes.length,0);
 state.capabilities=[];assert.equal(await record(db,state.row,f.art,runDate,f.hash,copyCode),true);
 assert.equal(state.row.state,'decided');assert.equal(state.row.delivery_evidence.linkedin_document_editorial_repair.status,'REQUESTED');
 const loop=read('supabase/functions/powerhouse-content-loop/index.ts');
 const query=loop.match(/const \{data:pendingGeneration,error:pendingGenerationError\}=await (db[\s\S]*?\.limit\(4\));/)?.[1];
 assert.ok(query,'Use the unchanged original loop selection, not an invented wake-up condition');
 let rows=[{run_date:runDate,...state.row}];
 const q={from:table=>{assert.equal(table,'powerhouse_channel_decisions');return q;},select:()=>q,
  eq:(key,value)=>{rows=rows.filter(row=>row[key]===value);return q;},in:(key,values)=>{rows=rows.filter(row=>values.includes(row[key]));return q;},limit:async count=>({data:rows.slice(0,count)})};
 const selected=await new Function('db','runDate','requiredDecisionChannels','return '+query+';')(q,runDate,['linkedin_personal','linkedin_company']);
 assert.deepEqual(selected.data.map(row=>row.channel),[f.art.channel],'The next existing content-loop tick must wake the original editor for REQUESTED');
 assert.match(loop,/invoke\(url,expected,'powerhouse-content-orchestrator',\{runDate,channel\}\)/);

 assert.equal(records[0][3],'BLOCKED');assert.equal(records[0][4],null);
 assert.deepEqual(state.row.delivery_evidence.old_proof,{preserved:true});assert.equal(f.art.body,'Een factuur blijft weken onbetaald.');
});
test('actual runtime routes claimed repair through the existing editor and all original review gates',()=>{
 assert.match(orchestrator,/filter\(\(row:any\)=>!row\.delivery_evidence\?\.linkedin_document_editorial_repair\)/);
 assert.match(orchestrator,/claimLinkedInDocumentCopyRepair\(directSql,runDate,channel/);
 assert.match(orchestrator,/if\(linkedinDocumentRepair\) editorialSystem \+=/);
 assert.match(orchestrator,/linkedin_document_copy_repair:linkedinDocumentRepair\?/);
 assert.ok(orchestrator.indexOf('persistLinkedInDocumentCopyRepair(directSql')>orchestrator.indexOf('personalEditorialViolations(bodyText'));
 assert.match(publisher,/if\(isLinkedInDocumentCopyFailure\(reason\)\)\s*copyRepairRecorded=await recordLinkedInDocumentCopyFailure/);
 assert.match(publisher,/status:copyRepairRecorded\?'blocked':'document_preparation_pending'/);
 assert.match(reviewer,/wantsLinkedInDocumentReview && blockers\.length===0/);
});


test('document repair source pin is an additional filter and never permits a stale, rejected or missing personal source',()=>{
 const start=orchestrator.indexOf('const personalDocumentRepairSource='),end=orchestrator.indexOf('const instagramObligation =',start);
 assert.ok(start>=0&&end>start);
 const block=orchestrator.slice(start,end).replaceAll(':any','');
 const choose=new Function('priorPersonal','recs','validPersonalSource','personalRejectedSourceIds','clean','recentPersonalTypes','isStalePersonalSource',block+';return personalSource;');
 const fresh={recommendation_id:'fresh',valid:true},pinned={recommendation_id:'pinned',valid:true},stale={recommendation_id:'stale',valid:true},invalid={recommendation_id:'invalid',valid:false};
 const rows=[fresh,stale,pinned,invalid];
 const pick=(pin='',rejected=[])=>choose(pin?{delivery_evidence:{linkedin_document_editorial_repair:{contract:'LINKEDIN-DOCUMENT-COPY-REPAIR-v1',source_id:pin}}}:null,
  rows,row=>row.valid,rejected,v=>String(v??'').trim(),new Set(['stale']),(row,types)=>types.has(row.recommendation_id));
 assert.equal(pick(),fresh);assert.equal(pick('pinned'),pinned);
 for(const pin of ['stale','missing','invalid'])assert.equal(pick(pin),null,'No other fresh-source fallback for '+pin);
 assert.equal(pick('pinned',['pinned']),null);assert.equal(pick('fresh',['fresh']),null);
});
test('actual company document veto precedes normalization while ordinary company text retains canonical normalization',async()=>{
 const matcherStart=publisher.indexOf('async function linkedInCompanyCommentaryMatches('),matcherEnd=publisher.indexOf('\n}\n',matcherStart)+2;
 const matcherSource=publisher.slice(matcherStart,matcherEnd).replace('(db:any,expected:string,observed:string)','(db,expected,observed)');
 const clean=value=>String(value??'').trim();
 const matcher=new Function('clean',matcherSource+';return linkedInCompanyCommentaryMatches;')(clean);
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const expected='Een brongetrouwe afweging. https://example.invalid/original',observed='Een brongetrouwe afweging. https://example.invalid/canonical';
 for(const [name,startMarker,endMarker] of [
  ['publish','if(document&&commentary!==clean(rb?.commentary))','    const truth=rbUrn===postUrn'],
  ['reconcile','if(expectedDocumentUrn&&(!clean(expectedCommentary)||clean(expectedCommentary)!==commentary))','  const idMatch=rbUrn===ref;']
 ]){
  const start=publisher.indexOf(startMarker),end=publisher.indexOf(endMarker,start);assert.ok(start>=0&&end>start,name);
  const block=publisher.slice(start,end);let rpcCalls=0;
  const db={rpc:async()=>{rpcCalls++;return {data:'same canonical text',error:null};}};
  const execute=name==='publish'
   ?new AsyncFunction('document','commentary','rb','db','clean','linkedInCompanyCommentaryMatches',block+'return commentaryMatch;')
   :new AsyncFunction('expectedDocumentUrn','expectedCommentary','commentary','db','clean','linkedInCompanyCommentaryMatches',block+'return commentaryMatch;');
  const run=(doc,text,readback)=>name==='publish'?execute(doc,text,{commentary:readback},db,clean,matcher):execute(doc,text,readback,db,clean,matcher);
  assert.equal(await run('',expected,observed),true,name+' retains ordinary normalization');assert.equal(rpcCalls,2);
  rpcCalls=0;assert.equal(await run('urn:li:document:fixture',expected,expected),true);assert.equal(rpcCalls,0);
  await assert.rejects(run('urn:li:document:fixture',expected,observed),/DOCUMENT_COMMENTARY_READBACK_MISMATCH/);assert.equal(rpcCalls,0,'A normalizer cannot approve different PDF commentary');
  if(name==='reconcile')await assert.rejects(run('urn:li:document:fixture','',''),/DOCUMENT_COMMENTARY_READBACK_MISMATCH/);
 }
});
