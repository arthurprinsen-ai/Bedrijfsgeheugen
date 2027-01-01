import {MIRA_IDENTITY_MIN_CONFIDENCE,MIRA_TEMPORAL_MIN_CONFIDENCE} from '../_shared/mira-canonical-face.mjs';
// A read-only readiness check cannot revoke a producer's claim or overwrite a
// newer verifier/worker result. A stale snapshot must be reread, never replayed.
const sameValue = (a,b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
export async function writeMediaPreflight(db,job,row){
  if(['CLAIMED','GENERATING'].includes(String(job?.status||''))||
     job?.asset_manifest?.automatic_generation_budget_exhausted===true){
    return {kind:'preserved',status:job.status};
  }
  // A rejected exact OpenArt history is an evidence-bearing state, not an
  // empty producer slot. Plain preflight MUST NOT demote or clear it even
  // when no acceptable asset_url exists. Only an independently NEW submitted
  // and verified candidate may clear the rejection via submit_asset.
  if(job?.status==='WAITING_PROOF'&&proofReject(job?.last_error)){
    return {kind:'preserved',status:'WAITING_PROOF'};
  }
  // Repeated readiness polls with identical business state must not write or
  // increment attempts. Compare all material fields, excluding updated_at.
  if (job?.id
    && job.status === row.status
    && job.post_type === row.post_type
    && job.required_provider === row.required_provider
    && job.selected_provider === row.selected_provider
    && job.provider_connection_state === row.provider_connection_state
    && job.last_error === row.last_error
    && job.next_action === row.next_action
    && job.republish_forbidden === row.republish_forbidden
    && job.attempts === row.attempts
    && sameValue(job.asset_manifest,row.asset_manifest)
    && sameValue(job.proof_manifest,row.proof_manifest)) {
    return {kind:'preserved',status:job.status};
  }
  if(job?.id&&!job.updated_at)return {kind:'stale'};
  const table=db.from('powerhouse_instagram_media_jobs_v1');
  const query=job?.id
    ?table.update(row).eq('id',job.id).eq('updated_at',job.updated_at)
    :table.insert(row);
  const {data,error}=await query.select('id').maybeSingle();
  if(error?.code==='23505'||(!error&&!data))return {kind:'stale'};
  if(error)return {kind:'failed',code:String(error.code||'MEDIA_PREFLIGHT_WRITE_FAILED')};
  return {kind:'applied'};
}


// A readiness poll is not evidence that an explicit video-frame rejection was
// repaired. Preserve its precise error and next action until NEW proof succeeds.
const proofReject = error => /(?:VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH|MIRA_VIDEO_FRAME_CANONICAL_FACE_MISMATCH|MIRA_VISIBLE_IDENTITY_PROOF_REQUIRED|MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED|MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH)/.test(String(error||''));
export function retainMediaProofFailure(job,ob,row){
  if(row.status!=='WAITING_PROOF'||!row.asset_manifest?.asset_url)return row;
  const reason=[job?.last_error,ob?.last_error].find(proofReject);
  if(!reason)return row;
  const nextAction=proofReject(job?.last_error)
    ? String(job?.next_action||row.next_action)
    : String(ob?.next_action||row.next_action);
  return {...row,last_error:reason,next_action:nextAction};
}

// Writes only to the SAME canonical job and obligation with CAS/version guards;
// never rewrites the selected asset, silently retries a rejected hash or promotes
// an unverified video. The full frame/hash verdict stays in canonical evidence.
/** @param {any} db @param {any} args */
export async function recordMediaProofRejection(db,args){
  const {job,ob,code,position,historyId,confidence,width,height,allowGeneratingExactHistory=false,assetUrl=''}=args;
  const approvedGenerating=allowGeneratingExactHistory===true
    &&job?.status==='GENERATING'
    &&String(job?.asset_manifest?.openart_history_id||'')===String(historyId||'')
    &&String(job?.asset_manifest?.openart_project_id||'')
    &&String(assetUrl||'').startsWith('https://cdn.openart.ai/')
    &&String(assetUrl||'').endsWith('.mp4')
    &&!job?.asset_manifest?.asset_url;
  if(!['VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH','MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED','MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH'].includes(code)||!job?.id||
     (!approvedGenerating&&job.status!=='WAITING_PROOF')||!job.updated_at||ob?.external_id)
    return {kind:'ignored'};
  const temporal=code==='MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED';
  const nativeMismatch=code==='MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH';
  const pos=temporal?'temporal':nativeMismatch?'native':String(position||'unknown').slice(0,16).replace(/[^a-z]/gi,'');
  const measuredWidth=Number(width),measuredHeight=Number(height);
  if(nativeMismatch&&(!Number.isInteger(measuredWidth)||!Number.isInteger(measuredHeight)||
     measuredWidth<=0||measuredHeight<=0||(measuredWidth===1080&&measuredHeight===1920)))return {kind:'ignored'};
  const hist=String(historyId||'unknown').slice(0,60).replace(/[^a-z0-9]/gi,'');
  const score=Number(confidence);
  const admissibleScore=Number.isFinite(score)&&score>=0&&score<=1;
  // Never turn a failed/timeout verifier transport into a fake quality verdict.
  if(temporal&&(confidence===null||confidence===undefined||confidence===''||!admissibleScore))return {kind:'ignored'};
  const face=admissibleScore?score.toFixed(3):'unknown';
  const last_error=nativeMismatch
    ? 'MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH:'+measuredWidth+'x'+measuredHeight+':openart='+hist
    :temporal
      ? 'MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED:confidence='+face+':openart='+hist
      : 'VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH:'+pos+':face='+face+':openart='+hist;
  const next_action=nativeMismatch
    ? 'Actual original MP4 video stream is not native 1080x1920. Reject this exact history before AI image analysis; producer must create truly native portrait OpenArt output, not pad/crop images or misstate source resolution. Preserve original Mira and frozen winner.'
    :temporal
      ? 'Independent temporal continuity verdict failed; reject this exact OpenArt history and keep original frozen winner. Produce a genuinely different rights-cleared candidate with more natural continuous motion, then repeat all frame, temporal and publisher checks. No resend, override or threshold change.'
      : 'Exact Mira video failed canonical face verification. Retain rejection evidence; create or select a genuinely different licensed OpenArt candidate, then verify all three frames at >=0.80 before canonical publishing. No duplicate dispatch.';
  const updated_at=new Date().toISOString();
  // A completed exact-history provider result may arrive while the original
  // producer claim still says GENERATING. Convert only that CAS-matched job
  // to a rejected-proof state; never mark media approved or publish it.
  const patch=approvedGenerating
    ?{status:'WAITING_PROOF',last_error,next_action,updated_at,
      asset_manifest:{...job.asset_manifest,
        rejected_asset_url:String(assetUrl),
        rejected_openart_history_id:String(historyId),
        producer_receipt:'OPENART_COMPLETED_MEDIA_REJECTED'}}
    :{last_error,next_action,updated_at};
  const write=await db.from('powerhouse_instagram_media_jobs_v1')
    .update(patch)
    .eq('id',job.id).eq('status',job.status).eq('updated_at',job.updated_at)
    .select('id').maybeSingle();
  if(write.error)return {kind:'failed',code:String(write.error.code||'MEDIA_PROOF_DIAGNOSTIC_WRITE_FAILED')};
  if(!write.data)return {kind:'stale'};
  // Obligation is a read-model diagnostic, NOT permission to publish.
  if(['BLOCKED','FAILED','PLANNED','APPROVED'].includes(ob?.status)&&ob?.updated_at){
    const other=await db.from('content_publication_obligations')
      .update({last_error,next_action,updated_at})
      .eq('tenant_id','canonical').eq('publication_date',job.publication_date)
      .eq('channel','instagram').eq('updated_at',ob.updated_at)
      .eq('status',ob.status).is('external_id',null);
    if(other.error)return {kind:'partial',code:String(other.error.code||'OBLIGATION_DIAGNOSTIC_WRITE_FAILED')};
  }
  // Preserve every genuinely new rejected OpenArt generation in the ONE canonical
  // Brain failure register. The occurrence key is stable across retries and chats;
  // repeated observations cannot inflate the incident count.
  const history=String(historyId||'').trim();
  if(history){
    const occurrence='router:openart:'+history+':instagram:'+job.publication_date+':'+pos;
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(occurrence)));
    const payloadSha256=Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
    try {
      const {error:brainError}=await db.rpc('brain_observe_failure',{
        p_occurrence_id:occurrence,
        p_fingerprint:nativeMismatch
          ? 'powerhouse|instagram-mira|native-video-dimensions-before-vision|20261025-v1'
          : temporal
            ? 'powerhouse|instagram-mira|temporal-continuity-below-090|20261025-v1'
            : 'powerhouse|instagram-mira|video-frame-identity-below-094|20261022-v1',
        p_payload_sha256:payloadSha256,
        p_evidence:{
          source:'powerhouse-instagram-media-router',publication_date:String(job.publication_date),
          provider:'openart',openart_history_id:history,frame_position:pos,
          ...(nativeMismatch
            ? {native_video_width:measuredWidth,native_video_height:measuredHeight,required_width:1080,required_height:1920}
            : temporal
              ? {temporal_confidence:score,minimum_required_temporal_confidence:MIRA_TEMPORAL_MIN_CONFIDENCE}
              : {face_identity_confidence:admissibleScore?score:null,minimum_required_face_confidence:MIRA_IDENTITY_MIN_CONFIDENCE}),
          outcome:code,
          media_job_id:String(job.id),publication_verified:false,
          regression_ref:'tests/brain-mira-preflight-verifier-rejection-retention.test.mjs'
        }
      });
      if(brainError)return {kind:'partial',code:'BRAIN_FAILURE_REGISTRY_WRITE_FAILED',last_error};
    }catch{
      return {kind:'partial',code:'BRAIN_FAILURE_REGISTRY_WRITE_FAILED',last_error};
    }
  }
  return {kind:'applied',last_error};
}

/**
 * Owner decision 28 Dec 2026: a rejection recorded under the old 0.90 bar whose score
 * meets the current floor may be VERIFIED AGAIN. This never approves: every check runs
 * anew, and a rejection recorded under the current floor stays permanent.
 */
export function rejectedOnlyByOldScoreBar(evidence){
  const temporal=evidence?.outcome==='MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED';
  if(!temporal&&evidence?.outcome!=='VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH')return false;
  const score=temporal?evidence.temporal_confidence:evidence.face_identity_confidence;
  const bar=temporal?evidence.minimum_required_temporal_confidence:evidence.minimum_required_face_confidence;
  const floor=temporal?MIRA_TEMPORAL_MIN_CONFIDENCE:MIRA_IDENTITY_MIN_CONFIDENCE;
  return typeof score==='number'&&typeof bar==='number'&&bar>floor&&score>=floor&&score<bar;
}

/**
 * Canonical Brain rejects are permanent for exact OpenArt provider history.
 * A media candidate rejected on Monday cannot be quietly retried on Tuesday,
 * nor can alternating two rejected histories reset the verifier. Read-only.
 */
export async function checkHistoricalMiraHistoryRejection(db,historyId){
  const hist=String(historyId??'').trim();
  if(!/^[A-Za-z0-9]{8,64}$/.test(hist))
    return {kind:'invalid'};
  const prefix='router:openart:'+hist+':instagram:';
  try {
    const {data,error}=await db.from('brain_failure_occurrences')
      .select('occurrence_id,evidence').like('occurrence_id',prefix+'%').limit(20);
    if(error)return {kind:'unavailable'};
    if(!Array.isArray(data))return {kind:'unavailable'};
    const final=data.filter(x=>!rejectedOnlyByOldScoreBar(x?.evidence));
    return final.length>0?{kind:'rejected',historyId:hist}:{kind:'clear',historyId:hist};
  }catch{return {kind:'unavailable'};}
}


/**
 * A previously recorded independent Mira rejection is final for that exact
 * OpenArt history. If a media job is still GENERATING, recover the SAME
 * original job from ONE BRAIN evidence without downloading/verifying/charging
 * the rejected bytes a second time. Read-only preflight polls are idempotent.
 */
export async function reconcileHistoricalRejectedGeneratingJob(db,{job,ob}={}){
  const hist=String(job?.asset_manifest?.openart_history_id||'').trim();
  // A legacy preflight may have demoted WAITING_PROOF back to WAITING_ASSET
  // and erased last_error after an independently rejected OpenArt history.
  // Recover ONLY this same original non-materialized history from ONE BRAIN.
  const eligible=['GENERATING','WAITING_ASSET','WAITING_PROVIDER_CONNECTION'].includes(String(job?.status||''));
  const hasNewAsset=!!String(job?.asset_manifest?.asset_url||job?.asset_manifest?.assetUrl||'').trim();
  if(!eligible||hasNewAsset||!job?.id||!job?.updated_at||
     !/^[A-Za-z0-9]{8,64}$/.test(hist)||ob?.external_id||
     ob?.live_proven_at)return {kind:'ignored'};
  const {data,error}=await db.from('brain_failure_occurrences')
    .select('occurrence_id,fingerprint,evidence')
    .like('occurrence_id','router:openart:'+hist+':instagram:%')
    .limit(10);
  if(error||!Array.isArray(data))return {kind:'unavailable'};
  const known={
    'powerhouse|instagram-mira|video-frame-identity-below-094|20261022-v1':'VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH',
    'powerhouse|instagram-mira|temporal-continuity-below-090|20261025-v1':'MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED',
    'powerhouse|instagram-mira|native-video-dimensions-before-vision|20261025-v1':'MIRA_NATIVE_VIDEO_DIMENSIONS_MISMATCH'
  };
  const matched=data.find(x=>known[x?.fingerprint]&&x?.evidence?.openart_history_id===hist);
  if(!matched)return {kind:'clear'};
  const code=known[matched.fingerprint];
  const raw=code==='VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH'
    ?Number(matched.evidence?.face_identity_confidence)
    :code==='MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED'
      ?Number(matched.evidence?.temporal_confidence):null;
  const score=raw!==null&&Number.isFinite(raw)&&raw>=0&&raw<=1?raw.toFixed(3):'unknown';
  // Keep EXACT established producer recovery format including trailing
  // ':openart=history' so the original preventive_recovery contract can parse
  // this rejection and select a genuinely different budget-bound candidate.
  const position=String(matched.evidence?.frame_position||'start').replace(/[^a-z]/gi,'').slice(0,16)||'start';
  const errorCode=code==='VIDEO_FRAME_CANONICAL_MIRA_FACE_MISMATCH'
    ?code+':'+position+':face='+score+':openart='+hist
    :code==='MIRA_CONTINUOUS_VIDEO_PROOF_REQUIRED'
      ?code+':confidence='+score+':openart='+hist
      :code+':'+Number(matched.evidence?.native_video_width||0)+'x'+Number(matched.evidence?.native_video_height||0)+':openart='+hist;
  const nextAction='Existing OpenArt history rejected by independent Mira proof. Do not re-download, reverify, republish or relax thresholds. Original producer must use a materially different source-locked and budget-approved candidate; preserve same daily obligation.';
  const updatedAt=new Date().toISOString();
  const write=await db.from('powerhouse_instagram_media_jobs_v1')
    .update({status:'WAITING_PROOF',last_error:errorCode,next_action:nextAction,
      updated_at:updatedAt})
    .eq('id',job.id).eq('status',job.status).eq('updated_at',job.updated_at)
    .select('id').maybeSingle();
  if(write.error)return {kind:'failed',code:String(write.error.code||'MEDIA_REJECTION_RECOVERY_WRITE_FAILED')};
  if(!write.data)return {kind:'stale'};
  if(['PLANNED','APPROVED','BLOCKED','FAILED'].includes(ob?.status)&&ob?.updated_at){
    const result=await db.from('content_publication_obligations')
      .update({last_error:errorCode,next_action:nextAction,updated_at:updatedAt})
      .eq('tenant_id','canonical').eq('publication_date',job.publication_date)
      .eq('channel','instagram').eq('updated_at',ob.updated_at)
      .eq('status',ob.status).is('external_id',null);
    if(result.error)return {kind:'partial',code:'OBLIGATION_DIAGNOSTIC_WRITE_FAILED'};
  }
  return {kind:'rejected',historyId:hist,code,score,proof:matched.occurrence_id};
}

// A recorded NO_PUBLISH decision ends the day for this channel. Heartbeat preflight
// may still describe the media job, but must not reopen the publication obligation.
export function noPublishDecisionHeld(obligation){
  const evidence=obligation?.evidence;
  return obligation?.status==='SKIPPED'&&evidence?.decision==='NO_PUBLISH'&&
    String(evidence?.veto?.active??'false')==='true'&&
    Boolean(String(evidence?.decision_code??'').trim());
}
