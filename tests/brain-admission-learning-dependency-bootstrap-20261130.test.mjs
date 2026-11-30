import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const workflow=readFileSync(new URL('../.github/workflows/powerhouse-delivery-hygiene.yml',import.meta.url),'utf8');
const gate=workflow.split('      - name: Require canonical learning evidence at protected admission\n')[1].split('      # Enforce the existing material closure invariant')[0];
const lines=gate.split('\n');
const start=lines.findIndex(line=>line.includes('if ! npm install --ignore-scripts'));
const end=lines.findIndex((line,i)=>i>start&&line==='          fi');
const install=lines.slice(start,end+1).map(line=>line.slice(10)).join('\n');
test('trusted admission installs declared dependencies before evaluating learning, with lifecycle scripts disabled',()=>{
 assert.ok(start>=0&&end>start);
 assert.ok(gate.indexOf('git fetch --no-tags')<gate.indexOf('if ! npm install'));
 assert.ok(gate.indexOf('if ! npm install')<gate.indexOf('node scripts/brain/learning-canonicalization-gate.mjs'));
 assert.match(install,/--ignore-scripts --prefer-offline --no-audit --no-fund --loglevel=error/);
});
for(const result of [0,17])test('actual installer shell block preserves fail-closed evidence for npm exit '+result,()=>{
 const cwd=mkdtempSync(join(tmpdir(),'bg-admission-'));
 try{
  mkdirSync(join(cwd,'.artifacts'));
  const file=join(cwd,'.artifacts/powerhouse-delivery-hygiene.json');
  writeFileSync(file,JSON.stringify({state:'ADMITTED',ok:true,admitted:true,immutable_base_sha:'a'.repeat(40)}));
  const script='set -euo pipefail\nnpm(){ printf "%s\\n" "$*" > npm-args; return '+result+'; }\n'+install+'\nprintf "learning reached" > reached\n';
  const out=spawnSync('bash',['-c',script],{cwd,encoding:'utf8'});
  assert.equal(out.status,result===0?0:1,out.stderr);
  assert.equal(readFileSync(join(cwd,'npm-args'),'utf8').trim(),'install --ignore-scripts --prefer-offline --no-audit --no-fund --loglevel=error');
  const evidence=JSON.parse(readFileSync(file,'utf8'));
  if(result===0){assert.equal(evidence.admitted,true);assert.equal(readFileSync(join(cwd,'reached'),'utf8'),'learning reached');}
  else{assert.equal(evidence.admitted,false);assert.equal(evidence.ok,false);assert.equal(evidence.state,'LEARNING_DEPENDENCY_INSTALL_FAILED');assert.throws(()=>readFileSync(join(cwd,'reached')));assert.match(out.stdout,/LEARNING_DEPENDENCY_INSTALL_FAILED/);}
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
