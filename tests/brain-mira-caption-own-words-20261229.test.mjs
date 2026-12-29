import test from 'node:test';
import assert from 'node:assert/strict';
import {MIRA_CASES,miraCaption} from '../supabase/functions/_shared/mira-entrepreneur-caption.mjs';
// Mirrors powerhouse_publication_keywords_v1 and the refusal rule of powerhouse_reserve_unique_publication_v1.
const STOP=new Set('deze dat dit een het maar voor met van naar niet wel ook dan mijn zijn haar hun hebben heeft wordt worden weer even zoals door over onder veel meer minder alleen geen toch want waar hoe wat wie wanneer vandaag gisteren morgen daar hier dezelfde ieder iedere elke alles iets niets omdat zodat terwijl tussen achter zonder binnen buiten'.split(' '));
const words=t=>new Set(t.toLowerCase().replace(/https?:\/\/\S+/g,' ').split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>=4&&!STOP.has(w)));
const refused=(a,b)=>{const n=[...a].filter(w=>b.has(w)).length;return (n>=8&&n/(a.size+b.size-n)>=0.3)||(n>=10&&n/Math.min(a.size,b.size)>=0.3);};
const byId=id=>MIRA_CASES.find(c=>c.id===id);
const OLD=(p,effect)=>[p.scene,'Wat hierachter zit: '+p.description,'Het gevolg kan '+effect+' zijn. Dit is een herkenbare situatie, geen gemeten klantresultaat.','Het Bedrijfsgeheugen-portaal kan dit aandachtspunt op de pagina '+p.page+' in verband brengen met de beschikbare gegevens. Als die zijn gekoppeld, kan de voorgestelde actie «'+p.action+'» met eigenaar en prioriteit worden beoordeeld. De relevante capaciteit is '+p.capability+'.','Wat je daarna volgt: '+p.metric+'. Een signaal is pas bruikbaar als duidelijk is wat de volgende stap is.','Mira is een fictief AI-personage. Voorbeeld gebaseerd op ondernemersprobleem '+p.id+'; geen klantervaring of bewezen omzet.'].join('\n\n');

test('historical replay: 28 and 29 December are different stories and only the old template was refused',()=>{
  const quote=OLD(byId('PH-P002'),'een gemiste verkoopkans');
  assert.equal(refused(words(OLD(byId('PH-P003'),'extra kosten')),words(quote)),true);
  assert.equal(refused(words(miraCaption(byId('PH-P003'))),words(quote)),false);
});
test('nearly all caption pairs pass the unchanged uniqueness rule',()=>{
  const all=MIRA_CASES.map(c=>words(miraCaption(c)));let bad=0,total=0;
  for(let i=0;i<all.length;i++)for(let k=0;k<i;k++){total++;if(refused(all[i],all[k]))bad++;}
  assert.ok(bad/total<=0.05,bad+' of '+total);
});
test('the same story is still refused as a repeat',()=>{
  for(const c of MIRA_CASES)assert.equal(refused(words(miraCaption(c)),words(miraCaption(c))),true,c.id);
});
test('every problem has its own scene with Mira in it',()=>{
  assert.equal(new Set(MIRA_CASES.map(c=>c.scene)).size,MIRA_CASES.length);
  for(const c of MIRA_CASES)assert.match(c.scene,/Mira/,c.id);
  assert.ok(MIRA_CASES.filter(c=>c.scene.includes('een signaal dat aandacht vraagt')).length<=1);
});
