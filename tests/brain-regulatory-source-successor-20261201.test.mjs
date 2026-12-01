import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyOpenRegulatoryPredecessor } from '../tools/delivery/terminal-migration-identity.mjs';
const obligation='regulatory-source-watch-46428561076';
const head='2e012d9f137d3e1bffc33d2b7169b2e19e24681e';
const blob='7d8b9d671f4eaa86b28128617bc87cfc880e396a';
const path='data/regulatory-source-state.json';
function fixture(){
 const predecessor={number:6264,state:'open',merged:false,changed_files:1,head:{sha:head},body:[
 'Obligation-ID: '+obligation,'Regulatory-Candidate-Type: source-observation','Writer-Lease-State: TERMINAL_DELIVERY','Writer-Lease-Head: '+head,'Writer-Lease-Obligation: '+obligation,'Writer-Lease-NonOwner-Action: DEFER'].join('\n')};
 // Synthetic merged successor: no actual merge or retirement is asserted by this test.
 const successor={number:7000,state:'closed',merged:true,merge_commit_sha:'a'.repeat(40),body:'Obligation-ID: '+obligation+'\nSupersedes: 6264'};
 return {predecessor,successor,files:[{filename:path,sha:blob,status:'modified'}],originalBlob:blob,successorBlob:blob,currentBlob:blob,obligation,headRecheck:head};
}
test('exact source bytes on a proven merged same-obligation successor permit evidence recognition, never lease release',()=>{
 const r=verifyOpenRegulatoryPredecessor(fixture());assert.equal(r.status,'OPEN_REGULATORY_NON_MIGRATION_PROVEN');assert.equal(r.source_blob,blob);assert.equal(r.writer_lease_released,false);
});
test('unmerged successor cannot establish terminal source proof',()=>{
 const x=fixture();x.successor.merged=false;assert.throws(()=>verifyOpenRegulatoryPredecessor(x),/OPEN_REGULATORY_PREDECESSOR_UNPROVEN/);
});
test('source drift in successor or protected main fails closed',()=>{
 for(const key of ['successorBlob','currentBlob','originalBlob']){const x=fixture();x[key]='b'.repeat(40);assert.throws(()=>verifyOpenRegulatoryPredecessor(x),/OPEN_REGULATORY_PREDECESSOR_UNPROVEN/);}
});
test('head drift, wrong obligation or wrong supersession cannot retire the original',()=>{
 const a=fixture();a.headRecheck='c'.repeat(40);assert.throws(()=>verifyOpenRegulatoryPredecessor(a),/OPEN_REGULATORY_PREDECESSOR_UNPROVEN/);
 const b=fixture();b.successor.body='Obligation-ID: other\nSupersedes: 6264';assert.throws(()=>verifyOpenRegulatoryPredecessor(b),/OPEN_REGULATORY_PREDECESSOR_UNPROVEN/);
 const c=fixture();c.successor.body='Obligation-ID: '+obligation+'\nSupersedes: 6263';assert.throws(()=>verifyOpenRegulatoryPredecessor(c),/OPEN_REGULATORY_PREDECESSOR_UNPROVEN/);
});
