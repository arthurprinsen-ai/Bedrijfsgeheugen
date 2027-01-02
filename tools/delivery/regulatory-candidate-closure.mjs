#!/usr/bin/env node
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {pathToFileURL} from 'node:url';

// The regulatory writer used to open a pull request with one changed file. That
// head can never pass admission, and a pull request opened with the Actions
// token does not start its own checks, so every daily candidate waited forever.
// This module builds the complete candidate and releases the writer's own older
// observations. It grants no merge right and relaxes no check.
const STATE='data/regulatory-source-state.json';
const BRANCH=/^writer\/regulatory-source-watch\/(\d+)$/;
const SHA=/^[0-9a-f]{40}$/;
const line=(body,key)=>{const found=String(body||'').split(/\r?\n/).filter(l=>l.startsWith(key+': '));return found.length===1?found[0].slice(key.length+2).trim():null;};

export function buildCandidateFiles({runId,date,state}){
  if(!/^\d+$/.test(String(runId))||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('REGULATORY_CANDIDATE_IDENTITY_INVALID');
  const sources=Object.values(state?.sources||{}).filter(s=>s.checkedAt===state.checkedAt).sort((a,b)=>a.id<b.id?-1:1);
  if(!sources.length)throw Error('REGULATORY_CANDIDATE_WITHOUT_OBSERVATION');
  const key=`${date}-regulatory-source-watch-${runId}`;
  const rows=sources.map(s=>`- ${s.id}: ${s.changed?'visible text changed':'baseline recorded'}, sha256 ${s.contentSha256}`).join('\n');
  const learning={
    fingerprint:`regulatory|source-watch|observation|${runId}`,date,
    compiler:{failure_class:'regulatory_source_observation'},
    root_cause:'Scheduled observation of official regulatory sources; no defect is claimed.',
    prevention_rule:'A changed source text asks for a human review of the regulation register. It is never a legal conclusion.',
    evaluation:{historical_replay:['tests/brain-regulatory-candidate-closure-20270102.test.mjs']},
    evidence:{run_id:String(runId),checked_at:state.checkedAt,sources:sources.map(({id,url,contentSha256,previousSha256,changed})=>({id,url,contentSha256,previousSha256,changed}))}
  };
  return {
    [`brain/learning/${key}.json`]:JSON.stringify(learning,null,2)+'\n',
    [`docs/changes/${key}.md`]:`# Regulatory source observation ${date}\n\n${rows}\n\nA changed text is a reason to review the register, not a legal conclusion.\n`,
    [`docs/development-ledger-events/${key}.md`]:`# Development ledger: regulatory source observation ${date}\n\n- Writer: regulatory-source-watch, run ${runId}\n- Status: candidate, not merged\n- Next: required checks on the exact head, then merge\n`
  };
}

export function buildCandidateBody({runId,baseSha,headSha,paths}){
  if(!SHA.test(baseSha)||!SHA.test(headSha)||!paths.includes(STATE))throw Error('REGULATORY_CANDIDATE_BODY_INVALID');
  const id=`regulatory-source-watch-${runId}`;
  return [
    `Obligation-ID: ${id}`,'Delivery-Lane: automation','Candidate-Type: implementation','Regulatory-Candidate-Type: source-observation',
    `Base-SHA: ${baseSha}`,`Change-Scope: ${paths.join(', ')}`,`Scope-Budget: ${paths.length}`,'Supersedes: none','',
    'Writer-Lease-State: TERMINAL_DELIVERY',`Writer-Lease-Owner: ${id}`,`Writer-Lease-Scope: ${STATE}`,`Writer-Lease-Head: ${headSha}`,
    `Writer-Lease-Main-Epoch: ${baseSha}`,`Writer-Lease-Obligation: ${id}`,'Writer-Lease-NonOwner-Action: DEFER',
    'Writer-Lease-Release: MERGED_AND_PRODUCTION_READBACK_AND_LEARNING_WRITEBACK','',
    'Raw official-source evidence was persisted before this projection candidate.'
  ].join('\n')+'\n';
}

// Only this writer's own, older, unmerged, state-only observations qualify.
// Each candidate carries the full state of every source, so the newest one
// contains what the older ones proposed.
export function planSuperseded(pulls,{number,runId,repo}){
  return pulls.filter(p=>{
    const match=BRANCH.exec(p.head?.ref||'');
    return p.state==='open'&&p.number!==number&&match&&BigInt(match[1])<BigInt(runId)
      &&p.head.repo?.full_name===repo&&p.base?.ref==='main'&&p.user?.login==='github-actions[bot]'
      &&line(p.body,'Writer-Lease-Owner')===`regulatory-source-watch-${match[1]}`
      &&line(p.body,'Writer-Lease-Scope')===STATE&&line(p.body,'Regulatory-Candidate-Type')==='source-observation';
  }).map(p=>({number:p.number,head:p.head.sha,body:p.body.split(/\r?\n/).filter(l=>!/^(Writer-Lease-State|Writer-Lease-Release):/.test(l)).join('\n').trimEnd()
    +`\n\nWriter-Lease-State: RELEASED_SUPERSEDED\nWriter-Lease-Release: SUPERSEDED_BY_NEWER_OBSERVATION\nSuperseded-By: ${number}\n`}));
}

// The weekly interpretation proposes wording or dates for the public compliance
// page. It gets the same complete handoff, but never merges itself: a changed
// date or sentence needs a reader who compares it with the official source.
const INTERPRETATION='data/regelgeving.json';
export function buildInterpretationFiles({runId,date,before,after}){
  if(!/^\d+$/.test(String(runId))||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('REGULATORY_CANDIDATE_IDENTITY_INVALID');
  const key=`${date}-regelgeving-bijwerken-${runId}`;
  const dates=d=>[...new Set((d?.deadlines||[]).map(x=>x.date))].sort();
  const added=dates(after).filter(d=>!dates(before).includes(d)),removed=dates(before).filter(d=>!dates(after).includes(d));
  const textChanged=JSON.stringify([before?.deadlines,before?.omnibusStatus])!==JSON.stringify([after?.deadlines,after?.omnibusStatus]);
  const verdict=textChanged?'REVIEW_REQUIRED: compare every changed line with the official source before merging':'CONFIRMED: same dates found, published wording kept';
  const learning={
    fingerprint:`regulatory|interpretation|${runId}`,date,
    compiler:{failure_class:'regulatory_interpretation_candidate'},
    root_cause:'Scheduled check of the published compliance dates; no defect is claimed.',
    prevention_rule:'Published wording changes only when a date changes, and only after comparison with the official source.',
    evaluation:{historical_replay:['tests/brain-regulation-interpretation-closure-20270102.test.mjs']},
    evidence:{run_id:String(runId),verdict,dates_added:added,dates_removed:removed}
  };
  return {
    [`brain/learning/${key}.json`]:JSON.stringify(learning,null,2)+'\n',
    [`docs/changes/${key}.md`]:`# Compliance dates checked ${date}\n\n${verdict}.\n\n- Dates added: ${added.join(', ')||'none'}\n- Dates removed: ${removed.join(', ')||'none'}\n`,
    [`docs/development-ledger-events/${key}.md`]:`# Development ledger: compliance dates ${date}\n\n- Writer: regelgeving-bijwerken, run ${runId}\n- Status: candidate, not merged\n- ${verdict}\n`
  };
}

export function buildInterpretationBody({runId,baseSha,headSha,sourceStateSha,paths}){
  if(!SHA.test(baseSha)||!SHA.test(headSha)||!paths.includes(INTERPRETATION))throw Error('REGULATORY_CANDIDATE_BODY_INVALID');
  return [
    `Obligation-ID: regulatory-interpretation-${runId}`,'Delivery-Lane: automation','Candidate-Type: implementation','Regulatory-Candidate-Type: interpretation-review',
    `Base-SHA: ${baseSha}`,`Change-Scope: ${paths.join(', ')}`,`Scope-Budget: ${paths.length}`,'Supersedes: none',
    `Source-State-SHA: ${sourceStateSha}`,`Candidate-Head: ${headSha}`,'',
    'Derived interpretation. The change record says CONFIRMED or REVIEW_REQUIRED; the workflow never merges it.'
  ].join('\n')+'\n';
}

export function planOlderInterpretations(pulls,{number,runId,repo}){
  return pulls.filter(p=>{
    const run=/^regulatory-interpretation-(\d+)$/.exec(line(p.body,'Obligation-ID')||'');
    return p.state==='open'&&p.number!==number&&run&&BigInt(run[1])<BigInt(runId)
      &&/^writer\/regelgeving-bijwerken\/[a-f0-9]{16}$/.test(p.head?.ref||'')
      &&p.head.repo?.full_name===repo&&p.base?.ref==='main'&&p.user?.login==='github-actions[bot]'
      &&line(p.body,'Regulatory-Candidate-Type')==='interpretation-review';
  }).map(p=>({number:p.number,head:p.head.sha,body:`${p.body.trimEnd()}\n\nSuperseded-By: ${number}\n`}));
}

// Main accepts only an up-to-date branch. Between opening a candidate and green
// checks main often moves, and nothing else updates an observation, so the
// writer follows its own pull request until it is merged.
const REQUIRED=['test','hygiene / admission','CodeQL javascript-typescript','CodeQL python'];
export function planFollowUp({pr,checks,behindBy,updates,maxUpdates=3}){
  if(pr.merged)return 'MERGED';
  if(pr.state!=='open')return 'CLOSED';
  const latest=REQUIRED.map(name=>checks.filter(c=>c.name===name).sort((a,b)=>b.id-a.id)[0]);
  if(latest.some(c=>c?.status==='completed'&&c.conclusion!=='success'))return 'FAILED';
  if(latest.some(c=>c?.status!=='completed'))return 'WAIT';
  if(behindBy>0)return updates<maxUpdates?'UPDATE':'UPDATE_LIMIT';
  return 'WAIT';
}
export function rebindBody(body,{baseSha,headSha}){
  const swap=(text,key,value)=>{const next=text.replace(new RegExp(`^${key}: .*$`,'m'),`${key}: ${value}`);if(next===text&&!text.includes(`${key}: ${value}`))throw Error(`BODY_FIELD_MISSING:${key}`);return next;};
  return [['Base-SHA',baseSha],['Writer-Lease-Main-Epoch',baseSha],['Writer-Lease-Head',headSha]].reduce((text,[k,v])=>swap(text,k,v),body);
}
const sleep=s=>new Promise(r=>setTimeout(r,s*1000));
async function follow(number,{minutes=75}={}){
  const repo=process.env.GITHUB_REPOSITORY,run=(...a)=>execFileSync('gh',a,{encoding:'utf8',maxBuffer:64e6});
  const gh=(...a)=>JSON.parse(run('api',...a));
  const end=Date.now()+minutes*60000;let updates=0;
  while(Date.now()<end){
    const pr=gh(`repos/${repo}/pulls/${number}`),main=gh(`repos/${repo}/git/ref/heads/main`).object.sha;
    const checks=gh(`repos/${repo}/commits/${pr.head.sha}/check-runs?per_page=100`).check_runs;
    const behindBy=gh(`repos/${repo}/compare/${main}...${pr.head.sha}`).behind_by;
    const step=planFollowUp({pr,checks,behindBy,updates});
    console.log(`FOLLOW:${number}:${pr.head.sha.slice(0,8)}:behind=${behindBy}:${step}`);
    if(step==='MERGED')return;
    if(step==='UPDATE'){
      gh('--method','PUT',`repos/${repo}/pulls/${number}/update-branch`,'-f',`expected_head_sha=${pr.head.sha}`);updates++;
      let next=pr;
      for(let i=0;i<20&&next.head.sha===pr.head.sha;i++){await sleep(3);next=gh(`repos/${repo}/pulls/${number}`);}
      if(next.head.sha===pr.head.sha)throw Error('BRANCH_UPDATE_NOT_OBSERVED');
      // The branch now contains main as it was during the update, which may be newer than read above.
      const baseSha=gh(`repos/${repo}/compare/main...${next.head.sha}`).merge_base_commit.sha;
      const body=rebindBody(pr.body,{baseSha,headSha:next.head.sha});
      gh('--method','PATCH',`repos/${repo}/pulls/${number}`,'-f',`body=${body}`);
      run('workflow','run','required-test.yml','--ref',pr.head.ref,'-f',`pr_number=${number}`,'-f',`base_sha=${baseSha}`,'-f',`head_sha=${next.head.sha}`,'-f',`candidate_branch=${pr.head.ref}`,'-f',`pr_body=${body}`,'-f','pr_labels_json=[]');
      run('workflow','run','codeql.yml','--ref',pr.head.ref);
    }else if(step!=='WAIT')throw Error(`CANDIDATE_NOT_MERGED:${step}:${number}`);
    await sleep(60);
  }
  throw Error(`CANDIDATE_NOT_MERGED:TIMEOUT:${number}`);
}

async function cli([command,...args]){
  const env=process.env;
  const gh=(...a)=>JSON.parse(execFileSync('gh',['api',...a],{encoding:'utf8',maxBuffer:64e6}));
  if(command==='files'){
    const state=JSON.parse(readFileSync(STATE,'utf8'));
    const files=buildCandidateFiles({runId:env.GITHUB_RUN_ID,date:state.checkedAt.slice(0,10),state});
    for(const [path,text] of Object.entries(files)){mkdirSync(dirname(path),{recursive:true});writeFileSync(path,text);console.log(path);}
  }else if(command==='body'){
    process.stdout.write(buildCandidateBody({runId:env.GITHUB_RUN_ID,baseSha:env.BASE_SHA,headSha:env.HEAD_SHA,paths:args}));
  }else if(command==='interpretation-files'){
    const before=JSON.parse(execFileSync('git',['show',`HEAD:${INTERPRETATION}`],{encoding:'utf8'})),after=JSON.parse(readFileSync(INTERPRETATION,'utf8'));
    const files=buildInterpretationFiles({runId:env.GITHUB_RUN_ID,date:after.peildatumISO,before,after});
    for(const [path,text] of Object.entries(files)){mkdirSync(dirname(path),{recursive:true});writeFileSync(path,text);console.log(path);}
  }else if(command==='interpretation-body'){
    process.stdout.write(buildInterpretationBody({runId:env.GITHUB_RUN_ID,baseSha:env.BASE_SHA,headSha:env.HEAD_SHA,sourceStateSha:env.SOURCE_STATE_SHA,paths:args}));
  }else if(command==='release-older'||command==='release-older-interpretations'){
    const older=command==='release-older'?planSuperseded:planOlderInterpretations;
    const owned=command==='release-older'?[STATE]:[INTERPRETATION];
    const repo=env.GITHUB_REPOSITORY,number=Number(args[0]);
    const pulls=gh('--paginate','--slurp',`repos/${repo}/pulls?state=open&base=main&per_page=100`).flat();
    for(const item of older(pulls,{number,runId:env.GITHUB_RUN_ID,repo})){
      const live=gh(`repos/${repo}/pulls/${item.number}`);
      const changed=gh(`repos/${repo}/pulls/${item.number}/files?per_page=100`).map(f=>f.filename);
      const foreign=changed.some(f=>!owned.includes(f)&&!/^(brain\/learning|docs\/changes|docs\/development-ledger-events)\/\d{4}-\d{2}-\d{2}-(regulatory-source-watch|regelgeving-bijwerken)-\d+\.(json|md)$/.test(f));
      if(live.head.sha!==item.head||foreign){console.log(`KEPT:${item.number}`);continue;}
      const closed=gh('--method','PATCH',`repos/${repo}/pulls/${item.number}`,'-f',`body=${item.body}`,'-f','state=closed');
      if(closed.state!=='closed')throw Error(`RELEASE_READBACK_FAILED:${item.number}`);
      console.log(`RELEASED:${item.number}:by:${number}`);
    }
  }else if(command==='follow'){
    await follow(Number(args[0]));
  }else throw Error('UNKNOWN_COMMAND');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await cli(process.argv.slice(2));
