import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const script=path.resolve('scripts/brain/ai-model-intelligence-audit.mjs');
const load=()=>JSON.parse(fs.readFileSync('data/ai-model-catalog-v1.json','utf8'));
const day=n=>new Date(Date.now()-n*86400000).toISOString().slice(0,10);
function audit(change=()=>{}){
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'model-audit-'));
  try{
    const catalog=load();change(catalog);
    fs.mkdirSync(path.join(cwd,'data'));
    fs.writeFileSync(path.join(cwd,'data/ai-model-catalog-v1.json'),JSON.stringify(catalog));
    const run=spawnSync(process.execPath,[script],{cwd,encoding:'utf8'});
    const report=JSON.parse(fs.readFileSync(path.join(cwd,'artifacts/quality/ai-model-intelligence-audit.json'),'utf8'));
    return {code:run.status,report,out:run.stdout};
  }finally{fs.rmSync(cwd,{recursive:true,force:true});}
}
const recommend=(m,verified,checked)=>{m.supplier_audit.automatic_recommendation_eligible=true;
  m.verified_at=verified;m.verification_evidence.checked_on=checked;};

test('old research-only records are reported, not hidden and not blocking',()=>{
  const r=audit(c=>{for(const m of c.models)m.verification_evidence.checked_on=day(40);});
  assert.equal(r.code,0);
  assert.equal(r.report.state,'RESEARCH_ONLY_STALE');
  assert.equal(r.report.freshness.stale_supplier_check.length,load().models.length);
  assert.ok(r.out.includes(`::warning::${load().models.length} of ${load().models.length}`));
});
test('a recommendable model must be current on both dates',()=>{
  for(const [v,k] of [[day(20),day(1)],[day(1),day(20)],[day(1),day(-3)]]){
    const r=audit(c=>recommend(c.models[0],v,k));
    assert.equal(r.code,1);
    assert.equal(r.report.state,'REFRESH_REQUIRED');
    assert.deepEqual(r.report.freshness.stale_recommendable,['gpt-6-astra']);
  }
  assert.equal(audit(c=>recommend(c.models[0],day(1),day(1))).code,0);
  assert.equal(audit(c=>{c.models[1].auto_recommendation_eligible=true;}).code,1);
});
test('a missing supplier check, source or date still stops the run',()=>{
  for(const change of [m=>{delete m.verification_evidence.checked_on;},m=>{m.source='';},m=>{delete m.verified_at;},m=>{delete m.governance;}])
    assert.equal(audit(c=>change(c.models[3])).code,1);
});
test('everything current is FRESH',()=>{
  const r=audit(c=>{for(const m of c.models){m.verified_at=day(1);m.verification_evidence.checked_on=day(1);}});
  assert.equal(r.report.state,'FRESH');
});
test('the December check never claims more than it observed',()=>{
  // Records created on 2026-12-26 have their own test; they had no earlier verified_at to protect.
  const checked=load().models.filter(m=>m.verification_evidence.checked_on>'2026-10-27'&&!m.score_basis);
  assert.ok(checked.length>=90);
  for(const m of checked){
    const e=m.verification_evidence;
    for(const claim of ['model_id','status','pricing','capabilities','deployment','governance'])
      assert.equal(e.verified_claims.includes(claim),e.claim_evidence.some(r=>r.claim===claim&&r.checked_on===e.checked_on),`${m.id}: ${claim}`);
    assert.ok(m.verified_at<='2026-10-27',`${m.id}: partial check may not move verified_at`);
    assert.equal(m.supplier_audit.automatic_recommendation_eligible,false);
    assert.equal(e.claim_scope,'partial');
  }
});
