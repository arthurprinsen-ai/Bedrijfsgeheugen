import test from 'node:test';
import assert from 'node:assert/strict';
import {chmodSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const workflow=readFileSync(new URL('../.github/workflows/powerhouse-daily-blog.yml',import.meta.url),'utf8');
const trigger=workflow.slice(0,workflow.indexOf('\npermissions:'));
const from=workflow.indexOf('date="${REQUESTED_DATE:-'), end='echo "date=$date" >> "$GITHUB_OUTPUT"';
const script=workflow.slice(from,workflow.indexOf(end,from)+end.length);

// Runs the real shell block with a stand-in for gh.
function decide({event='workflow_run',open='0',last='success',tested='success:o/r',fail=false}={}){
  const dir=mkdtempSync(join(tmpdir(),'blog-event-')), gh=join(dir,'gh'), out=join(dir,'out');
  writeFileSync(gh,`#!/bin/bash\n${fail?'exit 1':''}\ncase "$*" in *pulls?state=open*) echo "${open}";; *powerhouse-daily-blog.yml/runs*) echo "${last}";; *) exit 9;; esac\n`);
  chmodSync(gh,0o755);writeFileSync(out,'');
  execFileSync('bash',['-euo','pipefail','-c',script],{encoding:'utf8',env:{...process.env,PATH:dir+':'+process.env.PATH,GITHUB_REPOSITORY:'o/r',GITHUB_EVENT_NAME:event,GITHUB_OUTPUT:out,REQUESTED_DATE:'2027-01-02',TESTED:tested}});
  return /^run=(\w+)$/m.exec(readFileSync(out,'utf8'))[1];
}

test('a successful test of another branch starts the publisher, from protected main only',()=>{
  assert.match(trigger,/workflow_run:\n\s+workflows: \['Required test'\]\n\s+types: \[completed\]/);
  assert.match(trigger,/branches-ignore: \['automation\/powerhouse-blog-\*'\]/);
  assert.match(workflow,/TESTED: \$\{\{ github\.event\.workflow_run\.conclusion \}\}:\$\{\{ github\.event\.workflow_run\.head_repository\.full_name \}\}/);
  assert.doesNotMatch(workflow,/workflow_run\.(head_sha|head_branch|id)|download-artifact/);
});
test('an event start works when nothing is open and the last full run succeeded',()=>assert.equal(decide(),'true'));
test('a failed test or a fork starts nothing',()=>{
  for(const tested of ['failure:o/r','cancelled:o/r','success:fork/r',':'])assert.equal(decide({tested}),'false');
});
test('an event never touches a candidate that waits for a person',()=>assert.equal(decide({open:'1'}),'false'));
test('after a failure or an unreadable state the schedule retries, not every event',()=>{
  for(const last of ['failure','unknown'])assert.equal(decide({last}),'false');
  assert.equal(decide({fail:true}),'false');
});
test('schedule, push and manual starts keep working as before',()=>{
  for(const event of ['schedule','push','workflow_dispatch'])assert.equal(decide({event,open:'1',last:'failure'}),'true');
});
test('every step that can write or call a model stops when the day step says no',()=>{
  const steps=workflow.slice(workflow.indexOf('  publish:'),workflow.indexOf('  security_export_probe:')).split('\n      - name: ').slice(1);
  const risky=steps.filter(s=>/OPENAI_API_KEY|blog-auto-approval\.mjs|reconcile-merged-blog-live|gh workflow run|git push/.test(s));
  assert.ok(risky.length>=4);
  for(const step of risky)assert.match(step,/\n        if: .*steps\.(day\.outputs\.run == 'true'|render\.outputs\.changed == 'true'|writer\.outputs\.existing_pr != '')/,step.split('\n')[0]);
});
