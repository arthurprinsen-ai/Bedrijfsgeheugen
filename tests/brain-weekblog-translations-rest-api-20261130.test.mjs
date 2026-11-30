import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const patch = JSON.parse(fs.readFileSync('config/bg-static-i18n-en.d/weekblog-rest-api-exact-online-2026-11-30.json', 'utf8'));

test('weekly article translations are complete and loadable by the static i18n cache', () => {
  assert.equal(Object.keys(patch).length, 70);
  for (const [source, target] of Object.entries(patch)) {
    assert.equal(typeof target, 'string', source);
    assert.ok(target.trim(), source);
  }
  assert.equal(patch['REST API Exact Online: koppelgids voor developers'], 'Exact Online REST API: an integration guide for developers');
});

test('numbers in the article survive translation', () => {
  for (const [source, target] of Object.entries(patch)) {
    for (const number of source.match(/\d+(?:\.\d+)?/g) ?? []) {
      assert.ok(target.includes(number), `${number} missing in: ${target}`);
    }
  }
});
