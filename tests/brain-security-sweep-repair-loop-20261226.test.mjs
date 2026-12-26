import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {summarizeAlerts,currentAlerts,summarizeAudit,readOpenAlerts,buildSweepReport} from '../tools/security/platform-vulnerability-sweep.mjs';
import {validatePlatformSweep,sweepObservations,storePlatformSweep} from '../netlify/functions/security-guardian-ingest.mjs';

const now=Date.parse('2026-12-26T18:00:00Z');
const alert=(level,created)=>({rule:{security_severity_level:level},created_at:created});
const clean={open:0,critical:0,high:0,medium:0,low:0,newHigh:0};
const deps={packages:81,critical:0,high:0,moderate:0,low:0};
const statusOf=(code,dependencies=deps)=>Object.fromEntries(sweepObservations(validatePlatformSweep(buildSweepReport({codeScanning:code,dependencies},now),now+1000),'1').map(o=>[o.controlKey,o.status]));

test('old high alerts are backlog, recent or undated high alerts are new',()=>{
 const s=summarizeAlerts([alert('high','2026-09-16T00:00:00Z'),alert('high','2026-12-25T00:00:00Z'),alert('critical',null),alert(null,'2026-12-25T00:00:00Z')],now);
 assert.deepEqual(s,{open:4,critical:1,high:2,medium:0,low:1,newHigh:2});
});
test('alert reading follows every page and never treats denied access as clean',async()=>{
 const page=n=>Array.from({length:n},()=>alert('medium','2026-09-16T00:00:00Z'));
 let calls=0;
 const rows=await readOpenAlerts({repository:'o/r',token:'t',fetcher:async()=>({ok:true,json:async()=>page(++calls===1?100:7)})});
 assert.equal(rows.length,107);
 await assert.rejects(readOpenAlerts({repository:'o/r',token:'t',fetcher:async()=>({ok:false,status:403})}),/CODE_SCANNING_READ_FAILED_403/);
});
test('an audit that saw no packages is blind, not clean',()=>{
 const audit=total=>({metadata:{vulnerabilities:{high:0},dependencies:{total}}});
 assert.throws(()=>summarizeAudit(audit(0),4),/DEPENDENCY_AUDIT_BLIND/);
 assert.throws(()=>summarizeAudit({},4),/DEPENDENCY_AUDIT_BLIND/);
 assert.equal(summarizeAudit(audit(81),4).packages,81);
});
test('server decides status: backlog amber, new high red, empty green',()=>{
 assert.equal(statusOf(clean).CODEQL,'PASS');
 assert.equal(statusOf({...clean,open:5,high:5}).CODEQL,'WARN');
 assert.equal(statusOf({...clean,open:5,high:5,newHigh:1}).CODEQL,'FAIL');
 assert.equal(statusOf(clean,{...deps,high:1}).DEPENDENCY_AUDIT,'FAIL');
 assert.equal(statusOf(clean).DEPENDENCY_AUDIT,'PASS');
});
test('forged, stale or inconsistent sweeps are rejected',()=>{
 const good=buildSweepReport({codeScanning:{...clean,open:1,low:1},dependencies:deps},now);
 assert.doesNotThrow(()=>validatePlatformSweep(good,now));
 assert.throws(()=>validatePlatformSweep(good,now+3600000));
 assert.throws(()=>validatePlatformSweep({...good,expiresAt:'2027-12-26T18:00:00Z'},now));
 assert.throws(()=>validatePlatformSweep({...good,codeScanning:{...clean,open:9}},now));
 assert.throws(()=>validatePlatformSweep({...good,dependencies:{...deps,packages:0}},now));
});
test('storing requires independent readback of both controls',async()=>{
 const sweep=validatePlatformSweep(buildSweepReport({codeScanning:clean,dependencies:deps},now),now);
 const stored=[];
 const client=keep=>({observe:async(_t,o)=>{stored.push(o);},get:async()=>({snapshot:{managementObservations:stored.slice(0,keep).map(o=>({provider_key:o.providerKey,control_key:o.controlKey,status:o.status,expires_at:o.expiresAt}))}})});
 assert.equal(await storePlatformSweep(client(2),sweep,'1'),2);
 stored.length=0;
 await assert.rejects(storePlatformSweep(client(1),sweep,'1'),/SWEEP_READBACK_FAILED/);
});
test('one agent, one cadence: the sweep lives in the original mux and workflow',()=>{
 const sql=readFileSync('supabase/migrations/20261226200000_security_sweep_repair_loop_v1.sql','utf8');
 assert.doesNotMatch(sql,/cron\.schedule/);
 assert.match(sql,/MUX_V3_SOURCE_DRIFT/);
 assert.match(sql,/POWERHOUSE_INFINITY_CURRENT_SIGNAL_REQUIRED/);
 assert.match(sql,/external-intelligence-universe/);
 assert.match(sql,/'undo_sql'/);
 for(const fn of ['powerhouse_security_findings_v1\\(\\)','powerhouse_security_sweep_v1\\(boolean\\)'])
  assert.match(sql,new RegExp('revoke all on function public\\.'+fn+' from public, anon, authenticated'));
 const workflow=readFileSync('.github/workflows/security-operations-proof.yml','utf8');
 assert.equal((workflow.match(/- cron:/g)||[]).length,3);
 assert.match(workflow,/security-events: read/);
 const quality=readFileSync('.github/workflows/powerhouse-quality-intelligence.yml','utf8');
 assert.ok(quality.indexOf('--package-lock-only')<quality.indexOf('aquasec/trivy'));
});
test('the sweep uses a quiet scheduler slot and keeps every earlier mux branch',()=>{
 const sql=readFileSync('supabase/migrations/20261226210000_security_sweep_quiet_slot_v1.sql','utf8');
 const slot=Number(sql.match(/if v_utc_minute = (\d+)\s+and extract\(hour/)[1]);
 assert.ok([1,3,4].includes(slot%5),'slot must exist in the original schedule');
 assert.ok(![4,19,34,49].includes(slot),'slot must not share the 30 second limit');
 for(const kept of [/external-intelligence-universe/,/POWERHOUSE_INFINITY_CURRENT_SIGNAL_REQUIRED/,/security-sweep-and-repair/,/MUX_V3_SOURCE_DRIFT/])assert.match(sql,kept);
});
test('alerts of a removed workflow are not current, unknown origins stay counted',()=>{
 const from=key=>({most_recent_instance:{analysis_key:key}});
 const exists=file=>file==='.github/workflows/codeql.yml';
 const alerts=[from('.github/workflows/codeql.yml:analyze'),from('.github/workflows/powerhouse-codeql.yml:analyze'),from('dynamic/github-code-scanning/codeql:analyze'),{}];
 assert.deepEqual(currentAlerts(alerts,exists),[alerts[0],alerts[2],alerts[3]]);
 assert.equal(currentAlerts([alerts[0]]).length,1,'the current workflow exists in this repository');
});
