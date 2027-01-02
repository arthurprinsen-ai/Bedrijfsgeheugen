import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const {models}=JSON.parse(fs.readFileSync('data/ai-model-catalog-v1.json','utf8'));
const get=id=>models.find(m=>m.id===id);
test('the Google Flash prices of 2027 are in the price fields',()=>{
 for(const id of ['gemini-3.8-flash','gemini-3.7-flash','gemini-3.6-flash'])
  assert.deepEqual([get(id).input_usd_m,get(id).output_usd_m,get(id).cached_input_usd_m],[1.5,7.5,0.15],id);
 assert.deepEqual([get('gemini-3.8-flash-lite-tts').input_usd_m,get('gemini-3.8-flash-lite-tts').output_usd_m],[1,12]);
 assert.match(get('gemini-3.8-flash-tts').price_label.nl,/^Tekst \$1 in, audio \$18 uit/);
});
test('no model still announces a price rise for a date that its own receipts have passed',()=>{
 for(const m of models)for(const l of m.limitations||[]){
  const date=l.match(/Price rises on (\d{4}-\d\d-\d\d)/)?.[1];if(!date)continue;
  const last=m.verification_evidence.claim_evidence.filter(r=>r.claim==='pricing').map(r=>r.checked_on).sort().at(-1);
  assert.ok(!last||last<date,`${m.id}: ${l}`);
 }
});
