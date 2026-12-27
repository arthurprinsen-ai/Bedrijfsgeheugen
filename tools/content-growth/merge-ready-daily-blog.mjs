#!/usr/bin/env node
// GitHub does not evaluate auto-merge after required checks that ran by workflow_dispatch.
// The publisher starts those checks itself, so it also finishes the merge itself, on the exact
// verified head and through the normal protected endpoint. Branch protection still decides.
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

export const REQUIRED=['test','hygiene / admission','CodeQL javascript-typescript','CodeQL python'];
const ACTIONS_APP=15368;

export function mergeDecision({pr,date,repository,behind,checkRuns}) {
  if(pr.merged)return 'MERGED';
  if(pr.state!=='open')return 'CLOSED';
  // Closing the pull request, making it a draft or switching off auto-merge is a human hold.
  if(pr.draft||!pr.auto_merge)return 'HOLD';
  if(pr.head.ref!==`automation/powerhouse-blog-${date}`||pr.head.repo?.full_name?.toLowerCase()!==repository.toLowerCase()||pr.base.ref!=='main')return 'IDENTITY_MISMATCH';
  if(behind>0)return 'BEHIND';
  const latest=REQUIRED.map(name=>checkRuns.filter(run=>run.name===name&&run.app?.id===ACTIONS_APP&&run.head_sha===pr.head.sha)
    .sort((a,b)=>Date.parse(a.started_at||0)-Date.parse(b.started_at||0)).at(-1));
  if(latest.some(run=>run?.status==='completed'&&run.conclusion!=='success'))return 'FAILED';
  return latest.every(run=>run?.conclusion==='success')?'READY':'PENDING';
}

export async function mergeWhenReady({read,merge,wait,attempts=75}) {
  let decision='PENDING';
  for(let i=0;i<attempts;i++){
    const state=await read();
    decision=mergeDecision(state);
    if(decision==='READY')return await merge(state.pr.head.sha)?'MERGED':'MERGE_REFUSED';
    if(decision!=='PENDING')return decision;
    if(i<attempts-1)await wait();
  }
  return decision;
}

async function main() {
  const [number,date]=process.argv.slice(2), repository=process.env.GITHUB_REPOSITORY;
  if(!/^\d+$/.test(number||'')||!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!repository)throw new Error('DAILY_BLOG_MERGE_INPUT_INVALID');
  const api=(...args)=>JSON.parse(execFileSync('gh',['api',...args],{encoding:'utf8',maxBuffer:32*1024*1024}));
  const root=`repos/${repository}`;
  const result=await mergeWhenReady({
    read:async()=>{
      const pr=api(`${root}/pulls/${number}`), main=api(`${root}/git/ref/heads/main`).object.sha;
      const behind=pr.state==='open'?api(`${root}/compare/${main}...${pr.head.sha}`).behind_by:0;
      const checkRuns=REQUIRED.flatMap(name=>api(`${root}/commits/${pr.head.sha}/check-runs?per_page=100&check_name=${encodeURIComponent(name)}`).check_runs);
      return {pr,date,repository,behind,checkRuns};
    },
    merge:async sha=>{
      try{return api('--method','PUT',`${root}/pulls/${number}/merge`,'-f','merge_method=squash','-f',`sha=${sha}`).merged===true;}
      catch{return false;}
    },
    wait:()=>new Promise(resolve=>setTimeout(resolve,20000))
  });
  console.log(`DAILY_BLOG_MERGE:${number}:${result}`);
  if(process.env.GITHUB_OUTPUT)(await import('node:fs')).appendFileSync(process.env.GITHUB_OUTPUT,`result=${result}\n`);
  if(['FAILED','PENDING','IDENTITY_MISMATCH'].includes(result)){console.log(`::error::DAILY_BLOG_NOT_MERGED:${number}:${result}`);process.exitCode=1;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
