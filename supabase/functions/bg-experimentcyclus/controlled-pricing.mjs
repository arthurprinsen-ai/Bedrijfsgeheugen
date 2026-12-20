// Server-only. No request body or browser state may supply the authority.
const adviceTarget='https://calendly.com/arthur-prinsen/adviesgesprek-slimmer-geregeld';
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const ref=v=>typeof v==='string'&&/^[a-zA-Z0-9:_-]{3,128}$/.test(v);
const keys=['tenantId','experimentId','policyId','deployId','page'];
const matches=(o,s)=>Object.entries(s).every(([k,v])=>o?.[k]===v);
function need(ok){if(!ok)throw Error('CONTROLLED_PROOF_REQUIRED')}
function design(p){
  need(p?.evaluation==='controlled_only'&&p.tenantId==='bedrijfsgeheugen'&&p.page==='/prijzen'&&
    p.primaryMetric==='advice_click_per_assigned'&&p.allocationTreatment===.5&&
    p.preregistered===true&&integer(p.requiredPerArm)&&p.requiredPerArm>0&&
    integer(p.minimumPerArm)&&p.minimumPerArm>=Math.max(50,p.requiredPerArm)&&
    integer(p.enrollmentStart)&&integer(p.enrollmentEnd)&&p.enrollmentEnd>p.enrollmentStart&&
    integer(p.horizonMs)&&p.horizonMs>=86400000&&keys.every(k=>k==='page'||ref(p[k])));
  return Object.fromEntries(keys.map(k=>[k,p[k]]));
}

export async function fixedArm(experiment,subject){
  const bytes=new TextEncoder().encode(JSON.stringify(['pricing-v1',experiment,subject]));
  return new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))[0]<128?'holdout':'treatment';
}

// Original server agent only. Enrollment requires a distinct protected call.
// Browser lookups, exposure and clicks can never enroll a subject.
export function pricingOwner(db,authority,clock=Date.now){
  async function assignment(scope,enroll=false,signal){
    const c=structuredClone(await authority.current());
    const p=c.policy;
    const key={...design(p),subjectId:c.subjectId};
    const arm=await fixedArm(key.experimentId,key.subjectId);
    async function valid(){
      const v=await authority.current();
      need(!signal?.aborted&&ref(key.subjectId)&&matches(scope,key)&&matches(v,key)&&
        matches(v.policy,p)&&v.productionVerified===true&&v.adminActivated===true&&
        v.activeExperimentCount===1&&v.rollback===false&&v.human===true&&v.eligible===true&&
        v.consent===true&&ref(c.consentId)&&v.consentId===c.consentId&&integer(v.activeUntil)&&
        clock()<v.activeUntil&&clock()>=p.enrollmentStart&&(!enroll||clock()<p.enrollmentEnd));
    }
    const started=clock();
    const snapshot={...key,consentId:c.consentId,allocationTreatment:.5};
    await valid();
    if(enroll){
      need(started>=p.enrollmentStart&&started<p.enrollmentEnd);
      const result=await db.rpc('powerhouse_assign_experiment_v1',{
        p_experiment_key:key.experimentId,p_subject_key:key.subjectId,p_opportunity_key:null,
        p_eligibility_snapshot:{...snapshot,started},p_assignment_arm:arm,p_model_version:key.policyId,
        p_measurement_horizon_end:new Date(started+p.horizonMs).toISOString()
      });
      need(!result.error&&result.data?.assignment_id);
      await valid();
      snapshot.assignmentId=result.data.assignment_id;
    }
    const {data:r,error}=await db.from('powerhouse_experiment_assignments').select('*')
      .eq('experiment_key',key.experimentId).eq('subject_key',key.subjectId).single();
    await valid();
    const {assignmentId,...eligibility}=snapshot;
    need(!error&&r?.state==='assigned'&&r.assignment_arm===arm&&ref(r.assignment_id)&&
      (!enroll||r.assignment_id===assignmentId)&&r.model_version===key.policyId&&
      r.experiment_key===key.experimentId&&r.subject_key===key.subjectId&&matches(r.eligibility_snapshot,eligibility));
    const assignedAt=r.eligibility_snapshot.started;
    need(integer(assignedAt)&&Date.parse(r.assigned_at)>=assignedAt&&Date.parse(r.assigned_at)<=Math.min(clock(),assignedAt+5000));
    const horizonEnd=assignedAt+p.horizonMs;
    need(assignedAt>=p.enrollmentStart&&assignedAt<p.enrollmentEnd&&assignedAt<=clock()&&
      clock()<horizonEnd&&Date.parse(r.measurement_horizon_end)===horizonEnd&&
      Date.parse(r.measurement_horizon_end)>clock());
    return {row:{...key,arm,assignmentId:r.assignment_id,assignedAt,
      horizonEnd:Date.parse(r.measurement_horizon_end),persisted:true,readbackVerified:true},valid};
  }
  async function record(event,click,signal){
    const {row,valid}=await assignment(event,false,signal);
    const {assignedAt,horizonEnd,persisted,readbackVerified,...identity}=row;
    const key={...identity,target:adviceTarget};
    need(matches(event,key));
    if(click){
      const exposure=await authority.readExposure(key);
      need(ref(event.exposureId)&&matches(exposure,{...key,exposureId:event.exposureId,persisted:true})&&
        integer(exposure.exposedAt)&&exposure.exposedAt>=assignedAt&&exposure.exposedAt<=clock());
      key.exposureId=event.exposureId;
    }
    await valid();
    need(clock()<horizonEnd);
    const kind=click?'adviceClicks':'exposure';
    const receipt=await authority.recordOnce(kind,key,kind+':'+row.assignmentId,signal);
    await valid();
    need(clock()<horizonEnd&&matches(receipt,{...key,persisted:true,readbackVerified:true})&&
      (click?receipt.trustedClick===true&&ref(receipt.receiptId):ref(receipt.exposureId)&&
        integer(receipt.exposedAt)&&receipt.exposedAt>=assignedAt&&receipt.exposedAt<=clock()));
    return receipt;
  }
  return {
    enroll:async scope=>(await assignment(scope,true)).row,
    readAssignment:async (scope,{signal}={})=>(await assignment(scope,false,signal)).row,
    recordExposureOnce:(event,{signal}={})=>record(event,false,signal),
    recordAdviceClickOnce:(event,{signal}={})=>record(event,true,signal)
  };
}
// Read-only projection of independent owner receipts. Keep the denominator
// intent-to-treat, including eligible subjects who never saw the hero.
export function summarizeAdviceCohort(policy,rows,now=Date.now()){
  const stop=reason=>({status:'INSUFFICIENT_EVIDENCE',reason,promotionAllowed:false});
  const scope=['tenantId','page','experimentId','policyId','deployId'];
  if(policy?.tenantId!=='bedrijfsgeheugen'||policy.page!=='/prijzen'||
    !scope.every(k=>k==='page'||ref(policy[k]))||policy.primaryMetric!=='advice_click_per_assigned'||
    !integer(policy.minimumPerArm)||policy.minimumPerArm<50||!integer(policy.enrollmentStart)||
    !integer(policy.enrollmentEnd)||policy.enrollmentEnd<=policy.enrollmentStart||
    !integer(policy.horizonMs)||policy.horizonMs<86400000||!integer(now)||
    now<policy.enrollmentEnd+policy.horizonMs||policy.completeReadback!==true||
    !Array.isArray(rows))return stop('PREREGISTRATION_OR_COMPLETE_WINDOW_REQUIRED');
  const subjects=new Set(),ids=new Set();
  const uniqueId=x=>ref(x)&&!ids.has(x)&&Boolean(ids.add(x));
  const arm=()=>({assigned:0,exposed:0,adviceClicks:0,bookings:0,qualifiedLeads:0,paidOrders:0});
  const arms={holdout:arm(),treatment:arm()};
  for(const a of rows){
    if(!a||!scope.every(k=>a[k]===policy[k])||!ref(a.subjectId)||subjects.has(a.subjectId)||
      !uniqueId(a.assignmentId)||typeof a.arm!=='string'||!Object.hasOwn(arms,a.arm)||a.consented!==true||a.human!==true||
      a.eligible!==true||a.assignmentReadbackVerified!==true||a.outcomeReadbackVerified!==true||
      !integer(a.assignedAt)||a.assignedAt<policy.enrollmentStart||a.assignedAt>=policy.enrollmentEnd||
      a.horizonEnd!==a.assignedAt+policy.horizonMs||a.horizonEnd>now||!Array.isArray(a.outcomes))
      return stop('INVALID_OR_DUPLICATE_ASSIGNMENT');
    subjects.add(a.subjectId);
    const counts=arms[a.arm];
    counts.assigned++;
    const bound=e=>e&&e.assignmentId===a.assignmentId&&e.arm===a.arm&&e.subjectId===a.subjectId&&
      scope.every(k=>e[k]===a[k])&&e.readbackVerified===true&&integer(e.at)&&e.at>=a.assignedAt&&e.at<a.horizonEnd;
    if(a.exposure!=null){
      if(!bound(a.exposure)||!uniqueId(a.exposure.exposureId))return stop('EXPOSURE_MISMATCH');
      counts.exposed++;
    }
    const observed=new Set();
    for(const e of a.outcomes){
      if(!bound(e)||!uniqueId(e.receiptId))return stop('OUTCOME_MISMATCH');
      if(e.kind==='adviceClicks'){
        if(!a.exposure||e.exposureId!==a.exposure.exposureId||e.at<a.exposure.at||
          e.target!==adviceTarget||e.trustedClick!==true)return stop('CLICK_WITHOUT_EXPOSURE');
      }else if(!['bookings','qualifiedLeads','paidOrders'].includes(e.kind)||
        e.providerConfirmed!==true||!uniqueId(e.providerReceiptId))return stop('BUSINESS_PROOF_REQUIRED');
      observed.add(e.kind);
    }
    for(const kind of observed)counts[kind]++;
  }
  for(const counts of Object.values(arms)){
    if(counts.assigned<policy.minimumPerArm||counts.exposed===0)return stop('BOTH_ARMS_REQUIRED');
    counts.clickRate=counts.adviceClicks/counts.assigned;
  }
  return {status:'DESCRIPTIVE_ONLY',arms,promotionAllowed:false};
}

// No status transition, revenue learning write or causal claim. Only the
// protected original owner can read a complete cohort and consumer receipts.
export async function reviewControlled(experimentId,owner,now=Date.now()){
  const blocked={status:'INSUFFICIENT_EVIDENCE',promotionAllowed:false};
  try{
    need(ref(experimentId));
    const {policy,rows,runId}=await owner.readCohort(experimentId);
    const scope=design(policy);
    need(scope.experimentId===experimentId&&ref(runId)&&policy.productionVerified===true&&
      policy.consentReconciled===true&&policy.registryCount===rows.length);
    const report=summarizeAdviceCohort(policy,rows,now);
    need(report.status==='DESCRIPTIVE_ONLY');
    for(const row of rows){
      need(row.consentCurrent===true&&row.arm===await fixedArm(experimentId,row.subjectId));
    }
    const {holdout:h,treatment:t}=report.arms;
    need((h.assigned-t.assigned)**2/(h.assigned+t.assigned)<6.635&&
      [h,t].every(a=>a.bookings+a.qualifiedLeads+a.paidOrders>0));
    const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
      new TextEncoder().encode(JSON.stringify([scope,runId,policy.minimumPerArm,policy.horizonMs,
        policy.enrollmentStart,policy.enrollmentEnd,report.arms])))),b=>b.toString(16).padStart(2,'0')).join('');
    const proposal={...report,fingerprint,status:'DESCRIPTIVE_REVIEW_ONLY',reuseVerified:false};
    const ack=await owner.readConsumerReceipt(fingerprint);
    if(!matches(ack,{...scope,fingerprint,runId,consumer:'original-growth-cro-agent',
      acknowledged:true,readbackVerified:true})||!ref(ack.nextRunId)||ack.nextRunId===runId)return proposal;
    const next=await owner.readNextRun(runId);
    if(!matches(next,{...scope,runId:ack.nextRunId,previousRunId:runId,
      consumer:ack.consumer,usedFingerprint:fingerprint,readbackVerified:true}))return proposal;
    return {...proposal,status:'DESCRIPTIVE_LEARNING_REUSED',reuseVerified:true};
  }catch{return blocked}
}

export function controlledAgent(db,owner=null){
  return {
    pricing:owner?pricingOwner(db,owner):null,
    review:id=>reviewControlled(id,owner)
  };
}
