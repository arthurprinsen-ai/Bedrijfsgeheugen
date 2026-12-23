import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EXPERTISE_THESES_EN,englishExpertiseSlot,buildEnglishExpertiseRecommendation,PERSONAL_ENGLISH_EXPERTISE_PROMPT} from '../supabase/functions/_shared/personal-expertise-series-en.mjs';
import {isEnglishPersonalPerspective,personalFirstPersonSourceViolations,personalFirstPersonCopyViolations} from '../supabase/functions/_shared/personal-first-person-story-gate.mjs';
import {personalEditorialViolations} from '../supabase/functions/_shared/personal-linkedin-editorial-contract.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const day='2026-12-29';
const e=()=>structuredClone(buildEnglishExpertiseRecommendation(day).evidence);
const good=`I believe a proof of concept proves only one thing: that something can work. It does not prove that anyone will own it on Monday.

That gap is where money and trust disappear. The demo is about possibility. Daily operations are about access, support, cost and someone who notices when the answers start to drift.

There is a fair counter-argument. If you ask for all of that up front, you may never start, and a small experiment should stay small.

So I would not ask for a complete plan. I would ask for three names before the pilot begins: who owns it, who pays for it, and who is allowed to stop it.

If a leader cannot fill in those three names this week, the experiment is not too early. The decision is.`;
const copy=(t,ev=e(),d=day)=>[...personalFirstPersonCopyViolations(t,ev,d),...personalEditorialViolations(t,ev).map(x=>x.code)];

test('slots are Tuesday and Friday, start on 25 December and never repeat within 90 days',()=>{
  assert.equal(englishExpertiseSlot('2026-12-25').thesis.slug,EXPERTISE_THESES_EN[0].slug);
  assert.equal(englishExpertiseSlot('2026-12-29').thesis.slug,EXPERTISE_THESES_EN[1].slug);
  for(const d of ['2026-12-22','2026-12-24','2026-12-26','2026-12-27','2026-12-32',''])assert.equal(buildEnglishExpertiseRecommendation(d),null,d);
  const last=new Map();let count=0;
  for(let i=0;i<400;i++){
    const d=new Date(Date.UTC(2026,11,25)+i*86400000).toISOString().slice(0,10),s=englishExpertiseSlot(d);
    if(!s)continue;
    assert.equal(s.n,count++);
    if(last.has(s.thesis.slug))assert.ok(i-last.get(s.thesis.slug)>90);
    last.set(s.thesis.slug,i);
  }
  assert.equal(last.size,EXPERTISE_THESES_EN.length);
});
test('every thesis is a valid own view, covers the asked fields and varies per post',()=>{
  assert.equal(new Set(EXPERTISE_THESES_EN.map(x=>x.slug)).size,26);
  for(const p of ['software','bi','data','models','tokens','governance','security','access','sovereignty','adoption','steering','government'])
    assert.ok(EXPERTISE_THESES_EN.some(x=>x.pillar===p),p);
  EXPERTISE_THESES_EN.forEach((x,i)=>assert.notEqual(x.pillar,EXPERTISE_THESES_EN[(i+1)%26].pillar,x.slug));
  for(let i=0;i<91;i++){
    const d=new Date(Date.UTC(2026,11,25)+i*86400000).toISOString().slice(0,10),r=buildEnglishExpertiseRecommendation(d);
    if(!r)continue;
    assert.deepEqual(personalFirstPersonSourceViolations(r.evidence,d),[],d);
    assert.equal(isEnglishPersonalPerspective(r.evidence),true);
    assert.equal(r.evidence.research_claims_present,false);
  }
});
test('a good English post passes, the same text without the English class fails',()=>{
  assert.deepEqual(copy(good),[]);
  const nl=e();delete nl.intended_language;
  assert.ok(copy(good,nl).length>0);
  const external={...e(),personal_founder_perspective_verified:false};
  assert.ok(copy(good,external).length>0);
});
test('Dutch or mixed text fails on an English day',()=>{
  assert.ok(copy('Ik vind dat een ondernemer eerst moet weten wie de baas is over een pilot. '.repeat(6)).includes('PERSONAL_ENGLISH_LANGUAGE_REQUIRED'));
});
test('English rules are as strict as the Dutch ones',()=>{
  for(const [add,code] of [
    ['I often see companies struggle with this.','PERSONAL_FOUNDER_UNVERIFIED_LIVED_TEAM_OR_CLIENT_CLAIM'],
    ['My clients tell me the same.','PERSONAL_FOUNDER_UNVERIFIED_LIVED_TEAM_OR_CLIENT_CLAIM'],
    ['Last week I had this exact discussion.','PERSONAL_FOUNDER_UNVERIFIED_LIVED_TEAM_OR_CLIENT_CLAIM'],
    ['I reduced the cost of such pilots.','PERSONAL_FOUNDER_UNVERIFIED_IMPLEMENTATION_OR_IMPACT_CLAIM'],
    ['Around 80% of pilots fail.','PERSONAL_ENGLISH_UNSOURCED_STATISTIC'],
    ['Four out of five pilots fail.','PERSONAL_ENGLISH_UNSOURCED_STATISTIC'],
    ['At Swift this is normal.','PERSONAL_ENGLISH_EMPLOYER_OR_CLIENT_NAME'],
    ['ChatGPT is the best choice.','PERSONAL_ENGLISH_VENDOR_OR_MODEL_NAME'],
    ['This approach is fully compliant.','PERSONAL_ENGLISH_LEGAL_OR_SECURITY_GUARANTEE'],
    ['I am a leading expert, not just another AI agency.','PERSONAL_ENGLISH_SELF_PRAISE'],
    ['This is a game changer.','PERSONAL_ENGLISH_GENERIC_HYPE'],
    ['Send me a message to talk.','PERSONAL_SALES_CTA_NOT_ALLOWED'],
    ['Agree?','PERSONAL_ENGAGEMENT_BAIT_NOT_ALLOWED'],
    ['#AI','PERSONAL_HASHTAGS_NOT_ALLOWED'],
    ['See https://example.com','PERSONAL_PROMOTIONAL_URL_NOT_ALLOWED'],
  ])assert.ok(copy(good+'\n\n'+add).includes(code),add);
  assert.ok(copy(good.replace('I believe a proof','A proof')).includes('PERSONAL_FIRST_PERSON_OPENING_REQUIRED'));
});
test('writer, reviewer and reserve are wired in the existing chain',()=>{
  const o=read('supabase/functions/powerhouse-content-orchestrator/index.ts');
  assert.match(o,/buildEnglishExpertiseRecommendation\(runDate\)/);
  assert.match(o,/if\(personalEnglish\) editorialSystem = PERSONAL_ENGLISH_EXPERTISE_PROMPT/);
  assert.match(o,/rotateFailedEnglishSource\(db,runDate,selectedGeneration\.evidence\)/);
  assert.match(read('supabase/functions/bg-pre-publish-review/index.ts'),/firstPersonSignal\(text,isEnglishPersonalPerspective\(body\)\)/);
  assert.match(PERSONAL_ENGLISH_EXPERTISE_PROMPT,/Never claim expertise/);
});
