import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyOpenRegulatoryPredecessor } from '../tools/delivery/terminal-migration-identity.mjs';

const obligation='regulatory-source-watch-47264408472';
const head='ead0fd000193ec57c81d627a4080a05604503a50';
const blob='a6d56479158b4497c8e21d318379f10c081cbfd2';
const path='data/regulatory-source-state.json';
function fixture(){
  const predecessor={number:6333,state:'open',merged:false,changed_files:1,head:{sha:head},body:[
    'Obligation-ID: '+obligation,'Regulatory-Candidate-Type: source-observation',
    'Writer-Lease-State: TERMINAL_DELIVERY','Writer-Lease-Head: '+head,
    'Writer-Lease-Obligation: '+obligation,'Writer-Lease-NonOwner-Action: DEFER'].join('\n')};
  // Synthetic successor evidence only; not a claim of release or lease authority.
  const successor={number:7000,state:'closed',merged:true,merge_commit_sha:'a'.repeat(40),
    body:'Obligation-ID: '+obligation+'\nSupersedes: 6333'};
  return {predecessor,successor,files:[{filename:path,sha:blob,status:'modified'}],
    originalBlob:blob,successorBlob:blob,currentBlob:blob,obligation,headRecheck:head};
}
test('exact source successor recognition does not release the original writer',()=>{
  const result=verifyOpenRegulatoryPredecessor(fixture());
  assert.equal(result.status,'OPEN_REGULATORY_NON_MIGRATION_PROVEN');
  assert.equal(result.source_blob,blob);
  assert.equal(result.writer_lease_released,false);
});
test('unmerged successor fails closed',()=>{
  const x=fixture(); x.successor.merged=false;
  assert.throws(()=>verifyOpenRegulatoryPredecessor(x),/OPEN_REGULATORY_PREDECESSOR_UNPROVEN/);
});
test('old, successor or main blob drift fails closed',()=>{
  for(const key of ['originalBlob','successorBlob','currentBlob']){
    const x=fixture(); x[key]='b'.repeat(40);
    assert.throws(()=>verifyOpenRegulatoryPredecessor(x),/OPEN_REGULATORY_PREDECESSOR_UNPROVEN/);
  }
});
test('changed head, obligation or predecessor fails closed',()=>{
  for(const kind of ['head','obligation','predecessor']){
    const x=fixture();
    if(kind==='head')x.headRecheck='c'.repeat(40);
    if(kind==='obligation')x.successor.body='Obligation-ID: other\nSupersedes: 6333';
    if(kind==='predecessor')x.successor.body='Obligation-ID: '+obligation+'\nSupersedes: 6332';
    assert.throws(()=>verifyOpenRegulatoryPredecessor(x),/OPEN_REGULATORY_PREDECESSOR_UNPROVEN/);
  }
});
