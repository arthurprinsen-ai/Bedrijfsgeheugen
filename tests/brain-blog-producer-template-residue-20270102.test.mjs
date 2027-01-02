import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {generateApprovedBlog,validateApprovedBlog} from '../tools/content-growth/openai-approved-blog.mjs';

const body=Array(70).fill('Controleer de bron, wijs een eigenaar aan, meet het resultaat en bespreek concrete stappen met het team.').join(' ');
const good={title:'Systemen koppelen zonder dubbel werk',slug:'systemen-koppelen-zonder-dubbel-werk',keyword:'systemen koppelen',
  meta:'Systemen koppelen zonder dubbel werk: kies één gegevensstroom, wijs een eigenaar aan en controleer elke dag of alles is aangekomen.',
  blogtext:['Systemen koppelen begint bij één gegevensstroom.','## Systemen koppelen: onze aanpak',body,'## Controle',
    'FAQ: Waar begin je? || Bij één gegevensstroom.\nFAQ: Wie is eigenaar? || Iemand die het proces kent.'].join('\n\n'),
  brain_reason:'aggregates only'};
const withText=extra=>({...good,blogtext:good.blogtext.replace(body,body+' '+extra)});

test('a normal article passes, also when it mentions customers',()=>{
  assert.ok(validateApprovedBlog(good));
  assert.ok(validateApprovedBlog(withText('Laat klanten zien wanneer de order komt. We bellen klanten terug.')));
});

// Literal fragments of the December queue rows that carried the approved state.
for (const [name,item,code] of [
  ['the copied FAQ format',{...good,blogtext:good.blogtext.replace(/FAQ:.*$/s,'FAQ: vraag? || antwoord.\nFAQ: vraag? || antwoord.')},/TEMPLATE_RESIDUE_FOUND/],
  ['call-to-action talk',withText('Onderweg krijg je een call-to-action naar de scan.'),/TEMPLATE_RESIDUE_FOUND/],
  ['CTA in the meta',{...good,meta:good.meta.replace('controleer elke dag','volg de CTA en controleer')},/TEMPLATE_RESIDUE_FOUND/],
  ['invented customer experience',withText('In deze inleiding schets ik het probleembeeld dat ik bij klanten zie.'),/CUSTOMER_CLAIM_FOUND/],
]) test('refuses '+name,()=>assert.throws(()=>validateApprovedBlog(item),code));

test('producer refuses what the publisher refuses',()=>{
  const py="import sys;sys.path.insert(0,'scripts');from brain.publish_approved_blog_v2_core import template_residue as r;print(all(r(x) for x in sys.argv[1:]))";
  const p=spawnSync('python3',['-B','-c',py,'FAQ: vraag? || antwoord.','een call to action','de CTA','[INVULLEN naam]'],{encoding:'utf8'});
  assert.equal(p.stdout.trim(),'True',p.stderr);
  for (const x of ['een call to action','de CTA','[INVULLEN naam]']) assert.throws(()=>validateApprovedBlog(withText(x)),/TEMPLATE_RESIDUE_FOUND/);
});

test('the prompt no longer offers a literal placeholder and a refusal is retried',async()=>{
  const source=readFileSync('tools/content-growth/openai-approved-blog.mjs','utf8');
  assert.doesNotMatch(source,/FAQ: vraag\? \|\| antwoord/);
  const answers=[withText('Volg de CTA.'),good];let calls=0;
  const fetchImpl=async()=>({ok:true,json:async()=>({status:'completed',output_text:JSON.stringify(answers[calls++])})});
  const learning={learning:{commercial_totals:{leads:1}}};
  assert.equal((await generateApprovedBlog({learning,apiKey:'test',fetchImpl})).slug,good.slug);
  assert.equal(calls,2);
});
