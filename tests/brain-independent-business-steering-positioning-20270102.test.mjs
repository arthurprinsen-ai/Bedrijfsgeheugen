import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDailySteeringPositioning } from '../tools/site-shell/apply-daily-steering-positioning.mjs';
const base='<main><section class="hero"><h1>Old</h1><p class="hero-sub">Old lead</p><a href="/zelfscan">Scan</a></section><section data-section="ai-ecosysteem"><span class="eyebrow">Powerhouse</span><h2>Old</h2><p class="lead">Old</p></section></main>';
const de=applyDailySteeringPositioning(base,'nl');
test('chosen strategy renders independent priority and evidence in NL, original CTA remains',()=>{
 assert.match(de,/Weet wat jouw bedrijf vandaag nodig heeft/);
 assert.match(de,/ook als je bestaande systemen al volstaan/);
 assert.match(de,/wat het kost/); assert.match(de,/wat het werkelijk oplevert/);
 assert.match(de,/href="\/zelfscan"/); assert.doesNotMatch(de,/Powerhouse/i);
 assert.equal(applyDailySteeringPositioning(de,'nl'),de);
});
test('English matches meaning and does not promise automatic results',()=>{
 const en=applyDailySteeringPositioning(base,'en');
 assert.match(en,/Know what your business needs today/);
 assert.match(en,/even when your existing systems are enough/);
 assert.match(en,/costs/); assert.doesNotMatch(en,/powerhouse/i);
 assert.equal(applyDailySteeringPositioning(en,'en'),en);
});
test('already rendered old v2 hero updates to owner-approved copy without duplicate markers',()=>{
 const old=base.replace('<h1>Old','<h1 data-bg-daily-steering-title="v2">Een week vrij').replace('class="hero-sub">Old lead','class="hero-sub" data-bg-daily-steering-copy="v2">Oude tekst');
 const update=applyDailySteeringPositioning(old,'nl');
 assert.match(update,/Weet wat jouw bedrijf vandaag nodig heeft/);
 assert.equal((update.match(/data-bg-daily-steering-copy="v2"/g)||[]).length,1);
 assert.doesNotMatch(update,/Oude tekst/);
 assert.equal(applyDailySteeringPositioning(update,'nl'),update);
});

import {applyBusinessOSPositioning} from '../tools/site-shell/apply-business-os-positioning.mjs';
for(const page of ['home','price','product','how']){
 test(`existing ${page} retains links and displays the same business decision method`,()=>{
  const src='<html><head></head><body><main><h1>Original H1</h1><a href="/contact">Original CTA</a><section id="prijzen-pakketten"><p>€ 299</p></section></main></body></html>';
  const out=applyBusinessOSPositioning(src,{page,locale:'nl'});
  assert.match(out,/Wat verdient voorrang/); assert.match(out,/niets veranderen/); assert.match(out,/kosten en mogelijke opbrengst/);assert.match(out,/aantoonbaar resultaat/);
  assert.match(out,/href="\/contact"/); assert.match(out,/€ 299/);assert.ok(out.indexOf('Original H1')<out.indexOf('data-bg-business-os-journey'));
  assert.equal(applyBusinessOSPositioning(out,{page,locale:'nl'}),out);
 });
}
