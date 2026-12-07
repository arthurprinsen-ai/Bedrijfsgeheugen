import test from 'node:test';
import assert from 'node:assert/strict';
import {personalEditorialViolations} from '../supabase/functions/_shared/personal-linkedin-editorial-contract.mjs';
import {companyEditorialViolations} from '../supabase/functions/_shared/company-linkedin-editorial-contract.mjs';

const note = 'Geen claim over uitgevoerde projecten of behaalde resultaten.';
const personal = body => personalEditorialViolations(body, {ai_native_builder_story_verified:true}).map(item => item.code);
const company = body => companyEditorialViolations(body).map(item => item.code);

test('both editors reject the observed internal note including when appended onto one paragraph', () => {
  for (const gap of [' ', '\n\n']) {
    assert.ok(personal('Ik kies een aparte checklist voor twee rollen.' + gap + note).includes('PERSONAL_EDITORIAL_INTERNAL_NOTE'));
    assert.ok(company('Een klant wacht langer op duidelijkheid.' + gap + note).includes('COMPANY_EDITORIAL_INTERNAL_NOTE'));
  }
  assert.ok(personal('No claim about completed projects or achieved results.').includes('PERSONAL_EDITORIAL_INTERNAL_NOTE'));
});

test('ordinary qualifications remain usable so readers can distinguish a proposal from a result', () => {
  const body = 'Ik zou dit eerst als proef uitvoeren. De behaalde resultaten zijn nog onbekend.';
  assert.ok(!personal(body).includes('PERSONAL_EDITORIAL_INTERNAL_NOTE'));
  assert.ok(!company(body).includes('COMPANY_EDITORIAL_INTERNAL_NOTE'));
});

import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {personalFirstPersonCopyViolations} from '../supabase/functions/_shared/personal-first-person-story-gate.mjs';

// Public outgoing text, replayed byte-for-byte; source evidence stays out of this fixture.
const december7Body="Klant zoekt iemand voor één concrete klus en ziet een CV vol vaardigheden; dat vergroot twijfel en kost tijd voor beide partijen.\n\nFeit: ik heb geleerd dat opdrachtgevers vaak binnen één context beslissen — ze willen zekerheid dat iemand precies de juiste ervaring voor deze opdracht brengt.\n\nMijn keuze (mening): ik adviseer CV’s en voorstellen te focussen op die specifieke combinatie van kennis en bewijsstukken die direct relevant zijn voor de opdracht, niet op een uitputtende vaardighedenschat.\n\nHypothetisch voorbeeld (vanuit opdrachtgever): stel, je zoekt een analyst die je debiteurenproces verbetert en EU-privacyfeiten moet kennen. Een CV dat uitlicht: eerdere debiteurenprojecten, concrete taken die privacy-eisen raakten en de exacte rollen die iemand vervulde, geeft sneller afweging dan een lijst met “data, BI, AI, compliance”.\n\nZakelijk gevolg (observatie): wanneer de fit onduidelijk blijft, schuift een opdrachtgever vaak door naar de volgende kandidaat of vraagt langere intakegesprekken — dat kost tijd en aandacht.\n\nMijn praktische les (ontwerpkeuze): kies één dominante opdracht-gerichtheid per sollicitatie: toon relevante bewijsstukken (rollen, beslissingen, taken) die direct aansluiten op de gevraagde uitkomst. Dat betekent soms minder breed presenteren en meer selectief bewijs tonen.\n\nBeperking van het bewijs: dit is mijn persoonlijke afweging en vertrekt uit een geverifieerde voorkeurzitting die ik zelf heb beschreven; het is geen statistisch bewezen effect op sollicitaties of hires.\n\nEerlijk alternatief: niets veranderen — breed CV blijven sturen — is goedkoper in voorbereiding maar verhoogt de kans op langere selectietrajecten of mismatches.\n\nVolgende stap die ik aanhoud: bij een nieuwe opdracht begin ik met de opdrachtomschrijving van de klant en bouw daar één compacte, relevante CV-variant omheen. Dat is mijn standaardkeuze, niet een gegarandeerde uitkomst.";
const december7Hash='8edc93e990146d780e6458555ee812ac3cfee47946314955d21e93c01f1c21e2';
// Synthetic source fixture: this is not publication evidence or permission.
const perspective={
  personal_founder_perspective_verified:true,
  personal_founder_perspective_policy:'personal-linkedin-trusted-advisor-perspective-v1',
  founder_view_event_verified:true,founder_view_event_kind:'direct_user_stated_design_preference',
  personal_truth_verified:true,first_person_claims_verified:true,first_person_claims_present:true,
  arthur_anchor_verified:true,source_backed:true,business_topic:true,corporate_voice:false,
  company_page_interchangeable:false,forced_business_moral:false,personal_life_topic:false,
  source_kind:'verified_personal_source',content_id:'test:source-owned-cv-choice',
  source_lineage:['current-chat:user-fact:test:cv-choice'],
  source_text:'Testbron: een expliciete eigen ontwerpvoorkeur voor een cv dat de relevante ervaring voor de opdracht duidelijk maakt. Geen klantresultaat.',
};
const copy=(body,evidence=perspective)=>personalFirstPersonCopyViolations(body,evidence,'2026-12-07');
const personalWithSource=body=>personalEditorialViolations(body,perspective).map(x=>x.code);
const ownConclusion='\n\nIk kies de ervaring die bij de opdracht van de klant past. Zo wil ik mijn keuzes voor mensen begrijpelijk maken.';

test('exact December 7 outgoing text fails editorial labels and author opening',()=>{
  assert.equal(createHash('sha256').update(december7Body).digest('hex'),december7Hash);
  assert.equal(december7Body.split(/\s+/u).length,270);
  assert.ok(personal(december7Body).includes('PERSONAL_EDITORIAL_INTERNAL_NOTE'));
  assert.ok(personal(december7Body).includes('PERSONAL_EDITORIAL_AUTHENTIC_VOICE'));
  assert.ok(copy(december7Body).includes('PERSONAL_FIRST_PERSON_OPENING_REQUIRED'));
});

test('both channels reject explicit internal classification rubrics at sentence or paragraph boundaries',()=>{
  for(const label of ['Feit','Mening','Observatie','Hypothese','Ambitie','Gemeten resultaat','Mijn keuze (mening)','Hypothetisch voorbeeld (vanuit opdrachtgever)',
    'Zakelijk gevolg (observatie)','Mijn praktische les (ontwerpkeuze)',
    'Beperking van het bewijs','Eerlijk alternatief','Volgende stap die ik aanhoud']){
    for(const gap of [' ', '\n\n']){
      const body='Ik kies een relevante ervaring voor de klant.'+gap+label+': ik kies dit als mogelijkheid.';
      assert.ok(personal(body).includes('PERSONAL_EDITORIAL_INTERNAL_NOTE'),label+gap);
      assert.ok(company(body).includes('COMPANY_EDITORIAL_INTERNAL_NOTE'),label+gap);
    }
  }
  assert.ok(personal('Feit: ik kies een relevant cv voor de klant.').includes('PERSONAL_EDITORIAL_INTERNAL_NOTE'));
});

test('ordinary uncertainty, own choices and attributed label mentions remain usable',()=>{
  for(const text of ['Ik weet dat niet zeker.','Voor mij is dat een ontwerpkeuze.',
    'Het blijft een hypothetisch voorbeeld.','Mijn keuze is om eerst de relevante ervaring te tonen.',
    'Ik leg de vraag “Feit: wat weten we?” naast mijn eigen keuze.']){
    assert.ok(!personal(text).includes('PERSONAL_EDITORIAL_INTERNAL_NOTE'),text);
    assert.ok(!company(text).includes('COMPANY_EDITORIAL_INTERNAL_NOTE'),text);
  }
});

test('a later personal paragraph or a quoted speaker cannot supply the personal author opening',()=>{
  for(const opening of ['Een opdrachtgever zoekt iemand voor een concrete klus.',
    '“Ik zoek iemand voor deze klus”, zegt een opdrachtgever.',
    '"Ik zoek iemand voor deze klus", zegt een opdrachtgever.',
    '‘Ik weet wat cv’s laten zien’, zegt een opdrachtgever.',
    "'Ik weet wat cv's laten zien', zegt een opdrachtgever.",
    '“Ik zoek iemand voor deze klus',
    '> Ik zoek iemand voor deze klus.',
    "'s Avonds denk ik aan een andere klus', zegt een opdrachtgever."]){
    const body=opening+ownConclusion;
    assert.ok(personalWithSource(body).includes('PERSONAL_EDITORIAL_AUTHENTIC_VOICE'),opening);
    assert.ok(copy(body).includes('PERSONAL_FIRST_PERSON_OPENING_REQUIRED'),opening);
  }
});

test('natural own perspective openings and explicit own hypothetical choices remain usable',()=>{
  for(const opening of ['Voor mij moet een cv één ding duidelijk maken: waarom mijn expertise bij deze opdracht past.',
    'Mijn keuze is om de relevante ervaring voor de klant te tonen.',
    'Als ik voor die keuze stond, zou ik de relevante ervaring tonen.',
    "'s Avonds denk ik opnieuw na over die keuze.",
    "'s Avonds denk ik na over 'mijn keuze'.",
    '’s Avonds denk ik opnieuw na over die keuze.',
    'Voor mij gaat het bij cv’s om de relevante ervaring.',
    'Ik gebruik de woorden “mijn ervaring” alleen voor wat ik zelf kan onderbouwen.',
    '\r\n  Voor mij telt de eigen afweging voor de klant.']){
    const body=opening+ownConclusion;
    assert.deepEqual(personalWithSource(body),[],opening);
    assert.deepEqual(copy(body),[],opening);
  }
});

test('an observation flag cannot waive author voice or verified own-source requirements',()=>{
  const evidence={observational_personal_theme_verified:true,personal_life_topic:true};
  const text='Een pakket staat voor een dichte deur. Dat is lastig voor de ontvanger.';
  assert.ok(personalEditorialViolations(text,evidence).some(v=>v.code==='PERSONAL_EDITORIAL_AUTHENTIC_VOICE'));
  assert.ok(copy('Ik stond bij een dichte deur.',evidence).includes('PERSONAL_PUBLIC_NEWS_OR_BUSINESS_FALLBACK_FORBIDDEN'));
  const orchestrator=readFileSync(new URL('../supabase/functions/powerhouse-content-orchestrator/index.ts',import.meta.url),'utf8');
  assert.doesNotMatch(orchestrator,/Gebruik GEEN ik\/mijn\/mij\/me-vorm|OBSERVATIONAL_PERSONAL_CORRECTION_PROMPT/u);
});

test('source scope still rejects invented firsthand experience after a valid author opening',()=>{
  assert.ok(copy('Ik merk bij klanten vaak dat hun cv te breed is.'+ownConclusion)
    .includes('PERSONAL_FOUNDER_UNVERIFIED_LIVED_TEAM_OR_CLIENT_CLAIM'));
  assert.ok(copy('Voor mij telt de eigen keuze.'+ownConclusion,{...perspective,personal_truth_verified:false})
    .includes('PERSONAL_USER_EXPERIENCE_NOT_VERIFIED'));
});

const companyStory='Een klant wacht op een offerte terwijl niemand weet wie hem moet afmaken.\n\n'
  +'De verkoper denkt dat de calculatie nog loopt. De planner verwacht juist een akkoord. '
  +'Ondertussen duurt het antwoord langer en blijft de klant in onzekerheid. '
  +'Begin daarom met één openstaande aanvraag: leg vast wie vandaag de volgende stap zet en welke informatie ontbreekt. '
  +'Controleer morgen of het antwoord er is. Zo wordt zichtbaar waar de overdracht hapert en welke afspraak het team nodig heeft. Bespreek samen welke informatie op dat moment nodig is.';

test('company starts with its actual business problem and may explain the consequence afterwards',()=>{
  assert.deepEqual(company(companyStory),[]);
  assert.deepEqual(company('Een factuur blijft weken onbetaald.\n\n'+companyStory.split('\n\n').slice(1).join('\n\n')),[]);
  assert.ok(company('Het is tijd voor nieuwe mogelijkheden.\n\n'+companyStory).includes('COMPANY_ENTREPRENEUR_PROBLEM_REQUIRED'));
  assert.ok(company('Vandaag vertel ik wat mij opvalt aan de facturatie.\n\n'+companyStory).includes('COMPANY_PERSONAL_NARRATOR_FORBIDDEN'));
  assert.ok(company('Het is weer maandag en een nieuwe week begint.\n\n'+companyStory)
    .includes('COMPANY_ENTREPRENEUR_PROBLEM_REQUIRED'));
  assert.ok(company('Ik kies vandaag een betere overdracht voor de klant.\n\n'+companyStory)
    .includes('COMPANY_PERSONAL_NARRATOR_FORBIDDEN'));
  assert.ok(company('Voor mij telt de eigen keuze van de klant.\n\n'+companyStory)
    .includes('COMPANY_PERSONAL_NARRATOR_FORBIDDEN'));
  assert.ok(company('Een klant heeft een offerte.\n\nEen document beschrijft de afspraak en de eigenaar.')
    .includes('COMPANY_BUSINESS_CONSEQUENCE_REQUIRED'));
});

test('personal length and a closing question remain source-led choices',()=>{
  const short='Voor mij begint een cv bij de opdracht van de klant. Ik kies de ervaring die daarbij past, omdat ik mijn keuzes voor mensen begrijpelijk wil maken.';
  assert.ok(short.split(/\s+/u).length<130);
  assert.ok(!short.endsWith('?'));
  assert.deepEqual(personalWithSource(short),[]);
  assert.deepEqual(copy(short),[]);
  const long=short+'\n\n'+Array(8).fill('Mijn afweging is om een relevante rol uit te leggen, de grenzen van die ervaring te benoemen en alleen bewijs te gebruiken dat bij de opdracht past.').join('\n\n');
  assert.ok(long.split(/\s+/u).length>200);
  assert.deepEqual(personalWithSource(long),[]);
  assert.deepEqual(copy(long),[]);
});

test('the existing exact verified magazine greeting does not become a general opening exception',()=>{
  const evidence={
    ai_native_builder_story_verified:true,ai_native_builder_policy:'personal-linkedin-ai-native-builder-v1',
    content_id:'user-authored-founder:2026-11-21:de-kloof-q4-free-first-magazine',
    build_event_kind:'user_verified_owned_editorial_magazine_public_release',build_event_verified:true,
    arthur_anchor_verified:true,source_backed:true,personal_truth_verified:true,
    first_person_claims_verified:true,business_topic:true,corporate_voice:false,
    company_page_interchangeable:false,magazine_landing_url:'https://www.bedrijfsgeheugen.nl/de-kloof',
    requested_scheduled_for:'2026-11-21T09:00:00+01:00',
    source_text:'20 november 2026: geverifieerd verzoek voor het eigen magazine op 21 november 2026.',
    source_lineage:['current-chat:user-fact:2026-11-20:saturday-morning-personal-post-free'],
  };
  const body='Goedemorgen en een fijne zaterdag! ☕\n\nIk heb mijn eigen magazine voor ondernemers gemaakt.';
  assert.ok(!personalEditorialViolations(body,evidence).some(v=>v.code==='PERSONAL_EDITORIAL_AUTHENTIC_VOICE'));
  assert.ok(!copy(body,evidence).includes('PERSONAL_FIRST_PERSON_OPENING_REQUIRED'));
  assert.ok(personalEditorialViolations(body,{...evidence,content_id:'test:unverified'}).some(v=>v.code==='PERSONAL_EDITORIAL_AUTHENTIC_VOICE'));
});
