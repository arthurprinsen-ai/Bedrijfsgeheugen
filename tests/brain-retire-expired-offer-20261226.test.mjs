import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('the expired offer page is gone and nothing public links to it',()=>{
  assert.equal(fs.existsSync('offerte.html'),false);
  for(const file of fs.readdirSync('.').filter(f=>f.endsWith('.html')))
    assert.doesNotMatch(fs.readFileSync(file,'utf8'),/href="(https:\/\/www\.bedrijfsgeheugen\.nl)?(\/en)?\/offerte(\.html)?["?#]/,file);
});
test('old offer links lead to the contact page in the same language',()=>{
  const rules=fs.readFileSync('_redirects','utf8').split('\n').map(line=>line.trim().split(/\s+/));
  for(const [from,to] of [['/offerte','/contact'],['/offerte.html','/contact'],['/en/offerte','/en/contact'],['/en/offerte.html','/en/contact']])
    assert.deepEqual(rules.find(r=>r[0]===from),[from,to,'302!']);
});
