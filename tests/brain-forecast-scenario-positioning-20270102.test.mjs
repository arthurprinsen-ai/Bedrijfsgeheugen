import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDailySteeringPositioning } from '../tools/site-shell/apply-daily-steering-positioning.mjs';
import { applyBusinessOSPositioning } from '../tools/site-shell/apply-business-os-positioning.mjs';
const seed='<html><head><title>Original SEO</title><link rel="canonical" href="https://www.bedrijfsgeheugen.nl/"></head><body><main><section class="hero"><h1>Original H1</h1><p class="hero-sub">Original lead</p><a href="/contact">Original CTA</a></section><section data-section="ai-ecosysteem"><span class="eyebrow">Existing details</span><h2>Old technical heading</h2><p class="lead">Old tech</p></section><section id="prijzen-pakketten">€ 299</section></main><button id="bgCookieDeny">Deny</button><button id="bgCookieAccept">Allow</button></body></html>';
const checks={
 nl:{hero:/vooruitkijken/i,example:/fictief voorbeeld: omzet 10% lager of kosten 5% hoger/i,range:/bandbreedtes/i,actual:/verwachting met het werkelijke resultaat/i,limits:/geen zekerheid/i,conditional:/waar ingericht.*automatisch/i,nonfinancial:/capaciteit daalt, klantvraag stijgt of risico’s groeien/i,prototype:/taakvolgorde.*prototype.*niet live bewezen/i},
 en:{hero:/look ahead/i,example:/hypothetical example: revenue 10% lower or costs 5% higher/i,range:/ranges/i,actual:/expectation with the actual outcome/i,limits:/not a certainty/i,conditional:/where configured.*automatically/i,nonfinancial:/capacity falls, customer demand rises or risks grow/i,prototype:/task order.*prototype.*not proven live/i}
};
for(const locale of ['nl','en']){
 test(`${locale} homepage promises foresight not guaranteed results; examples are hypothetical and original routes/metadata/consent remain`,()=>{
  const result=applyDailySteeringPositioning(seed,locale),x=checks[locale];
  const hero=/<p[^>]*data-bg-daily-steering-copy="v2"[^>]*>[\s\S]*?<\/p>/.exec(result)?.[0];
  assert.match(hero,x.hero);
  for(const key of ['example','range','actual','limits','conditional','nonfinancial','prototype'])assert.match(result,x[key],key);
  assert.match(result,/<title>Original SEO<\/title>/);
  assert.match(result,/rel="canonical" href="https:\/\/www\.bedrijfsgeheugen\.nl\//);
  assert.match(result,/href="\/contact">Original CTA/);
  assert.match(result,/id="bgCookieDeny"/);assert.match(result,/id="bgCookieAccept"/);
  assert.equal(applyDailySteeringPositioning(result,locale),result);
  assert.equal((result.match(/data-bg-business-value-first="v1"/g)||[]).length,1);
 });
 for(const page of ['home','price','product','how']){
  test(`${locale} ${page} existing decision method includes input, ranges, scenario example and actual result`,()=>{
   const out=applyBusinessOSPositioning(seed,{locale,page}),x=checks[locale];
   for(const key of ['example','range','actual','limits','conditional','nonfinancial','prototype'])assert.match(out,x[key],key);
   assert.match(out,/href="\/contact">Original CTA/);assert.match(out,/€ 299/);
   assert.equal(applyBusinessOSPositioning(out,{locale,page}),out);
   assert.equal((out.match(/data-bg-business-os-journey="v1"/g)||[]).length,1);
  });
 }
 test(`${locale} existing generated value-first and one-roof markers upgrade in place`,()=>{
  const legacy=seed.replace('</main>','<section data-bg-business-value-first="v1"><p>Old value copy</p></section><section data-bg-business-os-journey="v1"><p>Wat verdient voorrang?</p><p>What takes priority?</p><p>Old journey copy</p></section></main>');
  const home=applyDailySteeringPositioning(legacy,locale);
  const out=applyBusinessOSPositioning(home,{locale,page:'home'});
  assert.doesNotMatch(out,/Old value copy|Old journey copy/);
  for(const key of ['example','range','actual','limits','conditional','nonfinancial','prototype'])assert.match(out,checks[locale][key],key);
  assert.equal((out.match(/data-bg-business-value-first="v1"/g)||[]).length,1);
  assert.equal((out.match(/data-bg-business-os-journey="v1"/g)||[]).length,1);
  assert.equal(applyBusinessOSPositioning(applyDailySteeringPositioning(out,locale),{locale,page:'home'}),out);
 });
}

test('already emitted scenario example cannot mask stale methodology copy; combined homepage has one example',()=>{
 const first=applyDailySteeringPositioning(seed,'nl');
 const stale=first.replace('Vergelijk op basis van beschikbare data en aannames doorgerekende scenario’s, met bandbreedtes waar de gegevens dit toelaten.','STALE FORECAST METHOD');
 const next=applyDailySteeringPositioning(stale,'nl');
 assert.doesNotMatch(next,/STALE FORECAST METHOD/);
 const combined=applyBusinessOSPositioning(next,{locale:'nl',page:'home'});
 assert.equal((combined.match(/Fictief voorbeeld: omzet 10% lager of kosten 5% hoger/g)||[]).length,1);
 assert.equal(applyBusinessOSPositioning(applyDailySteeringPositioning(combined,'nl'),{locale:'nl',page:'home'}),combined);
});
