import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync('ai-modelwijzer.html','utf8');
const source=JSON.parse(fs.readFileSync('data/ai-model-catalog-v1.json','utf8'));
const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const code=cut('function taskSignal(text)','function scoreModel(')+cut('function fullSupplierEvidence(m)','function advise(){');
const day=n=>new Date(Date.now()-n*86400000).toISOString().slice(0,10);
// Dates are moved relative to today, so the test does not expire with the evidence.
const refresh=(c,age)=>{for(const m of c.models){const e=m.verification_evidence,old=e.checked_on;if(old<'2026-12-20')continue;e.checked_on=day(age);for(const r of e.claim_evidence)if(r.checked_on===old)r.checked_on=day(age);}return c;};
function run({checked=[],age=1,change=()=>{},text=''}={}){
  const catalog=refresh(structuredClone(source),age);change(catalog);
  const box={catalog,Date,text,$:id=>({checked:checked.includes(id)}),supportsZdr:()=>true,customerControlled:()=>true,
    scoreModel:m=>m.scores.reasoning,monthlyCost:()=>1,money:String,why:()=>'',out:null};
  vm.createContext(box);
  vm.runInContext(code+';out={list:orientationList(text,"balanced"),all:catalog.models.filter(orientationEligible),approved:catalog.models.filter(eligible)}',box);
  return box.out;
}
test('visitors get up to three current models from different suppliers',()=>{
  const {list,all,approved}=run();
  assert.equal(list.length,3);
  assert.equal(new Set(list.map(m=>m.provider)).size,3);
  assert.equal(approved.length,0,'orientation never turns into approval');
  for(const m of all){assert.equal(m.status,'active');assert.ok(m.input_usd_m!=null);}
});
test('replaced models are left out',()=>{
  const ids=run().all.map(m=>m.id);
  for(const m of source.models.filter(m=>m.replaces)){
    for(const old of m.replaces){
      assert.ok(source.models.some(o=>o.id===old),old);
      assert.ok(!ids.includes(old),old);
    }
  }
});
test('EU, zero-retention and own-control requirements stay closed',()=>{
  for(const id of ['euOnly','zdr','customerControl'])assert.equal(run({checked:[id]}).all.length,0,id);
});
test('self-hosting and open-weight wishes are respected',()=>{
  for(const m of run({checked:['selfHost','openWeights']}).all)assert.ok(m.self_host&&m.open_weights);
});
test('evidence older than 14 days, in the future or without a price receipt closes the list',()=>{
  assert.equal(run({age:16}).all.length,0);
  assert.equal(run({age:-2}).all.length,0);
  assert.equal(run({change:c=>c.models.forEach(m=>{m.verification_evidence.claim_evidence=m.verification_evidence.claim_evidence.filter(r=>r.claim!=='pricing');})}).all.length,0);
});
test('the page labels the list and keeps the approval message',()=>{
  assert.match(html,/Ter oriëntatie, niet onafhankelijk goedgekeurd/);
  assert.match(html,/geen meting/);
  assert.match(html,/Geen automatisch geverifieerde aanbeveling beschikbaar/);
  assert.match(html,/if\(!fullSupplierEvidence\(m\)\)return false/);
});
test('a question about making images or video only lists models that can do that',()=>{
  for(const [text,skill] of [['afbeeldingen maken',/image generation/],['afbeelding genereren beeld maken marketing visuals',/image generation/],['video genereren video maken marketing',/video generation/]]){
    const {list}=run({text});
    assert.ok(list.length>=1,text);
    for(const m of list)assert.match(m.strengths.join(' '),skill,m.id);
  }
});
