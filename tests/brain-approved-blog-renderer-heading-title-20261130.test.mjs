import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const script = String.raw`
import sys, tempfile, pathlib, hashlib
sys.path.insert(0,'scripts')
import publish_approved_blog as base
import publish_approved_blog_v2 as v2
from brain import publish_approved_blog_v2_core as core
raw='## Waarom koppelingen\nEen zakelijke toelichting.\n### Stappen\nVolg de procedure.\n\n- Eén\n- Twee\n\nFAQ: Vraag? || Antwoord.'
out=base.render(raw)
assert '<h2>Waarom koppelingen</h2>' in out
assert '<h3>Stappen</h3>' in out
assert 'Een zakelijke toelichting.</p>' in out
assert 'Volg de procedure.</p>' in out
assert '<ul><li>Eén</li><li>Twee</li></ul>' in out
assert '<strong>Vraag?</strong><br>Antwoord.' in out
q={'title':'voorbereiden op een koppeling: praktische gids','source':'approved-fixture','slug':'voorbereiden-op-een-koppeling-praktische-gids','keyword':'koppeling','meta':'fixture koppeling','blogtext':raw}
before=core.actual_hash(q)
template='<title>old</title><meta name="description" content=""><link rel="canonical" href=""><meta name="bg-zoekwoord" content=""><meta property="og:title" content=""><meta property="og:description" content=""><meta property="og:url" content=""><script type="application/ld+json">{}</script><body><main></main></body>'
rendered=core.instrument_content_id(base.article(template,q),q['slug'])
assert '<title>Voorbereiden op een koppeling: praktische gids</title>' in rendered
assert '<h1>Voorbereiden op een koppeling: praktische gids</h1>' in rendered
assert q['title']=='voorbereiden op een koppeling: praktische gids'
assert core.actual_hash(q)==before
with tempfile.TemporaryDirectory() as td:
 p=pathlib.Path(td)/'index.html'
 p.write_text(rendered,encoding='utf-8')
 v2._validate_existing_article(p,q)
 p.write_text(rendered.replace('<h1>Voorbereiden','<h1>Andere'),encoding='utf-8')
 try: v2._validate_existing_article(p,q)
 except SystemExit: pass
 else: raise AssertionError('mismatched title and heading accepted')
assert base.display_title('API-koppeling')=='API-koppeling'
`;
test('approved blog renderer splits headings from prose and preserves approved source hash',()=>{
 const r=spawnSync('python3',['-c',script],{encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);
});
