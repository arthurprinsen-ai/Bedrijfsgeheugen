import { readFile, writeFile } from 'node:fs/promises';
import { FORECAST_VALUE } from './forecast-value-copy.mjs';

// The last customer-facing homepage copy projection runs after the existing V18,
// product-led, localization, and coherence passes. It never creates a second hero.
const COPY = Object.freeze({
  nl: {
    headline:'<span class="mark">Weet wat jouw bedrijf vandaag nodig heeft.</span>',
    lead:'Alles vraagt aandacht. Bedrijfsgeheugen helpt je risico’s en kansen overzien, bepalen wat voorrang verdient en toetsen wat het werkelijk oplevert. Je kiest ook wat je niet hoeft te veranderen, ook als je bestaande systemen al volstaan. '+FORECAST_VALUE.nl.hero+' <strong>Onafhankelijke bedrijfsregie bovenop AFAS, Exact Online en Microsoft 365.</strong>',
    eyebrow:'BEDRIJFSGEHEUGEN · DAGELIJKSE ONDERNEMINGSSTURING',
    kicker:'Voor ondernemers die de leiding houden',
    benefitsLabel:'Wat je terugkrijgt',
    benefits:['Kansen eerder herkennen','Risico’s tijdig begrijpen','Keuzes onderbouwen','Acties met eigenaar','Effecten meten','Continu verbeteren'],
    technologyCta:'Ontdek hoe het geheugen werkt →',
    sectionHeading:'Niet alleen inzicht. <span class="mark">Van verandering naar actie en resultaat.</span>',
    sectionLead:'Een chatbot geeft antwoord. Een dashboard toont cijfers. Bedrijfsgeheugen helpt je interne en externe signalen afwegen: wat vraagt voorrang, welke opties heb je, wat het kost en wat je ervan verwacht? Soms is niets veranderen de beste keuze. Leg de actie, eigenaar en meetbare uitkomst vast voordat je verder stuurt.'
  },
  en: {
    headline:'<span class="mark">Know what your business needs today.</span>',
    lead:'Everything demands attention. Bedrijfsgeheugen helps you see risks and opportunities, choose priorities and check what your decisions deliver, even when your existing systems are enough. '+FORECAST_VALUE.en.hero+' <strong>Independent business guidance on top of AFAS, Exact Online and Microsoft 365.</strong>',
    eyebrow:'BEDRIJFSGEHEUGEN · EVERYDAY BUSINESS STEERING',
    kicker:'For owners who stay in charge',
    benefitsLabel:'What you get back',
    benefits:['Spot opportunities sooner','Understand emerging risks','Make informed decisions','Assign accountable actions','Measure real outcomes','Keep improving'],
    technologyCta:'See how the memory works →',
    sectionHeading:'Beyond insights. <span class="mark">From change to action and results.</span>',
    sectionLead:'A chatbot answers questions. A dashboard displays figures. Bedrijfsgeheugen helps weigh internal and external signals: which priority, which options, what costs and what expected value? Sometimes no change is the best option. Assign an owner and verify the actual outcome before the next decision.'
  }
});

function replaceFirstHero(input,copy) {
  const mainAt=input.search(/<main(?:\s|>)/i);
  if(mainAt<0)throw new Error('DAILY_STEERING_NO_MAIN');
  const pre=input.slice(0,mainAt), main=input.slice(mainAt);
  if(main.includes('data-bg-daily-steering-title="v2"') && main.includes('data-bg-daily-steering-copy="v2"') && main.includes(copy.headline) && main.includes(copy.lead))return input;
  const h1=/<h1\b[^>]*>[\s\S]*?<\/h1>/i.exec(main);
  if(!h1)throw new Error('DAILY_STEERING_NO_H1');
  let updated=main.replace(h1[0],'<h1 data-bg-daily-steering-title="v2">'+copy.headline+'</h1>');
  const hEnd=updated.indexOf('data-bg-daily-steering-title="v2"');
  const window=updated.slice(hEnd,hEnd+5500);
  // Early v1 put a second <p class="lead"> before the already-present .hero-sub.
  // Remove that injected copy and reuse the original hero paragraph in place.
  let nearby=window.replace(/<p\b[^>]*data-bg-daily-steering-copy=["']v1["'][^>]*>[\s\S]*?<\/p>\s*/i,'');
  const originalHero=/<p\b[^>]*class=["'][^"']*\bhero-sub\b[^"']*["'][^>]*>[\s\S]*?<\/p>/i.exec(nearby);
  const fallbackLead=/<p\b[^>]*class=["'][^"']*\blead\b[^"']*["'][^>]*>[\s\S]*?<\/p>/i.exec(nearby);
  const paragraph=originalHero||fallbackLead;
  if(paragraph){
    const attrs=(paragraph[0].match(/^<p\b([^>]*)>/i)?.[1]||' class="hero-sub"').replace(/\s+data-bg-daily-steering-copy=["']v2["']/i,'');
    nearby=nearby.replace(paragraph[0],'<p'+attrs+' data-bg-daily-steering-copy="v2">'+copy.lead+'</p>');
  } else {
    const finish=nearby.indexOf('</h1>')+5;
    if(finish<5)throw new Error('DAILY_STEERING_HERO_CONTEXT_MISSING');
    nearby=nearby.slice(0,finish)+'\n<p class="hero-sub" data-bg-daily-steering-copy="v2">'+copy.lead+'</p>'+nearby.slice(finish);
  }
  updated=updated.slice(0,hEnd)+nearby+updated.slice(hEnd+window.length);
  // Tell the entrepreneur what is delivered, before mentioning AI as technology.
  updated=updated.replace(
    /(<div\b[^>]*class=["'][^"']*\bhero-kicker\b[^"']*["'][^>]*>\s*(?:<span\b[^>]*><\/span>)?\s*)[^<]*(<\/div>)/i,
    (_,a,z)=>a+copy.kicker+z
  );
  return pre+updated;
}

function positionPowerhouse(input,copy) {
  const section=/<section\b[^>]*data-section=["']ai-ecosysteem["'][^>]*>[\s\S]*?<\/section>/i.exec(input);
  if(!section)return input;
  if(section[0].includes('data-bg-daily-steering-ecosystem="v2"') && section[0].includes(copy.sectionLead))return input;
  let s=section[0];
  s=s.replace(/<h2\b([^>]*)>[\s\S]*?<\/h2>/i,(_,attrs)=>'<h2'+attrs+'>'+copy.sectionHeading+'</h2>');
  s=s.replace(/(<span\b[^>]*class=["'][^"']*(?:eyebrow|bg-ai-eyebrow)[^"']*["'][^>]*>)[\s\S]*?(<\/span>)/i,(_,a,z)=>a+copy.eyebrow+z);
  s=s.replace(/<p\b([^>]*class=["'][^"']*(?:lead|bg-ai-lead)[^"']*["'][^>]*)>[\s\S]*?<\/p>/i,(_,attrs)=>'<p'+attrs+'>'+copy.sectionLead+'</p>');
  const benefits='<div class="bg-ai-agents" aria-label="'+copy.benefitsLabel+'">'+copy.benefits.map(x=>'<span>'+x+'</span>').join('')+'</div>';
  s=s.replace(/<div\b[^>]*class=["'][^"']*\bbg-ai-agents\b[^"']*["'][^>]*aria-label=["'](?:Voorbeelden van AI-agents|Examples of AI agents)["'][^>]*>[\s\S]*?<\/div>/i,benefits);
  s=s.replace(/(<a\b[^>]*href=["'](?:https:\/\/www\.bedrijfsgeheugen\.nl)?\/ai-ecosysteem["'][^>]*>)[\s\S]*?(<\/a>)/i,(_,a,z)=>a+copy.technologyCta+z);
  if(s.includes('data-bg-daily-steering-ecosystem="v1"'))s=s.replace('data-bg-daily-steering-ecosystem="v1"','data-bg-daily-steering-ecosystem="v2"');
  else if(!s.includes('data-bg-daily-steering-ecosystem="v2"'))s=s.replace(/^<section\b/, '<section data-bg-daily-steering-ecosystem="v2"');
  return input.replace(section[0],s);
}


/**
 * Present the actual buyer decision before the platform architecture.
 * Static explanatory copy only: never project sample revenue, claims or simulated ROI.
 * The same final Netlify pipeline renders Dutch and English variants.
 */
const VALUE_FIRST = Object.freeze({
  nl: {
    eyebrow:'VOOR ONDERNEMERS · NIET VOOR DASHBOARDS',
    title:'Wat levert een betere beslissing jouw bedrijf op?',
    intro:'Je wilt meer grip op omzet, winst, klanten en tijd. Bedrijfsgeheugen helpt zien wat aandacht vraagt, kiezen wat je als eerste verbetert en controleren wat het werkelijk oplevert.',
    cards:[
      ['Meer omzet','Zie welke klant- en verkoopprocessen aandacht verdienen. Een kans is nog geen extra order.'],
      ['Minder verspilling','Ontdek dubbel werk, vertragingen en kennisafhankelijkheid. Een besparingsschatting is nog geen besparing.'],
      ['Bewijs van verbetering','Volg wat is voorgesteld, goedgekeurd, uitgevoerd en met betrouwbare brongegevens bevestigd.']
    ],
    proof:'Transparant over bewijs: de publieke portaalweergave kan voorbeeldgegevens bevatten. Je eigen resultaten worden pas getoond wanneer je bent ingelogd en de bronnen zijn gecontroleerd.',
    primary:'Ontdek gratis jouw bedrijfslekken →',secondary:'Bekijk hoe het portaal werkt →'
  },
  en: {
    eyebrow:'FOR BUSINESS OWNERS · NOT MORE DASHBOARDS',
    title:'What does a better decision deliver for your business?',
    intro:'You want a clearer view of revenue, profit, customers and time. Bedrijfsgeheugen helps identify what matters, choose the next improvement and verify the actual result.',
    cards:[
      ['Grow revenue','See where customer and sales processes need attention. An opportunity is not a paid order.'],
      ['Reduce waste','Find duplicated work, delays and critical knowledge dependencies. Estimated savings are not realised savings.'],
      ['Prove improvement','Track what was proposed, approved, executed and verified against reliable source data.']
    ],
    proof:'Evidence matters: public portal views may contain sample data. Your own results appear only after authentication and source verification.',
    primary:'Start your free business scan →',secondary:'See how the portal works →'
  }
});
const valueEscape = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export function insertEntrepreneurValueFirst(html,locale='nl'){
  const content=VALUE_FIRST[locale];
  if(!content)throw new Error('VALUE_FIRST_LOCALE_UNSUPPORTED');
  const prior=/<section\b[^>]*data-bg-business-value-first=["']v1["'][^>]*>[\s\S]*?<\/section>/i.exec(html);
  const main=/<main\b[^>]*>/i.exec(html);
  if(!main)throw new Error('VALUE_FIRST_NO_MAIN');
  const cards=content.cards.map(([title,body])=>'<article class="bgvf-card"><h3>'+valueEscape(title)+'</h3><p>'+valueEscape(body)+'</p></article>').join('');
  const section=`<section class="bgvf" data-bg-business-value-first="v1" aria-labelledby="bgvf-title">
<style>
.bgvf{background:#11233e;color:#fff;padding:clamp(2.2rem,5vw,4.2rem) 1.25rem}
.bgvf-inner{max-width:72rem;margin:0 auto}
.bgvf-kicker{display:block;color:#b9d6ff;font-size:.78rem;font-weight:800;letter-spacing:.09em}
.bgvf h2{color:#fff;max-width:850px;font-size:clamp(1.9rem,4.6vw,3.35rem);line-height:1.1;letter-spacing:-.035em;margin:.8rem 0}
.bgvf-intro{max-width:770px;color:#e6effc;font-size:clamp(1rem,1.9vw,1.19rem);line-height:1.6}
.bgvf-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:1.75rem 0}
.bgvf-card{background:#fff;color:#152b43;padding:1.3rem;border-radius:15px;min-width:0}
.bgvf-card h3{font-size:1.18rem;color:#132944;margin:0 0 .55rem}
.bgvf-card p{color:#38506b;font-size:.94rem;line-height:1.55;margin:0}
.bgvf-proof{max-width:850px;padding-left:14px;border-left:3px solid #a4d5ef;color:#d8e8f7;font-size:.88rem;line-height:1.55}
.bgvf-actions{display:flex;flex-wrap:wrap;gap:11px;margin-top:1.3rem}
.bgvf-actions a{min-height:48px;display:inline-flex;align-items:center;justify-content:center;border-radius:10px;padding:12px 18px;background:#ffdf66;color:#14213b!important;text-decoration:none;font-weight:800}
.bgvf-actions a.secondary{background:transparent;color:#fff!important;border:1px solid #a7b8d1}
.bgvf-actions a:focus-visible{outline:3px solid #fff;outline-offset:4px}
@media(max-width:750px){.bgvf-cards{grid-template-columns:1fr}.bgvf-actions a{width:100%}}
/* Keep the original consent choices visible but out of the main H1 hit area on tablet.
   This is presentation-only: no auto-consent, hidden banner, changed storage or lowered browser gate. */
@media(min-width:620px) and (max-width:900px){html body #bgCookie{width:min(320px,calc(100vw - 2rem));max-width:320px;left:auto;right:1rem;margin:0}}
</style>
<div class="bgvf-inner"><span class="bgvf-kicker">${valueEscape(content.eyebrow)}</span>
<h2 id="bgvf-title">${valueEscape(content.title)}</h2><p class="bgvf-intro">${valueEscape(content.intro+' '+FORECAST_VALUE[locale].method+' '+FORECAST_VALUE[locale].example)}</p>
<div class="bgvf-cards">${cards}</div>
<p class="bgvf-proof">${valueEscape(content.proof+' '+FORECAST_VALUE[locale].proof)}</p>
<div class="bgvf-actions"><a href="https://www.bedrijfsgeheugen.nl/zelfscan" data-bg-conversion="bedrijfslek">${valueEscape(content.primary)}</a><a class="secondary" href="https://www.bedrijfsgeheugen.nl/product">${valueEscape(content.secondary)}</a></div></div></section>`;
  if(prior)return prior[0]===section?html:html.replace(prior[0],section);
  // The production hero is a <div class="wrap hero"> after the first
  // predictive <section>. Never insert ahead of the real H1: it changes the
  // first-screen visibility ratio across every viewport.
  const mainOpenEnd=main.index+main[0].length;
  const body=html.slice(mainOpenEnd);
  // Match a complete CSS class token, not hero-copy/hero-card. The actual
  // public homepage uses <div class="wrap hero">.
  const heroDiv=Array.from(body.matchAll(/<div\b[^>]*class=["'][^"']*["'][^>]*>/gi))
    .find(match => /\bclass=["']([^"']*)["']/i.exec(match[0])?.[1].split(/\s+/).includes('hero'));
  let at=-1;
  let heroStart=-1;
  if(heroDiv){
    heroStart=mainOpenEnd+heroDiv.index;
    const start=mainOpenEnd+heroDiv.index+heroDiv[0].length;
    const divTokens=/<div\b[^>]*>|<\/div\s*>/gi;
    divTokens.lastIndex=start;
    let depth=1; let token;
    while((token=divTokens.exec(html)) && depth>0){
      depth+=/^<\/div/i.test(token[0])?-1:1;
      if(depth===0)at=divTokens.lastIndex;
    }
    if(depth!==0)throw new Error('VALUE_FIRST_HERO_DIV_UNCLOSED');
  }
  if(at<0){
    // Compact and test-only fragments can have a section hero or a plain H1.
    const heroSection=/<section\b[^>]*class=["'][^"']*\bhero\b[^"']*["'][^>]*>/i.exec(body);
    if(heroSection){
      const heroEnd=html.indexOf('</section>',mainOpenEnd+heroSection.index);
      if(heroEnd<0)throw new Error('VALUE_FIRST_HERO_SECTION_UNCLOSED');
      at=heroEnd+'</section>'.length;
    }else{
      const h1=/<h1\b[^>]*>[\s\S]*?<\/h1>/i.exec(body);
      if(!h1)throw new Error('VALUE_FIRST_NO_HERO_H1');
      at=mainOpenEnd+h1.index+h1[0].length;
    }
  }
  // The homepage currently includes a technical strategy panel before the
  // first business-owner hero. Move every *complete preceding section* after
  // the hero: the h1 must be in the first fold, but all prior explanatory
  // content, predictions and uncertainty warnings must remain accessible.
  // Do not adjust visual thresholds, hide banners or drop source material.
  if(heroStart>mainOpenEnd){
    const beforeHero=html.slice(mainOpenEnd,heroStart);
    if(beforeHero.trim()){
      // Comments are not part of the supported movable section grammar. Reject
      // them rather than partially stripping nested comment delimiters.
      if(beforeHero.includes('<!--')||beforeHero.includes('-->'))throw new Error('VALUE_FIRST_PRE_HERO_COMMENT_UNSUPPORTED');
      const onlySections=beforeHero.replace(/<section\b[^>]*>[\s\S]*?<\/section>/gi,'').trim();
      if(onlySections)throw new Error('VALUE_FIRST_PRE_HERO_UNSUPPORTED_MARKUP');
      if(/<h1\b/i.test(beforeHero))throw new Error('VALUE_FIRST_PRE_HERO_ALREADY_HAS_H1');
      const heroMarkup=html.slice(heroStart,at);
      return html.slice(0,mainOpenEnd)+'\n'+heroMarkup+'\n'+section+'\n'+beforeHero+'\n'+html.slice(at);
    }
  }
  return html.slice(0,at)+'\n'+section+'\n'+html.slice(at);
}

export function applyDailySteeringPositioning(html,locale='nl') {
  const copy=COPY[locale];
  if(!copy)throw new Error('DAILY_STEERING_LOCALE_UNSUPPORTED');
  const hero=replaceFirstHero(String(html||''),copy);
  return insertEntrepreneurValueFirst(positionPowerhouse(hero,copy),locale);
}

export async function updateDailySteeringFiles(root='.') {
  const results=[];
  for(const [locale,relative] of [['nl','index.html'],['en','en/index.html']]) {
    const file=root+'/'+relative;
    const html=await readFile(file,'utf8');
    const next=applyDailySteeringPositioning(html,locale);
    if(next!==html)await writeFile(file,next,'utf8');
    results.push({locale,file,changed:next!==html,hero:next.includes('data-bg-daily-steering-title="v1"'),ecosystem:next.includes('data-bg-daily-steering-ecosystem="v1"')});
  }
  return results;
}

if(process.argv[1]&&import.meta.url.endsWith(process.argv[1].replace(/\\/g,'/'))){
  console.log(JSON.stringify(await updateDailySteeringFiles()));
}
