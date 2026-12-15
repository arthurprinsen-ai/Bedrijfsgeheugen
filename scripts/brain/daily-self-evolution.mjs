import fs from 'node:fs';
import path from 'node:path';
import { trustedBrainReadConfig } from './planned-action-review-audit.mjs';
import { DEFAULT_AGENT_TEAM } from '../../platform/agents/agent-team.mjs';
import { buildAutonomousInnovationPortfolio } from '../../brain/self-improvement/autonomous-innovation-portfolio.mjs';
import { buildAllAgentInnovationDuties } from '../../brain/self-improvement/all-agent-innovation-duties.mjs';

const contract = JSON.parse(fs.readFileSync('config/powerhouse-daily-self-evolution.json','utf8'));
const exists = p => fs.existsSync(p);
const walk=(root,out=[])=>{
  if(!exists(root)) return out;
  const s=fs.statSync(root);
  if(s.isFile()){out.push(root);return out;}
  for(const e of fs.readdirSync(root,{withFileTypes:true})){
    if(['node_modules','.git','artifacts'].includes(e.name)) continue;
    walk(path.join(root,e.name),out);
  }
  return out;
};

const growthTimezone='Europe/Amsterdam';
const growthDay=new Intl.DateTimeFormat('sv-SE',{timeZone:growthTimezone});
const growthStage='ORIGINAL_BRAIN_INPUT_ACCEPTED_WAIT_CRO_OUTCOME';

export async function readDailyGrowthReceipt({now,env=process.env,fetchImpl=globalThis.fetch}={}){
  const at=Date.parse(now);
  if(!Number.isFinite(at))return null;
  try{
    const {origin,key}=trustedBrainReadConfig(env);
    if(origin!=='https://adhjwmvyoixzjtmiroln.supabase.co')return null;
    const businessDate=growthDay.format(at);
    const query=new URLSearchParams({
      select:'stage:evidence->>stage,revision:evidence->>source_revision,ack:evidence->consumer_ack,missing:evidence->missing_or_unverified_sources',
      capability_id:'eq.website-seo-dataforseo-ai-cro',
      obligation_type:'eq.GROWTH_SOURCE_DAILY_HANDOFF',
      business_period:'eq.'+businessDate,business_timezone:'eq.'+growthTimezone,
      'evidence->>tenant_id':'eq.bedrijfsgeheugen',
      'evidence->>contract':'eq.original-daily-growth-source-one-loop-v1',
      limit:'2'
    });
    const response=await fetchImpl(origin+'/rest/v1/brain_obligations?'+query,{
      method:'GET',headers:{apikey:key,Authorization:'Bearer '+key,Accept:'application/json'},redirect:'error',
      signal:AbortSignal.timeout(8000)
    });
    if(!response.ok)return null;
    const rows=await response.json();
    if(!Array.isArray(rows)||rows.length!==1)return null;
    const {stage,revision,ack,missing}=rows[0]??{};
    const consumedAt=Date.parse(ack?.consumed_at);
    if(stage!==growthStage||typeof revision!=='string'||!(/^[a-f0-9]{64}$/.test(revision))||
      ack?.accepted!==true||ack.consumed_revision!==revision||
      ack.consumer!=='original powerhouse-content-orchestrator-140'||
      !Number.isFinite(consumedAt)||consumedAt>at||growthDay.format(consumedAt)!==businessDate||
      !Number.isSafeInteger(missing)||missing<0)return null;
    return {businessDate,revision,consumedAt:new Date(consumedAt).toISOString(),missingSources:missing,
      consumer:ack.consumer};
  }catch{
    return null;
  }
}

export function buildDailySelfEvolutionSnapshot({now=new Date().toISOString(),growthReceipt=null}={}){
  const surfaceRows=[];
  for(const [surface,roots] of Object.entries(contract.surfaces)){
    const files=[...new Set(roots.flatMap(root=>walk(root)))].sort();
    surfaceRows.push({surface,roots,files:fileCount(files),missing_roots:roots.filter(r=>!exists(r))});
  }
  const required=[
    ['chat_preflight','scripts/brain/chat-learning-preflight.mjs'],
    ['shared_agent_memory','.github/workflows/shared-agent-memory-tests.yml'],
    ['engineering_learning','.github/workflows/engineering-os-learning.yml'],
    ['autonomous_runtime','scripts/brain/continuous-improvement/run-autonomous-improvement.mjs'],
    ['capability_inventory','scripts/brain/continuous-improvement/capability-inventory.mjs'],
    ['autonomous_engineering_optimizer','scripts/brain/autonomous-engineering-fabric-v3.mjs'],
    ['self_improvement_layer','brain/self-improvement/self-improvement-layer.mjs'],
    ['self_improvement_contract','brain/contracts/self-improvement-layer-v1.json'],
    ['self_improvement_skill','.agents/skills/powerhouse-self-improvement-layer/SKILL.md'],
    ['all_registered_agent_innovation_duties','brain/self-improvement/all-agent-innovation-duties.mjs'],
    ['agent_innovation_portfolio','brain/self-improvement/autonomous-innovation-portfolio.mjs'],
    ['agent_innovation_regression','tests/brain-all-agent-innovation-duty-20261030.test.mjs'],
    ['daily_compound_learning','supabase/migrations/20260929084144_powerhouse_daily_compound_learning_v1.sql'],
    ['whole_brain_daily_audit','.github/workflows/whole-brain-canonical-loop-v2.yml'],
    ['universal_closed_loop_daily_audit','.github/workflows/universal-closed-loop-learning.yml']
  ];
  const controls=required.map(([id,p])=>({id,path:p,present:exists(p)}));
  const missing=controls.filter(x=>!x.present).map(x=>x.id);
  // Read-only and source-controlled evidence; no real production data or execution asserted.
  const candidatePortfolio=buildAutonomousInnovationPortfolio({at:now});
  const agentInnovation=buildAllAgentInnovationDuties({agents:DEFAULT_AGENT_TEAM,innovationPortfolio:candidatePortfolio,at:now});
  const mission=agentInnovation.companyGrowth?.mission;
  if(mission?.id==='consented-conversion-recovery'&&growthReceipt){
    mission.executionState=growthStage;
    mission.sourceHandoff=growthReceipt;
  }
  const agentDutyReady=agentInnovation.status==='ROSTER_COVERED_APPLICATION_EVIDENCE_DUE'&&
    agentInnovation.assignedCount===DEFAULT_AGENT_TEAM.length&&
    Boolean(agentInnovation.companyGrowth?.mission?.fingerprint)&&
    agentInnovation.assignments.every(assignment=>
      assignment.companyMission?.fingerprint===agentInnovation.companyGrowth.mission.fingerprint)&&
    contract.rules?.all_registered_agents_innovation_duty_required===true;
  return {
    fingerprint:contract.version,
    observed_at:now,
    applies_to:contract.applies_to,
    lifecycle:contract.lifecycle,
    optimization_dimensions:contract.optimization_dimensions,
    surfaces:surfaceRows,
    controls,
    missing_controls:missing,
    all_registered_agents_innovation_duty:agentInnovation,
    all_agent_innovation_contract_enforced:agentDutyReady,
    daily_learning_required:contract.cadence.daily_learning_required,
    promotion_policy:{
      evidence_before_promotion:contract.rules.evidence_before_promotion,
      representative_eval_required:contract.rules.representative_eval_required,
      production_readback_required:contract.rules.production_readback_required,
      rollback_required:contract.rules.rollback_required,
      no_change_is_valid_when_champion_remains_best:contract.rules.no_change_is_valid_when_champion_remains_best
    },
    status: missing.length||!agentDutyReady ? 'RECORDED_PENDING_FINAL_DELIVERY_READBACK' : 'READY_FOR_DAILY_SELF_EVOLUTION'
  };
}
function fileCount(files){return files.length;}

if(import.meta.url===`file://${process.argv[1]}`){
  const now=new Date().toISOString();
  const growthReceipt=await readDailyGrowthReceipt({now});
  const snapshot=buildDailySelfEvolutionSnapshot({now,growthReceipt});
  fs.mkdirSync('artifacts/quality',{recursive:true});
  fs.writeFileSync('artifacts/quality/powerhouse-daily-self-evolution.json',JSON.stringify(snapshot,null,2)+'\n');
  fs.writeFileSync('artifacts/quality/powerhouse-all-agent-innovation-duties.json',JSON.stringify(snapshot.all_registered_agents_innovation_duty,null,2)+'\n');
  process.stdout.write(JSON.stringify(snapshot,null,2)+'\n');
  if(snapshot.missing_controls.length||!snapshot.all_agent_innovation_contract_enforced) process.exitCode=2;
}
