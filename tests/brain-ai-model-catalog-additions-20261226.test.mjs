import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read('data/ai-model-catalog-v1.json'),status=read('portal-v2/ai-model-supplier-status-v1.json');
const added=catalog.models.filter(m=>m.score_basis);
const get=id=>catalog.models.find(m=>m.id===id);
const ids=['claude-fable-5-2','claude-haiku-5-5','claude-opus-5-6','claude-sonnet-5-6','gemini-4-carbon','gemini-4-hydrogen','gemini-4-neon','gpt-6.2-sol','gpt-6.3-astra','mistral-large-4'];

test('the ten December models are present once and the stated count follows the records',()=>{
  assert.deepEqual(added.map(m=>m.id).sort(),ids);
  assert.equal(catalog.coverage.model_count,catalog.models.length);
  assert.deepEqual([...status.additions.model_ids].sort(),ids);
});
test('a verified claim always has a receipt of the same day and prices match that receipt',()=>{
  for(const m of added){
    const e=m.verification_evidence;
    for(const c of e.verification_required)
      assert.equal(e.verified_claims.includes(c),e.claim_evidence.some(r=>r.claim===c&&r.checked_on===e.checked_on&&m.supplier_audit.claim_evidence_classification[c]==='MODEL_SOURCE_RECEIPT_PRESENT_REVIEW_REQUIRED'),`${m.id}: ${c}`);
    const price=e.claim_evidence.find(r=>r.claim==='pricing').observed_value.replace(/\$(\d+\.\d*?)0+(?!\d)/g,'$$$1');
    for(const v of [m.input_usd_m,m.output_usd_m,m.cached_input_usd_m])assert.ok(price.includes('$'+v),`${m.id}: ${v} not in ${price}`);
  }
});
test('no added model is approved, recommended or scored as if measured',()=>{
  for(const m of added){
    assert.equal(m.supplier_audit.automatic_recommendation_eligible,false);
    assert.equal(m.supplier_audit.independent_verification_required,true);
    assert.equal(m.verification_evidence.claim_scope,'partial');
    assert.equal(status.records[m.id],'PARTIAL');
    assert.notEqual(m.eu_processing,true);
    assert.ok(m.limitations.some(l=>/were not measured/.test(l)));
  }
});
test('default 30-day retention is shown on the two models that require it',()=>{
  for(const m of added)assert.equal(m.limitations.some(l=>/30-day data retention/.test(l)),['claude-fable-5-2','claude-opus-5-6'].includes(m.id),m.id);
});
test('a model that its supplier already replaced is not added as new',()=>assert.equal(get('gemini-4-argon'),undefined));
