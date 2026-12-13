import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {inspectWeekblogInventory,prepareWeekblogBundle,weekblogObligation} from '../scripts/brain/preflight-weekblog-candidate.mjs';
import {evaluateMaterialWritebackClosure} from '../scripts/brain/material-writeback-closure-guard.mjs';
const policy=JSON.parse(fs.readFileSync(new URL('../config/powerhouse-integration-bundle-v1.json',import.meta.url)));
const slug='nmbrs-koppeling',baseSha='a'.repeat(40);
function pr(number,title='Weekblog candidate: '+slug,body='',ref='writer/weekblog/'+number.toString(16).padStart(16,'0')){
  return {number,state:'open',base:{ref:'main'},head:{ref},title,body};
}
function fixture(t){
  const rootDir=fs.mkdtempSync(path.join(os.tmpdir(),'weekblog-preflight-'));
  t.after(()=>fs.rmSync(rootDir,{recursive:true,force:true}));
  const materialPaths=['blog/'+slug+'/index.html','blog/index.html','blog/rss.xml','sitemap.xml'];
  for(const p of materialPaths){const f=path.join(rootDir,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,'fixture '+p);}
  return {slug,baseSha,runId:'1234',runAttempt:'1',date:'2026-12-13',rootDir,materialPaths,policy,openPulls:[[]]};
}
test('four historical different Nmbrs candidates block another generation without closing anything',()=>{
  const existing=[6319,6342,6390,6412].map(n=>pr(n));
  const result=inspectWeekblogInventory({openPulls:[existing],slug});
  assert.equal(result.ready,false);assert.deepEqual(result.blocking,[6319,6342,6390,6412]);
  assert.equal(result.obligationId,weekblogObligation(slug));
});
test('later page and another writer declaring exact article block duplicate',()=>{
  const first=Array.from({length:100},(_,i)=>pr(i+1,'unrelated','','other/'+i));
  const other=pr(6418,'other publication','Change-Scope: blog/index.html, blog/nmbrs-koppeling/index.html','automation/other');
  assert.deepEqual(inspectWeekblogInventory({openPulls:[first,[other]],slug}).blocking,[6418]);
  assert.equal(inspectWeekblogInventory({openPulls:[[pr(9,'Weekblog candidate: nmbrs-koppeling-extra')]],slug}).ready,true);
});
test('unverified inventory, duplicate identities, incomplete pages and malformed legacy identity fail closed',()=>{
  for(const inventory of [[],[null],[[pr(1),pr(1)]],[[pr(1)],[pr(2)]],[[{...pr(1),state:'closed'}]],[[pr(1,'unknown')]]])
    assert.throws(()=>inspectWeekblogInventory({openPulls:inventory,slug}),/WEEKBLOG_/);
  for(const bad of ['../test','a/b','a b','a\nfoo',''])assert.throws(()=>weekblogObligation(bad),/SLUG_INVALID/);
});
test('candidate emits complete canonical bundle and preserves material bytes and stable obligation',t=>{
  const f=fixture(t),plan=prepareWeekblogBundle(f);
  assert.equal(plan.changedPaths.length,7);assert.equal(plan.obligationId,'weekblog|publication|nmbrs-koppeling');
  assert.match(plan.body,/Scope-Budget: 7/);
  const proof=evaluateMaterialWritebackClosure({changedPaths:plan.changedPaths,rootDir:f.rootDir});
  assert.equal(proof.ok,true);
  for(const p of f.materialPaths)assert.equal(fs.readFileSync(path.join(f.rootDir,p),'utf8'),'fixture '+p);
  const record=JSON.parse(fs.readFileSync(path.join(f.rootDir,proof.evidence.brain_learning[0]),'utf8'));
  assert.equal(record.evidence.production_readback_verified,false);assert.equal(record.evidence.writer_authority_changed,false);
  assert.equal(Object.keys(record.evidence.material_sha256).length,4);
  assert.throws(()=>prepareWeekblogBundle(f),/CLOSURE_PATH_EXISTS/);
});
test('existing candidate or unexpected material path cannot emit closure artifacts',t=>{
  const f=fixture(t);
  assert.throws(()=>prepareWeekblogBundle({...f,openPulls:[[pr(6412)]]}),/EXISTING_OBLIGATION:6412/);
  assert.throws(()=>prepareWeekblogBundle({...f,materialPaths:[...f.materialPaths,'.github/workflows/weekblog.yml']}),/SCOPE_INVALID/);
  assert.equal(fs.existsSync(path.join(f.rootDir,'brain')),false);
});
test('optional original pillar path is allowed, but symlinks are denied',t=>{
  const f=fixture(t),extra='blog/kennis-borgen-in-je-bedrijf/index.html';
  fs.mkdirSync(path.dirname(path.join(f.rootDir,extra)),{recursive:true});
  fs.symlinkSync(path.join(f.rootDir,'blog/index.html'),path.join(f.rootDir,extra));
  assert.throws(()=>prepareWeekblogBundle({...f,materialPaths:[...f.materialPaths,extra]}),/MATERIAL_FILE_INVALID/);
});
test('workflow checks existing obligation before AI and both branch/PR writes, preserving original producer and review boundary',()=>{
  const w=fs.readFileSync('.github/workflows/weekblog.yml','utf8');
  assert.ok(w.indexOf('Check single open Weekblog obligation')<w.indexOf('name: Artikel schrijven'));
  assert.equal((w.match(/preflight-weekblog-candidate\.mjs guard/g)||[]).length,3);
  assert.match(w,/preflight-weekblog-candidate\.mjs prepare/);
  assert.match(w,/WEEKBLOG_STAGE_SCOPE_DRIFT/);
  assert.match(w,/--body-file "\$CANDIDATE_BODY"/);
  assert.match(w,/--title "Weekblog candidate: \$SLUG"/);
  assert.match(w,/createWriterCandidate/);assert.match(w,/group: repo-schrijven/);
  assert.doesNotMatch(w,/gh pr merge|git push origin HEAD:main|git push --force/);
});

test('material hashing rejects missing files, directories and final-component symlinks without emitting records',t=>{
  for(const kind of ['missing','directory','symlink']){
    const f=fixture(t),article=path.join(f.rootDir,f.materialPaths[0]);
    fs.unlinkSync(article);
    if(kind==='directory')fs.mkdirSync(article);
    if(kind==='symlink')fs.symlinkSync(path.join(f.rootDir,'blog/index.html'),article);
    assert.throws(()=>prepareWeekblogBundle(f),/MATERIAL_FILE_INVALID/);
    assert.equal(fs.existsSync(path.join(f.rootDir,'brain')),false);
  }
});
test('material digest matches bytes from the checked file descriptor',t=>{
  const f=fixture(t),plan=prepareWeekblogBundle(f);
  const proof=evaluateMaterialWritebackClosure({changedPaths:plan.changedPaths,rootDir:f.rootDir});
  const record=JSON.parse(fs.readFileSync(path.join(f.rootDir,proof.evidence.brain_learning[0]),'utf8'));
  const original=fs.readFileSync(path.join(f.rootDir,f.materialPaths[0]));
  assert.equal(record.evidence.material_sha256[f.materialPaths[0]],createHash('sha256').update(original).digest('hex'));
});
