// Plain words for the existing Live Command Center. Presentation only: status, cause and
// owner always come from the ONE BRAIN readback; nothing here can turn a loop green.
export const LOOP_LABELS=Object.freeze({
  'autonomous-outreach':'Zelfstandig contact leggen',
  'content-closed-loop':'Posts en blogs publiceren',
  'daily-compound-learning':'Dagelijks leren',
  'data-spine-watchdog':'Gegevensbronnen bewaken',
  'execution-resilience':'Vastgelopen taken herstellen',
  'external-intelligence-universe':'Signalen van buiten',
  'full-cycle-production-proof':'Bewijs van begin tot eind',
  'mira-problem-loop':'Ondernemersvragen voor Mira',
  'one-brain-reconcile':'Centraal geheugen',
  'portal-visual-density':'Weergave van het portaal',
  'revenue-flywheel':'Van contact naar omzet',
  'self-improvement-layer':'Zelfverbetering',
  'seo-opportunity-resolver':'Vindbaarheid in Google',
  'signal-taxonomy-self-heal':'Signalen indelen',
  'source-backed-outbound':'Contact met bronvermelding'
});

export const STATUS_WORDS=Object.freeze({RED:'Rood',AMBER:'Oranje',GREEN:'Groen'});
export const STAGE_WORDS=Object.freeze({
  signal:'signaal',decision:'besluit',action:'actie',readback:'terugcontrole',outcome:'uitkomst',
  measurement:'meting',learning:'leren',guard:'controle',evidence:'bewijs'
});

export const RED_KINDS=Object.freeze({
  failure:{label:'Storing',help:'Iets werkt niet. Een agent moet de oorzaak herstellen.'},
  waiting:{label:'Wacht op gegevens',help:'De techniek draait, maar er is nog niets te meten of te toetsen.'},
  permission:{label:'Wacht op toestemming',help:'Dit mag pas na een besluit, tegoed of toestemming.'},
  quality:{label:'Tegengehouden door kwaliteitseis',help:'De controle doet zijn werk. De inhoud moet beter.'},
  check:{label:'Oorzaak nagaan',help:'De bron meldt een probleem, maar nog niet welk soort.'}
});

const CAUSES=Object.freeze({
  RUNTIME_ERRORS_OPEN:['check','Er staan foutmeldingen open'],
  CHILD_CALL_FAILED:['failure','Een aanroep van een andere dienst mislukte'],
  SILENT_PUBLICATION_FAILURE:['failure','Een publicatie mislukte zonder melding'],
  EXACT_PROVIDER_PUBLICATION_PROOF_MISSING:['failure','Bewijs van plaatsing ontbreekt'],
  PUBLICATION_SCHEDULE_MISSING:['failure','De planning voor een publicatie ontbreekt'],
  BLOG_APPROVAL_RELEASE_READBACK_REQUIRED:['check','Een blog is nog niet aantoonbaar live'],
  PUBLICATION_PROOF_OVERDUE:['check','Een geplande publicatie is te laat'],
  CONTENT_LOOP_GUARD_FAILED:['check','Niet alle kanalen zijn aantoonbaar gepubliceerd'],
  UNHEALTHY_DATA_SOURCES:['check','Een gegevensbron is niet actueel'],
  FULL_CYCLE_SOURCE_UNHEALTHY:['check','Een schakel in de keten is nog niet bewezen'],
  ORIGINAL_GUARD_FAILED_REASON_UNAVAILABLE:['check','De controle faalt zonder leesbare oorzaak'],
  CALIBRATION_DEBT_OPEN:['waiting','Oude voorspellingen zijn nog niet getoetst'],
  REVENUE_NOT_VERIFIED:['waiting','Er is nog geen betaalde omzet'],
  SEARCH_IMPROVEMENT_OUTCOME_DUE:['waiting','Het effect van een zoekverbetering is nog niet gemeten'],
  SOURCE_EVIDENCE_SPARSE:['waiting','Er is nog te weinig bewijs om van te leren'],
  OUTREACH_ACTION_READBACK_DUE:['waiting','Er is nog geen bewezen contactactie'],
  CONTENT_PUBLICATION_STAGE_EVIDENCE_DUE:['waiting','Bewijs van een stap in de publicatie ontbreekt'],
  DATA_SPINE_STAGE_EVIDENCE_DUE:['waiting','Bewijs van een gegevensstap ontbreekt'],
  ORIGINAL_LOOP_STAGE_EVIDENCE_DUE:['waiting','Bewijs van een stap ontbreekt'],
  ORIGINAL_AMBER_EVIDENCE_DUE:['waiting','Het bewijs is nog niet compleet'],
  NO_AUTHORIZED_CANONICAL_EMAIL_EXECUTOR:['permission','De nieuwsbrief heeft nog geen goedgekeurde verzender'],
  NO_AUTHORIZED_LINKEDIN_ARTICLE_EXECUTOR:['permission','LinkedIn-artikelen zijn niet vrijgegeven'],
  EMAIL_CANONICAL_AUTHORIZATION_REQUIRED:['permission','Toestemming van ontvangers ontbreekt'],
  CHANNEL_CAPABILITY_PROOF_REQUIRED:['permission','Een kanaal moet opnieuw worden gekoppeld'],
  CONTENT_GENERATION_BILLING_ACTION_REQUIRED:['permission','Het tegoed voor tekst is op'],
  GLOBAL_POST_DUPLICATE_BLOCKED:['quality','Een post leek te veel op een eerdere'],
  DISTINCT_VERIFIED_STORY_REQUIRED:['quality','Er is een nieuw verhaal met bron nodig'],
  INSTAGRAM_DAILY_WINNER_REQUIRED:['quality','Er is nog geen onderwerp voor Instagram gekozen'],
  EXACT_FINAL_MEDIA_PROOF_REQUIRED:['quality','De video is nog niet goedgekeurd'],
  MIRA_FINAL_MEDIA_PROOF_REQUIRED:['quality','Mira lijkt in de video te weinig op zichzelf'],
  MIRA_UNIQUE_SOURCE_WINNER_REQUIRED:['quality','Er is een nieuw onderwerp voor Mira nodig']
});
const ORDER=['failure','check','permission','quality','waiting'];

export function explainCause(code){
  const [kind,title]=CAUSES[code]||['check','Onbekende oorzaak'];
  return {kind,title};
}
// The most urgent kind wins, so a failure is never hidden behind a waiting cause.
export function redKind(codes=[]){
  const kinds=codes.map(code=>explainCause(code).kind);
  return ORDER.find(kind=>kinds.includes(kind))||'check';
}

export const AGENT_LABELS=Object.freeze({
  seo:'Vindbaarheid',content:'Content',marketing:'Marketing',cro:'Conversie',data_science_ml:'Data en voorspellen',
  sales:'Sales',innovation:'Innovatie',engineering:'Techniek',revenue:'Omzet',operations:'Operatie',cfo:'Financiën',
  customer:'Klant',security:'Beveiliging'
});
export const HANDOFF_CAUSES=Object.freeze({
  WAIT_FIRST_CUSTOMER:['Wacht op de eerste klant','Er is nog geen betaalde opdracht. Niets repareren; werk aan de eerste klant.'],
  WAIT_ENOUGH_VISITORS:['Wacht op genoeg bezoekers','Recente proeven eindigden zonder genoeg metingen. Minder proeven, op de drukste pagina’s.'],
  MEASURE_EXISTING_CANDIDATES:['Eerst bestaande ideeën meten','Er liggen al verbeterideeën klaar. Meet of sluit die voordat er nieuwe bij komen.'],
  CAUSE_NOT_ESTABLISHED:['Oorzaak nagaan','De zendende agent levert niet. Zoek eerst de oorzaak bij die agent.']
});

// Decisions that stop a route. Source: AGENTS.md. Stopped is neither green nor an open blocker.
export const OWNER_DECISIONS=Object.freeze([
  Object.freeze({date:'2026-12-27',title:'Vault en aparte verificatiedienst',status:'Stopgezet',
    text:'Te duur zonder klanten. Agents stellen dit niet opnieuw voor en leveren via de gewone controles.'})
]);
