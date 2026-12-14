// Native read-only adapter for the existing Recovery Supervisor. No new workflow.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {planRecoveryBatch} from './abre-batch-plan.mjs';
import {observeApprovedWriterPaths} from './recovery-authorization-gate.mjs';
import {createAdaptiveDeliveryPlan} from './adaptive-delivery-engine.mjs';
const exec=promisify(execFile), hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const identity=p=>JSON.stringify([p.number,p.state,p.draft,p.head?.sha,p.head?.ref,p.head?.repo?.full_name,p.base?.sha,p.base?.ref,p.base?.repo?.full_name,p.body??'']);
const same=(a,b)=>identity(a)===identity(b);
const ordered=ps=>ps.map(identity).sort();
// Only internally constructed reasons enter artifacts; never export provider error text.
class SnapshotFailure extends Error {constructor(reason){super(reason);this.reason=reason;}}
const fail=reason=>{throw new SnapshotFailure(reason);};
const diagnosticReason=error=>error instanceof SnapshotFailure?error.reason:'RESPONSE_SHAPE_UNPROVEN';
function arrays(pages){if(!Array.isArray(pages)||!pages.length||pages.some(p=>!Array.isArray(p))||pages.slice(0,-1).some(p=>p.length!==100)||pages.at(-1).length>=100)fail('PAGES_UNPROVEN');return pages.flat();}
// File listings have an independently observed changed_files count; a full final page is valid.
function countedFileArrays(pages,expectedCount){
 if(!Number.isSafeInteger(expectedCount)||expectedCount<1||expectedCount>100||!Array.isArray(pages)||!pages.length||pages.some(p=>!Array.isArray(p)||p.length>100)||pages.slice(0,-1).some(p=>p.length!==100))fail('FILE_PAGES_UNPROVEN');
 const rows=pages.flat();
 if(rows.length!==expectedCount||rows.some(f=>!f||typeof f.filename!=='string'||!f.filename)||new Set(rows.map(f=>f.filename)).size!==rows.length)fail('FILE_COUNT_UNPROVEN');
 return rows;
}
function envelope(pages,key){if(!Array.isArray(pages)||!pages.length||pages.some(p=>!Array.isArray(p[key])||!Number.isSafeInteger(p.total_count)||p.total_count!==pages[0].total_count))fail('ENVELOPE_UNPROVEN');const a=pages.flatMap(p=>p[key]);if(a.length!==pages[0].total_count||new Set(a.map(x=>x.id)).size!==a.length||a.some(x=>!Number.isSafeInteger(x.id)))fail('COUNT_UNPROVEN');return a;}
export async function collectRecoveryBatch({repo,main,prs,brainPolicy,hygienePolicy,adaptivePolicy,read,deadlineMs=45000,concurrency=4}={}){
 const started=Date.now(),globalFailures=[],observations=[];
 const diagnostics=()=>({observedCount:observations.filter(o=>o?.identityVerified).length,incompleteCount:Array.isArray(prs)?prs.length-observations.filter(o=>o?.identityVerified).length:null,failedCandidates:observations.filter(o=>o?.failure).map(o=>({number:o.number,...o.failure})),globalFailures:[...globalFailures]});
 const fallback=reason=>({snapshotDiagnostics:diagnostics(),schema:'abre-batch-plan-v2',status:'INVENTORY_UNPROVEN',reason,mode:'EVIDENCE_ONLY',mutationAuthority:false,mergeAuthority:false,actualMutationBudget:0,openCount:Array.isArray(prs)?prs.length:null});
 if(typeof read!=='function'||!Array.isArray(prs)||prs.length>40||!Number.isSafeInteger(concurrency)||concurrency<1||concurrency>4||!Number.isSafeInteger(deadlineMs)||deadlineMs<1||deadlineMs>60000)return fallback('BOUNDED_SNAPSHOT_REQUIRED');
 const call=async(path,paged=false)=>{
  const remaining=deadlineMs-(Date.now()-started);if(remaining<=0)fail('SNAPSHOT_DEADLINE');
  try{return await read(path,paged,Math.min(8000,remaining));}catch(error){
   if(error instanceof SnapshotFailure)throw error;
   fail('PROVIDER_READ_FAILED');
  }
 };
 const mainRead=()=>call('git/ref/heads/main');let initial;
 try{initial=(await mainRead()).object?.sha;if(initial!==main){globalFailures.push({stage:'MAIN_INITIAL',reason:'MAIN_DRIFT'});return fallback('MAIN_DRIFT');}}catch(error){globalFailures.push({stage:'MAIN_INITIAL',reason:diagnosticReason(error)});return fallback('MAIN_UNPROVEN');}
 let next=0;observations.length=prs.length;
 async function worker(){for(;;){const index=next++;if(index>=prs.length)return;const p=prs[index];let stage='PR_BEFORE';try{
  const before=await call('pulls/'+p.number);if(!same(p,before))fail('PR_IDENTITY_UNPROVEN');
  if(!Number.isSafeInteger(before.changed_files)||before.changed_files<1||before.changed_files>100)fail('PR_SCOPE_UNPROVEN');
  stage='FILES';
  const files=countedFileArrays(await call('pulls/'+p.number+'/files?per_page=100',true),before.changed_files);
  stage='CHECKS';const checks=envelope(await call('commits/'+p.head.sha+'/check-runs?filter=latest&per_page=100',true),'check_runs');
  stage='COMPARE';const cmp=await call('compare/'+main+'...'+p.head.sha);
  if(cmp.base_commit?.sha!==main||!Number.isSafeInteger(cmp.behind_by)||cmp.behind_by<0)fail('COMPARE_UNPROVEN');
  stage='PR_AFTER';const after=await call('pulls/'+p.number);if(!same(before,after)||before.changed_files!==after.changed_files||before.mergeable!==after.mergeable)fail('CANDIDATE_DRIFT');
  observations[index]={number:p.number,identityVerified:true,head:p.head.sha,base:p.base.sha,main,bodyHash:hash(p.body??''),files,changedFiles:before.changed_files,checks,checksComplete:true,mergeable:after.mergeable,behindBy:cmp.behind_by};
 }catch(error){observations[index]={number:p.number,identityVerified:false,failure:{stage,reason:diagnosticReason(error)}};}}}
 await Promise.all(Array.from({length:Math.min(concurrency,prs.length)},()=>worker()));
 let queue=null,complete=false;
 try{
  const statuses=['queued','in_progress','pending','waiting','requested'];const counts=[];const seen=new Set();
  for(const s of statuses){const a=envelope(await call('actions/runs?status='+s+'&per_page=100',true),'workflow_runs');if(a.some(r=>r.status!==s||seen.has(r.id)))fail('QUEUE_SNAPSHOT_DRIFT');a.forEach(r=>seen.add(r.id));counts.push(a.length);}
  queue=Object.fromEntries(['queued','inProgress','pending','waiting','requested'].map((k,i)=>[k,counts[i]]));
 }catch(error){globalFailures.push({stage:'QUEUE',reason:diagnosticReason(error)});}
 let finalStage='INVENTORY_FINAL';
 try{
  const after=arrays(await call('pulls?state=open&base=main&per_page=100',true));
  if(JSON.stringify(ordered(prs))!==JSON.stringify(ordered(after)))fail('INVENTORY_DRIFT');
  finalStage='MAIN_FINAL';if((await mainRead()).object?.sha!==main)fail('MAIN_DRIFT');
  complete=true;
 }catch(error){globalFailures.push({stage:finalStage,reason:diagnosticReason(error)});}
 const report=planRecoveryBatch({repo,main,prs,observations,complete,queue,brainPolicy,hygienePolicy});
 if(report.status!=='BATCH_PLANNED')return {...report,actualMutationBudget:0,snapshotDiagnostics:diagnostics()};
 // Only local, pure preparation: existing impact-driven test plan per independent candidate.
 // No CI launch, no branch mutation, no new lease, no auto-merge.
 const byNumber=new Map(report.candidates.map(c=>[c.number,c]));const prepared=[];
 for(const wave of report.preparationWaves){const results=await Promise.all(wave.map(async n=>{try{const p=byNumber.get(n),plan=createAdaptiveDeliveryPlan({changedPaths:p.paths,policy:adaptivePolicy});return {number:n,head:p.head,main,preparation:'TARGETED_TEST_PLAN_ONLY',risk:plan.risk,tests:plan.tests,unknownPaths:plan.unknownPaths,requiredChecksUnchanged:true};}catch{return {number:n,preparation:'UNPROVEN'};}}));prepared.push(...results);}
 return {...report,prepared,parallelReadWorkers:concurrency,observedCount:observations.filter(o=>o?.identityVerified).length,elapsedMs:Date.now()-started,snapshotDiagnostics:diagnostics()};
}
async function cli(){const [input,output,repo,main]=process.argv.slice(2);let report;
 try{if(!/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(repo??''))throw Error('REPO_UNPROVEN');const json=async p=>JSON.parse(await readFile(p,'utf8'));const read=async(path,paged,timeout)=>{const args=['api',...(paged?['--paginate','--slurp']:[]),'repos/'+repo+'/'+path];let stdout;try{({stdout}=await exec('gh',args,{timeout,maxBuffer:16000000,env:process.env}));}catch(error){
  if(error?.killed===true&&error?.signal==='SIGTERM')fail('PROVIDER_READ_TIMEOUT');
  fail('PROVIDER_READ_FAILED');
 }try{return JSON.parse(stdout);}catch{fail('PROVIDER_RESPONSE_INVALID');}};
 report=await collectRecoveryBatch({repo,main,prs:await json(input),brainPolicy:await json('config/brain-delivery-system.json'),hygienePolicy:await json('config/powerhouse-delivery-hygiene-v1.json'),adaptivePolicy:await json('config/powerhouse-adaptive-delivery-v1.json'),read});
 const policy=await json('config/brain-writer-approved-paths.json');report.authorization=observeApprovedWriterPaths(policy);
 }catch{report={schema:'abre-batch-plan-v2',status:'INVENTORY_UNPROVEN',mode:'EVIDENCE_ONLY',mutationAuthority:false,actualMutationBudget:0};}
 await mkdir(dirname(output),{recursive:true});await writeFile(output,JSON.stringify(report,null,2)+'\n');console.log('ABRE_BATCH_EVIDENCE:'+JSON.stringify({status:report.status,openCount:report.openCount??null,observedCount:report.observedCount??null,clusters:report.clusters?.length??0,preparationWaves:report.preparationWaves?.length??0,mutationAuthority:false,actualMutationBudget:0}));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await cli();
