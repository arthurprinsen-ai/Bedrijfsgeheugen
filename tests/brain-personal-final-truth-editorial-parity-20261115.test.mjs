import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isVerifiedPersonalFounderPerspective,personalFirstPersonSourceViolations,personalFirstPersonCopyViolations} from '../supabase/functions/_shared/personal-first-person-story-gate.mjs';
import {personalNonBuilderBusinessSignal,personalEditorialViolations,personalObservationalLifeContextSignal} from '../supabase/functions/_shared/personal-linkedin-editorial-contract.mjs';

const source=readFileSync(new URL('../supabase/functions/powerhouse-content-orchestrator/index.ts',import.meta.url),'utf8');
const reviewer=readFileSync(new URL('../supabase/functions/bg-pre-publish-review/index.ts',import.meta.url),'utf8');
const observation={observational_personal_theme_verified:true,ai_native_builder_story_verified:false};
// Execute the actual pure validator; only its TypeScript parameter annotations
// are removed. Helpers are the unchanged real imports, not permissive stubs.
const validatorStart=source.indexOf('function personalFinalCopyValid(');
const validatorEnd=source.indexOf('function hardBoundary(',validatorStart);
assert.ok(validatorStart>0&&validatorEnd>validatorStart);
const validatorSource=source.slice(validatorStart,validatorEnd)
  .replace('body:string, evidence:any','body, evidence');
const finalCopy=new Function('clean','personalNonBuilderBusinessSignal','personalFirstPersonCopyViolations','isVerifiedPersonalFounderPerspective',
  'return ('+validatorSource+');')(
    value=>String(value??'').trim(),personalNonBuilderBusinessSignal,personalFirstPersonCopyViolations,isVerifiedPersonalFounderPerspective);
const ownLifeText='Ik wachtte thuis op een pakket. Toen ik de melding bekeek, koos ik ervoor later opnieuw te kijken. Ik wil mijn eigen planning daarbij niet steeds laten onderbreken.';
// Synthetic source fixture, not publication evidence.
const ownLife={
 content_id:'test:verified-own-life',source_text:ownLifeText,source_lineage:['current-chat:user-fact:test:own-life'],
 personal_truth_verified:true,arthur_anchor_verified:true,first_person_claims_verified:true,first_person_claims_present:true,
 personal_life_topic:true,business_topic:false,corporate_voice:false,company_page_interchangeable:false,forced_business_moral:false,
 personal_life_only_policy:'personal-linkedin-personal-life-only-v1',calendar_date:'2026-12-07'
};


test('standalone commercial terms are vetoed but verified everyday klantenservice is not a false marketing bridge',()=>{
 assert.equal(personalNonBuilderBusinessSignal('De klantenservice meldde dat de onlinebestelling bleef hangen.',{observational:true}),false);
 assert.equal(personalNonBuilderBusinessSignal('Het bedrijf geeft een klant korting op een offerte.',{observational:true}),true);
 assert.equal(personalNonBuilderBusinessSignal('Bedrijfsgeheugen biedt een gratis scan.',{observational:true}),true);
 assert.equal(personalEditorialViolations('De klantenservice meldde dat de onlinebestelling bleef hangen.',observation).some(x=>x.code==='PERSONAL_EDITORIAL_PREPUBLISH_BUSINESS_SIGNAL'),false);
 assert.equal(personalEditorialViolations('Het bedrijf geeft een klant korting op een offerte.',observation).some(x=>x.code==='PERSONAL_EDITORIAL_PREPUBLISH_BUSINESS_SIGNAL'),true);
});

test('original truth gate preserves lexical parity but rejects retired non-author observation',()=>{
 assert.match(source,/personalNonBuilderBusinessSignal\(body,\{observational:evidence\?\.observational_personal_theme_verified===true\}\)/);
 assert.match(reviewer,/personalNonBuilderBusinessSignal\(text,\{observational:observationalMode\}\)/);
 const block=source.slice(source.indexOf('function personalFinalCopyValid('),source.indexOf('function hardBoundary('));
 assert.ok(block.length>200,'must inspect actual truth validator');
 assert.doesNotMatch(block,/noBusinessBridge=!\//,'cannot retain legacy unbounded-substring marketing veto');
 assert.equal(personalObservationalLifeContextSignal('onlinebestelling klantenservice webwinkel'),true);
 assert.equal(finalCopy('Een onlinebestelling bleef bij de klantenservice hangen.',observation),false);
 assert.equal(finalCopy('Ik wachtte op de onlinebestelling.',observation),false,'adding ik cannot turn an observation into verified experience');
 assert.equal(finalCopy(ownLifeText,ownLife),true,'do not replace source-sensitive validation with an unconditional rejection');
 assert.deepEqual(personalFirstPersonSourceViolations(ownLife,ownLife.calendar_date),[]);
 assert.deepEqual(personalFirstPersonCopyViolations(ownLifeText,ownLife,ownLife.calendar_date),[]);
});

test('same original generator makes one source-locked correction for final-truth-only failures and then rechecks both hard gates',()=>{
 assert.match(source,/const personalTruthViolation=!personalFinalCopyValid\(bodyText,personalSource\?\.evidence\|\|\{\}\)/);
 assert.match(source,/if \(\(editorialViolations\.length\|\|personalTruthViolation\) && generationProvider==='OpenAI' && apiKey\)/);
 assert.match(source,/editorial_rejection_codes:\[\.\.\.editorialViolations\.map/);
 assert.match(source,/personalTruthViolation\?\['PERSONAL_FINAL_COPY_TRUTH_INVARIANT_FAILED'\]/);
 assert.equal([...source.matchAll(/\bconst\s+revisionInput\s*=/g)].length,1,'no extra publisher/editor');
 assert.match(source,/personalEditorialViolations\(revisedText,\{\.\.\.\(personalSource\?\.evidence\|\|\{\}\),recentPersonalPosts\}\)\.length===0/);
 assert.match(source,/personalFinalCopyValid\(revisedText,personalSource\?\.evidence\|\|\{\}\)/);
 assert.match(source,/if\(editorialViolations\.length\) throw new Error\('PERSONAL_EDITORIAL_CONTRACT_FAILED:/);
 assert.match(source,/if\(!personalFinalCopyValid\(bodyText,personalSource\?\.evidence\|\|\{\}\)\) throw new Error\('PERSONAL_FINAL_COPY_TRUTH_INVARIANT_FAILED'\)/);
 assert.doesNotMatch(source,/OBSERVATIONAL_PERSONAL_CORRECTION_PROMPT|Geen ik\/mijn\/mij\/me/);
 assert.match(source,/const PERSONAL_LIFE_CORRECTION_PROMPT=.*Arthurs eigen geverifieerde ervaring/);
 assert.match(source,/const PERSONAL_LIFE_CORRECTION_PROMPT=.*zonder nieuwe feiten, privégegevens, emoties, dialogen of uitkomsten te bedenken/);
});

test('everyday lexical relevance cannot override current own-author source and copy gates',()=>{
 for(const word of ['onlinebestelling','klantenservice','webwinkel','pakket','bezorging','school']){
   assert.equal(personalObservationalLifeContextSignal('Het gaat over '+word+'.'),true,word);
 }
 for(const invalid of ['', 'strategy governance sales', 'alleen een zakelijke propositie']){
   assert.equal(personalObservationalLifeContextSignal(invalid),false,invalid);
 }
 assert.equal(finalCopy('Een pakket wacht voor de deur.',observation),false);
 assert.ok(personalFirstPersonSourceViolations(observation,'2026-12-07').includes('PERSONAL_PUBLIC_NEWS_OR_BUSINESS_FALLBACK_FORBIDDEN'));
 assert.ok(personalEditorialViolations('Een pakket wacht voor de deur.',observation).some(v=>v.code==='PERSONAL_EDITORIAL_AUTHENTIC_VOICE'));
 assert.ok(reviewer.includes("require(personalObservationalLifeContextSignal(text), 'OBSERVATIONAL_PERSONAL_LIFE_CONTEXT_REQUIRED'"));
 // The shared lexical gate NEVER replaces the independent verified-source,
 // author-identity, first-person, quality or story-uniqueness veto.
 assert.match(reviewer,/body.public_theme_source_verified === true/);
 assert.match(reviewer,/OBSERVATIONAL_MODE_FINAL_TEXT_FIRST_PERSON_FORBIDDEN/);
 assert.match(reviewer,/PERSONAL_LIFE_TOPIC_REQUIRED/);
 assert.ok(source.includes('personalNonBuilderBusinessSignal(body'));
});
