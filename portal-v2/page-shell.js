import { findPage, listPortalGroups } from './page-registry.js';
import { DESKTOP_NAV_GROUPS } from './navigation-model.js';
import { nativePageContent } from './native-pages.js';
import { pageVisual } from './page-visuals.js';
import { mountAskPortal } from './ask-portal.js';
import { mountOwnerOperatingSystem } from './owner-operating-system.js';
import { mountChangeWizard } from './modules/change-wizard.js';
import { loadRuntimeEvidence } from './runtime-evidence.js';
import { renderCsrdImpact, impactSnapshotFromPortalState, withSovereigntyChangeReview } from './csrd-impact.js';
import { renderStrategyDna } from './strategy-dna.js';
import { mountConnectorWizard } from '../assets/js/koppelingen/view.js';
import { mountConnectedDataSources } from './connected-data-sources.js';
import { mountAwardSourceNavigator } from './red-dot-source-navigator.js';
import { getCapabilityContract } from './capability-contracts.js';
import { mountWorkspace } from './workspace-shell.js';
import { mountCompanyInput, renderProfileAnalysis } from './modules/company-input.js';
import { mountDeliveryWorkspace } from './modules/delivery-workspace.js';
import { mountFunctionalWorkspace, listFunctionalSuitePages } from './modules/functional-suite.js';
import { mountAiCapabilityWorkspace } from './modules/ai-capability-workspace.js';
import { mountExecutionLadderWorkspace } from './modules/execution-ladder-workspace.js';
import { mountRoadmapWorkspace } from './modules/roadmap-workspace.js';
import { mountEntrepreneurIntelligence } from './modules/entrepreneur-intelligence.js';
import { mountLegacyExternalPlacements } from './modules/legacy-external-placements.js';
import { mountPowerhouseObservability } from './modules/powerhouse-observability.js';
import { mountOtherData } from './modules/andere-data.js';
import { mountCustomerAgentActivity } from './modules/customer-agent-activity.js';
import { mountTrustedAdvisorAssurance } from './trusted-advisor-assurance.js';
import { mountBusinessContextWorkspace } from './modules/business-context-workspace.js';
import { mountContextualForesight } from './foresight-context-ui.js';
import {mountWinstnavigator} from './winstnavigator.js';
import { mountNeedDiscovery } from './modules/need-discovery.js';
import { mountSecurityTrustWorkspace, disposeSecurityTrustWorkspace } from './modules/security-trust-workspace.js';
import { mountAiModelChoice } from './modules/ai-model-choice.js';
import { mountKwartaalrapporten } from './modules/kwartaalrapporten.js';
import {mountVerifiedConnectorData} from './verified-connector-data.js';
import { renderImportedDataOnPage } from './imported-data-pages.js';

const COPY = {
  overzicht:['Overzicht','De centrale cockpit met gezondheid, voortgang, kansen, risico’s, acties en impact.'],
  ondernemerscockpit:['Mijn bedrijfsbesturing','Jouw bedrijf, kansen, acties, adviseur en instellingen in één omgeving — met bronbewijs en heldere bevoegdheden.'],
  profiel:['Profiel per onderdeel','Bekijk de actuele stand per bedrijfsdomein, inclusief onderbouwing, risico’s en aanbevolen vervolgstappen.'],
  'sales-intelligence':['Sales Intelligence & behoefte','Zie wat de klant aantoonbaar wil bereiken, welk probleem en effect zijn bevestigd, welke vraag nu volgt en wanneer een aanbod past.'],
  kwartaalrapporten:['Kwartaalrapporten','Elk kwartaal een nieuw onderzoeksrapport over AI in het mkb, met data en bronnen. Alle edities blijven beschikbaar.'],
  'ai-modelkeuze':['Kies jouw AI-modellen','Vergelijk modellen, bekijk de peildata van de leveranciersgegevens en leg je voorkeur vast. Activering vraagt een aparte controle.'],
  'data-ai':['Data en AI','Breng bronnen, datakwaliteit, AI-kansen en uitvoerbare verbeteringen samen.'],
  'trust-center':['Security Trust Center','Bekijk aantoonbaar hoe data, toegang, leveranciers, securitycontrols en relevante normen zijn ingericht.'],
  'data-ai-passport':['Data & AI Sovereignty','Bekijk per leverancier waar gegevens worden opgeslagen en verwerkt. Vergelijk je voorkeur met de geregistreerde routes en de aansluitstatus.'],
  'ai-scan':['AI-scan: kansenkaart','Prioriteer AI-kansen op waarde, haalbaarheid, risico en benodigde data.'],
  kansenkaart:['Kansenkaart','Eén overzicht van commerciële, operationele en digitale verbeterkansen.'],
  'csrd-impact':['CSRD & Impact','Van CO₂, water en circulariteit tot social, governance, readiness, acties en auditbewijs in één klantwaardige impactcockpit.'],
  'gegevens-invullen':['Je gegevens invullen','Vul aan wat nog ontbreekt en zie meteen wat dat verandert in je scores, risico’s en advies.'],
  'ingevulde-gegevens':['Wat je hebt ingevuld','Controleer alle vastgelegde bedrijfsgegevens, bron, eigenaar, actualiteit en volledigheid.'],
  businesscase:['Businesscase','Vertaal verbeterkansen naar investering, baten, tijdwinst, risico en terugverdientijd.'],
  'cijfers-maatstaven':['Cijfers en maatstaven','Vergelijk KPI’s, benchmarks en trends en maak afwijkingen direct bespreekbaar.'],
  'waarde-financiering':['Waarde en financiering','Maak financiële waarde, scenario’s, investeringsruimte en financieringsimpact zichtbaar.'],
  mensen:['Mensen','Breng rollen, capaciteit, expertise, afhankelijkheden en kennisrisico’s in kaart.'],
  'branche-markt':['Branche en markt','Vergelijk de organisatie met marktontwikkelingen, concurrentie en relevante benchmarks.'],
  onderzoek:['Onderzoek','Bundel analyses, hypotheses, bevindingen, bronnen en conclusies in één traceerbaar overzicht.'],
  ondernemersdata:['Actueel & externe data','Zie wat er buiten je bedrijf verandert: wetgeving, markt, technologie, cyber, economie, keten, mensen, energie, kapitaal en meer.'],
  omgevingsradar:['Omgevingsradar','Zie wat er buiten je bedrijf verandert, wat dat voor jou betekent en wat je kunt doen.'],
  'wet-regelgeving':['Wet- & regelgeving','Volg wettelijke verplichtingen, toepasselijkheid, mijlpalen, deadlines, bron en laatste controle.'],
  'arbeidsmarkt-personeel':['Arbeidsmarkt & personeel','Volg UWV-, CBS- en andere arbeidsmarktsignalen die personeelsplanning, schaarste, verzuim en lonen kunnen raken.'],
  'subsidies-regelingen':['Subsidies & regelingen','Volg RVO-regelingen, subsidies en relevante ondernemersregelingen vanuit de bron.'],
  'economie-branche-actueel':['Economie & branche','Volg CBS-, DNB-, Eurostat- en branchesignalen voor planning, benchmark en besluitvorming.'],
  'ai-technologie-actueel':['AI & technologie','Volg veranderingen rond AI, data, cyber, digitalisering en technologie die kansen of verplichtingen kunnen creëren.'],
  deadlines:['Deadlines','Zie komende wettelijke mijlpalen en externe signalen met een concrete datum in één tijdlijn.'],
  bronnenbibliotheek:['Bronnenbibliotheek','Doorzoek en controleer de externe publicaties waarop analyses en signalen zijn gebaseerd.'],
  'compliance-governance':['Compliance, security en governance','Bekijk per onderwerp welke eisen mogelijk gelden, welk bewijs er is en wie een open risico moet beoordelen.'],
  'compliance-command-center':['Compliance Command Center','Controleer welke beoordelingen nog openstaan en waar bewijs ontbreekt voordat je een conclusie over naleving trekt.'],
  'ai-capabilities':['AI-capabilities','Bekijk wat AI kan doen en controleer per toepassing of je organisatie die al gebruikt.'],
  'strategy-dna':['Strategy DNA','Leg ambitie, klantbelofte, strategische keuzes, capabilities, bewijs en uitvoeringsritme vast en vertaal dit direct naar uitvoering.'],
  strategiemodellen:['Strategiemodellen','Kies een model, vul het in en maak er acties van.'],
  modellen:['Alle modellen','Werk met alle relevante analyse- en beslismodellen zonder het portaal te verlaten.'],
  canvassen:['Canvassen','Leg strategie, organisatie, klantwaarde en uitvoering vast in interactieve canvassen.'],
  eindconclusie:['De eindconclusie','Vat bewijs, analyses, risico’s, kansen en prioriteiten samen tot één bestuurlijke conclusie.'],
  'due-diligence':['Due diligence','Onderzoek organisatie, data, processen, technologie, risico’s en verbeterpotentieel vanuit één dossier.'],
  exit:['Exit','Maak overdraagbaarheid, afhankelijkheden, risico’s, waardedrijvers en exit-readiness zichtbaar.'],
  'strategie-naar-maandagochtend':['Van strategie naar maandagochtend','Maak van je strategie concrete acties voor deze week.'],
  'actueel-houden':['Actueel houden','Laat zien welke informatie veroudert, wie eigenaar is en welke update nodig is.'],
  wijzigingen:['Wijzigingen','Volg wat veranderde, welk onderdeel geraakt wordt en welke opvolging nodig is.'],
  advies:['Advies','Zet analyse om in geprioriteerd, uitlegbaar en uitvoerbaar advies met eigenaar en bewijs.'],
  offerte:['Offerte','Vertaal scope en gewenste uitkomst naar een concrete aanpak en voorstel.'],
  roadmap:['Roadmap','Plan initiatieven, afhankelijkheden, mijlpalen, voortgang en gerealiseerde waarde.'],
  uitvoeringsladder:['Uitvoeringsladder','Maak zichtbaar waar een onderwerp staat van tellen en vastleggen tot koppelen, meten, borgen en resultaat.'],
  'taken-werkstromen':['Taken & werkstromen','Zie wie wat doet, wanneer het klaar moet zijn en wat vastloopt.'],
  koppelingen:['Koppelingen','Koppel je systemen en zie of de gegevens goed binnenkomen.'],
  gebruikers:['Gebruikers','Bepaal wie toegang heeft en wat iemand mag.'],
  documenten:['Documenten','Bewaar je bedrijfsdocumenten met eigenaar, bron en datum.'],
  instellingen:['Instellingen','Beheer organisatie-, portaal-, notificatie-, data- en governance-instellingen vanuit één plek.'],
  audit:['Audit','Maak besluiten, wijzigingen, bewijs, controles en verantwoordelijkheden auditbaar.'],
  bronnenstatus:['Bronnenstatus','Zie welke bronnen beschikbaar zijn, welke aandacht vragen en waar bewijs ontbreekt.'],
  datahubstatus:['Datahubstatus','Zie welke gegevens zijn verwerkt en met elkaar verbonden.'],
  'brain-verwerking':['Brain-verwerking','Volg hoe je invoer en gekoppelde bronnen worden verwerkt. Bekijk welke stappen zijn vastgelegd en welk bewijs nog ontbreekt.'],
  agentstatus:['Mijn AI-medewerkers','Bekijk wat jouw digitale medewerkers doen, waarom ze dat doen en wat het oplevert.'],
  rekenwijze:['Hoe dit portaal rekent','Bekijk de formule, benodigde invoer en uitkomst van de getoonde berekeningen. Dit zijn berekeningen op basis van beschikbare gegevens; een berekende baat is nog geen gerealiseerde winst en een scenario is geen gemeten resultaat.'],
  'andere-data':['Andere data','Websitebezoeken, interactiekwaliteit, geregistreerde CRO-experimenten, hypotheses, controlevarianten en resultaten met betrouwbaarheidsstatus.'],
  'powerhouse-control-center':['Powerhouse Control Center','Volg dagelijks wat AI, chats, agents, workflows en infrastructuur doen: activiteit, fouten, learnings, skills, delivery, kosten en bewijs in één filterbare cockpit.'],
  bedrijfssituatie:['Bedrijfssituatie en context','Vertel waar je bedrijf nu staat en waar je heen wilt. Het portaal past adviezen daarop aan.'],
  'model-bcg':['BCG-matrix','Zie welke producten of diensten groeien, geld opleveren of aandacht vragen.'],
  'os:impact-engine':['Impact in euro’s','Zie wat een verbetering kan opleveren en waar die schatting op rust.'],
  'os:scenario-simulator':['Scenario’s','Probeer uit wat er gebeurt als omzet, kosten of capaciteit veranderen.'],
  'os:next-best-actions':['Volgende acties en besluiten','Zie welke stap nu het meeste helpt en wie moet beslissen.'],
  'os:evidence-health':['Kwaliteit van je gegevens','Zie welke gegevens betrouwbaar zijn en welke je eerst moet controleren.'],
  'os:capability-graph':['Wat je bedrijf kan','Zie waar je bedrijf sterk in is en wat nog ontbreekt.'],
  'os:monitoring-learning':['Volgen en leren','Volg of acties werken en wat je ervan leert.'],
  'eu-ai-act-audit':['EU AI Act-controle','Controleer per AI-toepassing welke regels kunnen gelden en welk bewijs ontbreekt.'],
  billing:['Facturen en abonnement','Bekijk je pakket en je facturen.'],
  'frisse-blik':['Frisse Blik Scan','Meet in een paar minuten waar de grootste kansen liggen.'],
  'portfolio-control':['Portfolio','Vergelijk je bedrijfsonderdelen en bepaal waar je in investeert.'],
  'herstel-continuiteit':['Herstel en continuïteit','Zorg dat je bedrijf doordraait als iets of iemand uitvalt.'],
  'actieve-acties':['Actieve acties','Wat er nu loopt, wie het doet en hoe ver het is.'],
  'recovery-obligations':['Openstaand herstel','Elk probleem blijft hier staan tot de oorzaak is opgelost en dat is getest.'],
  'outcomes-evidence':['Resultaat & bewijs','Vergelijk het beoogde resultaat met de meting na een actie. Een uitgevoerde actie kan nog op een meting wachten.'],
  'learning-writeback':['Relevantie & verbeteringen','Bekijk welke lessen uit eerdere acties zijn vastgelegd en welke verbeteringen nog moeten worden getoetst.'],
  'self-heal':['Automatisch herstel','Zie welke problemen zijn gevonden, wat is hersteld en of dat is gecontroleerd.'],
  audittrail:['Audittrail','Maak besluiten, acties, wijzigingen en bewijs terugvindbaar in één traceerbare keten.']
};

const BRAIN_PAGES=new Set(['sales-intelligence','bronnenstatus','datahubstatus','brain-verwerking','agentstatus','powerhouse-control-center','actieve-acties','recovery-obligations','outcomes-evidence','learning-writeback','self-heal','audittrail']);
const COMPANY_INPUT_PAGES=new Set(['profiel','gegevens-invullen','ingevulde-gegevens']);
const ENTREPRENEUR_DATA_PAGES=new Set(['ondernemersdata','omgevingsradar','wet-regelgeving','arbeidsmarkt-personeel','subsidies-regelingen','economie-branche-actueel','ai-technologie-actueel','deadlines','bronnenbibliotheek']);
const FUNCTIONAL_SUITE_PAGES=new Set(listFunctionalSuitePages());
const LEGACY_EXTERNAL_CONTEXT_PAGES=new Set(['mensen','branche-markt','onderzoek','compliance-governance']);
export const PROTECTED_TRUST_PAGES=Object.freeze(['data-ai-passport','trust-center','ai-modelkeuze','compliance-governance','compliance-command-center','eu-ai-act-audit']);
const protectedTrustSet=new Set(PROTECTED_TRUST_PAGES);
const portalContext={domainState:null,stateClient:null};

// All native pages use this one tenant/route/draft safety gate for live readback.
// The original legacy forms may hold an unsaved DOM-only draft even while the
// canonical state client reports "saved": never automatically remount those.
export function canRebuildVisiblePortalPage({root,domainState,stateClient,documentRef=globalThis.document,pageId=null,principal=null}={}){
  if(!root?.classList?.contains?.('open')||root?.getAttribute?.('aria-hidden')==='true')return false;
  const page=String(root?.dataset?.pageId||'');
  if(!page||(pageId!==null&&page!==pageId))return false;
  const snapshot=stateClient?.getSnapshot?.();
  if(!stateClient?.isDemo?.()&&!['authenticated','empty'].includes(snapshot?.mode))return false;
  const user=stateClient?.currentUser?.()||snapshot?.user;
  const subject=String(user?.id||user?.email||'').trim();
  const snapshotSubject=String(snapshot?.user?.id||snapshot?.user?.email||'').trim();
  if(!subject||snapshotSubject&&snapshotSubject!==subject)return false;
  if(principal!==null&&subject!==principal)return false;
  if(!domainState?.initialized?.()||['dirty','saving','error'].includes(domainState?.status?.()))return false;
  const native=root?.querySelector?.('#pvNative');
  if(native?.querySelector?.('form, input, textarea, select, [contenteditable="true"], [contenteditable=""]'))return false;
  const focus=documentRef?.activeElement;
  if(focus&&root?.contains?.(focus)&&focus?.matches?.('input, textarea, select, [contenteditable="true"], [contenteditable=""]'))return false;
  return true;
}

export function isProtectedTrustPage(pageId=''){return protectedTrustSet.has(String(pageId||''));}
export function hasProtectedTrustAccess(){
  const snap=portalContext.stateClient?.getSnapshot?.();
  return snap?.mode==='authenticated'&&!portalContext.stateClient?.isDemo?.();
}
export function configurePortalShell(context={}){
  if(Object.prototype.hasOwnProperty.call(context,'domainState'))portalContext.domainState=context.domainState||null;
  if(Object.prototype.hasOwnProperty.call(context,'stateClient'))portalContext.stateClient=context.stateClient||null;
  return portalContext;
}

/* De Brein- en Powerhouse-pagina's tonen niets zolang er geen runtime-evidence
   is. Die evidence komt uit de projectie van de operating loop. Eén keer per
   sessie ophalen; faalt het, dan blijven die pagina's eerlijk leeg. */
let runtimeGeladen=false;
function ensureRuntimeEvidence(){
  if(runtimeGeladen||!portalContext.domainState)return;
  runtimeGeladen=true;
  loadRuntimeEvidence({domainState:portalContext.domainState}).then(runtime=>{
    if(runtime&&typeof document!=='undefined')document.dispatchEvent(new CustomEvent('bg:runtime-evidence'));
  });
}

function portalStateSnapshot(){
  try{return portalContext.domainState?.get?.()||globalThis.__BG_PORTAL_DOMAIN_STATE__?.get?.()||{};}catch{return {};}
}

export function pagePresentation(pageId, state) {
  const page=findPage(pageId);
  if(!page) return null;
  const [title,description]=COPY[pageId] || [page.label,''];
  const model=state ?? portalStateSnapshot();
  const content=nativePageContent(pageId, model) || {};
  const visual=pageVisual(pageId, model);
  return {
    ...page,
    ...content,
    visual,
    title,
    description,
    kind:'native-v2',
    evidenceLabel: pageId==='csrd-impact'
      ? 'Impactcijfers met hun bewijs'
      : pageId==='ai-modelkeuze'
         ? 'Jouw voorkeuren. Er wordt nog niets geactiveerd.'
         : BRAIN_PAGES.has(pageId)
        ? 'We tonen hier alleen wat echt gemeten is'
        : content.derived
          ? 'Berekend op je eigen gegevens'
          : 'Nog geen eigen gegevens ingevuld'
  };
}

export function searchPortalPages(term='') {
  const q=String(term).trim().toLocaleLowerCase('nl');
  const pages=listPortalGroups().flatMap(group=>group.pages.map(page=>({...page,groupLabel:group.label}))).filter(page=>(page.id!=='powerhouse-control-center')&&(!isProtectedTrustPage(page.id)||hasProtectedTrustAccess()));
  if(!q) return pages.slice(0,12);
  return pages.filter(page=>`${page.label} ${page.groupLabel} ${page.id}`.toLocaleLowerCase('nl').includes(q)).slice(0,12);
}

function ensureShell(){
  let root=document.getElementById('portalView');
  if(root) return root;
  root=document.createElement('div');
  root.id='portalView';root.className='portalview';root.setAttribute('aria-hidden','true');
  root.innerHTML=`<section class="pvpanel" role="region" aria-labelledby="pvTitle"><header class="pvhead"><div><span class="pvkicker" id="pvKicker">Portal V2</span><h2 id="pvTitle">Onderdeel</h2><p id="pvDescription"></p></div><button class="pvclose" type="button" data-close aria-label="Terug naar overzicht">← <span>Overzicht</span></button></header><div class="pvbody"><div class="pvstatus"><span class="pvdot"></span><strong id="pvStatus"></strong></div><div id="pvImpactMap" aria-live="polite" hidden></div><div class="pvnative" id="pvNative"></div></div></section>`;
  document.body.appendChild(root);
  root.querySelectorAll('[data-close]').forEach(btn=>btn.addEventListener('click',()=>{
    closePortalPage();
    const url=new URL(location.href);url.searchParams.delete('page');url.searchParams.delete('hub');
    history.pushState({portalTarget:'overzicht'},'',`${url.pathname}${url.search}${url.hash}`);
    globalThis.dispatchEvent?.(new PopStateEvent('popstate',{state:{portalTarget:'overzicht'}}));
  }));
  return root;
}

export function closePortalPage(){
  const root=document.getElementById('portalView');if(!root)return;
  disposeSecurityTrustWorkspace(root.querySelector('#pvNative'));
  root.classList.remove('open','impact-mode');root.setAttribute('aria-hidden','true');
  document.documentElement.classList.remove('portalview-open');
}

function renderImpactMap(root,impact,phase='pending'){
  const panel=root?.querySelector?.('#pvImpactMap');
  if(!panel||!Array.isArray(impact?.affectedPages)||impact.affectedPages.length===0)return;
  // The persisted causal graph is a review plan, not automatically measured value.
  const targets=[...new Set(impact.affectedPages)].filter(id=>findPage(id)&&id!=='powerhouse-control-center'&&(!isProtectedTrustPage(id)||hasProtectedTrustAccess()));
  const visible=targets.slice(0,8);
  const label=phase==='confirmed'?'Opgeslagen in het bedrijfsbrein':'Wijziging — verwerking nog te bevestigen';
  const source=findPage(impact.sourcePage)?.label||'dit onderdeel';
  const reviews=(impact.reviewDomains||[]).filter(Boolean);
  panel.hidden=false;
  panel.innerHTML=`<details class="pv-impact-map"><summary><b>${esc(label)}</b> · ${targets.length} gekoppelde onderdelen</summary><p>Gewijzigd: ${esc(source)}. De onderstaande onderdelen vragen mogelijk herberekening of beoordeling. Niet alle gevolgen zijn al bewezen.</p><div class="pvactions">${visible.map(id=>`<button type="button" data-impact-target="${esc(id)}">${esc(findPage(id).label||id)} →</button>`).join('')}</div>${targets.length>visible.length?`<small>En nog ${targets.length-visible.length} andere onderdelen.</small>`:''}${reviews.length?`<p>Te beoordelen: ${esc(reviews.join(', '))}</p>`:''}</details>`;
  panel.querySelectorAll('[data-impact-target]').forEach(button=>button.addEventListener('click',()=>openPortalPage(button.dataset.impactTarget)));
}
function impactSummary(impact){
  const changes=Array.isArray(impact?.changes)?impact.changes:[];
  const preferred=changes.find(x=>x.unit==='money')||changes.find(x=>x.unit==='fte')||changes.find(x=>x.unit==='months')||changes.find(x=>x.unit==='percent')||changes[0];
  if(!preferred)return impact?.advice?.added?.length||impact?.advice?.removed?.length
    ? `Advies opnieuw bepaald · +${impact.advice.added.length}/-${impact.advice.removed.length}`
    : 'Afhankelijke onderdelen opnieuw doorgerekend';
  const delta=Number(preferred.delta);
  const signed=Number.isFinite(delta)?`${delta>0?'+':''}${delta.toLocaleString('nl-NL',{maximumFractionDigits:1})}`:'gewijzigd';
  const unit=preferred.unit==='money'?'€':preferred.unit==='fte'?'fte':preferred.unit==='months'?'mnd':preferred.unit==='percent'?'%-punt':preferred.unit;
  return `${preferred.id}: ${signed} ${unit} · ${impact.affectedPages?.length||0} onderdelen geraakt`;
}

function esc(value=''){
  return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function renderMetrics(block){return `<section class="pvmodule pvmetrics" data-derived="${block.derived?'true':'false'}"><div class="pvmodulehead"><h3>${esc(block.title)}</h3></div><div class="pvmetricgrid">${block.items.map(([label,value])=>`<article><small>${esc(label)}</small><strong>${esc(value)}</strong></article>`).join('')}</div></section>`;}
function renderWorklist(block){return `<section class="pvmodule"><div class="pvmodulehead"><h3>${esc(block.title)}</h3></div><div class="pvworklist">${block.items.map(([label,value])=>`<article><div><b>${esc(label)}</b><p>${esc(value)}</p></div></article>`).join('')}</div></section>`;}
function renderActions(block){
  // De eerste stap staat al bovenaan als hoofdactie; hier alleen de overige routes.
  const overig=block.items.slice(1);
  if(!overig.length)return '';
  return `<section class="pvmodule pvmore"><div class="pvmodulehead"><h3>Ook handig</h3></div><div class="pvactions">${overig.map(([label,pageId])=>`<button type="button" data-pv-page="${esc(pageId)}"><span>${esc(label)}</span><i aria-hidden="true">→</i></button>`).join('')}</div></section>`;
}
function renderNextStep(blocks){
  // De knoptekst is de route zelf, zodat je weet waar je uitkomt.
  const first=blocks.find(block=>block.type==='actions')?.items?.[0];
  if(!first)return '';
  return `<div class="pvnativehero"><span>Volgende stap</span><button type="button" class="pvprimary" data-pv-page="${esc(first[1])}">${esc(first[0])} <span aria-hidden="true">→</span></button></div>`;
}

function renderEmpty(block){return `<section class="pvmodule pvempty"><div class="pvmodulehead"><h3>${esc(block.title)}</h3></div><p class="pvemptycopy">${esc(block.copy)}</p></section>`;}

function renderNative(native,view){
  const blocks=Array.isArray(view.blocks)?view.blocks:[];
  const visual=view.visual?`<section class="pvmodule pvvisual"><div class="pvmodulehead"><h3>Beeld bij deze cijfers</h3></div><div class="v2visualgrid">${view.visual}</div></section>`:'';
  native.innerHTML=`${renderNextStep(blocks)}${blocks.map(block=>block.type==='metrics'?renderMetrics(block):block.type==='worklist'?renderWorklist(block):block.type==='empty'?renderEmpty(block):block.type==='actions'?renderActions(block):'').join('')}${visual}<div class="pvevidence"><b>Herkomst van deze cijfers</b><p>${view.derived?'Alle getallen hierboven zijn berekend op je eigen ingevoerde gegevens, met dezelfde formules als het vorige portaal.':'Er staan nog geen eigen gegevens in dit onderdeel. Het portaal toont bewust geen voorbeeldcijfers.'}</p></div>`;
  native.querySelectorAll('[data-pv-page]').forEach(btn=>btn.addEventListener('click',()=>openPortalPage(btn.dataset.pvPage)));
}

function renderCompanyWorkspace(native,contract,view,pageId){
  const domainState=portalContext.domainState;
  let workspace;
  const empty=(content,title,copy)=>{content.innerHTML=`<section class="v2tabempty"><h4>${esc(title)}</h4><p>${esc(copy)}</p></section>`;};
  const renderTab=(tab,content)=>{
    if(tab==='analyse'){renderProfileAnalysis(content,{domainState});return;}
    if(tab==='acties'){
      content.innerHTML='<div class="pvactions"><button type="button" data-pv-page="businesscase" class="primary"><span>Open businesscase</span><i>→</i></button><button type="button" data-pv-page="advies"><span>Naar advies</span><i>→</i></button><button type="button" data-pv-page="roadmap"><span>Naar roadmap</span><i>→</i></button></div>';
      content.querySelectorAll('[data-pv-page]').forEach(btn=>btn.addEventListener('click',()=>openPortalPage(btn.dataset.pvPage)));
      return;
    }
    if(tab==='bewijs'){
      mountCompanyInput(content,{pageId:'ingevulde-gegevens',domainState});
      return;
    }
    if(!domainState){empty(content,'Beveiligde context laden','De invoerwerkruimte wordt beschikbaar zodra je klantcontext is geladen.');return;}
    mountCompanyInput(content,{pageId,domainState,onSaveStatus:status=>workspace?.setSaveStatus(status)});
  };
  workspace=mountWorkspace(native,contract,{
    title:view.title,
    description:view.description,
    saveStatus:domainState?.status?.()||'idle',
    render:content=>renderTab('invullen',content),
    onTabChange:(tab,content)=>renderTab(tab,content)
  });
}

function renderAiCapabilitiesWorkspace(native,contract,view){
  const domainState=portalContext.domainState;
  let workspace;
  const renderTab=(tab,content)=>{
    if(tab==='invullen'){
      mountAiCapabilityWorkspace(content,{domainState,onSaveStatus:status=>workspace?.setSaveStatus(status)});
      return;
    }
    const state=domainState?.get?.()||{};
    const values=Object.values(state?.portal?.aiCapabilities||{}).map(Number).filter(value=>Number.isFinite(value)&&value>0);
    const scanned=Object.values(state?.portal?.aiCapabilitySources||{}).filter(Boolean).length;
    if(tab==='analyse'){
      const average=values.length?(values.reduce((sum,value)=>sum+value,0)/values.length).toFixed(1):'—';
      content.innerHTML=`<section class="pvmodule"><div class="pvmodulehead"><span>AI</span><h3>Capability-analyse</h3></div><div class="pvmetricgrid"><article><small>Ingevulde capabilities</small><strong>${values.length}/86</strong></article><article><small>Gemiddelde score</small><strong>${average}</strong></article><article><small>Uit scan onderbouwd</small><strong>${scanned}</strong></article></div></section>`;
      return;
    }
    if(tab==='acties'){
      content.innerHTML='<div class="pvactions"><button type="button" data-pv-page="ai-scan" class="primary"><span>Open AI-scan</span><i>→</i></button><button type="button" data-pv-page="roadmap"><span>Vertaal naar roadmap</span><i>→</i></button></div>';
      content.querySelectorAll('[data-pv-page]').forEach(btn=>btn.addEventListener('click',()=>openPortalPage(btn.dataset.pvPage)));
      return;
    }
    content.innerHTML=`<section class="pvmodule"><div class="pvmodulehead"><span>✓</span><h3>Bewijs & herkomst</h3></div><p>Je scores worden alleen voor jouw bedrijf bewaard in <code>${esc(contract.dataSlice)}</code>. ${values.length} capabilities hebben een vastgelegde score; ${scanned} daarvan hebben scanherkomst. Onbekende waarden blijven bewust leeg.</p></section>`;
  };
  workspace=mountWorkspace(native,contract,{
    title:view.title,
    description:view.description,
    saveStatus:domainState?.status?.()||'idle',
    delegate:false,
    attachLegacyParity:true,
    render:content=>renderTab('invullen',content),
    onTabChange:(tab,content)=>renderTab(tab,content)
  });
}

let csrdSovereigntyReadbackRevision=0;

export function openPortalPage(pageId){
  if(isProtectedTrustPage(pageId)&&!hasProtectedTrustAccess())return false;
  if(typeof location!=='undefined'){
    const url=new URL(location.href);
    const currentPage=url.searchParams.get('page'),currentHub=url.searchParams.get('hub');
    if(currentPage!==pageId||currentHub){
      url.searchParams.delete('hub');url.searchParams.set('page',pageId);
      history.pushState({portalTarget:pageId},'',`${url.pathname}${url.search}${url.hash}`);
      globalThis.dispatchEvent?.(new PopStateEvent('popstate',{state:{portalTarget:pageId}}));
      return true;
    }
  }
  const view=pagePresentation(pageId);if(!view)return false;
  const root=ensureShell();
  root.classList.toggle('impact-mode',pageId==='csrd-impact');
  const navigationGroup=DESKTOP_NAV_GROUPS.find(group=>group.target===pageId||group.pages?.some(page=>page.target===pageId));
  root.querySelector('#pvKicker').textContent=navigationGroup?.label||'Bedrijfsgeheugen';
  root.querySelector('#pvTitle').textContent=view.title;
  root.querySelector('#pvDescription').textContent=view.description;
  root.querySelector('#pvStatus').textContent=view.evidenceLabel;
  root.dataset.pageId=pageId;
  const native=root.querySelector('#pvNative');
  disposeSecurityTrustWorkspace(native);
  const contract=getCapabilityContract(pageId);
  if(pageId==='csrd-impact'){
    const snapshot=impactSnapshotFromPortalState(portalStateSnapshot(),{
      // A signed-in customer with empty/failed readback must never inherit demo scores.
      demo:portalContext.stateClient?.isDemo?.()===true||!portalContext.stateClient?.currentUser?.()
    });
    const renderer=renderCsrdImpact(native,{openPage:openPortalPage,closePage:closePortalPage,snapshot});
    // Same tenant-scoped Identity route as the canonical sovereignty panel.
    // Never use a global/canonical admin scope on customer pages.
    if(typeof window!=='undefined'&&typeof fetch==='function'){
      const revision=++csrdSovereigntyReadbackRevision;
      const readCustomerJson=async path=>{
        const response=await fetch(path,{credentials:'same-origin',cache:'no-store',headers:{accept:'application/json'}});
        if(!response.ok)throw new Error('CROSS_DOMAIN_REVIEW_READBACK_UNAVAILABLE');
        return response.json();
      };
      void Promise.allSettled([
        readCustomerJson('/api/data-sovereignty'),
        readCustomerJson('/api/connectors/review-queue')
      ]).then(([sovereignty,connectors])=>{
        if(revision!==csrdSovereigntyReadbackRevision||root.dataset.pageId!=='csrd-impact'||!native.isConnected)return;
        const readback=sovereignty.status==='fulfilled'?sovereignty.value:null;
        const reviews=connectors.status==='fulfilled'&&Array.isArray(connectors.value)?connectors.value:[];
        renderer?.updateSnapshot?.(withSovereigntyChangeReview(snapshot,readback,reviews));
      }).catch(()=>{}); // Never claim that a missing provider/readback proves compliance.
    }
  }
  else if(pageId==='ondernemerscockpit'){native.innerHTML='';mountOwnerOperatingSystem(native,{state:portalStateSnapshot(),stateClient:portalContext.stateClient});}
  else if(pageId==='strategy-dna') renderStrategyDna(native,{openPage:openPortalPage});
  else if(ENTREPRENEUR_DATA_PAGES.has(pageId)){native.innerHTML='';mountEntrepreneurIntelligence(native,{pageId,openPage:openPortalPage});}
  else if(pageId==='koppelingen'){native.innerHTML='';mountConnectorWizard(native);void mountAwardSourceNavigator(native);}
  else if(pageId==='powerhouse-control-center'){native.innerHTML='';mountPowerhouseObservability(native,{domainState:portalContext.domainState});}
  else if(pageId==='andere-data'){native.innerHTML='';mountOtherData(native);}
  else if(pageId==='kwartaalrapporten'){native.innerHTML='';void mountKwartaalrapporten(native);}
  else if(pageId==='ai-modelkeuze'){native.innerHTML='';void mountAiModelChoice(native,{domainState:portalContext.domainState,stateClient:portalContext.stateClient,openPage:openPortalPage});}
   else if(pageId==='agentstatus'){native.innerHTML='';mountCustomerAgentActivity(native,{stateClient:portalContext.stateClient});}
  else if(pageId==='trust-center'||pageId==='data-ai-passport'){native.innerHTML='';mountSecurityTrustWorkspace(native,{pageId,domainState:portalContext.domainState,stateClient:portalContext.stateClient,openPage:openPortalPage});}
  else if(pageId==='sales-intelligence'){native.innerHTML='';mountNeedDiscovery(native,{state:portalStateSnapshot()});}
  else if(pageId==='bedrijfssituatie'){native.innerHTML='';mountBusinessContextWorkspace(native,{domainState:portalContext.domainState,openPage:openPortalPage,onUpdated:()=>requestAnimationFrame(()=>openPortalPage('bedrijfssituatie'))});}
  else if(pageId==='taken-werkstromen')mountDeliveryWorkspace(native,{domainState:portalContext.domainState,openPage:openPortalPage,title:view.title,description:view.description});
  else if(COMPANY_INPUT_PAGES.has(pageId)&&contract?.legacyCapability)renderCompanyWorkspace(native,contract,view,pageId);
  else if(['strategiemodellen','modellen'].includes(pageId)&&contract)mountWorkspace(native,contract,{title:view.title,description:view.description,saveStatus:portalContext.domainState?.status?.()||'idle'});
  else if(pageId==='canvassen'&&contract?.legacyCapability)mountWorkspace(native,contract,{title:view.title,description:view.description,saveStatus:portalContext.domainState?.status?.()||'idle'});
  else if(pageId==='roadmap'&&contract?.legacyCapability){
    native.innerHTML='';
    const shell=mountWorkspace(native,contract,{title:view.title,description:view.description,saveStatus:portalContext.domainState?.status?.()||'idle',delegate:false,attachLegacyParity:true});
    mountRoadmapWorkspace(shell.content||native,{domainState:portalContext.domainState,openPage:openPortalPage,shell:shell.shell,onSaveStatus:status=>shell.setSaveStatus?.(status)});
  }
  else if(pageId==='ai-capabilities'&&contract?.legacyCapability)renderAiCapabilitiesWorkspace(native,contract,view);
  else if(pageId==='uitvoeringsladder'&&contract?.legacyCapability){native.innerHTML='';mountExecutionLadderWorkspace(native,{domainState:portalContext.domainState,openPage:openPortalPage,onSaveStatus:()=>{}});}
  else if(FUNCTIONAL_SUITE_PAGES.has(pageId)&&contract?.legacyCapability)mountFunctionalWorkspace(native,{pageId,contract,view,domainState:portalContext.domainState,openPage:openPortalPage});
  else if(contract?.legacyCapability){
    mountWorkspace(native,contract,{title:view.title,description:view.description,saveStatus:'idle',render:content=>renderNative(content,view)});
  } else renderNative(native,view);
  if(LEGACY_EXTERNAL_CONTEXT_PAGES.has(pageId)){
    mountLegacyExternalPlacements(native,{pageId,state:portalStateSnapshot()});
  }
  if(pageId==='wijzigingen'&&portalContext.domainState?.get){
    const wizard=document.createElement('div');
    native.prepend(wizard);
    mountChangeWizard(wizard,{domainState:portalContext.domainState,onSaved:()=>openPortalPage('wijzigingen')});
  }
  // Render real saved CSV/XLSX rows on the confirmed business destination,
  // not just in the import modal; preserves every native page's original model.
  renderImportedDataOnPage(native,{pageId,stateClient:portalContext.stateClient,openPage:openPortalPage});
  ensureRuntimeEvidence();
  mountContextualForesight(native,{pageId,state:portalStateSnapshot(),openPage:openPortalPage}).catch(()=>null);
  mountTrustedAdvisorAssurance(root.querySelector('.pvbody'),{pageId,state:portalStateSnapshot(),openPage:openPortalPage});
  mountAskPortal(root.querySelector('.pvbody'),{currentPage:()=>pageId});
  // Same authenticated customer and original connector authority; metadata only until
  // the original ingestion store independently proves actual business records.
  if(pageId!=='koppelingen'&&portalContext.stateClient?.currentUser?.()&&native?.append){
    void mountConnectedDataSources(native,{pageId});
    // True source records come from authenticated connector source snapshots, never configuration metadata.
    void mountVerifiedConnectorData(native,{pageId,getIdentity:()=>{
      const c=portalContext.stateClient;
      return c?.isDemo?.()?null:String(c?.currentUser?.()?.id||'')||null;
    }});
  }
  root.classList.add('open');root.setAttribute('aria-hidden','false');document.documentElement.classList.add('portalview-open');
  return true;
}

function bindTextButton(selector,needle,pageId){
  [...document.querySelectorAll(selector)].find(btn=>btn.textContent.toLocaleLowerCase('nl').includes(needle))?.addEventListener('click',()=>openPortalPage(pageId));
}
function ensureStylesheet(href){
  if([...document.querySelectorAll('link[rel="stylesheet"]')].some(link=>link.getAttribute('href')===href))return;
  const style=document.createElement('link');style.rel='stylesheet';style.href=href;document.head.appendChild(style);
}
function ensureStylesheetLast(href){
  const existing=[...document.querySelectorAll('link[rel="stylesheet"]')].find(link=>link.getAttribute('href')===href);
  if(existing){document.head.appendChild(existing);return;}
  const style=document.createElement('link');style.rel='stylesheet';style.href=href;document.head.appendChild(style);
}

export function enhancePortalShell(){
  ensureShell();
  ensureStylesheet('./interaction.css');
  ensureStylesheet('./winstnavigator.css');
  mountWinstnavigator({domainState:portalContext.domainState,stateClient:portalContext.stateClient});
  ensureStylesheet('./workspace.css');
  ensureStylesheet('./company-input.css');
  ensureStylesheet('./csrd-impact.css');
  // Compact SaaS overrides must win after the dynamically loaded CSRD base styles.
  ensureStylesheetLast('./csrd-mobile-saas.css');
  ensureStylesheet('./entrepreneur-intelligence.css');
  ensureStylesheet('./legacy-external-placements.css');
  ensureStylesheet('./powerhouse-observability.css');
  ensureStylesheet('./trusted-advisor-assurance.css');
  ensureStylesheet('./business-context.css');
  ensureStylesheet('./company-intelligence-context.css');
  ensureStylesheet('./security-trust-workspace.css');
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closePortalPage()});

  bindTextButton('.quick button','koppelingen','koppelingen');
  bindTextButton('.quick button','koppeling bouwen','koppelingen');
  bindTextButton('.quick button','taken','taken-werkstromen');
  bindTextButton('.quick button','kennisbank','documenten');
  bindTextButton('.quick button','rapportages','audit');
  bindTextButton('.quick button','gebruikers','gebruikers');
  bindTextButton('.quick button','instellingen','instellingen');

  document.querySelectorAll('[data-open-page]').forEach(node=>node.addEventListener('click',event=>{event.preventDefault();openPortalPage(node.dataset.openPage);}));

  if(!document.documentElement.dataset.portalImpactBound){
    document.documentElement.dataset.portalImpactBound='true';
    let repaintScheduled=false;
    const scheduleVisiblePageRebuild=root=>{
      const page=String(root?.dataset?.pageId||'');
      const user=portalContext.stateClient?.currentUser?.();
      const principal=String(user?.id||user?.email||'').trim();
      const options=()=>({root,domainState:portalContext.domainState,stateClient:portalContext.stateClient,documentRef:document,pageId:page,principal});
      const showPending=()=>{
        const status=root?.querySelector?.('#pvStatus');
        if(status)status.textContent='Nieuwe bedrijfsgegevens beschikbaar · rond eerst je invoer af en open deze pagina opnieuw';
      };
      if(!canRebuildVisiblePortalPage(options())){showPending();return;}
      if(repaintScheduled)return;
      repaintScheduled=true;
      requestAnimationFrame(()=>{
        repaintScheduled=false;
        if(canRebuildVisiblePortalPage(options()))openPortalPage(page);
        else showPending();
      });
    };
    // The existing app emits this synchronously when the authenticated subject
    // changes. Hide the old tenant's mounted content BEFORE the next hydration.
    document.addEventListener('bg:portal-identity-boundary',()=>{
      // Closing hides the panel, but a tenant switch must also revoke its
      // old private DOM: hidden widgets can otherwise retain prior answers.
      const root=document.getElementById('portalView');
      if(!root)return;
      closePortalPage();
      root.dataset.pageId='';
      root.querySelector('#pvNative')?.replaceChildren();
      const impact=root.querySelector('#pvImpactMap');
      if(impact){impact.replaceChildren();impact.hidden=true;}
      const status=root.querySelector('#pvStatus');
      if(status)status.textContent='';
      const body=root.querySelector('.pvbody');
      if(body)for(const node of [...body.children])
        if(node.id!=='pvNative'&&node.id!=='pvImpactMap'&&!node.classList.contains('pvstatus'))node.remove();
    });
    globalThis.addEventListener?.('bg:portal-impact',event=>{
      const impact=event.detail||{};
      globalThis.dispatchEvent?.(new CustomEvent('bg:portal-overview-refresh',{detail:impact}));
      const root=document.getElementById('portalView');
      if(!root?.classList.contains('open'))return;
      const current=root.dataset.pageId;
      if(!impact.affectedPages?.includes(current))return;
      const status=root.querySelector('#pvStatus');
      if(status)status.textContent=impactSummary(impact);
      if(impact.changed)renderImpactMap(root,impact,'pending');
      // Tijdens typen blijft het bronformulier stabiel. Andere open afgeleide
      // pagina's mogen direct opnieuw renderen, net als teken() in het oude portaal.
      if(current!==impact.sourcePage)scheduleVisiblePageRebuild(root);
    });
    // A fresh authenticated server projection invalidates open derived pages.
    // Do not replace active form controls while the customer is editing them.
    globalThis.addEventListener?.('bg:portal-server-refreshed',()=>{
      const root=document.getElementById('portalView');
      if(root?.classList.contains('open'))scheduleVisiblePageRebuild(root);
    });
    // The original Powerhouse bridge emits this ONLY for a changed, tenant-
    // authenticated runtime projection. No second poller or scheduler.
    globalThis.addEventListener?.('bg:runtime-evidence',event=>{
      if(event?.detail?.source!=='brain-operating-loop')return;
      const root=document.getElementById('portalView');
      if(root?.classList.contains('open'))scheduleVisiblePageRebuild(root);
    });
    globalThis.addEventListener?.('bg:portal-brain-synced',event=>{
      // A partial multi-section ACK proves exactly its original causal
      // generations; never show unrelated page B as confirmed on page A.
      const impacts=Array.isArray(event.detail?.impacts)?event.detail.impacts:[];
      globalThis.dispatchEvent?.(new CustomEvent('bg:portal-overview-refresh',{detail:impacts.at(-1)||{}}));
      const root=document.getElementById('portalView');
      if(!root?.classList.contains('open'))return;
      const current=root.dataset.pageId;
      const confirmed=[...impacts].reverse().find(item=>item?.affectedPages?.includes(current));
      if(!confirmed)return;
      renderImpactMap(root,confirmed,'confirmed');
      // An old receipt does not authorize discarding a newer unsaved DOM form.
      scheduleVisiblePageRebuild(root);
    });
    globalThis.addEventListener?.('bg:portal-brain-pending',event=>{
      const root=document.getElementById('portalView');
      if(root?.classList.contains('open'))renderImpactMap(root,event.detail?.impact||event.detail?.impacts?.at?.(-1),'pending');
    });
  }

  const search=document.querySelector('.search');
  if(search){
    const results=document.createElement('div');results.className='pvsearchresults';search.parentElement.appendChild(results);
    const render=()=>{
      const term=search.value;if(!term.trim()){results.classList.remove('open');results.innerHTML='';return;}
      const hits=searchPortalPages(term);results.innerHTML=hits.length?hits.map(p=>`<button type="button" data-page="${p.id}"><b>${p.label}</b><span>${p.groupLabel}</span></button>`).join(''):'<div class="pvempty">Geen portalonderdeel gevonden</div>';
      results.classList.add('open');results.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{openPortalPage(b.dataset.page);results.classList.remove('open')}));
    };
    search.addEventListener('input',render);search.addEventListener('focus',render);
    document.addEventListener('click',e=>{if(!results.contains(e.target)&&e.target!==search)results.classList.remove('open')});
  }

  const ai=document.querySelector('.smallbtn.ai');
  if(ai && !ai.id)ai.addEventListener('click',()=>openPortalPage('brain-verwerking'));
}