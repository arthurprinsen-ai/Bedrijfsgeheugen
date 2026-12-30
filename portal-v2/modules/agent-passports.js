// Presentation metadata only. Canonical identity and objectives: existing SQL agent registry.
// Never turn an activity, objective, skill name or a claimed evaluation into independently verified value.
export const AGENT_DISPLAY=Object.freeze({
  "cfo": [
    "Financieel adviseur",
    "Aantoonbare economische waarde",
    "Bewaakt kosten, cashflow en financiële afwijkingen; signaleert mogelijke besparingen.",
    "Financiële administratie, begrotingen en facturen",
    "Financial adviser"
  ],
  "content": [
    "Contentmedewerker",
    "Aantoonbare bijdrage aan klantaanvragen",
    "Bereidt relevante teksten en kennispublicaties voor; toetst aan de afgesproken kwaliteit.",
    "Goedgekeurde kennis, doelgroepinformatie en publicatieresultaten",
    "Content specialist"
  ],
  "cro": [
    "Conversiespecialist",
    "Gemeten conversieverbetering",
    "Onderzoekt knelpunten in de klantreis en stelt toetsbare verbeteringen voor.",
    "Toegestane website- en experimentgegevens",
    "Conversion specialist"
  ],
  "customer": [
    "Klantadviseur",
    "Gemeten klantbehoud of uitbreiding",
    "Signaleert klantvragen, opvolging en mogelijkheden om dienstverlening te verbeteren.",
    "Toegestane klant- en servicegegevens",
    "Customer adviser"
  ],
  "data_science_ml": [
    "Data- en voorspellingsspecialist",
    "Geverifieerde voorspellingsuitkomsten",
    "Analyseert patronen en vergelijkt voorspellingen met werkelijk gemeten uitkomsten.",
    "Goedgekeurde bedrijfsmetingen en historische uitkomsten",
    "Data and forecasting specialist"
  ],
  "engineering": [
    "Technisch specialist",
    "Gemeten kwaliteit en ontwikkelsnelheid",
    "Onderzoekt technische knelpunten en helpt verbeteringen gecontroleerd te toetsen.",
    "Toegestane systeemsignalen en testresultaten",
    "Technical specialist"
  ],
  "innovation": [
    "Innovatieadviseur",
    "Aantoonbaar ingevoerde verbeteringen",
    "Onderzoekt mogelijkheden om slimmer en efficiënter te werken.",
    "Bedrijfsdoelen, verbeterideeën en uitkomstmetingen",
    "Innovation adviser"
  ],
  "marketing": [
    "Marketingmedewerker",
    "Geverifieerde websitebezoeken uit sociale kanalen",
    "Onderzoekt welke activiteiten relevante bezoekers en aanvragen opleveren.",
    "Toegestane campagne- en websitegegevens",
    "Marketing specialist"
  ],
  "operations": [
    "Procesverbeteraar",
    "Gemeten verbetering doorlooptijd",
    "Herkent procesknelpunten en stelt verbeteringen voor.",
    "Procesinformatie, doorlooptijden en taakstatussen",
    "Process improvement specialist"
  ],
  "revenue": [
    "Omzetadviseur",
    "Gerealiseerde omzet",
    "Volgt commerciële uitkomsten en onderscheidt kansen van werkelijk gerealiseerde omzet.",
    "Toegestane verkoop- en financiële uitkomsten",
    "Revenue adviser"
  ],
  "sales": [
    "Commercieel adviseur",
    "Geverifieerde afspraken en reacties",
    "Signaleert verkoopkansen en helpt deze op te volgen.",
    "Toegestane relaties, verkoopkansen en opvolggegevens",
    "Commercial adviser"
  ],
  "security": [
    "Beveiligingsbewaker",
    "Geverifieerde open kwetsbaarheden (verminderen)",
    "Controleert risico’s, afwijkingen en toegangsrechten binnen geautoriseerde gegevens.",
    "Toegestane beveiligingssignalen en toegangscontroles",
    "Security monitor"
  ],
  "seo": [
    "Vindbaarheidsspecialist",
    "Geverifieerde relevante organische bezoeken",
    "Onderzoekt zoekkansen en meet welke verbeteringen relevante bezoekers aantrekken.",
    "Toegestane zoek- en websitegegevens",
    "Search visibility specialist"
  ]
});
// The only admitted supplemental result is an admin-only historical repair
// continuity summary. It never sets the full-skill, evaluation or value flags.
function projectRepairContinuity(proof,clock){
 const asTime=v=>typeof v==='string'?Date.parse(v):NaN;
 const observed=asTime(proof?.observedAt),sweep=asTime(proof?.latestSweepAt),repair=asTime(proof?.originalRepairAt);
 if(proof?.status!=='HISTORICAL_REPAIR_PERSISTENCE_OBSERVED'||proof.fullSecurityProven!==false||
   proof.independentSkillEvaluation!==false||!Number.isSafeInteger(proof.repairedObjects)||
   proof.repairedObjects<1||proof.repairedObjects>100||!['ok','waarschuwing'].includes(proof.currentSweepStatus)||
   ![clock,observed,sweep,repair].every(Number.isFinite)||observed>clock||clock-observed>3600000||
   sweep>observed||observed-sweep>36*3600000||sweep-repair<20*3600000)return null;
 return {repairedObjects:proof.repairedObjects,currentSweepStatus:proof.currentSweepStatus};
}
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const businessDay=value=>{
 try{return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));}catch{return '';}
};
const timeOf=value=>typeof value==='string'?Date.parse(value):NaN;
const customerWords=value=>String(value??'').replace(/\b(?:ONE BRAIN|Powerhouse|Heartbeat|MCP|Agenta)\b/gi,'Bedrijfsgeheugen').slice(0,110);
const timeLabel=value=>{try{return new Intl.DateTimeFormat('nl-NL',{timeZone:'Europe/Amsterdam',dateStyle:'short',timeStyle:'short'}).format(new Date(value));}catch{return 'Tijd onbekend';}};
export function agentDisplayName(id){return Object.hasOwn(AGENT_DISPLAY,id)?AGENT_DISPLAY[id][0]:customerWords(id||'Onbekend');}
export function projectAgentPassports(events=[],{audience='customer',now=Date.now(),stale=false,securityRepairContinuity=null}={}){
 const clock=Number(now); const administrator=audience==='admin';
 const input=Array.isArray(events)?events:[];
 return Object.entries(AGENT_DISPLAY).flatMap(([id,[label,objective,responsibility,possibleSources]])=>{
  const matches=input.filter(e=>e && (administrator?(e.agentId??e.actor):e.actor)===id);
  if(!administrator&&!matches.length)return [];
  // Only the existing tenant-bound projection may contribute customer activity.
  // Future, undated and admin records are never interpreted as today's proof.
  const current=administrator?[]:matches.filter(e=>{const time=timeOf(e.time);return Number.isFinite(time)&&Number.isFinite(clock)&&time<=clock;});
  const today=current.filter(e=>businessDay(e.time)===businessDay(clock));
  const verifiedActivity=administrator||stale?0:current.filter(e=>e.verified===true&&clock-timeOf(e.time)<=3600000).length;
  const observedSources=[...new Set(current.map(e=>customerWords(e.source)).filter(s=>s&&s!=='Onbekend'))].slice(0,6);
  const activities=[...current].sort((a,b)=>timeOf(b.time)-timeOf(a.time)).slice(0,4).map(e=>({title:customerWords(e.title||'Activiteit'),time:e.time,source:customerWords(e.source||'Onbekend'),verified:!stale&&e.verified===true}));
  const repairContinuity=administrator&&!stale&&id==='security'?projectRepairContinuity(securityRepairContinuity,clock):null;
  return [{id,label,objective,responsibility,possibleSources,observations:matches.length,verifiedActivity,observedSources,activities,todayObserved:today.length,todayVerified:stale?0:today.filter(e=>e.verified===true).length,skillProof:false,independentEvaluation:false,valueProof:false,learningProof:false,...(repairContinuity?{repairContinuity}:{})}];
 });
}
function passportCard(r,{admin,stale}){
 const observed=r.observations>0;
 const status=observed?'Activiteit gezien':admin?'Geen herkenbare activiteit':'Geen activiteit vastgesteld voor jouw bedrijf';
 const sourceList=r.observedSources?.length?'<ul>'+r.observedSources.map(s=>'<li>'+escapeHtml(s)+'</li>').join('')+'</ul>':'<p>Geen gekoppelde bron voor deze rol vastgesteld in dit overzicht.</p>';
 const activityList=r.activities?.length?'<ul class="bg-agent-activity-list">'+r.activities.map(e=>'<li><strong>'+escapeHtml(e.title)+'</strong><small>'+escapeHtml(timeLabel(e.time))+' · '+escapeHtml(e.source)+'</small><small>'+ (e.verified?'Uitvoering bevestigd in de bron':stale?'Historische bronregistratie; actuele uitvoering onbevestigd':'Uitvoering onbevestigd')+'</small></li>').join('')+'</ul>':'<p>Geen herkenbare activiteit in deze selectie.</p>';
 return '<details class="bg-agent-card" data-agent-role="'+escapeHtml(r.id)+'"><summary><span><strong>'+escapeHtml(r.label)+'</strong><small>'+escapeHtml(r.responsibility)+'</small><small class="bg-agent-summary-tabs">Taken · Bronnen · Activiteiten · Resultaten · Rechten</small></span><span class="poc-badge neutral">'+escapeHtml(status)+'</span></summary><div class="bg-agent-details">'+
 '<section><h4>Taken</h4><p>'+escapeHtml(r.responsibility)+'</p><p><strong>Doel (geen behaald resultaat)</strong> '+escapeHtml(r.objective)+'</p></section>'+
 '<section><h4>Bronnen</h4><p><strong>Mogelijke informatie voor deze rol</strong> '+escapeHtml(r.possibleSources)+'</p><p><strong>Waargenomen systemen en bronnen in jouw gegevens</strong></p>'+sourceList+'<small>Een waarneming bewijst niet dat een systeem nu aangesloten is of toegang verleent.</small></section>'+
 '<section><h4>Activiteiten</h4>'+(observed?'<p>Herkenbare activiteiten: '+r.observations+' · Vandaag in deze selectie: '+(r.todayObserved??0)+(stale?' (historisch)':' · Met bronbevestiging: '+(r.todayVerified??0))+'</p>':'<p>De rolbeschrijving bewijst niet dat deze medewerker is geactiveerd of toegewezen.</p>')+'<p>Actuele geverifieerde activiteit (afgelopen uur): '+(r.verifiedActivity||'Niet aantoonbaar in deze weergave')+'</p>'+activityList+'</section>'+
 '<section><h4>Resultaten</h4><dl><dt>Gerealiseerde bedrijfswaarde</dt><dd>Niet vastgesteld</dd><dt>Geschatte waarde</dt><dd>Niet vastgesteld</dd><dt>Kosten</dt><dd>Niet vastgesteld</dd><dt>Geleerd effect</dt><dd>Niet bewezen in deze weergave</dd><dt>Onafhankelijke controle</dt><dd>Niet bewezen in deze weergave</dd><dt>Werkelijk gebruikte werkinstructie</dt><dd>Niet bewezen in deze weergave</dd></dl>'+(r.repairContinuity?'<p><strong>Historisch herstelbewijs (beperkte scope)</strong> '+r.repairContinuity.repairedObjects+' objecten gerepareerd; latere oorspronkelijke controle zonder open databasebevindingen. Actuele sweep: '+escapeHtml(r.repairContinuity.currentSweepStatus)+'. Geen volledige beveiligings- of onafhankelijke skillevaluatie.</p>':'')+'</section>'+
 '<section><h4>Rechten</h4><p>Welke acties zelfstandig zijn toegestaan en wanneer goedkeuring nodig is, is voor deze rol niet vastgesteld in dit overzicht. Rechten worden door de beveiligde uitvoeromgeving bepaald; dit scherm verleent geen bevoegdheid.</p><p><strong>Pauzeren of bijsturen</strong> Nog niet beschikbaar vanuit dit overzicht. Er wordt geen pauze of taakwijziging gesuggereerd zonder een geautoriseerde serverfunctie en bevestiging.</p></section></div></details>';
}
export function agentPassportMarkup(events=[],options={}){
 const admin=options.audience==='admin';const observed=projectAgentPassports(events,options);const byId=new Map(observed.map(r=>[r.id,r]));
 // The catalog is only descriptive presentation metadata, not a second agent registry.
 // Do not change projectAgentPassports' tenant-identity filter or claim activation.
 const rows=admin?observed:Object.entries(AGENT_DISPLAY).map(([id,[label,objective,responsibility,possibleSources]])=>byId.get(id)||{id,label,objective,responsibility,possibleSources,observations:0,verifiedActivity:0});
 const intro=admin?'Geregistreerde rollen, geen bewijs van activering. Alleen exacte agentidentiteiten tellen mee.':'Bekijk wat jouw digitale medewerkers doen, waarom ze dat doen en wat het oplevert. De rolbeschrijvingen zijn algemeen; alleen herkenbare activiteiten uit jouw bedrijf worden als waargenomen getoond.';
 return '<section class="poc-panel bg-agent-passports" aria-label="AI-medewerkers en bewijs" data-agent-passports="v1"><h3>'+(admin?'AI-medewerkers: paspoorten':'Mijn AI-medewerkers')+'</h3><p>'+intro+'</p>'+(options.stale?'<p role="status">Historische of verouderde gegevens; geen actueel uitvoeringsbewijs.</p>':'')+'<div class="bg-agent-grid">'+rows.map(r=>passportCard(r,{admin,stale:options.stale})).join('')+'</div></section>';
}
