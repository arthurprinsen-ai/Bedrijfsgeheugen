import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,renameSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {completeComparePaths,exactTreePaths} from '../tools/delivery/complete-compare-paths.mjs';
const A='a'.repeat(40), B='b'.repeat(40);
const compare=(base,files)=>({status:'ahead',behind_by:0,base_commit:{sha:base},merge_base_commit:{sha:base},files});
const capped=Array.from({length:300},(_,i)=>({filename:`p${String(i).padStart(3,'0')}`}));
const nul=paths=>Buffer.from(paths.join('\0')+'\0');

test('uncapped provider retains rename origin without additional git calls',()=>{
  assert.deepEqual(completeComparePaths(compare(A,[{filename:'new',previous_filename:'old'}]),A,B,()=>{throw Error('unexpected');}),['new','old']);
});
test('invalid ancestry, target SHA and malformed provider path fail closed',()=>{
  for(const d of [{...compare(A,capped),behind_by:1},{...compare(A,capped),base_commit:{sha:B}},compare(A,[{filename:'a\nb'}]),compare(A,[{filename:'../unsafe'}])])
    assert.throws(()=>completeComparePaths(d,A,B,()=>nul([])));
  assert.throws(()=>completeComparePaths(compare(A,capped),A,'main',()=>nul([])));
});
test('capped response retains hidden overlap from actual immutable Git trees',()=>{
  const dir=mkdtempSync(join(tmpdir(),'complete-compare-'));
  const git=(...args)=>execFileSync('git',args,{cwd:dir,stdio:['ignore','pipe','pipe']}).toString().trim();
  try {
    git('init','-q');git('config','user.email','fixture@example.invalid');git('config','user.name','fixture');
    writeFileSync(join(dir,'old-name'),'old');git('add','.');git('commit','-qm','base');const base=git('rev-parse','HEAD');
    for(const f of capped)writeFileSync(join(dir,f.filename),'new');
    writeFileSync(join(dir,'z-hidden-overlap'),'changed');renameSync(join(dir,'old-name'),join(dir,'new-name'));
    git('add','-A');git('commit','-qm','candidate');const target=git('rev-parse','HEAD');
    const paths=completeComparePaths(compare(base,capped),base,target,(a,b)=>exactTreePaths(a,b,dir));
    assert.equal(paths.length,303);assert.ok(paths.includes('z-hidden-overlap'));assert.ok(paths.includes('old-name'));assert.ok(paths.includes('new-name'));
    const candidate=new Set(['z-hidden-overlap']);assert.deepEqual(paths.filter(p=>candidate.has(p)),['z-hidden-overlap']);
    const renamed=[...capped.slice(0,299),{filename:'new-name',previous_filename:'old-name'}];
    assert.equal(completeComparePaths(compare(base,renamed),base,target,(a,b)=>exactTreePaths(a,b,dir)).length,303);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
test('incomplete or contradictory tree paths never count as zero overlap',()=>{
  const names=capped.map(x=>x.filename);
  for(const raw of [Buffer.from(names.join('\0')),nul(names.slice(1)),nul([...names,'bad\nname']),nul([...names,names[0]]),Buffer.from([255,0])])
    assert.throws(()=>completeComparePaths(compare(A,capped),A,B,()=>raw));
});
test('missing immutable objects fail closed rather than comparing refs',()=>{
  const dir=mkdtempSync(join(tmpdir(),'complete-compare-missing-'));
  try {execFileSync('git',['init','-q'],{cwd:dir});assert.throws(()=>exactTreePaths(A,B,dir));}
  finally {rmSync(dir,{recursive:true,force:true});}
});
