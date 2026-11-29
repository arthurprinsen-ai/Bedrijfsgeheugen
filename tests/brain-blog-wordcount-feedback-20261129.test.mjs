import test from 'node:test';
import assert from 'node:assert/strict';
import {generateApprovedBlog} from '../tools/content-growth/openai-approved-blog.mjs';

const learning={learning:{commercial_totals:{orders:2}}};
const draft=words=>({title:'Maak dagelijkse verbeteringen aantoonbaar',slug:'dagelijkse-verbeteringen',keyword:'dagelijkse verbeteringen',
  meta:'Dagelijkse verbeteringen: maak oorzaken van terugkerende fouten zichtbaar, koppel gegevens aan eigenaarschap en verbeter beslissingen stap voor stap.',
  blogtext:Array(words).fill('woord').join(' '),brain_reason:'aggregates only'});

async function secondInstructions(words){
  const requests=[];
  await assert.rejects(generateApprovedBlog({learning,apiKey:'fixture',fetchImpl:async(_url,options)=>{
    requests.push(JSON.parse(options.body));
    return {ok:true,json:async()=>({status:'completed',output_text:JSON.stringify(draft(words))})};
  }}),/OPENAI_BLOG_WORD_COUNT_INVALID/);
  assert.equal(requests.length,3);
  return requests[1].instructions;
}

test('a short draft is told its measured length and to expand', async()=>{
  assert.match(await secondInstructions(500),/telde 500 woorden\. Dat is te kort/);
});

test('a long draft is told its measured length and to condense', async()=>{
  assert.match(await secondInstructions(1700),/telde 1700 woorden\. Dat is te lang/);
});
