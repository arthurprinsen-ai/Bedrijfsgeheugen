import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const contract = read('../tools/seo-order-engine/money-contract-v2.mjs');
const english = JSON.parse(read('../config/bg-static-i18n-en.json'));
const sentence = 'We voeren de vervolgstap uit of plannen die in en controleren het resultaat.';

test('shared money-page steps follow the brand wording rule', () => {
  const how = contract.match(/data-bg-money-section="how">[\s\S]*?<\/ol>/)?.[0] ?? '';
  assert.ok(how.includes(sentence));
  assert.doesNotMatch(how, /implement(eren|atie)|strategisch|waardevol/i);
});

test('the changed sentence keeps its English translation', () => {
  assert.ok(JSON.stringify(english).includes(JSON.stringify(sentence) + ':'));
});
