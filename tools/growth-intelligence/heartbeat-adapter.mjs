import {controlledOnly} from './cro-experiment-cycle.mjs';
/**
 * Adapter contract for the EXISTING Powerhouse Brain/Heartbeat.
 * Feed only consent-aware, aggregated metrics; no credentials and no outbound actions.
 */
import {runGrowthDecisionCycle, evaluateExperiment, CRO_EXPERIMENT_CONTRACT, evaluateCroExperiment, projectCroLearning, diagnoseCroMeasurementGap, CRO_SURFACES, assessCroExperimentFeasibility} from "./decision-core.mjs";
const ACCEPTED = Object.freeze({
 ga4:["page_dropoff","scan_abandonment","cta_underperformance"],
 search_console:["search_opportunity"],
 linkedin:["social_reply","warm_connection"],
 crm:["warm_connection","offer_stalled"],
 payments:["paid_order"]
});
export function ingestSignals(events, {now=Date.now(),maxAgeDays=30}={}) {
 if(!Array.isArray(events)) throw new TypeError("EVENTS_MUST_BE_ARRAY");
 const accepted=[],quarantined=[];
 for(const event of events){
  const kind=event?.provider, signal=event?.signal;
  if(!ACCEPTED[kind]?.includes(signal?.type)){quarantined.push({id:signal?.id??null,reason:"UNSUPPORTED_PROVIDER_SIGNAL"});continue;}
  if(!Number.isFinite(signal.observedAt)||signal.observedAt>now+300000||now-signal.observedAt>maxAgeDays*86400000){
   quarantined.push({id:signal.id??null,reason:"STALE_OR_FUTURE_SIGNAL"});continue;
  }
  if(!event.evidenceId || event.verified!==true){
   quarantined.push({id:signal.id??null,reason:"SOURCE_NOT_VERIFIED"});continue;
  }
  accepted.push({...signal,source:`${kind}:${event.evidenceId}`});
 }
 return {accepted,quarantined};
}
/** Caller persists outcomes in its existing event/learning store. */
export function heartbeatGrowthTick(input,{now=Date.now()}={}){
 const {accepted,quarantined}=ingestSignals(input.events??[],{now});
 const decisions=runGrowthDecisionCycle(accepted,{now});
 const experiments=(input.experiments??[]).map(e=>({
  id:e.id,...(controlledOnly(e)?evaluateExperiment(e):e.croDesign?.contract===CRO_EXPERIMENT_CONTRACT
    ? evaluateCroExperiment(e.croDesign,e.observed||{})
    : evaluateExperiment(e))
 }));
 const croLearningProposals=(input.experiments??[]).flatMap((e,i)=>
   !controlledOnly(e)&&e.croDesign?.contract===CRO_EXPERIMENT_CONTRACT
     ? [projectCroLearning(e.croDesign,experiments[i])]
     : []);
 const croDataGaps=(input.croMeasurementSnapshots??[]).map(diagnoseCroMeasurementGap);
 const croCommercialProof=reconcileCommercialCroProof(input.croCommercialProof);
 const croRecoveryProposals=croCommercialProof.status==='EVIDENCE_INCOMPLETE'?[{
   owner:'cro',status:'PROPOSED_NOT_EXECUTED',nextAction:croCommercialProof.nextAction,
   existingOwner:'powerhouse-commercial-learning-v1',noProviderSideEffect:true,
   brainWritebackVerified:false
 }]:[];
 const croSnapshots=Array.isArray(input.croFeasibilitySnapshots)?input.croFeasibilitySnapshots:[];
 const croOpportunities=decisions.proposals.filter(p=>p.agent==='cro').map(p=>{
   const signal=accepted.find(s=>s.id===p.signalId&&s.source===p.source);
   const matches=croSnapshots.filter(s=>s && signal?.tenantId && signal?.pageCanonical &&
     s.signalId===p.signalId&&s.signalEvidenceSource===p.source&&
     s.tenantId===signal.tenantId&&s.pageCanonical===signal.pageCanonical);
   // One source, one page, one evidence-backed decision; ambiguous alleged receipts
   // are not selected by array ordering. Missing data becomes owned recovery work.
   const feasibility=assessCroExperimentFeasibility(matches.length===1?matches[0]:{
     tenantId:signal?.tenantId,pageCanonical:signal?.pageCanonical
   },{now});
   const requiredAction=feasibility.status==='DESIGN_FEASIBLE'?'PREREGISTER_CONTEXTUAL_EXPERIMENT':
     feasibility.status==='TRAFFIC_REPAIR_REQUIRED'?'PREPARE_CRO_TRAFFIC_REPAIR':'PREPARE_CRO_MEASUREMENT_REPAIR';
   return {opportunityId:p.id,owner:'cro',signalId:p.signalId,evidenceSource:p.source,
     requiredAction,status:'PROPOSED_NOT_EXECUTED',eligibleSurfaces:CRO_SURFACES,
     nextStep:feasibility.nextAction,feasibility,existingOwner:'powerhouse-commercial-learning-v1'};
 });
 const croByOpportunity=new Map(croOpportunities.map(o=>[o.opportunityId,o]));
 return {
  schemaVersion:1,generatedAt:now,
  decisionId:`growth-tick:${input.cycleId??now}`,
  opportunities:decisions.proposals,
  rejected:[...quarantined,...decisions.rejected],
  experiments,
  croOpportunities,
  croLearningProposals,
  croDataGaps,
  croCommercialProof,
  croRecoveryProposals,
  actions:decisions.proposals.map(p=>{
   const cro=croByOpportunity.get(p.id);
   const kind=cro && cro.requiredAction!=='PREREGISTER_CONTEXTUAL_EXPERIMENT'?cro.requiredAction:'DESIGN_EXPERIMENT';
   return {id:`action:${p.id}`,owner:p.agent,kind,
     status:"PROPOSED",requiresExistingApprovalAndReadback:true,
     evidenceSource:p.source,learningKey:p.learningKey,
     ...(cro?{nextAction:cro.nextStep,existingOwner:cro.existingOwner,noProviderSideEffect:true}: {})};
  }),
  publishReady:false,
  revenueVerified:false
 };
}


/**
 * Reconcile existing Supabase CRO evidence in the ORIGINAL Heartbeat packet.
 * A queued Growth event, an HTTP ACK, a click or a proposed experiment is never
 * a Brain-learning readback, independently verified lead or paid order.
 * This module never writes a second store, invokes BG211 or schedules work.
 */
export function reconcileCommercialCroProof(snapshot) {
 const empty={contract:'POWERHOUSE_CRO_COMMERCIAL_CLOSURE_V1',owner:'powerhouse-commercial-learning-v1',
   status:'NOT_ASSESSED',gates:[],nextAction:null,writebackVerified:false,
   outcomeVerified:false,promotionAllowed:false,newScheduler:false,parallelBrain:false};
 if(snapshot===undefined)return empty;
 const count=n=>Number.isSafeInteger(n)&&n>=0?n:null;
 const hasRef=v=>typeof v==='string'&&v.trim().length>=3;
 const conversion=snapshot?.conversion||{};
 const experiment=snapshot?.experiment||{};
 const brain=snapshot?.brain||{};
 const proof=snapshot?.proof||{};
 const checks=[
  ['BRAIN_DELIVERY_READBACK',brain.delivery_status==='DELIVERED'&&brain.readback_verified===true&&hasRef(brain.record_id),'RECONCILE_EXISTING_BRAIN_DELIVERY_WITHOUT_BG211_REPLAY'],
  ['FIRST_PARTY_EVENT_RECEIPT',conversion.event_evidence_status==='PERSISTED_EVENTS_OBSERVED'&&conversion.source_readback_verified===true&&hasRef(conversion.event_receipt_id),'VERIFY_CONSENTED_EVENT_ACK_AND_PERSISTENT_SOURCE_ID'],
  ['ACTUAL_CTA_EXPOSURE',count(conversion.observed_cta_events_7d)>0,'INSTRUMENT_AND_READBACK_REAL_CTA_INTERACTION'],
  ['CONTROLLED_CRO_EXPERIMENT',
    count(experiment.matured_treatment)!==null&&count(experiment.matured_holdout)!==null&&
    count(experiment.minimum_matured_per_arm)>0&&
    experiment.matured_treatment>=experiment.minimum_matured_per_arm&&
    experiment.matured_holdout>=experiment.minimum_matured_per_arm&&
    experiment.pretreatment_assignment_readback_verified===true&&
    experiment.causal_result_verified===true,
    'PREREGISTER_CONTROL_TREATMENT_AND_WAIT_FOR_MATURED_OUTCOMES'],
  ['QUALIFIED_BUYER_READBACK',count(conversion.linked_qualified_lead_records_30d)>0&&
    proof.qualified_buyer_readback_verified===true&&hasRef(proof.qualified_lead_provider_ref),
    'OBTAIN_VOLUNTARY_CONSENTED_LEAD_AND_INDEPENDENT_QUALIFICATION'],
  ['PAID_ORDER_READBACK',count(conversion.orders_with_recorded_provider_readback_30d)>0&&
    proof.payment_provider_readback_verified===true&&hasRef(proof.payment_provider_id),
    'RECONCILE_ACTUAL_ORDER_INVOICE_AND_PAYMENT_PROVIDER_READBACK'],
  ['ONE_BRAIN_LEARNING_APPLIED',brain.learning_application_readback_verified===true&&
    hasRef(brain.applied_learning_id)&&proof.same_attribution_lineage_verified===true,
    'APPLY_VERIFIED_RESULT_VIA_EXISTING_ONE_BRAIN_AND_REMEASURE']
 ];
 const gates=checks.map(([gate,ok,nextAction])=>({gate,verified:ok===true,nextAction:ok===true?null:nextAction}));
 const pending=gates.filter(g=>!g.verified);
 return {...empty,status:pending.length?'EVIDENCE_INCOMPLETE':'EVIDENCE_COMPLETE_REQUIRES_INDEPENDENT_AUDIT',
   gates,nextAction:pending[0]?.nextAction||'VERIFY_SAME_CUSTOMER_LINEAGE_IN_PRODUCTION',
   evidenceRefs:[conversion.event_receipt_id,brain.record_id,proof.qualified_lead_provider_ref,
     proof.payment_provider_id,brain.applied_learning_id].filter(hasRef),
   writebackProposal:{kind:'learning',tenantId:'canonical',
     target:'brain_records',status:'CANDIDATE_NOT_WRITTEN',
     fingerprint:'growth-cro-commercial-proof:'+String(snapshot?.cycle_id||'unspecified'),
     requiredEvidenceGates:checks.map(c=>c[0]),verified:false},
   message:'Real action, control cohort, qualified buyer, payment and applied learning require separate independent readbacks; no synthetic green.'};
}


/**
 * Render-safe, tenant-isolated guidance for customer-facing external signals.
 * Existing Heartbeat supplies already verified, lawful source observations.
 * This function does not fetch, contact prospects, mutate state or claim revenue.
 */
const CUSTOMER_GUIDANCE=Object.freeze({
 search_opportunity:{title:"Zoekvraag in de markt",action:"Beoordeel een gerichte landingspagina en meet offerteaanvragen"},
 page_dropoff:{title:"Uitval op website",action:"Onderzoek de uitval en test één duidelijke vervolgstap"},
 scan_abandonment:{title:"Scan niet afgerond",action:"Verbeter de scan en bied vrijwillige opvolging aan"},
 cta_underperformance:{title:"Weinig aanvragen",action:"Test een concretere call-to-action en meet conversie"},
 social_reply:{title:"Relevante reactie",action:"Beoordeel de reactie; antwoord alleen vanuit een geldige contactbasis"},
 warm_connection:{title:"Mogelijke klantrelatie",action:"Kwalificeer de behoefte; geen ongevraagde berichten"},
 offer_stalled:{title:"Offerte wacht op vervolg",action:"Controleer opvolgmoment en toestemming"},
 paid_order:{title:"Betaalde order",action:"Controleer onafhankelijk betalingsbewijs vóór omzetregistratie"}
});
export function createCustomerSignalCards(events,{tenantId,now=Date.now(),maxAgeDays=30}={}){
 if(typeof tenantId!=="string"||!tenantId.trim())throw new Error("TENANT_REQUIRED");
 const {accepted,quarantined}=ingestSignals(events,{now,maxAgeDays});
 const cards=[],rejected=[...quarantined],seen=new Set();
 for(const signal of accepted){
  if(signal.tenantId!==tenantId){rejected.push({id:signal.id,reason:"TENANT_SCOPE_MISMATCH"});continue;}
  if(signal.containsPersonalData===true && signal.consentOrBasisVerified!==true){rejected.push({id:signal.id,reason:"PERSONAL_DATA_GUARD"});continue;}
  if(signal.type==="paid_order" && signal.independentPaymentVerified!==true){rejected.push({id:signal.id,reason:"PAYMENT_PROOF_REQUIRED"});continue;}
  const key=signal.source+":"+signal.id;
  if(seen.has(key))continue;
  seen.add(key);
  const guidance=CUSTOMER_GUIDANCE[signal.type];
  cards.push(Object.freeze({
   id:key,tenantId,category:signal.type,title:guidance.title,
   whyRelevant:typeof signal.relevanceExplanation==="string" && signal.relevanceExplanation.trim()?signal.relevanceExplanation.slice(0,500):"Vereist beoordeling tegen de actuele bedrijfscontext",
   recommendedAction:guidance.action,sourceEvidence:signal.source,
   observedAt:new Date(signal.observedAt).toISOString(),
   status:"ADVISORY_UNVERIFIED_OUTCOME",automatedActionAllowed:false
  }));
 }
 return {schemaVersion:1,tenantId,cards,rejected};
}
