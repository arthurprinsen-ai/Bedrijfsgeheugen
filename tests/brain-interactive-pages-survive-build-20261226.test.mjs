import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ruimLeegOp} from '../tools/bouw-v18-chrome.mjs';
import {BRANCHES,OMVANGEN} from '../supabase/functions/_shared/benchmark-intake.mjs';
// One recognisable piece of code per script that must reach the live page.
const pages={'ai-scan':['asToevoegen','bg-benchmark-intake'],connect:['window.WL=WL'],monitor:['/api/monitor'],afmaakindex:['ONDERDELEN'],offerte:['window.__OFFERTE__ = [','ofRijen'],'ai-modelwijzer':['function advise()']};
const scripts=name=>{
  const html=fs.readFileSync(name+'.html','utf8');
  return pages[name].map(needle=>{
    const start=html.lastIndexOf('<script',html.lastIndexOf(needle)),open=html.indexOf('>',start);
    return {needle,attributes:html.slice(start,open),code:html.slice(open+1,html.indexOf('</script>',open))};
  });
};
for(const name of Object.keys(pages))test(`${name}: script and output elements survive the site build`,()=>{
  const html=fs.readFileSync(name+'.html','utf8'),built=ruimLeegOp(html);
  for(const s of scripts(name)){
    assert.ok(s.code.includes(s.needle),s.needle);
    assert.match(s.attributes,/data-bg-page-runtime="[^"]+"/,s.needle);
    for(const [,id] of s.code.matchAll(/(?:getElementById|\$|\bel)\('([A-Za-z_]\w*)'\)/g))
      if(html.includes(`id="${id}"`))assert.ok(built.includes(`id="${id}"`),`${name}: ${id} disappears in the build`);
  }
});
test('the waiting list uses only the form service named in the privacy statement',()=>{
  const html=fs.readFileSync('connect.html','utf8');
  assert.equal(html.includes('formsubmit'),false);
  assert.match(fs.readFileSync('privacy.html','utf8'),/Web3Forms/);
});
test('example tasks and repeated clicks do not reach the benchmark',()=>{
  const code=scripts('ai-scan').map(s=>s.code).join('\n');
  assert.match(code,/data-as-voorbeeld/);
  assert.match(code,/bezig\|\|gedaan\(\)/);
});
test('the monitor never shows an unknown number of participants',()=>assert.match(scripts('monitor')[0].code,/Number\.isFinite\(d\.deelnemers\)/));
test('a translated page still sends benchmark values the receiver accepts',()=>{
  const html=fs.readFileSync('ai-scan.html','utf8');
  for(const value of [...BRANCHES,...OMVANGEN])assert.ok(html.includes(`<option value="${value}">`),value);
});
