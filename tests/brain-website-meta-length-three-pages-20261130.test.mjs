import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => fs.readFileSync(path, 'utf8');
const meta = (path) => read(path).match(/<meta name="description" content="([^"]*)"/)[1];
const patch = JSON.parse(read('config/bg-static-i18n-en.d/meta-length-three-pages-2026-11-30.json'));
const kloof = JSON.stringify(JSON.parse(read('site/inhoudspaginas.json')))
  .match(/"omschrijving":"(Gratis kwartaalmagazine[^"]*)"/)[1];

test('three long page descriptions fit the search result range and keep an English translation', () => {
  for (const text of [meta('kennis/index.html'), meta('ai-modelwijzer.html'), kloof]) {
    assert.ok(text.length >= 70 && text.length <= 160, `${text.length}: ${text}`);
    assert.ok(patch[text]?.trim(), `missing translation: ${text}`);
  }
});
