import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const src=read('supabase/functions/powerhouse-content-orchestrator/index.ts');
const sql=read('supabase/migrations/20261220105000_personal_source_hold_scope.sql');
test('recovery is opt-in and limited to the current personal obligation',()=>{
  const start=src.indexOf('const recoverPersonal =');
  const end=src.indexOf('let blogQualityReview',start);
  assert.ok(start>0&&end>start);
  const scope=src.slice(start,end).replace('return json({ok:false,error:\'INVALID_PERSONAL_RECOVERY_SCOPE\'},400);','return false;');
  const allowed=Function('request','channelScope','runDate','localDate',scope+';return recoverPersonal;');
  for(const name of ['linkedin_personal','linkedin_company','instagram_company','blog','']){
    for(const day of ['2026-12-19','2026-12-20','2026-12-21']){
      for(const flag of [false,true,'true',null]){
        assert.equal(allowed({recoverPersonalSource:flag},name,day,()=> '2026-12-20'),
          name==='linkedin_personal'&&day==='2026-12-20'&&flag===true);
      }
    }
  }
});
test('SQL single-channel path does not run the general supplier and fails on previous effects',()=>{
  const scoped=sql.split('  ELSE\n')[1].split('  $guard$;')[0];
  assert.doesNotMatch(scoped,/candidates_v1|INSERT INTO|UPDATE public|DELETE FROM/i);
  for(const token of ["p_channel IS DISTINCT FROM 'linkedin_personal'","d.decision='hold'","d.state='blocked'",
    'd.delivery_ref IS NULL','o.external_id IS NULL','o.dispatched_at IS NULL','o.content_id IS NULL',
    'c.consumed_at IS NOT NULL','powerhouse_content_artifacts','possible_provider_side_effect',
    'republish_forbidden','FOR UPDATE OF d,o','IF NOT FOUND THEN RAISE'])assert.ok(scoped.includes(token),token);
  assert.match(sql,/SECURITY INVOKER/);
  assert.match(sql,/REVOKE ALL .* FROM PUBLIC,anon,authenticated/);
});
test('same canonical decision logic, scoped compare-and-set, no publication',()=>{
  const start=src.indexOf('const decisionRow=');
  const claim=src.slice(start,src.indexOf("for (const channel of (channelScope ? [] : CHANNELS))",start));
  for(const token of ["eq('channel','linkedin_personal')","eq('state','blocked')","eq('decision','hold')",
    "eq('delivery_ref',null)","eq('xmin',version)","String(previous.xmin??'')","PERSONAL_VERSION_MISSING",
    'claim.data?.length!==1','PERSONAL_PLANNING_COMPLETE'])assert.ok(claim.includes(token),token);
  assert.doesNotMatch(claim,/publisher|fetch\(|\.insert\(|\.upsert\(/);
  assert.ok(src.includes("for (const channel of (channelScope ? [] : CHANNELS))"));
  assert.ok(src.includes("shouldPreserveExisting(previous,channel,personalSource,consumedCapabilityChannels,priorPersonalObligation)"));
  assert.ok(src.includes("plannedDecision(channel,[personalSource],personalSource,instagramProof)"));
  assert.ok(src.includes("!isVerifiedPersonalExternalSourcePerspective(personalSource.evidence)"));
});

test('personal hold uses the exact PostgreSQL version from the evidence read',()=>{
  assert.match(src,/delivery_ref,delivery_evidence,xmin'/);
  assert.match(src,/\.eq\('xmin',version\)\.select\('channel'\)/);
  assert.ok(src.indexOf('PERSONAL_VERSION_MISSING')<src.indexOf('const claim=await db.from(\'powerhouse_channel_decisions\')'));
  const check=src.slice(src.indexOf('const version=String(previous.xmin'),src.indexOf('const claim=await db.from(\'powerhouse_channel_decisions\')'));
  const version=Function('previous','json',check+';return version;');
  for(const xmin of [undefined,null,'0','',-1,'32x'])assert.equal(version({xmin},v=>v).error,'PERSONAL_VERSION_MISSING');
  assert.equal(version({xmin:5241527},v=>v),'5241527');
});
test('scoped supplier SQL has an independently confirmed migration identity',()=>{
  const lock=JSON.parse(read('supabase/migration-history.lock.json'));
  assert.deepEqual(lock.applied.filter(row=>row.version==='20261220105000'),[{version:'20261220105000',name:'personal_source_hold_scope'}]);
});
