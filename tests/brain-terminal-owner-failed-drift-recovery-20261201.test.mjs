import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifyRecovery } from '../tools/delivery/predictive-controller.mjs';
const run={id:46503867764,name:'Required test',status:'completed',conclusion:'failure',updated_at:'2026-11-30T20:20:00Z'};
const fixture={mergeable:true,behindBy:6,workflowRuns:[run],headUpdatedAt:'2026-11-30T20:00:00Z',now:Date.parse('2026-12-01T06:40:00Z')};
test('exact terminal owner can refresh a failed stale candidate without granting release',()=>{
 const r=classifyRecovery({...fixture,exactTerminalOwnerRefresh:true});
 assert.equal(r.state,'MAIN_DRIFT_RECOVERY');
 assert.equal(r.action,'KEEP_SAME_LINEAGE_AND_REFRESH_FROM_MAIN');
 assert.equal(r.recoveryCause,'FAILED_REQUIRED_ON_STALE_MAIN_EXACT_TERMINAL_OWNER');
 assert.equal(r.terminal,false);
});
test('failed current-epoch or unauthorized candidates remain fail closed',()=>{
 assert.equal(classifyRecovery(fixture).state,'FAILED_GATE_RECOVERY');
 assert.equal(classifyRecovery({...fixture,exactTerminalOwnerRefresh:true,behindBy:0}).state,'FAILED_GATE_RECOVERY');
 assert.equal(classifyRecovery({...fixture,exactTerminalOwnerRefresh:'true'}).state,'FAILED_GATE_RECOVERY');
});
test('active Required remains protected from the stale failed-gate route',()=>{
 const r=classifyRecovery({...fixture,exactTerminalOwnerRefresh:true,workflowRuns:[run,{...run,id:46503867765,status:'in_progress',conclusion:null,updated_at:'2026-12-01T06:39:59Z'}]});
 assert.notEqual(r.state,'MAIN_DRIFT_RECOVERY');
});
test('supervisor only opts in for exact terminal owner and retains original guarded refresh',()=>{
 const w=readFileSync('.github/workflows/powerhouse-delivery-recovery-supervisor.yml','utf8');
 for(const s of ['exact_terminal_owner_refresh=false','powerhouse-terminal-delivery','Writer-Lease-Head:','Writer-Lease-Main-Epoch:','Writer-Lease-Obligation:','Regulatory-Candidate-Type: source-observation','MAX_MAIN_DRIFT_REFRESHES','MAIN_SYNC_COMPARE_UNAVAILABLE','MAIN_SYNC','dispatch_required']) assert.ok(w.includes(s),s);
 assert.ok(w.includes("exactTerminalOwnerRefresh:ownerRefreshRaw==='true'"));
});
