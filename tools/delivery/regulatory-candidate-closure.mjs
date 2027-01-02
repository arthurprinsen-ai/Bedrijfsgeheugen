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

function cli([command,...args]){
  const env=process.env;
  const gh=(...a)=>JSON.parse(execFileSync('gh',['api',...a],{encoding:'utf8',maxBuffer:64e6}));
  if(command==='files'){
    const state=JSON.parse(readFileSync(STATE,'utf8'));
    const files=buildCandidateFiles({runId:env.GITHUB_RUN_ID,date:state.checkedAt.slice(0,10),state});
    for(const [path,text] of Object.entries(files)){mkdirSync(dirname(path),{recursive:true});writeFileSync(path,text);console.log(path);}
  }else if(command==='body'){
    process.stdout.write(buildCandidateBody({runId:env.GITHUB_RUN_ID,baseSha:env.BASE_SHA,headSha:env.HEAD_SHA,paths:args}));
  }else if(command==='release-older'){
    const repo=env.GITHUB_REPOSITORY,number=Number(args[0]);
    const pulls=gh('--paginate','--slurp',`repos/${repo}/pulls?state=open&base=main&per_page=100`).flat();
    for(const item of planSuperseded(pulls,{number,runId:env.GITHUB_RUN_ID,repo})){
      const live=gh(`repos/${repo}/pulls/${item.number}`);
      if(live.head.sha!==item.head||live.changed_files!==1){console.log(`KEPT:${item.number}`);continue;}
      const closed=gh('--method','PATCH',`repos/${repo}/pulls/${item.number}`,'-f',`body=${item.body}`,'-f','state=closed');
      if(closed.state!=='closed')throw Error(`RELEASE_READBACK_FAILED:${item.number}`);
      console.log(`RELEASED:${item.number}:by:${number}`);
    }
  }else throw Error('UNKNOWN_COMMAND');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)cli(process.argv.slice(2));
