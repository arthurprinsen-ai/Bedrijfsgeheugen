import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEFAULT_AGENT_TEAM} from '../platform/agents/agent-team.mjs';
import {buildAutonomousInnovationPortfolio} from '../brain/self-improvement/autonomous-innovation-portfolio.mjs';
import {buildAllAgentInnovationDuties,ALL_AGENT_INNOVATION_DUTY_CONTRACT}
  from '../brain/self-improvement/all-agent-innovation-duties.mjs';
import {buildDailySelfEvolutionSnapshot,readDailyGrowthReceipt} from '../scripts/brain/daily-self-evolution.mjs';
import {projectCompoundImprovementProof} from '../netlify/functions/_powerhouse-compound-improvement-proof.mjs';
const at='2026-10-30T12:30:00Z';
const portfolio=buildAutonomousInnovationPortfolio({at});

test('all original and future registered agents get a safe innovation role, never fictitious execution',()=>{
 const r=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM,innovationPortfolio:portfolio,at});
 assert.equal(r.contract,ALL_AGENT_INNOVATION_DUTY_CONTRACT);
 assert.equal(r.status,'ROSTER_COVERED_APPLICATION_EVIDENCE_DUE');
 assert.equal(r.assignedCount,DEFAULT_AGENT_TEAM.length);
 assert.equal(r.agentCount,DEFAULT_AGENT_TEAM.length);
 assert.deepEqual(r.uncoveredAgentIds,[]);
 assert.equal(r.assignments.filter(x=>x.executionState==='ASSIGNED_NOT_EXECUTED').length,DEFAULT_AGENT_TEAM.length);
 assert.equal(r.assignments.every(x=>x.actualApplicationId===null&&x.exactProductionSha===null&&x.verifiedOutcome===null),true);
 assert.equal(r.appliedToNaturalRunVerified,false);
 assert.equal(r.customerOrRevenueUpliftVerified,false);
 assert.equal(r.newSchedulers,0);
 assert.equal(r.newWriters,0);
 const later=[...DEFAULT_AGENT_TEAM,{id:'agent-future-client-ux',domains:['Product','UX'],
   capabilities:['analyze','design','verify'],tasks:[],learningContracts:['outcome.v1']}];
 const newRun=buildAllAgentInnovationDuties({agents:later,innovationPortfolio:portfolio,at});
 assert.equal(newRun.agentCount,DEFAULT_AGENT_TEAM.length+1);
 assert.ok(newRun.assignments.some(x=>x.agentId==='agent-future-client-ux'&&x.canAutonomouslyImplement===true));
});

test('security, social, data, customer, cost specialists retain precise bounds',()=>{
 const r=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM,innovationPortfolio:portfolio,at});
 const byId=Object.fromEntries(r.assignments.map(x=>[x.agentId,x]));
 assert.equal(byId['agent-security'].innovationId,'autonomous-agent-quality-ratchet');
 assert.equal(byId['agent-cost'].innovationId,'autonomous-agent-quality-ratchet');
 assert.equal(byId['agent-website-ux'].innovationId,'adaptive-portal-ux');
 assert.equal(byId['agent-growth-market'].innovationId,'evidence-backed-buyer-problem-discovery');
 assert.equal(byId['agent-social-delivery-recovery'].protectedReleaseRequired,true);
 assert.equal(r.assignments.every(x=>x.sourceProofRequired&&x.existingExclusiveWriterRequired&&x.nextNaturalRunProofRequired),true);
});

test('all original agents contribute to one measured company funnel with one coordinator',()=>{
 const snapshot=buildDailySelfEvolutionSnapshot({now:at});
 const {companyGrowth,assignments,kpiMeasuredCoverage}=snapshot.all_registered_agents_innovation_duty;
 assert.equal(assignments.length,14);
 assert.equal(new Set(assignments.map(x=>x.growthContribution)).size,14);
 assert.equal(companyGrowth.coordinator,'agent-growth-market');
 assert.deepEqual(companyGrowth.objectives.map(x=>x.id),[
   'eligible_human_visits','verified_conversions','qualified_leads','new_paid_customers'
 ]);
 assert.match(companyGrowth.objectives.at(-1).definition,/first independently verified paid order/);
 assert.match(companyGrowth.attributionRule,/Count outcomes once/);
 assert.equal(companyGrowth.assignmentState,'DEFINED_NOT_MEASURED');
 assert.equal(snapshot.all_agent_innovation_contract_enforced,true);
 assert.equal(assignments.every(a=>a.companyMission?.fingerprint===companyGrowth.mission.fingerprint),true);
 assert.equal(kpiMeasuredCoverage,0);
});

test('all specialists receive one priority with named and ordered company handoffs',()=>{
 const missionPortfolio=buildAutonomousInnovationPortfolio({at,cro:{
   humanFlaggedPageviews7d:100,observedCtaEvents7d:0,recordedLeads30d:0
 }});
 const first=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM,innovationPortfolio:missionPortfolio,at});
 const reversed=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM,
  innovationPortfolio:{innovationCandidates:[...missionPortfolio.innovationCandidates].reverse()},at});
 const mission=first.companyGrowth.mission;
 assert.deepEqual(mission,reversed.companyGrowth.mission);
 assert.equal(mission.id,'consented-conversion-recovery');
 assert.equal(mission.decisionMode,'PROPOSE_PROTECTED_CHANGE');
 assert.equal(mission.executionState,'AWAITING_ORIGINAL_HANDOFF');
 assert.deepEqual(mission.stages.map(s=>s.dependsOn),[null,'evidence','decide','deliver']);
 assert.deepEqual(mission.stages.map(s=>s.nextOwner),[
   'agent-growth-market','agent-integration-engineer','agent-performance','agent-data-quality'
 ]);
 assert.equal(new Set(first.assignments.map(a=>a.companyMission.fingerprint)).size,1);
 assert.equal(first.assignments.every(a=>a.companyMission.fingerprint===mission.fingerprint),true);
 assert.equal(mission.originalExecutionOwner,'original SEO Order Engine + CRO Experiment agent');
 assert.equal(mission.consumerReceiptRequired,true);
 const absent=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM,innovationPortfolio:portfolio,at});
 assert.equal(absent.companyGrowth.mission.decisionMode,'MEASURE');
 const partial=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM.filter(a=>a.id!=='agent-growth-market'),
   innovationPortfolio:missionPortfolio,at});
 assert.equal(partial.companyGrowth.mission,null);
});

test('daily mission accepts only the unique current original Brain receipt for the exact revision',async()=>{
 const now='2026-12-03T23:15:00Z';
 const revision='a'.repeat(64);
 const ack={accepted:true,consumer:'original powerhouse-content-orchestrator-140',
   consumed_at:'2026-12-03T23:08:00Z',consumed_revision:revision};
 const row={stage:'ORIGINAL_BRAIN_INPUT_ACCEPTED_WAIT_CRO_OUTCOME',revision,ack,missing:5};
 const env={SUPABASE_URL:'https://adhjwmvyoixzjtmiroln.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'fixture',
  GITHUB_ACTIONS:'true',GITHUB_REF:'refs/heads/main'};
 const read=(rows,options={})=>readDailyGrowthReceipt({now,env,fetchImpl:async(url,request)=>{
   const target=new URL(url);
   assert.equal(target.pathname,'/rest/v1/brain_obligations');
   assert.equal(target.searchParams.get('business_period'),'eq.2026-12-04');
   assert.equal(target.searchParams.get('evidence->>tenant_id'),'eq.bedrijfsgeheugen');
   assert.equal(request.method,'GET');
   return {ok:true,json:async()=>rows};
 },...options});
 const receipt=await read([row]);
 assert.equal(receipt.missingSources,5);
 const duty=buildDailySelfEvolutionSnapshot({now,growthReceipt:receipt}).all_registered_agents_innovation_duty;
 assert.equal(duty.companyGrowth.mission.executionState,row.stage);
 assert.equal(duty.companyGrowth.mission.sourceHandoff.revision,revision);
 assert.equal(duty.companyGrowth.mission.decisionMode,'MEASURE');
 assert.equal(duty.appliedToNaturalRunVerified,false);
 assert.equal(duty.customerOrRevenueUpliftVerified,false);
 for(const rows of [[],[row,row],[{...row,ack:{...ack,consumed_revision:'b'.repeat(64)}}],
   [{...row,ack:{...ack,consumed_at:'2026-12-03T22:59:00Z'}}],[{...row,ack:{...ack,consumer:'other'}}]]){
   assert.equal(await read(rows),null);
 }
 assert.equal(await read([row],{env:{...env,GITHUB_REF:'refs/heads/another'}}),null);
 assert.equal(buildDailySelfEvolutionSnapshot({now}).all_registered_agents_innovation_duty.companyGrowth.mission.executionState,
   'AWAITING_ORIGINAL_HANDOFF');
});

test('unknown, duplicate or unprotected roster and candidate source fail closed',()=>{
 const duplicate=buildAllAgentInnovationDuties({agents:[...DEFAULT_AGENT_TEAM,DEFAULT_AGENT_TEAM[0]],innovationPortfolio:portfolio,at});
 assert.equal(duplicate.status,'UNVERIFIED');
 assert.equal(duplicate.reason,'AGENT_ROSTER_DUPLICATE_OR_MISSING_CAPABILITIES');
 const noSource=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM,innovationPortfolio:null,at});
 assert.equal(noSource.status,'UNVERIFIED');
 const noTime=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM,innovationPortfolio:portfolio,at:'invalid'});
 assert.equal(noTime.status,'UNVERIFIED');
 const violated=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM,innovationPortfolio:{
  innovationCandidates:[{...portfolio.innovationCandidates[0],automaticPromotionAuthorized:true}]
 },at});
 assert.equal(violated.status,'UNVERIFIED');
 assert.deepEqual(violated.assignments,[]);
});

test('original innovation planner is safe with completely absent customer portal data',()=>{
 const absent=buildAutonomousInnovationPortfolio({at});
 assert.equal(absent.contract,'POWERHOUSE_AGENT_AUTONOMOUS_INNOVATION_V1');
 assert.equal(absent.innovationCandidates.length,6);
 assert.equal(absent.innovationCandidates.find(x=>x.id==='adaptive-portal-ux').stage,'MEASUREMENT_OR_SOURCE_REPAIR');
 assert.equal(absent.innovationCandidates.find(x=>x.id==='customer-action-copilot').stage,'MEASUREMENT_OR_SOURCE_REPAIR');
 assert.equal(absent.innovationCandidates.every(x=>x.automaticPromotionAuthorized===false),true);
 const duty=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM,innovationPortfolio:absent,at});
 assert.equal(duty.assignedCount,DEFAULT_AGENT_TEAM.length);
 assert.equal(duty.appliedToNaturalRunVerified,false);
});

test('daily existing self evolution checks every registered agent without new scheduler',()=>{
 const snapshot=buildDailySelfEvolutionSnapshot({now:at});
 assert.equal(snapshot.status,'READY_FOR_DAILY_SELF_EVOLUTION');
 assert.equal(snapshot.all_agent_innovation_contract_enforced,true);
 assert.equal(snapshot.all_registered_agents_innovation_duty.assignedCount,DEFAULT_AGENT_TEAM.length);
 assert.equal(snapshot.all_registered_agents_innovation_duty.appliedToNaturalRunVerified,false);
 assert.equal(snapshot.all_registered_agents_innovation_duty.assignments.length,DEFAULT_AGENT_TEAM.length);
 const workflow=readFileSync('.github/workflows/powerhouse-daily-self-evolution.yml','utf8');
 assert.match(workflow,/node --test tests\/brain-all-agent-innovation-duty-20261030\.test\.mjs/);
 assert.equal((workflow.match(/schedule:/g)||[]).length,1);
 assert.doesNotMatch(workflow,/^  pull_request:/m);
 // Keep the global and all ordinary jobs read-only. Only the existing
 // protected original engineering PR publisher may request repository writes.
 const [readOnlyJobs,originalCodeJob]=workflow.split('\n  original-innovation-code-candidate:\n');
 assert.ok(originalCodeJob,'original engineering code job must exist exactly once');
 assert.match(readOnlyJobs,/^permissions:\n  contents: read\n  actions: read/m);
 assert.doesNotMatch(readOnlyJobs,/^\s*(?:contents|issues|pull-requests): write\s*$/m);
 assert.match(originalCodeJob,/^    permissions:\n      contents: write\n      pull-requests: write\n      actions: read/m);
 assert.equal((workflow.match(/^\s*contents: write\s*$/gm)||[]).length,1);
 assert.equal((workflow.match(/^\s*pull-requests: write\s*$/gm)||[]).length,1);
 assert.doesNotMatch(workflow,/^\s*issues: write\s*$/m);
 assert.match(originalCodeJob,/persist-credentials: false/);
 assert.match(originalCodeJob,/gh pr create/);
 const contract=JSON.parse(readFileSync('config/powerhouse-daily-self-evolution.json','utf8'));
 assert.equal(contract.rules.all_registered_agents_innovation_duty_required,true);
 assert.equal(contract.rules.agent_innovation_assignment_not_execution,true);
});

test('existing original admin-only portal shows all agent assignments and never marks them as paid buyers',()=>{
 const original=readFileSync('netlify/functions/powerhouse-cro-other-data.mjs','utf8');
 const ui=readFileSync('portal-v2/modules/andere-data.js','utf8');
 const api=readFileSync('netlify/functions/_powerhouse-compound-improvement-proof.mjs','utf8');
 assert.match(original,/isPowerhouseAdmin\(user/);
 assert.match(api,/agentDutyCoverage=buildAllAgentInnovationDuties/);
 assert.match(ui,/agentDutyCoverage/);
 assert.match(ui,/ASSIGNED_NOT_EXECUTED|executionState/);
 const r=projectCompoundImprovementProof({at,readStates:{}});
 assert.equal(r.innovationPortfolio.agentDutyCoverage.assignedCount,DEFAULT_AGENT_TEAM.length);
 assert.equal(r.innovationPortfolio.agentDutyCoverage.companyGrowth.mission.decisionMode,'MEASURE');
 assert.equal(r.innovationPortfolio.agentDutyCoverage.appliedToNaturalRunVerified,false);
 assert.equal(r.innovationPortfolio.agentDutyCoverage.customerOrRevenueUpliftVerified,false);
 assert.equal(r.guarantees.newScheduledExecutors,0);
});

test('every original agent has source-bound specialist and common KPI definitions; no metrics inferred from assignments',()=>{
 const r=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM,innovationPortfolio:portfolio,at});
 assert.equal(r.kpiDefinitionCoverage,DEFAULT_AGENT_TEAM.length);
 assert.equal(r.kpiMeasuredCoverage,0);
 assert.equal(r.kpiMeasurementStatus,'INDEPENDENT_HEARTBEAT_READBACK_DUE');
 for(const a of r.assignments){
   assert.equal(a.kpiContract.owner,a.agentId);
   assert.ok(a.kpiContract.metrics.length>=4);
   assert.deepEqual(a.kpiContract.windows,['7d_closed','28d_closed']);
   assert.equal(new Set(a.kpiContract.metrics.map(m=>m.id)).size,a.kpiContract.metrics.length);
   for(const m of a.kpiContract.metrics){
     assert.equal(m.actual,null); assert.equal(m.target,null);
     assert.equal(m.baseline,null); assert.equal(m.denominator,null);
     assert.equal(m.status,'UNKNOWN'); assert.ok(m.definition.length>10);
     assert.ok(['higher','lower'].includes(m.direction));
   }
 }
 assert.ok(r.assignments.find(a=>a.agentId==='agent-growth-market').kpiContract.metrics.some(m=>m.id==='paid_orders'));
 const snapshot=buildDailySelfEvolutionSnapshot({now:at});
 assert.equal(snapshot.all_registered_agents_innovation_duty.kpiDefinitionCoverage,DEFAULT_AGENT_TEAM.length);
});
