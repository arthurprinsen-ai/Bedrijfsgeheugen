import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=read('data/ai-model-catalog-v1.json'),status=read('portal-v2/ai-model-supplier-status-v1.json');
const added=catalog.models.filter(m=>m.score_basis);
const get=id=>catalog.models.find(m=>m.id===id);
const ids=['claude-fable-5-2','claude-haiku-5-5','claude-opus-5-6','claude-sonnet-5-6','embed-v5.0-fast','embed-v5.0-pro','gemini-4-carbon','gemini-4-hydrogen','gemini-4-live-translate','gemini-4-neon','gemini-decision-2','gemini-embedding-2','gemini-helium','gemini-live-1','gemini-nano-banana-3','gemini-omni-1.2-flash','gemini-transcribe-1','gemini-transcribe-live-1','genie-4','glm-5.4','gpt-6.1-terra','gpt-6.2-sol','gpt-6.3-astra','gpt-image-2.6-flare','gpt-image-2.6-sunburst','gpt-live-1.2','gpt-transcribe','granite-4.2-30b','granite-4.2-3b','granite-4.2-8b','grok-4.3','grok-imagine-video-1.5','grok-imagine-video-1.5-lite','grok-voice-3.0','kimi-k3.1-pro','lyria-4','mai-code-2-flash','mai-image-2.7','mistral-large-4','nemotron-3-ultra-550b-a55b','nemotron-3.5-lightning-30b-a3b','qwen3.8-flash','qwen4-max','rerank-v5.0-fast','rerank-v5.0-pro'];

test('the December models are present once and the stated count follows the records',()=>{
  // The only place that pins the number; the other tests follow coverage.model_count.
  assert.equal(catalog.models.length,155);
  assert.deepEqual(added.map(m=>m.id).sort(),ids);
  assert.equal(catalog.coverage.model_count,catalog.models.length);
  assert.deepEqual([...status.additions.model_ids].sort(),ids);
});
test('a verified claim always has a receipt of the same day and prices match that receipt',()=>{
  for(const m of added){
    const e=m.verification_evidence;
    for(const c of e.verification_required)
      assert.equal(e.verified_claims.includes(c),e.claim_evidence.some(r=>r.claim===c&&r.checked_on===e.checked_on&&m.supplier_audit.claim_evidence_classification[c]==='MODEL_SOURCE_RECEIPT_PRESENT_REVIEW_REQUIRED'),`${m.id}: ${c}`);
    if(m.input_usd_m==null)continue;
    const price=e.claim_evidence.find(r=>r.claim==='pricing').observed_value.replace(/\$(\d+\.\d*?)0+(?!\d)/g,'$$$1');
    for(const v of [m.input_usd_m,m.output_usd_m,m.cached_input_usd_m].filter(v=>v!=null))assert.ok(price.includes('$'+v),`${m.id}: ${v} not in ${price}`);
  }
});
test('no added model is approved, recommended or scored as if measured',()=>{
  for(const m of added){
    assert.equal(m.supplier_audit.automatic_recommendation_eligible,false);
    assert.equal(m.supplier_audit.independent_verification_required,true);
    // Full means six receipts of one day, not approval.
    const e=m.verification_evidence;
    if(e.claim_scope==='full')assert.deepEqual(e.not_verified,[],m.id);
    else assert.equal(e.claim_scope,'partial');
    assert.equal(status.records[m.id],'PARTIAL');
    assert.notEqual(m.eu_processing,true);
    assert.ok(m.limitations.some(l=>/were not measured/.test(l)));
  }
});
test('default 30-day retention is shown on the two models that require it',()=>{
  for(const m of added)assert.equal(m.limitations.some(l=>/30-day data retention/.test(l)),['claude-fable-5-2','claude-opus-5-6'].includes(m.id),m.id);
});
test('a model that its supplier already replaced is not added as new',()=>assert.equal(get('gemini-4-argon'),undefined));
test('no record is older than 14 days on the day of the December refresh',()=>{
  for(const m of catalog.models)assert.ok(m.verification_evidence.checked_on>='2026-12-12',m.id);
});
test('a model its supplier replaced is never active next to a claim that it is current',()=>{
  for(const id of ['gemini-3.8-flash','gemini-4-hydrogen','gemini-3.5-transcribe','rerank-4-pro','claude-opus-5-5','claude-sonnet-5-5'])assert.equal(get(id).status,'legacy',id);
  for(const id of ['gemini-omni-1.1-flash','gemini-3.1-flash-tts-preview'])assert.equal(get(id).status,'deprecated',id);
});
test('suppliers from China carry a Dutch warning when they can appear in the orientation list',()=>{
  for(const m of catalog.models.filter(m=>m.jurisdiction==='China'&&m.status==='active'&&m.input_usd_m!=null))assert.match(m.orientation_note_nl||'',/China/,m.id);
});
test('announced January 2027 price rises are visible',()=>{
  for(const id of ['gemini-3.8-flash','gemini-3.6-flash','gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts'])assert.ok(get(id).limitations.some(l=>l.includes('2027-01-01')),id);
});
