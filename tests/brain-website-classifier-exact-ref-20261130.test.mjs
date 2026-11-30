import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const websiteLane = await readFile('.github/workflows/lane-website.yml', 'utf8');

// Execute the actual classifier operand guard without GitHub network access.
const refGuard = websiteLane.slice(websiteLane.indexOf("          for (const [label, sha] of [['BASE'"), websiteLane.indexOf('          const changedPaths=execFileSync'));
function replayWebsiteRefGuard({base='a'.repeat(40),head='b'.repeat(40),present=[],fetchSucceeds=true}={}) {
  const known=new Set(present); const calls=[];
  const execFileSync=(command,args)=>{
    assert.equal(command,'git'); calls.push([...args]);
    if(args[0]==='cat-file' && !known.has(args[2].replace(/\^\{commit\}$/,''))) throw Error('missing object');
    if(args[0]==='fetch' && fetchSucceeds) known.add(args.at(-1));
  };
  runInNewContext(refGuard,{execFileSync,process:{env:{BASE_SHA:base,CHANGE_HEAD_SHA:head}},console:{log(){}}});
  return calls;
}
test('website recovery fetches and re-verifies exact missing change head even with base present',()=>{
  assert.ok(refGuard.includes('TARGETED_CHANGE_HEAD_FETCH'));
  const base='a'.repeat(40),head='b'.repeat(40);
  assert.deepEqual(replayWebsiteRefGuard({base,head,present:[base]}).filter(args=>args[0]==='fetch'),[['fetch','--no-tags','--depth=1','origin',head]]);
  assert.equal(replayWebsiteRefGuard({base,head,present:[base]}).at(-1)[2],head+'^{commit}');
  assert.deepEqual(replayWebsiteRefGuard({base,head,present:[base,head]}).filter(args=>args[0]==='fetch'),[]);
});
test('website recovery fails closed on malformed or still-missing commit',()=>{
  assert.throws(()=>replayWebsiteRefGuard({head:'main'}),/INVALID_WEBSITE_DIFF_CHANGE_HEAD_SHA/);
  assert.throws(()=>replayWebsiteRefGuard({present:['a'.repeat(40)],fetchSucceeds:false}),/missing object/);
});
