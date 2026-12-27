import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,chmodSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const workflow=readFileSync(new URL('../.github/workflows/powerhouse-daily-blog.yml',import.meta.url),'utf8');
const from=workflow.indexOf('test_state="$(gh api'), to=workflow.indexOf('esac',from)+4;
const script=workflow.slice(from,to);
// Runs the real shell block with a stand-in for gh.
function decide({check,active}){
  const dir=mkdtempSync(join(tmpdir(),'blog-')), gh=join(dir,'gh');
  writeFileSync(gh,`#!/bin/bash\ncase "$*" in *check-runs*) echo "${check}";; *required-test.yml/runs*) echo "${active}";; "workflow run"*) echo STARTED;; esac\n`);
  chmodSync(gh,0o755);
  return execFileSync('bash',['-euo','pipefail','-c',script],{encoding:'utf8',env:{...process.env,PATH:dir+':'+process.env.PATH,GITHUB_REPOSITORY:'o/r',head_sha:'a',base_sha:'b',branch:'c',body:'d',labels:'[]',pr:'1'}});
}
test('a required test that is still running is never started twice',()=>{
  const out=decide({check:'missing',active:1});
  assert.match(out,/REQUIRED_TEST_ACTIVE/);assert.doesNotMatch(out,/STARTED/);
});
test('without a running test the publisher still starts one',()=>{
  for(const check of ['missing','failure','cancelled','action_required'])assert.match(decide({check,active:0}),/STARTED/);
});
test('a green test is left alone',()=>assert.match(decide({check:'success',active:0}),/REQUIRED_TEST_ALREADY_GREEN/));
