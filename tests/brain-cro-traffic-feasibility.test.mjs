import test from 'node:test';
import assert from 'node:assert/strict';
import { assessCroExperimentFeasibility, designCroExperiment } from '../tools/growth-intelligence/cro-experiment-cycle.mjs';
import { heartbeatGrowthTick } from '../tools/growth-intelligence/heartbeat-adapter.mjs';

const now=Date.parse('2026-12-19T17:00:00Z');
const canonical='https://www.bedrijfsgeheugen.nl/prijzen';
const verified={tenantId:'bedrijfsgeheugen',pageCanonical:canonical,signalId:'pricing-signal',
 signalEvidenceSource:'ga4:pricing-signal-proof',primaryMetric:'qualified_leads',
 windowStart:'2026-11-21T00:00:00Z',windowEnd:'2026-12-19T00:00:00Z',
 sourceEvidenceId:'growth:eligible-cohort:1',primaryOutcomeEvidenceId:'crm:qualified-readback:1',
 cohortReadbackVerified:true,primaryOutcomeReadbackVerified:true,consentedNonRobotOnly:true,
 distinctSubjectsVerified:true,sameScopeAndWindowVerified:true,outcomesMatured:true,
 eligibleSubjects:10000,primaryConversions:400,enrollmentDays:28,measurementHorizonHours:336,
 minimumPracticalLift:.03};
const check=x=>assessCroExperimentFeasibility(x,{now});
const event={provider:'ga4',verified:true,evidenceId:'pricing-signal-proof',signal:{id:'pricing-signal',type:'cta_underperformance',tenantId:'bedrijfsgeheugen',pageCanonical:canonical,observedAt:now,confidence:.6,dataQuality:.8,estimatedIncrementalMargin:1000,effortHours:2,risk:.1}};
const tick=(snapshots,events=[event])=>heartbeatGrowthTick({cycleId:'test-cycle',events,croFeasibilitySnapshots:snapshots},{now});

test('current raw page snapshots cannot substitute for unique consented cohorts',()=>{
 const s=check({tenantId:'bedrijfsgeheugen',pageCanonical:canonical,observedPageviewEvents:35,observedCtaEvents:2});
 assert.equal(s.status,'MEASUREMENT_REPAIR_REQUIRED'); assert.equal(s.estimatedPerArm,null); assert.equal(s.activationAllowed,false);
});
test('adequate verified planning data yields a bounded design candidate only',()=>{
 const s=check(verified);
 assert.equal(s.status,'DESIGN_FEASIBLE'); assert.equal(s.baselineRate,.04);
 assert.ok(s.requiredPerArm>=900&&s.requiredPerArm<=930); assert.equal(s.estimatedPerArm,5000);
 assert.equal(s.activationAllowed,false); assert.equal(s.publicationAllowed,false);
});
test('verified low volume routes traffic repair, not another experiment proposal',()=>{
 const s=check({...verified,eligibleSubjects:100,primaryConversions:5});
 assert.equal(s.status,'TRAFFIC_REPAIR_REQUIRED'); assert.equal(s.estimatedPerArm,50); assert.ok(s.requiredPerArm>50);
});
test('zero verified outcomes require measurement, not a fictional zero baseline',()=>{
 const s=check({...verified,primaryConversions:0});
 assert.equal(s.status,'MEASUREMENT_REPAIR_REQUIRED'); assert.equal(s.requiredPerArm,null);
});
test('unverified consent, duplicate subjects, wrong scope, immature outcomes fail closed',()=>{
 for(const field of ['cohortReadbackVerified','primaryOutcomeReadbackVerified','consentedNonRobotOnly','distinctSubjectsVerified','sameScopeAndWindowVerified','outcomesMatured']){
  assert.equal(check({...verified,[field]:false}).status,'MEASUREMENT_REPAIR_REQUIRED',field);
 }
});
test('future or stale windows and invalid denominators are not usable',()=>{
 for(const s of [{windowEnd:'2026-12-20T00:00:00Z'},{windowEnd:'2026-12-10T00:00:00Z'},{primaryConversions:10001},{eligibleSubjects:0},{minimumPracticalLift:NaN},{enrollmentDays:365},{primaryMetric:'raw_clicks'}]){
  assert.equal(check({...verified,...s}).status,'MEASUREMENT_REPAIR_REQUIRED');
 }
});
test('Heartbeat reuses source opportunity and routes measurement gaps rather than repeated experiment proposals',()=>{
 const r=tick([]);assert.equal(r.croOpportunities[0].feasibility.status,'MEASUREMENT_REPAIR_REQUIRED');
 assert.equal(r.actions[0].id,'action:growth:pricing-signal');assert.equal(r.actions[0].kind,'PREPARE_CRO_MEASUREMENT_REPAIR');
 assert.equal(r.actions[0].requiresExistingApprovalAndReadback,true);assert.equal(r.publishReady,false);assert.equal(r.revenueVerified,false);
});
test('Heartbeat refuses cross-tenant, cross-page, stale-source or ambiguous snapshots',()=>{
 for(const snaps of [[{...verified,tenantId:'other'}],[{...verified,pageCanonical:'https://www.bedrijfsgeheugen.nl/contact'}],[{...verified,signalEvidenceSource:'ga4:other'}],[verified,verified]]){
  assert.equal(tick(snaps).actions[0].kind,'PREPARE_CRO_MEASUREMENT_REPAIR');
 }
});
test('Heartbeat produces actionable traffic recovery or design handoff, never dispatch',()=>{
 const low=tick([{...verified,eligibleSubjects:100,primaryConversions:5}]);
 assert.equal(low.actions[0].kind,'PREPARE_CRO_TRAFFIC_REPAIR');
 const good=tick([verified]);assert.equal(good.actions[0].kind,'DESIGN_EXPERIMENT');assert.equal(good.actions[0].status,'PROPOSED');
 assert.equal(good.croOpportunities[0].feasibility.activationAllowed,false);assert.equal(good.publishReady,false);
});
test('non-CRO opportunity retains existing action kind',()=>{
 const event2={provider:'search_console',verified:true,evidenceId:'seo-source',signal:{...event.signal,id:'seo-signal',type:'search_opportunity'}};
 assert.equal(tick([], [event2]).actions[0].kind,'DESIGN_EXPERIMENT');
});
const guards=Object.fromEntries(['consent_respected','dismissible','keyboard_accessible','no_blocking_mobile_overlay','no_deceptive_copy','no_sensitive_profiling','one_prompt_per_session','no_duplicate_exposure','rollback_available'].map(k=>[k,true]));
const design={id:'cro:pricing:placement',tenantId:'bedrijfsgeheugen',pageCanonical:canonical,surface:'cta_placement',hypothesis:'Hero placement increases verified qualified leads',falsifier:'No practical improvement after matured sample',primaryMetric:'qualified_leads',sourceEvidenceId:verified.sourceEvidenceId,sourceVerified:true,baselineRate:.04,expectedMinimumLift:.03,ownerAgent:'cro',exposureUnit:'consented-anonymous-subject',minimumPerArm:1000,horizonHours:336,variantIds:['control','hero'],allocationTreatment:.5,assignmentPersistedBeforeExposure:true,existingHeartbeatOwner:'powerhouse-commercial-learning-v1',guardrails:guards,rollbackRef:'git:reviewed-rollback',preRegisteredAt:'2026-12-19T17:00:00Z',trafficEvidence:verified};
test('CTA placement requires same valid source, planned sample and verified feasibility',()=>{
 assert.equal(designCroExperiment(design).state,'PREREGISTERED');
 for(const change of [{trafficEvidence:null},{minimumPerArm:50},{baselineRate:.05},{trafficEvidence:{...verified,sourceEvidenceId:'different'}},{horizonHours:24},{trafficEvidence:{...verified,eligibleSubjects:100,primaryConversions:5}}]){
  assert.equal(designCroExperiment({...design,...change}).state,'DESIGN_BLOCKED');
 }
});
