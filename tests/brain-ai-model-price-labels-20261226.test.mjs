import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {runInNewContext} from 'node:vm';

const {models}=JSON.parse(fs.readFileSync('data/ai-model-catalog-v1.json','utf8'));
const labelled=models.filter(m=>m.price_label);
const amounts=text=>[...String(text).matchAll(/(?:\$|USD )(\d[\d,]*(?:\.\d+)?)/g)].map(x=>Number(x[1].replaceAll(',','')));
const receipts=m=>m.verification_evidence.claim_evidence.filter(r=>r.claim==='pricing');

test('every amount on a label comes from a supplier receipt of that date',()=>{
  assert.ok(labelled.length>=50);
  for(const m of labelled){
    const p=m.price_label;
    assert.ok(p.nl&&p.en,m.id);
    assert.match(p.checked_on,/^20\d\d-\d\d-\d\d$/);
    assert.deepEqual(amounts(p.nl),amounts(p.en),m.id);
    if(!amounts(p.nl).length)continue;
    const receipt=receipts(m).find(r=>r.checked_on===p.checked_on&&r.url===p.source&&amounts(p.nl).every(v=>amounts(r.observed_value).includes(v)));
    assert.ok(receipt,`${m.id}: ${p.nl}`);
  }
});
test('a free-download label is only used for open weights',()=>{
  for(const m of labelled.filter(m=>/Gratis te downloaden/.test(m.price_label.nl)))assert.equal(m.open_weights,true,m.id);
});
test('active models without any price information are named here on purpose',()=>{
  const missing=models.filter(m=>m.status==='active'&&(m.input_usd_m==null||m.output_usd_m==null)&&!m.price_label&&!m.unit_price&&m.pricing_basis?.unit!=='audio_minute').map(m=>m.id);
  // Microsoft's own price page was not readable; third-party figures are not used.
  assert.deepEqual(missing,['mai-code-2-flash']);
});
test('the Modelwijzer shows the label with its date in the language of the page',()=>{
  const html=fs.readFileSync('ai-modelwijzer.html','utf8'),start=html.indexOf('function priceDescriptor(m){'),end=html.indexOf('function monthlyCost(m)',start);
  const lyria=models.find(m=>m.id==='lyria-4');
  for(const [T,text] of [[nl=>nl,'$0.10 per nummer (gezien op 2026-12-26)'],[(nl,en)=>en,'$0.10 per song (seen on 2026-12-26)']]){
    const scope={T};runInNewContext(html.slice(start,end),scope);
    assert.equal(scope.priceDescriptor(lyria),text);
  }
  assert.match(html,/!m\.price_label&&m\.input_usd_m!=null\?`Input /);
});
