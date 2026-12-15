import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('the content headline width does not depend on which font is loaded',()=>{
  const rules=readFileSync('assets/rituals-belevenis.css','utf8').split('\n').filter(line=>line.startsWith('html body .inhoud-kop h1{'));
  assert.equal(rules.length,1);
  assert.match(rules[0],/max-width:11\.7em!important/);
  assert.doesNotMatch(rules[0],/max-width:[\d.]+ch/);
});

test('the hero intro keeps the Instrument Sans text measure across fallback fonts',()=>{
  const rules=readFileSync('assets/rituals-belevenis.css','utf8').split('\n')
    .filter(line=>line.startsWith('html body .inhoud-kop .intro{'));
  assert.equal(rules.length,1);
  assert.match(rules[0],/max-width:31\.625rem!important/);
  assert.doesNotMatch(rules[0],/max-width:[\d.]+(?:ch|ex|cap|ic)/);
});
