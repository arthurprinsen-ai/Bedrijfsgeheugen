import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {validateApprovedBlog} from '../tools/content-growth/openai-approved-blog.mjs';

// Producer and publisher must reject the same candidates: since 23 November 2026
// the weaker producer queued articles that the publisher refused every day.
const sentence='Controleer de bron, wijs een eigenaar aan, meet het resultaat en bespreek concrete verbeterstappen met het team.';
const blogtext=['Kennis borgen begint bij de bron.','## Kennis borgen in de praktijk',Array(40).fill(sentence).join(' '),
  '## Onze aanpak',Array(20).fill(sentence).join(' '),'FAQ: Waar begin je? || Bij de bron.','FAQ: Wie? || De eigenaar.'].join('\n\n');
const good={title:'Kennis borgen zonder losse lijstjes',slug:'kennis-borgen-zonder-lijstjes',keyword:'kennis borgen',
  meta:'Kennis borgen: ontdek hoe je kritieke kennis structureert, overdraagbaar maakt en omzet in een werkbare aanpak voor je hele team.',
  blogtext,brain_reason:'Aggregated public signals only.'};

test('a publishable candidate passes',()=>assert.doesNotThrow(()=>validateApprovedBlog(good)));

for (const [name,patch,code] of [
  ['title over 60',{title:'Kennis borgen '+'x'.repeat(50)},/TITLE_INVALID/],
  ['keyword not in title',{title:'Zo houd je overzicht in je team'},/KEYWORD_MISSING_IN_TITLE/],
  ['keyword not in meta',{meta:good.meta.replace('Kennis borgen','Overzicht')},/KEYWORD_MISSING_IN_META/],
  ['keyword not in intro',{blogtext:Array(8).fill(sentence).join(' ')+'\n\n'+blogtext},/KEYWORD_MISSING_IN_INTRO/],
  ['keyword not in H2',{blogtext:blogtext.replace('## Kennis borgen in de praktijk','## In de praktijk')},/KEYWORD_MISSING_IN_H2/],
  ['no method H2',{blogtext:blogtext.replace('## Onze aanpak','## Verder')},/METHOD_H2_REQUIRED/],
  ['one FAQ only',{blogtext:blogtext.replace('FAQ: Wie? || De eigenaar.','')},/FAQ_REQUIRED/],
]) test('rejects: '+name,()=>assert.throws(()=>validateApprovedBlog({...good,...patch}),code));

test('one invalid queue row does not block the next valid due article',()=>{
  const script=`
import sys
sys.path.insert(0,'scripts')
import publish_approved_blog_v2 as p
rows=[{'id':'bad'},{'id':'good'}]
p.core.get_rows=lambda *a:rows
def contract(row):
    if row['id']=='bad': p.core.base.fail('Focus-zoekwoord ontbreekt in titel')
    return {'slug':'valid-row-never-published-20261129'}
p.core.queue_contract=contract
print(p.select_due_slug())
rows=[{'id':'bad'}]
print(p.select_due_slug())
`;
  const out=execFileSync('python3',['-B','-c',script],{encoding:'utf8',stdio:['ignore','pipe','ignore']});
  assert.deepEqual(out.trim().split('\n'),['valid-row-never-published-20261129','valid-row-never-published-20261129','NO_DUE_BLOG','None']);
  assert.match(readFileSync('scripts/publish_approved_blog_v2.py','utf8'),/QUEUE_ROW_REJECTED/);
});
