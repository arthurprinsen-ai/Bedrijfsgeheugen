import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {compileClosurePlan,compilePrContract} from '../../tools/delivery/integration-bundle-compiler.mjs';
import {evaluateMaterialWritebackClosure} from './material-writeback-closure-guard.mjs';

const SHA=/^[a-f0-9]{40}$/;
const SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PREFIX='writer/weekblog/';
const TEST='tests/brain-weekblog-single-obligation-20261213.test.mjs';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const validSlug=s=>typeof s==='string'&&s.length<=120&&SLUG.test(s);
const slugRequired=s=>{if(!validSlug(s))throw Error('WEEKBLOG_SLUG_INVALID');};
export const weekblogObligation=slug=>{slugRequired(slug);return 'weekblog|publication|'+slug;};

// Input comes from a successful gh api --paginate --slurp on all open main PRs.
// Existing legacy titles and declared scopes are evidence of an unresolved
// obligation, not approval of any content version or authority to retire it.
export function inspectWeekblogInventory({openPulls,slug}={}){
  slugRequired(slug);
  if(!Array.isArray(openPulls)||!openPulls.length||openPulls.some((page,i)=>
    !Array.isArray(page)||page.length>100||(i<openPulls.length-1&&page.length!==100)))
    throw Error('WEEKBLOG_OPEN_INVENTORY_UNPROVEN');
  const pulls=openPulls.flat(),seen=new Set(),blocking=[];
  const article='blog/'+slug+'/index.html',obligation=weekblogObligation(slug);
  for(const p of pulls){
    if(!Number.isSafeInteger(p?.number)||p.number<1||seen.has(p.number)||
      p.state!=='open'||p.base?.ref!=='main'||typeof p.head?.ref!=='string'||
      !p.head.ref||typeof p.title!=='string'||(p.body!=null&&typeof p.body!=='string'))
      throw Error('WEEKBLOG_OPEN_INVENTORY_UNPROVEN');
    seen.add(p.number);
    const legacy=p.title.startsWith('Weekblog candidate: ')?p.title.slice('Weekblog candidate: '.length):'';
    if(p.head.ref.startsWith(PREFIX)&&(!validSlug(legacy)||
      !/^writer\/weekblog\/[a-f0-9]{16}$/.test(p.head.ref)))
      throw Error('WEEKBLOG_LEGACY_IDENTITY_UNPROVEN:'+p.number);
    const body=(p.body||'').split(/\r?\n/);
    const declaresArticle=body.some(l=>l.startsWith('Change-Scope:')&&l.slice(13).split(',').some(v=>v.trim()===article));
    if(legacy===slug||declaresArticle||body.some(l=>l.trim()==='Obligation-ID: '+obligation))
      blocking.push(p.number);
  }
  return Object.freeze({ready:blocking.length===0,obligationId:obligation,
    blocking:Object.freeze(blocking.sort((a,b)=>a-b)),observedOpenPRs:pulls.length});
}

export function prepareWeekblogBundle({slug,baseSha,runId,runAttempt,date,pageId='',materialPaths,rootDir,policy,openPulls}={}){
  slugRequired(slug);
  if(!SHA.test(baseSha??'')||!/^\d+$/.test(String(runId))||!/^\d+$/.test(String(runAttempt))||
     !/^\d{4}-\d{2}-\d{2}$/.test(date??'')||typeof rootDir!=='string'||
     (pageId!==''&&!/^[a-f0-9-]{32,36}$/i.test(pageId??'')))
    throw Error('WEEKBLOG_CANDIDATE_IDENTITY_INVALID');
  const guard=inspectWeekblogInventory({openPulls,slug});
  if(!guard.ready)throw Error('WEEKBLOG_EXISTING_OBLIGATION:'+guard.blocking.join(','));
  const article='blog/'+slug+'/index.html';
  const required=[article,'blog/index.html','blog/rss.xml','sitemap.xml'];
  if(!Array.isArray(materialPaths)||materialPaths.length<4||materialPaths.length>5||
     new Set(materialPaths).size!==materialPaths.length||required.some(p=>!materialPaths.includes(p))||
     materialPaths.some(p=>typeof p!=='string'||(!required.includes(p)&&!/^blog\/[a-z0-9]+(?:-[a-z0-9]+)*\/index\.html$/.test(p))))
    throw Error('WEEKBLOG_MATERIAL_SCOPE_INVALID');
  const material=[...materialPaths].sort();
  const digests=Object.fromEntries(material.map(p=>{
    const f=path.join(rootDir,p);
    // Inspect and read the same opened descriptor, not two path lookups.
    // Reject final-component symlinks and avoid blocking on a FIFO.
    let fd;
    try {
      fd=fs.openSync(f,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
      if(!fs.fstatSync(fd).isFile())throw Error('not a regular file');
      return [p,hash(fs.readFileSync(fd))];
    } catch (error) {
      throw Error('WEEKBLOG_MATERIAL_FILE_INVALID:'+p,{cause:error});
    } finally {
      if(fd!==undefined)fs.closeSync(fd);
    }
  }));
  const stem=date+'-weekblog-'+slug+'-'+runId+'-'+runAttempt;
  const learning='brain/learning/'+stem+'.json',doc='docs/changes/'+stem+'.md',ledger='docs/development-ledger-events/'+stem+'.md';
  const changedPaths=[...material,learning,doc,ledger].sort();
  if(policy?.version!=='POWERHOUSE-INTEGRATION-BUNDLE-v1'||
     policy.writer?.owner!=='powerhouse-terminal-delivery'||
     policy.writer?.maxTerminalWritersPerObligation!==1)throw Error('WEEKBLOG_INTEGRATION_POLICY_INVALID');
  const plan=compileClosurePlan({changedPaths,policy,obligationId:guard.obligationId});
  if(!plan.ready||plan.authority!=='repository-artifacts')throw Error('WEEKBLOG_INTEGRATION_CLOSURE_INCOMPLETE');
  const evidence={state:'CANDIDATE_NOT_RELEASED',base_sha:baseSha,slug,source_page_id:pageId||null,
    source_run:'https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/'+runId,run_attempt:Number(runAttempt),
    material_sha256:digests,existing_open_obligation_count:0,production_readback_verified:false,writer_authority_changed:false,
    historical_candidates:[6267,6319,6342,6390,6412]};
  const record={date,fingerprint:'weekblog|candidate-emission|'+slug+'|'+runId+'|'+runAttempt,maturity:'OBSERVED',
    compiler:{failure_class:'CI',scope:'DELIVERY',machine_enforceable:true,security_sensitive:false},
    root_cause:'Historical Weekblog emission produced run-specific candidates without an open-slug check and omitted required integration closure artifacts.',
    prevention:'Use one stable publication obligation per slug, check complete open-PR inventory before generation and publication, compile the validated material scope plus three closure records, and retain independent protected release and Notion production reconciliation.',
    evaluation:{historical_replay:[TEST],shadow:[TEST],canary:[TEST]},evidence};
  const details='Obligation: '+guard.obligationId+'\n\nBase: '+baseSha+'\n\nSource: '+evidence.source_run+'\n\nMaterial digests (SHA-256):\n'+
    material.map(p=>'- '+p+': '+digests[p]).join('\n')+
    '\n\nCandidate only. Existing original writer and terminal owner retained. No approval, production publication, Notion status change, new writer lease, or independent editorial review is asserted. Protected checks, public readback and production reconciliation remain required.\n';
  const files=[[learning,JSON.stringify(record,null,2)+'\n'],[doc,'# Weekblog candidate\n\n'+details],[ledger,'# Weekblog candidate event\n\n'+details]];
  for(const [f] of files)if(fs.existsSync(path.join(rootDir,f)))throw Error('WEEKBLOG_CLOSURE_PATH_EXISTS:'+f);
  for(const [f,body] of files){
    const target=path.join(rootDir,f);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,body,{flag:'wx'});
  }
  const semantic=evaluateMaterialWritebackClosure({changedPaths,rootDir});
  if(!semantic.ok)throw Error('WEEKBLOG_SEMANTIC_CLOSURE_BLOCKED:'+semantic.missing.join(','));
  const contract=compilePrContract({metadata:{obligationId:guard.obligationId,deliveryLane:'website',
    candidateType:'implementation',baseSha,supersedes:'none'},changedPaths});
  return {obligationId:guard.obligationId,baseSha,changedPaths,body:contract.text+
    '\n\nGecontroleerde candidate uit weekblog. Notion blijft Gepland totdat de wijziging werkelijk is gepromoveerd. Deze workflow merge\'t zichzelf niet.\n\n'+details};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [mode,inventory,output]=process.argv.slice(2);
  const slug=process.env.SLUG;
  const openPulls=JSON.parse(fs.readFileSync(inventory,'utf8'));
  if(mode==='guard'){
    process.stdout.write(JSON.stringify(inspectWeekblogInventory({openPulls,slug}))+'\n');
  }else if(mode==='prepare'){
    const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024});
    const base=git('rev-parse','HEAD').trim();
    if(base!==process.env.BASE_SHA||git('ls-remote','--exit-code','origin','refs/heads/main').split(/\s+/)[0]!==base)
      throw Error('WEEKBLOG_CANDIDATE_BASE_DRIFT');
    const material=fs.readFileSync('/tmp/validated-weekblog-files','utf8').split(/\r?\n/).filter(Boolean).sort();
    const actual=[...new Set([...git('diff','--name-only','-z','HEAD').split('\0'),...git('ls-files','--others','--exclude-standard','-z').split('\0')].filter(Boolean))].sort();
    if(JSON.stringify(actual)!==JSON.stringify(material))throw Error('WEEKBLOG_VALIDATED_SCOPE_DRIFT');
    const plan=prepareWeekblogBundle({slug,baseSha:base,runId:process.env.GITHUB_RUN_ID,runAttempt:process.env.GITHUB_RUN_ATTEMPT,
      date:new Date().toISOString().slice(0,10),pageId:process.env.PAGE_ID||'',rootDir:process.cwd(),
      materialPaths:material,openPulls,policy:JSON.parse(fs.readFileSync('config/powerhouse-integration-bundle-v1.json','utf8'))});
    fs.writeFileSync(output,JSON.stringify(plan)+'\n',{flag:'wx'});
  }else throw Error('WEEKBLOG_PREFLIGHT_MODE_INVALID');
}
