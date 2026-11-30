import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('the research page links to the quarterly magazine, in both languages',()=>{
  const pages=JSON.parse(fs.readFileSync('site/inhoudspaginas.json','utf8'));
  const research=pages.find(page=>page.pad==='/onderzoeken');
  assert.equal(research.cta2.href,'/de-kloof');
  const english=JSON.parse(fs.readFileSync('config/bg-static-i18n-en.d/de-kloof-link-2026-11-30.json','utf8'));
  assert.ok(english[research.cta2.tekst]);
});
