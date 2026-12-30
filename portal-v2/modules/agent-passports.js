// Presentation metadata only. Canonical identity and objectives: existing SQL agent registry.
// Never turn an activity, objective, skill name or a claimed evaluation into independently verified value.
export const AGENT_DISPLAY=Object.freeze({
  "cfo": [
    "Financieel adviseur",
    "Aantoonbare economische waarde"
  ],
  "content": [
    "Contentmedewerker",
    "Aantoonbare bijdrage aan klantaanvragen"
  ],
  "cro": [
    "Conversiespecialist",
    "Gemeten conversieverbetering"
  ],
  "customer": [
    "Klantadviseur",
    "Gemeten klantbehoud of uitbreiding"
  ],
  "data_science_ml": [
    "Data- en voorspellingsspecialist",
    "Geverifieerde voorspellingsuitkomsten"
  ],
  "engineering": [
    "Technisch specialist",
    "Gemeten kwaliteit en ontwikkelsnelheid"
  ],
  "innovation": [
    "Innovatiespecialist",
    "Aantoonbaar ingevoerde verbeteringen"
  ],
  "marketing": [
    "Marketingmedewerker",
    "Geverifieerde websitebezoeken uit sociale kanalen"
  ],
  "operations": [
    "Procesmedewerker",
    "Gemeten verbetering doorlooptijd"
  ],
  "revenue": [
    "Omzetadviseur",
    "Gerealiseerde omzet"
  ],
  "sales": [
    "Verkoopmedewerker",
    "Geverifieerde afspraken en reacties"
  ],
  "security": [
    "Veiligheidsspecialist",
    "Geverifieerde open kwetsbaarheden (verminderen)"
  ],
  "seo": [
    "Vindbaarheidsspecialist",
    "Geverifieerde relevante organische bezoeken"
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
export function projectAgentPassports(events=[],{audience='customer',now=Date.now(),stale=false,securityRepairContinuity=null}={}){
 const clock=Number(now); const administrator=audience==='admin';
 const input=Array.isArray(events)?events:[];
 return Object.entries(AGENT_DISPLAY).flatMap(([id,[label,objective]])=>{
  const matches=input.filter(e=>e && (administrator?(e.agentId??e.actor):e.actor)===id);
  if(!administrator&&!matches.length)return [];
  const verifiedActivity=administrator||stale?0:matches.filter(e=>{
   const time=Date.parse(e.time||''); return e.verified===true&&Number.isFinite(time)&&time<=clock&&clock-time<=3600000;
  }).length;
  const repairContinuity=administrator&&!stale&&id==='security'?projectRepairContinuity(securityRepairContinuity,clock):null;
  return [{id,label,objective,observations:matches.length,verifiedActivity,skillProof:false,independentEvaluation:false,valueProof:false,learningProof:false,...(repairContinuity?{repairContinuity}:{})}];
 });
}
export function agentPassportMarkup(events=[],options={}){
 const admin=options.audience==='admin';const rows=projectAgentPassports(events,options);
 const intro=admin?'Geregistreerde rollen, geen bewijs van activering. Alleen exacte agentidentiteiten tellen mee.':'Hier staan alleen rollen die exact herkenbaar zijn in de getoonde activiteit van jouw organisatie.';
 const content=rows.length?rows.map(r=>'<details><summary><strong>'+r.label+'</strong> · '+(r.observations?'Activiteit gezien':'Geen herkenbare activiteit')+'</summary><dl><dt>Doel (geen behaald resultaat)</dt><dd>'+r.objective+'</dd><dt>Herkenbare activiteiten</dt><dd>'+r.observations+'</dd><dt>Actuele geverifieerde activiteit</dt><dd>'+(r.verifiedActivity||'Niet aantoonbaar in deze weergave')+'</dd><dt>Werkelijk gebruikte werkinstructie</dt><dd>Niet bewezen in deze weergave</dd><dt>Onafhankelijke controle</dt><dd>Niet bewezen in deze weergave</dd><dt>Bedrijfswaarde en geleerd effect</dt><dd>Niet bewezen in deze weergave</dd>'+(r.repairContinuity?'<dt>Historisch herstelbewijs (beperkte scope)</dt><dd>'+r.repairContinuity.repairedObjects+' objecten gerepareerd; latere oorspronkelijke controle zonder open databasebevindingen. Actuele sweep: '+r.repairContinuity.currentSweepStatus+'. Geen volledige beveiligings- of onafhankelijke skillevaluatie.</dd>':'')+'</dl></details>').join(''):'<p>Er is nog geen activiteit met een herkenbare agentrol. Dat betekent niet dat er geen werk is uitgevoerd.</p>';
 return '<section aria-label="AI-medewerkers en bewijs" data-agent-passports="v1"><h3>AI-medewerkers: paspoorten</h3><p>'+intro+'</p>'+(options.stale?'<p>Historische of verouderde gegevens; geen actueel uitvoeringsbewijs.</p>':'')+content+'</section>';
}
