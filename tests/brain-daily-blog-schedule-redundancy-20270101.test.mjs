import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const workflow=readFileSync(new URL('../.github/workflows/powerhouse-daily-blog.yml',import.meta.url),'utf8');

test('a dropped scheduled run has another chance within the hour',()=>{
  const minutes=[...workflow.matchAll(/- cron: '(\d+) \* \* \* \*'/g)].map(m=>Number(m[1])).sort((a,b)=>a-b);
  assert.ok(minutes.length>=3);
  minutes.forEach((m,i)=>assert.ok(((minutes[(i+1)%minutes.length]-m+60)%60)<=20));
});
test('it stays one publisher and a manual start still cannot approve',()=>{
  assert.match(workflow,/group: powerhouse-daily-blog\n\s+cancel-in-progress: false/);
  const approve=workflow.slice(workflow.indexOf('- name: Approve the same-date blog after the veto window'));
  assert.match(approve.slice(0,400),/github\.event_name != 'workflow_dispatch'/);
});
