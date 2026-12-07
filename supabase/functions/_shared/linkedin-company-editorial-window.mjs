const formatWindow = 'EDITORIAL_IMAGE_WINDOW';
const unverified = () => ({state:'SOURCE_UNAVAILABLE'});

// Keep the existing day decision as the serialization point for company
// copy experiments and format selection. This assigns no publication right.
export async function chooseCompanyEditorialWindow(sql,runDate,candidate) {
  return sql.begin(async tx=>{
    const [day]=await tx.unsafe(
      "select state,decision,public.powerhouse_jsonb_object_v1(learning_evidence)->'linkedin_image_format_window' as reserved,public.powerhouse_jsonb_object_v1(learning_evidence)->'linkedin_document_format_window' as document_reserved from public.powerhouse_channel_decisions where run_date=$1::date and channel='linkedin_company' for update",
      [runDate]
    );
    if(day?.state!=='decided'||day.decision!=='publish'||day.document_reserved)return unverified();
    const reservation=candidate?{source_id:candidate.source_id,media_sha256:candidate.media_sha256}:null;
    if(day.reserved) {
      return day.reserved.source_id===reservation?.source_id&&day.reserved.media_sha256===reservation?.media_sha256
        ?{state:formatWindow,assignment:reservation}:unverified();
    }
    if(!reservation) {
      const [legacy]=await tx.unsafe("select public.bg_social_lus_cyclus('linkedin_company',$1::date) as result",[runDate]);
      return legacy?.result||unverified();
    }
    const [evaluation]=await tx.unsafe('select public.bg_social_lus_beoordelen($1::date) as result',[runDate]);
    const [active]=await tx.unsafe(
      "select experiment_id,recipe->>'dimensie' as dimensie,recipe->>'waarde' as waarde,recipe->>'instructie' as instructie from public.social_experiments where tenant_id='bedrijfsgeheugen' and status='ACTIVE' and recipe->>'soort'='linkedin_lus' and recipe->>'kanaal'='linkedin_company' order by started_at desc,experiment_id limit 1",[]
    );
    if(active) {
      return {state:'EXPERIMENT_LOOPT',...active,beoordeeld:evaluation?.result};
    }
    await tx.unsafe(
      "update public.powerhouse_channel_decisions set learning_evidence=public.powerhouse_jsonb_object_v1(learning_evidence)||jsonb_build_object('linkedin_image_format_window',$2::jsonb) where run_date=$1::date and channel='linkedin_company' and state='decided' and decision='publish'",
      [runDate,JSON.stringify(reservation)]
    );
    return {state:formatWindow,assignment:reservation,beoordeeld:evaluation?.result};
  });
}


// A document is a single format change in the original day decision. It does
// not open a second copy experiment or grant a publication capability.
export async function chooseLinkedInDocumentEditorialWindow(sql,runDate,channel,candidate) {
  if(!['linkedin_personal','linkedin_company'].includes(channel)
    ||!candidate?.source_id||!/^[a-f0-9]{64}$/.test(candidate?.source_revision||''))return unverified();
  return sql.begin(async tx=>{
    const [day]=await tx.unsafe(
      "select state,decision,public.powerhouse_jsonb_object_v1(learning_evidence)->'linkedin_document_format_window' as reserved,public.powerhouse_jsonb_object_v1(learning_evidence)->'linkedin_image_format_window' as image_reserved from public.powerhouse_channel_decisions where run_date=$1::date and channel=$2 for update",
      [runDate,channel]
    );
    if(day?.state!=='decided'||day.decision!=='publish'||day.image_reserved)return unverified();
    const reservation={source_id:candidate.source_id,source_revision:candidate.source_revision,format:'carrousel'};
    if(day.reserved)return ['source_id','source_revision','format'].every(key=>day.reserved[key]===reservation[key])
      ?{state:'EDITORIAL_DOCUMENT_WINDOW',assignment:reservation}:unverified();
    const [evaluation]=await tx.unsafe('select public.bg_social_lus_beoordelen($1::date) as result',[runDate]);
    const [active]=await tx.unsafe(
      "select experiment_id,recipe->>'dimensie' as dimensie,recipe->>'waarde' as waarde,recipe->>'instructie' as instructie from public.social_experiments where tenant_id='bedrijfsgeheugen' and status='ACTIVE' and recipe->>'soort'='linkedin_lus' and recipe->>'kanaal'=$1 order by started_at desc,experiment_id limit 1",[channel]
    );
    if(active)return {state:'EXPERIMENT_LOOPT',...active,beoordeeld:evaluation?.result};
    await tx.unsafe(
      "update public.powerhouse_channel_decisions set learning_evidence=public.powerhouse_jsonb_object_v1(learning_evidence)||jsonb_build_object('linkedin_document_format_window',$3::jsonb) where run_date=$1::date and channel=$2 and state='decided' and decision='publish'",
      [runDate,channel,JSON.stringify(reservation)]
    );
    return {state:'EDITORIAL_DOCUMENT_WINDOW',assignment:reservation,beoordeeld:evaluation?.result};
  });
}


const documentCopyFailureCodes=new Set([
  'APPROVED_COPY_TOO_SHORT','OPENING_PARAGRAPH_TOO_LONG','CLOSING_PARAGRAPH_TOO_LONG',
  'THOUGHT_TOO_LONG','SENTENCE_TOO_LONG','UNSUPPORTED_APPROVED_GLYPH','GLYPH_TOO_WIDE','APPROVED_COPY_PAGE_LIMIT'
].map(code=>'LINKEDIN_DOCUMENT_'+code));
export const isLinkedInDocumentCopyFailure=code=>documentCopyFailureCodes.has(code);
export const linkedInDocumentRepairHasProviderEffect=(evidence={})=>
  evidence?.republish_forbidden===true||evidence?.possible_provider_side_effect===true
  ||evidence?.provider_create_success===true||evidence?.provider_truth_verified===true
  ||evidence?.provider_publication_ack_verified===true||evidence?.terminal_provider_side_effect===true
  ||evidence?.publication_authority?.consumed===true||!!evidence?.provider_post_id;

// A renderer failure is a private request to the original editor, never a new
// publication right. Only actual copy/layout failures qualify for one revision.
export function linkedInDocumentCopyRepairRequest({runDate,channel,plan,textHash,code,previous=null,at}){
  if(!['linkedin_personal','linkedin_company'].includes(channel)||!/^\d{4}-\d{2}-\d{2}$/.test(runDate||'')
    ||!isLinkedInDocumentCopyFailure(code)||plan?.run_date!==runDate||plan?.channel!==channel
    ||plan.final_text_hash!==textHash||!plan.source_id||!/^[a-f0-9]{64}$/.test(plan.source_revision||'')
    ||!/^[a-f0-9]{64}$/.test(textHash||''))return null;
  if(previous&&(previous.contract!=='LINKEDIN-DOCUMENT-COPY-REPAIR-v1'
    ||previous.run_date!==runDate||previous.channel!==channel
    ||previous.source_id!==plan.source_id||previous.source_revision!==plan.source_revision))return null;
  const attempts=previous?Number(previous.attempts):0;
  if(!Number.isInteger(attempts)||attempts<0||attempts>1)return null;
  const old=previous?{...previous}:null;if(old)delete old.history;
  return {contract:'LINKEDIN-DOCUMENT-COPY-REPAIR-v1',owner:'powerhouse-content-orchestrator',
    run_date:runDate,channel,source_id:plan.source_id,source_revision:plan.source_revision,
    rejected_text_hash:textHash,failure_code:code,attempts,status:attempts===0?'REQUESTED':'EXHAUSTED',
    requested_at:at,provider_create:false,independent_text_and_pdf_review_required:true,
    history:previous?[...(previous.history||[]),old]:[]};
}

async function documentCopyRepairState(tx,runDate,channel,{digest,verifySource},expectedState,expectedStatus){
  const [day]=await tx.unsafe("select channel,priority,rationale,state,decision,delivery_ref,updated_at,public.powerhouse_jsonb_object_v1(delivery_evidence) as delivery_evidence from public.powerhouse_channel_decisions where run_date=$1::date and channel=$2 for update",[runDate,channel]);
  const repair=day?.delivery_evidence?.linkedin_document_editorial_repair;
  if(day?.state!==expectedState||day.decision!=='publish'||day.delivery_ref
    ||repair?.contract!=='LINKEDIN-DOCUMENT-COPY-REPAIR-v1'||repair.status!==expectedStatus
    ||repair.run_date!==runDate||repair.channel!==channel||!isLinkedInDocumentCopyFailure(repair.failure_code)
    ||linkedInDocumentRepairHasProviderEffect(day.delivery_evidence))return null;
  const capabilities=await tx.unsafe("select consumed_at,revoked_at from public.powerhouse_social_publish_capabilities_v1 where run_date=$1::date and channel=$2 and (consumed_at is not null or revoked_at is null) for update",[runDate,channel]);
  if(capabilities.length)return null;
  const [obligation]=await tx.unsafe("select status,external_id,public.powerhouse_jsonb_object_v1(evidence) as evidence from public.content_publication_obligations where tenant_id='canonical' and publication_date=$1::date and channel=$2 for update",[runDate,channel]);
  if(obligation?.external_id||['DISPATCHED','PUBLISHED','LIVE_PROVEN','MEASURED','LEARNED'].includes(obligation?.status)
    ||linkedInDocumentRepairHasProviderEffect(obligation?.evidence))return null;
  const [artifact]=await tx.unsafe("select status,body,updated_at,public.powerhouse_jsonb_object_v1(generation_evidence) as generation_evidence from public.powerhouse_content_artifacts where run_date=$1::date and channel=$2 for update",[runDate,channel]);
  const ge=artifact?.generation_evidence||{},plan=ge.linkedin_document_preparation_intent,strategy=ge.original_editorial_strategy;
  if(artifact?.status!=='content_ready'||ge.final_copy_approved!==true
    ||['linkedin_document_manifest','linkedin_image_manifest','linkedin_image_preparation_intent'].some(key=>Object.hasOwn(ge,key))
    ||day.delivery_evidence.linkedin_document_upload_checkpoint||day.delivery_evidence.linkedin_document_upload_receipt
    ||plan?.contract!=='LINKEDIN-APPROVED-COPY-DOCUMENT-INTENT-v1'
    ||plan.run_date!==runDate||plan.channel!==channel||plan.source_id!==repair.source_id
    ||plan.source_revision!==repair.source_revision||plan.final_text_hash!==repair.rejected_text_hash
    ||strategy?.contract!=='ORIGINAL_LINKEDIN_EDITORIAL_DECISION-v1'||strategy.sourceId!==repair.source_id
    ||strategy.sourceRevision!==repair.source_revision||strategy.runDate!==runDate||strategy.channel!==channel
    ||strategy.selection?.format!=='carrousel'||strategy.draft_body_sha256!==repair.rejected_text_hash
    ||await digest(String(artifact.body||'').trim())!==repair.rejected_text_hash)return null;
  const [source]=await tx.unsafe("select recommendation_id,run_date::text as run_date,target_channel,status,reason,public.powerhouse_jsonb_object_v1(evidence) as evidence from public.powerhouse_content_recommendations where recommendation_id=$1::uuid for share",[repair.source_id]);
  if(!source||source.run_date!==runDate||source.target_channel!==channel||!['suggested','accepted'].includes(source.status)
    ||!verifySource(source)||await digest(JSON.stringify({id:source.recommendation_id,reason:source.reason||null,evidence:source.evidence||null}))!==repair.source_revision)return null;
  return {day,artifact,repair,source};
}

// Only the invocation receiving this claim may run the normal editor. Other
// ticks see CLAIMED and cannot start another revision of the same failed copy.
export async function claimLinkedInDocumentCopyRepair(sql,runDate,channel,checks){
  if(!['linkedin_personal','linkedin_company'].includes(channel))return {claimed:false};
  return sql.begin(async tx=>{
    const current=await documentCopyRepairState(tx,runDate,channel,checks,'decided','REQUESTED');
    if(!current||current.repair.attempts!==0)return {claimed:false};
    const {day,artifact,repair}=current;
    const claim={...repair,status:'CLAIMED',attempts:1,claim_token:crypto.randomUUID(),claimed_at:new Date().toISOString()};
    const evidence={...day.delivery_evidence,linkedin_document_editorial_repair:claim,
      fallback_recommendation_id:repair.source_id,
      ...(channel==='linkedin_personal'?{personal_source_recommendation_id:repair.source_id}:{}),
      generation_retry_after:null};
    const changed=await tx.unsafe("update public.powerhouse_channel_decisions set state='decided',delivery_evidence=$3::jsonb,updated_at=now() where run_date=$1::date and channel=$2 and state='decided' and decision='publish' and delivery_ref is null and updated_at=$4::timestamptz returning channel",[runDate,channel,JSON.stringify(evidence),day.updated_at]);
    if(!changed.length)return {claimed:false};
    return {claimed:true,claim,rejected_body:artifact.body,row:{channel,priority:day.priority,rationale:day.rationale,delivery_evidence:evidence}};
  });
}

export async function persistLinkedInDocumentCopyRepair(sql,runDate,channel,repairResult,artifactPayload,decisionPayload,checks){
  return sql.begin(async tx=>{
    const current=await documentCopyRepairState(tx,runDate,channel,checks,'decided','CLAIMED');
    if(!current||current.repair.attempts!==1||current.repair.claim_token!==repairResult?.claim?.claim_token)
      throw new Error('LINKEDIN_DOCUMENT_COPY_REPAIR_CAS_OR_SOURCE_LOST');
    const textHash=await checks.digest(String(artifactPayload.body||'').trim());
    if(textHash===current.repair.rejected_text_hash)throw new Error('LINKEDIN_DOCUMENT_COPY_REPAIR_UNCHANGED');
    const plan=artifactPayload.generation_evidence?.linkedin_document_preparation_intent;
    if(plan?.source_id!==current.repair.source_id||plan.source_revision!==current.repair.source_revision
      ||plan.final_text_hash!==textHash||plan.run_date!==runDate||plan.channel!==channel)
      throw new Error('LINKEDIN_DOCUMENT_COPY_REPAIR_NEW_BINDING_REQUIRED');
    const nextRepair={...current.repair,status:'REVISED_PENDING_REVIEW',revised_text_hash:textHash,revised_at:new Date().toISOString()};
    const evidence={...current.day.delivery_evidence,...decisionPayload.delivery_evidence,
      linkedin_document_editorial_repair:nextRepair,error:null,pre_publish_gate:'blocked',reviewed_text_hash:null};
    const updated=await tx.unsafe("update public.powerhouse_content_artifacts set artifact_type=$3,title=$4,body=$5,cta=$6,content_brief=$7,generation_evidence=$8::jsonb,status='content_ready',updated_at=now() where run_date=$1::date and channel=$2 and status='content_ready' and updated_at=$9::timestamptz returning channel",[runDate,channel,artifactPayload.artifact_type,artifactPayload.title,artifactPayload.body,artifactPayload.cta,artifactPayload.content_brief,JSON.stringify(artifactPayload.generation_evidence),current.artifact.updated_at]);
    if(!updated.length)throw new Error('LINKEDIN_DOCUMENT_COPY_REPAIR_ARTIFACT_CAS_LOST');
    const changed=await tx.unsafe("update public.powerhouse_channel_decisions set state='content_ready',delivery_evidence=$3::jsonb,updated_at=now() where run_date=$1::date and channel=$2 and state='decided' and delivery_ref is null and updated_at=$4::timestamptz returning channel",[runDate,channel,JSON.stringify(evidence),current.day.updated_at]);
    if(!changed.length)throw new Error('LINKEDIN_DOCUMENT_COPY_REPAIR_DECISION_CAS_LOST');
    return {revised:true,independent_review_required:true};
  });
}

export async function failLinkedInDocumentCopyRepair(sql,runDate,channel,repairResult,message){
  return sql.begin(async tx=>{
    const [day]=await tx.unsafe("select state,delivery_ref,updated_at,public.powerhouse_jsonb_object_v1(delivery_evidence) as delivery_evidence from public.powerhouse_channel_decisions where run_date=$1::date and channel=$2 for update",[runDate,channel]);
    const repair=day?.delivery_evidence?.linkedin_document_editorial_repair;
    if(day?.state!=='decided'||day.delivery_ref||repair?.status!=='CLAIMED'
      ||repair.claim_token!==repairResult?.claim?.claim_token||linkedInDocumentRepairHasProviderEffect(day.delivery_evidence))return false;
    const capabilities=await tx.unsafe("select consumed_at,revoked_at from public.powerhouse_social_publish_capabilities_v1 where run_date=$1::date and channel=$2 and (consumed_at is not null or revoked_at is null) for update",[runDate,channel]);
    if(capabilities.length)return false;
    const evidence={...day.delivery_evidence,error:'LINKEDIN_DOCUMENT_COPY_REPAIR_EXHAUSTED',
      linkedin_document_editorial_repair:{...repair,status:'EXHAUSTED',last_error:String(message).slice(0,240),failed_at:new Date().toISOString()}};
    const changed=await tx.unsafe("update public.powerhouse_channel_decisions set state='blocked',delivery_evidence=$3::jsonb,updated_at=now() where run_date=$1::date and channel=$2 and state='decided' and delivery_ref is null and updated_at=$4::timestamptz returning channel",[runDate,channel,JSON.stringify(evidence),day.updated_at]);
    return changed.length===1;
  });
}
