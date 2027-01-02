// Original CRO owner intake: source-only observation. No new actor, claim, experiment,
// provider action, scheduler or learning assertion. The existing worker retains authority.
export const OWNER='original CRO/Innovation experiment owner';
export const MAX_ROWS=32;
const SOURCE='powerhouse-content-closed-loop-tick-v1';
const STAGE='EXPERIMENT_OUTCOME_NOT_PROVEN';
const validText=x=>typeof x==='string'&&x.trim().length>0;
const validTime=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const empty=(disposition)=>({disposition,owner_claimed:false,outcome_verified:false,learning_verified:false});
export function classifyOriginalCroHandoff(row,now=new Date()){
  const e=row?.evidence, h=e?.handoff_receipt;
  const m=typeof row?.dedupe_key==='string'&&/^original-handoff:(\d{4}-\d{2}-\d{2}):(linkedin_company|linkedin_personal|instagram|blog)$/.exec(row.dedupe_key);
  if(!m||!Number.isFinite(+now)||!validTime(row.updated_at)||Date.parse(row.updated_at)>+now||
    !['observed','error'].includes(row.state)||row.source!==SOURCE||e?.expected_owner!==OWNER||e?.next_stage!==STAGE||
    row.subject_key!==`content-publication:${m[1]}:${m[2]}`||e.original_id!==row.subject_key||
    !validTime(m[1])||new Date(m[1]).toISOString().slice(0,10)!==m[1]||
    typeof h?.proof_fingerprint!=='string'||!(/^[0-9a-f]{32}$/).test(h.proof_fingerprint)||!validTime(e.deadline_utc))return empty('REJECTED_ORIGINAL_IDENTITY');
  const result={dedupe_key:row.dedupe_key,original_id:row.subject_key,expected_owner:OWNER,proof_fingerprint:h.proof_fingerprint,
    deadline_utc:e.deadline_utc,overdue:Date.parse(e.deadline_utc)<=+now,provider_id:e.provider_id??null,metric_source_event:e.metric_source_event??null,
    last_proven_stage:e.last_proven_stage??null,owner_claimed:false,outcome_verified:false,learning_verified:false};
  const disposition=(s)=>({...result,disposition:s});
  if(e.last_proven_stage!=='ANALYZED'||!['LIVE_PROVEN','MEASURED','LEARNED'].includes(e.original_status)||e.analysis_ack_proven!==true||!validText(e.metric_source_event)||!validText(e.provider_id))return disposition('WAIT_SOURCE_EVIDENCE');
  if(e.stage_execution_mature!==true)return disposition('WAIT_ORIGINAL_MATURITY');
  if(h.next_owner_ack_claimed===true||h.claim_receipt!=null){
    const r=h.claim_receipt;
    if(h.next_owner_ack_claimed!==true||r?.expected_owner!==OWNER||r?.proof_fingerprint!==h.proof_fingerprint||!validText(r?.source_run_id)||r?.ack_kind!=='RECEIVED_NOT_PROCESSED')return disposition('HOLD_CLAIM_CONFLICT');
    return {...disposition('RECONCILE_EXISTING_CLAIM'),owner_claimed:true,source_run_id:r.source_run_id};
  }
  return disposition('ORIGINAL_EXPERIMENT_REVIEW_REQUIRED');
}
export async function loadOriginalCroHandoffIntake(db,now=new Date()){
  const boundary={contract:'BG_ORIGINAL_CRO_HANDOFF_INTAKE_V1',expected_owner:OWNER,claims_created:0,outcome_verified:false,learning_verified:false,
    truth_boundary:'Source observation only; no provider action, no receiver claim, no assignment, no experiment result, no applied lesson.'};
  try{
    const {data,error}=await db.from('powerhouse_runtime_events').select('dedupe_key,subject_key,source,state,updated_at,evidence')
      .eq('event_type','original_content_handoff_ack_audit').eq('source',SOURCE).in('state',['observed','error'])
      .eq('evidence->>expected_owner',OWNER).eq('evidence->>next_stage',STAGE).order('dedupe_key',{ascending:true}).limit(MAX_ROWS);
    if(error||!Array.isArray(data))return {...boundary,status:'SOURCE_UNAVAILABLE',selected:null,rows:[]};
    const byId=new Map();let rejected=0;
    for(const row of data){
      const item=classifyOriginalCroHandoff(row,now);
      if(!item.dedupe_key){rejected++;continue;}
      if(byId.has(item.dedupe_key)){
        const previous=byId.get(item.dedupe_key);
        if(JSON.stringify(previous)!==JSON.stringify(item))byId.set(item.dedupe_key,{...item,disposition:'HOLD_DUPLICATE_IDENTITY_CONFLICT',owner_claimed:false});
      }else byId.set(item.dedupe_key,item);
    }
    const rows=[...byId.values()];
    return {...boundary,status:data.length?'ORIGINAL_INTAKE_OBSERVED':'NO_MATCHING_ORIGINAL_HANDOFFS',selected:rows.length,rejected,limit_reached:data.length>=MAX_ROWS,rows};
  }catch{return {...boundary,status:'SOURCE_UNAVAILABLE',selected:null,rows:[]};}
}
