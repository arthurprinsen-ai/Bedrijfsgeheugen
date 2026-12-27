import { mapRuntimeProjection } from '../runtime-evidence.js';
import { classifyPowerhouseTone as tone } from './powerhouse-status-tone.mjs';
import { liveObservation } from './powerhouse-status-tone.mjs';
import { deriveReleaseStatus } from '../../tools/netlify/release-status.mjs';
import { ensureIdentityWidget } from '../portal-state.js';
import { agentIntelligenceMarkup } from './agent-intelligence-analytics.js';
import { experimentChangesMarkup } from './experiment-changes.js';
import { LOOP_LABELS,STATUS_WORDS,STAGE_WORDS,RED_KINDS,AGENT_LABELS,HANDOFF_CAUSES,OWNER_DECISIONS,explainCause,redKind } from './command-center-language.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const arr=value=>Array.isArray(value)?value:[];
const lower=value=>String(value??'').toLowerCase();

const PERIODS={today:1,week:7,month:30,all:0};
const TABS=[
  ['live','Live uitvoering'],['agent-learning','Leerintelligentie'],['experiment-changes','Wijzigingen: oud vs nieuw'],['system-map','Systeemkaart'],['overview','Overzicht'],['timeline','Tijdlijn'],['errors','Errors & herstel'],['layers','Lagen & systemen'],
  ['knowledge','Documentatie & learning'],['skills','Skills'],['delivery','Delivery & bewijs'],['integrations','Koppelingen']
];

function timeMs(value){const n=Date.parse(value||'');return Number.isFinite(n)?n:0}
function unique(values){return [...new Set(values.filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b),'nl'))}
function withinPeriod(event,period){
  const days=PERIODS[period]??7;if(!days)return true;
  const at=timeMs(event.occurredAt);if(!at)return true;
  return at>=Date.now()-days*86400000;
}
function isError(event){return tone(event.status,event.severity)==='bad'||lower(event.category).includes('error')||lower(event.rawType).includes('error')}
function isKnowledge(event){const s=[event.category,event.layer,event.rawType,event.title].map(lower).join(' ');return /learning|document|ledger|memory|knowledge|writeback/.test(s)}
function isSkill(event){const s=[event.category,event.layer,event.rawType,event.title,event.subjectId].map(lower).join(' ');return /skill|projection/.test(s)}
function isDelivery(event){const s=[event.category,event.layer,event.rawType,event.title,event.status].map(lower).join(' ');return /delivery|github|deploy|merge|release|production|readback|ci|workflow|pull request|pr /.test(s)}
function fmtTime(value){if(!value)return'—';try{return new Intl.DateTimeFormat('nl-NL',{dateStyle:'short',timeStyle:'short'}).format(new Date(value))}catch{return value}}
function fmtMoney(value,currency='EUR'){const n=Number(value)||0;return new Intl.NumberFormat('nl-NL',{style:'currency',currency,maximumFractionDigits:0}).format(n)}

function summary(events,observability){
  const errors=events.filter(isError);
  const open=events.filter(e=>['bad','warn'].includes(tone(e.status,e.severity)));
  const proven=events.filter(e=>tone(e.status,e.severity)==='good');
  return {
    events:events.length, errors:errors.length, open:open.length, proven:proven.length,
    agents:unique(events.map(e=>e.actor)).length,
    sources:unique(events.map(e=>e.source)).length,
    layers:unique(events.map(e=>e.layer)).length,
    skills:events.filter(isSkill).length,
    docs:events.filter(isKnowledge).length,
    loops:arr(observability.loops).length
  };
}

function filterEvents(events,state){
  const q=lower(state.q);
  return events.filter(event=>{
    if(!withinPeriod(event,state.period))return false;
    if(state.actor!=='all'&&event.actor!==state.actor)return false;
    if(state.layer!=='all'&&event.layer!==state.layer)return false;
    if(state.status!=='all'&&tone(event.status,event.severity)!==state.status)return false;
    if(state.source!=='all'&&event.source!==state.source)return false;
    if(q&&!lower([event.title,event.detail,event.subjectId,event.rawType,event.actor,event.source,event.layer,event.status].join(' ')).includes(q))return false;
    return true;
  });
}

function kpi(label,value,sub=''){return `<article class="poc-kpi"><small>${esc(label)}</small><strong>${esc(value)}</strong><span>${esc(sub)}</span></article>`}
function statusBadge(event){const t=tone(event.status,event.severity);return `<span class="poc-badge ${t}">${esc(event.status||event.severity||'onbekend')}</span>`}
function empty(copy){return `<div class="poc-empty">${esc(copy)}</div>`}

function timeline(events){
  if(!events.length)return empty('Geen events binnen deze filters.');
  return `<div class="poc-tablewrap"><table class="poc-table"><thead><tr><th>Tijd</th><th>Gebeurtenis</th><th>Actor</th><th>Laag</th><th>Bron</th><th>Status</th></tr></thead><tbody>${events.slice().sort((a,b)=>timeMs(b.occurredAt)-timeMs(a.occurredAt)).slice(0,300).map(e=>`<tr data-event-id="${esc(e.id)}"><td>${esc(fmtTime(e.occurredAt))}</td><td><b>${esc(e.title||e.rawType||e.subjectId||'Event')}</b><small>${esc(e.detail||e.subjectId||'')}</small></td><td>${esc(e.actor||'—')}</td><td>${esc(e.layer||'—')}</td><td>${esc(e.source||'—')}</td><td>${statusBadge(e)}</td></tr>`).join('')}</tbody></table></div>`;
}
function bars(groups,total){
  const max=Math.max(1,...groups.map(([,n])=>n));
  return `<div class="poc-bars">${groups.map(([label,n])=>`<div class="poc-bar"><div><b>${esc(label)}</b><span>${n}</span></div><i><em style="width:${Math.round(n/max*100)}%"></em></i><small>${total?Math.round(n/total*100):0}% van selectie</small></div>`).join('')}</div>`;
}
function groupCount(events,key){
  const map=new Map();
  for(const e of events){const value=e[key]||'Onbekend';map.set(value,(map.get(value)||0)+1)}
  return [...map.entries()].sort((a,b)=>b[1]-a[1]);
}
function errorView(events){
  const errors=events.filter(isError);
  if(!errors.length)return empty('Geen fouten of geblokkeerde events binnen deze filters.');
  const byFingerprint=new Map();
  for(const e of errors){const key=e.fingerprint||e.rawType||e.title||'zonder fingerprint';if(!byFingerprint.has(key))byFingerprint.set(key,[]);byFingerprint.get(key).push(e)}
  return `<div class="poc-grid2"><section class="poc-panel"><h4>Foutclusters</h4>${bars([...byFingerprint.entries()].map(([k,v])=>[k,v.length]).slice(0,12),errors.length)}</section><section class="poc-panel"><h4>Laatste errors</h4>${errors.slice().sort((a,b)=>timeMs(b.occurredAt)-timeMs(a.occurredAt)).slice(0,20).map(e=>`<article class="poc-error"><div>${statusBadge(e)}<b>${esc(e.title||e.rawType)}</b></div><p>${esc(e.detail||e.subjectId||'')}</p><small>${esc(fmtTime(e.occurredAt))} · ${esc(e.actor||'—')} · ${esc(e.layer||'—')}</small></article>`).join('')}</section></div>`;
}
function layerView(events,observability){
  const components=arr(observability.components);
  return `<div class="poc-grid2"><section class="poc-panel"><h4>Activiteit per laag</h4><p class="poc-note">Brein: context, verbanden en leren. Powerhouse: beoordelen, beslissen en uitvoeren. Heartbeat: geplande taken en resultaatcontrole. Hieronder staat alleen activiteit die in de geladen runtimegegevens is vastgelegd.</p>${bars(groupCount(events,'layer').slice(0,16),events.length)}</section><section class="poc-panel"><h4>Platform- en componentstatus</h4>${components.length?components.map(c=>`<article class="poc-component"><div><b>${esc(c.name||c.component||c.platform||'Component')}</b><small>${esc(c.kind||c.layer||'')}</small></div><span class="poc-dot ${c.healthy===false?'bad':'good'}"></span></article>`).join(''):empty('Nog geen componentstatus in de runtimeprojectie.')}</section></div>`;
}
function knowledgeView(events){
  const knowledge=events.filter(isKnowledge);
  return `<div class="poc-grid2"><section class="poc-panel"><h4>Learning & documentatie</h4>${knowledge.length?timeline(knowledge):empty('Geen learning/documentatie-events binnen deze filters.')}</section><section class="poc-panel"><h4>Wat wordt vastgelegd</h4><p class="poc-note">Een wijziging hoort samen te gaan met uitleg, bron, eigenaar, test, resultaat en een leerregel. De systeemkaart volgt de broncode van deze release. Het handboek in Notion is een aparte menselijke weergave; een bijgewerkte Notion-pagina betekent niet automatisch dat het portaal of een koppeling is bijgewerkt.</p><div class="poc-checks"><span>Brain learning</span><span>Development ledger</span><span>Menselijke documentatie</span><span>Root cause</span><span>Prevention rule</span><span>Outcome/evidence</span></div></section></div>`;
}
function skillsView(events){
  const skills=events.filter(isSkill);
  return `<section class="poc-panel"><h4>Skill projection & wijzigingen</h4><p class="poc-note">Een gevonden of voorgestelde leerregel is nog niet toegepast. Een agent mag leren pas als uitgevoerd tonen na een eigen natuurlijke run, exacte skill-/bronversie, toegepaste beslissing én onafhankelijke productie- of providercontrole. Ontbreekt dat bewijs, dan blijft de toepassing onbewezen.</p>${skills.length?timeline(skills):empty('Geen expliciete skill-events in de gekozen periode. Skill-projectie blijft alleen groen met runtime-evidence.')}</section>`;
}
function deliveryView(events,observability){
  const delivery=events.filter(isDelivery);
  const economics=observability.economics||{};
  // Only provider-verified, server-supplied release evidence may produce green.
  const providerEvidence=observability.releaseEvidence;
  const status=deriveReleaseStatus(providerEvidence||{});
  const label={passed:'Geslaagd',failed:'Mislukt',pending:'In afwachting',unknown:'Onbekend',not_required:'Niet vereist'};
  // Read-only ORIGINAL GitHub incident; an up-to-date website release does not
  // close an older provider-build root cause or prove paid customer outcomes.
  const issue=providerEvidence?.originalReleaseIncident||{};
  const verifiedIssue=issue.contract==='original-netlify-release-incident-readback-v1'&&
    issue.status==='READBACK_COMPLETE'&&issue.incidentId===5241&&
    ['OPEN','CLOSED'].includes(issue.issueState)&&
    issue.issueUrl==='https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/5241';
  const issueLabel=!verifiedIssue?'Incidentbron niet geverifieerd':
    !issue.productionCurrent?'Productiebron nog niet exact bevestigd':
    issue.issueState==='OPEN'?'Website live · bouwfoutonderzoek open':'GitHub-incident gesloten · oorzaakbewijs afzonderlijk';
  const issueTone=!verifiedIssue||!issue.productionCurrent?'bad':issue.issueState==='OPEN'?'warn':'good';
  const issueMarkup=`<div class="poc-panel" data-original-netlify-incident data-evidence-status="${verifiedIssue?'READBACK_COMPLETE':'UNVERIFIED'}" data-production-current="${esc(String(issue.productionCurrent===true))}">
    <div class="poc-panelhead"><h4>Incident #5241 · Netlify-bouwfout</h4><span class="poc-badge ${issueTone}">${esc(issueLabel)}</span></div>
    <p class="poc-note">Websitepublicatie, incidentafhandeling en bewezen bronoorzaak zijn afzonderlijke controles. ${esc(verifiedIssue?issue.nextAction:'De oorspronkelijke GitHub-incidentbron is momenteel niet onafhankelijk teruggelezen.')}</p>
    <p class="poc-note">Laatste GitHub-controle: ${esc(verifiedIssue?fmtTime(issue.issueUpdatedAt):'Onbekend')}. Herstel gebeurt alleen via de bestaande ONE BRAIN-, release- en Heartbeat-keten.</p>
    <a href="https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/5241" target="_blank" rel="noopener noreferrer">Origineel incident en leerbewijs bekijken</a>
  </div>`;
  const releasePanel=`<section class="poc-panel" data-release-status-panel><h4>Release & productiebewijs</h4><div class="poc-kpis compact"><span data-release-stage="github" data-stage-value="${esc(status.githubRelease)}">${kpi('GitHub-release',label[status.githubRelease])}</span><span data-release-stage="netlify" data-stage-value="${esc(status.netlifyDeployment)}">${kpi('Netlify-deployment',label[status.netlifyDeployment])}</span><span data-release-stage="production" data-stage-value="${esc(status.productionReadback)}">${kpi('Productie-readback',label[status.productionReadback])}</span></div><p class="poc-note" data-release-canary role="status">Geauthenticeerde canary wordt gecontroleerd…</p><p class="poc-note">${providerEvidence?'Status gebaseerd op expliciet aangeleverd releasebewijs.':'Onafhankelijk GitHub-/Netlify-providerbewijs ontbreekt: geen groen zonder readback.'} ${status.reason?esc(status.reason):''}</p>${issueMarkup}</section>`;
  return `<div class="poc-grid2">${releasePanel}<section class="poc-panel"><h4>Delivery-events</h4>${delivery.length?timeline(delivery):empty('Geen delivery-events binnen deze filters.')}</section><section class="poc-panel"><h4>Waarde & kosten</h4><div class="poc-kpis compact">${kpi('Expected value',fmtMoney(economics.expectedValue,economics.currency))}${kpi('Actual cost',fmtMoney(economics.actualCost,economics.currency))}${kpi('Realized value',fmtMoney(economics.realizedValue,economics.currency))}${kpi('Realized profit',fmtMoney(economics.realizedProfit,economics.currency))}</div><p class="poc-note">Delivery is pas terminal wanneer protected delivery, productie/provider-readback, learning/writeback en skill-projectie aantoonbaar gesloten zijn.</p></section></div>`;
}
// Only presentation labels: status and recovery owner are always read from
// original ONE BRAIN/Supabase. No action can be executed by this view.
const ORIGINAL_LOOP_REPAIR_LABELS=Object.freeze({
 VERIFY_AUTHORIZED_OUTREACH_ACTION_PROVIDER_RECEIPT:'Controleer de echte outreach-actie en ontvangst',
 RECONCILE_ORIGINAL_CHANNEL_PROVIDER_PROOF:'Herstel publicatie en onafhankelijke providercontrole',
 EVALUATE_APPLIED_LEARNING_WITH_REAL_OUTCOMES:'Toets of een toegepaste verbetering echt resultaat heeft',
 REPAIR_SOURCE_FRESHNESS_AND_EFFECT_LINK:'Herstel actuele data en de koppeling naar resultaat',
 RECONCILE_ORIGINAL_STALE_OPERATIONS:'Herstel vastgelopen oorspronkelijke uitvoeringen',
 VERIFY_EXTERNAL_SIGNAL_TO_ACTION_OUTCOME:'Volg extern signaal tot gecontroleerde actie en resultaat',
 RECONCILE_INDEPENDENT_PRODUCTION_PROOF:'Controleer eindresultaat rechtstreeks in productie',
 VERIFY_ORIGINAL_MIRA_SOURCE_AND_PROVIDER_RESULT:'Controleer Mira-bron, media en publicatiebewijs',
 RESOLVE_ORIGINAL_BRAIN_PROVIDER_OUTCOME:'Herstel ONE BRAIN-uitkomsten en controleer providerbewijs',
 VERIFY_ORIGINAL_MOBILE_BROWSER_RECEIPT:'Controleer de mobiele portaalweergave in productie',
 CALIBRATE_DUE_FORECASTS_WITH_VERIFIED_OUTCOMES:'Kalibreer voorspellingen met echte uitkomsten',
 MEASURE_APPLIED_ORIGINAL_IMPROVEMENT:'Meet de daadwerkelijk ingevoerde verbetering',
 VERIFY_ORIGINAL_SEARCH_OPTIMIZATION_OUTCOME:'Controleer zoekverkeer, conversie en werkelijke verbetering',
 VERIFY_ORIGINAL_SIGNAL_TAXONOMY_CORRELATION:'Controleer de oorspronkelijke signaalclassificatie',
 VERIFY_AUTHORIZED_SOURCE_BACKED_OUTBOUND:'Controleer brongebonden outreach en providerresultaat'
});
function redKindSummary(loops,byKey){
  const counts={};
  for(const row of arr(loops).filter(x=>x.status!=='GREEN')){
    const kind=redKind(arr(byKey.get(row.key)?.reasons).map(x=>x.code));
    counts[kind]=(counts[kind]||0)+1;
  }
  const items=Object.entries(RED_KINDS).filter(([kind])=>counts[kind]).map(([kind,copy])=>
    '<li data-red-kind-count="'+esc(kind)+'"><b>'+counts[kind]+' × '+esc(copy.label)+'</b><small>'+esc(copy.help)+'</small></li>').join('');
  return items?'<div class="poc-kinds"><h5>Waarom nog niet groen?</h5><ul>'+items+'</ul></div>':'';
}
function agentCollaborationView(collaboration){
  const source=collaboration||{};
  if(source.status!=='READBACK_COMPLETE'||source.contract!=='agent-collaboration-readback-v1'){
    return `<section class="poc-panel" data-agent-collaboration data-evidence-status="UNVERIFIED"><div class="poc-panelhead"><h4>Samenwerking tussen agents</h4><span class="poc-badge bad">Niet geverifieerd</span></div><p class="poc-note">De laatste meting van de overdrachten kon niet worden gelezen of is te oud. Reden: ${esc(source.reason||'BRONBEWIJS_ONTBREEKT')}.</p></section>`;
  }
  const name=id=>AGENT_LABELS[id]||id;
  const {counts}=source;
  const broken=counts.stopped>0||arr(source.idle).some(x=>x.cause==='CAUSE_NOT_ESTABLISHED');
  const stopped=arr(source.stopped).map(x=>`<article class="poc-component" data-handoff="${esc(x.from+'>'+x.to)}"><div><b>${esc(name(x.from))} → ${esc(name(x.to))}</b><small>De overdracht is gestopt. Herstel de zendende agent.</small></div><span class="poc-badge bad">Gestopt</span></article>`).join('');
  const groups=new Map();
  for(const item of arr(source.idle))groups.set(item.cause,[...(groups.get(item.cause)||[]),item]);
  const idle=[...groups].map(([cause,items])=>{
    const [title,help]=HANDOFF_CAUSES[cause]||HANDOFF_CAUSES.CAUSE_NOT_ESTABLISHED;
    return `<article class="poc-component" data-handoff-cause="${esc(cause)}"><div><b>${esc(title)}</b><small>${esc(help)}</small><small>${items.map(x=>esc(name(x.from)+' → '+name(x.to))).join(' · ')}</small></div><span class="poc-badge ${cause==='CAUSE_NOT_ESTABLISHED'?'bad':'warn'}">${items.length}</span></article>`;
  }).join('');
  return `<section class="poc-panel" data-agent-collaboration data-evidence-status="READBACK_COMPLETE"><div class="poc-panelhead"><h4>Samenwerking tussen agents</h4><span class="poc-badge ${broken?'bad':counts.idle?'warn':'good'}">${esc(counts.producing)} van ${esc(counts.total)} leveren</span></div><p class="poc-note">Een overdracht telt als er de laatste zeven dagen iets is doorgegeven. Dat bewijst nog geen resultaat. Gemeten: ${esc(fmtTime(source.measuredAt))}.</p>${stopped}${idle}</section>`;
}
function ownerDecisionsView(){
  return `<section class="poc-panel" data-owner-decisions><h4>Vaste besluiten</h4>${OWNER_DECISIONS.map(x=>`<article class="poc-component"><div><b>${esc(x.title)}</b><small>${esc(x.text)}</small><small>Besluit van ${esc(new Intl.DateTimeFormat('nl-NL',{dateStyle:'long',timeZone:'Europe/Amsterdam'}).format(new Date(x.date)))}</small></div><span class="poc-badge neutral">${esc(x.status)}</span></article>`).join('')}</section>`;
}
function oneLoopAssuranceView(assurance){
  const source=assurance||{},complete=source.status==='READBACK_COMPLETE' &&
    source.contract==='one-brain-original-loop-assurance-readback-v1' &&
    Number(source.counts?.total)===15 && arr(source.loops).length===15;
  if(!complete){
    return `<section class="poc-panel" data-one-loop-assurance data-evidence-status="UNVERIFIED"><div class="poc-panelhead"><h4>ONE BRAIN · één organisme · 15 lussen</h4><span class="poc-badge bad">Niet geverifieerd</span></div><p class="poc-note">De onafhankelijke canonieke Supabase-assurance kon niet volledig en actueel worden gelezen. Niet nul of groen; geen extra scheduler. Oorzaak: ${esc(source.reason||'BRONBEWIJS_ONTBREEKT')}.</p></section>`;
  }
  const counts=source.counts,status=source.overallStatus||'UNVERIFIED';
  const label={RED:'Rood · guards of bewijs blokkeren',AMBER:'Oranje · bewijs ontbreekt',GREEN:'Groen · bronbevestigd'};
  const toneStatus={RED:'bad',AMBER:'warn',GREEN:'good'}[status]||'bad';
  const diagnosis=source.guardDiagnostics?.status==='READBACK_COMPLETE'?source.guardDiagnostics:null;
  const byKey=new Map(arr(diagnosis?.cases).map(c=>[c.key,c]));
  const publicationRecovery=arr(byKey.get('content-closed-loop')?.publicationRecovery);
  const publicationHandoff=byKey.get('content-closed-loop')?.publicationHandoffWriteback||null;
  // This is ONLY the original ONE BRAIN guard readback, never a separate status
  // projection. Even zero changes cannot prove posts/blog/email delivered.
  const handoffTelemetry=publicationHandoff&&
    publicationHandoff.contract==='original-publication-obligation-recovery-v1'
    ?'<p class="poc-note" data-publication-handoff-writeback="'+esc(String(publicationHandoff.applied))+'">'+
      'Herstelacties gesynchroniseerd: '+esc(publicationHandoff.applied)+' wijzigingen; '+
      esc(publicationHandoff.conflicts)+' conflicten; '+esc(publicationHandoff.errors)+
      ' fouten; '+esc(publicationHandoff.pendingHandoffs||0)+' onbevestigde overdrachten; '+
      esc(publicationHandoff.originalOwnerRoutes||0)+' originele eigenaarroutes; '+
      esc(publicationHandoff.alreadyReceived||0)+' reeds ontvangen acties. '+
      'De uitvoerder blijft actief; ontbrekend bewijs blijft OPEN. Werkelijke publicatie vereist apart providerbewijs.</p>'
    :'';
  // Read-only original ONE BRAIN receipts: never infer publication from CI success.
  const anyMissedPublication=publicationRecovery.some(item=>item.phase==='MISSED_DEADLINE');
  const publicationPanel=publicationRecovery.length?
    '<div data-publication-recovery="RECOVERY_DUE" role="alert" class="poc-panel">'+
    '<h4>'+(anyMissedPublication?'Publicatie gemist · herstel vereist':'Publicatie in gevaar · herstel vereist')+'</h4>'+
    '<p class="poc-note">De bestaande kanaalagent hervat dezelfde verplichting. Bij een onzekere verzending eerst provider-readback, dan pas een idempotente herstelpoging; geen dubbele e-mails of posts en nooit groen zonder bewijs.</p>'+
    handoffTelemetry+
    publicationRecovery.map(item=>'<article class="poc-component" data-publication-channel="'+esc(item.channel)+'" data-publication-phase="'+esc(item.phase)+'">'+
      '<div><b>'+esc(item.label)+'</b><small>'+esc(item.nextAction)+
      ' · Gepland: '+esc(fmtTime(item.scheduledFor))+'</small>'+
      (item.owner?'<small>Verantwoordelijke herstelagent: '+esc(item.owner)+'</small>':'')+'</div>'+
      '<span class="poc-badge bad">'+(item.phase==='EARLY_RECOVERY'?'Herstel vóór deadline':'Herstel nodig')+'</span></article>').join('')+'</div>':'';
  const diagnosticState=diagnosis?'Bronoorzaken gecontroleerd':
    'Guard-oorzaken nog niet onafhankelijk teruggelezen; raadpleeg de originele receipts.';
  // Mobile-first: one immediate next action; detailed loop stages remain
  // behind the existing progressive-disclosure details control.
  const priority=arr(source.loops).find(row=>row.status==='RED'&&row.recoveryOwner&&row.recoveryAction)
    ||arr(source.loops).find(row=>row.status!=='GREEN'&&row.recoveryOwner&&row.recoveryAction);
  const priorityText=priority&&ORIGINAL_LOOP_REPAIR_LABELS[priority.recoveryAction];
  const priorityPanel=priority&&priorityText?
    '<article class="poc-component" data-primary-loop-action="'+esc(priority.key)+'"><div><b>Belangrijkste volgende actie · '+esc(LOOP_LABELS[priority.key]||priority.key)+'</b>'+
    '<small>'+esc(priorityText)+'</small><small>Verantwoordelijk: '+esc(priority.recoveryOwner)+
    ' · Status: '+esc(STATUS_WORDS[priority.status]||priority.status)+'</small></div><span class="poc-badge bad">Opvolgen</span></article>'
    :'<p class="poc-note" data-primary-loop-action="OWNER_ROUTE_EVIDENCE_DUE">Nog geen geverifieerde luseigenaar en herstelactie beschikbaar.</p>';
  const list=arr(source.loops).map(row=>{
    const t={RED:'bad',AMBER:'warn',GREEN:'good'}[row.status]||'bad';
    const reason=row.guard==='FAILED'?'De controle faalt':row.missingStages?.length?
      'Ontbrekende stappen: '+row.missingStages.map(x=>STAGE_WORDS[x]||x).join(', '):row.status==='GREEN'?
      'Alle stappen en de controle zijn actueel':'Bewijs van uitvoering ontbreekt';
    const ownerDetail=row.status!=='GREEN'&&row.recoveryOwner?
      '<small>Verantwoordelijke: '+esc(row.recoveryOwner)+'</small>':'';
    const actionDetail=row.status!=='GREEN'&&ORIGINAL_LOOP_REPAIR_LABELS[row.recoveryAction]?
      '<small>Volgende actie: '+esc(ORIGINAL_LOOP_REPAIR_LABELS[row.recoveryAction])+'</small>':'';
    const caseInfo=byKey.get(row.key);
    const remediation=caseInfo&&row.status!=='GREEN'?
      arr(caseInfo.reasons).map(x=>'<div data-cause-code="'+esc(x.code)+'"><b>'+esc(explainCause(x.code).title)+'</b><small>'+esc(x.nextAction)+' <span class="poc-code">'+esc(x.code)+'</span></small></div>').join(''):'';
    const kind=row.status==='GREEN'?null:redKind(arr(caseInfo?.reasons).map(x=>x.code));
    const kindDetail=kind?'<small data-red-kind="'+esc(kind)+'"><b>'+esc(RED_KINDS[kind].label)+'</b> · '+esc(RED_KINDS[kind].help)+'</small>':'';
    return `<article class="poc-component" data-loop-key="${esc(row.key)}" data-loop-status="${esc(row.status)}"><div><b>${esc(LOOP_LABELS[row.key]||row.key)}</b>${kindDetail}<small>${esc(reason)} · ${esc(row.freshStages)}/${esc(row.requiredStages)} stappen · ${esc(fmtTime(row.checkedAt))}</small>${ownerDetail}${actionDetail}${remediation}</div><span class="poc-badge ${t}">${esc(STATUS_WORDS[row.status]||row.status)}</span></article>`;
  }).join('');
  return `<section class="poc-panel" data-one-loop-assurance data-evidence-status="READBACK_COMPLETE" data-overall-status="${esc(status)}">
    <div class="poc-panelhead"><h4>ONE BRAIN + Powerhouse + Heartbeat · één meetlus</h4><span class="poc-badge ${toneStatus}">${esc(label[status]||'Niet bewezen')}</span></div>
    <p class="poc-note">Eén bestaande uitvoeringsarchitectuur; dit is uitsluitend onafhankelijke broncontrole van de 15 bestaande lussen, géén tweede executor. Een succesvolle job is geen bewezen klantresultaat. Laatste controle: ${esc(fmtTime(source.observedAt))}.</p>
    <div class="poc-kpis compact">${kpi('Lussen',counts.total,'bestaande canonieke inventaris')}${kpi('Groen',counts.green,'bron-gates voldoen')}${kpi('Oranje',counts.amber,'nog ontbrekend bewijs')}${kpi('Rood',counts.red,'guard of outcome faalt')}</div>
    ${redKindSummary(source.loops,byKey)}${priorityPanel}${publicationPanel}<p class="poc-note" data-original-guard-proof="${esc(diagnosis?.status||'UNAVAILABLE')}">${esc(diagnosticState)}</p><details><summary><b>Open alle 15 lussen en oorzaken</b></summary>${list}</details>
    <p class="poc-note">Eén overkoepelende status wordt ROOD zodra één originele lus rood is. Publicatie, OAuth-toestemming, omzet en agentleereffect worden nooit kunstmatig afgetekend.</p>
  </section>`;
}

function liveView(events,observability,refreshError=''){
  const now=Date.now();
  const groups=[
    ['GitHub / CI',/github|pull request|commit|merge|codeql|branch protection|required check/i],
    ['Netlify / productie',/netlify|deploy|website|production release|site release/i],
    ['Supabase / data',/supabase|edge function|migration|database|postgres/i],
    ['Heartbeat / Brein',/heartbeat|brain|powerhouse|obligation|reconciliation/i],
    ['Commerciële kanalen',/email|e-mail|linkedin|instagram|post|social|lead|commerc|dm\b|sales/i],
    ['Agents / workflows',/agent|worker|workflow|automation|autonom|orchestrat/i]
  ];
  const latest=events.slice().sort((a,b)=>timeMs(b.occurredAt)-timeMs(a.occurredAt));
  const time=observability.updatedAt||latest[0]?.occurredAt;
  const outdated=!liveObservation({occurredAt:time},now).fresh;
  const readEvent=e=>liveObservation(e,now,Boolean(refreshError)||outdated);
  const blocks=groups.map(([label,re])=>{
    const list=latest.filter(e=>re.test([e.source,e.layer,e.title,e.rawType,e.detail].join(' ')));
    const last=list[0],{fresh,proven,tone:lastTone}=readEvent(last);
    const desc=!last?'Geen waarneming beschikbaar':refreshError?'Vernieuwen mislukt. Je ziet de vorige meting.':!fresh?'Geen geldige waarneming uit de afgelopen twee uur':proven?'De bron meldt een bevestigd resultaat':'Activiteit geregistreerd. De uitvoering is nog niet bevestigd.';
    return `<article class="poc-panel"><div class="poc-panelhead"><h4>${esc(label)}</h4><span class="poc-badge ${lastTone}">${esc(!last?'Onbekend':!fresh?'Niet actueel':last.status||'Waargenomen')}</span></div><p class="poc-note">${esc(desc)}</p><p><b>${esc(last?.title||'Geen event')}</b></p><small>${esc(fmtTime(last?.occurredAt))} · ${esc(last?.source||'—')}</small></article>`;
  }).join('');
  const blockers=latest.filter(e=>isError(e)||tone(e.status,e.severity)==='warn').slice(0,15);
  const recent=latest.filter(e=>isDelivery(e)||/email|linkedin|instagram|social|lead|commercial|heartbeat|agent/i.test([e.layer,e.source,e.title].join(' '))).slice(0,40);
  const eventLine=e=>`<article class="poc-error"><div><span class="poc-badge ${readEvent(e).tone}">${esc(e.status||e.severity||'onbekend')}</span><b>${esc(e.title||e.rawType||'Activiteit')}</b></div><p>${esc(e.detail||e.subjectId||'Geen nadere oorzaak of actie vastgelegd.')}</p><small>${esc(fmtTime(e.occurredAt))} · ${esc(e.actor||'Onbekend')} · ${esc(e.source||'Onbekend')}${e.referenceUrl?` · <a href="${esc(e.referenceUrl)}" target="_blank" rel="noopener noreferrer">Open bronbewijs ↗</a>`:''}</small></article>`;

  return `${oneLoopAssuranceView(observability.oneLoopAssurance)}<div class="poc-grid2">${agentCollaborationView(observability.oneLoopAssurance?.agentCollaboration)}${ownerDecisionsView()}</div><section class="poc-panel"><div class="poc-panelhead"><h4>POWERHOUSE ∞ · Live Command Center</h4><span class="poc-badge ${refreshError||outdated?'bad':'good'}">${refreshError?'Vernieuwen mislukt':outdated?'Geen actueel bewijs':'Recente waarnemingen'}</span></div><p class="poc-note">De kaarten tonen de laatste melding per onderdeel. Controleer bij een bevestigde stap ook het bronbewijs. Een geslaagde bouw bewijst bijvoorbeeld nog geen publicatie. Laatste observatie: ${esc(fmtTime(time))}.</p></section>
  <div class="poc-grid3">${blocks}</div>
  <div class="poc-grid2"><section class="poc-panel"><h4>Blokkades en herstel</h4>${blockers.length?blockers.map(eventLine).join(''):empty('Geen blokkades geregistreerd in deze selectie; dit bewijst niet dat alle externe systemen probleemloos draaien.')}</section>
  <section class="poc-panel"><h4>Actuele werkstroom en bewijslinks</h4>${recent.length?recent.map(eventLine).join(''):empty('Geen actuele uitvoering in de canonieke projectie. Er worden geen werkzaamheden gesuggereerd.')}</section></div>`;
}

function overview(events,observability){
  const s=summary(events,observability);
  const errors=events.filter(isError).sort((a,b)=>timeMs(b.occurredAt)-timeMs(a.occurredAt));
  return `<div class="poc-kpis">${kpi('Events',s.events,'binnen selectie')}${kpi('Errors',s.errors,'fail/blocked/drift')}${kpi('Open aandacht',s.open,'warning + errors')}${kpi('Bewezen groen',s.proven,'verified/live/proven')}${kpi('Actors',s.agents,'agents/chats/workers')}${kpi('Skills',s.skills,'skill/projection events')}</div>
  <div class="poc-grid3"><section class="poc-panel"><h4>Activiteit per laag</h4>${bars(groupCount(events,'layer').slice(0,10),events.length)}</section><section class="poc-panel"><h4>Activiteit per actor</h4>${bars(groupCount(events,'actor').slice(0,10),events.length)}</section><section class="poc-panel"><h4>Laatste afwijkingen</h4>${errors.length?errors.slice(0,8).map(e=>`<article class="poc-mini"><div>${statusBadge(e)}<b>${esc(e.title||e.rawType)}</b></div><small>${esc(fmtTime(e.occurredAt))} · ${esc(e.layer||'—')}</small></article>`).join(''):empty('Geen afwijkingen binnen deze filters.')}</section></div>
  <section class="poc-panel"><div class="poc-panelhead"><h4>Dagelijkse activiteit</h4><span>${s.events} events · ${s.sources} bronnen · ${s.layers} lagen</span></div>${timeline(events.slice(0,80))}</section>`;
}

/** Only the admin-approved summary of the ORIGINAL ONE BRAIN observed-state record.
 * Server drops raw evidence, fingerprints, customer and tenant data.
 */
function portalUxProofCard(proof,releaseEvidence){
 const source=proof?.status==='READBACK_COMPLETE';
 const published=releaseEvidence?.providerIdentity?.netlifyPublishedSha||'';
 const sourceMatches=source && published && proof.productionSha===published;
 // A historical UX test does not prove that the NEW admin status card was
 // rendered by an authenticated administrator. The registered state explicitly
 // distinguishes source deployment from outstanding protected UI readback.
 const adminReadbackDue=proof.release==='SOURCE_DEPLOYED_AUTHENTICATED_ADMIN_READBACK_DUE';
 const releaseMatches=sourceMatches && !adminReadbackDue &&
   proof.release==='LIVE_SOURCE_AND_BROWSER_PROVEN'&&proof.browser==='PASS_15_SKIPPED_1';
 const status=sourceMatches&&adminReadbackDue?'SOURCE_DEPLOYED_AUTHENTICATED_ADMIN_READBACK_DUE':
   releaseMatches?'LIVE_SOURCE_AND_BROWSER_VERIFIED':source?'PRODUCTION_SOURCE_RECHECK_DUE':'UNVERIFIED';
 const readiness=source?proof.acceptance||{}:{};
 const checks=[
  ['WCAG 2.2 AA onafhankelijk',readiness.wcag],
  ['Ondernemerstaken en SUS',readiness.usability],
  ['Twee echte klanttenants',readiness.tenants],
  ['Internationale ontwerpbeoordeling',readiness.award]
 ];
 const label=value=>value==='VERIFIED'?'Onafhankelijk geverifieerd':
   value==='ASSESSED'?'Beoordeeld':value==='NOT_ASSESSED'?'Niet beoordeeld':'Bewijs ontbreekt';
 const indicators=checks.map(([name,value])=>'<article class="poc-component"><b>'+esc(name)+'</b>'+
  '<span class="poc-badge '+(value==='VERIFIED'||value==='ASSESSED'?'good':'warn')+'">'+esc(label(value))+'</span></article>').join('');
 return '<section class="poc-panel" data-portal-ux-proof data-evidence-status="'+esc(status)+'">'+
  '<div class="poc-panelhead"><h4>Ondernemersportaal · gebruikskwaliteit</h4>'+
  '<span class="poc-badge '+(releaseMatches?'good':'warn')+'">'+
  esc(releaseMatches?'Technische UX-release met eerdere browsercontrole bevestigd':
    sourceMatches&&adminReadbackDue?'Productiebron bevestigd · beveiligde beheercontrole open':'Broncontrole of bewijs open')+'</span></div>'+
  '<p class="poc-note">Dit is de samenvatting van de bestaande ONE BRAIN-productiewaarneming, alleen zichtbaar na beheerdersautorisatie. Een goedgekeurde release bewijst geen toegankelijkheid, gebruiksgemak of ondernemersresultaat.</p>'+
  '<p class="poc-note">Publicatiebron: '+esc(source?proof.productionSha.slice(0,12):'onbekend')+
  ' · bronwaarneming: '+esc(source?fmtTime(proof.observedAt):'niet beschikbaar')+
  ' · geldig tot: '+esc(source?fmtTime(proof.validUntil):'niet vastgesteld')+
  '. Beveiligingsherstel: '+esc(source?proof.securityDiagnostic:'onbekend')+'.</p>'+
  '<div class="poc-grid2">'+indicators+'</div>'+
  '<p class="poc-note">Alleen een actuele bronvergelijking met de echte gepubliceerde SHA kan de technische release bevestigen. Bewijs voor WCAG, 8+ ondernemerstrajecten, twee-tenanttoegang en prestaties wordt afzonderlijk onderzocht.</p>'+
  '<a href="https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4547" target="_blank" rel="noopener noreferrer">Ontwerpdoelen, incidenten en onafhankelijk bewijs</a></section>';
}

function systemMapView(systemMap,events,observability={}){
  if(!systemMap)return empty('De canonieke System Map ontbreekt in de beveiligde runtimeprojectie.');
  const snapshot=systemMap.providerSnapshot||{};
  const inventories=systemMap.inventories||{};
  const liveSupabase=systemMap.supabaseInventory||{};
  const supabaseCatalog=liveSupabase.inventory||{};
  const liveTables=arr(supabaseCatalog.tables),liveViews=arr(supabaseCatalog.views),liveDbFunctions=arr(supabaseCatalog.functions),liveCron=arr(supabaseCatalog.active_cron_jobs);
  const runtimeActors=unique(events.map(e=>e.actor).filter(Boolean));
  const failureCoverage=systemMap.failureCoverage||{};
  const failureTotals=failureCoverage.status==='READBACK_COMPLETE'?failureCoverage.totals:null;
  const siteRecovery=failureCoverage.websiteRecovery||{};
  const siteVerified=siteRecovery.status==='READBACK_COMPLETE';
  const siteStates=[
    ['Checkout · browser en betaling','checkout',{SOFTWARE_LIVE_VERIFIED:'Technische checkout live en onafhankelijk getest; een betaalde klant is hiermee niet aangetoond.',RECOVERY_EVIDENCE_PENDING:'Technisch herstel niet onafhankelijk bevestigd.'}],
    ['SEO · ongewijzigde inhoud','seoDate',{SOURCE_AND_NATURAL_VERIFIED:'Bronfix live; ook volgende natuurlijke run aangetoond.',SOURCE_LIVE_NATURAL_PENDING:'Bronfix live; volgende natuurlijke run nog niet bewezen.',RECOVERY_EVIDENCE_PENDING:'Bronherstel niet onafhankelijk bevestigd.'}],
    ['SEO · automatische goedkeuring','prHandoff',{NATURAL_HANDOFF_VERIFIED:'Oorspronkelijke PR-overdracht bij echte wijziging bewezen.',OPEN_AUTHORIZATION:'GitHub Actions kan nog niet autonoom een PR openen; originele bevoegde route en herhalingsbewijs noodzakelijk.'}]
  ];
  const siteStateStatus=key=>siteVerified?String(siteRecovery[key]||'UNVERIFIED'):'UNVERIFIED';
  const siteStateRows=siteStates.map(([label,key,words])=>{
    const status=siteStateStatus(key),good=status==='SOFTWARE_LIVE_VERIFIED'||status==='SOURCE_AND_NATURAL_VERIFIED'||status==='NATURAL_HANDOFF_VERIFIED';
    return `<article class="poc-component" data-original-site-incident="${esc(key)}" data-evidence-status="${esc(status)}"><b>${esc(label)}</b><span class="poc-badge ${good?'good':'warn'}">${esc(status)}</span><p class="poc-note">${esc(words[status]||'Onafhankelijke actuele broncontrole ontbreekt; niet als groen weergeven.')}</p></article>`;
  }).join('');
  const siteAllGreen=siteVerified&&siteStateStatus('checkout')==='SOFTWARE_LIVE_VERIFIED'
    &&siteStateStatus('seoDate')==='SOURCE_AND_NATURAL_VERIFIED'
    &&siteStateStatus('prHandoff')==='NATURAL_HANDOFF_VERIFIED';

  const failureMetric=key=>failureTotals&&Number.isSafeInteger(failureTotals[key])?String(failureTotals[key]):'—';
  const predictiveProof=failureCoverage.predictiveRecovery||{};
  const predictiveCode=String(predictiveProof.status||'UNVERIFIED');
  const predictiveText={
    TECHNICAL_RUNTIME_PROVEN_NATURAL_PENDING:'Technisch herstel in Supabase bewezen. Volgende natuurlijke agentrun en daadwerkelijke zakelijke uitkomst nog niet bewezen.',
    NATURAL_RUNTIME_PROVEN_OUTCOME_PENDING:'Natuurlijke runtime bewezen; daadwerkelijke forecast-uitkomst nog niet bewezen.',
    OUTCOME_EVIDENCE_PROVEN:'Forecast-uitkomst met afzonderlijk bewijs vastgelegd; dit bewijst geen algemene omzet- of publicatiedoelen.',
    RECOVERY_EVIDENCE_PENDING:'Herstel bestaat als incident, maar ontbrekend productie- of runtimebewijs verhindert groen.',
    UNVERIFIED:'Geen volledige onafhankelijke incidentreadback. Niet als opgelost weergeven.'
  }[predictiveCode]||'Herstelstatus onbekend; geen succesclaim zonder bronreadback.';

  const commercialIntake=observability.commercialIntakeProof||{};
  const commercialSourceLive=commercialIntake.status==='SOURCE_LIVE_CUSTOMER_OUTCOME_PENDING'&&commercialIntake.sourceLive===true;
  const commercialStatus=commercialSourceLive?'BRONCORRECTIE LIVE · KLANTRESULTAAT OPEN':'BRONBEWIJS ONBEKEND';
  const agentCoverage=observability.agentCycleCoverage||{};
  const agentTotals=agentCoverage.status==='READBACK_COMPLETE'?agentCoverage.totals:null;
  const agentMetric=key=>agentTotals&&Number.isSafeInteger(agentTotals[key])?String(agentTotals[key]):'—';
  const publication=observability.publicationEvidence||{};
  const personalSourceSupply=observability.personalSourceSupply||{};
  const publicationComplete=publication.status==='REGISTRY_READBACK_COMPLETE';
  const publicationRows=publicationComplete?arr(publication.channels):[];
  const publicationLabels={linkedin_company:'LinkedIn bedrijf',linkedin_personal:'LinkedIn persoonlijk',instagram:'Instagram',blog:'Blog'};
  const publicationRecoveryText=code=>{
    if(code==='LINKEDIN_PERSONAL_PROVIDER_CREATED_READBACK_FORBIDDEN_NO_REPOST')
      return 'Bericht aangemaakt; LinkedIn weigert de onafhankelijke uitleescontrole (403). Nooit opnieuw publiceren; alleen bestaand bericht verifiëren.';
    if(code==='PERSONAL_SOURCE_FACT_UNVERIFIED_VALIDATE_BEFORE_DRAFT')
      return 'Persoonlijke bron nog niet geverifieerd. Controleer concreet feit, herkomst, datum en nieuw verhaal vóór de bestaande goedkeurings- en publicatiestap; niet forceren of dubbel posten.';
    if(code==='NEW_FACT_VERIFIED_DISTINCT_STORY_REQUIRED')
      return 'Bestaande verhaal-familie is al gebruikt. De originele contentagent moet een aantoonbaar ander feit met nieuwe bron en oorzaak/gevolg kiezen en opnieuw redactioneel, op identiteit en duplicaten toetsen. Geen oude tekst herschrijven of opnieuw plaatsen.';
    if(code==='FRESH_INDEPENDENT_PERSONAL_SOURCE_REQUIRED')
      return 'Nieuwe onafhankelijke bron ontbreekt of alle bekende gebeurtenissen zijn al gebruikt. De bestaande bronradar verzamelt op een volgende natuurlijke run andere gedateerde feiten; zonder bewijs blijft LinkedIn persoonlijk geblokkeerd, de overige kanalen lopen door.';
    if(code==='NEW_FACT_VERIFIED_DISTINCT_STORY_REQUIRED')
      return 'Dubbel verhaal afgekeurd. Laat de bestaande bronagent een aantoonbaar ander, gedateerd bronfeit met nieuwe gebeurtenis en eigen invalshoek controleren; herschrijven of opnieuw plaatsen van dezelfde verhaalfamilie is verboden. Laat de oorspronkelijke duplicaat- en publicatiepoorten opnieuw beslissen.';
    if(code==='FRESH_INDEPENDENT_PERSONAL_SOURCE_REQUIRED')
      return 'Geen voldoende nieuwe persoonlijke bron. Laat de bestaande bronradar een actuele onafhankelijke bron zoeken en factchecken vóór het maken van een nieuw concept. Geen verzonnen ervaringen of hergebruik van afgekeurde teksten.';
    if(code==='MIRA_REJECTED_REQUIRES_NEW_APPROVED_MEDIA')
      return 'Mira-beeld afgekeurd: verifieer herkenbare identiteit, mediaoverdracht en de geldende gezichtsdrempel in de bestaande producer; nooit een afgekeurde video publiceren.';
    if(code==='MEDIA_IDENTITY_AND_PROVIDER_EVIDENCE_PENDING'||code==='CANONICAL_MEDIA_ASSET_REQUIRED')
      return 'Instagram nog niet bewezen: controleer originele media, identiteit, overdracht en daarna provider-ID plus onafhankelijke readback. Geen publicatie zonder goedgekeurd beeld.';
    if(code==='PROTECTED_PUBLICATION_AND_PUBLIC_URL_READBACK')
      return 'Blog nog niet live bewezen: voer de bestaande beschermde websitepublicatie uit en controleer daarna de echte publieke artikel-URL. GENERATED of goedgekeurd is geen productiepublicatie.';
    if(code==='LINKEDIN_PERSONAL_CANONICAL_OAUTH_CONSENT_REQUIRED')
      return 'LinkedIn-eigenaarstoestemming vereist via de oorspronkelijke beveiligde OAuth-route. Niet omzeilen, geen alternatieve publisher en geen duplicaatpost.';
    return code;
  };

  const sourceCards=arr(systemMap.sources).map(source=>`<article class="psm-source"><b>${esc(source.label)}</b><p>${esc(source.role)}</p><span>${source.authority?'Authority':'Surface/provider'}</span></article>`).join('');
  const layers=arr(systemMap.intelligenceLayers).map((layer,index)=>`<article class="psm-layer"><span>${String(index+1).padStart(2,'0')}</span><div><b>${esc(layer.label)}</b><p>${esc(layer.purpose)}</p></div></article>`).join('');
  const flows=arr(systemMap.flow).map(edge=>`<div class="psm-edge"><b>${esc(edge.from)}</b><span>→</span><b>${esc(edge.to)}</b><small>${esc(edge.label)}</small></div>`).join('');
  const inventory=(title,items)=>`<details class="psm-inventory"><summary><b>${esc(title)}</b><span>${arr(items).length}</span></summary><div>${arr(items).map(item=>`<code>${esc(item)}</code>`).join('')}</div></details>`;
  const contract=systemMap.agentRegistrationContract||{};
  return `<section class="psm-hero"><div><span>Levende architectuur · ${esc(systemMap.version)}</span><h4>Zo werkt heel Powerhouse met elkaar</h4><p>Het Brein bewaart en verbindt bedrijfscontext, bronnen en geleerde lessen. Powerhouse gebruikt die context om signalen te beoordelen, acties te kiezen en resultaten te volgen. Heartbeat laat de bestaande taken op hun eigen ritme uitvoeren en controleert hun uitkomst. Het portaal toont de beschikbare gegevens en bewijsstatus; GitHub levert de code, Supabase verwerkt en bewaart, Netlify ontsluit en Notion documenteert. Een geplande taak of opgeslagen keuze bewijst nog geen uitgevoerde actie.</p></div><small>Broninventaris gecontroleerd: ${esc(fmtTime(systemMap.observedAt))}</small></section>
  <p class="poc-note">De uitleg en broninventaris volgen dezelfde gecontroleerde release als dit portaal. Dit registreert wat is gebouwd; live werking vereist afzonderlijk runtime- en resultaatbewijs. Broncontrole: ${esc(systemMap.explanationInventory?.contentHash?.slice(0,12)||'nog geen controlebewijs')}. Supabase-catalogus waargenomen: ${esc(fmtTime(liveSupabase.generatedAt))}.</p>
  <div class="poc-kpis psm-kpis">
    ${kpi('Supabase tabellen',liveSupabase.status==='LIVE'?liveTables.length:'—',liveSupabase.status==='LIVE'?'live catalogus':'providerreadback ontbreekt')}
    ${kpi('Supabase views',liveSupabase.status==='LIVE'?liveViews.length:'—',liveSupabase.status==='LIVE'?'live catalogus':'providerreadback ontbreekt')}
    ${kpi('DB functions',liveSupabase.status==='LIVE'?liveDbFunctions.length:'—',liveSupabase.status==='LIVE'?'live catalogus':'providerreadback ontbreekt')}
    ${kpi('Actieve cron-jobs',liveSupabase.status==='LIVE'?liveCron.length:'—',liveSupabase.status==='LIVE'?'live catalogus':'providerreadback ontbreekt')}
    ${kpi('Workflowbronbestanden',arr(inventories.githubWorkflows).length,'bronregistratie; geen uitvoeringsbewijs')}
    ${kpi('Netlify bronmodules',arr(inventories.netlifyFunctions).length,'inclusief helpers; geen deploybewijs')}
  </div>
  ${portalUxProofCard(systemMap.portalUxReleaseProof||{},observability.releaseEvidence)}
  <section class="poc-panel" data-original-site-recovery data-evidence-status="${esc(siteVerified?'READBACK_COMPLETE':'UNVERIFIED')}">
    <div class="poc-panelhead"><h4>Website &amp; SEO · bewijs en herstel</h4><span class="poc-badge ${siteAllGreen?'good':'warn'}">${siteAllGreen?'Alle controles bewezen':'Herstelpunten open of onzeker'}</span></div>
    <p class="poc-note">Alleen gecontroleerde incidentstatussen uit het bestaande Supabase ONE BRAIN-register voor beheerders. Een live technische release is geen bewijs van een automatische volgende uitvoering of nieuwe omzet.</p>
    ${siteStateRows}
    <p class="poc-note"><a href="https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4439" target="_blank" rel="noopener noreferrer">Oorspronkelijke incidentlijn en bewijs</a>. Deze kaart voert zelf geen publicaties, betalingen of nieuwe agents uit.</p>
  </section>
  <section class="poc-panel" data-brain-failure-coverage data-evidence-status="${esc(failureCoverage.status||'UNAVAILABLE')}">
    <div class="poc-panelhead"><h4>Fouten, oorzaken en preventie · ONE BRAIN</h4><span class="poc-badge ${failureTotals?'warn':'bad'}">${failureTotals?'Open kwaliteitspunten':'UNVERIFIED'}</span></div>
    <p class="poc-note">Alleen aantallen uit het bestaande Supabase-foutregister. Geen klantgegevens of ruwe incidentteksten. Ontbrekende readback blijft onbekend, nooit nul.</p>
    <div class="poc-kpis compact">
      ${kpi('Foutpatronen',failureMetric('patterns'),'vastgelegd, niet noodzakelijk opgelost')}
      ${kpi('Nog geobserveerd',failureMetric('observed'),'geen bewezen herstel')}
      ${kpi('Oorzaak ontbreekt',failureMetric('observedMissingCause'),'onderzoek blijft open')}
      ${kpi('Regressietest ontbreekt',failureMetric('observedMissingRegression'),'preventie niet bewezen')}
      ${kpi('Preventieregel ontbreekt',failureMetric('observedMissingPrevention'),'learning nog open')}
    </div>
    <p class="poc-note" data-predictive-source-proof data-evidence-status="${esc(predictiveCode)}"><b>Voorspellingsagent · publieke bronselectie:</b> ${esc(predictiveText)} Status uit het bestaande ONE BRAIN-foutregister; de portaalweergave voert geen predictie- of publicatieactie uit.</p>
    <p class="poc-note">Bronwaarneming: ${esc(fmtTime(failureCoverage.sourceLatestAt))}. Register gecontroleerd: ${esc(fmtTime(failureCoverage.observedAt))}. Zie <a href="https://app.notion.com/p/3c35856bf3cf4b89b838c6642d8f2fab" target="_blank" rel="noopener noreferrer">het bestaande incidentregister</a>. Dit overzicht sluit geen incident automatisch.</p>
  </section>
  <section class="poc-panel" data-commercial-intake-proof data-evidence-status="${esc(commercialIntake.status||'UNVERIFIED')}">
    <div class="poc-panelhead"><h4>Echte leads, offertes en betalingen · bronbewijs</h4><span class="poc-badge ${commercialSourceLive?'warn':'bad'}">${esc(commercialStatus)}</span></div>
    <p class="poc-note">De bestaande ONE BRAIN-bronregel onderscheidt een ingevulde scan, geverifieerde bedrijfsidentiteit, offerteakkoord en daadwerkelijk betaalde order. Dit is een beveiligde statuskaart; zij voert geen claim, betaling, klantmutatie of commerciële verzending uit.</p>
    <div class="poc-kpis compact">
      ${kpi('Scan → geverifieerde klant',commercialSourceLive?'Bronherstel live':'—',commercialSourceLive?'Nieuwe echte claim nog afzonderlijk aantonen':'Geen onafhankelijk productiebewijs')}
      ${kpi('Offerte ≠ betaling',commercialSourceLive?'Afgedwongen':'—',commercialSourceLive?'Ondertekend is voorstel; omzet uitsluitend na betaalbewijs':'Status onbekend')}
      ${kpi('Nieuwe echte klantclaim',commercialSourceLive?(commercialIntake.authorizedClaimProven===true?'Geregistreerd':'Niet bewezen'):'—','Alleen geautoriseerde tenantcontext')}
      ${kpi('Betaalde order',commercialIntake.paymentProven===true?'Afzonderlijk bewijs aanwezig':'Niet bewezen','Geen omzetclaim op basis van ondertekening')}
    </div>
    <p class="poc-note">Bron: ${esc(commercialIntake.source||'oorspronkelijke ONE BRAIN-readback ontbreekt')}. Uitgelezen: ${esc(fmtTime(commercialIntake.observedAt))}. Status ${esc(commercialIntake.status||'UNVERIFIED')}. Dit bevestigt geen nieuwe omzet, causale ROI, volgende natuurlijke run of definitieve preventie. <a href="https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198" target="_blank" rel="noopener noreferrer">Oorspronkelijk commercieel incident #4198</a> blijft leidend.</p>
  </section>
  <section class="poc-panel" data-agent-cycle-coverage data-evidence-status="${esc(agentCoverage.status||'UNAVAILABLE')}">
    <div class="poc-panelhead"><h4>Besluitcyclus-events · echte herkomst en agentmeetdekking (24 uur)</h4><span class="poc-badge ${agentTotals&&agentTotals.events>0&&agentTotals.allFour===agentTotals.events?'good':'warn'}">${agentTotals?'Meetdekking, geen resultaatbewijs':'UNKNOWN · bron niet compleet'}</span></div>
    <p class="poc-note">SQL-materialisaties van verkoopacties en kanaalbesluiten zijn géén afzonderlijke autonome agenthandelingen. Alleen expliciete agent-ID, skillversie en echte voor-/nameting tellen als attributiebewijs. Ontbrekende brondata blijft UNKNOWN, nooit nul.</p>
    <div class="poc-kpis compact">
      ${kpi('Cycle-events',agentMetric('events'),'volledig 24u-venster, alleen bij bronreadback')}
      ${kpi('SQL-verkoopactie-events',agentMetric('salesActionEvents'),'origine: sales action/cycle materializer, geen agent-ID')}
      ${kpi('SQL-kanaalbesluit-events',agentMetric('channelDecisionEvents'),'origine: kanaalbesluit, geen autonome actor')}
      ${kpi('Runtime-signaal-events',agentMetric('runtimeSignalEvents'),'origine: bestaand runtime-signaal, niet per se agentactie')}
      ${kpi('Andere events',agentMetric('otherEvents'),'afwijkende expliciet geregistreerde entity_type')}
      ${kpi('Agent-ID aanwezig',agentMetric('agentIds'),'top-level payloadveld')}
      ${kpi('Skillversie aanwezig',agentMetric('skillVersions'),'top-level payloadveld')}
      ${kpi('Voormeting aanwezig',agentMetric('beforeMetrics'),'0 is een geldige gemeten waarde')}
      ${kpi('Nameting aanwezig',agentMetric('afterMetrics'),'nog geen causale outcome')}
      ${kpi('Alle vier velden',agentMetric('allFour'),'geen bewijs van klantwaarde')}
    </div>
    <p class="poc-note">Bron: ${esc(agentCoverage.authority||'onbekend')}. Laatste gebeurtenis: ${esc(fmtTime(agentCoverage.sourceLatestAt))}. Readback: ${esc(fmtTime(agentCoverage.observedAt))}. ${esc(agentCoverage.reason||'')}</p>
  </section>
  <section class="poc-panel" data-publication-evidence data-evidence-status="${esc(publication.status||'UNVERIFIED')}">
    <div class="poc-panelhead"><h4>Publicaties · werkelijk geregistreerde status per kanaal</h4><span class="poc-badge ${publicationComplete?'warn':'bad'}">${publicationComplete?'Bron gecontroleerd · publicatie niet automatisch bewezen':'UNVERIFIED'}</span></div>
    <p class="poc-note">Dag ${esc(publication.date||'onbekend')} · bron ${esc(publication.source||'niet beschikbaar')}. Database-registratie is niet hetzelfde als onafhankelijk providerbewijs. Een bestaand provider-ID mag nooit opnieuw worden gepubliceerd; een ontbrekend mediabestand of duplicaat mag niet worden omzeild.</p>
    <div class="poc-kpis compact">
      ${publicationRows.length?publicationRows.map(row=>kpi(
        publicationLabels[row.channel]||row.channel,
        esc(row.registryStatus),
        (row.providerIdRecorded?'Provider-ID geregistreerd · ':'Geen provider-ID · ')+(row.internalLiveProofRecorded?'intern livebewijs · ':'onafhankelijk livebewijs vereist · ')+publicationRecoveryText(row.recoveryCode)
      )).join(''):kpi('Publicatiebewijs','—',esc(publication.reason||'De canonieke publicatiebron kon niet volledig worden gelezen'))}
    </div>
    <div class="poc-kpis compact">
      ${kpi('LinkedIn persoonlijk · verse bronaanvoer',
        personalSourceSupply.status==='FRESH_ELIGIBLE_SOURCES_PRESENT'?String(personalSourceSupply.freshEligibleSourceCount)+' actuele bronnen':
        personalSourceSupply.status==='SOURCE_SUPPLY_REQUIRED'?'0 geschikte bronnen':'Niet geverifieerd',
        'Bronselectie '+esc(personalSourceSupply.status||personalSourceSupply.reason||'UNVERIFIED')+' · een bron is geen verhaal, post of provider-ID')}
    </div>
    <p class="poc-note">Bronreadback ${esc(fmtTime(publication.observedAt))}. De herstelcode beschrijft de volgende veilige stap, niet een uitgevoerde actie. Bestaande executor, duplicate-gate, media-identiteit en protected release blijven verplicht.</p>
  </section>
  <section class="poc-panel"><div class="poc-panelhead"><h4>Vier authorities + surfaces</h4><span>één Powerhouse, geen parallelle waarheid</span></div><div class="psm-sources">${sourceCards}</div></section>
  <section class="poc-panel"><div class="poc-panelhead"><h4>Intelligentielagen</h4><span>${arr(systemMap.intelligenceLayers).length} gekoppelde lagen</span></div><div class="psm-layers">${layers}</div></section>
  <div class="poc-grid2">
    <section class="poc-panel"><h4>Datastroom & samenhang</h4><div class="psm-flow">${flows}</div></section>
    <section class="poc-panel"><h4>Agents die nu in runtime zichtbaar zijn</h4><div class="psm-actors">${runtimeActors.length?runtimeActors.map(actor=>`<span>${esc(actor)}</span>`).join(''):empty('Nog geen actor-events binnen de geladen runtime-evidence.')}</div><p class="poc-note">Dit is dynamisch: een chat/agent/workflow die canonieke runtime-evidence schrijft, verschijnt hier zonder handmatige pagina-edit.</p></section>
  </div>
  <section class="poc-panel"><div class="poc-panelhead"><h4>Volledige technische inventaris</h4><span>expand/collapse</span></div>
    <div class="psm-inventories">
      ${inventory('GitHub workflows',inventories.githubWorkflows)}
      ${inventory('Netlify functions',inventories.netlifyFunctions)}
      ${inventory('Supabase Edge Functions',inventories.supabaseFunctions)}
      ${liveSupabase.status==='LIVE'?inventory('Supabase tabellen · live',liveTables):''}
      ${liveSupabase.status==='LIVE'?inventory('Supabase views · live',liveViews):''}
      ${liveSupabase.status==='LIVE'?inventory('Supabase databasefuncties · live',liveDbFunctions):''}
      ${liveSupabase.status==='LIVE'?inventory('Supabase cron-jobs · live',liveCron):`<div class="poc-empty">Supabase live inventory: ${esc(liveSupabase.reason||'UNAVAILABLE')}</div>`}
      ${inventory('Powerhouse skills',inventories.skills)}
      ${inventory('Agent fabric modules',inventories.agentFabricModules)}
    </div>
  </section>
  <section class="poc-panel psm-contract"><div><span>Agent update contract</span><h4>Iedere huidige en toekomstige agent moet zichzelf vindbaar maken</h4><p>${esc(contract.rule||'')}</p></div><div class="poc-checks">${arr(contract.onCreateOrChange).map(item=>`<span>${esc(item)}</span>`).join('')}</div><p class="poc-note"><b>Fail-closed:</b> ${esc(contract.failClosed||'')}</p></section>`;
}


async function adminIdentityToken(){
  const identity=globalThis.netlifyIdentity;
  const user=identity?.currentUser?.();
  if(!user)return '';
  try{return await user.jwt?.()||''}catch{return ''}
}

async function composioAdminRequest(fetchImpl=globalThis.fetch,{action='status',apiKey=''}={}){
  const token=await adminIdentityToken();
  if(!token)return {ok:false,error:'UNAUTHENTICATED'};
  const isStatus=action==='status';
  const response=await fetchImpl('/api/powerhouse-composio-config',{
    method:isStatus?'GET':'POST',
    credentials:'same-origin',
    headers:{accept:'application/json','content-type':'application/json',authorization:`Bearer ${token}`},
    ...(isStatus?{}:{body:JSON.stringify(action==='set_api_key'?{action,apiKey}:{action})})
  });
  const data=await response.json().catch(()=>({error:'INVALID_RESPONSE'}));
  return {...data,httpStatus:response.status};
}

function integrationsView(model={}){
  const data=model.data||{};
  const loading=model.loading===true;
  const ready=data.ready===true;
  const keyPresent=data.api_key_present===true;
  const active=Number(data.active_accounts||0);
  const stateLabel=data.state||'ONBEKEND';
  const reason=data.reason||'';
  const link=data.redirect_url||'';
  return `<div class="poc-grid2">
    <section class="poc-panel">
      <div class="poc-panelhead"><h4>Composio · Instagram</h4><span>${ready?'Verbonden':keyPresent?'Key aanwezig':'Key ontbreekt'}</span></div>
      <div class="poc-kpis compact">
        ${kpi('API-key',keyPresent?'Aanwezig':'Ontbreekt','alleen Supabase Vault')}
        ${kpi('Instagram account',active===1?'1 actief':String(active),'exact één vereist')}
        ${kpi('Setup status',stateLabel,reason||'canonieke providerstatus')}
      </div>
      ${model.error?`<p class="poc-note"><b>Fout:</b> ${esc(model.error)}</p>`:''}
      <div class="poc-checks"><span>Netlify Identity admin-only</span><span>Server-to-server service token</span><span>Provider-validatie vóór opslag</span><span>Geen browserstorage</span></div>
      <button type="button" data-composio-refresh ${loading?'disabled':''}>${loading?'Controleren…':'Status vernieuwen'}</button>
    </section>
    <section class="poc-panel">
      <h4>Eenmalige veilige onboarding</h4>
      <p class="poc-note">Kopieer in Composio via Settings → Project Settings → API Keys je project API-key. De waarde wordt uitsluitend over TLS naar de admin-API gestuurd, live gevalideerd en daarna in Supabase Vault opgeslagen. De sleutel wordt niet teruggelezen of in de browser bewaard.</p>
      <form data-composio-key-form autocomplete="off">
        <label>Composio project API-key<input type="password" name="apiKey" autocomplete="new-password" spellcheck="false" required minlength="20" placeholder="Plak API-key"></label>
        <button type="submit" ${loading?'disabled':''}>Valideren en veilig opslaan</button>
      </form>
      <hr>
      <p class="poc-note">Na een geldige key maakt Powerhouse een Composio-hosted Instagram Connect Link. Meta/Instagram OAuth-credentials blijven bij Composio.</p>
      <button type="button" data-composio-link ${loading||!keyPresent||ready?'disabled':''}>Instagram koppelen</button>
      ${link?`<p class="poc-note"><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">OAuth-link opnieuw openen</a></p>`:''}
      ${ready?`<p class="poc-note"><b>Gereed:</b> exact één actieve Instagram-connection is gevalideerd. ${data.resume_attempted?(data.publisher_ok?'Publisher direct hervat.':'Publisher-resume vraagt aandacht.'):(model.polling?'Automatische hervatting wordt gestart.':'Publisher kan hervatten.')}</p>`:''}
    </section>
  </div>`;
}

async function adminRuntimeEvidence(fetchImpl=globalThis.fetch){
  const identity=globalThis.netlifyIdentity;
  const user=identity?.currentUser?.();
  if(!user)return {status:'unauthenticated',runtime:null};
  let token='';
  try{token=await user.jwt?.()||'';}catch{}
  if(!token)return {status:'unauthenticated',runtime:null};
  const response=await fetchImpl('/api/powerhouse-observability',{
    method:'GET',
    credentials:'same-origin',
    headers:{accept:'application/json',authorization:`Bearer ${token}`}
  });
  if(response.status===401)return {status:'unauthenticated',runtime:null};
  if(response.status===403)return {status:'forbidden',runtime:null};
  if(!response.ok)return {status:'error',runtime:null};
  const projection=await response.json();
  let oneLoopAssurance={status:'UNVERIFIED',reason:'CANONICAL_ASSURANCE_READBACK_NOT_AVAILABLE'};
  try {
    const evidence=await fetchImpl('/api/powerhouse-one-loop-assurance',{
      method:'GET',credentials:'same-origin',
      headers:{accept:'application/json',authorization:`Bearer ${token}`}
    });
    if(evidence.ok)oneLoopAssurance=await evidence.json();
    else oneLoopAssurance={status:'UNVERIFIED',reason:'CANONICAL_ASSURANCE_HTTP_'+evidence.status};
  }catch{oneLoopAssurance={status:'UNVERIFIED',reason:'CANONICAL_ASSURANCE_READBACK_FAILED'};}
  const mapped=mapRuntimeProjection(projection);
  return {status:'ready',runtime:{...mapped,
    observability:{...(mapped.observability||{}),oneLoopAssurance},
    systemMap:projection.systemMap||null,experimentChanges:projection.experimentChanges||null}};
}

async function openAdminLogin(){
  const identity=await ensureIdentityWidget();
  if(!identity?.open)throw new Error('IDENTITY_WIDGET_UNAVAILABLE');
  identity.open('login');
}

function accessState(root,status,onLogin){
  const copy=status==='forbidden'
    ?['Geen toegang','Dit onderdeel is alleen beschikbaar voor geautoriseerde Powerhouse-beheerders.']
    :status==='error'
      ?['Beveiligde data niet beschikbaar','De admin-only observability-API kon niet veilig worden gelezen. Er wordt geen fallback naar de gewone klant-API gebruikt.']
      :['Inloggen vereist','Log in met een geautoriseerd beheeraccount om het Powerhouse Control Center te openen.'];
  root.innerHTML=`<section class="poc-panel poc-access"><span>🔒 Powerhouse Control Center</span><h3>${esc(copy[0])}</h3><p>${esc(copy[1])}</p>${status==='unauthenticated'?'<button type="button" class="poc-login">Inloggen</button>':''}</section>`;
  root.querySelector('.poc-login')?.addEventListener('click',async()=>{
    const button=root.querySelector('.poc-login');
    if(button){button.disabled=true;button.textContent='Inloggen openen…';}
    try{await onLogin();}catch{
      if(button){button.disabled=false;button.textContent='Inloggen';}
      const note=document.createElement('p');note.className='poc-note';note.textContent='Inloggen kon niet worden geopend. Vernieuw de pagina en probeer opnieuw.';
      root.querySelector('.poc-access')?.appendChild(note);
    }
  });
}

export { liveView as commandCenterLiveView };
export function mountPowerhouseObservability(container,{fetchImpl=globalThis.fetch}={}){
  const state={period:'week',actor:'all',layer:'all',status:'all',source:'all',q:'',tab:'live',refreshError:'',composio:{loading:false,data:null,error:null,polling:false,resumed:false}};
  const root=document.createElement('section');root.className='poc';container.innerHTML='';container.appendChild(root);
  let securedRuntime=null;
  let destroyed=false;
  let livePollTimer=null;
  let composioPollTimer=null;
  let composioPollCount=0;

  function render(){
    if(!securedRuntime){accessState(root,'unauthenticated',()=>openAdminLogin());return;}
    const obs=securedRuntime.observability||{};
    const all=arr(obs.events);const events=filterEvents(all,state);
    const actors=unique(all.map(e=>e.actor)),layers=unique(all.map(e=>e.layer)),sources=unique(all.map(e=>e.source));
    root.innerHTML=`<header class="poc-head"><div><span>Powerhouse Control Center</span><h3>Alles wat AI, agents, chats en delivery doen</h3><p>Dagelijks inzicht in activiteit, fouten, learnings, skills, systemen, GitHub/delivery en terminal bewijs. Geen runtime-evidence = geen verzonnen status.</p></div><div class="poc-live"><i></i><b>${state.refreshError?'Vernieuwen mislukt':'Beveiligde readback'}</b><small>${esc(obs.updatedAt?fmtTime(obs.updatedAt):'')}</small></div></header>
      <section class="poc-filters">
        <label>Periode<select data-filter="period"><option value="today">Vandaag</option><option value="week">7 dagen</option><option value="month">30 dagen</option><option value="all">Alles</option></select></label>
        <label>Actor<select data-filter="actor"><option value="all">Alle actors</option>${actors.map(v=>`<option>${esc(v)}</option>`).join('')}</select></label>
        <label>Laag<select data-filter="layer"><option value="all">Alle lagen</option>${layers.map(v=>`<option>${esc(v)}</option>`).join('')}</select></label>
        <label>Status<select data-filter="status"><option value="all">Alle statussen</option><option value="bad">Errors/blokkades</option><option value="warn">Aandacht/pending</option><option value="good">Groen/bewezen</option><option value="neutral">Overig</option></select></label>
        <label>Bron<select data-filter="source"><option value="all">Alle bronnen</option>${sources.map(v=>`<option>${esc(v)}</option>`).join('')}</select></label>
        <label class="poc-search">Zoeken<input data-filter="q" value="${esc(state.q)}" placeholder="error, agent, PR, skill, Supabase..."></label>
      </section>
      <nav class="poc-tabs">${TABS.map(([id,label])=>`<button type="button" data-tab="${id}" class="${state.tab===id?'active':''}">${label}</button>`).join('')}</nav>
      <div class="poc-body" data-body></div>`;
    root.querySelector('[data-filter="period"]').value=state.period;
    root.querySelector('[data-filter="actor"]').value=state.actor;
    root.querySelector('[data-filter="layer"]').value=state.layer;
    root.querySelector('[data-filter="status"]').value=state.status;
    root.querySelector('[data-filter="source"]').value=state.source;
    root.querySelectorAll('[data-filter]').forEach(control=>control.addEventListener(control.tagName==='INPUT'?'input':'change',()=>{state[control.dataset.filter]=control.value;render()}));
    root.querySelectorAll('[data-tab]').forEach(btn=>btn.addEventListener('click',()=>{state.tab=btn.dataset.tab;render();if(state.tab==='integrations'&&!state.composio.data&&!state.composio.loading)loadComposio('status')}));
    const body=root.querySelector('[data-body]');
    body.innerHTML=state.tab==='live'?liveView(all,obs,state.refreshError):state.tab==='agent-learning'?agentIntelligenceMarkup({events,runtime:securedRuntime,period:state.period}):state.tab==='experiment-changes'?experimentChangesMarkup(securedRuntime.experimentChanges):state.tab==='system-map'?systemMapView(securedRuntime.systemMap,all,obs):state.tab==='overview'?overview(events,obs):state.tab==='timeline'?timeline(events):state.tab==='errors'?errorView(events):state.tab==='layers'?layerView(events,obs):state.tab==='knowledge'?knowledgeView(events):state.tab==='skills'?skillsView(events):state.tab==='delivery'?deliveryView(events,obs):integrationsView(state.composio);
    if(state.tab==='delivery'){
      const panel=body.querySelector('[data-release-status-panel]');
      const evidence=obs.releaseEvidence;
      const computed=deriveReleaseStatus(evidence||{});
      const expected={github:computed.githubRelease,netlify:computed.netlifyDeployment,production:computed.productionReadback};
      const stages=['github','netlify','production'];
      const stageMatches=stages.every(name=>{
        const el=panel?.querySelector('[data-release-stage="'+name+'"]');
        return Boolean(el&&el.dataset.stageValue===expected[name]&&el.querySelector('strong')?.textContent?.trim());
      });
      const providerReadback=Boolean(evidence?.providerIdentity?.githubHeadSha&&evidence?.providerIdentity?.netlifyPublishedSha&&evidence?.evidenceStatus==='PROVIDER_IDENTITIES_AND_CHECKS_READ');
      const message=panel?.querySelector('[data-release-canary]');
      if(message){
        const complete=providerReadback&&stageMatches;
        message.textContent=complete
          ? 'Canary gecontroleerd: beheerders-API, GitHub/Netlify-bronidentiteiten, drie berekende statussen en dashboardwaarden komen overeen.'
          : 'Canary onvolledig: '+(!providerReadback?'onafhankelijke providergegevens ontbreken of zijn niet bevestigd':'dashboardwaarden komen niet overeen met de statusberekening')+'.';
        message.dataset.canaryResult=complete?'verified':'incomplete';
        message.dataset.canaryStages=stageMatches?'matched':'mismatch';
        message.dataset.canaryProviders=providerReadback?'verified':'missing';
      }
    }
    if(state.tab==='integrations'){
      body.querySelector('[data-composio-refresh]')?.addEventListener('click',()=>loadComposio('status'));
      body.querySelector('[data-composio-link]')?.addEventListener('click',()=>loadComposio('create_link'));
      body.querySelector('[data-composio-key-form]')?.addEventListener('submit',event=>{
        event.preventDefault();
        const input=event.currentTarget.querySelector('input[name="apiKey"]');
        const apiKey=String(input?.value||'').trim();
        if(input)input.value='';
        loadComposio('set_api_key',apiKey);
      });
    }
  }


  function stopComposioPolling(){
    if(composioPollTimer){clearTimeout(composioPollTimer);composioPollTimer=null;}
    state.composio={...state.composio,polling:false};
  }

  function scheduleComposioPoll(){
    if(destroyed||state.composio.resumed||composioPollCount>=60){stopComposioPolling();return;}
    state.composio={...state.composio,polling:true};
    composioPollTimer=setTimeout(async()=>{
      composioPollCount+=1;
      const result=await composioAdminRequest(fetchImpl,{action:'status'});
      if(destroyed)return;
      if(result?.ok!==false&&result?.ready===true){
        stopComposioPolling();
        const resumed=await composioAdminRequest(fetchImpl,{action:'resume'});
        if(destroyed)return;
        state.composio={loading:false,data:resumed,error:resumed?.ok===false?(resumed.error||resumed.detail||'COMPOSIO_RESUME_FAILED'):null,polling:false,resumed:resumed?.ok!==false};
        render();
        return;
      }
      state.composio={...state.composio,loading:false,data:result?.ok===false?state.composio.data:result,error:result?.ok===false?(result.error||null):null,polling:true};
      render();
      scheduleComposioPoll();
    },5000);
  }

  async function loadComposio(action='status',apiKey=''){
    state.composio={...state.composio,loading:true,error:null};
    render();
    const result=await composioAdminRequest(fetchImpl,{action,apiKey});
    if(destroyed)return;
    if(result?.ok===false){
      state.composio={loading:false,data:state.composio.data,error:result.error||result.detail||'COMPOSIO_CONFIG_FAILED'};
      render();
      return;
    }
    state.composio={loading:false,data:result,error:null};
    render();
    if(action==='create_link'&&result.redirect_url){
      globalThis.open?.(result.redirect_url,'_blank','noopener,noreferrer');
      stopComposioPolling();
      composioPollCount=0;
      state.composio={...state.composio,polling:true,resumed:false};
      render();
      scheduleComposioPoll();
    }
  }

  async function refresh({quiet=false}={}){
    if(!quiet)root.innerHTML='<div class="poc-empty">Beveiligde Powerhouse-data laden…</div>';
    let result;
    try{result=await adminRuntimeEvidence(fetchImpl);}catch{result={status:'error',runtime:null};}
    if(destroyed)return;
    if(result.status==='unauthenticated'||result.status==='forbidden'){
      securedRuntime=null;state.refreshError=result.status;accessState(root,result.status,()=>openAdminLogin());return;
    }
    if(result.status!=='ready'){
      state.refreshError='OBSERVABILITY_READBACK_FAILED';
      if(securedRuntime)render();else accessState(root,'error',()=>openAdminLogin());
      return;
    }
    state.refreshError='';
    securedRuntime=result.runtime;render();
  }

  const onAuth=()=>refresh();
  globalThis.netlifyIdentity?.on?.('login',onAuth);
  globalThis.netlifyIdentity?.on?.('logout',onAuth);
  refresh();
  // Read-only bounded polling: no chat session required, no mutation or retry storm.
  livePollTimer=setInterval(()=>{if(!root.isConnected){clearInterval(livePollTimer);livePollTimer=null;return;}if(document.visibilityState==='hidden'||!root.closest('#portalView')?.classList.contains('open'))return;refresh({quiet:true});},30000);
  return {render:refresh,destroy:()=>{destroyed=true;if(livePollTimer!==null)clearInterval(livePollTimer);stopComposioPolling();globalThis.netlifyIdentity?.off?.('login',onAuth);globalThis.netlifyIdentity?.off?.('logout',onAuth);}};
}
