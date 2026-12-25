import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const afas = read('afas-koppeling.html');
const costs = read('blog/wat-kost-een-afas-koppeling/index.html');
const twinfield = read('twinfield-koppeling.html');

const faqNames = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .flatMap(match => JSON.parse(match[1])['@graph'] || [])
  .filter(node => node['@type'] === 'FAQPage')
  .flatMap(node => node.mainEntity.map(entry => entry.name));

test('the AFAS integration page owns the OCI intent', () => {
  assert.ok(afas.includes('id="oci-koppeling"'));
  assert.ok(faqNames(afas).includes('Wat is een AFAS OCI-koppeling?'));
  assert.ok(costs.includes('>AFAS-koppelingspagina</a>'));
  assert.equal(costs.includes('InSite- en goedkeuringsvragen'), false);
  assert.equal((costs.match(/OCI/g) || []).length, 1);
});

test('the Twinfield page answers bank and webshop questions with sources', () => {
  assert.ok(twinfield.includes('id="bank-koppelen"'));
  assert.ok(twinfield.includes('wolterskluwer.com/nl-nl/solutions/twinfield-accounting/functies/bankkoppeling'));
  const names = faqNames(twinfield);
  for (const name of ['Kan ik mijn bank koppelen aan Twinfield?', 'Kan ik mijn webshop koppelen aan Twinfield?']) {
    assert.ok(names.includes(name), name);
    assert.ok(twinfield.includes(`<h3>${name}</h3>`), name);
  }
});
