import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

// Fingerprint: seo|blog-title|cut-off-on-dangling-preposition|20261226-v1
// Measured 2026-12-26: 3 of 69 published articles (17, 23, 24 Dec) have the title
// "AI koppelen aan je boekhouding: zo houd je controle over", cut off on "over".
const py=String.raw`
import importlib.util,json
spec=importlib.util.spec_from_file_location('publisher','tools/site-shell/publish_powerhouse_blog_artifact.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
focus='AI koppelen aan je boekhouding'
titles=[
 'AI koppelen aan je boekhouding: zo houd je controle over gegevens en toegang',
 'AI koppelen aan je boekhouding: zo houd je controle over je gegevens bij de koppeling met AI',
 'AI koppelen aan je boekhouding: zo houd je grip op wie bij welke gegevens kan komen',
 'AI koppelen aan je boekhouding',
 'Offertes opvolgen zonder CRM: zo richt je het in',
]
print(json.dumps([m.seo_title(t,focus if i<4 else 'offertes opvolgen zonder CRM') for i,t in enumerate(titles)],ensure_ascii=False))
`;
const run=spawnSync('python3',['-c',py],{encoding:'utf8'});
assert.equal(run.status,0,run.stderr);
const out=JSON.parse(run.stdout);

test('a generated SEO title never ends on a word that cannot end a Dutch title',()=>{
  const forbidden=/\s(?:en|of|tussen|voor|met|in|op|de|het|een|over|van|naar|bij|door|om|uit|tot|zonder)$/i;
  const determiner=/\s(?:over|van|naar|bij|door|om|uit|tot|zonder|voor|met|op|in|aan)\s(?:je|jouw|uw|de|het|een)$/i;
  // Titles that fit in 60 characters are returned as written (a separable verb may end on "in").
  for(const t of out.slice(0,3)){
    assert.doesNotMatch(t,forbidden,t);
    assert.doesNotMatch(t,determiner,t);
    assert.ok(t.length<=60,t);
  }
});

test('the 24-Dec cut-off title is repaired and short complete titles are untouched',()=>{
  assert.equal(out[0],'AI koppelen aan je boekhouding: zo houd je controle');
  assert.equal(out[1],'AI koppelen aan je boekhouding: zo houd je controle');
  assert.equal(out[3],'AI koppelen aan je boekhouding');
  assert.equal(out[4],'Offertes opvolgen zonder CRM: zo richt je het in');
});
