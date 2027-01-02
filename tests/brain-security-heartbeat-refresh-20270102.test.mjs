import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {refreshGuardianHeartbeat} from '../netlify/functions/security-guardian-ingest.mjs';
import {runSecurityGuardian} from '../tools/security/site-guardian.mjs';

const config=JSON.parse(readFileSync('config/security-managed-sites.json','utf8'));
const MIN=60000,start=Date.parse('2027-01-02T00:02:00Z');
// A probe in which every site is unreachable: a real, complete and honest FAIL report.
const probeAt=clock=>()=>runSecurityGuardian({config,now:new Date(clock()),fetcher:async()=>{throw Error('offline');}});
const memory=({keep=true}={})=>{
 const rows=[];
 return {rows,get:async()=>({snapshot:{managementObservations:rows.slice(-1)}}),
  observe:async(tenant,o,actor)=>{if(keep)rows.push({provider_key:o.providerKey,control_key:o.controlKey,status:o.status,source:o.source,expires_at:o.expiresAt,evidence:o.evidence,tenant,actor});}};
};

test('a tick every five minutes keeps evidence current all day, also with two missed ticks',async()=>{
 const client=memory();
 let covered=0,until=0;
 for(let m=0;m<24*60;m+=5){
  const at=start+m*MIN,lost=m%60===30||m%60===35;
  if(!lost)await refreshGuardianHeartbeat({client,clock:()=>at,probe:probeAt(()=>at)});
  until=Date.parse(client.rows.at(-1).expires_at);
  if(until>=at+5*MIN)covered++;
 }
 assert.equal(covered,288);
 assert.ok(client.rows.length<=48,'the probe runs at most twice an hour');
});
test('the lifetime stays 45 minutes, a failed site stays FAIL and the starter is named',async()=>{
 const client=memory(),clock=()=>start;
 const result=await refreshGuardianHeartbeat({client,clock,probe:probeAt(clock)});
 assert.equal(result.state,'RENEWED');
 const [row]=client.rows;
 assert.equal(row.status,'FAIL');
 assert.equal(Date.parse(row.expires_at)-start,45*MIN);
 assert.equal(row.source,'commercial-heartbeat-site-guardian');
 assert.doesNotMatch(row.actor,/github-actions/);
});
test('no probe, an old report, a changed report or no readback never counts as renewed',async()=>{
 const clock=()=>start;
 const probes=[async()=>{throw Error('x');},probeAt(()=>start-10*MIN),async()=>({...(await probeAt(clock)()),status:'VERIFIED'})];
 for(const probe of probes){
  const client=memory();
  assert.deepEqual(await refreshGuardianHeartbeat({client,clock,probe}),{state:'NOT_RENEWED'});
  assert.equal(client.rows.length,0);
 }
 assert.equal((await refreshGuardianHeartbeat({client:memory({keep:false}),clock,probe:probeAt(clock)})).state,'NOT_RENEWED');
});
test('the authenticated existing heartbeat starts it, without a schedule or public route of its own',()=>{
 const background=readFileSync('netlify/functions/powerhouse-commercial-heartbeat-background.mjs','utf8');
 assert.ok(background.indexOf('if(!authorized(request))')<background.indexOf('refreshGuardianHeartbeat()'));
 assert.match(background,/Promise\.race\(\[refreshGuardianHeartbeat\(\),sleep\(60_000\)/);
 const ingest=readFileSync('netlify/functions/security-guardian-ingest.mjs','utf8');
 assert.doesNotMatch(ingest,/schedule:/);
 assert.match(ingest,/subject=await verifyGitHubActionsOidc/);
});
