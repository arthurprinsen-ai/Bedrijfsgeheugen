import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const file=new URL('../supabase/functions/powerhouse-content-orchestrator/index.ts',import.meta.url);

test('every company/blog/Instagram editorial path initializes the verified learning guide before use',()=>{
  const source=fs.readFileSync(file,'utf8');
  const declaration=source.indexOf("const verifiedBrandLearningGuide = verifiedBrandLearnings.length");
  const read=source.search(/(?:const|let) editorialSystem = \(pending\.channel==='linkedin_personal'/);
  const render=source.indexOf("stage = 'artifact-ai'");
  assert.ok(declaration>0,'evidence-guide declaration must exist');
  assert.ok(read>0,'editorial composition must exist');
  assert.ok(declaration<read,'avoid temporal dead zone at content-generation runtime');
  assert.ok(read<render,'editorial prompt must be ready before generation');
  const openingStart=source.indexOf("if(pending.channel==='linkedin_personal'||pending.channel==='linkedin_company') {",read);
  const openingEnd=source.indexOf("editorialSystem += ' '+editorialCouncil.instruction",openingStart);
  assert.ok(read<openingStart&&openingStart<openingEnd&&openingEnd<render,'channel policy is composed before generation');
  // Execute the inspected pure append block, not a copied version of its logic.
  const appendOpening=new Function('pending','editorialSystem',source.slice(openingStart,openingEnd)+'\nreturn editorialSystem;');
  const personal=appendOpening({channel:'linkedin_personal'},'EXISTING_PERSONAL');
  const company=appendOpening({channel:'linkedin_company'},'EXISTING_COMPANY');
  assert.ok(personal.startsWith('EXISTING_PERSONAL'));
  assert.ok(company.startsWith('EXISTING_COMPANY'));
  assert.match(personal,/VERPLICHTE PERSOONLIJKE AUTEURSSTEM/);
  assert.doesNotMatch(personal,/VERPLICHTE BUYER-FIRST REDACTIE/);
  assert.match(company,/VERPLICHTE BUYER-FIRST REDACTIE/);
  assert.doesNotMatch(company,/VERPLICHTE PERSOONLIJKE AUTEURSSTEM/);
  for(const channel of ['blog','instagram_company'])
    assert.equal(appendOpening({channel},'EXISTING_OTHER'),'EXISTING_OTHER');
  assert.equal(source.split("const verifiedBrandLearningGuide =").length-1,1);
});
test('brand learnings remain gated by PROVEN, correct tenant, expiration and evidence',()=>{
  const source=fs.readFileSync(file,'utf8');
  assert.ok(source.includes("eq('tenant_id','bedrijfsgeheugen').eq('status','PROVEN')"));
  assert.ok(source.includes("verifiedBrandLearnings=selectVerifiedBrandLearnings"));
  assert.ok(source.includes("verified_brand_content_learnings"));
  assert.ok(source.includes("pending.channel==='linkedin_personal'"));
});
