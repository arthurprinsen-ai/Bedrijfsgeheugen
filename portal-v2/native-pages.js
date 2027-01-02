import {findPage} from './page-registry.js';
import { pageMetrics, pageWorklist, hasPageData, emptyStateCopy } from './page-metrics.js';
import { buildBcgModel } from './models/bcg.js';
import { buildLifecycleProjection, LIFECYCLE_CONTEXTS, SCALE_CORE_SURFACES } from './lifecycle-context.js';

/**
 * Navigatie per pagina: de primaire actie en de drie vervolgstappen.
 * Dit zijn routelabels, geen klantgegevens — daarom staan ze hier vast.
 * Alle getallen komen uit page-metrics.js en dus uit de klantstate.
 */
const PLAIN=Object.freeze({unknown:'nog niet bekend',good:'goed',healthy:'goed',attention:'vraagt aandacht',risk:'risico',critical:'urgent',stable:'stabiel',
  cash:'Geld op de rekening',margin:'Marge',growth:'Groei',data:'Gegevens',strategy:'Strategie',process:'Processen',technology:'Systemen',people:'Mensen',governance:'Regels en toezicht',
  dupont:'DuPont-analyse',ansoff:'Ansoff-groeimatrix',businesscase:'Businesscase','impact-engine':'Impact in euro’s',bcg:'BCG-matrix',swot:'SWOT'});
const plain=value=>{const key=String(value??'');return PLAIN[key]||(/^[a-z0-9:-]+$/.test(key)?(key.charAt(0).toUpperCase()+key.slice(1)).replace(/^Os:/,'').replaceAll('-',' '):key);};
export const PAGE_NAVIGATION = Object.freeze({
  overzicht:["Open businesscase",[["Open businesscase","businesscase"],["Open profiel","profiel"],["Open advies","advies"]]],
  bedrijfssituatie:["Open context",[["Open Impact Engine","os:impact-engine"],["Open scenario’s","os:scenario-simulator"],["Open besluiten","os:next-best-actions"]]],
  "herstel-continuiteit":["Open herstelcontext",[["Open waarde & financiering","waarde-financiering"],["Bekijk openstaand herstel","recovery-obligations"],["Open acties","actieve-acties"]]],
  "portfolio-control":["Open portfolio-context",[["Open BCG","model-bcg"],["Open due diligence","due-diligence"],["Open Impact Engine","os:impact-engine"]]],
  profiel:["Werk profiel bij",[["Vul ontbrekende gegevens aan","gegevens-invullen"],["Open eindconclusie","eindconclusie"],["Bekijk wijzigingen","wijzigingen"]]],
  "data-ai":["Prioriteer datakans",[["Open koppelingen","koppelingen"],["Bekijk AI-scan","ai-scan"],["Open bronnenstatus","bronnenstatus"]]],
  "trust-center":["Controleer bewijs",[["Open bronnenstatus","bronnenstatus"],["Bekijk logboek","audittrail"],["Bekijk resultaat","outcomes-evidence"]]],
  "ai-scan":["Start kansanalyse",[["Open kansenkaart","kansenkaart"],["Maak businesscase","businesscase"],["Zet actie uit","actieve-acties"]]],
  kansenkaart:["Kies volgende kans",[["Open AI-scan","ai-scan"],["Maak businesscase","businesscase"],["Plan in roadmap","roadmap"]]],
  "csrd-impact":["Open impactcockpit",[["Open audit","audit"],["Open compliance","compliance-governance"],["Bekijk acties","actieve-acties"]]],
  "gegevens-invullen":["Vul volgende sectie in",[["Bekijk ingevulde gegevens","ingevulde-gegevens"],["Open profiel","profiel"],["Bekijk risico-impact","eindconclusie"]]],
  "ingevulde-gegevens":["Controleer actualiteit",[["Werk gegevens bij","gegevens-invullen"],["Open wijzigingen","wijzigingen"],["Open audit","audit"]]],
  businesscase:["Maak scenario",[["Vergelijk scenario’s","waarde-financiering"],["Plan uitvoering","roadmap"],["Maak offerte","offerte"]]],
  "cijfers-maatstaven":["Bekijk afwijkingen",[["Open businesscase","businesscase"],["Bekijk branche","branche-markt"],["Zet actie uit","actieve-acties"]]],
  "waarde-financiering":["Open scenario’s",[["Open due diligence","due-diligence"],["Open exit","exit"],["Maak businesscase","businesscase"]]],
  mensen:["Pak kennisrisico aan",[["Open kennis","documenten"],["Maak taak","taken-werkstromen"],["Bekijk profiel","profiel"]]],
  "branche-markt":["Vergelijk benchmark",[["Open cijfers","cijfers-maatstaven"],["Bekijk kansen","kansenkaart"],["Open onderzoek","onderzoek"]]],
  onderzoek:["Leg bevinding vast",[["Open eindconclusie","eindconclusie"],["Voeg document toe","documenten"],["Maak actie","actieve-acties"]]],
  "compliance-governance":["Pak hoogste risico",[["Open command center","compliance-command-center"],["Open audit","audit"],["Maak actie","actieve-acties"]]],
  "compliance-command-center":["Open auditpakket",[["Open compliance","compliance-governance"],["Open audit","audit"],["Open acties","actieve-acties"]]],
  "ai-capabilities":["Beoordeel toepassing",[["Open Brain","brain-verwerking"],["Open agentstatus","agentstatus"],["Open AI-scan","ai-scan"]]],
  strategiemodellen:["Kies strategiemodel",[["Open alle modellen","modellen"],["Open eindconclusie","eindconclusie"],["Vertaal naar uitvoering","strategie-naar-maandagochtend"]]],
  modellen:["Kies model",[["Open BCG-matrix","model-bcg"],["Open strategiemodellen","strategiemodellen"],["Open onderzoek","onderzoek"]]],
  "model-bcg":["Beoordeel portfolio",[["Open alle modellen","modellen"],["Maak scenario","businesscase"],["Vertaal naar roadmap","roadmap"]]],
  canvassen:["Werk canvas bij",[["Open strategiemodellen","strategiemodellen"],["Open roadmap","roadmap"],["Vertaal naar uitvoering","strategie-naar-maandagochtend"]]],
  eindconclusie:["Bespreek conclusie",[["Open roadmap","roadmap"],["Open advies","advies"],["Bekijk management summary","brain-verwerking"]]],
  "due-diligence":["Open dossier",[["Open waarde","waarde-financiering"],["Open audit","audit"],["Open exit","exit"]]],
  exit:["Beoordeel exit-readiness",[["Open due diligence","due-diligence"],["Open waarde","waarde-financiering"],["Plan verbeteringen","roadmap"]]],
  "strategie-naar-maandagochtend":["Maak uitvoeringsactie",[["Open roadmap","roadmap"],["Open uitvoeringsladder","uitvoeringsladder"],["Maak taken","taken-werkstromen"]]],
  "actueel-houden":["Werk verouderde bron bij",[["Open wijzigingen","wijzigingen"],["Open documenten","documenten"],["Maak taak","taken-werkstromen"]]],
  wijzigingen:["Beoordeel wijziging",[["Open impact","actieve-acties"],["Bekijk logboek","audittrail"],["Werk profiel bij","profiel"]]],
  advies:["Zet advies om in actie",[["Maak roadmap-item","roadmap"],["Open businesscase","businesscase"],["Maak offerte","offerte"]]],
  offerte:["Werk voorstel uit",[["Open businesscase","businesscase"],["Open roadmap","roadmap"],["Open taken","taken-werkstromen"]]],
  roadmap:["Plan volgende mijlpaal",[["Open taken","taken-werkstromen"],["Open actieve acties","actieve-acties"],["Bekijk resultaat","outcomes-evidence"]]],
  uitvoeringsladder:["Verhoog borgingsniveau",[["Open roadmap","roadmap"],["Open taken","taken-werkstromen"],["Bekijk resultaat","outcomes-evidence"]]],
  "taken-werkstromen":["Maak taak",[["Open actieve acties","actieve-acties"],["Open roadmap","roadmap"],["Bekijk wijzigingen","wijzigingen"]]],
  bronnenstatus:["Herstel bron",[["Open koppelingen","koppelingen"],["Open datahub","datahubstatus"],["Start herstel","recovery-obligations"]]],
  datahubstatus:["Bekijk dataketen",[["Open bronnen","bronnenstatus"],["Open Brain","brain-verwerking"],["Bekijk automatisch herstel","self-heal"]]],
  "brain-verwerking":["Open besliscontext",[["Bekijk resultaat","outcomes-evidence"],["Bekijk verbeteringen","learning-writeback"],["Open agentstatus","agentstatus"]]],
  agentstatus:["Bekijk agent",[["Open acties","actieve-acties"],["Bekijk openstaand herstel","recovery-obligations"],["Bekijk logboek","audittrail"]]],
  "actieve-acties":["Prioriteer actie",[["Open taken","taken-werkstromen"],["Bekijk resultaat","outcomes-evidence"],["Open roadmap","roadmap"]]],
  "recovery-obligations":["Rond herstel af",[["Bekijk automatisch herstel","self-heal"],["Bekijk logboek","audittrail"],["Bekijk resultaat","outcomes-evidence"]]],
  "outcomes-evidence":["Controleer resultaat",[["Bekijk verbeteringen","learning-writeback"],["Bekijk logboek","audittrail"],["Open roadmap","roadmap"]]],
  "learning-writeback":["Leg de les vast",[["Bekijk resultaat","outcomes-evidence"],["Bekijk logboek","audittrail"],["Bekijk automatisch herstel","self-heal"]]],
  "self-heal":["Open herstelactie",[["Bekijk openstaand herstel","recovery-obligations"],["Open agentstatus","agentstatus"],["Bekijk logboek","audittrail"]]],
  audittrail:["Filter logboek",[["Open audit","audit"],["Bekijk resultaat","outcomes-evidence"],["Open wijzigingen","wijzigingen"]]],
  koppelingen:["Beheer koppeling",[["Open bronnenstatus","bronnenstatus"],["Open datahub","datahubstatus"],["Maak taak","taken-werkstromen"]]],
  gebruikers:["Beheer gebruiker",[["Open audit","audit"],["Open instellingen","instellingen"],["Bekijk wijzigingen","wijzigingen"]]],
  documenten:["Voeg document toe",[["Open actueel houden","actueel-houden"],["Open kennisprofiel","profiel"],["Open audit","audit"]]],
  instellingen:["Beheer instellingen",[["Open gebruikers","gebruikers"],["Open compliance","compliance-governance"],["Open audit","audit"]]],
  billing:["Bekijk abonnementscontext",[["Open instellingen","instellingen"],["Open gebruikers","gebruikers"],["Open audit","audit"]]],
  "frisse-blik":["Open scancontext",[["Vul bedrijfsgegevens aan","gegevens-invullen"],["Open profiel","profiel"],["Bekijk eindconclusie","eindconclusie"]]],
  audit:["Exporteer auditoverzicht",[["Open compliance","compliance-governance"],["Bekijk logboek","audittrail"],["Open documenten","documenten"]]]
});

function currentState(state){
  if(state&&typeof state==='object')return state;
  try{return globalThis.__BG_PORTAL_DOMAIN_STATE__?.get?.()||{};}catch{return {};}
}

function bcgContent(model,primaryAction,actions){
  const bcg=buildBcgModel(model);
  const structural=bcg.quadrants.map(q=>[q.label,q.items.length?`${q.items.length} portfolio-item${q.items.length===1?'':'s'}`:'Geen onderbouwde items']);
  const itemRows=bcg.items.map(item=>[
    item.name,
    `${item.quadrant} · aandeel ${item.relativeMarketShare.toLocaleString('nl-NL')}× · groei ${item.marketGrowthPct.toLocaleString('nl-NL')}%${item.evidenceRef?` · bewijs ${item.evidenceRef}`:''}`
  ]);
  const blocks=[
    {type:'worklist',title:'BCG-matrix — Sterren · Cash cows · Vraagtekens · Dogs',items:structural,derived:bcg.derived},
  ];
  if(itemRows.length)blocks.push({type:'worklist',title:'Portfolio-classificatie',items:itemRows,derived:true});
  else blocks.push({type:'empty',title:'Nog geen portfolio-data',copy:'Vul per portfolio-item relatieve marktaandeel en marktgroei in. Portal V2 toont geen voorbeeldposities of verzonnen cijfers.'});
  blocks.push({type:'actions',title:'Volgende acties',items:actions});
  return {primaryAction,blocks,derived:bcg.derived,bcg};
}

function specialistContent(pageId,model,navigation){
  const [primaryAction,actions]=navigation;
  if(['bedrijfssituatie','herstel-continuiteit','portfolio-control','due-diligence','exit'].includes(pageId)){
    const projection=buildLifecycleProjection(model);
    const business=projection.businessContext;
    const primaryKnown=business.evidenceMode!=='unproven-default';
    const stageLabel=primaryKnown?business.primary.label:'—';
    const overlays=[...business.eventLabels,...business.goalLabels];
    const healthRows=Object.entries(business.health).map(([key,value])=>[plain(key),plain(value)]);
    const maturityRows=Object.entries(business.maturity).map(([key,value])=>[plain(key),value==null?'—':Math.round(value*100)+'%']);
    const connected=[['Bronnen',String(projection.connected.sources)],['Acties',String(projection.connected.actions)],['Resultaten',String(projection.connected.outcomes)],['Risico’s',String(projection.connected.risks)]];
    const historyRows=(business.history||[]).slice(-8).map(item=>[item.label,item.observedAt?('Vastgelegd '+item.observedAt):'Vastgelegde historische context']);
    const nextStages=(business.journey.next||[]).map(id=>[projection.stages[id]?.label||id,'Waarschijnlijke volgende bedrijfsfase wanneer de huidige context verandert']);
    const nowRows=(business.priorities||[]).map(id=>[plain(id),'Nu relevant op basis van fase, gebeurtenis en doel']);
    const modelRows=(business.models||[]).map(name=>[plain(name),'Past bij waar je bedrijf nu staat']);
    const pageRows=(business.pages||[]).map(id=>[findPage(id)?.label||plain(id),'Gebruikt dezelfde gegevens']);
    const overlayRows=overlays.length?overlays.map(x=>[x,'Speelt nu']):[['—','Geen aanvullende gebeurtenis of ondernemersdoel vastgelegd']];
    const blocks=[
      {type:'metrics',title:'Waar je nu staat',items:[['Primaire fase',stageLabel],['Wat er speelt',overlays.length?String(overlays.length):'—'],['Plan',projection.plan.code||'—'],['Zekerheid',primaryKnown?Math.round((business.primary.confidence||0)*100)+'%':'—']],derived:primaryKnown},
      {type:'worklist',title:'Waar staat het bedrijf nu?',items:[[stageLabel,overlays.length?overlays.join(' · '):(primaryKnown?'Verder speelt er niets':'Nog niet bewezen')]],derived:primaryKnown||overlays.length>0},
      {type:'worklist',title:'Wat speelt tegelijk?',items:overlayRows,derived:overlays.length>0},
      {type:'worklist',title:'Nu weten / nu beslissen / nu doen',items:nowRows.length?nowRows:[['—','Nog onvoldoende context om prioriteiten als feit te presenteren']],derived:nowRows.length>0&&primaryKnown},
      {type:'worklist',title:'Bedrijfsgezondheid',items:healthRows,derived:Object.values(business.health).some(v=>v!=='unknown')},
      {type:'worklist',title:'Hoe ver je bent per onderdeel',items:maturityRows,derived:Object.values(business.maturity).some(v=>v!=null)},
      {type:'worklist',title:'Relevante modellen',items:modelRows,derived:true},
      {type:'worklist',title:'Verbonden portaalonderdelen',items:pageRows,derived:true},
      {type:'worklist',title:'Powerhouse-verbindingen',items:connected,derived:true},
      {type:'worklist',title:'Bedrijfsreis — historie',items:historyRows.length?historyRows:[['—','Nog geen eerdere contextmomenten vastgelegd']],derived:historyRows.length>0},
      {type:'worklist',title:'Bedrijfsreis — wat kan hierna komen?',items:nextStages.length?nextStages:[['—','Geen volgende fase afgeleid']],derived:primaryKnown},
      {type:'worklist',title:'Wat alle pakketten gebruiken',items:SCALE_CORE_SURFACES.map(name=>[name,'Zit in elk pakket; je pakket bepaalt schaal, snelheid en begeleiding.']),derived:false},
      {type:'actions',title:'Volgende acties',items:actions}
    ];
    if(!primaryKnown)blocks.splice(1,0,{type:'empty',title:'Bedrijfsfase nog niet bewezen',copy:'Powerhouse gebruikt geen fase als feit zonder expliciete invoer of voldoende klantdata. Gebeurtenissen, doelen, gezondheid en modellen kunnen wel afzonderlijk zichtbaar zijn zodra daar bewijs voor is.'});
    return {primaryAction,blocks,derived:primaryKnown||overlays.length>0,lifecycle:projection,businessContext:business};
  }
  if(pageId==='learning-writeback'){
    // Only the authenticated per-tenant Brain operating-loop projection is a source.
    // Do not synthesize wins from forecasts, local storage or missing runtime evidence.
    const learning=model?.portal?.runtime?.learning||{};
    const items=Array.isArray(learning.items)?learning.items:[];
    // Transport health/status alone is NOT evidence of an accepted runtime fix.
    const isProven=item=>item?.healthy===true&&item?.status==='ok'
      &&item?.maturity==='PROVEN'&&item?.productionVerified===true
      &&typeof item?.proofRef==='string'
      &&/^https:\/\/(?:github\.com|app\.netlify\.com|supabase\.com)\//.test(item.proofRef);
    const proven=items.filter(isProven);
    const detailRows=items.slice(0,12).map(item=>[
      String(item?.naam||'Leerrecord zonder titel'),
      isProven(item)?'Bewezen in Brain':'Nog te verifiëren in Brain'
    ]);
    const blocks=[
      {type:'metrics',title:'Relevantie & verbeteringen',items:[
        ['Leerrecords',items.length?String(items.length):'—'],
        ['Bewezen leerrecords',items.length?String(proven.length):'—'],
        ['Nog te verifiëren',items.length?String(items.length-proven.length):'—'],
        ['Laatste bronupdate',String(learning.updatedAt||'—')]
      ],derived:items.length>0},
      {type:'worklist',title:'Zo verbetert Powerhouse aantoonbaar',items:[
        ['Incident vastleggen','Eén fingerprint, oorzaak, eigenaar en bewijs in het bestaande Brain-register.'],
        ['Herstel en preventie','Gerichte oplossing, regressietest en veilige herhaling binnen dezelfde verplichting.'],
        ['Dagelijks slimmer','Vergelijk herstelduur, herhaling en kwaliteit vóór een verbetering wordt vrijgegeven.'],
        ['Geen schijngroen','Pas bewezen na exacte productie- of providercontrole en terugschrijving naar Brain.']
      ],derived:false}
    ];
    if(detailRows.length)blocks.push({type:'worklist',title:'Lessen uit de eigen omgeving',items:detailRows,derived:true});
    else blocks.push({type:'empty',title:'Nog geen bewezen relevante leerrecords',copy:'Voor dit bedrijf is nog geen verifieerbaar Brain-leerrecord geladen. Er worden geen incidenten, verbeteringen of successen verzonnen.'});
    blocks.push({type:'actions',title:'Bekijk bewijs en vervolgstappen',items:actions});
    return {primaryAction,blocks,derived:items.length>0};
  }
  if(pageId==='trust-center'){
    const runtime=model?.portal?.runtime||{};
    const sources=Array.isArray(runtime?.sources?.items)?runtime.sources.items:[];
    const healthy=sources.filter(item=>item?.healthy!==false).length;
    const audit=Array.isArray(runtime?.audit?.items)?runtime.audit.items:[];
    const outcomes=Array.isArray(runtime?.outcomes?.items)?runtime.outcomes.items:[];
    const verified=outcomes.filter(item=>item?.healthy===true||String(item?.status).toLowerCase()==='ok').length;
    const updated=runtime?.sources?.updatedAt||runtime?.observability?.updatedAt||'—';
    const blocks=[
      {type:'metrics',title:'Vertrouwensbasis',items:[['Bronnen gezond',sources.length?healthy+'/'+sources.length:'—'],['Auditbewijzen',audit.length?String(audit.length):'—'],['Geverifieerde outcomes',outcomes.length?verified+'/'+outcomes.length:'—'],['Laatste bronupdate',String(updated)]],derived:Boolean(sources.length||audit.length||outcomes.length)},
      {type:'worklist',title:'Wat Powerhouse altijd controleerbaar maakt',items:[['Feit ≠ afleiding','Klantfeit, berekening, hypothese en voorspelling krijgen een verschillende bewijsstatus.'],['Geen nepzekerheid','Geen confidence-percentage zonder gekalibreerd modelbewijs.'],['Bron en actualiteit','Materiële AI-output toont herkomst, freshness en evidence-status.'],['Tegenspraak zichtbaar','Conflicterende bronnen en ontbrekend bewijs worden niet weggepoetst.'],['Actie pas bewezen na readback','Een actie telt pas als uitgevoerd nadat dat is gecontroleerd.'],['Leren van uitkomsten','Werkelijk resultaat en correcties beïnvloeden volgend advies.']],derived:false},
      {type:'actions',title:'Controleer zelf',items:actions}
    ];
    if(!sources.length&&!audit.length&&!outcomes.length)blocks.splice(1,0,{type:'empty',title:'Nog geen runtime-bewijs geladen',copy:'Het Trust Center blijft bewust leeg waar bron-, audit- of outcomebewijs ontbreekt. Powerhouse presenteert dit niet als bewezen.'});
    return {primaryAction,blocks,derived:Boolean(sources.length||audit.length||outcomes.length)};
  }
  if(pageId==='billing'){
    const billing=model?.portal?.admin?.billing ?? model?.admin?.billing ?? null;
    const hasBilling=Boolean(billing&&typeof billing==='object'&&(billing.plan||billing.status));
    const metrics=[['Abonnement',String(billing?.plan||'—')],['Status',String(billing?.status||'—')]];
    const blocks=[{type:'metrics',title:'Stand van zaken',items:metrics,derived:hasBilling}];
    if(!hasBilling)blocks.push({type:'empty',title:'Nog geen abonnementsbron gekoppeld',copy:'De bestaande abonnementsstatus is nog niet gekoppeld. Er wordt geen pakket of betaalstatus verondersteld.'});
    blocks.push({type:'actions',title:'Volgende acties',items:actions});
    return {primaryAction,blocks,derived:hasBilling};
  }
  if(pageId==='frisse-blik'){
    return {primaryAction,blocks:[
      {type:'empty',title:'Frisse Blik Scan',copy:'Deze bestemming blijft expliciet behouden. Gebruik de bestaande bedrijfsgegevens en profielstappen om de scancontext aan te vullen; er wordt geen parallelle scanstate aangemaakt.'},
      {type:'actions',title:'Volgende acties',items:actions}
    ],derived:false};
  }
  if(pageId==='uitvoeringsladder'){
    const steps=Array.isArray(model?.portal?.execution?.steps)?model.portal.execution.steps:[];
    const roadmap=Array.isArray(model?.portal?.roadmap?.items)?model.portal.roadmap.items:[];
    const source=steps.length?steps:roadmap;
    const done=item=>item?.done===true||item?.klaar===true||['Gereed','Afgerond','Done','Completed'].includes(item?.status);
    const value=item=>Number(item?.realizedValue??item?.value??item?.waarde??0)||0;
    const completed=source.filter(done);
    const realized=completed.reduce((sum,item)=>sum+value(item),0);
    const five=[
      ['1. Tellen','Maak zichtbaar wat er gebeurt en hoeveel ervan is.'],
      ['2. Vastleggen','Leg definities, werkwijze, eigenaar en uitgangssituatie vast.'],
      ['3. Koppelen','Verbind processen, gegevens en systemen zodat overdracht niet handmatig blijft.'],
      ['4. Meten','Meet resultaat, kwaliteit, doorlooptijd en afwijkingen tegen de vastgelegde basis.'],
      ['5. Borgen','Maak eigenaarschap, monitoring en verbetering onderdeel van het gewone werk.']
    ];
    const planning=source.slice(0,15).map((item,index)=>[
      `${index+1}. ${String(item?.title||item?.name||item?.label||'Trede')}`,
      `${item?.period||item?.start?('start '+(item.period||item.start)):''}${item?.duration?' · '+item.duration+' mnd':''}${done(item)?' · gereed':' · open'}`
    ]);
    const blocks=[
      {type:'metrics',title:'De Uitvoeringsladder',items:[
        ['Treden',source.length?String(source.length):'—'],
        ['Afgerond',source.length?String(completed.length):'—'],
        ['Voortgang',source.length?`${Math.round(completed.length/source.length*100)}%`:'—'],
        ['Opgeleverde waarde',source.length?(realized?new Intl.NumberFormat('nl-NL',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(realized):'Nog niet aangetoond'):'—']
      ],derived:source.length>0},
      {type:'worklist',title:'Vaste volgorde — geen trede overslaan',items:five,derived:false}
    ];
    if(planning.length)blocks.push({type:'worklist',title:'De planning — vijftien treden over twaalf maanden',items:planning,derived:true});
    else blocks.push({type:'empty',title:'De planning — vijftien treden over twaalf maanden',copy:'Er zijn nog geen uitvoeringsstappen opgeslagen. Open de roadmap om de eerste concrete stap te plannen.'});
    blocks.push({type:'worklist',title:'Wat het tot nu toe heeft opgeleverd',items:[
      ['Afgeronde treden',String(completed.length)],
      ['Aantoonbare gerealiseerde waarde',realized?new Intl.NumberFormat('nl-NL',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(realized):'Nog niet aangetoond']
    ],derived:completed.length>0});
    blocks.push({type:'worklist',title:'Wat Bedrijfsgeheugen hierin doet',items:[
      ['Volgorde bewaken','Tellen → vastleggen → koppelen → meten → borgen.'],
      ['Bewijs koppelen','Elke afgeronde stap blijft herleidbaar naar klantdata, eigenaar en outcome.'],
      ['Waarde teruglezen','Alleen gerealiseerde, aantoonbare waarde telt als resultaat.']
    ],derived:false});
    blocks.push({type:'actions',title:'Volgende acties',items:actions});
    return {primaryAction,blocks,derived:source.length>0};
  }
  return null;
}

/**
 * Bouwt de blokken voor een pagina op basis van echte klantdata.
 * Zonder data komt er een expliciet leeg blok, nooit een voorbeeldgetal.
 */
export function nativePageContent(pageId,state){
  const navigation=PAGE_NAVIGATION[pageId];
  if(!navigation)return null;
  const [primaryAction,actions]=navigation;
  const model=currentState(state);
  if(pageId==='model-bcg')return bcgContent(model,primaryAction,actions);
  const specialist=specialistContent(pageId,model,navigation);
  if(specialist)return specialist;
  const metrics=pageMetrics(pageId,model);
  const worklist=pageWorklist(pageId,model);
  const populated=hasPageData(pageId,model);
  const blocks=[];
  if(metrics.length)blocks.push({type:'metrics',title:'Stand van zaken',items:metrics,derived:populated});
  if(worklist.length)blocks.push({type:'worklist',title:'Wat vraagt aandacht',items:worklist,derived:true});
  else if(!populated)blocks.push({type:'empty',title:'Nog niets om te tonen',copy:emptyStateCopy(pageId)});
  blocks.push({type:'actions',title:'Volgende acties',items:actions});
  return {primaryAction,blocks,derived:populated};
}

export function listNativePages(){return Object.keys(PAGE_NAVIGATION);}
