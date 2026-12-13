// Existing Recovery Supervisor: evidence-only grouping, never a writer grant.
import { createHash } from 'node:crypto';
import { deriveHygieneConflictContracts } from './delivery-hygiene.mjs';
import { assessQueuePressure, classifyDeliveryImpact, AGENT_DELIVERY_DEFAULTS } from './predictive-controller.mjs';
import { recoveryBudget } from './adaptive-recovery-capacity.mjs';
const SHA=/^[a-f0-9]{40}$/;
const STATES=new Set(['queued','in_progress','pending','waiting','requested','completed']);
const GATES=['test','hygiene / admission','CodeQL javascript-typescript','CodeQL python'];
const field=(body,key)=>{const a=String(body??'').split(/\r?\n/).filter(x=>x.startsWith(key+':'));return a.length===1?a[0].slice(key.length+1).trim():null;};
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const validPath=x=>typeof x==='string'&&x.length>0&&!/[\x00-\x1f\x7f]/.test(x)&&!x.startsWith('/')&&x.split('/').every(y=>y&&y!=='.'&&y!=='..');
const overlap=(a,b)=>a.some(x=>b.includes(x));
function classify(p,observation,main,repo,brainPolicy,hygienePolicy){
 const b=p.body??'',owner=field(b,'Writer-Lease-Owner'),obligation=field(b,'Obligation-ID');
 const identity={number:p.number,head:p.head.sha,base:p.base.sha,main,branch:p.head.ref,bodyHash:hash(b),owner,obligation};
 const result={...identity,causes:[],paths:[],contracts:[],knownImpact:false,independentPreparation:false,mutationAuthority:false};
 const add=(family,key,evidence)=>result.causes.push({family,key,evidence});
 const complete=observation?.identityVerified===true&&observation.head===identity.head&&observation.base===identity.base&&observation.main===main&&observation.bodyHash===identity.bodyHash;
 if(!complete){add('EVIDENCE','SNAPSHOT_INCOMPLETE',{head:identity.head});return result;}
 const files=observation.files;
 if(Array.isArray(files)&&Number.isSafeInteger(observation.changedFiles)&&files.length===observation.changedFiles&&files.length>0&&files.every(f=>validPath(f.filename)&&(f.previous_filename==null||validPath(f.previous_filename)))&&new Set(files.map(f=>f.filename)).size===files.length){
  result.paths=[...new Set(files.flatMap(f=>[f.filename,...(f.previous_filename?[f.previous_filename]:[])]))].sort();
  const impact=classifyDeliveryImpact(result.paths);result.contracts=[...new Set([...deriveHygieneConflictContracts(result.paths,brainPolicy,hygienePolicy),...(impact.crossLaneContracts??[])])].sort();
  result.knownImpact=Array.isArray(impact.unknownPaths)&&impact.unknownPaths.length===0&&!result.contracts.includes('unscoped-test-impact');
 }else add('EVIDENCE','FILE_INVENTORY_UNPROVEN',{head:identity.head});
 const state=field(b,'Writer-Lease-State'),leaseHead=field(b,'Writer-Lease-Head'),epoch=field(b,'Writer-Lease-Main-Epoch');
 if(!owner||!obligation||!['TERMINAL_DELIVERY','MAIN_SYNC'].includes(state)||leaseHead!==identity.head||field(b,'Writer-Lease-Obligation')!==obligation||!SHA.test(epoch??''))add('AUTHORIZATION','EXACT_WRITER_LEASE_UNPROVEN',{head:identity.head});
 else if(epoch!==main)add('AUTHORIZATION','STALE_LEASE_EPOCH',{epoch,main});
 if(field(b,'Regulatory-Candidate-Type')==='source-observation'&&result.paths.length===1&&result.paths[0]==='data/regulatory-source-state.json')add('SOURCE','REGULATORY_SOURCE_CLOSURE_INCOMPLETE',{path:result.paths[0]});
 if(observation.mergeable===false)add('CONTENT_CONFLICT','MERGE_CONFLICT_OBSERVED',{head:identity.head,main});
 if(Number.isSafeInteger(observation.behindBy)&&observation.behindBy>0)add('MAIN_DRIFT','MAIN_DRIFT_OBSERVED',{behindBy:observation.behindBy,main});
 const checks=observation.checks;
 if(observation.checksComplete===true&&Array.isArray(checks)&&checks.every(c=>c.head_sha===identity.head&&STATES.has(c.status)&&Number.isSafeInteger(c.id))&&new Set(checks.map(c=>c.id)).size===checks.length){
  for(const name of GATES){const matches=checks.filter(c=>c.name===name&&c.app?.id===15368);if(matches.length!==1){add('EVIDENCE','GATE_OBSERVATION_UNPROVEN:'+name,{head:identity.head});continue;}const c=matches[0];if(c.status==='completed'&&c.conclusion!=='success')add('CI','GATE_CONCLUSION:'+name+':'+String(c.conclusion??'unknown'),{checkId:c.id,head:identity.head});}
 }else add('EVIDENCE','GATE_INVENTORY_UNPROVEN',{head:identity.head});
 // Group signatures are observed blocker classes, never proof of a shared causal root.
 // Exact root fingerprints must come from the original trusted failure registry.
 result.independentPreparation=result.knownImpact&&Boolean(owner&&obligation)&&p.draft===false&&p.head.repo?.full_name===repo&&typeof observation.mergeable==='boolean'&&result.causes.length>0;
 return result;
}
export function planRecoveryBatch({repo,main,prs,observations,complete,queue,brainPolicy,hygienePolicy}={}){
 const report=(status,extra={})=>({schema:'abre-batch-plan-v2',status,mode:'EVIDENCE_ONLY',mutationAuthority:false,mergeAuthority:false,rootCauseEquivalenceProven:false,...extra});
 if(complete!==true||typeof repo!=='string'||!SHA.test(main??'')||!Array.isArray(prs)||!Array.isArray(observations)||!brainPolicy||!Array.isArray(brainPolicy.conflictContracts)||!hygienePolicy||!Array.isArray(hygienePolicy.deliveryControlPlanePaths)||prs.some(p=>!Number.isSafeInteger(p?.number)||p.number<1||p.state!=='open'||p.base?.ref!=='main'||p.base?.repo?.full_name!==repo||!SHA.test(p.base?.sha??'')||!SHA.test(p.head?.sha??'')||!p.head?.ref)||new Set(prs.map(p=>p.number)).size!==prs.length||observations.some(o=>!o||!prs.some(p=>p.number===o.number))||new Set(observations.map(o=>o?.number)).size!==observations.length)return report('INVENTORY_UNPROVEN');
 const rows=prs.map(p=>classify(p,observations.find(o=>o.number===p.number),main,repo,brainPolicy,hygienePolicy));
 const clusters=new Map();for(const p of rows)for(const c of p.causes){const key=c.family+'|'+c.key;if(!clusters.has(key))clusters.set(key,{family:c.family,signature:c.key,prs:[],proofLevel:'OBSERVED_BLOCKER_CLASS_NOT_SHARED_ROOT'});clusters.get(key).prs.push(p.number);}
 const conflict=(a,b)=>!a.knownImpact||!b.knownImpact||a.owner===b.owner||a.obligation===b.obligation||overlap(a.paths,b.paths)||overlap(a.contracts,b.contracts);
 const edges=[];for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++)if(conflict(rows[i],rows[j]))edges.push([rows[i].number,rows[j].number]);
 const waves=[];const deferred=[];for(const p of rows){if(!p.independentPreparation){deferred.push(p.number);continue;}let wave=waves.find(w=>w.length<AGENT_DELIVERY_DEFAULTS.maxParallelNonConflicting&&w.every(q=>!conflict(p,q)));if(!wave){wave=[];waves.push(wave);}wave.push(p);}
 const queueValid=queue&&['queued','inProgress','pending','waiting','requested'].every(k=>Number.isSafeInteger(queue[k])&&queue[k]>=0);
 const pressure=queueValid?assessQueuePressure({...queue,projectedNewRuns:0}):null;
 const advisoryBudget=pressure?.state==='HEALTHY'?recoveryBudget({activeRuns:pressure.active,max:1}):0;
 return report('BATCH_PLANNED',{repo,main,openCount:rows.length,clusters:[...clusters.values()].sort((a,b)=>a.family.localeCompare(b.family)||a.signature.localeCompare(b.signature)),candidates:rows,conflictEdges:edges,preparationWaves:waves.map(w=>w.map(p=>p.number)),deferred,pressure,advisoryBudget,actualMutationBudget:0,existingSupervisorMutationBudgetUnchanged:true,exclusivePromotionAuthorityProven:false});
}
