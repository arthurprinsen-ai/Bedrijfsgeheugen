import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('twinfield-koppeling.html', 'utf8');
const faqPart = html.slice(html.indexOf('<h2>Veelgestelde vragen</h2>'));

test('Twinfield FAQ uses the h3 question markup the build reads for FAQPage structured data', () => {
  const items = [...faqPart.matchAll(/<div class="faq-item"><h3>([^<]*\?)<\/h3><p>([^<]{31,})<\/p><\/div>/g)];
  assert.equal(items.length, 7);
  assert.doesNotMatch(faqPart.slice(0, faqPart.indexOf('</section>')), /vraagblok/);
});
