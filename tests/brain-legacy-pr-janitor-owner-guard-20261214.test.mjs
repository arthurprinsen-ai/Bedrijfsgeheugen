import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mayCloseLegacyDebris,closeLegacyDebris} from '../tools/delivery/legacy-pr-janitor-owner-guard.mjs';

const fixture=()=>({number:100,state:'open',merged:false,head:{ref:'legacy/debris',sha:'a'.repeat(40)},base:{ref:'main'},title:'SEO candidate legacy',body:null,updated_at:'2026-10-01T00:00:00Z'});
test('exact observed #6333 lineage and any governed obligation defer',()=>{
  for(const body of ['Obligation-ID: regulatory-source-watch-47264408472\nWriter-Lease-State: TERMINAL_DELIVERY','Obligation-ID: legacy-without-lease','Writer-Lease-Head: malformed','  Writer-Lease-Owner : ','Writer-Lease-State: RELEASED','Regulatory-Candidate-Type: source-observation']){
    assert.equal(mayCloseLegacyDebris({...fixture(),body}),false);
  }
  assert.equal(mayCloseLegacyDebris({...fixture(),head:{ref:'writer/regulatory-source-watch/47264408472',sha:'a'.repeat(40)}}),false);
  assert.equal(mayCloseLegacyDebris({...fixture(),head:{ref:'writer/seo',sha:'a'.repeat(40)},body:null}),false);
});
test('malformed provider identity and non-open PRs fail closed',()=>{
  const pr=fixture();
  for(const value of [null,{...pr,head:null},{...pr,head:{ref:'x',sha:'wrong'}},{...pr,body:undefined},{...pr,base:{ref:'other'}},{...pr,state:'closed'},{...pr,updated_at:'unknown'}]){
    assert.equal(mayCloseLegacyDebris(value),false);
  }
});
test('governed predecessor cannot be closed even with a proposed successor',async()=>{
  const pr={...fixture(),number:6333,body:'Obligation-ID: regulatory-source-watch-47264408472\nWriter-Lease-State: TERMINAL_DELIVERY'};
  const forbid=()=>{throw Error('unexpected provider operation')};
  assert.equal(await closeLegacyDebris(pr,{readPR:forbid,closePR:forbid}),'DEFER_OWNER_OR_UNPROVEN');
});
test('fresh metadata and head drift prevent either closure path',async()=>{
  for(const change of [{body:'Obligation-ID: newly-governed'},{head:{ref:'legacy/debris',sha:'b'.repeat(40)}},{updated_at:'2026-10-02T00:00:00Z'}]){
    const pr=fixture();
    const result=await closeLegacyDebris(pr,{readPR:async()=>({...pr,...change}),closePR:async()=>{throw Error('unexpected close')}});
    assert.equal(result,'DEFER_CHANGED_OR_OWNER');
  }
});
test('unchanged ungoverned debris closes once, with independent readback',async()=>{
  const pr=fixture();let reads=0,closes=0;
  assert.equal(await closeLegacyDebris(pr,{readPR:async()=>++reads===1?pr:{...pr,state:'closed'},closePR:async()=>{closes++}}),'CLOSED');
  assert.equal(reads,2);assert.equal(closes,1);
});
test('uncertain provider result cannot be counted or automatically retried',async()=>{
  const pr=fixture();let reads=0,closes=0;
  await assert.rejects(()=>closeLegacyDebris(pr,{readPR:async()=>{reads++;return pr},closePR:async()=>{closes++}}),/LEGACY_JANITOR_CLOSE_READBACK_UNPROVEN/);
  assert.equal(reads,2);assert.equal(closes,1);
});
test('both legacy closure loops use the same fail-closed guard',()=>{
  const src=readFileSync(new URL('../.github/scripts/pr-janitor.mjs',import.meta.url),'utf8');
  assert.match(src,/guardedClose\(byNumber\.get\(n\),'SUPERSEDED'\)/);
  assert.match(src,/guardedClose\(pr,'STALE_GENERATED'\)/);
  assert.equal((src.match(/method:'PATCH'/g)||[]).length,1);
  assert.match(src,/PR_JANITOR_SKIP_CROSS_OBLIGATION/);
});
