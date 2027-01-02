import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

test('unfilled fields and writer instructions are refused, normal copy is not', () => {
  const py = `
import sys
sys.path.insert(0,'scripts')
from brain.publish_approved_blog_v2_core import template_residue as r
assert r('## Kop\\nFAQ: vraag? || antwoord.')
assert r('Onderaan vind je een natuurlijke call-to-action naar de scan')
assert r('## Van scan naar uitvoering: praktische CTA')
assert r('Tekst [INVULLEN naam]')
assert r('FAQ: Hoe lang duurt een koppeling? || Dat hangt af van de pakketten.') is None
assert r('Stel een vraag aan je leverancier en wacht op antwoord.') is None
`;
  const p = spawnSync('python3', ['-B', '-c', py], { encoding: 'utf8' });
  assert.equal(p.status, 0, p.stderr);
});

test('no published blog shows an empty question or answer', () => {
  const bad = readdirSync('blog').filter(slug => {
    const file = `blog/${slug}/index.html`;
    return existsSync(file) && /(<strong>vraag\?<\/strong>|"name":"vraag\?"|"text":"antwoord\.")/.test(readFileSync(file, 'utf8'));
  });
  assert.deepEqual(bad, []);
});

test('an empty approved queue only passes when a blog of today is on main', () => {
  const w = readFileSync('.github/workflows/approved-central-blog.yml', 'utf8');
  assert.match(w, /powerhouse-blog-\$\(TZ=Europe\/Amsterdam date \+%F\)\.json/);
  assert.match(w, /NO_DUE_BLOG: daily blog obligation has no eligible approved article"\s+exit 1/);
});
