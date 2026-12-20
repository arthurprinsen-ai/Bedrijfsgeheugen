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

async function runtime(db,policy,action,input={}){
  need(ref(policy));
  const {data,error}=await db.rpc('bg_pricing_runtime_v1',{p_policy:policy,p_action:action,p_input:input});
  need(!error);
  return data;
}

// Only the existing telemetry ingress can invoke these operations. Never
// forward a client-supplied policy, action for the agent, arm or subject.
export async function pricingIngress(db,policy,body){
  const {session,page,deploy,action,assignmentId,exposureId}=body;
  need(['open','read','exposure','adviceClicks','withdraw'].includes(action));
  const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(x);
  need(uuid(session)&&uuid(page)&&ref(deploy));
  const input={session,page,deploy};
  if(action==='withdraw')return runtime(db,policy,action,input);
  need(body.consent===true);
  const c=await runtime(db,policy,'context',input);
  const scope={...design(c),subjectId:c.subjectId};
  need(ref(c.subjectId)&&c.policyId===policy&&c.deployId===deploy);
  const plan=Object.fromEntries(Object.entries(c).filter(([k])=>!Object.hasOwn(scope,k)));
  const arm=await fixedArm(c.experimentId,c.subjectId);
  const request={...input,scope,plan,arm};
  if(action==='exposure'||action==='adviceClicks'){
    need(uuid(assignmentId));
    request.assignmentId=assignmentId;
    if(action==='adviceClicks'){need(uuid(exposureId));request.exposureId=exposureId}
  }
  const r=await runtime(db,policy,action,request);
  const saved=await runtime(db,policy,'read',request);
  need(matches(saved,{...scope,arm,assignmentId:r.assignmentId,assignedAt:r.assignedAt,horizonEnd:r.horizonEnd})&&
    uuid(saved.assignmentId)&&saved.activeUntil>Date.now());
  const row={...saved,persisted:true,readbackVerified:true};
  if(action==='open'||action==='read')return {...row,human:true,eligible:true,consent:true,
    activeExperimentCount:1,productionVerified:true,adminActivated:true,rollback:false};
  need(saved.assignmentId===assignmentId&&uuid(r.receipt)&&integer(r.at));
  return {...row,target:adviceTarget,...(action==='exposure'?{exposureId:r.receipt,exposedAt:r.at}:
    {exposureId,receiptId:r.receipt,at:r.at})};
}

function projectStored(item,scope,policy){
  const a=item.assignment,s=a.eligibility_snapshot;
  const id={...scope,assignmentId:a.assignment_id,subjectId:a.subject_key,arm:a.assignment_arm};
  need(item.current===true&&ref(item.consent)&&s.consentId===item.consent&&
    matches(s,{...scope,subjectId:a.subject_key,allocationTreatment:.5})&&a.model_version===scope.policyId&&
    a.experiment_key===scope.experimentId&&['assigned','matured','closed'].includes(a.state)&&
    Math.abs(Date.parse(a.assigned_at)-s.started)<5000&&
    Date.parse(a.measurement_horizon_end)===s.started+policy.horizonMs);
  const events=item.events??[];
  // A browser report alone never proves visibility or a trusted click.
  need(events.every(e=>ref(e.verification)&&['exposure','adviceClicks'].includes(e.kind)));
  const exposure=events.find(e=>e.kind==='exposure');
  const bound={...id,readbackVerified:true};
  const outcomes=(item.outcomes??[]).map(o=>({...bound,kind:'bookings',at:o.at,
    receiptId:o.id,providerReceiptId:o.provider,providerConfirmed:true}));
  for(const click of events.filter(e=>e.kind==='adviceClicks')){
    outcomes.push({...bound,kind:'adviceClicks',trustedClick:true,target:adviceTarget,
      receiptId:click.receipt,at:click.at,exposureId:exposure?.receipt});
  }
  return {...id,assignedAt:s.started,horizonEnd:s.started+policy.horizonMs,
    assignmentReadbackVerified:true,outcomeReadbackVerified:true,consented:true,consentCurrent:true,
    eligible:true,human:true,outcomes,exposure:exposure&&{...bound,at:exposure.at,exposureId:exposure.receipt}};
}

export async function runPricingCycle(db,policyId,now=Date.now()){
  const call=(op,input)=>runtime(db,policyId,op,input);
  const batch=await call('cohort');
  const scope=design(batch.plan);
  need(scope.policyId===policyId&&batch.count===batch.rows.length);
  const policy={...batch.plan,productionVerified:true,completeReadback:true,
    registryCount:batch.count,consentReconciled:true};
  const rows=batch.rows.map(item=>projectStored(item,scope,policy));
  // Stable source run across retries. A changed receipt invalidates the ACK.
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(batch)));
  const runId=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  const run=new Date(now).toISOString().slice(0,10);
  const consumer='original-growth-cro-agent';
  let fingerprint;
  const owner={
    readCohort:async()=>({policy,rows,runId}),
    async readConsumerReceipt(fp){
      fingerprint=fp;
      const r=await call('ack',{fingerprint});
      if(!r||r.consumer!==consumer||!r.acknowledged_at||r.fingerprint!==fp||r.first_run!==runId||!r.next_run)return null;
      return {...scope,consumer,runId,fingerprint,acknowledged:true,readbackVerified:true,nextRunId:r.next_run};
    },
    async readNextRun(){
      const r=await call('ack',{fingerprint});
      need(r.consumer===consumer&&Date.parse(r.used_at)>Date.parse(r.acknowledged_at)&&
        r.decision?.source===fingerprint&&r.decision.action==='KEEP_CLOSED_FOR_REVIEW'&&
        r.decision.bookingDelta===r.report.treatment.bookings-r.report.holdout.bookings);
      return {...scope,consumer,previousRunId:r.first_run,runId:r.next_run,usedFingerprint:r.fingerprint,readbackVerified:true};
    }
  };
  const review=()=>controlledAgent(db,owner).review(scope.experimentId);
  const result=await review();
  if(!result.fingerprint||result.reuseVerified)return result;
  const prior=await call('ack',{fingerprint});
  let decision=null;
  if(prior){
    need(prior.consumer===consumer&&prior.first_run===runId&&prior.fingerprint===fingerprint&&prior.acknowledged_at&&
      ['holdout','treatment'].every(arm=>matches(prior.report?.[arm],result.arms[arm])));
    const {holdout,treatment}=prior.report;
    decision={source:fingerprint,action:'KEEP_CLOSED_FOR_REVIEW',
      bookingDelta:treatment.bookings-holdout.bookings,
      nextReview:treatment.clickRate>holdout.clickRate&&treatment.bookings<=holdout.bookings
        ?'CHECK_BOOKING_DROPOFF':'CHECK_COHORT_AND_BOOKINGS'};
  }
  await call('consume',{fingerprint,report:result.arms,run:prior?.first_run?run:runId,previous:prior?.first_run,decision});
  return review();
}
