import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {findRepeat,guardPersonalStory} from '../supabase/functions/powerhouse-social-publisher/story-overlap.mjs';
const first={"reservation_key":"history-linkedin:7539970641815445504","channel":"linkedin_personal","publication_date":"2026-12-19","normalized_text":"ik vind dat je pas over een extra directeur hoeft na te denken als je eerst hebt gemeten waar je eigen tijd blijft wierenga de graaf noemt drie signalen dat een bedrijf leiding mist de eigenaar blust vooral operationele brandjes medewerkers weten niet wie beslist en groeiplannen schuiven op omdat de capaciteit ontbreekt dat is een kennisbankartikel geen onderzoek maar de signalen zijn goed te toetsen mijn mini toets voor één week 1 hoeveel uur ging naar werk dat een ander ook kan doen 2 welke beslissing wacht nu op één persoon 3 welk plan is voor de derde keer uitgesteld één keer ja is een drukke week drie keer ja is geen drukte meer dan mist er een rol of een afspraak over wie beslist dat telt ook voor de kosten dezelfde bron noemt een verkeerde aanstelling de duurste uitkomst eerst meten dan pas werven"};
const second="ik vind dat je pas een directeur moet zoeken als duidelijk is welke beslissingen diegene moet kunnen nemen wierenga de graaf noemt in een artikel van november 2026 onder meer twee signalen een ondernemer die blijft hangen in dagelijkse brandjes en medewerkers die niet weten bij wie ze terechtkunnen voor een besluit die signalen zijn voor mij een aanleiding om te onderzoeken wat er misloopt niet meteen bewijs dat er een nieuwe directeur nodig is een verkeerde aanstelling kost ook tijd en kan onrust geven mijn aanpak zou zijn om een week lang bij te houden welke besluiten blijven liggen en waarom gaat het vooral om dagelijkse aansturing dan kan een operationeel directeur passen gaat het breder om koers en verantwoordelijkheid voor het geheel dan ligt een algemeen directeur meer voor de hand misschien blijkt dat bestaande verantwoordelijkheden helderder kunnen worden verdeeld dan is nog even niemand aannemen ook een keuze een functietitel lost weinig op als niemand weet welk besluit erbij hoort";
const fresh="eén bureaustoel besteld twee bezorgd bij een demo van een ai agent die bestellingen verwerkt zou ik halverwege de verbinding willen verbreken het liefst nét nadat het magazijn de order heeft aangemaakt maar vóór de bevestiging terugkomt de agent ziet een foutmelding in het magazijn staat de stoel al klaar voor verzending en nu als de agent de bestelling opnieuw instuurt staat er morgen misschien een tweede stoel voor de deur daarom geef ik zo n bestelling één uniek ordernummer mee bij elke nieuwe poging reist datzelfde nummer mee het magazijnsysteem herkent het en stuurt de oorspronkelijke bevestiging terug lukt die controle niet dan gaat de bestelling naar een medewerker wat ik als bouwer zo interessant vind aan de tekst van de foutmelding kun je vaak niet zien of de opdracht is uitgevoerd dat verschil tussen geen bevestiging ontvangen en niets gebeurd wil ik in de software afvangen voordat ik een ai agent zelfstandig laat werken welke opdracht zou jij absoluut geen tweede keer willen laten uitvoeren";
test('19 and 21 December repeat despite changed copy',()=>{
 assert.equal(findRepeat(second,[first])?.reservation,first.reservation_key);
 assert.ok(findRepeat(first.normalized_text,[{...first,channel:'linkedin_company',normalized_text:second}]));
});
test('a different decision and a distinct order example pass',()=>{
 assert.equal(findRepeat(fresh,[first,{...first,normalized_text:second}]),null);
 assert.equal(findRepeat('Wierenga & De Graaf over voorraadbeheer en een magazijn voor de directeur',[first]),null);
});
test('different language with matching source and decision signals',()=>{
 assert.ok(findRepeat('Wierenga and De Graaf: director hiring decisions. Track a week of employees fighting fires.',[first]));
});
function db(result){
 const chain={};for(const name of ['select','eq','in','neq','gte','lte','order'])chain[name]=()=>chain;
 chain.limit=()=>result;
 return {from:()=>chain};
}
test('incomplete history never allows publication',async()=>{
 for(const r of [{error:true},{count:2,data:[first]},{count:0,data:[]},{count:1,data:[{}]}])
  await assert.rejects(guardPersonalStory(db(r),'2026-12-21',fresh),/PERSONAL_HISTORY_INCOMPLETE/);
});
test('guard blocks a known repeat before the original reservation',async()=>{
 const source=readFileSync(new URL('../supabase/functions/powerhouse-social-publisher/index.ts',import.meta.url),'utf8');
 assert.match(source,/if\(row.channel==='linkedin_personal'\)await guardPersonalStory\(db,runDate,uniquenessBody\);\s+uniqueness=await reserveGlobalUniquePublication/);
 await assert.rejects(guardPersonalStory(db({data:[first],count:1}),'2026-12-21',second),/GLOBAL_POST_DUPLICATE_BLOCKED:STORY_FAMILY_DUPLICATE/);
 await guardPersonalStory(db({data:[first],count:1}),'2026-12-21',fresh);
});
