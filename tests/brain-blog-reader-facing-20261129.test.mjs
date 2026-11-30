import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {validateApprovedBlog} from '../tools/content-growth/openai-approved-blog.mjs';
import {validateWriterPaths} from '../scripts/ci/repo-writer-policy.mjs';

const blog=intro=>{
  const body=Array(100).fill('Controleer de bron, wijs een eigenaar aan en meet het resultaat samen.').join(' ');
  return {title:'Maak dagelijkse verbeteringen aantoonbaar',slug:'dagelijkse-verbeteringen',keyword:'dagelijkse verbeteringen',
    meta:'Dagelijkse verbeteringen: maak oorzaken van terugkerende fouten zichtbaar, koppel gegevens aan eigenaarschap en verbeter beslissingen stap voor stap.',
    blogtext:[intro,'## Onderzoek eerst de situatie','## Aanpak voor dagelijkse verbeteringen',body,'FAQ: Waar begin je? || Bij de bron.\nFAQ: Wie is eigenaar? || Eén persoon.'].join('\n\n'),
    brain_reason:'aggregates only'};
};

test('SEO self-talk is rejected and normal prose passes', ()=>{
  assert.throws(()=>validateApprovedBlog(blog('De term dagelijkse verbeteringen staat in dit stuk centraal.')),/OPENAI_BLOG_SELFREFERENCE_FOUND/);
  assert.ok(validateApprovedBlog(blog('Wie dagelijkse verbeteringen wil, begint bij de feiten.')));
});

test('FAQ source lines are rendered as questions and answers, never raw', ()=>{
  const html=execFileSync('python3',['-B','-c',
    "import sys; sys.path.insert(0,'scripts'); import publish_approved_blog as b; print(b.render('Intro.\\n\\nFAQ: Waar begin je? || Bij de bron.\\nFAQ: Wie? || Eén persoon.'))"],{encoding:'utf8'});
  assert.doesNotMatch(html,/FAQ:|\|\|/);
  assert.match(html,/<h2>Veelgestelde vragen<\/h2>/);
  assert.match(html,/<strong>Waar begin je\?<\/strong><br>Bij de bron\./);
});

test('central writer may ship only its own translation cache patches', ()=>{
  assert.equal(validateWriterPaths('approved-central-blog',['config/bg-static-i18n-en.d/approved-blog-x-committed.json']).ok,true);
  assert.throws(()=>validateWriterPaths('approved-central-blog',['config/bg-static-i18n-en.d/other.json']),/UNAPPROVED_WRITER_PATH/);
});
