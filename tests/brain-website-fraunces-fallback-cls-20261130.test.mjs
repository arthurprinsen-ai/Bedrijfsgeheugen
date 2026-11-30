import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css=fs.readFileSync('assets/rituals-belevenis.css','utf8');

test('the serif stack tries metric matched fallbacks right after Fraunces',()=>{
  assert.match(css,/--rit-serif:"Fraunces R","Fraunces R Fallback","Fraunces R Fallback Noto","Fraunces R Fallback Times",/);
});

test('every Fraunces fallback face uses a local font with metric overrides',()=>{
  for(const name of ['Fraunces R Fallback','Fraunces R Fallback Noto','Fraunces R Fallback Times']){
    const face=css.match(new RegExp(`@font-face\\{font-family:"${name}";[^}]*\\}`))?.[0];
    assert.ok(face,name);
    assert.match(face,/src:local\(/);
    assert.match(face,/size-adjust:[\d.]+%;ascent-override:[\d.]+%;descent-override:[\d.]+%/);
    assert.doesNotMatch(face,/url\(/);
  }
});
