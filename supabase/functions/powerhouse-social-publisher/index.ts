import {miraCreativeHoldRequired,buildMiraDistinctCreativeHandoff} from '../_shared/mira-start-pose-brief.mjs';
import {guardPersonalStory} from './story-overlap.mjs';
import {isLinkedInDocumentCopyFailure,linkedInDocumentCopyRepairRequest,linkedInDocumentRepairHasProviderEffect} from '../_shared/linkedin-company-editorial-window.mjs';
import {PDFDocument,StandardFonts,rgb} from 'npm:pdf-lib@1.17.1';
import {renderApprovedLinkedInDocument} from '../_shared/linkedin-document-render.mjs';
import {prepareLinkedInDocument,storeLinkedInDocument,approvedLinkedInDocument,linkedInDocumentReadbackMatches,publishPreparedLinkedInDocument,LINKEDIN_DOCUMENT_TRANSPORT} from '../_shared/linkedin-document-media.mjs';
import {approvedLinkedInImage,linkedInImageReadbackMatches,publishPreparedLinkedInImage,LINKEDIN_IMAGE_TRANSPORT} from '../_shared/linkedin-single-image-transport.mjs';
import {companyImageIntent,ownedCompanyCardIntent,prepareCompanyImage,storeOwnedCompanyCard} from '../_shared/linkedin-company-image-upload.mjs';
import {readLinkedInPostAttachments} from '../_shared/linkedin-post-attachment-readback.mjs';
import {PERSONAL_EDITORIAL_POLICY,personalEditorialViolations} from '../_shared/personal-linkedin-editorial-contract.mjs';
import {normalizeRecommendationEvidence} from '../_shared/recommendation-evidence-normalization.mjs';
import {isVerifiedPersonalExternalSourcePerspective,personalFirstPersonCopyViolations,personalFirstPersonSourceViolations,personalLastMilePublicationViolations,personalFounderDecisionSourceScopeViolations,isVerifiedPersonalMagazineGift,magazineGiftLinkIsExact} from '../_shared/personal-first-person-story-gate.mjs';
import {canRecoverExpiredCompanyClaim,canRecoverExpiredPersonalClaim} from '../_shared/social-publish-claim-recovery.mjs';
import {linkedinDispatchReadiness} from '../_shared/social-publication-schedule.mjs';
import {isTransientPrePublishReviewFailure} from '../_shared/social-prepublish-retry.mjs';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { findAdministeredOrganization, selectCompanyAuthor } from '../_shared/linkedin-organization-acl.mjs';
import {MIRA_MASTER_REFERENCE_ID,MIRA_MASTER_REFERENCE_URL,miraFaceProofValid} from '../_shared/mira-canonical-face.mjs';
import {composioErrorText,readInstagramAccountCandidates,planInstagramReadFailureResume} from '../_shared/composio-instagram-account.mjs';
import {selectMiraProblem} from '../_shared/mira-entrepreneur-caption.mjs';
import {validateResolvedMiraCaptionForDelivery,resolveMiraFrozenWinner,MIRA_GROWTH_EXPERIMENT_CONTRACT} from '../_shared/mira-frozen-winner-contract.mjs';
import {INSTAGRAM_LIVE_PROOF_BATCH,INSTAGRAM_LIVE_PROOF_LOOKBACK_DAYS,instagramLiveProofCandidate,instagramLiveProof} from '../_shared/instagram-live-proof-promotion.mjs';
import {buildPublicCopyOnlyProof,publicCopyOnlyReadDue} from '../_shared/linkedin-personal-public-copy-proof.mjs';
import {ORIGINAL_HISTORICAL_READBACK_BATCH,originalHistoricalProviderReference,originalProviderReadbackResult,originalProviderReadbackErrorCode} from '../_shared/original-skipped-provider-readback-selection.mjs';

// Protected-main promotion bootstrap: social provider-truth contract v1.

const ORG_ID = '6a7037d2d8fce064ac755ec7';
const PERSONAL = '6a70381699afb44349f0fb35';
const COMPANY = '6a70381699afb44349f0fb36';
const INSTAGRAM = '6a70384d99afb44349f0fba9';
const GATE = 'channel-identity-hard-gate-v3';
const CONTRACT = 'arthur-personal-linkedin-identity-v4';
const PUBLICATION_AUTHORITY = 'social-publication-authority-v1';
const INSTAGRAM_POLICY = 'instagram-mira-reel-only-v3';
const channelIds: Record<string,string> = { linkedin_personal: PERSONAL, linkedin_company: COMPANY, instagram_company: INSTAGRAM };
const obligationChannels: Record<string,string> = { linkedin_personal: 'linkedin_personal', linkedin_company: 'linkedin_company', instagram_company: 'instagram' };

const clean = (value: unknown) => String(value ?? '').trim();
async function verifyCurrentPersonalStorySource(db:any,row:any,art:any,runDate:string){
  const original=row.delivery_evidence?.identity_gate_evidence||art.generation_evidence?.identity_gate_evidence||{};
  const id=clean(row.delivery_evidence?.personal_source_recommendation_id
    ||art.generation_evidence?.personal_source_recommendation_id
    ||art.generation_evidence?.recommendation_id);
  if(!/^[a-f0-9-]{36}$/i.test(id))return {ok:false,code:'PERSONAL_ORIGINAL_SOURCE_ID_MISSING'};
  const {data:sourceRow,error}=await db.from('powerhouse_content_recommendations')
    .select('recommendation_id,target_channel,run_date,status,evidence')
    .eq('recommendation_id',id).maybeSingle();
  // Same shape rule as the orchestrator: a string-wrapped JSONB object is read as its object, invalid text stays empty and fails.
  const data=normalizeRecommendationEvidence(sourceRow);
  if(error||!data)return {ok:false,code:'PERSONAL_ORIGINAL_SOURCE_READ_FAILED'};
  if(data.target_channel!=='linkedin_personal'||data.run_date!==runDate
    ||!['suggested','accepted'].includes(clean(data.status)))
    return {ok:false,code:'PERSONAL_ORIGINAL_SOURCE_REJECTED_OR_STALE'};
  const sourceCodes=personalFirstPersonSourceViolations(data.evidence||{},runDate);
  if(sourceCodes.length)return {ok:false,code:'PERSONAL_ORIGINAL_SOURCE_TRUTH_FAILED',violations:sourceCodes};
  if(clean(data.evidence?.content_id)!==clean(original.content_id)
    ||clean(data.evidence?.source_text)!==clean(original.source_text))
    return {ok:false,code:'PERSONAL_ORIGINAL_SOURCE_REVISION_DRIFT'};
  return {ok:true,source_recommendation_id:id};
}

function jsonObject(value:any){
  if(value===null||value===undefined)return {};
  if(typeof value==='string'){
    try{return jsonObject(JSON.parse(value));}catch{return {};}
  }
  if(Array.isArray(value))return value.reduce((acc:any,item:any)=>Object.assign(acc,jsonObject(item)),{});
  if(typeof value==='object'){
    const keys=Object.keys(value);
    if(keys.length>0&&keys.every((key)=>/^\d+$/.test(key)))return {};
    return value;
  }
  return {};
}
const esc = (value: unknown) => String(value ?? '').replaceAll('\\','\\\\').replaceAll('"','\\"').replaceAll('\n','\\n').replaceAll('\r','');
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

async function digest(value: string) { const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)); return [...new Uint8Array(data)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
class BufferHttpError extends Error {
  status: number;
  retryAfter: string | null;
  constructor(status: number, retryAfter: string | null) {
    super(`BUFFER_HTTP_${status}`);
    this.name = 'BufferHttpError';
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

const COMPOSIO_BASE='https://backend.composio.dev/api/v3.1';
const NO_LINKEDIN_ATTACHMENT=Object.freeze({linkedin_image_review:null,linkedin_expected_image_urn:null,linkedin_document_review:null,linkedin_expected_document_urn:null,linkedin_document_editorial_format:null});
async function secret(db:any,name:string){const env=Deno.env.get(name);if(env)return clean(env);const {data}=await db.rpc('bg_geheim',{p_naam:name});return clean(data)||null;}
async function composioExecute(apiKey:string,connectedAccountId:string,toolSlug:string,text:string){
  const response=await fetch(`${COMPOSIO_BASE}/tools/execute/${toolSlug}`,{
    method:'POST',
    headers:{'content-type':'application/json','x-api-key':apiKey},
    body:JSON.stringify({connected_account_id:connectedAccountId,version:'latest',text})
  });
  const body:any=await response.json().catch(()=>({}));
  if(!response.ok||body?.successful!==true){
    throw new Error(`COMPOSIO_${toolSlug}_${response.status}:${clean(body?.error||body?.message||JSON.stringify(body)).slice(0,240)}`);
  }
  return body;
}
async function composioExecuteArgs(apiKey:string,connectedAccountId:string,userId:string,toolSlug:string,args:Record<string,unknown>){
  const response=await fetch(COMPOSIO_BASE+'/tools/execute/'+toolSlug,{
    method:'POST',
    headers:{'content-type':'application/json','x-api-key':apiKey},
    body:JSON.stringify({connected_account_id:connectedAccountId,user_id:userId,version:'latest',arguments:args})
  });
  const body:any=await response.json().catch(()=>({}));
  if(!response.ok||body?.successful!==true){
    const err=composioErrorText(body);
    const e:any=new Error('COMPOSIO_'+toolSlug+'_'+response.status+':'+err.slice(0,240));
    e.http=response.status;e.composioBody=body;throw e;
  }
  return body;
}
function findExpectedLinkedInPersonId(value:any,expected:string):string{
  const wanted=clean(expected);
  if(!wanted)return'';
  if(typeof value==='string'){
    const v=clean(value);
    if(v===wanted||v===`urn:li:person:${wanted}`)return wanted;
    return'';
  }
  if(!value||typeof value!=='object')return'';
  for(const child of Object.values(value)){
    const found=findExpectedLinkedInPersonId(child,wanted);
    if(found)return found;
  }
  return'';
}

async function composioLinkedInContext(db:any){
  const apiKey=await secret(db,'COMPOSIO_API_KEY');
  if(!apiKey)throw new Error('COMPOSIO_LINKEDIN_AUTH_REQUIRED');

  const {data,error}=await db.from('brain_records').select('result').eq('tenant_id','canonical').eq('record_id','linkedin-composio-setup-current-state-v1').maybeSingle();
  if(error)throw new Error('COMPOSIO_LINKEDIN_STATE_READ:'+error.message);
  const rawState=data?.result;
  let state:any={};
  if(typeof rawState==='string'){
    try{state=JSON.parse(rawState)||{};}catch{state={};}
  }else if(rawState&&typeof rawState==='object'){
    state=rawState;
  }
  const expectedPersonUrn=clean(state?.personal_author_urn)||'urn:li:person:N1twnCNCrD';
  const expectedPersonId=expectedPersonUrn.replace(/^urn:li:person:/,'');
  const stateUserId=clean(state?.user_id);

  const candidates:any[]=[];
  const seen=new Set<string>();
  const addCandidate=(accountId:string,userId:string,source:string,alias='',isDefault=false,createdAt='')=>{
    const id=clean(accountId);const uid=clean(userId);
    if(!id||!uid||seen.has(id))return;
    seen.add(id);candidates.push({accountId:id,userId:uid,source,alias:clean(alias),isDefault,createdAt:clean(createdAt)});
  };

  addCandidate(clean(state?.connected_account_id),stateUserId,'setup_state',clean(state?.alias));

  const personalPinned=clean(await secret(db,'COMPOSIO_LINKEDIN_PERSONAL_CONNECTED_ACCOUNT_ID'));
  if(personalPinned)addCandidate(personalPinned,stateUserId,'personal_pinned_secret','linkedin-personal-canonical-current');

  const pinned=clean(await secret(db,'COMPOSIO_LINKEDIN_CONNECTED_ACCOUNT_ID'));
  if(pinned)addCandidate(pinned,stateUserId,'legacy_pinned_secret');

  try{
    const response=await fetch(`${COMPOSIO_BASE}/connected_accounts?toolkit_slugs=linkedin&statuses=ACTIVE&account_type=ALL&limit=50`,{headers:{'x-api-key':apiKey}});
    const body:any=await response.json().catch(()=>({}));
    if(response.ok){
      const items=Array.isArray(body?.items)?body.items:Array.isArray(body?.data?.items)?body.data.items:Array.isArray(body?.data)?body.data:[];
      for(const item of items){
        if(clean(item?.status).toUpperCase()!=='ACTIVE'||item?.is_disabled===true)continue;
        addCandidate(clean(item?.id||item?.connected_account_id),clean(item?.user_id),'active_discovery',clean(item?.alias),item?.is_default===true,clean(item?.created_at));
      }
    }
  }catch(_error){}

  candidates.sort((a:any,b:any)=>{
    const score=(x:any)=>{
      const alias=clean(x.alias).toLowerCase();
      if(alias==='linkedin-personal-canonical-current')return 100;
      if(alias.includes('personal-canonical'))return 90;
      if(x.source==='personal_pinned_secret')return 85;
      if(alias.includes('personal'))return 75;
      if(x.source==='setup_state')return 50;
      if(alias.includes('company')||alias.includes('org'))return 10;
      return 30;
    };
    return score(b)-score(a)||b.createdAt.localeCompare(a.createdAt);
  });

  let lastError='';
  for(const candidate of candidates){
    try{
      const me=await composioExecuteArgs(apiKey,candidate.accountId,candidate.userId,'LINKEDIN_GET_MY_INFO',{});
      const personId=findExpectedLinkedInPersonId(me?.data||me,expectedPersonId);
      if(personId){
        return {apiKey,accountId:candidate.accountId,userId:candidate.userId,personId,connection_source:candidate.source};
      }
      lastError='LINKEDIN_CANONICAL_PERSON_MISMATCH';
    }catch(error){
      lastError=error instanceof Error?error.message:String(error);
    }
  }

  throw new Error('LINKEDIN_REAUTH_REQUIRED:'+clean(lastError).slice(0,220));
}
async function composioLinkedInCompanyContext(db:any){
  const apiKey=await secret(db,'COMPOSIO_API_KEY');
  if(!apiKey)throw new Error('COMPOSIO_LINKEDIN_AUTH_REQUIRED');
  const targetOrg=clean(await secret(db,'COMPOSIO_LINKEDIN_COMPANY_AUTHOR_URN'))||'urn:li:organization:18234216';

  const {data:stateRow,error:stateError}=await db.from('brain_records')
    .select('result').eq('tenant_id','canonical').eq('record_id','linkedin-composio-setup-current-state-v1').maybeSingle();
  if(stateError)throw new Error('COMPOSIO_LINKEDIN_COMPANY_STATE_READ:'+stateError.message);
  const state=jsonObject(stateRow?.result);
  const accountId=clean(state?.company_oauth_connection_id||state?.connected_account_id);
  const oauthVerifiedAt=clean(state?.company_oauth_verified_at);
  const freshVerified=state?.company_oauth_fresh_verified===true;
  const adminVerified=state?.linkedin_company_admin_oauth_proven===true;
  const writeAuthorized=state?.organization_write_scope_authorized===true;
  if(state?.company_ready!==true||!freshVerified||!adminVerified||!writeAuthorized||!accountId||!oauthVerifiedAt){
    throw new Error('LINKEDIN_COMPANY_FRESH_ORG_OAUTH_REQUIRED');
  }

  const response=await fetch(`${COMPOSIO_BASE}/connected_accounts?toolkit_slugs=linkedin&statuses=ACTIVE&account_type=ALL&limit=50`,{headers:{'x-api-key':apiKey}});
  const body:any=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(`COMPOSIO_LINKEDIN_ACCOUNT_DISCOVERY_${response.status}`);
  const items=Array.isArray(body?.items)?body.items:Array.isArray(body?.data?.items)?body.data.items:Array.isArray(body?.data)?body.data:[];
  const item=items.find((candidate:any)=>clean(candidate?.id||candidate?.connected_account_id)===accountId&&clean(candidate?.status).toUpperCase()==='ACTIVE'&&candidate?.is_disabled!==true);
  if(!item)throw new Error('LINKEDIN_COMPANY_BOUND_OAUTH_NOT_ACTIVE');
  const userId=clean(item?.user_id)||clean(state?.user_id);
  if(!userId)throw new Error('COMPOSIO_LINKEDIN_CONNECTED_ACCOUNT_USER_ID_REQUIRED');

  const companyExpectedPersonUrn=clean(state?.personal_author_urn);
  const companyExpectedPersonId=companyExpectedPersonUrn.replace(/^urn:li:person:/,'');
  if(!companyExpectedPersonId)throw new Error('LINKEDIN_COMPANY_OAUTH_PRINCIPAL_UNVERIFIED');
  const me=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_GET_MY_INFO',{});
  const personId=findExpectedLinkedInPersonId(me?.data||me,companyExpectedPersonId);
  if(!personId)throw new Error('LINKEDIN_COMPANY_OAUTH_PRINCIPAL_MISMATCH');

  const companies=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_GET_COMPANY_INFO',{role:'ADMINISTRATOR',count:100,start:0,state:'APPROVED'});
  const organizationSearch=await findAdministeredOrganization({first:companies?.data||companies,targetOrg,
    readPage:async(start:number)=>{
      const page=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_GET_COMPANY_INFO',{role:'ADMINISTRATOR',count:100,start,state:'APPROVED'});
      return page?.data||page;
    }});
  const raw=JSON.stringify(organizationSearch.page);
  const targetOrgId=targetOrg.replace(/^urn:li:organization:/,'');
  const organizationAdminVerified=raw.includes(targetOrg)||raw.includes(targetOrgId);
  if(!organizationAdminVerified)throw new Error('LINKEDIN_COMPANY_ADMIN_ROLE_REQUIRED');

  return {
    apiKey,accountId,userId,personId,targetOrg,
    organizationAdminVerified:true,
    organizationWriteScopeAuthorized:true,
    companyOauthFreshVerified:true,
    companyReadbackReady:state?.company_readback_ready===true,
    adminOauthVerifiedAt:oauthVerifiedAt,
    connection_source:'fresh_bound_organization_admin_oauth'
  };
}

async function preflightLinkedInCompanyComposio(db:any){
  const {accountId,targetOrg,organizationAdminVerified,organizationWriteScopeAuthorized,companyOauthFreshVerified,companyReadbackReady,adminOauthVerifiedAt}=await composioLinkedInCompanyContext(db);
  return {
    provider:'composio',
    provider_auth_preflight:'passed',
    provider_auth_checked_at:new Date().toISOString(),
    account_id:accountId,
    organization_urn:targetOrg,
    organization_capability_verified:organizationAdminVerified===true&&companyOauthFreshVerified===true,
    linkedin_company_admin_oauth_proven:organizationAdminVerified===true,
    organization_write_scope_authorized:organizationWriteScopeAuthorized===true,
    organization_write_scope_verified:false,
    company_oauth_fresh_verified:companyOauthFreshVerified===true,
    company_oauth_connection_id:accountId,
    company_oauth_verified_at:adminOauthVerifiedAt,
    company_readback_ready:companyReadbackReady===true,
    organization_read_capability_required_for_write:true
  };
}

async function preflightLinkedInCompanyViaComposio(db:any){
  const ctx=await composioLinkedInCompanyContext(db);
  if(ctx.organizationAdminVerified!==true||ctx.organizationWriteScopeAuthorized!==true||ctx.companyOauthFreshVerified!==true)throw new Error('LINKEDIN_COMPANY_FRESH_ORG_OAUTH_REQUIRED');
  return {apiKey:ctx.apiKey,accountId:ctx.accountId,userId:ctx.userId,organizationUrn:ctx.targetOrg,organizationAdminVerified:true,organizationWriteScopeAuthorized:true,companyOauthFreshVerified:true,companyReadbackReady:ctx.companyReadbackReady,adminOauthVerifiedAt:ctx.adminOauthVerifiedAt};
}

async function readCurrentLinkedInDocumentPlan(db:any,art:any,runDate:string,textHash:string){
  const plan=art.generation_evidence?.linkedin_document_preparation_intent;
  const strategy=art.generation_evidence?.original_editorial_strategy;
  if(!['linkedin_personal','linkedin_company'].includes(art.channel)
    ||plan?.contract!=='LINKEDIN-APPROVED-COPY-DOCUMENT-INTENT-v1'
    ||plan.channel!==art.channel||plan.run_date!==runDate||plan.final_text_hash!==textHash
    ||plan.template_version!=='LINKEDIN-APPROVED-COPY-PDF-v1'||plan.editorial_format!=='carrousel'
    ||strategy?.contract!=='ORIGINAL_LINKEDIN_EDITORIAL_DECISION-v1'
    ||strategy.sourceId!==plan.source_id||strategy.sourceRevision!==plan.source_revision
    ||strategy.selection?.format!=='carrousel'||strategy.channel!==art.channel
    ||strategy.runDate!==runDate||strategy.draft_body_sha256!==textHash
    ||art.generation_evidence?.final_copy_approved!==true||!/^[a-f0-9]{64}$/.test(plan.source_revision||''))
    throw new Error('LINKEDIN_DOCUMENT_SOURCE_BINDING_REQUIRED');
  const {data:source,error}=await db.from('powerhouse_content_recommendations')
    .select('recommendation_id,run_date,target_channel,status,reason,evidence')
    .eq('recommendation_id',plan.source_id).maybeSingle();
  if(error||!source)throw new Error('LINKEDIN_DOCUMENT_SOURCE_READ_FAILED');
  if(source.target_channel!==art.channel||source.run_date!==runDate
    ||!['suggested','accepted'].includes(clean(source.status)))
    throw new Error('LINKEDIN_DOCUMENT_SOURCE_REJECTED_OR_STALE');
  const revision=await digest(JSON.stringify({id:clean(source.recommendation_id),reason:source.reason||null,evidence:source.evidence||null}));
  if(revision!==plan.source_revision)throw new Error('LINKEDIN_DOCUMENT_SOURCE_REVISION_DRIFT');
  if(art.channel==='linkedin_personal'&&personalFirstPersonSourceViolations(source.evidence||{},runDate).length)
    throw new Error('LINKEDIN_DOCUMENT_PERSONAL_SOURCE_TRUTH_REQUIRED');
  return plan;
}

async function recordLinkedInDocumentCopyFailure(db:any,row:any,art:any,runDate:string,textHash:string,code:string){
  if(!isLinkedInDocumentCopyFailure(code))return false;
  const plan=await readCurrentLinkedInDocumentPlan(db,art,runDate,textHash);
  const previous=row.delivery_evidence||{};
  if(clean(row.delivery_ref)||linkedInDocumentRepairHasProviderEffect(previous)
    ||previous.linkedin_document_upload_checkpoint||previous.linkedin_document_upload_receipt
    ||Object.hasOwn(art.generation_evidence||{},'linkedin_document_manifest')
    ||await digest(clean(art.body))!==textHash)return false;
  const [{data:capabilities,error:capError},{data:obligation,error:obligationError}]=await Promise.all([
    db.from('powerhouse_social_publish_capabilities_v1').select('consumed_at,revoked_at').eq('run_date',runDate).eq('channel',row.channel),
    db.from('content_publication_obligations').select('status,external_id,evidence').eq('tenant_id','canonical').eq('publication_date',runDate).eq('channel',row.channel).maybeSingle()
  ]);
  if(capError||obligationError)throw new Error('LINKEDIN_DOCUMENT_COPY_REPAIR_PROOF_READ_FAILED');
  if((capabilities||[]).some((cap:any)=>!!cap.consumed_at||!cap.revoked_at)||obligation?.external_id
    ||['DISPATCHED','PUBLISHED','LIVE_PROVEN','MEASURED','LEARNED'].includes(obligation?.status)
    ||linkedInDocumentRepairHasProviderEffect(obligation?.evidence))return false;
  const repair=linkedInDocumentCopyRepairRequest({runDate,channel:row.channel,plan,textHash,code,
    previous:previous.linkedin_document_editorial_repair||null,at:new Date().toISOString()});
  if(!repair)return false;
  repair.previous_text_review={pre_publish_gate:previous.pre_publish_gate||null,review_status:previous.review_status||null,reviewed_text_hash:previous.reviewed_text_hash||null};
  const evidence={...previous,linkedin_document_editorial_repair:repair,
    error:repair.status==='EXHAUSTED'?'LINKEDIN_DOCUMENT_COPY_REPAIR_EXHAUSTED':'LINKEDIN_DOCUMENT_COPY_REPAIR_REQUIRED',
    pre_publish_gate:'blocked',provider_create_success:false,provider_truth_verified:false,possible_provider_side_effect:false};
  const {data:saved,error}=await db.from('powerhouse_channel_decisions')
    .update({state:repair.status==='REQUESTED'?'decided':'blocked',delivery_evidence:evidence,updated_at:new Date().toISOString()})
    .eq('run_date',runDate).eq('channel',row.channel).eq('state','content_ready').eq('decision','publish')
    .is('delivery_ref',null).eq('updated_at',row.updated_at).select('channel').maybeSingle();
  if(error)throw new Error('LINKEDIN_DOCUMENT_COPY_REPAIR_REQUEST_WRITE_FAILED');
  if(!saved)return false;
  await recordObligation(db,runDate,row.channel,'BLOCKED',null,evidence,
    repair.status==='EXHAUSTED'?'Original editor must resolve the blocked document; no further automatic rewrite or publication.':'Original editor may revise this exact source once, then require new independent text and PDF review.',evidence.error);
  return true;
}

async function prepareLinkedInDocumentHandoff(db:any,storageBase:string,row:any,art:any,runDate:string,textHash:string){
  const plan=await readCurrentLinkedInDocumentPlan(db,art,runDate,textHash);
  const rendered=await renderApprovedLinkedInDocument({body:clean(art.body),runDate,channel:row.channel,pdfLib:{PDFDocument,StandardFonts,rgb}});
  if(rendered.final_text_hash!==textHash||rendered.template_version!==plan.template_version)
    throw new Error('LINKEDIN_DOCUMENT_RENDER_BINDING_REQUIRED');
  const account:any=row.channel==='linkedin_company'?await composioLinkedInCompanyContext(db):await composioLinkedInContext(db);
  if(row.channel==='linkedin_company'&&(account.organizationAdminVerified!==true
    ||account.organizationWriteScopeAuthorized!==true||account.companyOauthFreshVerified!==true||account.companyReadbackReady!==true))
    throw new Error('LINKEDIN_DOCUMENT_COMPANY_AUTHORITY_REQUIRED');
  const authorUrn=row.channel==='linkedin_company'?await linkedinCompanyAuthorUrn(db):`urn:li:person:${clean(account.personId)}`;
  if(!new RegExp(row.channel==='linkedin_company'?'^urn:li:organization:[A-Za-z0-9_-]+$':'^urn:li:person:[A-Za-z0-9_-]+$').test(authorUrn))
    throw new Error('LINKEDIN_DOCUMENT_AUTHOR_REQUIRED');
  const intent={...plan,text_sha256:textHash,media_sha256:rendered.final_media_sha256,mime_type:'application/pdf',author_urn:authorUrn};
  let version=clean(row.updated_at);
  let evidence=row.delivery_evidence||{};
  const saveCheckpoint=async(checkpoint:any,receipt:any=null)=>{
    const updatedAt=new Date(Math.max(Date.now(),Date.parse(version)+1)).toISOString();
    const next={...evidence,linkedin_document_upload_checkpoint:checkpoint};
    delete next.first_time_right_preflight;
    if(receipt)next.linkedin_document_upload_receipt=receipt;
    const {data,error}=await db.from('powerhouse_channel_decisions')
      .update({delivery_evidence:next,updated_at:updatedAt}).eq('run_date',runDate)
      .eq('channel',row.channel).eq('state','content_ready').eq('decision','publish')
      .is('delivery_ref',null).eq('updated_at',version).select('updated_at').maybeSingle();
    if(error)throw new Error('LINKEDIN_DOCUMENT_CHECKPOINT_WRITE_FAILED');
    if(!data)return false;
    version=clean(data.updated_at);evidence=next;return true;
  };
  // Immutable content-addressed asset; a collision is read and byte-checked by
  // the separate reviewer. Never overwrite another asset or issue a post here.
  await storeLinkedInDocument({storage:db.storage,storageBase,sha:rendered.final_media_sha256,bytes:rendered.bytes,fetchFile:fetch});
  const receipt=await prepareLinkedInDocument({ctx:{...account,authorUrn},intent,bytes:rendered.bytes,
    checkpoint:evidence.linkedin_document_upload_checkpoint,saveCheckpoint,fetchProxy:fetch});
  if(!receipt)return 'LINKEDIN_DOCUMENT_UPLOAD_PENDING';
  if(!await saveCheckpoint(evidence.linkedin_document_upload_checkpoint,receipt))
    return 'LINKEDIN_DOCUMENT_CONCURRENT_PREPARATION';
  const {data:current,error}=await db.from('powerhouse_content_artifacts')
    .select('channel,body,generation_evidence,updated_at').eq('run_date',runDate)
    .eq('channel',row.channel).eq('status','content_ready').maybeSingle();
  if(error||!current)throw new Error('LINKEDIN_DOCUMENT_ARTIFACT_READ_FAILED');
  if(await digest(clean(current.body))!==textHash)return 'LINKEDIN_DOCUMENT_ARTIFACT_REVISED';
  await readCurrentLinkedInDocumentPlan(db,current,runDate,textHash);
  const manifest={contract:'LINKEDIN-DOCUMENT-MANIFEST-v1',channel:row.channel,channel_id:channelIds[row.channel],
    run_date:runDate,final_text_hash:textHash,final_media_sha256:rendered.final_media_sha256,mime_type:'application/pdf',
    provider_document_urn:receipt.provider_document_urn,author_urn:receipt.author_urn,title:rendered.title,
    page_count:rendered.page_count,template_version:rendered.template_version,source_id:plan.source_id,source_revision:plan.source_revision};
  const {data:saved,error:saveError}=await db.from('powerhouse_content_artifacts')
    .update({generation_evidence:{...current.generation_evidence,linkedin_document_manifest:manifest},updated_at:new Date().toISOString()})
    .eq('run_date',runDate).eq('channel',row.channel).eq('status','content_ready')
    .eq('updated_at',current.updated_at).select('channel').maybeSingle();
  if(saveError)throw new Error('LINKEDIN_DOCUMENT_MANIFEST_WRITE_FAILED');
  return saved?'LINKEDIN_DOCUMENT_READY_FOR_INDEPENDENT_REVIEW':'LINKEDIN_DOCUMENT_CONCURRENT_PREPARATION';
}

async function readCurrentCompanyImagePlan(db:any,art:any,runDate:string){
  const plan=art.generation_evidence.linkedin_image_preparation_intent;
  const {data:source,error:sourceError}=await db.from('powerhouse_content_recommendations')
    .select('recommendation_id,run_date,target_channel,recommendation_type,topic_key,status,evidence').eq('recommendation_id',plan.source_id).maybeSingle();
  if(sourceError)throw new Error('LINKEDIN_IMAGE_SOURCE_READ_FAILED');
  const freshPlan=plan.owned_card_id?ownedCompanyCardIntent({source,runDate}):companyImageIntent({source,runDate});
  if(!freshPlan||Object.entries(freshPlan).some(([field,value])=>plan[field]!==value)
    ||art.generation_evidence.recommendation_id!==freshPlan.source_id)
    throw new Error('LINKEDIN_IMAGE_SOURCE_APPROVAL_CHANGED');
  return freshPlan;
}

async function prepareCompanyImageHandoff(db:any,storageBase:string,row:any,art:any,runDate:string,textHash:string){
  const freshPlan=await readCurrentCompanyImagePlan(db,art,runDate);
  const intent={...freshPlan,text_sha256:textHash};
  const ctx=await composioLinkedInCompanyContext(db);
  let version=clean(row.updated_at);
  let evidence=row.delivery_evidence||{};
  const saveCheckpoint=async(checkpoint:any,receipt:any=null)=>{
    const updatedAt=new Date(Math.max(Date.now(),Date.parse(version)+1)).toISOString();
    const next={...evidence,linkedin_image_upload_checkpoint:checkpoint};
    delete next.first_time_right_preflight;
    if(receipt)next.linkedin_image_upload_receipt=receipt;
    const {data,error}=await db.from('powerhouse_channel_decisions')
      .update({delivery_evidence:next,updated_at:updatedAt}).eq('run_date',runDate)
      .eq('channel','linkedin_company').eq('state','content_ready').eq('decision','publish')
      .is('delivery_ref',null).eq('updated_at',version).select('updated_at').maybeSingle();
    if(error)throw new Error('LINKEDIN_IMAGE_CHECKPOINT_WRITE_FAILED');
    if(!data)return false;
    version=clean(data.updated_at);
    evidence=next;
    return true;
  };
  const checkpoint=evidence.linkedin_image_upload_checkpoint;
  if(freshPlan.owned_card_id&&!checkpoint)
    await storeOwnedCompanyCard({storage:db.storage,plan:freshPlan,storageBase,fetchFile:fetch});
  const receipt=await prepareCompanyImage({ctx,intent,checkpoint,storageBase,saveCheckpoint,fetchProxy:fetch,fetchFile:fetch});
  if(!receipt)return 'LINKEDIN_IMAGE_UPLOAD_PENDING';
  if(!await saveCheckpoint({intent,phase:'AVAILABLE',image_urn:receipt.provider_image_urn},receipt))
    return 'LINKEDIN_IMAGE_CONCURRENT_PREPARATION';
  // Persist the provider receipt before exposing a manifest to the separate
  // reviewer. A later preparation can repair an interrupted manifest write.
  const {data:current,error:artifactError}=await db.from('powerhouse_content_artifacts')
    .select('body,generation_evidence,updated_at').eq('run_date',runDate)
    .eq('channel','linkedin_company').eq('status','content_ready').maybeSingle();
  if(artifactError)throw new Error('LINKEDIN_IMAGE_ARTIFACT_READ_FAILED');
  const currentPlan=current?.generation_evidence?.linkedin_image_preparation_intent;
  if(!currentPlan||Object.entries(freshPlan).some(([field,value])=>currentPlan[field]!==value)
    ||await digest(clean(current.body))!==textHash)
    return 'LINKEDIN_IMAGE_ARTIFACT_REVISED';
  const manifest={contract:'LINKEDIN-SINGLE-IMAGE-MANIFEST-v1',channel:'linkedin_company',channel_id:COMPANY,
    run_date:runDate,final_text_hash:textHash,final_media_sha256:intent.media_sha256,mime_type:intent.mime_type,
    provider_image_urn:receipt.provider_image_urn,author_urn:receipt.author_urn};
  const {data:saved,error:saveError}=await db.from('powerhouse_content_artifacts')
    .update({generation_evidence:{...current.generation_evidence,linkedin_image_manifest:manifest},updated_at:new Date().toISOString()})
    .eq('run_date',runDate).eq('channel','linkedin_company').eq('status','content_ready')
    .eq('updated_at',current.updated_at).select('channel').maybeSingle();
  if(saveError)throw new Error('LINKEDIN_IMAGE_MANIFEST_WRITE_FAILED');
  return saved?'LINKEDIN_IMAGE_READY_FOR_INDEPENDENT_REVIEW':'LINKEDIN_IMAGE_CONCURRENT_PREPARATION';
}

function isLinkedInAuthPreflightError(error:any){
  const message=clean(error instanceof Error?error.message:error).toUpperCase();
  const status=Number((error as any)?.http||0);
  return status===401||status===403
    ||message.includes('REVOKED_ACCESS_TOKEN')
    ||message.includes('UNAUTHORIZED')
    ||message.includes('TOKEN')
    ||message.includes('AUTH_REQUIRED')
    ||message.includes('CONNECTION_REQUIRED')
    ||message.includes('CANONICAL_CONNECTION_NOT_PINNED')
    ||message.includes('PINNED_CONNECTION_NOT_ACTIVE')
    ||message.includes('HUMAN_BOUNDARY_R_ORGANIZATION_ADMIN_REQUIRED')
    ||message.includes('COMPANY_REAUTH_REQUIRED')
    ||message.includes('ADMIN_OAUTH_REQUIRED')
    ||message.includes('FRESH_ORG_OAUTH_REQUIRED')
    ||message.includes('BOUND_OAUTH_NOT_ACTIVE')
    ||message.includes('OAUTH_PRINCIPAL')
    ||message.includes('ADMIN_ROLE_REQUIRED')
    ||message.includes('ORGANIZATION_ADMIN')
    ||message.includes('ORGANIZATION PERMISSIONS')
    ||message.includes('INSUFFICIENT_SCOPE')
    ||message.includes('NOT_ENOUGH_PERMISSIONS');
}

async function preflightLinkedInComposio(db:any){
  const {apiKey,accountId,userId}=await composioLinkedInContext(db);
  const me=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_GET_MY_INFO',{});
  const personId=deepPickString(me?.data||me,['id']);
  if(!personId)throw new Error('COMPOSIO_LINKEDIN_PERSON_ID_MISSING');
  return {provider:'composio',provider_auth_preflight:'passed',provider_auth_checked_at:new Date().toISOString(),account_id:accountId,person_id:personId};
}

async function runLinkedInCockpitAutopilot(db:any){
  const {data:actions,error}=await db.from('powerhouse_sales_actions')
    .select('action_id,action_type,channel,source_url,message_draft,status,person_name,company_name,evidence,priority')
    .eq('status','suggested')
    .eq('action_type','reply_post')
    .eq('channel','linkedin_personal')
    .order('priority',{ascending:false})
    .limit(3);
  if(error)throw new Error('LINKEDIN_COCKPIT_AUTOPILOT_READ:'+error.message);
  const results:any[]=[];
  for(const action of actions||[]){
    const type=clean(action.action_type);
    const sourceUrl=clean(action.source_url);
    const message=clean(action.message_draft);
    if(type!=='reply_post'){
      results.push({action_id:action.action_id,status:'exception',reason:['reply_dm','activate_connection'].includes(type)?'LINKEDIN_CAPABILITY_NOT_AVAILABLE':'ACTION_TYPE_NOT_AUTOMATABLE',action_type:type});
      continue;
    }
    if(!/^https:\/\/(?:www\.)?linkedin\.com\/(?:posts\/|feed\/update\/|pulse\/)/i.test(sourceUrl)||!message){
      results.push({action_id:action.action_id,status:'blocked',reason:'CONCRETE_POST_CONTEXT_REQUIRED'});
      continue;
    }
    // Brain must supply an exact authoritative share/UGC URN. LinkedIn
    // activity links cannot be guessed into share URNs, and ordinary post
    // URLs are insufficient for the structured LinkedIn comment mutation.
    const evidence=action.evidence||{};
    const gate=evidence.social_execution_gate||{};
    const sourceUrn=clean(evidence.linkedin_post_urn||evidence.post_urn||evidence?.commercial_intelligence?.post_urn||gate.post_urn)
      ||(decodeURIComponent(sourceUrl).match(/urn:li:(?:share|ugcPost):[0-9]+/)||[])[0]||'';
    if(gate.quality_passed!==true||!/^urn:li:(?:share|ugcPost):[0-9]+$/.test(sourceUrn)||message.length>1250){
      results.push({action_id:action.action_id,status:'held',reason:'VERIFIED_POST_URN_AND_QUALITY_GATE_REQUIRED'});
      continue;
    }
    const {data:claimed,error:claimError}=await db.from('powerhouse_sales_actions')
      .update({status:'waiting',updated_at:new Date().toISOString()})
      .eq('action_id',action.action_id).eq('status','suggested')
      .select('action_id').maybeSingle();
    if(claimError)throw new Error('LINKEDIN_COCKPIT_AUTOPILOT_CLAIM:'+claimError.message);
    if(!claimed){results.push({action_id:action.action_id,status:'skipped',reason:'ALREADY_CLAIMED'});continue;}
    let providerId='';
    let providerEvidence:any=null;
    try{
      const {apiKey,accountId,userId,personId}=await composioLinkedInContext(db);
      const post=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_GET_POST_CONTENT',{post_id:sourceUrn});
      const remotePostUrn=deepPickLinkedInPostUrn(post?.data||post);
      if(remotePostUrn!==sourceUrn)throw new Error('LINKEDIN_TARGET_POST_READBACK_MISMATCH');
      const provider=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_CREATE_COMMENT_ON_POST',{
        target_urn:sourceUrn,object:sourceUrn,actor:'urn:li:person:'+personId,
        message:{text:message}
      });
      providerId=deepPickId(provider?.data||provider,['id','comment_id','commentId']);
      if(!providerId)throw new Error('COMPOSIO_LINKEDIN_COMMENT_ID_MISSING');
      providerEvidence={...(action.evidence||{}),autopilot:{version:'linkedin-cockpit-autopilot-v1',provider:'composio',tool:'LINKEDIN_CREATE_COMMENT_ON_POST',provider_id:providerId,source_url:sourceUrl,post_urn:sourceUrn,provider_ack_verified:true,exact_readback_available:false,republish_forbidden:true,executed_at:new Date().toISOString()}};
      const {error:updateError}=await db.from('powerhouse_sales_actions')
        .update({status:'done',executed_at:new Date().toISOString(),evidence:providerEvidence,updated_at:new Date().toISOString()})
        .eq('action_id',action.action_id).eq('status','waiting');
      if(updateError)throw new Error('LINKEDIN_COCKPIT_AUTOPILOT_COMPLETE:'+updateError.message);
      const dedupe=await digest('cockpit-autopilot:'+action.action_id+':'+providerId);
      const {error:outcomeError}=await db.rpc('powerhouse_record_outcome',{p_action_id:action.action_id,p_dedupe_key:dedupe,p_outcome_type:'executed',p_evidence:providerEvidence.autopilot,p_revenue_eur:0});
      if(outcomeError)throw new Error('LINKEDIN_COCKPIT_AUTOPILOT_OUTCOME:'+outcomeError.message);
      results.push({action_id:action.action_id,status:'executed',provider:'composio',provider_id:providerId,provider_ack_verified:true});
    }catch(error){
      const messageError=error instanceof Error?error.message:String(error);
      if(providerId){
        const evidence=providerEvidence||{...(action.evidence||{}),autopilot:{version:'linkedin-cockpit-autopilot-v1',provider:'composio',provider_id:providerId,source_url:sourceUrl,provider_ack_verified:true,republish_forbidden:true}};
        evidence.autopilot={...(evidence.autopilot||{}),reconciliation_required:true,writeback_error:messageError,failed_at:new Date().toISOString()};
        await db.from('powerhouse_sales_actions').update({status:'done',executed_at:new Date().toISOString(),evidence,updated_at:new Date().toISOString()}).eq('action_id',action.action_id);
        results.push({action_id:action.action_id,status:'reconciliation_required',provider:'composio',provider_id:providerId,reason:messageError,republish_forbidden:true});
        continue;
      }
      const evidence={...(action.evidence||{}),autopilot:{version:'linkedin-cockpit-autopilot-v1',failed_at:new Date().toISOString(),error:messageError,source_url:sourceUrl}};
      await db.from('powerhouse_sales_actions').update({status:'error',evidence,updated_at:new Date().toISOString()}).eq('action_id',action.action_id).eq('status','waiting');
      results.push({action_id:action.action_id,status:'failed_pre_provider',error:messageError});
    }
  }
  return results;
}

const INSTAGRAM_CANONICAL_USERNAME='bedrijfsgeheugen.nl';
async function inspectInstagramComposioIdentity(apiKey:string,accountId:string,userId:string){
  const info=await composioExecuteArgs(apiKey,accountId,userId,'INSTAGRAM_GET_USER_INFO',{ig_user_id:'me',fields:'id,user_id,username,name,account_type'});
  const data=info?.data||info;
  const providerUserId=deepPickString(data,['user_id']);
  const providerNodeId=deepPickString(data,['id']);
  const username=deepPickString(data,['username']).toLowerCase();
  const accountType=deepPickString(data,['account_type']).toUpperCase();
  if(!providerUserId||!providerNodeId||!username)throw new Error('COMPOSIO_INSTAGRAM_IDENTITY_UNREADABLE');
  if(username!==INSTAGRAM_CANONICAL_USERNAME)throw new Error('COMPOSIO_INSTAGRAM_CANONICAL_IDENTITY_REQUIRED');
  if(!['BUSINESS','CREATOR','MEDIA_CREATOR'].includes(accountType))throw new Error('COMPOSIO_INSTAGRAM_BUSINESS_OR_CREATOR_REQUIRED');
  return {accountId,userId,providerUserId,providerNodeId,username,accountType};
}
async function resolveUniqueInstagramAccount(apiKey:string,active:any[]){
  const identities:any[]=[];
  let transportError='';
  for(const item of active){
    try{
      const identity=await inspectInstagramComposioIdentity(apiKey,item.accountId,item.userId);
      identities.push({...identity,isDefault:item.isDefault===true,alias:item.alias});
    }catch(error:any){if(error?.http)transportError=clean(error.message);}
  }
  const canonical=identities.filter(x=>x.username===INSTAGRAM_CANONICAL_USERNAME&&!!x.providerUserId&&['BUSINESS','CREATOR','MEDIA_CREATOR'].includes(x.accountType));
  if(canonical.length===0)throw new Error('COMPOSIO_INSTAGRAM_CANONICAL_IDENTITY_REQUIRED'+(transportError?':'+transportError:''));
  const providerIds=[...new Set(canonical.map(x=>x.providerUserId))];
  if(providerIds.length!==1)throw new Error('COMPOSIO_INSTAGRAM_CONNECTION_AMBIGUOUS');
  canonical.sort((a,b)=>Number(b.alias==='bedrijfsgeheugen-canonical')-Number(a.alias==='bedrijfsgeheugen-canonical')||Number(b.isDefault)-Number(a.isDefault)||a.accountId.localeCompare(b.accountId));
  return {...canonical[0],credentialCount:canonical.length};
}
async function canonicalInstagramComposioContext(db:any){
  const apiKey=await secret(db,'COMPOSIO_API_KEY');
  if(!apiKey)throw new Error('COMPOSIO_INSTAGRAM_AUTH_REQUIRED');
  const explicitId=await secret(db,'COMPOSIO_INSTAGRAM_CONNECTED_ACCOUNT_ID');
  const {candidates,configuredAccountMissing}=await readInstagramAccountCandidates({apiKey,explicitId:explicitId||'',base:COMPOSIO_BASE});
  return {apiKey,configuredAccountMissing,...await resolveUniqueInstagramAccount(apiKey,candidates)};
}

async function composioConnectedAccount(db:any,toolkit:string,secretName:string){
  const apiKey=await secret(db,'COMPOSIO_API_KEY');
  if(!apiKey)throw new Error(`COMPOSIO_${toolkit.toUpperCase()}_AUTH_REQUIRED`);
  let accountId=await secret(db,secretName);
  if(!accountId){
    const response=await fetch(`${COMPOSIO_BASE}/connected_accounts?toolkit_slugs=${encodeURIComponent(toolkit)}&statuses=ACTIVE`,{headers:{'x-api-key':apiKey}});
    const body:any=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(`COMPOSIO_${toolkit.toUpperCase()}_ACCOUNT_DISCOVERY_${response.status}`);
    const items=Array.isArray(body?.items)?body.items:Array.isArray(body?.data?.items)?body.data.items:Array.isArray(body?.data)?body.data:[];
    const active=items.filter((item:any)=>clean(item?.status).toUpperCase()==='ACTIVE'||!clean(item?.status));
    if(active.length===0)throw new Error(`COMPOSIO_${toolkit.toUpperCase()}_CONNECTION_REQUIRED`);
    if(active.length===1){
      accountId=clean(active[0]?.id||active[0]?.connected_account_id);
    } else {
      throw new Error(`COMPOSIO_${toolkit.toUpperCase()}_CONNECTION_AMBIGUOUS`);
    }
  }
  if(!accountId)throw new Error(`COMPOSIO_${toolkit.toUpperCase()}_CONNECTION_REQUIRED`);
  return {apiKey,accountId};
}
function deepPickLinkedInPostUrn(value:any):string{
  if(typeof value==='string'&&/^urn:li:(ugcPost|share):[A-Za-z0-9_-]+$/.test(value.trim()))return value.trim();
  if(!value||typeof value!=='object')return'';
  for(const v of Object.values(value)){const found=deepPickLinkedInPostUrn(v);if(found)return found;}
  return'';
}
function isLinkedInAuthFailure(error:any){
  const status=Number(error?.http||error?.status||0);
  const message=clean(error?.message||error).toUpperCase();
  return status===401||status===403||message.includes('REVOKED_ACCESS_TOKEN')||message.includes('UNAUTHORIZED')||message.includes('AUTH_REQUIRED')||message.includes('CONNECTION_REQUIRED')||message.includes('TOKEN_EXPIRED')||message.includes('EXPIRED_TOKEN');
}
async function preflightLinkedInViaComposio(db:any){
  const {apiKey,accountId,userId,personId}=await composioLinkedInContext(db);
  if(!personId)throw new Error('COMPOSIO_LINKEDIN_PERSON_ID_MISSING');
  return {apiKey,accountId,userId,personId};
}
// Publication time is provider evidence. Observation/authorization time and
// create-ACK metadata never supply a missing personal publication timestamp.
function linkedInNativePublicationTime(value:any){
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<=0)return {publishedAt:null,published_at:null};
  const date=new Date(value);
  return Number.isFinite(date.getTime())?{publishedAt:value,published_at:date.toISOString()}:{publishedAt:null,published_at:null};
}

async function publishLinkedInPersonalViaComposio(db:any,art:any,approval:any,image:any=null,document:any=null){
  // Last-metre transport veto: re-hash the actual bytes about to be sent.
  // This cannot be bypassed by a stale PASS, prior capability or accepted news.
  const commentary=clean(art.body);
  const exactFinalHash=await digest(commentary);
  // Ensure THIS original publisher deployment carries the latest source-bound founder
  // guard. The older production bundle preceded the protected reviewer update.
  // A successful reviewer or consumed capability never permits unsupported
  // first-person customer/team claims; veto before any provider POST.
  const unverifiedFounderClaims=personalFounderDecisionSourceScopeViolations(commentary,approval?.evidence||{});
  if(unverifiedFounderClaims.length)
    throw new Error('PERSONAL_FOUNDER_SOURCE_SCOPE_LAST_MILE_VETO:'+unverifiedFounderClaims.join(','));
  const lastMileViolations=personalLastMilePublicationViolations({
    text:commentary,evidence:approval?.evidence,runDate:approval?.runDate,
    review:approval?.review,expectedTextHash:approval?.expectedTextHash,
    actualTextHash:exactFinalHash,sourceVerified:approval?.sourceVerified
  });
  if(lastMileViolations.length)
    throw new Error('PERSONAL_LAST_MILE_PUBLICATION_VETO:'+lastMileViolations.join(','));
  const {apiKey,accountId,userId,personId}=await composioLinkedInContext(db);
  if(!personId)throw new Error('COMPOSIO_LINKEDIN_PERSON_ID_MISSING');
  const author=`urn:li:person:${personId}`;
  let createdData:any=null;
  let postUrn:string;
  if(image&&document)throw new Error('LINKEDIN_EXCLUSIVE_MEDIA_REQUIRED');
  if(document){
    postUrn=await publishPreparedLinkedInDocument({apiKey,accountId,userId,author,commentary,document});
  }else if(image){
    postUrn=await publishPreparedLinkedInImage({apiKey,accountId,userId,author,commentary,image});
  }else{
    const created=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_CREATE_LINKED_IN_POST',{author,commentary,visibility:'PUBLIC',lifecycleState:'PUBLISHED'});
    createdData=created?.data||created;
    postUrn=clean(createdData?.x_restli_id)||deepPickLinkedInPostUrn(createdData);
  }
  if(!postUrn)throw new Error('COMPOSIO_LINKEDIN_POST_URN_MISSING');
  try{
    const readback=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_GET_POST_CONTENT',{post_id:postUrn});
    const rb=readback?.data||readback;
    const rbUrn=clean(rb?.id)||deepPickLinkedInPostUrn(rb);
    const truth=rbUrn===postUrn&&clean(rb?.author)===author&&clean(rb?.commentary)===commentary&&clean(rb?.lifecycleState).toUpperCase()==='PUBLISHED';
    if(!truth)throw new Error('COMPOSIO_LINKEDIN_EXACT_READBACK_MISMATCH');
    if(!linkedInImageReadbackMatches(rb,image?.provider_image_urn||''))throw new Error('LINKEDIN_IMAGE_ATTACHMENT_READBACK_MISMATCH');
    if(!linkedInDocumentReadbackMatches(rb,document?.provider_document_urn||''))throw new Error('LINKEDIN_DOCUMENT_ATTACHMENT_READBACK_MISMATCH');
    const publicationTime=linkedInNativePublicationTime(rb?.publishedAt);
    return {
      provider:'composio',
      provider_post_id:postUrn,
      provider_create_success:true,
      provider_truth_verified:true,
      provider_truth_checked_at:new Date().toISOString(),
      provider_status:'published',
      republish_forbidden:true,
      published_at:publicationTime.published_at,
      author_urn:author,
      linkedin_attachment_readback:readLinkedInPostAttachments(rb),linkedin_readback:{id:rbUrn,author:clean(rb?.author),commentary:clean(rb?.commentary),lifecycleState:clean(rb?.lifecycleState),publishedAt:publicationTime.publishedAt}
    };
  }catch(error){
    const readbackError=error instanceof Error?error.message:String(error);
    const permissionLimited=/\b(401|403|FORBIDDEN|UNAUTHORIZED|PERMISSION|REVOKED_ACCESS_TOKEN)\b/i.test(readbackError);
    return {
      provider:'composio',
      provider_post_id:postUrn,
      provider_create_success:true,
      provider_publication_ack_verified:true,
      provider_truth_verified:false,
      provider_truth_checked_at:new Date().toISOString(),
      provider_status:'published',
      republish_forbidden:true,
      published_at:null,
      verification_pending:true,
      readback_permission_limited:permissionLimited,
      readback_error:readbackError,
      author_urn:author
    };
  }
}
async function readLinkedInPersonalPostViaComposio(db:any,postUrn:string,expectedCommentary:string='',expectedImageUrn='',expectedDocumentUrn=''){
  const ref=clean(postUrn);
  if(!/^urn:li:(ugcPost|share):[A-Za-z0-9_-]+$/.test(ref))throw new Error('COMPOSIO_LINKEDIN_POST_URN_INVALID');
  const {apiKey,accountId,userId,personId}=await composioLinkedInContext(db);
  if(!personId)throw new Error('COMPOSIO_LINKEDIN_PERSON_ID_MISSING');
  const author=`urn:li:person:${personId}`;
  const readback=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_GET_POST_CONTENT',{post_id:ref});
  const rb=readback?.data||readback;
  const rbUrn=clean(rb?.id)||deepPickLinkedInPostUrn(rb);
  const commentary=clean(rb?.commentary);
  const lifecycleState=clean(rb?.lifecycleState).toUpperCase();
  const truth=rbUrn===ref&&clean(rb?.author)===author&&lifecycleState==='PUBLISHED'&&(!clean(expectedCommentary)||commentary===clean(expectedCommentary))&&linkedInImageReadbackMatches(rb,expectedImageUrn)&&linkedInDocumentReadbackMatches(rb,expectedDocumentUrn);
  if(!truth)throw new Error('COMPOSIO_LINKEDIN_EXACT_RECONCILE_MISMATCH');
  const publicationTime=linkedInNativePublicationTime(rb?.publishedAt);
  return {provider:'composio',provider_post_id:ref,provider_truth_verified:true,provider_truth_checked_at:new Date().toISOString(),provider_status:'published',published_at:publicationTime.published_at,author_urn:author,linkedin_attachment_readback:readLinkedInPostAttachments(rb),linkedin_readback:{id:rbUrn,author:clean(rb?.author),commentary,lifecycleState,publishedAt:publicationTime.publishedAt}};
}

function canonicalPublicationStorySource(value:unknown){
  return clean(value)
    .replace(/https?:\/\/\S+/gi,' ')
    .replace(/#[\\p{L}\\p{N}_-]+/gu,' ')
    .replace(/\\b(?:19|20)\\d{2}-\\d{2}-\\d{2}\\b/g,' ')
    .replace(/\\s+/g,' ')
    .trim()
    .toLowerCase();
}
async function publicationStoryFingerprint(db:any,row:any,art:any){
  if(!['linkedin_personal','linkedin_company'].includes(clean(row?.channel)))return null;
  const evidence=row?.delivery_evidence?.identity_gate_evidence||art?.generation_evidence?.identity_gate_evidence||{};
  const source=clean(evidence?.source_text)||clean(evidence?.content_id)||canonicalPublicationStorySource(art?.body);
  if(!source)return null;
  const {data,error}=await db.rpc('powerhouse_story_fingerprint_v1',{p_source:source});
  if(error)throw new Error('STORY_FINGERPRINT_RPC:'+error.message);
  const fingerprint=clean(data);
  if(!fingerprint)throw new Error('STORY_FINGERPRINT_EMPTY');
  return fingerprint;
}
async function reserveGlobalUniquePublication(db:any,runDate:string,channel:string,body:string,storyFingerprint:string|null){
  const {data,error}=await db.rpc('powerhouse_reserve_unique_publication_v1',{
    p_publication_date:runDate,
    p_channel:channel,
    p_body:body,
    p_similarity_threshold:0.62,
    p_story_fingerprint:storyFingerprint,
  });
  if(error)throw new Error('GLOBAL_POST_UNIQUENESS_RPC:'+error.message);
  const result=data||{};
  if(result.allowed!==true){
    const reason=clean(result.reason)||'GLOBAL_POST_DUPLICATE_BLOCKED';
    throw new Error('GLOBAL_POST_DUPLICATE_BLOCKED:'+reason+':'+JSON.stringify({
      matched_reservation_key:result.matched_reservation_key||null,
      matched_channel:result.matched_channel||null,
      matched_publication_date:result.matched_publication_date||null,
      similarity:result.similarity||null,
      threshold:result.threshold||null
    }));
  }
  return result;
}

async function ensureLinkedInCompanyMeasuredLink(db:any,runDate:string,art:any){
  const compact=runDate.replaceAll('-','');
  const key='li-company-'+compact;
  // The campaign destination must agree with what the public copy promises.
  const copy=clean(art?.body)+' '+clean(art?.cta);
  const freeAction=/checklist|zelfscan|gratis\s+(?:scan|check|test|werkboek)/i.test(copy);
  const destination='https://www.bedrijfsgeheugen.nl'+(freeAction?'/zelfscan':'/frisse-blik');
  const campaignKey='powerhouse-'+runDate+'-linkedin-company';
  const measuredUrl='https://www.bedrijfsgeheugen.nl/g/'+key;
  const {error:linkError}=await db.from('bg_campaign_links').upsert({
    key,destination,campaign_key:campaignKey,status:'active',updated_at:new Date().toISOString()
  },{onConflict:'key'});
  if(linkError)throw new Error('LINKEDIN_COMPANY_MEASURED_LINK_UPSERT:'+linkError.message);
  // A DB row is not proof that the published link can actually be opened.
  let finalUrl:string='';
  let finalStatus:number=0;
  try{
    const response=await fetch(measuredUrl,{method:'GET',redirect:'follow',signal:AbortSignal.timeout(12000)});
    finalUrl=response.url;
    finalStatus=response.status;
    const final=new URL(finalUrl);
    const expected=new URL(destination);
    if(!response.ok || final.protocol!=='https:' ||
       !['www.bedrijfsgeheugen.nl','bedrijfsgeheugen.nl'].includes(final.hostname) ||
       final.pathname.replace(/\/+$/,'')!==expected.pathname.replace(/\/+$/,'')){
      throw new Error('HTTP_'+response.status+'_FINAL_'+final.pathname);
    }
  }catch(e){
    throw new Error('LINKEDIN_COMPANY_CTA_END_TO_END_FAILED:'+String(e).slice(0,240));
  }
  let body=clean(art?.body);
  if(!body.includes('/g/')){
    const cta=freeAction
      ? 'Ontdek gratis waar kennis en opvolging in jouw bedrijf weglekken:\n'+measuredUrl
      : 'Benieuwd waar in jouw organisatie tijd, risico of besluitvorming blijft hangen? Doe de Frisse blik:\n'+measuredUrl;
    const hashIndex=body.search(/\n#[A-Za-z0-9_]/);
    body=hashIndex>=0 ? body.slice(0,hashIndex)+'\n\n'+cta+'\n'+body.slice(hashIndex+1) : body+'\n\n'+cta;
  }
  const generationEvidence={
    ...(art?.generation_evidence||{}),measurable_link:measuredUrl,campaign_key:campaignKey,
    link_destination:destination,measurable_link_verified:true,link_final_url:finalUrl,
    link_final_status:finalStatus,link_verified_at:new Date().toISOString()
  };
  if(body!==clean(art?.body) || clean(art?.generation_evidence?.measurable_link)!==measuredUrl){
    const {error:updateError}=await db.from('powerhouse_content_artifacts').update({
      body,generation_evidence:generationEvidence,updated_at:new Date().toISOString()
    }).eq('run_date',runDate).eq('channel','linkedin_company');
    if(updateError)throw new Error('LINKEDIN_COMPANY_MEASURED_LINK_ARTIFACT_WRITE:'+updateError.message);
  }
  art.body=body;
  art.generation_evidence=generationEvidence;
  return {measuredUrl,campaignKey,destination};
}

async function linkedinCompanyAuthorUrn(db:any):Promise<string>{
  const explicit=clean(await secret(db,'COMPOSIO_LINKEDIN_COMPANY_AUTHOR_URN'));
  if(explicit){
    if(!/^urn:li:organization:[A-Za-z0-9_-]+$/.test(explicit))throw new Error('COMPOSIO_LINKEDIN_COMPANY_AUTHOR_URN_INVALID');
    return explicit;
  }
  const {data,error}=await db.from('brain_records')
    .select('result')
    .eq('tenant_id','canonical')
    .eq('record_id','linkedin-composio-setup-current-state-v1')
    .maybeSingle();
  if(error)throw new Error('COMPOSIO_LINKEDIN_COMPANY_STATE_READ:'+error.message);
  // Fails with COMPOSIO_LINKEDIN_COMPANY_AUTHOR_UNVERIFIED or COMPOSIO_LINKEDIN_COMPANY_AUTHOR_AMBIGUOUS.
  const selected=selectCompanyAuthor(jsonObject(data?.result));
  if(!selected.author)throw new Error(selected.error||'COMPOSIO_LINKEDIN_COMPANY_AUTHOR_UNVERIFIED');
  return selected.author;
}
function assertLinkedInCompanyContentPolicy(commentary:string){
  const normalized=clean(commentary).toLowerCase();
  if(/\bprinters?\b/i.test(normalized))throw new Error('LINKEDIN_COMPANY_RETIRED_STORY_FAMILY:printer');
}
async function linkedInCompanyCommentaryMatches(db:any,expected:string,observed:string){
  const expectedClean=clean(expected);
  const observedClean=clean(observed);
  if(expectedClean===observedClean)return true;
  const [{data:expectedNorm,error:expectedError},{data:observedNorm,error:observedError}]=await Promise.all([
    db.rpc('powerhouse_normalize_publication_text_v1',{p_text:expectedClean}),
    db.rpc('powerhouse_normalize_publication_text_v1',{p_text:observedClean})
  ]);
  if(expectedError)throw new Error('LINKEDIN_COMPANY_EXPECTED_NORMALIZE:'+expectedError.message);
  if(observedError)throw new Error('LINKEDIN_COMPANY_OBSERVED_NORMALIZE:'+observedError.message);
  return !!clean(expectedNorm)&&clean(expectedNorm)===clean(observedNorm);
}

async function publishLinkedInCompanyViaComposio(db:any,art:any,image:any=null,document:any=null){
  const {apiKey,accountId,userId,organizationAdminVerified,organizationWriteScopeAuthorized,companyOauthFreshVerified,companyReadbackReady,adminOauthVerifiedAt}=await composioLinkedInCompanyContext(db);
  if(organizationAdminVerified!==true||organizationWriteScopeAuthorized!==true||companyOauthFreshVerified!==true)throw new Error('LINKEDIN_COMPANY_FRESH_ORG_OAUTH_REQUIRED');
  const author=await linkedinCompanyAuthorUrn(db);
  const commentary=clean(art.body);
  assertLinkedInCompanyContentPolicy(commentary);
  let createdData:any=null;
  let postUrn:string;
  if(image&&document)throw new Error('LINKEDIN_EXCLUSIVE_MEDIA_REQUIRED');
  if(document){
    postUrn=await publishPreparedLinkedInDocument({apiKey,accountId,userId,author,commentary,document});
  }else if(image){
    postUrn=await publishPreparedLinkedInImage({apiKey,accountId,userId,author,commentary,image});
  }else{
    const created=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_CREATE_LINKED_IN_POST',{author,commentary,visibility:'PUBLIC',lifecycleState:'PUBLISHED'});
    createdData=created?.data||created;
    postUrn=clean(createdData?.x_restli_id)||deepPickLinkedInPostUrn(createdData);
  }
  if(!postUrn)throw new Error('COMPOSIO_LINKEDIN_COMPANY_POST_URN_MISSING');
  try{
    const readback=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_GET_POST_CONTENT',{post_id:postUrn});
    const rb=readback?.data||readback;
    const rbUrn=clean(rb?.id)||deepPickLinkedInPostUrn(rb);
    if(document&&commentary!==clean(rb?.commentary))throw new Error('LINKEDIN_DOCUMENT_COMMENTARY_READBACK_MISMATCH');
    const commentaryMatch=await linkedInCompanyCommentaryMatches(db,commentary,clean(rb?.commentary));
    const truth=rbUrn===postUrn&&clean(rb?.author)===author&&commentaryMatch&&clean(rb?.lifecycleState).toUpperCase()==='PUBLISHED';
    if(!truth)throw new Error('COMPOSIO_LINKEDIN_COMPANY_EXACT_READBACK_MISMATCH');
    if(!linkedInImageReadbackMatches(rb,image?.provider_image_urn||''))throw new Error('LINKEDIN_IMAGE_ATTACHMENT_READBACK_MISMATCH');
    if(!linkedInDocumentReadbackMatches(rb,document?.provider_document_urn||''))throw new Error('LINKEDIN_DOCUMENT_ATTACHMENT_READBACK_MISMATCH');
    const publishedAtMs=Number(rb?.publishedAt||createdData?.publishedAt||Date.now());
    return {
      provider:'composio',provider_post_id:postUrn,provider_create_success:true,provider_truth_verified:true,
      provider_truth_checked_at:new Date().toISOString(),provider_status:'published',republish_forbidden:true,
      linkedin_company_admin_oauth_proven:true,organization_write_scope_authorized:true,organization_write_scope_verified:true,
      company_oauth_fresh_verified:true,company_oauth_connection_id:accountId,company_oauth_verified_at:adminOauthVerifiedAt,
      company_readback_ready:companyReadbackReady===true,
      published_at:Number.isFinite(publishedAtMs)?new Date(publishedAtMs).toISOString():new Date().toISOString(),
      author_urn:author,linkedin_attachment_readback:readLinkedInPostAttachments(rb),linkedin_readback:{id:rbUrn,author:clean(rb?.author),commentary:clean(rb?.commentary),lifecycleState:clean(rb?.lifecycleState)}
    };
  }catch(error){
    const readbackError=error instanceof Error?error.message:String(error);
    const permissionLimited=/\b(401|403|FORBIDDEN|UNAUTHORIZED|PERMISSION)\b/i.test(readbackError);
    return {
      provider:'composio',provider_post_id:postUrn,provider_create_success:true,provider_publication_ack_verified:true,
      provider_truth_verified:false,provider_truth_checked_at:new Date().toISOString(),provider_status:'published',
      verification_pending:true,readback_permission_limited:permissionLimited,republish_forbidden:true,
      linkedin_company_admin_oauth_proven:true,organization_write_scope_authorized:true,organization_write_scope_verified:true,
      company_oauth_fresh_verified:true,company_oauth_connection_id:accountId,company_readback_ready:companyReadbackReady===true,
      company_oauth_verified_at:adminOauthVerifiedAt,author_urn:author,readback_error:readbackError
    };
  }
}
async function readLinkedInCompanyPostViaComposio(db:any,postUrn:string,expectedCommentary:string='',expectedImageUrn='',expectedDocumentUrn=''){
  const ref=clean(postUrn);
  if(!/^urn:li:(ugcPost|share):[A-Za-z0-9_-]+$/.test(ref))throw new Error('COMPOSIO_LINKEDIN_COMPANY_POST_URN_INVALID');
  const {apiKey,accountId,userId,organizationAdminVerified,organizationWriteScopeAuthorized,companyOauthFreshVerified,adminOauthVerifiedAt}=await composioLinkedInCompanyContext(db);
  const author=await linkedinCompanyAuthorUrn(db);
  const readback=await composioExecuteArgs(apiKey,accountId,userId,'LINKEDIN_GET_POST_CONTENT',{post_id:ref});
  const rb=readback?.data||readback;
  const rbUrn=clean(rb?.id)||deepPickLinkedInPostUrn(rb);
  const commentary=clean(rb?.commentary);
  const lifecycleState=clean(rb?.lifecycleState).toUpperCase();
  if(expectedDocumentUrn&&(!clean(expectedCommentary)||clean(expectedCommentary)!==commentary))throw new Error('LINKEDIN_DOCUMENT_COMMENTARY_READBACK_MISMATCH');
  const commentaryMatch=!clean(expectedCommentary)||await linkedInCompanyCommentaryMatches(db,clean(expectedCommentary),commentary);
  const idMatch=rbUrn===ref;
  const authorMatch=clean(rb?.author)===author;
  const truth=idMatch&&authorMatch&&lifecycleState==='PUBLISHED'&&commentaryMatch&&linkedInImageReadbackMatches(rb,expectedImageUrn)&&linkedInDocumentReadbackMatches(rb,expectedDocumentUrn);
  if(!truth)throw new Error('COMPOSIO_LINKEDIN_COMPANY_EXACT_RECONCILE_MISMATCH:'+JSON.stringify({
    id_match:idMatch,
    author_match:authorMatch,
    lifecycle_state:lifecycleState||null,
    commentary_match:commentaryMatch,
    observed_id:rbUrn||null,
    observed_author:clean(rb?.author)||null,
    expected_commentary_length:clean(expectedCommentary).length,
    observed_commentary_length:commentary.length
  }));
  return {provider:'composio',provider_post_id:ref,provider_truth_verified:true,provider_truth_checked_at:new Date().toISOString(),provider_status:'published',
    linkedin_company_admin_oauth_proven:organizationAdminVerified===true,organization_write_scope_authorized:organizationWriteScopeAuthorized===true,
    company_oauth_fresh_verified:companyOauthFreshVerified===true,company_oauth_connection_id:accountId,company_oauth_verified_at:adminOauthVerifiedAt,
    author_urn:author,linkedin_attachment_readback:readLinkedInPostAttachments(rb),linkedin_readback:{id:rbUrn,author:clean(rb?.author),commentary,lifecycleState}};
}

function deepPickId(value:any,preferred:string[]=[]):string{
  if(!value||typeof value!=='object')return'';
  for(const key of preferred){const v=value?.[key];if(typeof v==='string'&&v.trim())return v.trim();}
  for(const [k,v] of Object.entries(value)){
    if(/(^|_)(id|media_id|creation_id|container_id|ig_media_id)$/i.test(k)&&typeof v==='string'&&v.trim())return v.trim();
  }
  for(const v of Object.values(value)){const found=deepPickId(v,preferred);if(found)return found;}
  return'';
}
function deepPickString(value:any,keys:string[]):string{
  if(!value||typeof value!=='object')return'';
  for(const key of keys){const v=value?.[key];if(typeof v==='string'&&v.trim())return v.trim();}
  for(const v of Object.values(value)){const found=deepPickString(v,keys);if(found)return found;}
  return'';
}

type MetaInstagramConfig={accessToken:string,userId:string,graphVersion:string};
class MetaInstagramHttpError extends Error{
  status:number;body:any;
  constructor(status:number,body:any){super(`META_INSTAGRAM_HTTP_${status}:${clean(body?.error?.message||body?.message||JSON.stringify(body)).slice(0,240)}`);this.name='MetaInstagramHttpError';this.status=status;this.body=body;}
}
async function metaInstagramConfig(db:any):Promise<MetaInstagramConfig|null>{
  const [accessToken,userId,graphVersionRaw]=await Promise.all([
    secret(db,'META_INSTAGRAM_ACCESS_TOKEN'),
    secret(db,'META_INSTAGRAM_USER_ID'),
    secret(db,'META_INSTAGRAM_GRAPH_VERSION')
  ]);
  if(!accessToken||!userId)return null;
  const graphVersion=clean(graphVersionRaw)||'v24.0';
  if(!/^v\d+\.\d+$/.test(graphVersion))throw new Error('META_INSTAGRAM_GRAPH_VERSION_INVALID');
  return {accessToken,userId,graphVersion};
}
async function metaInstagramRequest(config:MetaInstagramConfig,path:string,init:RequestInit={}){
  const sep=path.includes('?')?'&':'?';
  const url=`https://graph.instagram.com/${config.graphVersion}/${path}${sep}access_token=${encodeURIComponent(config.accessToken)}`;
  const response=await fetch(url,init);
  const body:any=await response.json().catch(()=>({}));
  if(!response.ok||body?.error)throw new MetaInstagramHttpError(response.status,body);
  return body;
}
async function readInstagramViaMeta(db:any,mediaId:string){
  const config=await metaInstagramConfig(db);
  if(!config)throw new Error('META_INSTAGRAM_AUTH_REQUIRED');
  const body=await metaInstagramRequest(config,`${encodeURIComponent(mediaId)}?fields=id,media_type,media_url,permalink,caption,timestamp`);
  return {id:clean(body?.id),media_type:clean(body?.media_type),media_url:clean(body?.media_url),permalink:clean(body?.permalink),caption:clean(body?.caption),timestamp:clean(body?.timestamp)};
}
async function publishInstagramViaMeta(db:any,art:any){
  const proof=art?.generation_evidence?.instagram_media_proof||{};
  if(!instagramIdentityProven(proof))throw new Error('MIRA_VISIBLE_IDENTITY_PROOF_REQUIRED');
  if(clean(proof.media_type).toLowerCase()!=='reel')throw new Error('INSTAGRAM_MIRA_REEL_ONLY_V3');
  const mediaUrl=clean(proof.media_url);if(!mediaUrl)throw new Error('FINAL_MEDIA_URL_REQUIRED');
  const config=await metaInstagramConfig(db);if(!config)throw new Error('META_INSTAGRAM_AUTH_REQUIRED');
  const params=new URLSearchParams({media_type:'REELS',video_url:mediaUrl,caption:clean(art.body),share_to_feed:'true'});
  const created=await metaInstagramRequest(config,`${encodeURIComponent(config.userId)}/media`,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:params.toString()});
  const containerId=clean(created?.id);if(!containerId)throw new Error('META_MEDIA_CONTAINER_ID_MISSING');

  let finished=false;let processing:any=null;
  for(let attempt=0;attempt<8;attempt++){
    processing=await metaInstagramRequest(config,`${encodeURIComponent(containerId)}?fields=status_code,status`);
    const code=clean(processing?.status_code).toUpperCase();
    if(code==='FINISHED'){finished=true;break;}
    if(['ERROR','EXPIRED'].includes(code))throw new Error(`META_MEDIA_PROCESSING_${code}`);
    await new Promise(resolve=>setTimeout(resolve,1500));
  }
  if(!finished)throw new Error('META_MEDIA_PROCESSING_PENDING');

  const published=await metaInstagramRequest(config,`${encodeURIComponent(config.userId)}/media_publish`,{
    method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({creation_id:containerId}).toString()
  });
  const mediaId=clean(published?.id);if(!mediaId)throw new Error('META_PUBLISHED_MEDIA_ID_MISSING');
  try{
    const rb=await readInstagramViaMeta(db,mediaId);
    const readbackType=clean(rb.media_type).toUpperCase();
    const truth=rb.id===mediaId&&['VIDEO','REEL','REELS'].includes(readbackType)&&clean(rb.caption)===clean(art.body);
    return {provider:'meta',provider_post_id:mediaId,container_id:containerId,permalink:rb.permalink||null,provider_truth_verified:truth,provider_truth_checked_at:new Date().toISOString(),published_at:rb.timestamp||new Date().toISOString(),media_type:readbackType||'REELS',media_url:mediaUrl,final_media_sha256:clean(proof.final_media_sha256),provider_readback:rb};
  }catch(error){
    return {provider:'meta',provider_post_id:mediaId,container_id:containerId,permalink:null,provider_truth_verified:false,provider_truth_checked_at:new Date().toISOString(),published_at:new Date().toISOString(),media_type:'REELS',media_url:mediaUrl,final_media_sha256:clean(proof.final_media_sha256),verification_pending:true,readback_error:error instanceof Error?error.message:String(error)};
  }
}
async function publishInstagramViaComposio(db:any,art:any,runDate:string,preflight?:any){
  const proof=art?.generation_evidence?.instagram_media_proof||{};
  if(!instagramIdentityProven(proof))throw new Error('MIRA_VISIBLE_IDENTITY_PROOF_REQUIRED');
  if(clean(proof.media_type).toLowerCase()!=='reel')throw new Error('INSTAGRAM_MIRA_REEL_ONLY_V3');
  const mediaUrl=clean(proof.media_url);if(!mediaUrl)throw new Error('FINAL_MEDIA_URL_REQUIRED');
  const ctx=preflight||await canonicalInstagramComposioContext(db);
  if(clean(ctx.username).toLowerCase()!==INSTAGRAM_CANONICAL_USERNAME||!clean(ctx.providerUserId))throw new Error('COMPOSIO_INSTAGRAM_CANONICAL_IDENTITY_REQUIRED');
  const caption=clean(art.body);
  const created=await composioExecuteArgs(ctx.apiKey,ctx.accountId,ctx.userId,'INSTAGRAM_POST_IG_USER_MEDIA',{ig_user_id:ctx.providerUserId,video_url:mediaUrl,media_type:'REELS',caption,share_to_feed:true});
  const containerId=deepPickId(created?.data||created,['creation_id','container_id','id']);
  if(!containerId)throw new Error('COMPOSIO_MEDIA_CONTAINER_ID_MISSING');
  const published=await composioExecuteArgs(ctx.apiKey,ctx.accountId,ctx.userId,'INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH',{ig_user_id:ctx.providerUserId,creation_id:containerId,max_wait_seconds:180,poll_interval_seconds:3});
  const mediaId=deepPickId(published?.data||published,['ig_media_id','media_id','id']);
  if(!mediaId)throw new Error('COMPOSIO_PUBLISHED_MEDIA_ID_MISSING');
  const readback=await composioExecuteArgs(ctx.apiKey,ctx.accountId,ctx.userId,'INSTAGRAM_GET_IG_MEDIA',{ig_media_id:mediaId,fields:'id,username,permalink,media_type,media_product_type,caption,timestamp,media_url'});
  const rb=readback?.data||readback;
  const readbackId=deepPickId(rb,['ig_media_id','media_id','id']);
  const readbackUsername=deepPickString(rb,['username']).toLowerCase();
  if(readbackId!==mediaId)throw new Error('COMPOSIO_INSTAGRAM_READBACK_ID_MISMATCH');
  if(readbackUsername&&readbackUsername!==INSTAGRAM_CANONICAL_USERNAME)throw new Error('COMPOSIO_INSTAGRAM_READBACK_IDENTITY_MISMATCH');
  const permalink=deepPickString(rb,['permalink','permalink_url','url']);
  const publishedAt=deepPickString(rb,['timestamp','created_time','created_at'])||new Date().toISOString();
  const mediaTypeReadback=deepPickString(rb,['media_product_type','media_type','type'])||'REELS';
  return {provider:'composio',provider_post_id:mediaId,container_id:containerId,permalink:permalink||null,provider_truth_verified:true,provider_truth_checked_at:new Date().toISOString(),published_at:publishedAt,media_type:mediaTypeReadback,media_url:mediaUrl,final_media_sha256:clean(proof.final_media_sha256),instagram_username:INSTAGRAM_CANONICAL_USERNAME,instagram_user_id:ctx.providerUserId,transport_contract:'instagram-composio-only-canonical-graph-id-v2',buffer_dependency:false,meta_direct_dependency:false};
}

async function bufferRequest(token: string, query: string, variables?: Record<string,unknown>) {
  const response = await fetch('https://api.buffer.com', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(variables ? { query, variables } : { query }) });
  const body = await response.json().catch(() => ({}));
  const retryAfter = clean(response.headers.get('retry-after')) || clean(response.headers.get('ratelimit-reset')) || clean(response.headers.get('x-ratelimit-reset')) || null;
  if (!response.ok) throw new BufferHttpError(response.status, retryAfter);
  return body;
}
async function getPost(token: string, id: string) { if (!clean(id)) return null; const body = await bufferRequest(token, `query { post(input:{id:"${esc(id)}"}) { id text status dueAt channelId } }`); if (body?.errors?.length) { const message = clean(body.errors[0]?.message).toLowerCase(); if (message.includes('not found') || message.includes('could not find') || message.includes('unknown post')) return null; throw new Error(`BUFFER_GQL:${clean(body.errors[0]?.message)}`); } return body?.data?.post || null; }
async function createPost(token: string, input: Record<string,unknown>) { const body = await bufferRequest(token, 'mutation($input:CreatePostInput!){createPost(input:$input){__typename ... on PostActionSuccess{post{id text status dueAt channelId}} ... on MutationError{message}}}', { input }); if (body?.errors?.length) throw new Error(`BUFFER_GQL:${clean(body.errors[0]?.message)}`); const action = body?.data?.createPost || {}; return { post: action.post || null, error: action.message || null }; }
async function deletePost(token: string, id: string) { const body = await bufferRequest(token, `mutation { deletePost(input:{id:"${esc(id)}"}) { __typename ... on DeletePostSuccess { id } ... on VoidMutationError { message } } }`); const result = body?.data?.deletePost || {}; return { ok: result.__typename === 'DeletePostSuccess' && result.id === id, id: result.id || null, error: result.message || body?.errors?.[0]?.message || null }; }
async function review(url: string, payload: any, imageReviewKey = '') { const response = await fetch(`${url}/functions/v1/bg-pre-publish-review`, { method: 'POST', redirect:'error', headers: { 'content-type': 'application/json', ...(imageReviewKey?{authorization:'Bearer '+imageReviewKey}:{}) }, body: JSON.stringify(payload) }); const body = await response.json().catch(() => ({})); return { http: response.status, ...body }; }
async function recordObligation(db: any, runDate: string, channel: string, status: string, externalId: string | null, evidence: any, nextAction: string | null, error: string | null = null) { const mapped = obligationChannels[channel]; if (!mapped) return; const { error: rpcError } = await db.rpc('record_content_publication_state', { p_tenant_id: 'canonical', p_publication_date: runDate, p_channel: mapped, p_status: status, p_content_id: null, p_slug: null, p_external_id: externalId, p_canonical_url: null, p_evidence: evidence || {}, p_metrics: {}, p_next_action: nextAction, p_error: error }); if (rpcError) throw new Error(`OBLIGATION_WRITE:${rpcError.message}`); }

async function ingestDirectInstagramSocialPost(db:any,runDate:string,art:any,direct:any,textHash:string){
  if(direct?.provider_truth_verified!==true||!clean(direct?.provider_post_id))throw new Error('DIRECT_INSTAGRAM_SOCIAL_INGEST_REQUIRES_PROVIDER_TRUTH');
  const {data:winner,error:winnerError}=await db.from('powerhouse_instagram_daily_winners_v1')
    .select('recommendation_id,score_version,selected_format')
    .eq('run_date',runDate).maybeSingle();
  if(winnerError)throw new Error('DIRECT_INSTAGRAM_WINNER_READ:'+winnerError.message);
  const now=new Date().toISOString();
  const post={
    tenant_id:'bedrijfsgeheugen',
    post_id:clean(direct.provider_post_id),
    platform:'instagram',
    external_post_id:clean(direct.provider_post_id),
    published_at:clean(direct.published_at)||now,
    content_hash:textHash,
    format:clean(winner?.selected_format)||'reel',
    hook_type:clean(art?.generation_evidence?.hook_type)||null,
    learning_status:'observed',
    channel_id:INSTAGRAM,
    channel_name:'bedrijfsgeheugen.nl',
    channel_kind:'instagram_company',
    winner_recommendation_id:winner?.recommendation_id||null,
    winner_score_version:clean(winner?.score_version)||null,
    updated_at:now
  };
  const {error}=await db.from('social_posts').upsert(post,{onConflict:'tenant_id,platform,external_post_id',ignoreDuplicates:false});
  if(error)throw new Error('DIRECT_INSTAGRAM_SOCIAL_INGEST:'+error.message);
  const {error:lessonError}=await db.rpc('bg_content_lessen');
  if(lessonError)throw new Error('DIRECT_INSTAGRAM_SOCIAL_LEARNING:'+lessonError.message);
  return {post_id:post.post_id,format:post.format,winner_recommendation_id:post.winner_recommendation_id,winner_score_version:post.winner_score_version};
}

const BUFFER_CIRCUIT_RECORD='buffer-rate-limit-circuit-v1';
function parseRetrySeconds(value:unknown){
  const n=Number.parseInt(clean(value),10);
  return Number.isFinite(n)&&n>0?Math.min(n,172800):900;
}
async function readBufferCircuit(db:any){
  const {data,error}=await db.from('brain_records').select('result').eq('tenant_id','canonical').eq('record_id',BUFFER_CIRCUIT_RECORD).maybeSingle();
  if(error) throw new Error(`BUFFER_CIRCUIT_READ:${error.message}`);
  const retryAt=clean(data?.result?.retry_at);
  const active=!!retryAt && Date.parse(retryAt)>Date.now();
  return {active,retry_at:retryAt||null,retry_after_seconds:Number(data?.result?.retry_after_seconds||0)};
}
async function openBufferCircuit(db:any,retryAfter:unknown,source:string){
  const seconds=parseRetrySeconds(retryAfter);
  const retryAt=new Date(Date.now()+seconds*1000).toISOString();
  const now=new Date().toISOString();
  const result={state:'OPEN',provider:'buffer',reason:'HTTP_429',retry_after_seconds:seconds,retry_at:retryAt,source,opened_at:now};
  const {error}=await db.from('brain_records').upsert({
    tenant_id:'canonical',record_id:BUFFER_CIRCUIT_RECORD,record_type:'CurrentState',record_kind:'current_state',subject_id:'buffer',
    status:'IN_PROGRESS',observed_at:now,executed:true,verified:false,result,payload:{provider:'buffer',fingerprint:'buffer-rate-limit-circuit-v1'},
    idempotency_key:BUFFER_CIRCUIT_RECORD,source_revision:'powerhouse-social-publisher',stored_at:now,updated_at:now
  },{onConflict:'tenant_id,record_id'});
  if(error) throw new Error(`BUFFER_CIRCUIT_WRITE:${error.message}`);
  return {active:true,...result};
}
async function markLinkedInRateLimited(db:any,runDate:string,circuit:any){
  const {data:rows,error}=await db.from('powerhouse_channel_decisions')
    .select('channel,delivery_evidence')
    .eq('run_date',runDate)
    .eq('decision','publish')
    .in('channel',['linkedin_personal','linkedin_company'])
    .in('state',['content_ready','dispatching']);
  if(error) throw new Error(`BUFFER_RATE_LIMIT_DECISION_READ:${error.message}`);
  for(const row of rows||[]){
    const evidence={...(row.delivery_evidence||{}),provider:'buffer',buffer_rate_limited:true,buffer_retry_at:circuit.retry_at,
      buffer_retry_after_seconds:circuit.retry_after_seconds,provider_truth_verified:false,error:'BUFFER_RATE_LIMITED'};
    await db.from('powerhouse_channel_decisions').update({state:'content_ready',delivery_evidence:evidence,updated_at:new Date().toISOString()})
      .eq('run_date',runDate).eq('channel',row.channel);
    await recordObligation(db,runDate,row.channel,'APPROVED',null,evidence,
      `Buffer rate limit open until ${circuit.retry_at}; canonical closed loop retries automatically after reset.`,'BUFFER_RATE_LIMITED');
  }
}

async function issuePublishCapability(db:any,runDate:string,channel:string,textHash:string,mediaSha:string){
  const policyVersion=channel==='instagram_company'?PUBLICATION_AUTHORITY+'|'+INSTAGRAM_POLICY:PUBLICATION_AUTHORITY+'|'+GATE;
  const {data,error}=await db.rpc('powerhouse_issue_social_publish_capability_v1',{
    p_run_date:runDate,p_channel:channel,p_channel_id:channelIds[channel],p_final_text_hash:textHash,
    p_final_media_sha256:mediaSha||'',p_policy_version:policyVersion
  });
  if(error)throw new Error('PUBLICATION_AUTHORITY_ISSUE:'+error.message);
  if(data?.authorized!==true||!clean(data?.token))throw new Error('PUBLICATION_AUTHORITY_DENIED:'+(clean(data?.reason)||'UNKNOWN'));
  return {token:clean(data.token),capabilityId:clean(data.capability_id),policyVersion};
}
async function consumePublishCapability(db:any,capability:any,runDate:string,channel:string,textHash:string,mediaSha:string){
  const {data,error}=await db.rpc('powerhouse_consume_social_publish_capability_v1',{
    p_token:capability.token,p_run_date:runDate,p_channel:channel,p_channel_id:channelIds[channel],
    p_final_text_hash:textHash,p_final_media_sha256:mediaSha||'',p_policy_version:capability.policyVersion,p_consumer:'powerhouse-social-publisher'
  });
  if(error)throw new Error('PUBLICATION_AUTHORITY_CONSUME:'+error.message);
  if(data!==true)throw new Error('PUBLICATION_AUTHORITY_CONSUME_DENIED');
}

function instagramIdentityProven(evidence: any) {
  const proof = evidence?.instagram_media_proof || evidence || {};
  const mediaType = clean(proof?.media_type || evidence?.media_type).toLowerCase();
  if (mediaType !== 'reel') return false;
  const visual = proof?.instagram_visual || {};
  if(!miraFaceProofValid(visual,mediaType))return false;
  const width=Number(visual?.width),height=Number(visual?.height);
  const refs=Array.isArray(visual?.evidence_refs)?visual.evidence_refs.map(clean):[];
  const visible=visual?.verified===true&&visual?.semantic_verified===true&&visual?.mira_present===true
    &&visual?.daily_life_scene===true&&visual?.mira_central_subject===true
    &&visual?.text_dominant===false&&visual?.brand_template_dominant===false
    &&clean(visual?.identity_class)==='mira_daily_life'&&clean(visual?.evidence_method).toLowerCase()==='vision'
    &&refs.some((ref:string)=>/^vision:/i.test(ref));
  const dims=width===1080&&height===1920;
  const provider=clean(proof?.media_provider||proof?.media_source).toLowerCase();
  const providerOk=provider==='openart';
  return proof?.exact_final_media_proven===true&&!!clean(proof?.final_media_sha256)
    &&clean(proof?.mira_gate_result)==='PASS'&&visible&&dims&&providerOk;
}

// Bounded independent PUBLIC LinkedIn readback owned by the ORIGINAL publisher.
// Never creates a post, never treats a 403 as proof, never trusts caller-provided copy.
// Live backend Composio read-only response #22797 verified on 2026-11-06.
async function originalLinkedInPersonalPublicReadback(db,ref,runDate,canonicalUrl,attachmentPost=false){
 const fail=(reason,mismatch=undefined)=>({ok:false,reason,...(mismatch?{mismatch}:{})});
 const urn=clean(ref),url='https://www.linkedin.com/feed/update/'+urn+'/';
 if(!/^urn:li:(?:share|ugcPost):[0-9]+$/.test(urn)||clean(canonicalUrl)!==url
   ||!/^20\d{2}-\d{2}-\d{2}$/.test(clean(runDate)))
   return fail('PUBLIC_LINKEDIN_EXACT_URN_URL_OR_DATE_REQUIRED');
 const [{data:artifact,error:artifactError},{data:setup,error:setupError}]=await Promise.all([
  db.from('powerhouse_content_artifacts').select('body').eq('run_date',runDate).eq('channel','linkedin_personal').maybeSingle(),
  db.from('brain_records').select('result').eq('tenant_id','canonical').eq('record_id','linkedin-composio-setup-current-state-v1').maybeSingle()
 ]);
 if(artifactError||setupError)return fail('PUBLIC_LINKEDIN_SOURCE_READ_UNAVAILABLE');
 const expectedCopy=clean(artifact?.body),entityId=clean(jsonObject(setup?.result)?.user_id);
 if(!expectedCopy||expectedCopy.length<150||!entityId)return fail('PUBLIC_LINKEDIN_CANONICAL_SOURCE_OR_ENTITY_MISSING');
 const apiKey=await secret(db,'COMPOSIO_API_KEY');
 if(!apiKey)return fail('PUBLIC_LINKEDIN_COMPOSIO_KEY_UNAVAILABLE');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),14000);
 try{
  const response=await fetch(COMPOSIO_BASE+'/tools/execute/SCRAPECREATORS_GET_LINKEDIN_POST',{
   method:'POST',headers:{'content-type':'application/json','x-api-key':apiKey},
   body:JSON.stringify({entity_id:entityId,user_id:entityId,arguments:{url}}),
   signal:controller.signal
  });
  const result=await response.json().catch(()=>({}));
  const publicPost=result?.data||{},author=publicPost?.author||{};
  if(!response.ok||result?.successful!==true||publicPost?.success!==true)
    return fail('PUBLIC_LINKEDIN_PROVIDER_READBACK_UNAVAILABLE');
  const normalize=value=>String(value??'').replace(/\s+/g,' ').trim();
  const expected=normalize(expectedCopy),actual=normalize(publicPost?.description);
  const match=expected.length>=150&&expected===actual;
  const first=expected.slice(0,85)===actual.slice(0,85);
  const last=expected.slice(-90)===actual.slice(-90);
  const authorMatched=/^Arthur Prinsen\b/i.test(clean(author?.name))
    &&/^https:\/\/(?:(?:www|[a-z]{2})\.)?linkedin\.com\/in\/arthurprinsen(?:\/|$)/i.test(clean(author?.url));
  const actualPermalink=clean(publicPost?.url);
  const postMatched=/^https:\/\/(?:(?:www|[a-z]{2})\.)?linkedin\.com\/posts\/arthurprinsen_[^\s?#]+-activity-[0-9]+-[A-Za-z0-9_-]+(?:[/?#]|$)/i.test(actualPermalink)
    // An attachment post may carry its own ugcPost id in the permalink: only this exact id counts.
    ||(attachmentPost&&urn.startsWith('urn:li:ugcPost:')
      &&/^https:\/\/(?:(?:www|[a-z]{2})\.)?linkedin\.com\/posts\/arthurprinsen_/i.test(actualPermalink)
      &&actualPermalink.toLowerCase().includes('-ugcpost-'+urn.split(':').pop()+'-'));
  const published=new Date(clean(publicPost?.date_published));
  const validDate=Number.isFinite(published.getTime())
    &&new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(published)===runDate;
  if(!match||!first||!last||!authorMatched||!postMatched||!validDate)
    return fail('PUBLIC_LINKEDIN_AUTHOR_COPY_DATE_OR_PERMALINK_MISMATCH',
      attachmentPost?Object.entries({copy:match&&first&&last,author:authorMatched,permalink:postMatched,day:validDate}).filter(([,ok])=>!ok).map(([name])=>name):undefined);
  return {ok:true,evidence:{
   independent_public_readback_verified:true,
   readback_exact_first_85_characters_matched:true,
   readback_exact_last_90_characters_matched:true,
   independent_public_full_copy_matched:true,
   public_provider_readback_contract:'linkedin-original-public-page-readback-v1',
   independent_public_source:'SCRAPECREATORS_GET_LINKEDIN_POST',
   independent_public_post_url:actualPermalink,
   independent_public_author_url:clean(author.url),
   independent_public_published_at:linkedInExactPublicPublicationTime(publicPost?.date_published),
   independent_public_readback_checked_at:new Date().toISOString(),
   public_linkedin_urn:urn
  }};
 }catch(_error){return fail('PUBLIC_LINKEDIN_PROVIDER_READBACK_UNAVAILABLE')}
 finally{clearTimeout(timer)}
}

function linkedInExactPublicPublicationTime(value){
  const raw=typeof value==='string'?value.trim():'';
  const parts=/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/.exec(raw);
  if(!parts||Number(parts[2])>23||Number(parts[3])>59||Number(parts[4])>59
    ||Number(parts[8]||0)>23||Number(parts[9]||0)>59)return null;
  const epoch=Date.parse(raw);if(!Number.isFinite(epoch))return null;
  const offset=parts[6]==='Z'?0:(parts[7]==='-'?-1:1)*(Number(parts[8])*60+Number(parts[9]));
  const wallTime=new Date(epoch+offset*60000);
  const expected=parts[1]+'T'+parts[2]+':'+parts[3]+':'+parts[4]+'.'+(parts[5]||'').padEnd(3,'0')+'Z';
  if(!Number.isFinite(wallTime.getTime())||wallTime.toISOString()!==expected)return null;
  return new Date(epoch).toISOString();
}

async function reconcileExistingProviderTruth(db: any, token: string | null, runDate: string) {
  const [{ data: rows, error }, { data: obligations, error: obligationError }] = await Promise.all([
    db.from('powerhouse_channel_decisions').select('channel,decision,state,delivery_ref,delivery_evidence').eq('run_date', runDate).in('channel', ['linkedin_personal','linkedin_company','instagram_company']),
    db.from('content_publication_obligations').select('channel,external_id,canonical_url,evidence,status').eq('tenant_id', 'canonical').eq('publication_date', runDate).in('channel', ['linkedin_personal','linkedin_company','instagram']),
  ]);
  if (error) throw new Error(`DECISION_RECONCILE_READ:${error.message}`);
  if (obligationError) throw new Error(`OBLIGATION_RECONCILE_READ:${obligationError.message}`);
  const obligationByChannel = new Map((obligations || []).map((item: any) => [item.channel, item]));
  const results: any[] = [];
  for (const row of rows || []) {
    const obligation: any = obligationByChannel.get(obligationChannels[row.channel]) || null;
    const declaredProvider = clean(row.delivery_evidence?.provider || obligation?.evidence?.provider).toLowerCase();
    if (row.channel === 'instagram_company' && declaredProvider && declaredProvider !== 'buffer') {
      const existingRef=clean(row.delivery_ref)||clean(obligation?.external_id);
      const previous={...(obligation?.evidence||{}),...(row.delivery_evidence||{})};
      const providerCreateProven=previous?.provider_create_success===true&&!!existingRef;
      const providerTruthVerified=previous?.provider_truth_verified===true;
      const evidence={...previous,provider_post_id:existingRef,provider_publication_ack_verified:providerCreateProven||providerTruthVerified,republish_forbidden:providerCreateProven||providerTruthVerified||previous?.republish_forbidden===true};
      if(providerCreateProven||providerTruthVerified){
        await db.from('powerhouse_channel_decisions').update({state:'published',delivery_ref:existingRef,delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
        await recordObligation(db,runDate,row.channel,'PUBLISHED',existingRef,evidence,'Existing Instagram provider side effect is authoritative; later media-proof drift may inform future generation but cannot negate or replace this publication.',null);
        results.push({channel:row.channel,post_id:existingRef,state:'published',reason:'EXISTING_PROVIDER_SIDE_EFFECT_AUTHORITATIVE',provider:declaredProvider,provider_create_success:providerCreateProven,provider_truth_verified:providerTruthVerified});
      }else{
        results.push({ channel: row.channel, post_id: existingRef, state: row.state, reason: 'NON_BUFFER_INSTAGRAM_PROVIDER_OWNED', provider: declaredProvider, provider_truth_verified: false });
      }
      continue;
    }
    const ref = clean(row.delivery_ref) || clean(obligation?.external_id);
    if (!ref) continue;
    let expectedImageUrn=clean(row.delivery_evidence?.linkedin_expected_image_urn || obligation?.evidence?.linkedin_expected_image_urn);
    let expectedDocumentUrn=clean(row.delivery_evidence?.linkedin_expected_document_urn || obligation?.evidence?.linkedin_expected_document_urn);
    const lineageRecovered = !clean(row.delivery_ref) && !!ref;
    if (row.channel === 'linkedin_personal' && (declaredProvider === 'linkedin_direct' || /^urn:li:(ugcPost|share):[A-Za-z0-9_-]+$/.test(ref))) {
      try {
        const {data:artifact,error:artifactError}=await db.from('powerhouse_content_artifacts').select('body,generation_evidence').eq('run_date',runDate).eq('channel','linkedin_personal').maybeSingle();
        if(artifactError)throw new Error(`LINKEDIN_DIRECT_ARTIFACT_READ:${artifactError.message}`);
        if(!expectedImageUrn && Object.hasOwn(artifact?.generation_evidence||{},'linkedin_image_manifest')){
          expectedImageUrn=clean(artifact.generation_evidence.linkedin_image_manifest?.provider_image_urn)||'MISSING';
        }
        if(!expectedDocumentUrn && Object.hasOwn(artifact?.generation_evidence||{},'linkedin_document_manifest')){
          expectedDocumentUrn=clean(artifact.generation_evidence.linkedin_document_manifest?.provider_document_urn)||'MISSING';
        }
        const direct=expectedDocumentUrn
          ?await readLinkedInPersonalPostViaComposio(db,ref,clean(artifact?.body),expectedImageUrn,expectedDocumentUrn)
          :await readLinkedInPersonalPostViaComposio(db,ref,clean(artifact?.body),expectedImageUrn);
        const evidence={...(obligation?.evidence||{}),...(row.delivery_evidence||{}),...direct,...(expectedImageUrn?{linkedin_expected_image_urn:expectedImageUrn}:{}),...(expectedDocumentUrn?{linkedin_expected_document_urn:expectedDocumentUrn,linkedin_document_editorial_format:'carrousel'}:{}),stale_delivery_ref:false,lineage_recovered_from_obligation:lineageRecovered,transport_contract:expectedDocumentUrn?LINKEDIN_DOCUMENT_TRANSPORT:expectedImageUrn?LINKEDIN_IMAGE_TRANSPORT:'linkedin-composio-direct-v2',buffer_dependency:false};
        await db.from('powerhouse_channel_decisions').update({state:'published',delivery_ref:ref,delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
        await recordObligation(db,runDate,row.channel,'PUBLISHED',ref,evidence,'Collect LinkedIn outcome metrics and feed learning loop.',null);
        results.push({channel:row.channel,post_id:ref,state:'published',provider:'composio',provider_truth_verified:true,lineage_recovered_from_obligation:lineageRecovered});
      } catch(error) {
        const message=error instanceof Error?error.message:String(error);
        const previous={...(obligation?.evidence||{}),...(row.delivery_evidence||{})};
        const providerCreateProven=previous?.provider_create_success===true&&/^urn:li:(ugcPost|share):[A-Za-z0-9_-]+$/.test(ref);
        const permissionLimited=/\b(401|403|FORBIDDEN|UNAUTHORIZED|PERMISSION|REVOKED_ACCESS_TOKEN)\b/i.test(message);
        // A later API 403 is not evidence that an independently verified
        // public post has vanished. Preserve verified public author+copy proof
        // for this same LinkedIn URN, but never promote a different post.
        const publicProof=obligation?.evidence||{};
        const independentPublicProof=!expectedImageUrn && !expectedDocumentUrn && clean(obligation?.external_id)===ref
          && clean(obligation?.status)==='LIVE_PROVEN'
          && publicProof.independent_public_readback_verified===true
          && publicProof.readback_exact_first_85_characters_matched===true
          && publicProof.readback_exact_last_90_characters_matched===true
          && clean(obligation?.canonical_url).includes(ref);
        const verifiedPublicPage=!expectedImageUrn && !expectedDocumentUrn && providerCreateProven && permissionLimited && !independentPublicProof
          ?await originalLinkedInPersonalPublicReadback(db,ref,runDate,clean(obligation?.canonical_url)):null;
        // A post with an attachment keeps its strict gate: text never proves the image or PDF.
        // The same public read only adds measurement proof; status and provider truth stay as they are.
        const copyOnlyPage=(expectedImageUrn || expectedDocumentUrn) && providerCreateProven && permissionLimited && publicCopyOnlyReadDue(previous,ref)
          ?await originalLinkedInPersonalPublicReadback(db,ref,runDate,clean(obligation?.canonical_url),true):null;
        const copyOnlyProof=buildPublicCopyOnlyProof(copyOnlyPage);
        const copyOnlyEvidence=copyOnlyProof?{public_copy_only_proof:copyOnlyProof,public_copy_only_attempt:null}
          :copyOnlyPage?{public_copy_only_attempt:{urn:ref,checked_at:new Date().toISOString(),
            reason:clean(copyOnlyPage.reason)||'PUBLIC_COPY_ONLY_TIME_UNAVAILABLE',mismatch:copyOnlyPage.mismatch||[]}}:{};
        if(providerCreateProven && (independentPublicProof || verifiedPublicPage?.ok===true)){
          const evidence={...previous,...(verifiedPublicPage?.ok===true?verifiedPublicPage.evidence:{}),provider:'composio',provider_post_id:ref,
            provider_create_success:true,provider_publication_ack_verified:true,
            provider_truth_verified:true,provider_truth_source:'independent_public_linkedin_page',
            provider_truth_checked_at:new Date().toISOString(),
            exact_public_page_proof_preserved:true,readback_permission_limited:permissionLimited,
            republish_forbidden:true,transport_contract:'linkedin-composio-direct-v2'};
          for(const staleKey of ['error','provider_error','provider_auth_preflight','provider_auth_required','independent_public_readback_reason'])delete evidence[staleKey];
          await db.from('powerhouse_channel_decisions').update({state:'published',delivery_ref:ref,delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
          await recordObligation(db,runDate,row.channel,'LIVE_PROVEN',ref,evidence,
            'Independent public LinkedIn copy proof remains authoritative despite an optional API GET_POST_CONTENT 403. Never republish; collect outcomes.',null);
          results.push({channel:row.channel,post_id:ref,state:'live_proven',provider:'composio',
            provider_create_success:true,provider_truth_verified:true,
            evidence_source:'independent_public_linkedin_page',readback_permission_limited:permissionLimited});
          continue;
        }
        const evidence={...previous,...copyOnlyEvidence,provider:'composio',provider_post_id:ref,provider_publication_ack_verified:providerCreateProven,provider_truth_verified:false,provider_truth_checked_at:new Date().toISOString(),readback_permission_limited:permissionLimited,independent_public_readback_reason:clean(verifiedPublicPage?.reason)||null,error:message,republish_forbidden:true,transport_contract:expectedDocumentUrn?LINKEDIN_DOCUMENT_TRANSPORT:expectedImageUrn?LINKEDIN_IMAGE_TRANSPORT:'linkedin-composio-direct-v2',buffer_dependency:false};
        if(providerCreateProven){
          await db.from('powerhouse_channel_decisions').update({state:'published',delivery_ref:ref,delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
          await recordObligation(db,runDate,row.channel,'PUBLISHED',ref,evidence,'Provider create acknowledgement is authoritative for side-effect existence; collect outcomes and never republish because readback/auth changed later.',null);
          results.push({channel:row.channel,post_id:ref,state:'published',provider:'composio',provider_create_success:true,provider_publication_ack_verified:true,provider_truth_verified:false,readback_permission_limited:permissionLimited});
        }else{
          await db.from('powerhouse_channel_decisions').update({state:'blocked',delivery_ref:ref,delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
          await recordObligation(db,runDate,row.channel,'BLOCKED',ref,evidence,'No provider-create proof exists for this URN; reconcile provider truth without creating a replacement post.',message);
          results.push({channel:row.channel,post_id:ref,state:'blocked',provider:'composio',provider_truth_verified:false,reason:message});
        }
      }
      continue;
    }
    if (row.channel === 'linkedin_company' && ((declaredProvider === 'composio' || declaredProvider === 'linkedin_direct') || /^urn:li:(ugcPost|share):[A-Za-z0-9_-]+$/.test(ref))) {
      try {
        const {data:artifact,error:artifactError}=await db.from('powerhouse_content_artifacts').select('body,generation_evidence').eq('run_date',runDate).eq('channel','linkedin_company').maybeSingle();
        if(artifactError)throw new Error(`LINKEDIN_COMPANY_DIRECT_ARTIFACT_READ:${artifactError.message}`);
        if(!expectedImageUrn && Object.hasOwn(artifact?.generation_evidence||{},'linkedin_image_manifest')){
          expectedImageUrn=clean(artifact.generation_evidence.linkedin_image_manifest?.provider_image_urn)||'MISSING';
        }
        if(!expectedDocumentUrn && Object.hasOwn(artifact?.generation_evidence||{},'linkedin_document_manifest')){
          expectedDocumentUrn=clean(artifact.generation_evidence.linkedin_document_manifest?.provider_document_urn)||'MISSING';
        }
        const direct=expectedDocumentUrn
          ?await readLinkedInCompanyPostViaComposio(db,ref,clean(artifact?.body),expectedImageUrn,expectedDocumentUrn)
          :await readLinkedInCompanyPostViaComposio(db,ref,clean(artifact?.body),expectedImageUrn);
        const evidence={...(obligation?.evidence||{}),...(row.delivery_evidence||{}),...direct,...(expectedImageUrn?{linkedin_expected_image_urn:expectedImageUrn}:{}),...(expectedDocumentUrn?{linkedin_expected_document_urn:expectedDocumentUrn,linkedin_document_editorial_format:'carrousel'}:{}),stale_delivery_ref:false,lineage_recovered_from_obligation:lineageRecovered,transport_contract:expectedDocumentUrn?LINKEDIN_DOCUMENT_TRANSPORT:expectedImageUrn?LINKEDIN_IMAGE_TRANSPORT:'linkedin-composio-direct-v2',buffer_dependency:false};
        const liveProven=direct.provider_truth_verified===true
          && evidence.linkedin_company_admin_oauth_proven===true
          && evidence.organization_write_scope_verified===true
          && evidence.company_oauth_fresh_verified===true;
        await db.from('powerhouse_channel_decisions').update({state:'published',delivery_ref:ref,delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
        await recordObligation(db,runDate,row.channel,liveProven?'LIVE_PROVEN':'PUBLISHED',ref,evidence,liveProven?'Collect LinkedIn company outcome metrics and feed learning loop.':'Provider truth is verified, but LIVE_PROVEN remains blocked until fresh organization OAuth/admin/write proof is complete.',null);
        results.push({channel:row.channel,post_id:ref,state:liveProven?'live_proven':'published',provider:'composio',provider_truth_verified:true,lineage_recovered_from_obligation:lineageRecovered});
      } catch(error) {
        const message=error instanceof Error?error.message:String(error);
        const previous={...(obligation?.evidence||{}),...(row.delivery_evidence||{})};
        const providerCreateProven=previous?.provider_create_success===true&&/^urn:li:(ugcPost|share):[A-Za-z0-9_-]+$/.test(ref);
        const permissionLimited=/\b(401|403|FORBIDDEN|UNAUTHORIZED|PERMISSION)\b/i.test(message);
        const evidence={...previous,provider:'composio',provider_post_id:ref,provider_publication_ack_verified:providerCreateProven,provider_truth_verified:false,provider_truth_checked_at:new Date().toISOString(),readback_permission_limited:permissionLimited,error:message,republish_forbidden:true,transport_contract:expectedDocumentUrn?LINKEDIN_DOCUMENT_TRANSPORT:expectedImageUrn?LINKEDIN_IMAGE_TRANSPORT:'linkedin-composio-direct-v2',buffer_dependency:false};
        if(providerCreateProven){
          await db.from('powerhouse_channel_decisions').update({state:'published',delivery_ref:ref,delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
          await recordObligation(db,runDate,row.channel,'PUBLISHED',ref,evidence,'Provider create acknowledgement is authoritative for side-effect existence; collect outcomes and do not republish because readback is permission-limited.',null);
          results.push({channel:row.channel,post_id:ref,state:'published',provider:'composio',provider_create_success:true,provider_publication_ack_verified:true,provider_truth_verified:false,readback_permission_limited:permissionLimited});
        }else{
          await db.from('powerhouse_channel_decisions').update({state:'blocked',delivery_ref:ref,delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
          await recordObligation(db,runDate,row.channel,'BLOCKED',ref,evidence,'No provider-create proof exists for this URN; reconcile provider truth without creating a replacement post.',message);
          results.push({channel:row.channel,post_id:ref,state:'blocked',provider:'composio',provider_truth_verified:false,reason:message});
        }
      }
      continue;
    }
    if (!token) {
      results.push({channel:row.channel,post_id:ref,state:row.state,provider:'buffer',reason:'BUFFER_AUDIT_DEFERRED',provider_truth_verified:false});
      continue;
    }
    const provider = await getPost(token, ref);
    if (!provider) {
      const evidence = { ...(obligation?.evidence || {}), ...(row.delivery_evidence || {}), provider: 'buffer', provider_truth_verified: false, provider_truth_checked_at: new Date().toISOString(), error: 'PROVIDER_RECORD_MISSING', stale_delivery_ref: true, stale_delivery_ref_value: ref, lineage_recovered_from_obligation: lineageRecovered, recovery_policy: row.channel === 'linkedin_personal' ? 'FAIL_CLOSED_NO_REPLACEMENT_WITHOUT_PERSONAL_TRUTH' : 'REENTER_CANONICAL_LOOP_IDEMPOTENTLY' };
      await db.from('powerhouse_channel_decisions').update({ state: 'blocked', delivery_ref: ref, delivery_evidence: evidence, updated_at: new Date().toISOString() }).eq('run_date', runDate).eq('channel', row.channel);
      await recordObligation(db, runDate, row.channel, 'BLOCKED', ref, evidence, 'Provider record ontbreekt. Re-enter de canonieke loop na truth/idempotency preflight; nooit blind dupliceren.', 'PROVIDER_RECORD_MISSING');
      results.push({ channel: row.channel, post_id: ref, state: 'blocked', reason: 'PROVIDER_RECORD_MISSING', lineage_recovered_from_obligation: lineageRecovered });
      continue;
    }
    const status = clean(provider.status).toLowerCase();
    const providerTruth = provider.id === ref && provider.channelId === channelIds[row.channel];
    const evidence = { ...(obligation?.evidence || {}), ...(row.delivery_evidence || {}), provider: 'buffer', provider_truth_verified: providerTruth, provider_truth_checked_at: new Date().toISOString(), provider_status: status, provider_post_id: provider.id, provider_due_at: provider.dueAt || null, stale_delivery_ref: false, lineage_recovered_from_obligation: lineageRecovered };

    if (row.channel === 'instagram_company' && !instagramIdentityProven(evidence)) {
      let containment:any={attempted:false,ok:false,reason:'NOT_CANCELLABLE'};
      if (['scheduled','draft','needs_approval'].includes(status)) {
        const pendingEvidence={...evidence,error:'EXACT_FINAL_MEDIA_PROOF_REQUIRED',transport_verified_identity_unproven:true,republish_forbidden:true,containment_state:'PENDING_PROVIDER_CANCELLATION'};
        await db.from('powerhouse_channel_decisions').update({state:'blocked',delivery_ref:ref,delivery_evidence:pendingEvidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
        containment={attempted:true,...await deletePost(token,ref)};
      }
      const contained=containment.ok===true;
      const blockedEvidence = { ...evidence, error: 'EXACT_FINAL_MEDIA_PROOF_REQUIRED', transport_verified_identity_unproven: true, republish_forbidden: true, containment, containment_state:contained?'CONTAINED':'PENDING_PROVIDER_CANCELLATION' };
      await db.from('powerhouse_channel_decisions').update({ state: 'blocked', delivery_ref: ref, delivery_evidence: blockedEvidence, updated_at: new Date().toISOString() }).eq('run_date', runDate).eq('channel', row.channel);
      await recordObligation(db, runDate, row.channel, 'BLOCKED', ref, blockedEvidence, contained?'Provider-publicatie geannuleerd; alleen nieuw exact Mira-asset mag opnieuw de canonieke loop in.':'Provider-cancellation nog niet bewezen; niet veilig of terminal verklaren.', contained?'EXACT_FINAL_MEDIA_PROOF_REQUIRED':'PROVIDER_CANCELLATION_PENDING');
      results.push({ channel: row.channel, post_id: ref, state: 'blocked', provider_status: status, provider_truth_verified: providerTruth, reason: 'EXACT_FINAL_MEDIA_PROOF_REQUIRED', transport_verified_identity_unproven: true, containment });
      continue;
    }

    const nextState = status === 'sent' ? 'published' : ['scheduled','sending'].includes(status) ? 'scheduled' : row.state;
    await db.from('powerhouse_channel_decisions').update({ state: nextState, delivery_ref: ref, delivery_evidence: evidence, updated_at: new Date().toISOString() }).eq('run_date', runDate).eq('channel', row.channel);
    await recordObligation(db, runDate, row.channel, status === 'sent' ? 'PUBLISHED' : 'DISPATCHED', ref, evidence, status === 'sent' ? 'Collect metrics and promote to LIVE_PROVEN only with public/provider outcome proof.' : 'Await provider send and reconcile again.', null);
    results.push({ channel: row.channel, post_id: ref, state: nextState, provider_status: status, provider_truth_verified: providerTruth, lineage_recovered_from_obligation: lineageRecovered });
  }
  return results;
}
async function containmentSweepInstagram(db:any,token:string){
  const {data:rows,error}=await db.from('powerhouse_channel_decisions')
    .select('run_date,channel,state,delivery_ref,delivery_evidence')
    .eq('channel','instagram_company')
    .not('delivery_ref','is',null)
    .in('state',['scheduled','blocked','dispatching']);
  if(error)throw new Error('INSTAGRAM_CONTAINMENT_SWEEP_READ:'+error.message);
  const out:any[]=[];
  for(const row of rows||[]){
    const ref=clean(row.delivery_ref);if(!ref)continue;
    const declaredProvider=clean(row.delivery_evidence?.provider).toLowerCase();
    if(declaredProvider && declaredProvider!=='buffer'){
      out.push({run_date:row.run_date,post_id:ref,containment:'SKIPPED_NON_BUFFER_PROVIDER',provider:declaredProvider});
      continue;
    }
    const provider=await getPost(token,ref);if(!provider)continue;
    const status=clean(provider.status).toLowerCase();
    if(instagramIdentityProven(row.delivery_evidence||{}))continue;
    if(!['scheduled','draft','needs_approval'].includes(status)){
      out.push({run_date:row.run_date,post_id:ref,status,containment:'NOT_CANCELLABLE'});continue;
    }
    const containment=await deletePost(token,ref);
    const evidence={...(row.delivery_evidence||{}),republish_forbidden:true,containment,containment_state:containment.ok?'CONTAINED':'PENDING_PROVIDER_CANCELLATION',error:'INSTAGRAM_POLICY_REVALIDATION_FAILED'};
    await db.from('powerhouse_channel_decisions').update({state:'blocked',delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',row.run_date).eq('channel','instagram_company');
    out.push({run_date:row.run_date,post_id:ref,status,containment});
  }
  return out;
}
function instagramInput(art:any,due:Date,future:boolean){
  const proof=art?.generation_evidence?.instagram_media_proof||{};
  const mediaType=clean(proof.media_type||proof.buffer_media_type).toLowerCase();
  if(!['image','reel'].includes(mediaType)) throw new Error('INSTAGRAM_MIRA_VISUAL_OR_REEL_ONLY');
  if(!instagramIdentityProven(proof)) throw new Error('MIRA_VISIBLE_IDENTITY_PROOF_REQUIRED');
  if(mediaType==='carousel'){
    const slides=proof.carousel_manifest.slides;
    const assets=slides.map((slide:any)=>slide.kind==='video'?{video:{url:slide.asset_url}}:{image:{url:slide.asset_url}});
    return {text:clean(art.body),channelId:INSTAGRAM,schedulingType:'automatic',mode:future?'customScheduled':'shareNow',...(future?{dueAt:due.toISOString()}:{}),
      metadata:{instagram:{type:'carousel',shouldShareToFeed:true}},assets};
  }
  const mediaUrl=clean(proof.media_url);if(!mediaUrl)throw new Error('FINAL_MEDIA_URL_REQUIRED');
  const assetKind=['reel','video'].includes(mediaType)?'video':'image';
  const postType=['reel','video'].includes(mediaType)?'reel':'post';
  return {text:clean(art.body),channelId:INSTAGRAM,schedulingType:'automatic',mode:future?'customScheduled':'shareNow',...(future?{dueAt:due.toISOString()}:{}),
    metadata:{instagram:{type:postType,shouldShareToFeed:true}},assets:[{[assetKind]:{url:mediaUrl}}]};
}


/**
 * Recover the ORIGINAL same-day company claim only when an authority lease expired
 * without being consumed and BOTH decision + obligation prove zero provider side effects.
 * This is not a new sender, scheduler, daily claim, or authorization bypass.
 */
async function recoverExpiredOriginalLinkedInClaim(db:any,runDate:string,channel:string) {
  if(runDate!==today()||!['linkedin_company','linkedin_personal'].includes(channel))
    return {recovered:false,reason:'NOT_SAME_DAY_LINKEDIN_LANE'};
  const {data:decision,error:de}=await db.from('powerhouse_channel_decisions')
    .select('run_date,channel,decision,state,delivery_ref,delivery_evidence,updated_at')
    .eq('run_date',runDate).eq('channel',channel).maybeSingle();
  if(de)throw new Error('RECOVERY_DECISION_READ:'+de.message);
  if(!decision || decision.state!=='blocked' ||
     decision.delivery_evidence?.error!=='PUBLICATION_AUTHORITY_DENIED:DAILY_CHANNEL_PUBLICATION_ALREADY_CLAIMED')
    return {recovered:false,reason:'NO_MATCHING_ORIGINAL_BLOCKED_CLAIM'};
  const [{data:obligation,error:oe},{data:capabilities,error:ce},{data:reservations,error:re}]=await Promise.all([
    db.from('content_publication_obligations')
      .select('channel,status,external_id,live_proven_at,evidence')
      .eq('tenant_id','canonical').eq('publication_date',runDate).eq('channel',channel).maybeSingle(),
    db.from('powerhouse_social_publish_capabilities_v1')
      .select('capability_id,expires_at,consumed_at,revoked_at,evidence')
      .eq('run_date',runDate).eq('channel',channel),
    db.from('powerhouse_publication_uniqueness_v1')
      .select('id').eq('publication_date',runDate).eq('channel',channel).limit(1)
  ]);
  if(oe||ce||re)throw new Error('RECOVERY_GUARD_READ:'+(oe?.message||ce?.message||re?.message));
  const verdict=(channel==='linkedin_personal'?canRecoverExpiredPersonalClaim:canRecoverExpiredCompanyClaim)({
    runDate,currentDate:today(),decision,obligation,capabilities,reservations,nowMs:Date.now()
  });
  if(!verdict.authorized)return {recovered:false,reason:verdict.reason};
  const now=new Date().toISOString();
  let revoked=0;
  for(const cap of capabilities||[]) {
    if(cap.revoked_at)continue;
    // CAS on the exact unconsumed, expired lease; never touch a live or consumed capability.
    const {data:removed,error:revocationError}=await db.from('powerhouse_social_publish_capabilities_v1')
      .update({revoked_at:now,evidence:{...(cap.evidence||{}),
        revocation_reason:'EXPIRED_UNCONSUMED_LEASE_AUTO_REVOKED',
        recovery_contract:'p0-4198-existing-claim-auto-resume-v1',revoked_at:now}})
      .eq('capability_id',cap.capability_id).is('consumed_at',null).is('revoked_at',null)
      .lte('expires_at',now).select('capability_id').maybeSingle();
    if(revocationError||!removed)throw new Error('RECOVERY_LEASE_CAS_FAILED:'+(revocationError?.message||'lease changed'));
    revoked++;
  }
  const evidence={...(decision.delivery_evidence||{})};
  delete evidence.error;
  const {data:resumed,error:resumeError}=await db.from('powerhouse_channel_decisions')
    .update({state:'content_ready',updated_at:now,delivery_evidence:{
      ...evidence,recovery_contract:'p0-4198-existing-claim-auto-resume-v1',
      recovery_reason:'EXPIRED_UNCONSUMED_PUBLICATION_AUTHORITY',recovered_at:now,
      provider_create_success:false,provider_publication_ack_verified:false,
      possible_provider_side_effect:false,republish_forbidden:false}})
    .eq('run_date',runDate).eq('channel',channel)
    .eq('decision','publish').eq('state','blocked')
    .eq('updated_at',decision.updated_at).is('delivery_ref',null)
    .select('channel').maybeSingle();
  if(resumeError)throw new Error('RECOVERY_ORIGINAL_CLAIM_CAS:'+resumeError.message);
  return {recovered:!!resumed,revoked,reason:resumed?'ORIGINAL_CLAIM_RESUMED':'CANONICAL_CLAIM_CHANGED'};
}

// Reuse the SAME provider-authority restoration for both LinkedIn lanes.
// One channel's failure is isolated; every lease check remains scoped by date
// and channel. No second publisher, no extra send, no cross-channel permission.
async function resumeInstagramAfterAccountReadFailure(db:any,runDate:string){
  const [{data:decision,error:de},{data:obligation,error:oe},{data:capabilities,error:ce}]=await Promise.all([
    db.from('powerhouse_channel_decisions').select('channel,decision,state,delivery_ref,delivery_evidence,updated_at')
      .eq('run_date',runDate).eq('channel','instagram_company').maybeSingle(),
    db.from('content_publication_obligations').select('external_id,published_at,live_proven_at,evidence')
      .eq('tenant_id','canonical').eq('publication_date',runDate).eq('channel','instagram').maybeSingle(),
    db.from('powerhouse_social_publish_capabilities_v1').select('consumed_at')
      .eq('run_date',runDate).eq('channel','instagram_company')
  ]);
  if(de||oe||ce)throw new Error('INSTAGRAM_RESUME_READ:'+(de?.message||oe?.message||ce?.message));
  const plan=planInstagramReadFailureResume({runDate,currentDate:today(),decision,obligation,capabilities});
  if(!plan.eligible)return {resumed:false,reason:plan.reason};
  const now=new Date().toISOString(),{error:_error,...evidence}=jsonObject(decision.delivery_evidence);
  const {data:resumed,error}=await db.from('powerhouse_channel_decisions')
    .update({state:'content_ready',updated_at:now,delivery_evidence:{...evidence,recovery_reason:plan.reason,recovered_at:now}})
    .eq('run_date',runDate).eq('channel','instagram_company').eq('decision','publish').eq('state','failed')
    .eq('updated_at',decision.updated_at).is('delivery_ref',null).select('channel').maybeSingle();
  if(error)throw new Error('INSTAGRAM_RESUME_CAS:'+error.message);
  return {resumed:!!resumed,reason:resumed?plan.reason:'CLAIM_CHANGED'};
}

async function recoverExpiredLinkedInPublicationAuthority(db:any,runDate:string,channels:string[]) {
  const selected=[...new Set(channels.filter(c=>c==='linkedin_company'||c==='linkedin_personal'))];
  if(!selected.length)return {recovered:false,reason:'NO_LINKEDIN_LANE_SELECTED',channels:[]};
  const results=[];
  for(const channel of selected){
    const result=await recoverExpiredOriginalLinkedInClaim(db,runDate,channel);
    results.push({channel,...result});
  }
  return {recovered:results.some(r=>r.recovered===true),
    reason:results.some(r=>r.recovered===true)?'ORIGINAL_CLAIM_RESUMED':'NO_ELIGIBLE_EXPIRED_LEASE',
    channels:results};
}


// The original social publisher owns historical provider readback as part of
// its EXISTING authenticated run/audit. At most 3 idempotent GETs per tick.
// A failed provider read is neither deletion nor permission to post again.
async function reconcileHistoricalSkippedProviderReferences(db:any){
 const {data:rows,error}=await db.from('content_publication_obligations')
  .select('tenant_id,channel,publication_date,status,external_id,evidence,updated_at')
  .eq('tenant_id','canonical').eq('status','SKIPPED')
  .not('external_id','is',null).order('publication_date',{ascending:true}).limit(80);
 if(error)throw new Error('ORIGINAL_HISTORICAL_PROVIDER_READ_SOURCE_UNAVAILABLE:'+error.message);
 const report:any[]=[];
 for(const row of rows||[]){
  if(report.length>=ORIGINAL_HISTORICAL_READBACK_BATCH)break;
  const target=originalHistoricalProviderReference(row);
  if(target.eligible!==true)continue;
  const checkedAt=new Date().toISOString();
  const claimEvidence={...(row.evidence||{}),
   republish_forbidden:true,reconciliation_required:true,
   reconciliation_provider_probe:{status:'CLAIMED_READ_ONLY',checked_at:checkedAt,kind:target.kind}};
  // Source-row CAS makes two concurrent publisher audits one attempted read.
  const {data:claimed,error:claimError}=await db.from('content_publication_obligations')
   .update({evidence:claimEvidence,updated_at:checkedAt})
   .eq('tenant_id','canonical').eq('channel',row.channel)
   .eq('publication_date',row.publication_date).eq('status','SKIPPED')
   .eq('external_id',target.ref).eq('updated_at',row.updated_at)
   .select('channel,publication_date').maybeSingle();
  if(claimError)throw new Error('ORIGINAL_PROVIDER_READ_CAS_CLAIM_FAILED:'+claimError.message);
  if(!claimed)continue;
  let result:any={verified:false,reason:'PROVIDER_READBACK_UNVERIFIED'};
  try{
   if(target.kind==='internal_reference'){
    result={verified:false,reason:'INTERNAL_SOURCE_ID_REQUIRES_ORIGINAL_PROVIDER_LINKAGE'};
   }else if(target.kind==='instagram'){
    const ctx=await canonicalInstagramComposioContext(db);
    const response=await composioExecuteArgs(ctx.apiKey,ctx.accountId,ctx.userId,
     'INSTAGRAM_GET_IG_MEDIA',{ig_media_id:target.ref,
      fields:'id,username,permalink,timestamp,media_type,media_product_type'});
    result=originalProviderReadbackResult(row,response?.data||response,
      {expectedUsername:INSTAGRAM_CANONICAL_USERNAME});
   }else{
    const ctx=target.kind==='linkedin_personal'
      ?await composioLinkedInContext(db)
      :await composioLinkedInCompanyContext(db);
    const response=await composioExecuteArgs(ctx.apiKey,ctx.accountId,ctx.userId,
      'LINKEDIN_GET_POST_CONTENT',{post_id:target.ref});
    const expectedAuthor=target.kind==='linkedin_personal'
      ?'urn:li:person:'+ctx.personId:ctx.targetOrg;
    result=originalProviderReadbackResult(row,response?.data||response,{expectedAuthor});
   }
  }catch(error){
   result={verified:false,reason:originalProviderReadbackErrorCode(error)};
  }
  const finalEvidence={...claimEvidence,
   reconciliation_provider_probe:{
    status:result.verified===true?'EXACT_READBACK_PROVEN':'READBACK_UNVERIFIED',
    checked_at:checkedAt,kind:target.kind,reason:result.reason,
    exact_source_reference:target.ref,
    provider_published_at:result.verified===true?result.provider_published_at:null,
    exact_provider_readback_verified:result.verified===true,
    source_state_updated:false,
    original_consumer_fulfilled:false,
    republish_forbidden:true}};
  const completedAt=new Date().toISOString();
  const {data:saved,error:saveError}=await db.from('content_publication_obligations')
   .update({evidence:finalEvidence,updated_at:completedAt})
   .eq('tenant_id','canonical').eq('channel',row.channel)
   .eq('publication_date',row.publication_date).eq('status','SKIPPED')
   .eq('external_id',target.ref).eq('updated_at',checkedAt)
   .select('channel,publication_date').maybeSingle();
  if(saveError)throw new Error('ORIGINAL_PROVIDER_READ_CAS_RESULT_FAILED:'+saveError.message);
  report.push({channel:row.channel,publication_date:row.publication_date,
    kind:target.kind,verification:result.reason,stored:!!saved,
    provider_readback_verified:result.verified===true&&!!saved,
    publication_created:false,source_status_changed:false});
 }
 return {contract:'original-historical-provider-readback-within-one-publisher-v1',
  selected:report.length,results:report,no_new_scheduler:true,no_provider_create:true};
}

// The publish run confirms the media once and stores PUBLISHED. This audit reads the same media
// again and records LIVE_PROVEN with its permalink; without it no metric is ever linked.
async function promoteInstagramLiveProof(db:any,runDate:string){
 const since=new Date(Date.parse(runDate+'T12:00:00Z')-INSTAGRAM_LIVE_PROOF_LOOKBACK_DAYS*86400000).toISOString().slice(0,10);
 const {data:rows,error}=await db.from('content_publication_obligations')
  .select('channel,publication_date,status,external_id,evidence')
  .eq('tenant_id','canonical').eq('channel','instagram').eq('status','PUBLISHED')
  .gte('publication_date',since).lte('publication_date',runDate)
  .order('publication_date',{ascending:true}).limit(INSTAGRAM_LIVE_PROOF_LOOKBACK_DAYS+1);
 if(error)throw new Error('INSTAGRAM_LIVE_PROOF_READ:'+error.message);
 const pending=(rows||[]).map((row:any)=>({...row,evidence:jsonObject(row.evidence)}))
  .filter((row:any)=>instagramLiveProofCandidate(row).eligible).slice(0,INSTAGRAM_LIVE_PROOF_BATCH);
 const results:any[]=[];
 if(!pending.length)return {selected:0,results};
 let ctx:any;
 try{ctx=await canonicalInstagramComposioContext(db);}
 catch(error){return {selected:pending.length,results,reason:originalProviderReadbackErrorCode(error)};}
 for(const row of pending){
  let proof:any;
  try{
   const response=await composioExecuteArgs(ctx.apiKey,ctx.accountId,ctx.userId,'INSTAGRAM_GET_IG_MEDIA',
    {ig_media_id:clean(row.external_id),fields:'id,username,permalink,timestamp,media_type,media_product_type'});
   proof=instagramLiveProof(row,response?.data||response,{expectedUsername:INSTAGRAM_CANONICAL_USERNAME});
  }catch(error){proof={verified:false,reason:originalProviderReadbackErrorCode(error)};}
  if(proof.verified===true){
   const {error:writeError}=await db.rpc('record_content_publication_state',{p_tenant_id:'canonical',
    p_publication_date:row.publication_date,p_channel:'instagram',p_status:'LIVE_PROVEN',p_content_id:null,p_slug:null,
    p_external_id:proof.ref,p_canonical_url:proof.permalink,p_evidence:proof.evidence,p_metrics:{},
    p_next_action:'Link matured Instagram metrics to this exact media ID. Never republish.',p_error:null});
   if(writeError)throw new Error('INSTAGRAM_LIVE_PROOF_WRITE:'+writeError.message);
  }
  results.push({publication_date:row.publication_date,post_id:clean(row.external_id),live_proven:proof.verified===true,reason:proof.reason});
 }
 return {selected:pending.length,results};
}

Deno.serve(async (req) => {
  try {
  if (req.method !== 'POST') return json({ ok: false, error: 'POST_ONLY' }, 405);
  const url = Deno.env.get('SUPABASE_URL') || '';
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!url || !key) return json({ ok: false, error: 'CONFIG' }, 500);
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const tokenExpected = clean((await db.rpc('bg_geheim', { p_naam: 'powerhouse_daily_scheduler_token' })).data);
  if (!tokenExpected || req.headers.get('x-powerhouse-token') !== tokenExpected) return json({ ok: false, error: 'UNAUTHORIZED' }, 401);
  let body: any = {};
  try { body = await req.json(); } catch { /* default */ }
  const runDate = clean(body.runDate) || today();
  const mode = clean(body.mode) || 'run';
  if (mode === 'cockpit_autopilot') return json({ ok: true, runDate, cockpit_autopilot: await runLinkedInCockpitAutopilot(db) });
  // FIRST-TIME-RIGHT: same original publisher, pre-review only (no provider create).
  const prepareOnly = mode === 'prepare_only';
  const publishOnly = mode === 'publish_only' || prepareOnly;
  const allChannels = ['linkedin_personal','linkedin_company','instagram_company'];
  const requestedChannels = Array.isArray(body.channels)
    ? [...new Set(body.channels.map((value:any)=>clean(value)).filter((value:string)=>allChannels.includes(value)))]
    : [];
  const channels: string[] = requestedChannels.length ? requestedChannels as string[] : allChannels;
  // Lease repair only: no review, no provider read and no create. The original
  // content loop calls this because a blocked lane never reaches publish_only.
  if (mode === 'recover_only') {
    return json({ ok: true, runDate, authority_recovery: await recoverExpiredLinkedInPublicationAuthority(db,runDate,channels) });
  }
  const { data: integration } = await db.from('bg_integrations').select('token').eq('integration', 'buffer').eq('status', 'actief').maybeSingle();
  const bufferToken = clean(integration?.token) || null;

  let bufferCircuit = await readBufferCircuit(db);
  let containment_sweep:any = publishOnly ? { skipped:true, reason:'PUBLISH_ONLY' } : { skipped:false };
  let provider_reconciliation:any[] = [];
  let historical_provider_readback:any={selected:0,reason:'PUBLISH_ONLY_NO_HISTORICAL_PROVIDER_READ'};
  let instagram_live_proof:any={selected:0,reason:'PUBLISH_ONLY_NO_LIVE_PROOF_READ'};

  if (!publishOnly) {
    // LinkedIn/Composio reconciliation is independent from Buffer health.
    // A Buffer cooldown may defer only Buffer-owned audit work, never exact LinkedIn URN reconciliation.
    provider_reconciliation = await reconcileExistingProviderTruth(
      db,
      !bufferCircuit.active && bufferToken ? bufferToken : null,
      runDate
    );
    historical_provider_readback = await reconcileHistoricalSkippedProviderReferences(db);
    try { instagram_live_proof = await promoteInstagramLiveProof(db,runDate); }
    catch (error) { instagram_live_proof = { selected:0, error:error instanceof Error?error.message:String(error) }; }

    if (!bufferCircuit.active && bufferToken) {
      try {
        containment_sweep = await containmentSweepInstagram(db, bufferToken);
      } catch (error) {
        if (error instanceof BufferHttpError && error.status === 429) {
          bufferCircuit = await openBufferCircuit(db,error.retryAfter,'provider-audit');
          containment_sweep = { skipped:true, reason:'BUFFER_RATE_LIMITED', retry_at:bufferCircuit.retry_at };
        } else throw error;
      }
    } else {
      containment_sweep = { skipped:true, reason:bufferToken?'BUFFER_RATE_LIMIT_CIRCUIT_OPEN':'BUFFER_TOKEN_UNAVAILABLE_NON_BLOCKING', retry_at:bufferCircuit.retry_at };
    }
  }
  if (mode === 'audit_only') return json({ ok: true, runDate, containment_sweep, provider_reconciliation, historical_provider_readback, instagram_live_proof, buffer_circuit:bufferCircuit });

  // A preventive preview can never revoke/issue/consume a publication capability.
  const authority_recovery=prepareOnly
    ? {skipped:true,reason:'PREPARE_ONLY_NO_AUTHORITY_MUTATION'}
    : await recoverExpiredLinkedInPublicationAuthority(db,runDate,channels);
  // Also during preparation: it sends nothing and uses no publish right.
  if(channels.includes('instagram_company'))await resumeInstagramAfterAccountReadFailure(db,runDate);
  const cockpit_autopilot: any[] = []; // explicit cockpit_autopilot mode owns this work; publication never does
  const [{ data: rows, error: rowsError }, { data: artifacts, error: artifactsError }] = await Promise.all([
    db.from('powerhouse_channel_decisions')
      .select('channel,scheduled_for,delivery_evidence,priority,updated_at')
      .eq('run_date', runDate)
      .eq('decision', 'publish')
      .eq('state', 'content_ready')
      .in('channel', channels)
      .order('priority', { ascending: false }),
    db.from('powerhouse_content_artifacts')
      .select('channel,body,generation_evidence,status')
      .eq('run_date', runDate)
      .in('channel', channels),
  ]);
  if (rowsError) throw new Error(`CONTENT_READY_DECISION_READ:${rowsError.message}`);
  if (artifactsError) throw new Error(`CONTENT_READY_ARTIFACT_READ:${artifactsError.message}`);
  const safeRows = (rows || []).map((row: any) => ({ ...row, delivery_evidence: jsonObject(row.delivery_evidence) }));
  const safeArtifacts = (artifacts || []).map((artifact: any) => ({ ...artifact, generation_evidence: jsonObject(artifact.generation_evidence) }));
  const artifactByChannel = new Map(safeArtifacts.map((artifact: any) => [artifact.channel, artifact]));
  const results: any[] = [];

  for (const row of safeRows) {
    const art: any = artifactByChannel.get(row.channel) || null;
    if (!art?.body) {
      results.push({ channel: row.channel, status: 'skipped', reason: 'CONTENT_ARTIFACT_MISSING' });
      continue;
    }
    const linkedinDocumentIntent=['linkedin_personal','linkedin_company'].includes(row.channel)
      &&Object.hasOwn(art.generation_evidence||{},'linkedin_document_preparation_intent');
    const pendingLinkedInDocument=linkedinDocumentIntent&&!art.generation_evidence?.linkedin_document_manifest;
    if(pendingLinkedInDocument&&!prepareOnly){
      results.push({channel:row.channel,status:'document_preparation_pending',reason:'LINKEDIN_DOCUMENT_ORIGINAL_PREPARATION_REQUIRED',provider_create:false});
      continue;
    }
    const pendingCompanyImage=row.channel==='linkedin_company'
      && !!art.generation_evidence?.linkedin_image_preparation_intent
      && !art.generation_evidence?.linkedin_image_manifest;
    if(pendingCompanyImage&&!prepareOnly){
      results.push({channel:row.channel,status:'image_preparation_pending',reason:'LINKEDIN_IMAGE_ORIGINAL_PREPARATION_REQUIRED',provider_create:false});
      continue;
    }
    if(!prepareOnly){
      // All original caller paths obey the same prebuild contract. An early
      // preflight is NOT final approval, but it must exist for THIS exact copy.
      const evidence=row.delivery_evidence?.first_time_right_preflight||{};
      const originalHash=await digest(clean(art.body));
      const ageMs=Date.now()-Date.parse(clean(evidence.observed_at));
      if(evidence.contract!=='original-social-first-time-right-prepare-v1'
        ||evidence.status!=='READY_FOR_FINAL_RECHECK'
        ||clean(evidence.text_sha256)!==originalHash
        ||!Number.isFinite(ageMs)||ageMs<0||ageMs>12*60*60*1000){
        results.push({channel:row.channel,status:'deferred_to_original_preparation',
          reason:'EXACT_SOURCE_FIRST_PREFLIGHT_REQUIRED',
          provider_create:false});
        continue;
      }
    }
    const dispatchReady=linkedinDispatchReadiness(row.channel,row.scheduled_for);
    if(dispatchReady.status==='not_due'&&!prepareOnly){
      // Real side effects remain impossible before the scheduled time.
      results.push({channel:row.channel,status:'deferred_until_due',due_at:dispatchReady.due_at});
      continue;
    }
    if(prepareOnly&&dispatchReady.status==='not_due'){
      const dueTime=Date.parse(clean(dispatchReady.due_at));
      if(!Number.isFinite(dueTime)||dueTime-Date.now()>12*60*60*1000){
        results.push({channel:row.channel,status:'deferred_preflight_window',due_at:dispatchReady.due_at});
        continue;
      }
    }
    if(dispatchReady.status==='invalid_schedule'){
      const evidence={...row.delivery_evidence,error:'LINKEDIN_SCHEDULE_INVALID',provider_create_success:false,possible_provider_side_effect:false,republish_forbidden:false};
      await recordObligation(db,runDate,row.channel,'BLOCKED',null,evidence,
        'Repair the canonical LinkedIn scheduled_for timestamp; never publish without a valid due time.',
        'LINKEDIN_SCHEDULE_INVALID');
      results.push({channel:row.channel,status:'blocked_invalid_schedule',reason:'LINKEDIN_SCHEDULE_INVALID'});
      continue;
    }
    if(row.channel==='linkedin_company'){
      const measured=await ensureLinkedInCompanyMeasuredLink(db,runDate,art);
      row.delivery_evidence={...(row.delivery_evidence||{}),measurable_link:measured.measuredUrl,measurable_link_verified:true,campaign_key:measured.campaignKey};
    }
    // Never consume a day-scoped publication authority on a known provider-invalid payload.
    if ((row.channel === 'linkedin_personal' || row.channel === 'linkedin_company')
      && Array.from(clean(art.body)).length > 3000) {
      const evidence={...(row.delivery_evidence||{}),error:'LINKEDIN_COMMENTARY_LIMIT_EXCEEDED',
        actual_length:Array.from(clean(art.body)).length,allowed_length:3000,
        provider_create_success:false,possible_provider_side_effect:false,republish_forbidden:false};
      await db.from('powerhouse_channel_decisions').update({state:'blocked',delivery_evidence:evidence,updated_at:new Date().toISOString()})
        .eq('run_date',runDate).eq('channel',row.channel).eq('state','content_ready');
      await recordObligation(db,runDate,row.channel,'BLOCKED',null,evidence,
        'Compact the canonical artifact and rerun original quality, identity and uniqueness gates before provider publication.',
        'LINKEDIN_COMMENTARY_LIMIT_EXCEEDED');
      results.push({channel:row.channel,status:'blocked_overlength',reason:'LINKEDIN_COMMENTARY_LIMIT_EXCEEDED'});
      continue;
    }
    if(row.channel==='linkedin_personal') {
      const editorialEvidence=row.delivery_evidence?.identity_gate_evidence||art.generation_evidence?.identity_gate_evidence||{};
      const violations=personalEditorialViolations(art.body,editorialEvidence);
      // Redeploy original sender with the exact user-approved giveaway gate;
      // missing, wrong or additional link is rejected before provider create.
      if(isVerifiedPersonalMagazineGift(editorialEvidence)&&!magazineGiftLinkIsExact(art.body,editorialEvidence))
        violations.push({code:'PERSONAL_MAGAZINE_GIFT_DIRECT_LINK_REQUIRED',message:'Exacte gratis magazine-URL ontbreekt of wijkt af.'});
      const ownStoryViolations=personalFirstPersonCopyViolations(art.body,editorialEvidence,runDate);
      const currentPersonalSource=await verifyCurrentPersonalStorySource(db,row,art,runDate);
      if(!currentPersonalSource.ok)ownStoryViolations.push(currentPersonalSource.code,...(currentPersonalSource.violations||[]));
      for(const code of ownStoryViolations)violations.push({code,message:'Original first-person experience / source status cannot authorize publication.'});
      if(art.generation_evidence?.final_copy_approved!==true ||
         art.generation_evidence?.editorial_policy_version!==PERSONAL_EDITORIAL_POLICY ||
         violations.length>0) {
        const codes=violations.map(x=>x.code);
        if(art.generation_evidence?.final_copy_approved!==true)codes.unshift('PERSONAL_EDITORIAL_APPROVAL_MISSING');
        if(art.generation_evidence?.editorial_policy_version!==PERSONAL_EDITORIAL_POLICY)codes.unshift('PERSONAL_EDITORIAL_POLICY_OUTDATED');
        const evidence={...row.delivery_evidence,error:'PERSONAL_EDITORIAL_CONTRACT_FAILED',violations:codes,
          provider_create_success:false,possible_provider_side_effect:false,republish_forbidden:false};
        await db.from('powerhouse_channel_decisions').update({state:'blocked',delivery_evidence:evidence,updated_at:new Date().toISOString()})
          .eq('run_date',runDate).eq('channel',row.channel).eq('state','content_ready');
        await recordObligation(db,runDate,row.channel,'BLOCKED',null,evidence,
          'Recover the original, still-approved user-authored personal story with explicit first-person truth; never turn public news into Arthur experience. No provider action taken.','PERSONAL_EDITORIAL_CONTRACT_FAILED');
        results.push({channel:row.channel,status:'blocked_editorial',violations:codes});continue;
      }
    }
    const textHash = await digest(clean(art.body));
    const due = new Date(row.scheduled_for);
    const future = Number.isFinite(due.getTime()) && due.getTime() > Date.now() + 120000;
    let reviewPayload: any = { channel: channelIds[row.channel], post_text: art.body, hook_type: clean(art.generation_evidence?.hook_type) || 'Probleem' };
    if (row.channel === 'linkedin_personal') {
      const evidence = row.delivery_evidence?.identity_gate_evidence || art.generation_evidence?.identity_gate_evidence || {};
      const personalTruthMode = evidence.personal_truth_verified === true;
      const observationalMode = evidence.observational_personal_theme_verified === true
        && evidence.public_theme_source_verified === true
        && evidence.first_person_claims_present === false;
      // Content orchestrator accepts verified AI-native builder events. The publisher must
      // honor exactly that existing identity contract, not mistake it for an unverified
      // personal-life anecdote. The independent pre-publish reviewer still decides PASS.
      const builderMode = evidence.ai_native_builder_story_verified === true
        && evidence.ai_native_builder_policy === 'personal-linkedin-ai-native-builder-v1'
        && evidence.build_event_verified === true
        && evidence.arthur_anchor_verified === true
        && evidence.source_backed === true
        && evidence.business_topic === true
        && evidence.corporate_voice === false
        && evidence.company_page_interchangeable === false
        && evidence.forced_business_moral === false
        && evidence.identity_contract === CONTRACT
        && evidence.identity_gate_version === GATE
        && !!clean(evidence.content_id)
        && (Array.isArray(evidence.source_lineage)
          ? evidence.source_lineage.length > 0
          : !!evidence.source_lineage);
      // Verified external-source class (owner decision 16 Dec 2026); the independent reviewer still decides PASS.
      const externalMode = isVerifiedPersonalExternalSourcePerspective(evidence);
      if (!personalTruthMode && !observationalMode && !builderMode && !externalMode) {
        const blocked = { ...(row.delivery_evidence || {}), error: 'PERSONAL_SOURCE_UNVERIFIED', provider_truth_verified: false, personal_truth_verified: false, observational_personal_theme_verified: false };
        await db.from('powerhouse_channel_decisions').update({ state: 'blocked', delivery_evidence: blocked, updated_at: new Date().toISOString() }).eq('run_date', runDate).eq('channel', row.channel);
        await recordObligation(db, runDate, row.channel, 'BLOCKED', null, blocked, 'Recover a verified user-authored first-person personal story. Public news or observational fallback is forbidden.', 'PERSONAL_SOURCE_UNVERIFIED');
        results.push({ channel: row.channel, status: 'blocked', reason: 'PERSONAL_SOURCE_UNVERIFIED' }); continue;
      }
      reviewPayload = { ...evidence, personal_truth_verified: personalTruthMode, observational_personal_theme_verified: observationalMode, ai_native_builder_story_verified: builderMode, channel_id: PERSONAL, channel_kind: 'linkedin_personal', identity_contract: CONTRACT, identity_gate_version: GATE, post_text: art.body, final_text_hash: clean(evidence.final_text_hash), final_copy_approved:art.generation_evidence?.final_copy_approved===true,editorial_policy_version:clean(art.generation_evidence?.editorial_policy_version) };
    } else if (row.channel === 'linkedin_company') {
      // Never rely on the legacy automatic final_copy_approved flag alone.
      // The independent pre-publish function rechecks this exact text and
      // historical published company stories before any provider side effect.
      reviewPayload = {
        channel: COMPANY, channel_kind:'linkedin_company',
        post_text:art.body,run_date:runDate,
        hook_type:clean(art.generation_evidence?.hook_type)||'Probleem',
        editorial_policy_version:clean(art.generation_evidence?.editorial_policy_version),
        final_copy_approved:art.generation_evidence?.final_copy_approved===true,
      };
    } else if (row.channel === 'instagram_company') {
      const proof = row.delivery_evidence?.instagram_media_proof || art.generation_evidence?.instagram_media_proof || {};
      reviewPayload = { ...proof, channel_id: INSTAGRAM, channel_kind: 'instagram_company', post_text: art.body, hook_type: clean(art.generation_evidence?.hook_type) || 'Probleem', mira_gate_passed: proof.mira_gate_passed === true, exact_final_media_proven: proof.exact_final_media_proven === true, final_media_sha256: clean(proof.final_media_sha256), final_asset_url: clean(proof.media_url), media_type: proof.media_type, media_source: proof.media_provider || proof.media_source };
    }
    if(row.channel==='instagram_company') {
      const captionEvidence=art.generation_evidence||{};
      const proof=captionEvidence.instagram_media_proof||{};
      const masterFaceOk=miraFaceProofValid(proof.instagram_visual||{},'reel');
      const sourceLed=captionEvidence.mira_source_led===true;
      const frozenLibrary=captionEvidence.mira_frozen_library_contract===MIRA_GROWTH_EXPERIMENT_CONTRACT;
      const [{data:dailyWinner,error:winnerError},{data:dailyLineage,error:lineageError}]=await Promise.all([
        db.from('powerhouse_instagram_daily_winners_v1').select('recommendation_id').eq('run_date',runDate).maybeSingle(),
        db.from('powerhouse_mira_problem_lineage_v1').select('run_date,winner_recommendation_id,source_evidence,state').eq('run_date',runDate).maybeSingle()
      ]);
      let independentResolved:any=null,independentMediaOk=false;
      if(frozenLibrary&&!sourceLed&&dailyWinner&&!winnerError&&!lineageError){
        const [{data:rec,error:recError},{data:mediaJob,error:mediaError}]=await Promise.all([
          db.from('powerhouse_content_recommendations').select('recommendation_id,status,evidence').eq('recommendation_id',dailyWinner.recommendation_id).maybeSingle(),
          db.from('powerhouse_instagram_media_jobs_v1').select('status,asset_manifest,proof_manifest,republish_forbidden').eq('tenant_id','canonical').eq('publication_date',runDate).eq('channel','instagram').maybeSingle()
        ]);
        if(!recError&&!mediaError&&rec&&mediaJob){
          independentResolved=resolveMiraFrozenWinner(runDate,{winner:{...dailyWinner,run_date:runDate},lineage:dailyLineage,recommendation:rec,job:mediaJob});
          const stored=mediaJob.proof_manifest||{};
          independentMediaOk=mediaJob.status==='PROOF_VERIFIED'&&mediaJob.republish_forbidden!==true
            &&stored.exact_final_media_proven===true&&miraFaceProofValid(stored.instagram_visual||{},'reel')
            &&stored.temporal_proof?.verified===true
            &&/^[a-f0-9]{64}$/.test(clean(stored.final_media_sha256))
            &&clean(stored.final_media_sha256)===clean(proof.final_media_sha256)
            &&clean(stored.media_url)===clean(proof.media_url)
            &&clean(stored.mira_winner_recommendation_id)===clean(dailyWinner.recommendation_id)
            &&clean(stored.mira_source_hash)===clean(captionEvidence.mira_source_hash)
            &&clean(stored.mira_business_problem_id)===clean(independentResolved?.problem?.id)
            &&clean(stored.mira_entrepreneur_scene)===clean(independentResolved?.problem?.scene)
            &&!!clean(stored.mira_generation_source?.openart_history_id)
            &&clean(stored.mira_generation_source?.openart_history_id)===clean(proof.mira_generation_source?.openart_history_id);
        }
      }
      const selected=sourceLed?null:frozenLibrary?independentResolved?.problem:selectMiraProblem(runDate);
      const verdict=validateResolvedMiraCaptionForDelivery(runDate,art.body,captionEvidence,independentResolved);
      const sourceConsistent=!winnerError&&!lineageError
        &&(!(sourceLed||frozenLibrary)||(!!dailyWinner&&!!dailyLineage
          &&clean(dailyWinner.recommendation_id)===clean(captionEvidence.mira_winner_recommendation_id)
          &&clean(dailyLineage.winner_recommendation_id)===clean(captionEvidence.mira_winner_recommendation_id)
          &&clean(dailyLineage.source_evidence?.source_hash)===clean(captionEvidence.mira_source_hash)
          &&dailyLineage.state==='WINNER_FROZEN'));
      const mediaMatches=sourceLed
        ? (proof.mira_source_led===true
          &&clean(proof.mira_winner_recommendation_id)===clean(captionEvidence.mira_winner_recommendation_id)
          &&clean(proof.mira_source_hash)===clean(captionEvidence.mira_source_hash)
          &&clean(proof.mira_entrepreneur_scene)===clean(captionEvidence.mira_entrepreneur_scene)
          &&clean(proof.media_url)===clean(captionEvidence.mira_source_asset_url)
          &&clean(proof.mira_generation_source?.openart_history_id)===clean(captionEvidence.mira_openart_history_id))
        : frozenLibrary ? (independentResolved?.kind==='approved_frozen_library_mapping'&&independentResolved.ok===true
           &&independentMediaOk&&clean(proof.mira_business_problem_id)===clean(selected?.id)
           &&clean(proof.mira_entrepreneur_scene)===clean(selected?.scene)
           &&clean(proof.mira_winner_recommendation_id)===clean(captionEvidence.mira_winner_recommendation_id)
           &&clean(proof.mira_source_hash)===clean(captionEvidence.mira_source_hash))
        : (clean(proof.mira_business_problem_id)===clean(selected?.id)
           &&clean(proof.mira_entrepreneur_scene)===clean(selected?.scene)
           &&!dailyWinner);
      const creativeHold=miraCreativeHoldRequired(runDate,independentResolved);
      const creativeHandoff=creativeHold?buildMiraDistinctCreativeHandoff(runDate,independentResolved):null;
      if(creativeHold||!verdict.ok||!mediaMatches||!masterFaceOk||!sourceConsistent){
        const error=creativeHold?'MIRA_DISTINCT_CREATIVE_PROOF_REQUIRED':!verdict.ok?(verdict as any).reason:!sourceConsistent?'MIRA_FROZEN_SOURCE_PUBLISHER_REJECTED':!masterFaceOk?'MIRA_CANONICAL_MASTER_FACE_NOT_VERIFIED':'MIRA_MEDIA_CAPTION_SCENE_MISMATCH';
        const ev={...(row.delivery_evidence||{}),mira_entrepreneur_caption_contract:clean(captionEvidence.caption_contract),canonical_problem_id:selected?.id||null,provider_truth_verified:false,error,republish_forbidden:false,...(creativeHold?{mira_distinct_creative_handoff:creativeHandoff}:{})};
        await db.from('powerhouse_channel_decisions').update({state:'blocked',delivery_evidence:ev,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
        await recordObligation(db,runDate,row.channel,'BLOCKED',null,ev,creativeHold?(creativeHandoff?.next_action||'Existing independent source-bound creative proof required.'):'Repair source-bound caption and matching exact-final Mira media before any provider call.',error);
        results.push({channel:row.channel,status:'blocked',reason:error});continue;
      }
    }
    // Temporary reviewer outages are not content/identity rejections. Keep the original
    // content_ready claim retryable; never call any provider without a complete PASS.
    const linkedinDocumentPlanned=['linkedin_personal','linkedin_company'].includes(row.channel)
      &&Object.hasOwn(art.generation_evidence||{},'linkedin_document_manifest');
    if((linkedinDocumentIntent||linkedinDocumentPlanned)
      &&(art.generation_evidence?.linkedin_image_preparation_intent||Object.hasOwn(art.generation_evidence||{},'linkedin_image_manifest'))){
      results.push({channel:row.channel,status:'blocked',reason:'LINKEDIN_EXCLUSIVE_MEDIA_REQUIRED',provider_create:false});continue;
    }
    if(linkedinDocumentIntent||linkedinDocumentPlanned){
      try{await readCurrentLinkedInDocumentPlan(db,art,runDate,textHash);}catch{
        results.push({channel:row.channel,status:'document_preparation_pending',reason:'LINKEDIN_DOCUMENT_CURRENT_SOURCE_APPROVAL_REQUIRED',provider_create:false});continue;
      }
    }
    const linkedinImagePlanned=(row.channel==='linkedin_personal'||row.channel==='linkedin_company')
      && Object.hasOwn(art.generation_evidence||{},'linkedin_image_manifest');
    if(linkedinImagePlanned&&row.channel==='linkedin_company'&&art.generation_evidence.linkedin_image_preparation_intent){
      try{
        const plan=await readCurrentCompanyImagePlan(db,art,runDate);
        const manifest=art.generation_evidence.linkedin_image_manifest;
        if(plan.media_sha256!==manifest?.final_media_sha256||plan.mime_type!==manifest?.mime_type)
          throw new Error('LINKEDIN_IMAGE_SOURCE_APPROVAL_CHANGED');
      }catch{
        results.push({channel:row.channel,status:'image_preparation_pending',reason:'LINKEDIN_IMAGE_CURRENT_SOURCE_APPROVAL_REQUIRED',provider_create:false});
        continue;
      }
    }
    if(linkedinImagePlanned) reviewPayload={...reviewPayload,channel:row.channel,run_date:runDate,linkedin_image_review_requested:true};
    if(linkedinDocumentPlanned) reviewPayload={...reviewPayload,channel:row.channel,run_date:runDate,linkedin_document_review_requested:true};
    let gate: any;
    try {
      if(linkedinImagePlanned||linkedinDocumentPlanned){
        gate = await review(url, reviewPayload, key);
        if(gate?.http===200 && ((linkedinImagePlanned&&gate.linkedin_image_review?.approved!==true)
          ||(linkedinDocumentPlanned&&gate.linkedin_document_review?.approved!==true))){
          gate={...gate,can_publish:false,violations:[{code:linkedinDocumentPlanned?'LINKEDIN_DOCUMENT_APPROVAL_RECEIPT_REQUIRED':'LINKEDIN_IMAGE_APPROVAL_RECEIPT_REQUIRED'}]};
        }
      }else{
        gate = await review(url, reviewPayload);
      }
    } catch (error) {
      gate = { http: 503, review_transport_error: error instanceof Error ? error.message : String(error) };
    }
    if (isTransientPrePublishReviewFailure(gate.http)) {
      const evidence = {
        ...(row.delivery_evidence || {}),
        pre_publish_gate: 'retry_pending',
        identity_gate_version: GATE,
        reviewed_text_hash: textHash,
        review_status: gate.http,
        review_transport_error: gate.review_transport_error || null,
        provider_truth_verified: false,
        provider_create_success: false,
        possible_provider_side_effect: false,
        republish_forbidden: false,
      };
      const { error: retryError } = await db.from('powerhouse_channel_decisions')
        .update({ state: 'content_ready', delivery_evidence: evidence, updated_at: new Date().toISOString() })
        .eq('run_date', runDate).eq('channel', row.channel).eq('state', 'content_ready');
      if (retryError) throw new Error('PRE_PUBLISH_REVIEW_RETRY_STATE_WRITE:' + retryError.message);
      await recordObligation(db, runDate, row.channel, 'BLOCKED', null, evidence,
        'Retry the original content with the independent reviewer on the next scheduled run; never publish without PASS.',
        'PRE_PUBLISH_REVIEW_TRANSIENT_UNAVAILABLE');
      results.push({ channel: row.channel, status: 'review_retry_pending', review_status: gate.http });
      continue;
    }
    if (gate.http !== 200 || gate.can_publish !== true || gate.identity_gate_decision !== 'PASS' || gate.final_text_hash !== textHash) {
      const evidence = { ...(row.delivery_evidence || {}), pre_publish_gate: 'blocked', identity_gate_version: GATE, reviewed_text_hash: textHash, violations: gate.violations || [], review_status: gate.http, provider_truth_verified: false };
      await db.from('powerhouse_channel_decisions').update({ state: 'blocked', delivery_evidence: evidence, updated_at: new Date().toISOString() }).eq('run_date', runDate).eq('channel', row.channel);
      await recordObligation(db, runDate, row.channel, 'BLOCKED', null, evidence, 'Repair canonical gate evidence before any dispatch.', 'PRE_PUBLISH_GATE_BLOCKED');
      results.push({ channel: row.channel, status: 'blocked', violations: gate.violations || [] }); continue;
    }
    if(pendingLinkedInDocument){
      let reason:string,copyRepairRecorded=false;
      try{reason=await prepareLinkedInDocumentHandoff(db,url,row,art,runDate,textHash);}catch(error){
        const code=clean((error as Error)?.message);
        reason=/^LINKEDIN_DOCUMENT_[A-Z0-9_]+$/.test(code)?code:'LINKEDIN_DOCUMENT_PREPARATION_UNAVAILABLE';
        if(isLinkedInDocumentCopyFailure(reason))
          copyRepairRecorded=await recordLinkedInDocumentCopyFailure(db,row,art,runDate,textHash,reason);
      }
      results.push({channel:row.channel,status:copyRepairRecorded?'blocked':'document_preparation_pending',reason,provider_create:false});continue;
    }
    if(pendingCompanyImage){
      let reason:string;
      try{
        reason=await prepareCompanyImageHandoff(db,url,row,art,runDate,textHash);
      }catch(error){
        const code=clean((error as Error)?.message);
        reason=/^LINKEDIN_IMAGE_[A-Z0-9_]+$/.test(code)?code:'LINKEDIN_IMAGE_PREPARATION_UNAVAILABLE';
      }
      results.push({channel:row.channel,status:'image_preparation_pending',reason,provider_create:false});
      continue;
    }
    // The same original independent final review returned exact PASS/HTTP 200
    // and confirmed the current SHA256 above. Old 422 evidence from a prior
    // rejected draft is historical, never the CURRENT approval status.
    // Preserve one bounded diagnostic without treating it as a live veto.
    const earlierReview=row.delivery_evidence||{};
    const priorRejectedReview=Number(earlierReview.review_status)===422
      &&Array.isArray(earlierReview.violations)&&earlierReview.violations.length>0
      ? {state:'SUPERSEDED_BY_EXACT_INDEPENDENT_REVIEW',review_status:422,
          reviewed_text_hash:clean(earlierReview.reviewed_text_hash)||null,
          violations:earlierReview.violations.slice(0,8),
          current_approved_text_hash:textHash}
      : null;
    const linkedinImage=linkedinImagePlanned
      ? approvedLinkedInImage(gate.linkedin_image_review,art.generation_evidence?.linkedin_image_manifest,textHash)
      : null;
    const linkedinDocument=linkedinDocumentPlanned
      ?approvedLinkedInDocument(gate.linkedin_document_review,art.generation_evidence?.linkedin_document_manifest,textHash):null;
    const gatePassedEvidence={
      // A replaced draft may have had another attachment. Clear it, or read-back looks for a file this post never had.
      ...(row.channel==='linkedin_personal'||row.channel==='linkedin_company'?NO_LINKEDIN_ATTACHMENT:{}),
      ...(linkedinImage?{linkedin_image_review:gate.linkedin_image_review,linkedin_expected_image_urn:linkedinImage.provider_image_urn}:{}),
      ...earlierReview,pre_publish_gate:'passed',identity_gate_version:GATE,
      ...(linkedinDocument?{linkedin_document_review:gate.linkedin_document_review,linkedin_expected_document_urn:linkedinDocument.provider_document_urn,linkedin_document_editorial_format:'carrousel'}:{}),
      final_text_hash:textHash,publication_authority_version:PUBLICATION_AUTHORITY,
      review_status:gate.http,reviewed_text_hash:textHash,violations:[],
      review_transport_error:null,independent_final_review_verified:true,
      independent_final_review_verified_at:new Date().toISOString(),
      ...(priorRejectedReview?{prior_rejected_review:priorRejectedReview}:{})
    };
    if(linkedinDocumentPlanned&&!linkedinDocument){
      results.push({channel:row.channel,status:'document_reviewed_awaiting_transport',reason:'LINKEDIN_DOCUMENT_APPROVAL_BINDING_UNVERIFIED',provider_create:false});continue;
    }
    if(linkedinImagePlanned&&!linkedinImage){
      // Retain the draft if exact approval evidence cannot be reproduced.
      // Keep the draft retryable and never consume a text-only capability for it.
      const evidence={...gatePassedEvidence,linkedin_image_review:null,
        linkedin_image_status:'IMAGE_APPROVAL_BINDING_UNVERIFIED'};
      const {error:imageReviewWriteError}=await db.from('powerhouse_channel_decisions')
        .update({delivery_evidence:evidence,updated_at:new Date().toISOString()})
        .eq('run_date',runDate).eq('channel',row.channel).eq('state','content_ready');
      if(imageReviewWriteError)throw new Error('LINKEDIN_IMAGE_REVIEW_WRITE:'+imageReviewWriteError.message);
      results.push({channel:row.channel,status:'image_reviewed_awaiting_transport'});
      continue;
    }
    if(prepareOnly){
      // An early independent review is PREPARATION, not an irrevocable approval.
      // Validate original LinkedIn auth without creating a post or claiming a lease.
      let authorization:'VERIFIED'|'RECHECK_AT_DUE'='RECHECK_AT_DUE';
      try{
        if(row.channel==='linkedin_personal') await preflightLinkedInComposio(db);
        if(row.channel==='linkedin_company'){
          const company=await preflightLinkedInCompanyComposio(db);
          if(company.organization_capability_verified!==true
            ||company.organization_write_scope_authorized!==true
            ||company.linkedin_company_admin_oauth_proven!==true)
            throw new Error('ORIGINAL_COMPANY_OAUTH_PREPARATION_UNVERIFIED');
        }
        if(row.channel==='linkedin_personal'||row.channel==='linkedin_company') authorization='VERIFIED';
      }catch(error){
        const why=clean((error as Error)?.message||error).slice(0,120);
        const risk={...gatePassedEvidence,first_time_right_preflight:{
          contract:'original-social-first-time-right-prepare-v1',status:'REPAIR_BEFORE_DUE',
          reason:'ORIGINAL_PROVIDER_AUTH_PREFLIGHT_FAILED',observed_at:new Date().toISOString(),
          text_sha256:textHash,provider_error_class:why
        }};
        const {error:writeError}=await db.from('powerhouse_channel_decisions')
          .update({delivery_evidence:risk,updated_at:new Date().toISOString()})
          .eq('run_date',runDate).eq('channel',row.channel).eq('state','content_ready');
        if(writeError)throw new Error('PREPARE_AUTH_RISK_WRITE_FAILED');
        results.push({channel:row.channel,status:'repair_before_due',
          reason:'ORIGINAL_PROVIDER_AUTH_PREFLIGHT_FAILED'});
        continue;
      }
      const prepared={...gatePassedEvidence,first_time_right_preflight:{
        contract:'original-social-first-time-right-prepare-v1',status:'READY_FOR_FINAL_RECHECK',
        text_sha256:textHash,observed_at:new Date().toISOString(),authorization,
        independent_editorial_review:true,provider_create:false,
        final_review_at_due_required:true
      }};
      const {error:prepareError}=await db.from('powerhouse_channel_decisions')
        .update({delivery_evidence:prepared,updated_at:new Date().toISOString()})
        .eq('run_date',runDate).eq('channel',row.channel).eq('state','content_ready');
      if(prepareError)throw new Error('PREPARE_REVIEW_WRITE_FAILED');
      results.push({channel:row.channel,status:'ready_for_final_recheck',
        contract:'original-social-first-time-right-prepare-v1',
        final_review_at_due_required:true,provider_create:false,
        text_sha256:textHash});
      continue;
    }
    await db.from('powerhouse_channel_decisions').update({delivery_evidence:gatePassedEvidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel).eq('state','content_ready');

    let instagramMetaConfig:MetaInstagramConfig|null=null;
    let instagramComposioApiKey:string|null=null;
    if(row.channel==='instagram_company'){
      instagramMetaConfig=await metaInstagramConfig(db);
      instagramComposioApiKey=await secret(db,'COMPOSIO_API_KEY');
      if(!instagramMetaConfig&&!instagramComposioApiKey&&bufferCircuit.active){
        const evidence={...gatePassedEvidence,provider:'meta',provider_config_ready:false,provider_truth_verified:false,error:'INSTAGRAM_TRANSPORT_DEFERRED',transport_contract:'instagram-meta-primary-composio-buffer-fallback-v1',buffer_retry_at:bufferCircuit.retry_at};
        await db.from('powerhouse_channel_decisions').update({state:'content_ready',delivery_evidence:evidence,updated_at:new Date().toISOString()})
          .eq('run_date',runDate).eq('channel',row.channel).eq('state','content_ready');
        await recordObligation(db,runDate,row.channel,'APPROVED',null,evidence,
          `Meta and Composio Instagram auth unavailable and Buffer cooldown open until ${bufferCircuit.retry_at}; reuse the same proven Mira Reel after reset.`,
          'INSTAGRAM_TRANSPORT_DEFERRED');
        results.push({channel:row.channel,status:'deferred_transport',retry_at:bufferCircuit.retry_at});
        continue;
      }
    }

    // External auth is a precondition, not a consumed publication attempt.
    // A revoked/expired LinkedIn token must leave the exact daily claim resumable.
    if(row.channel==='linkedin_personal'||row.channel==='linkedin_company'){
      try{
        const providerPreflight=row.channel==='linkedin_company' ? await preflightLinkedInCompanyComposio(db) : await preflightLinkedInComposio(db);
        const evidence={...gatePassedEvidence,...providerPreflight,provider_auth_required:false,republish_forbidden:false,buffer_dependency:false};
        row.delivery_evidence=evidence;
        await db.from('powerhouse_channel_decisions').update({state:'content_ready',delivery_evidence:evidence,updated_at:new Date().toISOString()})
          .eq('run_date',runDate).eq('channel',row.channel).eq('state','content_ready');
      }catch(error){
        const message=error instanceof Error?error.message:String(error);
        if(!isLinkedInAuthPreflightError(error))throw error;
        const evidence={...gatePassedEvidence,provider:'composio',provider_auth_preflight:'failed',provider_auth_required:true,provider_truth_verified:false,
          provider_auth_checked_at:new Date().toISOString(),error:'LINKEDIN_REAUTH_REQUIRED',provider_error:message,republish_forbidden:false,
          possible_provider_side_effect:false,buffer_dependency:false,transport_contract:'linkedin-composio-direct-v3-auth-preflight'};
        await db.from('powerhouse_channel_decisions').update({state:'content_ready',delivery_evidence:evidence,updated_at:new Date().toISOString()})
          .eq('run_date',runDate).eq('channel',row.channel).eq('state','content_ready');
        await recordObligation(db,runDate,row.channel,'APPROVED',null,evidence,
          'Re-authorize the canonical LinkedIn Composio account; then resume this exact daily claim. No publish capability or provider side-effect has been consumed.',
          'LINKEDIN_REAUTH_REQUIRED');
        results.push({channel:row.channel,status:'waiting_reauth',provider:'composio',resumable:true,error:'LINKEDIN_REAUTH_REQUIRED'});
        continue;
      }
    }

    // Provider-health preflight MUST happen before publication claim/capability/uniqueness reservation.
    // Composio metadata may say ACTIVE while the underlying LinkedIn OAuth token is revoked.
    if (row.channel === 'linkedin_personal' || row.channel === 'linkedin_company') {
      try {
        if(row.channel==='linkedin_company') await preflightLinkedInCompanyViaComposio(db); else await preflightLinkedInViaComposio(db);
      } catch (error) {
        const message=error instanceof Error?error.message:String(error);
        if (!isLinkedInAuthFailure(error)) throw error;
        const evidence={...gatePassedEvidence,provider:'composio',provider_preflight:false,provider_auth_resumable:true,error:message,transport_contract:'linkedin-composio-direct-v3',buffer_dependency:false,republish_forbidden:false};
        await db.from('powerhouse_channel_decisions').update({state:'content_ready',delivery_evidence:evidence,updated_at:new Date().toISOString()})
          .eq('run_date',runDate).eq('channel',row.channel).eq('state','content_ready');
        await recordObligation(db,runDate,row.channel,'APPROVED',null,evidence,'Reconnect LinkedIn OAuth. Resume this same canonical daily claim after a successful real provider preflight; do not create a replacement claim.',message);
        results.push({channel:row.channel,status:'waiting_auth',provider:'composio',resumable:true,error:message});
        continue;
      }
    }

    // Single-writer idempotency barrier: claim the canonical publication row atomically
    // before touching any external provider. Concurrent scheduler/manual runs may both
    // observe content_ready, but only one is allowed to transition it to dispatching.
    const { data: claimed, error: claimError } = await db.from('powerhouse_channel_decisions')
      .update({ state: 'dispatching', updated_at: new Date().toISOString() })
      .eq('run_date', runDate)
      .eq('channel', row.channel)
      .eq('decision', 'publish')
      .eq('state', 'content_ready')
      .select('channel')
      .maybeSingle();
    if (claimError) throw new Error(`PUBLICATION_CLAIM:${claimError.message}`);
    if (!claimed) {
      results.push({ channel: row.channel, status: 'skipped', reason: 'ALREADY_CLAIMED_OR_DELIVERED' });
      continue;
    }
    const mediaSha=row.channel==='instagram_company'?clean(art?.generation_evidence?.instagram_media_proof?.final_media_sha256):linkedinDocument?clean(linkedinDocument.final_media_sha256):clean(linkedinImage?.final_media_sha256);
    let capability:any;
    try{
      capability=await issuePublishCapability(db,runDate,row.channel,textHash,mediaSha);
      const authorityEvidence={...gatePassedEvidence,publication_authority:{capability_id:capability.capabilityId,policy_version:capability.policyVersion,issued:true,consumed:false}};
      await db.from('powerhouse_channel_decisions').update({delivery_evidence:authorityEvidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel).eq('state','dispatching');
    }catch(error){
      const message=error instanceof Error?error.message:String(error);
      const evidence={...gatePassedEvidence,error:message,publication_authority:{issued:false,policy_version:row.channel==='instagram_company'?PUBLICATION_AUTHORITY+'|'+INSTAGRAM_POLICY:PUBLICATION_AUTHORITY+'|'+GATE}};
      await db.from('powerhouse_channel_decisions').update({state:'blocked',delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
      await recordObligation(db,runDate,row.channel,'BLOCKED',null,evidence,'Repair central publication authority proof; external provider calls are forbidden without a capability.',message);
      results.push({channel:row.channel,status:'blocked',reason:message});continue;
    }

    let uniqueness:any;
    try{
      const storyFingerprint=await publicationStoryFingerprint(db,row,art);
      const uniquenessBody=row.channel==='linkedin_company'?canonicalPublicationStorySource(art.body):clean(art.body);
      if(row.channel==='linkedin_personal')await guardPersonalStory(db,runDate,uniquenessBody);
      uniqueness=await reserveGlobalUniquePublication(db,runDate,row.channel,uniquenessBody,storyFingerprint);
      const uniquenessEvidence={...gatePassedEvidence,global_uniqueness_gate:'passed',global_uniqueness_fingerprint:'powerhouse-global-post-story-uniqueness-v2',global_uniqueness:uniqueness,story_fingerprint:storyFingerprint,publication_authority:{capability_id:capability.capabilityId,policy_version:capability.policyVersion,issued:true,consumed:false}};
      await db.from('powerhouse_channel_decisions').update({delivery_evidence:uniquenessEvidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel).eq('state','dispatching');
    }catch(error){
      const message=error instanceof Error?error.message:String(error);
      const previousRejected=Array.isArray(gatePassedEvidence.rejected_recommendation_ids)
        ? gatePassedEvidence.rejected_recommendation_ids.map(clean).filter(Boolean):[];
      const refusedSource=clean(gatePassedEvidence.fallback_recommendation_id || art.generation_evidence?.recommendation_id);
      const rejectedRecommendationIds=[...new Set([...previousRejected,refusedSource].filter(Boolean))];
      const evidence={...gatePassedEvidence,error:message,global_uniqueness_gate:'blocked',global_uniqueness_fingerprint:'powerhouse-global-post-story-uniqueness-v2',provider_truth_verified:false,republish_forbidden:false,uniqueness_denied_pre_provider:true,
        rejected_recommendation_ids:rejectedRecommendationIds,provider_create_success:false,
        provider_publication_ack_verified:false,possible_provider_side_effect:false,
        publication_authority:{capability_id:capability.capabilityId,policy_version:capability.policyVersion,issued:true,consumed:false}};
      // Nothing reached the provider: release the unused lease so the next original draft is not refused as already claimed.
      const {error:releaseError}=await db.from('powerhouse_social_publish_capabilities_v1')
        .update({revoked_at:new Date().toISOString()}).eq('capability_id',capability.capabilityId).is('consumed_at',null).is('revoked_at',null);
      if(releaseError)console.warn('UNUSED_LEASE_RELEASE_FAILED',clean(releaseError.message).slice(0,120));
      await db.from('powerhouse_channel_decisions').update({state:'blocked',delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel).eq('state','dispatching');
      await recordObligation(db,runDate,row.channel,'BLOCKED',null,evidence,'Generate genuinely new content from a different angle/source. Never publish exact or near-duplicate historical content.',message);
      results.push({channel:row.channel,status:'blocked_duplicate',reason:message});
      continue;
    }

    if (row.channel === 'linkedin_personal') {
      try {
        // Independent last-metre freshness check: a source skipped or quarantined
        // between generation and dispatch must never acquire a provider side effect.
        const lastPersonalSource=await verifyCurrentPersonalStorySource(db,row,art,runDate);
        if(!lastPersonalSource.ok) {
          const blocked={...gatePassedEvidence,error:lastPersonalSource.code,
            violations:lastPersonalSource.violations||[],provider_create_success:false,
            possible_provider_side_effect:false,republish_forbidden:false,
            publication_authority:{capability_id:capability.capabilityId,policy_version:capability.policyVersion,issued:true,consumed:false}};
          await db.from('powerhouse_channel_decisions')
            .update({state:'blocked',delivery_evidence:blocked,updated_at:new Date().toISOString()})
            .eq('run_date',runDate).eq('channel',row.channel).eq('state','dispatching');
          await recordObligation(db,runDate,row.channel,'BLOCKED',null,blocked,
            'Original user-authored personal source was rejected or changed before provider dispatch. Recover with a different genuinely verified source; no provider post created.',
            lastPersonalSource.code);
          results.push({channel:row.channel,status:'blocked_source_revision',reason:lastPersonalSource.code});
          continue;
        }
        if(linkedinDocument)await readCurrentLinkedInDocumentPlan(db,art,runDate,textHash);
        await consumePublishCapability(db,capability,runDate,row.channel,textHash,mediaSha);
        const direct=await publishLinkedInPersonalViaComposio(db,art,{
          runDate,
          evidence:row.delivery_evidence?.identity_gate_evidence||art.generation_evidence?.identity_gate_evidence||{},
          review:gate,expectedTextHash:textHash,sourceVerified:lastPersonalSource.ok===true
        },linkedinImage,linkedinDocument);
        const exactReadbackVerified=direct.provider_truth_verified===true;
        const providerCreateProven=direct.provider_create_success===true&&/^urn:li:(ugcPost|share):[A-Za-z0-9_-]+$/.test(clean(direct.provider_post_id));
        if(!providerCreateProven)throw new Error('LINKEDIN_PERSONAL_PROVIDER_CREATE_NOT_PROVEN');
        const sourceEvidence=row.delivery_evidence?.identity_gate_evidence||art.generation_evidence?.identity_gate_evidence||{}; const evidence={...gatePassedEvidence,...direct,provider_publication_ack_verified:true,pre_publish_gate:'passed',final_text_hash:textHash,personal_truth_verified:sourceEvidence.personal_truth_verified===true,observational_personal_theme_verified:sourceEvidence.observational_personal_theme_verified===true,transport_contract:linkedinDocument?LINKEDIN_DOCUMENT_TRANSPORT:linkedinImage?LINKEDIN_IMAGE_TRANSPORT:'linkedin-composio-direct-v2',buffer_dependency:false,republish_forbidden:true,publication_authority:{capability_id:capability.capabilityId,policy_version:capability.policyVersion,issued:true,consumed:true}};
        // Provider accepted: remove stale preflight failure labels.
        for(const staleKey of ['error','provider_error','provider_auth_preflight','provider_auth_required']) delete evidence[staleKey];
        await db.from('powerhouse_channel_decisions').update({state:'published',delivery_ref:direct.provider_post_id,delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
        await db.from('powerhouse_content_artifacts').update({status:'published',updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
        await recordObligation(db,runDate,row.channel,'PUBLISHED',direct.provider_post_id,evidence,exactReadbackVerified?'Collect LinkedIn outcome metrics and feed learning loop.':'Collect outcome metrics; exact API readback is optional after provider create acknowledgement and must never trigger republish.',null);
        results.push({channel:row.channel,status:'published',post_id:direct.provider_post_id,provider:'composio',provider_create_success:true,provider_publication_ack_verified:true,provider_truth_verified:exactReadbackVerified,verification_pending:!exactReadbackVerified});
        continue;
      } catch(error) {
        const message=error instanceof Error?error.message:String(error);
        const evidence={...(row.delivery_evidence||{}),provider:'composio',provider_truth_verified:false,error:message,transport_contract:'linkedin-composio-direct-v2',buffer_dependency:false};
        await db.from('powerhouse_channel_decisions').update({state:'blocked',delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel).eq('state','dispatching');
        await recordObligation(db,runDate,row.channel,'BLOCKED',null,evidence,'Repair the direct LinkedIn connection/readback for this exact claim; do not fall back to Buffer or issue a replacement post.',message);
        results.push({channel:row.channel,status:'blocked_direct_linkedin',provider:'composio',error:message});
        continue;
      }
    }

    if (row.channel === 'linkedin_company') {
      try {
        if(linkedinDocument)await readCurrentLinkedInDocumentPlan(db,art,runDate,textHash);
        await consumePublishCapability(db,capability,runDate,row.channel,textHash,mediaSha);
        const direct=linkedinDocument
          ? await publishLinkedInCompanyViaComposio(db,art,null,linkedinDocument)
          : linkedinImage?await publishLinkedInCompanyViaComposio(db,art,linkedinImage):await publishLinkedInCompanyViaComposio(db,art);
        const exactReadbackVerified=direct.provider_truth_verified===true;
        const providerCreateProven=direct.provider_create_success===true&&/^urn:li:(ugcPost|share):[A-Za-z0-9_-]+$/.test(clean(direct.provider_post_id));
        if(!providerCreateProven)throw new Error('LINKEDIN_COMPANY_PROVIDER_CREATE_NOT_PROVEN');
        const evidence:any={...gatePassedEvidence,...direct,provider_publication_ack_verified:true,pre_publish_gate:'passed',final_text_hash:textHash,transport_contract:linkedinDocument?LINKEDIN_DOCUMENT_TRANSPORT:linkedinImage?LINKEDIN_IMAGE_TRANSPORT:'linkedin-composio-direct-v2',buffer_dependency:false,republish_forbidden:true,publication_authority:{capability_id:capability.capabilityId,policy_version:capability.policyVersion,issued:true,consumed:true}};
        for(const staleKey of ['error','provider_error','provider_auth_preflight','provider_auth_required']) delete evidence[staleKey];
        await db.from('powerhouse_channel_decisions').update({state:'published',delivery_ref:direct.provider_post_id,delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
        await db.from('powerhouse_content_artifacts').update({status:'published',updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
        const liveProven=exactReadbackVerified&&direct.linkedin_company_admin_oauth_proven===true&&direct.organization_write_scope_verified===true&&direct.company_oauth_fresh_verified===true;
        await recordObligation(db,runDate,row.channel,liveProven?'LIVE_PROVEN':'PUBLISHED',direct.provider_post_id,evidence,liveProven?'Collect LinkedIn company outcome metrics and feed learning loop.':'Provider write exists, but LIVE_PROVEN remains blocked until exact readback plus fresh organization-admin OAuth proof.',null);
        results.push({channel:row.channel,status:liveProven?'live_proven':'published',post_id:direct.provider_post_id,provider:'composio',provider_create_success:true,provider_publication_ack_verified:true,provider_truth_verified:exactReadbackVerified,linkedin_company_admin_oauth_proven:direct.linkedin_company_admin_oauth_proven===true,organization_write_scope_verified:direct.organization_write_scope_verified===true,company_oauth_fresh_verified:direct.company_oauth_fresh_verified===true,verification_pending:!liveProven});
        continue;
      } catch(error) {
        const message=error instanceof Error?error.message:String(error);
        if(isLinkedInAuthPreflightError(error)){
          const evidence={...jsonObject(row.delivery_evidence),provider:'composio',provider_auth_preflight:'failed',provider_auth_required:true,provider_truth_verified:false,provider_create_success:false,possible_provider_side_effect:false,error:message,transport_contract:'linkedin-composio-direct-v3-auth-resumable',buffer_dependency:false,republish_forbidden:false,publication_authority:{capability_id:capability.capabilityId,policy_version:capability.policyVersion,issued:true,consumed:true,provider_side_effect:false}};
          await db.from('powerhouse_channel_decisions').update({state:'content_ready',delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel).eq('state','dispatching');
          await recordObligation(db,runDate,row.channel,'APPROVED',null,evidence,'Repair fresh organization-admin OAuth and resume this exact daily claim. No provider side effect occurred; never create a replacement claim.','LINKEDIN_COMPANY_FRESH_ORG_OAUTH_REQUIRED');
          results.push({channel:row.channel,status:'waiting_auth',provider:'composio',resumable:true,provider_side_effect:false,error:message});
          continue;
        }
        const evidence={...jsonObject(row.delivery_evidence),provider:'composio',provider_truth_verified:false,error:message,transport_contract:'linkedin-composio-direct-v2',buffer_dependency:false,republish_forbidden:true};
        await db.from('powerhouse_channel_decisions').update({state:'blocked',delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel).eq('state','dispatching');
        await recordObligation(db,runDate,row.channel,'BLOCKED',null,evidence,'Reconcile this exact claim before any retry; do not fall back to Buffer or issue a replacement post.',message);
        results.push({channel:row.channel,status:'blocked_composio_linkedin_company',provider:'composio',error:message});
        continue;
      }
    }

    if (row.channel === 'instagram_company') {
      let publishRightTouched=false;
      try {
        const instagramContext=await canonicalInstagramComposioContext(db);
        publishRightTouched=true;
        await consumePublishCapability(db,capability,runDate,row.channel,textHash,mediaSha);
        const direct=await publishInstagramViaComposio(db,art,runDate,instagramContext);
        const evidence={...gatePassedEvidence,...direct,pre_publish_gate:'passed',final_text_hash:textHash,transport_contract:'instagram-composio-only-canonical-graph-id-v2',buffer_dependency:false,meta_direct_dependency:false,make_dependency:false,publication_authority:{capability_id:capability.capabilityId,policy_version:capability.policyVersion,issued:true,consumed:true}};
        await db.from('powerhouse_channel_decisions').update({state:'published',delivery_ref:direct.provider_post_id,delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
        await db.from('powerhouse_content_artifacts').update({status:'published',updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel);
        await recordObligation(db,runDate,row.channel,'PUBLISHED',direct.provider_post_id,evidence,'Collect Instagram outcome metrics and feed learning loop.',null);
        const socialIngest=await ingestDirectInstagramSocialPost(db,runDate,art,direct,textHash);
        results.push({channel:row.channel,status:'published',post_id:direct.provider_post_id,permalink:direct.permalink,provider:'composio',provider_truth_verified:true,instagram_username:INSTAGRAM_CANONICAL_USERNAME,social_ingest:socialIngest});
        continue;
      } catch(error) {
        const message=error instanceof Error?error.message:String(error);
        // Before the publish right is touched nothing was sent, so the same claim may continue.
        const authOrIdentity=!publishRightTouched||message.includes('AUTH_REQUIRED')||message.includes('CONNECTION_REQUIRED')||message.includes('CANONICAL_IDENTITY_REQUIRED')||message.includes('IDENTITY_UNREADABLE');
        const evidence={...(row.delivery_evidence||{}),provider:'composio',provider_truth_verified:false,error:message,transport_contract:'instagram-composio-only-canonical-graph-id-v2',buffer_dependency:false,meta_direct_dependency:false,make_dependency:false};
        await db.from('powerhouse_channel_decisions').update({state:authOrIdentity?'content_ready':'failed',delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel).eq('state','dispatching');
        await recordObligation(db,runDate,row.channel,authOrIdentity?'APPROVED':'FAILED',null,evidence,authOrIdentity?'Repair canonical Composio Instagram identity for @bedrijfsgeheugen.nl; reuse the same proven Reel. No Buffer or Meta-direct fallback.':'Diagnose Composio transport/readback for this exact claim; never create a replacement post.',message);
        results.push({channel:row.channel,status:authOrIdentity?'waiting_canonical_composio_identity':'failed',provider:'composio',error:message});
        continue;
      }
    }
    if (!bufferToken) {
      const evidence={...(row.delivery_evidence||{}),provider:'buffer',provider_truth_verified:false,error:'BUFFER_TOKEN_MISSING',buffer_dependency:true};
      await db.from('powerhouse_channel_decisions').update({state:'content_ready',delivery_evidence:evidence,updated_at:new Date().toISOString()}).eq('run_date',runDate).eq('channel',row.channel).eq('state','dispatching');
      await recordObligation(db,runDate,row.channel,'APPROVED',null,evidence,'Restore Buffer only for remaining fallback channels; personal LinkedIn is independent.','BUFFER_TOKEN_MISSING');
      results.push({channel:row.channel,status:'deferred_buffer_unavailable'});
      continue;
    }
    const input: Record<string,unknown> = { text: clean(art.body), channelId: channelIds[row.channel], schedulingType: 'automatic', mode: future ? 'customScheduled' : 'shareNow', ...(future ? { dueAt: due.toISOString() } : {}) };
    let created: any;
    try {
      await consumePublishCapability(db,capability,runDate,row.channel,textHash,mediaSha);
      created = await createPost(bufferToken, input);
    } catch (error) {
      if (error instanceof BufferHttpError && error.status === 429) {
        bufferCircuit = await openBufferCircuit(db,error.retryAfter,'create-post');
        const evidence={...(row.delivery_evidence||{}),provider:'buffer',buffer_rate_limited:true,buffer_retry_at:bufferCircuit.retry_at,
          buffer_retry_after_seconds:bufferCircuit.retry_after_seconds,provider_truth_verified:false,error:'BUFFER_RATE_LIMITED'};
        await db.from('powerhouse_channel_decisions')
          .update({ state: 'content_ready', delivery_evidence:evidence, updated_at: new Date().toISOString() })
          .eq('run_date', runDate).eq('channel', row.channel).eq('state', 'dispatching');
        await recordObligation(db,runDate,row.channel,'APPROVED',null,evidence,
          `Buffer rate limit open until ${bufferCircuit.retry_at}; canonical closed loop retries automatically after reset.`,'BUFFER_RATE_LIMITED');
        results.push({channel:row.channel,status:'deferred_rate_limit',retry_at:bufferCircuit.retry_at});
        continue;
      }
      throw error;
    }
    if (!created.post?.id) {
      const evidence = { ...(row.delivery_evidence || {}), provider: 'buffer', error: created.error || 'BUFFER_CREATE_FAILED', provider_truth_verified: false };
      await db.from('powerhouse_channel_decisions').update({ state: 'failed', delivery_evidence: evidence, updated_at: new Date().toISOString() }).eq('run_date', runDate).eq('channel', row.channel);
      await recordObligation(db, runDate, row.channel, 'FAILED', null, evidence, 'Retry only through canonical loop after provider preflight.', created.error || 'BUFFER_CREATE_FAILED'); results.push({ channel: row.channel, status: 'failed', error: created.error || 'BUFFER_CREATE_FAILED' }); continue;
    }
    const readback = await getPost(bufferToken, created.post.id);
    const readbackOk = !!readback && readback.id === created.post.id && readback.channelId === channelIds[row.channel] && clean(readback.text) === clean(art.body) && (!future || new Date(readback.dueAt).getTime() === due.getTime());
    if (!readbackOk) {
      const containment = await deletePost(bufferToken, created.post.id);
      const evidence = { ...(row.delivery_evidence || {}), provider: 'buffer', error: 'PROVIDER_READBACK_MISMATCH', provider_truth_verified: false, stale_delivery_ref: false, provider_readback: readback, containment };
      await db.from('powerhouse_channel_decisions').update({ state: 'blocked', delivery_ref: created.post.id, delivery_evidence: evidence, updated_at: new Date().toISOString() }).eq('run_date', runDate).eq('channel', row.channel);
      await recordObligation(db, runDate, row.channel, 'BLOCKED', created.post.id, evidence, 'Provider readback mismatch contained; inspect before retry.', 'PROVIDER_READBACK_MISMATCH'); results.push({ channel: row.channel, status: 'blocked_readback_mismatch', post_id: created.post.id, containment }); continue;
    }
    const providerStatus = clean(readback.status).toLowerCase();
    const evidence = { ...(row.delivery_evidence || {}), provider: 'buffer', provider_post_id: readback.id, provider_status: providerStatus, provider_due_at: readback.dueAt || null, provider_truth_verified: true, provider_truth_checked_at: new Date().toISOString(), stale_delivery_ref: false, pre_publish_gate: 'passed', final_text_hash: textHash, personal_truth_verified: row.channel === 'linkedin_personal' ? true : null };
    const decisionState = providerStatus === 'sent' ? 'published' : 'scheduled';
    await db.from('powerhouse_channel_decisions').update({ state: decisionState, delivery_ref: readback.id, delivery_evidence: evidence, updated_at: new Date().toISOString() }).eq('run_date', runDate).eq('channel', row.channel);
    await db.from('powerhouse_content_artifacts').update({ status: decisionState === 'published' ? 'published' : 'scheduled', updated_at: new Date().toISOString() }).eq('run_date', runDate).eq('channel', row.channel);
    await recordObligation(db, runDate, row.channel, providerStatus === 'sent' ? 'PUBLISHED' : 'DISPATCHED', readback.id, evidence, providerStatus === 'sent' ? 'Verify public/outcome proof, then measure and learn.' : 'Await provider send, then reconcile.', null);
    results.push({ channel: row.channel, status: providerStatus, post_id: readback.id, provider_truth_verified: true });
  }
  return json({ ok: true, runDate, containment_sweep, provider_reconciliation, historical_provider_readback, cockpit_autopilot, authority_recovery, results, buffer_circuit:bufferCircuit,
    // Preparation is not an external side effect and never constitutes provider proof.
    preparation_only:prepareOnly, provider_create:prepareOnly?false:null,
    provider_truth_verified:prepareOnly?false:true, publication_authority: PUBLICATION_AUTHORITY });
  } catch (error) {
    if (error instanceof BufferHttpError && error.status === 429) {
      return json({ ok: false, error: 'BUFFER_RATE_LIMITED', retryable: true, retry_after: error.retryAfter }, 429);
    }
    throw error;
  }
});
