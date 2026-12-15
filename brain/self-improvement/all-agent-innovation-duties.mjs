/**
 * One canonical *assignment projection* for original Powerhouse agents.
 * Assignment != natural execution, deployed code, customer task or paid order.
 * No scheduler, external action, storage, new team or authority is created.
 */
export const ALL_AGENT_INNOVATION_DUTY_CONTRACT='POWERHOUSE_ALL_AGENT_INNOVATION_DUTY_V1';

const growthContributions=Object.freeze({
  'agent-integration-engineer':'Deliver the smallest protected fix for a verified funnel bottleneck.',
  'agent-code-quality':'Catch regressions in visitor, CTA, lead and payment attribution before release.',
  'agent-reliability':'Restore broken funnel handoffs and confirm the original consumer received them.',
  'agent-security':'Protect consent and tenant boundaries so growth signals can be used responsibly.',
  'agent-cost':'Compare realized cost per qualified lead and first paid customer.',
  'agent-performance':'Link measured load and latency improvements to completion of visitor tasks.',
  'agent-data-quality':'Verify source, identity, bot filtering and deduplication at every stage.',
  'agent-website-ux':'Test one reversible improvement to a consented, measurable conversion path.',
  'agent-seo-content':'Bring relevant human visitors through SEO, content and social referrals and verify lead attribution.',
  'agent-growth-market':'Prioritize the evidenced bottleneck, compare the incumbent and challenger, and verify customer outcomes.',
  'agent-integration-composio':'Verify CRM and provider readback against the original conversion identity.',
  'agent-social-delivery-recovery':'Restore original publication proof and reconcile attributable visits with the content owner.',
  'agent-governance-ai-act':'Verify applicable consent, transparency and evidence controls on proposed growth actions.',
  'agent-product-opportunity':'Use qualified lead and customer evidence to validate offer fit and realized customer value.'
});

const companyGrowthObjectives=Object.freeze([
  Object.freeze({id:'eligible_human_visits',definition:'Attributed human visits from eligible first-party or provider observations.'}),
  Object.freeze({id:'verified_conversions',definition:'Deduplicated observed conversions with attributable eligible visits and original event proof.'}),
  Object.freeze({id:'qualified_leads',definition:'Distinct eligible leads qualified in the original commercial workflow.'}),
  Object.freeze({id:'new_paid_customers',definition:'Distinct customer identities with a first independently verified paid order.'})
]);

// KPI definitions are part of the existing assignment projection, not a metrics store.
// Never infer numerical results from assignment coverage. The original Heartbeat
// consumer owns observations, denominators, window and source proof.
const specialistKpis=[["agent-integration-engineer","verified_production_innovations","count","protected release + original operation production readback","higher"],["agent-integration-engineer","verified_outcome_rate","percent","independent Heartbeat measured outcomes / matured original innovation obligations","higher"],["agent-code-quality","escaped_defect_rate","percent","original quality events escaped to production / reviewed releases","lower"],["agent-reliability","recovery_duration_p95","minutes","original failure registry detection-to-verified-recovery timestamps","lower"],["agent-security","open_critical_findings","count","original current independently verified security findings","lower"],["agent-cost","cost_per_verified_outcome","EUR/outcome","original realized cost / verified outcome count","lower"],["agent-performance","p95_latency","ms","original representative runtime latency telemetry","lower"],["agent-data-quality","source_completeness","percent","original required source fields verified / required fields","higher"],["agent-website-ux","task_success_rate","percent","original representative consented task successes / eligible tasks","higher"],["agent-seo-content","qualified_organic_leads","count","original attributed consent-eligible qualified organic leads","higher"],["agent-growth-market","paid_orders","count","original independently verified paid orders with attribution","higher"],["agent-integration-composio","verified_transfer_rate","percent","original provider-readback verified transfers / eligible due transfers","higher"],["agent-social-delivery-recovery","verified_publication_rate","percent","original due publication obligations with independent provider proof / eligible due obligations","higher"],["agent-governance-ai-act","verified_control_coverage","percent","original applicable controls independently evidenced / applicable controls","higher"],["agent-product-opportunity","verified_value_opportunities","count","original opportunities with independently measured realized customer value","higher"]];
const sharedKpis=[
 ['independent_outcome_rate','percent','original matured duties with independent effect proof / eligible matured duties','higher'],
 ['on_time_delivery_rate','percent','original due duties independently verified by deadline / eligible due duties','higher'],
 ['applied_learning_rate','percent','original due learning obligations with next-natural-run proof / eligible due learning obligations','higher']
];
export function originalAgentKpiContract(agentId){
  const rows=[...sharedKpis,...specialistKpis.filter(r=>r[0]===agentId).map(r=>r.slice(1))];
  return {version:'original-agent-kpi-20261124-v1',owner:agentId,source:'existing ONE BRAIN and Heartbeat',
    windows:['7d_closed','28d_closed'],measurementStatus:'SOURCE_READBACK_DUE',
    metrics:rows.map(([id,unit,definition,direction])=>({id,unit,definition,direction,
      actual:null,baseline:null,target:null,denominator:null,observedAt:null,sourceRef:null,
      status:'UNKNOWN',targetPolicy:'original owner sets evidence-based target after comparable baseline'})),
    assignmentIsNotMeasurement:true,independentProofRequired:true};
}

const domainMatches={
  'consented-conversion-recovery':['Website','UX','SEO','Growth','Commercial','Data','Data Quality','Integration','Automation'],
  'next-natural-agent-learning':['Product','Operations','Data','Growth','Commercial','Reliability','Quality'],
  'customer-action-copilot':['Product','Strategy','Opportunity','Market','Data','Website','UX'],
  'adaptive-portal-ux':['Website','UX','Product','Performance','Data','Data Quality'],
  'autonomous-agent-quality-ratchet':['Reliability','Operations','Security','Trust','Governance','AI Act','Cost','Performance','Data Quality'],
  'evidence-backed-buyer-problem-discovery':['Growth','Market','Commercial','Strategy','Opportunity','Content','SEO']
};
const missionStages=Object.freeze([
  {id:'evidence',owner:'agent-data-quality',support:['agent-seo-content','agent-integration-composio','agent-social-delivery-recovery'],
    requiredOutput:'Comparable source, baseline, attribution window and known gaps'},
  {id:'decide',owner:'agent-growth-market',support:['agent-product-opportunity','agent-cost','agent-governance-ai-act'],
    requiredOutput:'One evidence-backed bottleneck and a decision to measure, test or request a bounded change'},
  {id:'deliver',owner:'agent-integration-engineer',support:['agent-website-ux','agent-code-quality','agent-security','agent-reliability'],
    requiredOutput:'Exact candidate and existing writer receipt, or a supported decision to hold'},
  {id:'verify',owner:'agent-performance',support:[],
    requiredOutput:'Independent ONE BRAIN and Heartbeat readback, observed outcome and learning for the next run'}
]);

const decisionMode={
  MEASUREMENT_OR_SOURCE_REPAIR:'MEASURE',
  HYPOTHESIS_EVALUATION_DUE:'EVALUATE_HYPOTHESIS',
  BOUNDED_OWNER_BUILD_CANDIDATE:'PROPOSE_PROTECTED_CHANGE'
};

function sharedGrowthMission(candidates,agentIds){
  if(!missionStages.every(stage=>agentIds.has(stage.owner)))return null;
  const ranked=candidates.filter(candidate=>typeof candidate.attentionRank==='number'&&Number.isFinite(candidate.attentionRank)).sort((a,b)=>
    b.attentionRank-a.attentionRank||a.id.localeCompare(b.id));
  const selected=ranked[0];
  if(!selected)return null;
  const stages=missionStages.map((stage,index)=>({
    id:stage.id,owner:stage.owner,support:stage.support.filter(id=>agentIds.has(id)),
    dependsOn:missionStages[index-1]?.id??null,
    nextOwner:missionStages[index+1]?.owner??missionStages[0].owner,
    requiredOutput:stage.requiredOutput
  }));
  return {
    id:selected.id,fingerprint:selected.fingerprint,reason:selected.reason,
    decisionMode:decisionMode[selected.stage],targetMetric:selected.primaryOutcome,
    originalExecutionOwner:selected.owner,stages,
    intakeStage:stages[0].id,executionState:'AWAITING_ORIGINAL_HANDOFF',
    sourceRevisionRequired:true,consumerReceiptRequired:true,independentOutcomeRequired:true
  };
}

const validId=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9._-]{2,100}$/.test(x);
const safeDate=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&Date.parse(x)>0;
const invalid=(reason,observedAt=null)=>({
  contract:ALL_AGENT_INNOVATION_DUTY_CONTRACT,status:'UNVERIFIED',
  reason,observedAt,agentCount:null,assignedCount:0,uncoveredAgentIds:[],
  assignments:[],appliedToNaturalRunVerified:false,customerOrRevenueUpliftVerified:false
});
export function buildAllAgentInnovationDuties({agents=[],innovationPortfolio=null,at=new Date().toISOString()}={}){
  if(!safeDate(at)||!Array.isArray(agents)||!Array.isArray(innovationPortfolio?.innovationCandidates))
    return invalid('ROSTER_PORTFOLIO_OR_TIME_UNAVAILABLE');
  const when=new Date(Date.parse(at)).toISOString();
  const seen=new Set();
  const candidates=innovationPortfolio.innovationCandidates;
  if(!candidates.length)return invalid('NO_EXISTING_INNOVATION_CANDIDATES',when);
  const candidateIds=new Set();
  for(const candidate of candidates){
    if(!validId(candidate?.id)||candidateIds.has(candidate.id)||
      !validId(candidate?.fingerprint?.split('|')[2])||
      !['MEASUREMENT_OR_SOURCE_REPAIR','BOUNDED_OWNER_BUILD_CANDIDATE','HYPOTHESIS_EVALUATION_DUE'].includes(candidate?.stage)||
      candidate.automaticPromotionAuthorized!==false)
      return invalid('INNOVATION_SOURCE_IDENTITY_OR_RELEASE_GUARD_UNVERIFIED',when);
    candidateIds.add(candidate.id);
  }
  const assignments=[];
  for(const agent of agents){
    if(!validId(agent?.id)||seen.has(agent.id)||!Array.isArray(agent.domains)||!agent.domains.length||
       !Array.isArray(agent.capabilities)||!agent.capabilities.length)
      return invalid('AGENT_ROSTER_DUPLICATE_OR_MISSING_CAPABILITIES',when);
    seen.add(agent.id);
    const domains=new Set(agent.domains.filter(d=>typeof d==='string'));
    const scored=candidates.map(candidate=>{
      const eligible=domainMatches[candidate.id]||[];
      const overlap=eligible.filter(domain=>domains.has(domain)).length+
        (candidate.id==='adaptive-portal-ux'&&domains.has('UX')?2:0);
      const canAct=agent.capabilities.some(x=>['create','optimize','experiment','recover','design','integrate','research','harden','audit','verify','govern','diagnose','analyze','measure','validate','reconcile','prioritize'].includes(x));
      return {candidate,overlap,canAct};
    }).filter(x=>x.overlap>0&&x.canAct).sort((a,b)=>
      b.overlap-a.overlap||Number(b.candidate.attentionRank||0)-Number(a.candidate.attentionRank||0)||
      a.candidate.id.localeCompare(b.candidate.id));
    // Every active/future registered specialist has at least a security/reliability
    // contribution. Do not infer domain authorization to mutate other components.
    const selection=scored[0]?.candidate??candidates.find(x=>x.id==='autonomous-agent-quality-ratchet');
    if(!selection)return invalid('NO_SAFE_ORIGINAL_AGENT_DUTY',when);
    const overlap=scored[0]?.overlap??0;
    assignments.push({
      agentId:agent.id,
      kpiContract:originalAgentKpiContract(agent.id),
      growthContribution:growthContributions[agent.id]??'Investigate evidence and route a supported growth bottleneck within the registered role.',
      originalDomains:[...domains].sort(),
      innovationId:selection.id,
      innovationFingerprint:selection.fingerprint,
      originalOwner:selection.owner,
      responsibility:overlap>0?'PROPOSE_BUILD_OR_VERIFY_WITHIN_ORIGINAL_ROLE':'CROSS_DOMAIN_QUALITY_AND_SECURITY_REVIEW_ONLY',
      evidenceState:selection.stage,
      executionState:'ASSIGNED_NOT_EXECUTED',
      canAutonomouslyImplement:Boolean(overlap>0&&agent.capabilities.some(x=>
        ['create','optimize','experiment','recover','design','integrate','harden'].includes(x))),
      sourceProofRequired:true,
      existingExclusiveWriterRequired:true,
      protectedReleaseRequired:true,
      nextNaturalRunProofRequired:true,
      independentCustomerValueOrPaidOrderProofRequired:true,
      noNewScheduler:true,
      originalCodePath:selection.existingAuthority,
      nextAction:selection.implementationBrief,
      actualApplicationId:null,
      exactProductionSha:null,
      verifiedOutcome:null
    });
  }
  const mission=sharedGrowthMission(candidates,seen);
  const sorted=assignments.sort((a,b)=>a.agentId.localeCompare(b.agentId));
  if(mission){
    for(const assignment of sorted){
      const stage=mission.stages.find(item=>item.owner===assignment.agentId||item.support.includes(assignment.agentId))??mission.stages[0];
      assignment.companyMission={fingerprint:mission.fingerprint,stage:stage.id,
        accountableAgent:stage.owner,nextOwner:stage.nextOwner,dependsOn:stage.dependsOn};
    }
  }
  return {
    contract:ALL_AGENT_INNOVATION_DUTY_CONTRACT,
    status:'ROSTER_COVERED_APPLICATION_EVIDENCE_DUE',
    reason:'Assignments cover current source-controlled agent roster, not actual natural execution or skill consumption.',
    observedAt:when,
    agentCount:agents.length,
    assignedCount:sorted.length,
    kpiDefinitionCoverage:sorted.filter(x=>x.kpiContract.metrics.length>=3).length,
    kpiMeasuredCoverage:0,
    kpiMeasurementStatus:'INDEPENDENT_HEARTBEAT_READBACK_DUE',
    companyGrowth:{
      coordinator:'agent-growth-market',
      measurementOwner:'existing ONE BRAIN and Heartbeat',
      assignmentState:'DEFINED_NOT_MEASURED',
      objectives:companyGrowthObjectives,
      mission,
      hypothesisRule:'Use a comparable closed 7d or 28d baseline and improve the largest evidenced conversion loss. Compare an incumbent and a reversible challenger with a holdout where feasible.',
      attributionRule:'Count outcomes once for the company by original tenant, source and outcome identity. Record contribution per agent without summing it as additional outcomes.',
      handoffRule:'Transfer the evidence and next action under the original source revision and correlation to the named owner. Verify consumer receipt and apply measured learning on the next natural run.'
    },
    uncoveredAgentIds:[],
    assignments:sorted,
    appliedToNaturalRunVerified:false,
    customerOrRevenueUpliftVerified:false,
    newSchedulers:0,
    newWriters:0,
    source:'original platform/agents/agent-team.mjs and ONE BRAIN innovation read-only portfolio'
  };
}
