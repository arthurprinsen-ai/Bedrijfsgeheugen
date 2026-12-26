import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

test('seo-status.json has the exact order and format the page check writes',()=>{
  // The page check sorts keywords the Python way. Any other order opens a useless candidate on every site change.
  const out=execFileSync('python3',['-c',`
import json
text=open('seo-status.json',encoding='utf-8').read()
status=json.loads(text)
words=[row['zoekwoord'] for row in status['zoekwoorden']]
assert words==sorted(words), next(w for w,s in zip(words,sorted(words)) if w!=s)
assert len(words)==len(set(words)), 'duplicate keyword'
assert status['pijlers']==sorted(status['pijlers']), 'pillars'
assert text==json.dumps(status,ensure_ascii=False,indent=1)+'\\n', 'format'
`],{encoding:'utf8'});
  assert.equal(out,'');
});
test('the page check still sorts and compares without the date',()=>{
  const source=readFileSync('.github/scripts/seocontrole.py','utf8');
  assert.match(source,/for zw, eigenaar in sorted\(canonieke_eigenaren\.items\(\)\):/);
  assert.match(source,/if vorig_inhoud == nieuw_inhoud/);
});
