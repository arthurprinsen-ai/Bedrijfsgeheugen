import {adviceTarget} from '../../assets/pricing-advice.mjs';
/**
 * CRO experiment design + evaluation for the EXISTING Powerhouse Growth Intelligence.
 * Pure functions only: no scheduler, no database connection, no provider/portal writes.
 * The canonical Heartbeat owner must persist pre-registration and assignment BEFORE exposure.
 */
export const CRO_EXPERIMENT_CONTRACT = 'powerhouse-cro-lean-experiment-v1';
export const CRO_SURFACES = Object.freeze([
  'whatsapp_prompt','progressive_form','contextual_help','exit_intent',
  'interactive_qualifier','roi_calculator','scan_followup','cta_copy','cta_placement'
]);
const SURFACES = new Set(CRO_SURFACES);
const PRIMARY_METRICS = new Set(['qualified_leads','verified_paid_orders','scan_completions']);
const REQUIRED_GUARDS = ['consent_respected','dismissible','keyboard_accessible',
  'no_blocking_mobile_overlay','no_deceptive_copy','no_sensitive_profiling',
  'one_prompt_per_session','no_duplicate_exposure','rollback_available'];
const integer = n => Number.isSafeInteger(n) && n >= 0;
const positive = n => typeof n === 'number' && Number.isFinite(n) && n > 0;
const ref = v => typeof v === 'string' && v.trim().length >= 3;
const unique = list => [...new Set((list || []).filter(ref))];
const finiteRate = (numerator,denominator) => denominator > 0 ? numerator / denominator : null;

/**
 * Decide whether a new experiment is feasible from an independently verified,
 * completed and matured cohort. Raw events are not eligible unique subjects.
 * Equal-arm normal-approximation planning, 5% two-sided alpha, 80% power.
 * Forecast is a planning extrapolation, never a promise or assignment authority.
 */
export function assessCroExperimentFeasibility(snapshot, {now=Date.now()}={}) {
  const s=snapshot||{};
  const common={contract:CRO_EXPERIMENT_CONTRACT,owner:'cro',
    tenantId:s.tenantId||null,pageCanonical:s.pageCanonical||null,
    primaryMetric:s.primaryMetric||null,sourceEvidenceId:s.sourceEvidenceId||null,
    primaryOutcomeEvidenceId:s.primaryOutcomeEvidenceId||null,
    activationAllowed:false,publicationAllowed:false,assignmentPerformed:false,
    writebackVerified:false,requiredPerArm:null,estimatedPerArm:null,baselineRate:null};
  const missing=(reason)=>({...common,status:'MEASUREMENT_REPAIR_REQUIRED',reason,
    nextAction:'VERIFY_CONSENTED_DISTINCT_COHORT_AND_MATURED_PRIMARY_OUTCOMES'});
  if(!ref(s.tenantId)||!ref(s.pageCanonical)||!PRIMARY_METRICS.has(s.primaryMetric)||
    !ref(s.sourceEvidenceId)||!ref(s.primaryOutcomeEvidenceId)) return missing('SCOPE_AND_SOURCE_REQUIRED');
  const guards=['cohortReadbackVerified','primaryOutcomeReadbackVerified','consentedNonRobotOnly',
    'distinctSubjectsVerified','sameScopeAndWindowVerified','outcomesMatured'];
  if(guards.some(k=>s[k]!==true)) return missing('VERIFIED_ELIGIBLE_COHORT_REQUIRED');
  const start=Date.parse(s.windowStart),end=Date.parse(s.windowEnd),day=86400000;
  const days=(end-start)/day;
  if(!Number.isFinite(now)||!Number.isFinite(days)||days<7||days>90||end>now||now-end>2*day)
    return missing('FRESH_COMPLETED_WINDOW_REQUIRED');
  const n=s.eligibleSubjects,k=s.primaryConversions;
  if(!integer(n)||!integer(k)||n===0||k>n) return missing('INVALID_DISTINCT_COHORT_DENOMINATOR');
  // Sparse labels do not establish a reliable baseline probability. Do not fit one
  // from pageviews, clicks, or a zero-count historical provider gap.
  if(k<5||n-k<5) return missing('INSUFFICIENT_PRIMARY_BASELINE_LABELS');
  const p0=k/n, delta=s.minimumPracticalLift,p1=p0+delta;
  if(!positive(delta)||p1>=1||!integer(s.enrollmentDays)||s.enrollmentDays<7||s.enrollmentDays>90||
    !integer(s.measurementHorizonHours)||s.measurementHorizonHours<24||s.measurementHorizonHours>2160)
    return missing('VALID_PREDECLARED_EFFECT_AND_WINDOWS_REQUIRED');
  const p=(p0+p1)/2;
  const zAlpha=1.959963984540054,zPower=.8416212335729143;
  const requiredPerArm=Math.max(50,Math.ceil(5/Math.min(p0,p1,1-p0,1-p1)),
    Math.ceil((zAlpha*Math.sqrt(2*p*(1-p))+zPower*Math.sqrt(p0*(1-p0)+p1*(1-p1)))**2/delta**2));
  const estimatedPerArm=Math.floor(n*s.enrollmentDays/days/2);
  if(!integer(requiredPerArm)||!integer(estimatedPerArm)) return missing('PLANNING_RANGE_UNSUPPORTED');
  const feasible=estimatedPerArm>=requiredPerArm;
  return {...common,status:feasible?'DESIGN_FEASIBLE':'TRAFFIC_REPAIR_REQUIRED',
    reason:feasible?'PREDECLARED_PLANNING_FLOOR_ESTIMATED_MET':'ESTIMATED_ELIGIBLE_VOLUME_BELOW_FLOOR',
    nextAction:feasible?'PREPARE_EXISTING_OWNER_PREREGISTRATION_AND_PROTECTED_REVIEW':'REPAIR_TRAFFIC_QUALITY_AND_REMEASURE_ELIGIBLE_COHORT',
    baselineRate:p0,requiredPerArm,estimatedPerArm,observedEligibleSubjects:n,
    plannedEnrollmentDays:s.enrollmentDays,measurementHorizonHours:s.measurementHorizonHours,
    minimumPracticalLift:delta,planningAlpha:.05,planningPower:.8,
    decisionNotBeforeHours:s.enrollmentDays*24+s.measurementHorizonHours,
    projectionOnly:true};
}

export function designCroExperiment(input = {}) {
  const errors = [];
  const surface = String(input.surface || '');
  if(controlledOnly(input))errors.push('CONTROLLED_EVALUATOR_REQUIRED');
  if(!ref(input.id)) errors.push('EXPERIMENT_ID_REQUIRED');
  if(!ref(input.tenantId)) errors.push('TENANT_REQUIRED');
  if(!ref(input.pageCanonical)) errors.push('CANONICAL_PAGE_REQUIRED');
  if(!SURFACES.has(surface)) errors.push('UNSUPPORTED_SURFACE');
  if(!ref(input.hypothesis) || !ref(input.falsifier)) errors.push('TESTABLE_HYPOTHESIS_AND_FALSIFIER_REQUIRED');
  if(!PRIMARY_METRICS.has(input.primaryMetric)) errors.push('REVENUE_ALIGNED_PRIMARY_METRIC_REQUIRED');
  if(!ref(input.sourceEvidenceId) || input.sourceVerified !== true) errors.push('VERIFIED_BASELINE_SOURCE_REQUIRED');
  if(!Number.isFinite(input.baselineRate) || input.baselineRate < 0 || input.baselineRate > 1) errors.push('BASELINE_RATE_REQUIRED');
  if(!positive(input.expectedMinimumLift)) errors.push('MINIMUM_PRACTICAL_LIFT_REQUIRED');
  if(!ref(input.ownerAgent) || !ref(input.exposureUnit)) errors.push('OWNER_AND_STABLE_EXPOSURE_UNIT_REQUIRED');
  if(!integer(input.minimumPerArm) || input.minimumPerArm < 50) errors.push('PREDECLARED_SAMPLE_FLOOR_REQUIRED');
  if(!positive(input.horizonHours) || input.horizonHours < 24) errors.push('PREDECLARED_HORIZON_REQUIRED');
  if(!Array.isArray(input.variantIds) || input.variantIds.length !== 2 ||
    input.variantIds[0] === input.variantIds[1] || input.variantIds.some(v=>!ref(v))) errors.push('TWO_DISTINCT_VARIANTS_REQUIRED');
  if(input.allocationTreatment !== 0.5) errors.push('FIXED_50_50_ASSIGNMENT_REQUIRED');
  if(input.assignmentPersistedBeforeExposure !== true) errors.push('PERSISTED_PRE_TREATMENT_ASSIGNMENT_REQUIRED');
  if(input.existingHeartbeatOwner !== 'powerhouse-commercial-learning-v1') errors.push('EXISTING_HEARTBEAT_OWNER_REQUIRED');
  if(input.newScheduler === true || input.parallelLearningStore === true) errors.push('PARALLEL_RUNTIME_FORBIDDEN');
  for(const k of REQUIRED_GUARDS) if(input.guardrails?.[k] !== true) errors.push('GUARDRAIL_'+k);
  if(surface === 'exit_intent' && input.triggerDevice !== 'desktop') errors.push('EXIT_INTENT_DESKTOP_ONLY');
  if(!ref(input.rollbackRef)) errors.push('REVERSIBLE_RELEASE_REQUIRED');
  if(!ref(input.preRegisteredAt)) errors.push('PREREGISTRATION_TIME_REQUIRED');
  const placementFeasibility=surface==='cta_placement'
    ? assessCroExperimentFeasibility(input.trafficEvidence,{now:Date.parse(input.preRegisteredAt)}) : null;
  if(placementFeasibility && (placementFeasibility.status!=='DESIGN_FEASIBLE'||
    placementFeasibility.tenantId!==input.tenantId||placementFeasibility.pageCanonical!==input.pageCanonical||
    placementFeasibility.primaryMetric!==input.primaryMetric||placementFeasibility.sourceEvidenceId!==input.sourceEvidenceId||
    placementFeasibility.baselineRate!==input.baselineRate||placementFeasibility.minimumPracticalLift!==input.expectedMinimumLift||
    placementFeasibility.measurementHorizonHours!==input.horizonHours||
    !integer(input.minimumPerArm)||input.minimumPerArm<placementFeasibility.requiredPerArm||
    input.minimumPerArm>placementFeasibility.estimatedPerArm)) errors.push('PLACEMENT_FEASIBILITY_AND_SCOPE_REQUIRED');
  return {
    ...(controlledOnly(input)?{evaluation:"controlled_only"}:{}),
    contract:CRO_EXPERIMENT_CONTRACT,id:input.id||null,tenantId:input.tenantId||null,
    surface,primaryMetric:input.primaryMetric||null,
    state:errors.length?'DESIGN_BLOCKED':'PREREGISTERED',
    errors,sourceEvidenceId:input.sourceEvidenceId||null,
    hypothesis:input.hypothesis||null,falsifier:input.falsifier||null,
    pageCanonical:input.pageCanonical||null,baselineRate:input.baselineRate??null,
    minimumPerArm:input.minimumPerArm??null,horizonHours:input.horizonHours??null,
    allocationTreatment:input.allocationTreatment??null,
    expectedMinimumLift:input.expectedMinimumLift??null,
    ownerAgent:input.ownerAgent||null,guardrails:input.guardrails||{},
    variantIds:input.variantIds||[],
    preRegisteredAt:input.preRegisteredAt||null,
    ...(placementFeasibility?{placementFeasibility}:{}),
    permission:'NO_PUBLICATION_WITHOUT_PROTECTED_DELIVERY_AND_PRODUCTION_READBACK',
    canonicalStorage:['powerhouse_experiment_assignments','powerhouse_experiment_policies',
      'powerhouse_cycle_events','brain_records','growth_outcomes'],
    noNewScheduler:true,noParallelStore:true
  };
}

// Abramowitz-Stegun erf approximation, sufficient for a conservative two-arm
// normal approximation after sample-floor/expected-count checks.
function erf(x) {
  const sign = x < 0 ? -1 : 1, a = Math.abs(x), t = 1/(1+0.3275911*a);
  const y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-a*a);
  return sign*y;
}
const twoTail = z => Math.max(0,Math.min(1,1-erf(Math.abs(z)/Math.SQRT2)));

export function controlledOnly(row){
  return [row,row?.croDesign,row?.observed].some(item=>
    [item,item?.comparison_scope,item?.comparisonScope].some(scope=>
      scope?.evaluation==='controlled_only'||scope?.methode==='prospective_sticky_holdout_v1'));
}

export function evaluateCroExperiment(design, data = {}) {
  const fail=(status,reason,extra={})=>({
    contract:CRO_EXPERIMENT_CONTRACT,experimentId:design?.id||null,status,reason,
    releaseAllowed:false,verifiedPaidRevenueEur:null,...extra
  });
  if(controlledOnly(design)||controlledOnly(data))return fail('BLOCKED','CONTROLLED_EVALUATOR_REQUIRED');
  if(!design || design.state!=='PREREGISTERED' || design.errors?.length) return fail('BLOCKED','DESIGN_NOT_PREREGISTERED');
  if(data.guardrailRegression===true) return fail('STOP','GUARDRAIL_REGRESSION_ROLLBACK_REQUIRED');
  if(data.consentViolation===true || data.personalDataLeak===true) return fail('STOP','PRIVACY_GUARDRAIL_REGRESSION');
  if(data.exposureCrossedArms===true) return fail('INVALID','EXPOSURE_CONTAMINATION');
  if(!ref(data.assignmentEvidenceId) || !ref(data.exposureEvidenceId) ||
     data.assignmentReadbackVerified!==true || data.exposureReadbackVerified!==true)
     return fail('MEASUREMENT_REQUIRED','INDEPENDENT_ASSIGNMENT_AND_EXPOSURE_READBACK_REQUIRED');
  const {controlExposures:a,treatmentExposures:b,controlConversions:x,treatmentConversions:y}=data;
  if(![a,b,x,y].every(integer) || x>a || y>b) return fail('INVALID','BAD_DENOMINATORS_OR_CONVERSIONS');
  if(a+b===0) return fail('MEASUREMENT_REQUIRED','NO_EXPOSURE_EVIDENCE');
  const expectedA=(a+b)*(1-design.allocationTreatment), expectedB=(a+b)*design.allocationTreatment;
  if(expectedA<5 || expectedB<5) return fail('INCONCLUSIVE','NOT_ENOUGH_SRM_EXPOSURES');
  const srmChi=(a-expectedA)**2/expectedA+(b-expectedB)**2/expectedB;
  const srmP=twoTail(Math.sqrt(srmChi));
  if(srmP<0.001) return fail('INVALID','SAMPLE_RATIO_MISMATCH',{srmP});
  if(a<design.minimumPerArm || b<design.minimumPerArm) return fail('INCONCLUSIVE','SAMPLE_FLOOR_NOT_MET',{srmP,controlExposures:a,treatmentExposures:b});
  if(data.horizonMatured!==true) return fail('INCONCLUSIVE','PREDECLARED_HORIZON_NOT_MATURED',{srmP});
  if(!ref(data.primaryOutcomeEvidenceId) || data.primaryOutcomeReadbackVerified!==true)
    return fail('MEASUREMENT_REQUIRED','PRIMARY_OUTCOME_READBACK_REQUIRED',{srmP});
  if(design.primaryMetric==='verified_paid_orders' && data.independentOrderEvidenceVerified!==true)
    return fail('MEASUREMENT_REQUIRED','PAID_ORDER_PROOF_REQUIRED',{srmP});
  const pooled=(x+y)/(a+b);
  const expectedCounts=[a*pooled,b*pooled,a*(1-pooled),b*(1-pooled)];
  if(expectedCounts.some(n=>n<5)) return fail('INCONCLUSIVE','NORMAL_APPROXIMATION_INVALID_USE_EXACT_METHOD',{srmP});
  const controlRate=finiteRate(x,a),treatmentRate=finiteRate(y,b);
  const lift=treatmentRate-controlRate;
  const standardError=Math.sqrt(pooled*(1-pooled)*(1/a+1/b));
  if(!(standardError>0))return fail('INCONCLUSIVE','NO_VARIANCE',{srmP});
  const z=lift/standardError,pValue=twoTail(z);
  const ciHalfWidth=1.959963984540054*Math.sqrt(
    (controlRate*(1-controlRate)/a)+(treatmentRate*(1-treatmentRate)/b));
  const interval=[lift-ciHalfWidth,lift+ciHalfWidth];
  const candidate=(pValue<0.05 && Math.abs(lift)>=design.expectedMinimumLift);
  const status=candidate?(lift>0?'CANDIDATE_WIN':'CANDIDATE_LOSS'):'INCONCLUSIVE';
  return {contract:CRO_EXPERIMENT_CONTRACT,experimentId:design.id,status,
    reason:candidate?'REQUIRES_PROTECTED_IMPLEMENTATION_AND_REMEASUREMENT':'EFFECT_NOT_PROVEN',
    releaseAllowed:false,verifiedPaidRevenueEur:null,
    primaryMetric:design.primaryMetric,controlExposures:a,treatmentExposures:b,
    controlConversions:x,treatmentConversions:y,controlRate,treatmentRate,
    absoluteLift:lift,pValue,srmP,confidenceInterval95:interval,
    outcomeEvidenceId:data.primaryOutcomeEvidenceId,
    nextAction:candidate&&lift>0?'CANDIDATE_FOR_EXISTING_BG169_PROTECTED_RELEASE':'LEARN_AND_REPRIORITIZE'
  };
}

export function projectCroLearning(design, evaluation) {
  if(controlledOnly(design)||controlledOnly(evaluation)||evaluation?.reason==='CONTROLLED_EVALUATOR_REQUIRED')
    throw new Error('CONTROLLED_LEARNING_UNAVAILABLE');
  if(!design?.id || !evaluation || evaluation.experimentId!==design.id) throw new Error('CRO_LINEAGE_MISMATCH');
  // Caller MUST append idempotently via the existing ONE BRAIN writer;
  // this is a proposal, not proof that a durable write or portal refresh happened.
  return {
    kind:'EXPERIMENT_RESULT',fingerprint:'cro:'+design.id+':'+evaluation.status,
    tenantId:design.tenantId,owner:design.ownerAgent,
    evidenceRefs:unique([design.sourceEvidenceId,evaluation.outcomeEvidenceId]),
    primaryMetric:design.primaryMetric,hypothesis:design.hypothesis,
    baseline:design.baselineRate,variantIds:design.variantIds,
    status:evaluation.status,reason:evaluation.reason,
    beforeAfter:evaluation.controlRate===undefined?null:{
      control:evaluation.controlRate,treatment:evaluation.treatmentRate,
      absoluteLift:evaluation.absoluteLift,pValue:evaluation.pValue,
      interval95:evaluation.confidenceInterval95
    },
    rootCause:evaluation.status==='INVALID'?evaluation.reason:null,
    preventionRule:'Verify assignment, SRM, consent, primary outcome and guarded readback before promotion',
    requiredWriteback:'powerhouse_cycle_events -> brain_records -> portal tenant learning projection',
    writebackVerified:false,productionVerified:false,
    nextAction:evaluation.nextAction||'COLLECT_FRESH_MEASUREMENT_OR_REDESIGN'
  };
}


/**
 * First-party analytics reconciliation is diagnostic only. A generic click
 * in bg_interacties is NOT automatically a CTA click in growth_page_daily.
 * This never fabricates a funnel outcome or treats missing data as zero.
 */
export function diagnoseCroMeasurementGap(snapshot = {}) {
  const validNumber = v => Number.isSafeInteger(v) && v >= 0;
  const present = ['pageViews','ctaClicks','nonBotInteractions','clickLikeEvents'].every(
    key => validNumber(snapshot[key]));
  const sameWindow = ref(snapshot.windowStart) && ref(snapshot.windowEnd) &&
    snapshot.windowStart < snapshot.windowEnd &&
    snapshot.pageDailyWindowStart === snapshot.windowStart &&
    snapshot.pageDailyWindowEnd === snapshot.windowEnd &&
    snapshot.interactionsWindowStart === snapshot.windowStart &&
    snapshot.interactionsWindowEnd === snapshot.windowEnd;
  const bothVerified = snapshot.pageDailyVerified === true &&
    snapshot.interactionsVerified === true &&
    ref(snapshot.pageDailyEvidenceRef) && ref(snapshot.interactionsEvidenceRef);
  const common={contract:CRO_EXPERIMENT_CONTRACT,ownerAgent:'cro',
    conclusion:'NO_CAUSAL_OR_LOST_REVENUE_INFERENCE',writebackVerified:false,
    productionVerified:false,evidenceRefs:unique([
      snapshot.pageDailyEvidenceRef,snapshot.interactionsEvidenceRef])};
  if(!bothVerified || !present) return {...common,status:'MEASUREMENT_REQUIRED',
    reason:'MISSING_VERIFIED_METRIC_DATA',nextAction:'INSTRUMENT_AND_VERIFY_CURRENT_BASELINE'};
  if(!sameWindow) return {...common,status:'INCOMPARABLE',
    reason:'SOURCE_WINDOWS_NOT_ALIGNED',nextAction:'ALIGN_SOURCE_WINDOWS_AND_DEFINITIONS'};
  if(snapshot.clickLikeEvents > snapshot.nonBotInteractions) return {...common,
    status:'INVALID',reason:'CLICK_EVENTS_EXCEED_INTERACTION_EVENTS',
    nextAction:'VERIFY_SOURCE_COUNTER_DEFINITIONS'};
  if(snapshot.ctaClicks===0 && snapshot.clickLikeEvents>0) return {...common,
    status:'RECONCILIATION_REQUIRED',reason:'INTERACTION_VS_FUNNEL_MAPPING_GAP',
    observation:{pageViews:snapshot.pageViews,ctaClicks:snapshot.ctaClicks,
      nonBotInteractions:snapshot.nonBotInteractions,clickLikeEvents:snapshot.clickLikeEvents},
    note:'Not proof of a missing CTA click: these counters have different event taxonomies.',
    nextAction:'AUDIT_EVENT_TAXONOMY_ROUTE_AND_FUNNEL_PROJECTION'};
  return {...common,status:'OBSERVED_NOT_CAUSAL',reason:'NO_OBVIOUS_CROSS_SOURCE_GAP',
    nextAction:'VERIFY_EVENT_MAPPING_AND_CONTINUE_EXPERIMENT_DESIGN'};
}

// Original site adapter reads the persisted sticky assignment and unique event
// receipt. Never substitute browser storage, historical events or a local draw.
export async function observeAdvicePlacement(ctx,site){
  const stop=reason=>({reason,exposureVerified:false,promotionAllowed:false});
  const target=adviceTarget;
  const {tenantId,experimentId,subjectId,deployId}=ctx;
  const key=Object.freeze({tenantId,experimentId,subjectId,deployId,page:'/prijzen'});
  const valid=()=>ctx.page===key.page&&ctx.consent===true&&ctx.human===true&&ctx.eligible===true&&
    ctx.productionVerified===true&&ctx.adminActivated===true&&ctx.rollback===false&&
    ctx.activeExperimentCount===1&&site.stillEligible(key)===true;
  if(![tenantId,experimentId,subjectId,deployId].every(ref)||!valid())return stop('INELIGIBLE');
  const matches=r=>Object.entries(key).every(([k,v])=>r?.[k]===v);
  const control=site.visibleAdviceLink(target,'adviesgesprek');
  if(!control||!site.heroHasAnchors('#saas','#expertise'))return stop('DOM_DRIFT');
  const a=await site.readAssignment(key);
  if(!matches(a)||!ref(a.assignmentId)||!['treatment','holdout'].includes(a.arm)||
     a.persisted!==true||a.readbackVerified!==true||!valid())return stop('ASSIGNMENT_UNPROVEN');
  const event=Object.freeze({...key,assignmentId:a.assignmentId,arm:a.arm,target});
  let link=control,keep=false;
  try{
    if(a.arm==='treatment')link=site.ensureHeroAdvice(event);
    if(!link||!await site.visibleInViewport(link,target,'adviesgesprek')||!valid())return stop('NOT_VISIBLE');
    const receipt=await site.recordExposureOnce(event);
    if(!matches(receipt)||receipt.persisted!==true||receipt.assignmentId!==a.assignmentId||receipt.arm!==a.arm||
       receipt.target!==target||!ref(receipt.exposureId)||!valid())return stop('EXPOSURE_UNPROVEN');
    keep=true;
    return {exposureId:receipt.exposureId,exposureVerified:true,promotionAllowed:false};
  }finally{
    if(!keep&&a.arm==='treatment')site.removeHeroAdvice(event);
  }
}

// Read-only projection of independent owner receipts. Keep the denominator
// intent-to-treat, including eligible subjects who never saw the hero.
export function summarizeAdviceCohort(policy,rows,now=Date.now()){
  const stop=reason=>({status:'INSUFFICIENT_EVIDENCE',reason,promotionAllowed:false});
  const scope=['tenantId','page','experimentId','policyId','deployId'];
  if(policy?.tenantId!=='bedrijfsgeheugen'||policy.page!=='/prijzen'||
    !scope.every(k=>ref(policy[k]))||policy.primaryMetric!=='advice_click_per_assigned'||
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
