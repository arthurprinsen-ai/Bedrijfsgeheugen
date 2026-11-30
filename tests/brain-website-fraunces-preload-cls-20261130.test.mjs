import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { metLettertypeTerugval, FRAUNCES_PRELOAD } from '../tools/site-shell/lettertype-terugval.mjs';

const count=html=>html.split(FRAUNCES_PRELOAD).length-1;

test('pages that load the Fraunces stylesheet preload the font exactly once',()=>{
  for(const head of ['','<style id="bg-lettertype-terugval"></style>']){
    const once=metLettertypeTerugval(`<html><head>${head}<link rel="stylesheet" href="/assets/rituals-belevenis.css?v=1"></head><body></body></html>`);
    assert.equal(count(once),1);
    assert.equal(metLettertypeTerugval(once),once);
  }
});

test('other pages do not download the headline font early',()=>{
  assert.equal(count(metLettertypeTerugval('<html><head></head><body></body></html>')),0);
});

test('the preloaded file is the one the stylesheet uses',()=>{
  const href=FRAUNCES_PRELOAD.match(/href="([^"]+)"/)[1];
  assert.ok(fs.readFileSync('assets/rituals-belevenis.css','utf8').includes(`url("${href}")`));
});
