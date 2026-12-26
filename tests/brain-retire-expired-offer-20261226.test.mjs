import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('the offer page holds only an expiry notice and nothing public links to it',()=>{
  const page=fs.readFileSync('offerte.html','utf8');
  assert.match(page,/Dit voorstel is verlopen/);
  assert.match(page,/<meta name="robots" content="noindex,follow">/);
  assert.doesNotMatch(page,/<script|&euro;|€|sprint/i);
  for(const file of fs.readdirSync('.').filter(f=>f.endsWith('.html')&&f!=='offerte.html'))
    assert.doesNotMatch(fs.readFileSync(file,'utf8'),/href="(https:\/\/www\.bedrijfsgeheugen\.nl)?(\/en)?\/offerte(\.html)?["?#]/,file);
});
test('old offer links lead to the contact page in the same language',()=>{
  const rules=fs.readFileSync('_redirects','utf8').split('\n').map(line=>line.trim().split(/\s+/));
  for(const [from,to] of [['/offerte','/contact'],['/offerte.html','/contact'],['/en/offerte','/en/contact'],['/en/offerte.html','/en/contact']])
    assert.deepEqual(rules.find(r=>r[0]===from),[from,to,'302!']);
});
test('the site shell keeps a deliberate noindex',()=>{
  const build=fs.readFileSync('tools/bouw-v18-chrome-alles.mjs','utf8');
  const keep=build.indexOf("if (/noindex/i.test(robots) &&");
  assert.ok(keep>build.indexOf('await bouwPagina({')&&keep<build.indexOf('goed++;'));
  assert.match(fs.readFileSync('tools/site-shell/apply-shell.mjs','utf8'),/if \(eigenRobots\) uit = /);
  for(const file of ['404.html','cms.html','offerte.html'])assert.match(fs.readFileSync(file,'utf8'),/<meta name="robots" content="noindex/,file);
});
