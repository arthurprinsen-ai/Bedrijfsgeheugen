import { readFile, writeFile, glob } from 'node:fs/promises';
import { normalizeConsultationLinks } from './finalize-site-contracts.mjs';
import { AGENT_DISPLAY } from '../../portal-v2/modules/agent-passports.js';

// Shared role names are presentation metadata from the existing passport module.
const exampleRoleIds=['cfo','sales','operations','security','innovation'];
const publicRoleExamples=locale=>new Intl.ListFormat(locale,{style:'long',type:'conjunction'}).format(exampleRoleIds.map(id=>AGENT_DISPLAY[id][locale==='en'?4:0]));

const ORIGIN='https://www.bedrijfsgeheugen.nl';
const STYLE='/assets/site-coherence-v1.css?v=20261001';

function routeFor(path){
  const p=String(path).replace(/\\/g,'/');
  if(p==='index.html') return '/';
  if(p.endsWith('/index.html')) return '/'+p.slice(0,-'index.html'.length);
  return '/'+p.replace(/\.html$/,'');
}

function fixContactLinks(html){
  return String(html)
    .replace(/href=(["'])https:\/\/www\.bedrijfsgeheugen\.nl\/#contact\1/gi,'href=$1https://www.bedrijfsgeheugen.nl/contact$1')
    .replace(/href=(["'])\/#contact\1/gi,'href=$1/contact$1')
    .replace(/href=(["'])\/en\/#contact\1/gi,'href=$1/en/contact$1')
    .replace(/href=(["'])#contact\1/gi,'href=$1/contact$1')
    .replace(/href=(["'])https:\/\/bedrijfsgeheugen\.nl\/#contact\1/gi,'href=$1https://www.bedrijfsgeheugen.nl/contact$1');
}

function markRoute(html,route){
  const safe=route.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
  if(/<body\b[^>]*data-bg-route=/i.test(html)){
    return html.replace(/(<body\b[^>]*data-bg-route=)(["'])[^"']*\2/i,`$1"${safe}"`);
  }
  return html.replace(/<body\b([^>]*)>/i,`<body$1 data-bg-route="${safe}">`);
}

function ensureStyle(html){
  if(html.includes('site-coherence-v1.css')) return html;
  return html.replace('</head>',`<link rel="stylesheet" href="${STYLE}">\n</head>`);
}

const productTruth=`
<section class="bg-product-truth-v1" data-bg-product-truth-v1 aria-labelledby="bg-product-truth-title">
  <div class="bg-product-truth-wrap">
    <span class="bg-product-truth-kicker">ZO WERKT BEDRIJFSGEHEUGEN</span>
    <h2 id="bg-product-truth-title">Eén platform. Drie lagen die samenwerken.</h2>
    <p class="bg-product-truth-lead">Je ziet wat er speelt, zet inzicht om in concrete acties en voert die uit in de systemen die je al gebruikt. Inzicht, AI-medewerkers en koppelingen verbinden informatie, acties en aantoonbare resultaten.</p>
    <div class="bg-product-truth-grid">
      <article><span>Zien &amp; begrijpen</span><h3>Bedrijfsinzicht</h3><p>Bedrijfsdata, kennis, benchmarks en externe signalen worden samengebracht tot actuele context, prioriteiten en managementinformatie.</p></article>
      <article><span>Beslissen &amp; uitvoeren</span><h3>AI-medewerkers</h3><p>Inzichten worden vertaald naar taken, workflows en acties met eigenaarschap, goedkeuringen, bewijs en terugkoppeling.</p></article>
      <article><span>Verbinden &amp; automatiseren</span><h3>Systeemkoppelingen</h3><p>AFAS, Exact, Microsoft 365, webshops, CRM en API's sluiten aan op dezelfde gegevens- en uitvoeringslaag.</p></article>
    </div>
    <article data-agent-explanation-v1><h3>Hoe werken AI-medewerkers?</h3><p>Een AI-medewerker gebruikt informatie waarop hij toegang heeft, volgt afgesproken werkinstructies en voert toegestane taken uit. Bij belangrijke beslissingen blijft menselijke goedkeuring waar nodig vereist. Het portaal maakt zichtbaar welke activiteit is waargenomen. Resultaat, onafhankelijke controle en verbeteringen worden pas als bewezen getoond wanneer daar controleerbare gegevens voor zijn.</p><p><strong>Mijn AI-medewerkers:</strong> voorbeelden zijn ${publicRoleExamples('nl')}. De rolbeschrijving vertelt wat een medewerker kan onderzoeken; pas geregistreerde, toegestane activiteit toont dat deze voor jouw bedrijf heeft gewerkt.</p><p><strong>Voorbeeld:</strong> de financieel adviseur signaleert een mogelijke kostenbesparing. De informatiebron en vervolgactie zijn zichtbaar. Een geschatte besparing is niet automatisch gerealiseerde waarde; die wordt pas vastgesteld na meting. Rechten en menselijke goedkeuring blijven leidend.</p></article>
    <div class="bg-product-model" aria-label="Zo werkt Bedrijfsgeheugen">
      <div class="bg-product-node"><small>1</small><b>Bronnen</b><span>Data · kennis · systemen</span></div><i>→</i>
      <div class="bg-product-node"><small>2</small><b>Inzicht</b><span>Context · kansen · risico's</span></div><i>→</i>
      <div class="bg-product-node"><small>3</small><b>AI-medewerkers</b><span>Besluiten · taken · workflows</span></div><i>→</i>
      <div class="bg-product-node"><small>4</small><b>Koppelingen</b><span>AFAS · Exact · M365 · API</span></div><i>→</i>
      <div class="bg-product-node accent"><small>5</small><b>Resultaat</b><span>Bewijs · impact · leren</span></div>
    </div>
    <div class="bg-product-ai-links"><b>Verder met AI:</b><a href="https://www.bedrijfsgeheugen.nl/ai-modelwijzer">AI-modelwijzer</a><a href="https://www.bedrijfsgeheugen.nl/ai-capability-model">AI-capabilitymodel</a><a href="https://www.bedrijfsgeheugen.nl/ai-adoptie">AI-adoptie</a><a href="https://www.bedrijfsgeheugen.nl/ai-governance">AI-governance</a><a href="https://www.bedrijfsgeheugen.nl/ai-act">AI Act</a><a href="https://www.bedrijfsgeheugen.nl/data-soevereiniteit">Data-soevereiniteit</a></div>
    <div class="bg-product-truth-loop" aria-label="Van informatie naar aantoonbaar resultaat">
      <b>Data</b><i>→</i><b>Context</b><i>→</i><b>Inzicht</b><i>→</i><b>Besluit</b><i>→</i><b>Actie</b><i>→</i><b>Bewijs</b><i>→</i><b>Leren</b>
    </div>
    <div class="bg-product-truth-actions">
      <a class="primary" href="https://www.bedrijfsgeheugen.nl/prijzen">Bekijk pakketten →</a>
      <a href="https://www.bedrijfsgeheugen.nl/portaal-demo">Bekijk interactieve portaal-demo</a>
      <a href="https://www.bedrijfsgeheugen.nl/systemen-koppelen">Bekijk koppelingen</a>
    </div>
  </div>
</section>`;

const productTruthEn=`
<section class="bg-product-truth-v1" data-bg-product-truth-v1 aria-labelledby="bg-product-truth-title">
  <div class="bg-product-truth-wrap">
    <span class="bg-product-truth-kicker">HOW BEDRIJFSGEHEUGEN WORKS</span>
    <h2 id="bg-product-truth-title">One platform. Three layers working together.</h2>
    <p class="bg-product-truth-lead">See what is happening, turn insight into concrete actions and execute them in the systems you already use. Insights, AI employees and integrations connect information, actions and verifiable outcomes.</p>
    <div class="bg-product-truth-grid">
      <article><span>See &amp; understand</span><h3>Business insights</h3><p>Company data, knowledge, benchmarks and external signals become current context, priorities and management intelligence.</p></article>
      <article><span>Decide &amp; execute</span><h3>AI employees</h3><p>Insights become tasks, workflows and actions with ownership, approvals, evidence and outcome readback.</p></article>
      <article><span>Connect &amp; automate</span><h3>System integrations</h3><p>AFAS, Exact, Microsoft 365, webshops, CRM and APIs connect to the same data and execution layer.</p></article>
    </div>
    <article data-agent-explanation-v1><h3>How do AI employees work?</h3><p>An AI employee uses information it is allowed to access, follows agreed instructions and carries out authorized tasks. Important decisions require human approval where applicable. The portal shows observed activity. Outcomes, independent checks and improvements are only shown as proven when supported by verifiable evidence.</p><p><strong>My AI employees:</strong> examples include ${publicRoleExamples('en')}. A role description explains the potential remit; only recorded authorized activity shows that an employee has worked for your company.</p><p><strong>Example:</strong> a financial adviser identifies a possible cost saving. The information source and next action are visible. An estimate is not automatically realized value; that requires measurement. Permissions and human approval remain in force.</p></article>
    <div class="bg-product-model" aria-label="How Bedrijfsgeheugen works">
      <div class="bg-product-node"><small>1</small><b>Sources</b><span>Data · knowledge · systems</span></div><i>→</i>
      <div class="bg-product-node"><small>2</small><b>Insights</b><span>Context · opportunities · risks</span></div><i>→</i>
      <div class="bg-product-node"><small>3</small><b>AI employees</b><span>Decisions · tasks · workflows</span></div><i>→</i>
      <div class="bg-product-node"><small>4</small><b>Integrations</b><span>AFAS · Exact · M365 · API</span></div><i>→</i>
      <div class="bg-product-node accent"><small>5</small><b>Outcome</b><span>Evidence · impact · learning</span></div>
    </div>
    <div class="bg-product-ai-links"><b>Explore AI:</b><a href="https://www.bedrijfsgeheugen.nl/en/ai-modelwijzer">AI model guide</a><a href="https://www.bedrijfsgeheugen.nl/en/ai-capability-model">AI capability model</a><a href="https://www.bedrijfsgeheugen.nl/en/ai-adoptie">AI adoption</a><a href="https://www.bedrijfsgeheugen.nl/en/ai-governance">AI governance</a><a href="https://www.bedrijfsgeheugen.nl/en/ai-act">AI Act</a><a href="https://www.bedrijfsgeheugen.nl/en/data-soevereiniteit">Data sovereignty</a></div>
    <div class="bg-product-truth-loop" aria-label="From information to verifiable outcome">
      <b>Data</b><i>→</i><b>Context</b><i>→</i><b>Insights</b><i>→</i><b>Decision</b><i>→</i><b>Action</b><i>→</i><b>Evidence</b><i>→</i><b>Learning</b>
    </div>
    <div class="bg-product-truth-actions">
      <a class="primary" href="https://www.bedrijfsgeheugen.nl/en/prijzen">View plans →</a>
      <a href="https://www.bedrijfsgeheugen.nl/portaal-demo">View interactive portal demo</a>
      <a href="https://www.bedrijfsgeheugen.nl/en/systemen-koppelen">View integrations</a>
    </div>
  </div>
</section>`;

function ensureProductTruth(html,route){
  if(!['/product','/en/product'].includes(route)) return html;
  const section=route==='/en/product'?productTruthEn:productTruth;

  // Never create a second hero. The build pipeline can rewrite /product before this
  // finalizer runs, so anchor the product model inside the customer narrative.
  // Prefer replacing the legacy "website/portal parity" implementation section.
  // Keep the match inside one section. The previous broad expression could start
  // at the page hero and consume the real H1 when the legacy phrase appeared in
  // a later section after build-time transformations.
  const legacySection=/<section\b[^>]*>(?:(?!<section\b)[\s\S]){0,2500}?(?:Website en portaal spreken nu dezelfde taal\.|Website and portal now speak the same language\.)(?:(?!<section\b)[\s\S])*?<\/section>/i;
  if(legacySection.test(html)){
    return html.replace(legacySection,section);
  }

  // The exact generated model already present is current; no duplicate or whitespace churn.
  if(html.includes(section) && (html.match(/data-bg-product-truth-v1/g)||[]).length===1) return html;

  // Remove an older injected truth block before relocating it.
  html=html.replace(/<section\b[^>]*data-bg-product-truth-v1[^>]*>[\s\S]*?<\/section>/i,'');

  // Put the model after the actual page hero, whatever class the build produced.
  const mainStart=html.search(/<main\b[^>]*>/i);
  if(mainStart<0) return html;
  const afterMain=html.slice(mainStart);
  const firstSection=afterMain.match(/<section\b[^>]*>[\s\S]*?<\/section>/i);
  if(firstSection){
    const at=mainStart+(firstSection.index||0)+firstSection[0].length;
    return html.slice(0,at)+'\n'+section+'\n'+html.slice(at);
  }
  const main=html.match(/<main\b[^>]*>/i);
  const at=(main.index||0)+main[0].length;
  return html.slice(0,at)+'\n'+section+'\n'+html.slice(at);
}

function failKnownBroken(html,path){
  const bad=[
    /href=(["'])#contact\1/i,
    /href=(["'])\/#contact\1/i,
    /href=(["'])https:\/\/www\.bedrijfsgeheugen\.nl\/#contact\1/i
  ];
  for(const re of bad) if(re.test(html)) throw new Error(`Broken contact navigation remains in ${path}`);
}

const files=[];
for await (const p of glob('*.html')) files.push(p);
for await (const p of glob('blog/**/index.html')) files.push(p);
for await (const p of glob('en/**/*.html')) files.push(p);
for await (const p of glob('*-ai-modellen/index.html')) files.push(p);
for await (const p of glob('*-vs-*/index.html')) files.push(p);

let changed=0;
for(const path of [...new Set(files)]){
  if(path.startsWith('portal-v2/')) continue;
  let html;
  try{html=await readFile(path,'utf8')}catch{continue}
  if(!/<html\b/i.test(html)||!/<body\b/i.test(html)) continue;
  const route=routeFor(path);
  let next=normalizeConsultationLinks(fixContactLinks(html));
  next=markRoute(next,route);
  next=ensureStyle(next);
  next=ensureProductTruth(next,route);
  failKnownBroken(next,path);
  if(next!==html){await writeFile(path,next,'utf8');changed++}
}
console.log(`Website coherence v1 applied to ${changed} pages`);
