import { readFile } from 'node:fs/promises';
import { glob } from 'node:fs/promises';
import { writeFile } from 'node:fs/promises';
import { leesSchil, bouwPagina, zetKop, kruimelpad, INHOUD_CSS } from './bouw-v18-chrome.mjs';
import { INTERACTIE_CSS, INTERACTIE_JS, ORGANISATIE_SCHEMA, EXTRA_HTML, mensenblok, volgendeStap, VOLGENDE_CSS , GEGEVENS, LOCATIE_SCHEMA} from './v18-verrijking.mjs';
import { VERVANGEN } from './v18-views-lijst.mjs';
import { zoekwoordVoor, titelVoor } from './zoekwoorden.mjs';
import { knoppenNaarLinks, HERO_URL, routerLaatLinksDoor } from './bouw-v18-chrome.mjs';
import { BEWEGING_CSS, BEWEGING_JS, vergelijker, maakBeweeglijk } from './v18-beweging.mjs';
import { MODULE_CSS, MODULE_JS, PORTAALBEELD, hoofdletterMerk, SPEELS_CSS, SPEELS_JS, LEK, VERTREK,
         VRAAGBALK, VRAAG_CSS, VRAAG_JS, CONTEXT_CSS, CONTEXT_JS, RING, rolblok, bouwModules } from './v18-modules.mjs';


// de gegevensbalk komt boven de kop; één keer, ook als de stap vaker draait
function metGegevens(html) {
  // let op: de opmaak met .bgx-gegevens staat al in de pagina, dus controleren
  // op het element zelf — anders slaat deze stap zichzelf over
  if (html.includes('<div class="bgx-gegevens">')) return html;
  return html.replace('<header class="v17-header"', '<header class="v17-header"')
             .replace('</body>', LOCATIE_SCHEMA + '\n</body>');
}

// Zet elke contentpagina in dezelfde v18-schil: kop, navigatie, videoband,
// kruimelpad, voet en opmaak. Titel, omschrijving, canoniek en het zoekwoord
// blijven van de pagina zelf — die zijn per pagina bepaald in de zoekwoordstrategie.
//
// Draait tijdens de build, ná bouw-v18-production.mjs. De bestanden in de repo
// blijven de leesbare bron; de v18-schil komt er in de build omheen.

// deze staan al in v18 of horen geen sitekop te hebben
const OVERSLAAN = new Set([
  'index.html', 'prototype-v18-stable.html', 'prijzen.html', 'cases.html',
  'index-oud.html',
  'klantportaal.html', 'klantportaal-demo.html', 'klant-login.html',
  'pakketadvies.html', 'portaal-demo.html'
]);

// de pagina's die de v18-build zelf schrijft dragen de schil al
for (const p of JSON.parse(await readFile('site/inhoudspaginas.json', 'utf8'))) {
  OVERSLAAN.add(p.bestand);
}
// en de weergaven uit de navigatie: die zijn hun eigen pagina geworden
for (const b of VERVANGEN) OVERSLAAN.add(b);

const schil = await leesSchil('index.html');
const basisCss = await readFile('assets/stijl.css', 'utf8');

const bestanden = [];
for await (const p of glob('*.html')) if (!OVERSLAAN.has(p)) bestanden.push(p);
for await (const p of glob('blog/*/index.html')) bestanden.push(p);
// de blogindex zelf valt buiten beide patronen hierboven
if (!OVERSLAAN.has('blog/index.html')) bestanden.push('blog/index.html');
bestanden.sort();

function tussen(html, patroon) {
  const m = html.match(patroon);
  return m ? m[1].trim() : '';
}

function padVan(bestand) {
  if (bestand.endsWith('/index.html')) return '/' + bestand.slice(0, -'index.html'.length);
  return '/' + bestand.replace(/\.html$/, '');
}

// het kruimelpad van de pagina zelf overnemen; anders er een afleiden
function kruimelsVan(html, bestand) {
  // Commercial integration pages historically carried a stale AI breadcrumb before
  // their canonical Koppelingen breadcrumb. Prefer the final page-owned trail.
  const trails = [...html.matchAll(/<nav class="bgkruim"[^>]*>([\s\S]*?)<\/nav>/g)];
  const integrationOwner = new Set(['exact-online-koppeling.html', 'twinfield-koppeling.html', 'api-koppeling-laten-maken.html']).has(bestand);
  const blok = integrationOwner ? trails.at(-1) : trails[0];
  if (blok) {
    const schakels = [...blok[1].matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>|<span aria-current="page">([\s\S]*?)<\/span>/g)]
      .map(m => m[3] !== undefined
        ? { naam: m[3].replace(/<[^>]+>/g, '').trim() }
        : { url: m[1], naam: m[2].replace(/<[^>]+>/g, '').trim() });
    if (schakels.length) return schakels;
  }
  const h1 = tussen(html, /<h1[^>]*>([\s\S]*?)<\/h1>/).replace(/<[^>]+>/g, '').trim();
  const naam = h1 || padVan(bestand).replace(/\//g, '').replace(/-/g, ' ');
  if (bestand.startsWith('blog/')) {
    return [{ naam: 'Home', url: '/' }, { naam: 'Blog', url: '/blog/' }, { naam }];
  }
  return [{ naam: 'Home', url: '/' }, { naam }];
}

let goed = 0;
const fouten = [];

for (const bestand of bestanden) {
  const oud = await readFile(bestand, 'utf8');
  try {
    const canoniek = tussen(oud, /<link rel="canonical" href="([^"]+)"/i)
      || 'https://www.bedrijfsgeheugen.nl' + padVan(bestand);
    await bouwPagina({
      schil, basisCss, bestand, doel: bestand,
      titel: tussen(oud, /<title>([\s\S]*?)<\/title>/i),
      omschrijving: tussen(oud, /<meta name="description" content="([^"]*)"/i),
      canoniek,
      zoekwoord: tussen(oud, /<meta name="bg-zoekwoord" content="([^"]*)"/i),
      kruimels: kruimelsVan(oud, bestand)
    });
    // De schil neemt de robots-tag van de homepage mee. Een pagina die bewust
    // niet in zoekmachines hoort, houdt haar eigen keuze.
    const robots = tussen(oud, /<meta name="robots" content="([^"]*)"/i);
    // afsluiten.html krijgt haar eigen noindex terug in checkout-build-integrity.
    if (/noindex/i.test(robots) && bestand !== 'afsluiten.html') {
      const nieuw = await readFile(bestand, 'utf8');
      await writeFile(bestand, nieuw.replace(/<meta name="robots" content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${robots}">`), 'utf8');
    }
    // The shell replaces the whole head. Keep the article dates, otherwise an
    // updated article falls back to its publication date.
    const articleDates = [...oud.matchAll(/<meta property="article:(?:published|modified)_time" content="\d{4}-\d{2}-\d{2}[^"]*"\s*\/?>/gi)].map(m => m[0]);
    if (articleDates.length) {
      const withShell = await readFile(bestand, 'utf8');
      const missing = articleDates.filter(tag => !withShell.includes(tag));
      if (missing.length) await writeFile(bestand, withShell.replace('</title>', () => '</title>\n' + missing.join('\n')), 'utf8');
    }
    goed++;
  } catch (e) {
    fouten.push(`${bestand}: ${e.message}`);
  }
}

// ── de pagina's die de v18-build zelf schrijft: deelkaarten en kruimelpad ──
// Zij erven de kop en voet al, maar dragen de og-tags van de homepage en
// hebben geen kruimelpad. Dat trekken we hier recht.
const v18Paginas = [
  ...JSON.parse(await readFile('site/inhoudspaginas.json', 'utf8')).map(p => ({ bestand: p.bestand, pad: p.pad, naam: p.h1 || p.kicker })),
];

for (const p of v18Paginas) {
  let html;
  try { html = await readFile(p.bestand, 'utf8'); } catch { continue; }
  const titel = tussen(html, /<title>([\s\S]*?)<\/title>/i);
  const omschrijving = tussen(html, /<meta name="description" content="([^"]*)"/i);
  const canoniek = tussen(html, /<link rel="canonical" href="([^"]+)"/i) || 'https://www.bedrijfsgeheugen.nl' + p.pad;

  const eigenZoekwoord = zoekwoordVoor(p.bestand);
  html = zetKop(html, titelVoor(p.bestand) || titel, omschrijving, canoniek, eigenZoekwoord);
  if (!eigenZoekwoord) html = html.replace(/<meta name="bg-zoekwoord"[^>]*>\s*/g, '');

  if (!html.includes('inhoud-kruim')) {
    const mainStart = html.indexOf('<main');
    const na = html.indexOf('>', mainStart) + 1;
    html = html.slice(0, na)
      + kruimelpad([{ naam: 'Home', url: '/' }, { naam: p.naam }])
      + html.slice(na);
    html = html.replace('</head>', INHOUD_CSS + '\n</head>');
  }
  // zonder h1 weet Google niet waar de pagina over gaat: de eerste h2 wordt kop
  if (!/<h1[\s>]/.test(html)) {
    html = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/, (heel, attrs, inhoud) => `<h1${attrs}>${inhoud}</h1>`);
  }
  html = knoppenNaarLinks(html);
  if (!html.includes('v18-interactie-js')) {
    html = html.replace(/<img[^>]*portal-v18-full\.png[^>]*>/g, PORTAALBEELD);
    html = html.replace('</head>', INTERACTIE_CSS + '\n' + VOLGENDE_CSS + '\n' + MODULE_CSS + '\n</head>');
    html = html.replace('</main>', '<section class="inhoud-body"><div class="wrap">' + volgendeStap(false) + mensenblok(false) + '</div></section></main>');
    html = html.replace('</body>', EXTRA_HTML + '\n' + INTERACTIE_JS + '\n' + MODULE_JS + '\n' + ORGANISATIE_SCHEMA + '\n</body>');
  }
  html = hoofdletterMerk(html);
  await writeFile(p.bestand, html, 'utf8');
}

// De homepage houdt haar eigen beweging, maar krijgt wel dezelfde speelse laag
// als de rest: het lek-geeltje, de geeltjes bij 'geheugen' of vijf tikken op het
// woordmerk, de gloed onder de muis, de leesbalk en de knop terug naar boven.
// Zonder dit voelt de homepage anders aan dan elke pagina die erop volgt.
{
  let home = await readFile('index.html', 'utf8');
  home = home.replace(/<img[^>]*portal-v18-full\.png[^>]*>/g, PORTAALBEELD);
  if (!home.includes('v18-modules')) {
    home = home.replace('</head>', MODULE_CSS + '\n</head>').replace('</body>', MODULE_JS + '\n</body>');
  }
  if (!home.includes('v18-speels')) {
    home = home.replace('</head>', SPEELS_CSS + '\n</head>');
    home = home.replace('</main>', VERTREK + '</main>');
    // rust (besluit 17 nov): de gele LEK-teller staat alleen op /frisse-blik en /prijzen, niet op de homepage
    home = home.replace('</body>', EXTRA_HTML + '\n' + SPEELS_JS + '\n' + INTERACTIE_JS + '\n</body>');
  }
  if (!home.includes('"@type":"Organization"')) {
    home = home.replace('</body>', ORGANISATIE_SCHEMA + '\n</body>');
  }
  // dezelfde skyline als op de rest van de site
  home = home.replace(/\/assets\/openart-hero-iphone-safe-v1\.mp4/g, HERO_URL);

  // en dezelfde onderdelen om mee te doen: vraagbalk, rekenaar en rolkiezer.
  // Zonder deze voelt de homepage anders dan elke pagina die erop volgt.
  if (!home.includes('bgx-vraagbalk"')) {
    const { body: rekenaar } = bouwModules('');
    const blok = `<section class="inhoud-body" style="padding:44px 0"><div class="wrap">`
      + VRAAGBALK + rekenaar + rolblok('bedrijfsgeheugen') + vergelijker('een werkend bedrijfsgeheugen') + `</div></section>`;
    // direct onder de hero, niet onderaan: de homepage is dertig meter lang en
    // wat op de laatste meter staat ziet niemand
    const naHero = home.indexOf('</section>', home.indexOf('id="view-home"'));
    home = naHero === -1
      ? home.replace('</main>', blok + '</main>')
      : home.slice(0, naHero + 10) + blok + home.slice(naHero + 10);
    // dezelfde blauwe laag over de herovideo als op de andere pagina's
    const blauw = `<style id="v18-home-blauw">
.hero-video .hero-video-shade,.hero-inspiration .hero-video-shade{
  background:radial-gradient(120% 90% at 12% 0%,rgba(80,120,255,.34),transparent 60%),
             linear-gradient(180deg,rgba(7,26,60,.66),rgba(7,26,60,.92))!important}
</style>`;
    // Rituals-richting stap 2 (besluit Arthur 17 nov 2026): de hero ademt rust en
    // exclusieve begeerte. Alleen ritme, ruimte en hiërarchie: geen nieuwe kleur,
    // geen inhouds- of routewijziging. De gele woordmarkering stond alleen in de
    // mobiele media-query; op desktop werd .mark als logo-blokje getekend.
    const rituals = `<style id="v18-home-rituals">
section.hero-video.hero-inspiration .hero-video-content{padding:clamp(64px,10vh,112px) 0 clamp(48px,8vh,88px)!important}
section.hero-video.hero-inspiration .hero-copy{max-width:40rem}
section.hero-video.hero-inspiration h1{font-size:clamp(2.2rem,4vw,3.5rem)!important;line-height:1.12!important;letter-spacing:-.03em!important;font-weight:600!important;max-width:15em!important;text-wrap:balance}
section.hero-video.hero-inspiration h1 .mark{display:inline!important;width:auto!important;height:auto!important;min-width:0!important;background:none!important;background-image:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding:0!important;margin:0!important;color:#FFE86B!important;transform:none!important;position:static!important}
section.hero-video.hero-inspiration h1 .mark::before,section.hero-video.hero-inspiration h1 .mark::after{content:none!important;display:none!important}
section.hero-video.hero-inspiration .hero-kicker{background:none!important;border-color:rgba(255,255,255,.22)!important;margin-bottom:1.6rem!important}
section.hero-video.hero-inspiration .handline{font-family:inherit!important;font-size:.82rem!important;font-weight:600!important;letter-spacing:.14em!important;text-transform:uppercase;opacity:.78;margin:1.2rem 0 1.4rem!important}
section.hero-video.hero-inspiration .handline::after{display:none!important}
section.hero-video.hero-inspiration .hero-sub{max-width:34rem!important;font-size:1.04rem!important;line-height:1.7!important;color:rgba(255,255,255,.84)!important}
section.hero-video.hero-inspiration .hero-sub strong{font-weight:600!important;color:inherit!important}
section.hero-video.hero-inspiration .hero-video-actions{gap:1.4rem 1.6rem!important;align-items:center!important}
section.hero-video.hero-inspiration .hero-secondary{background:none!important;border:0!important;box-shadow:none!important;padding:.4rem 0!important;min-height:0!important;color:rgba(255,255,255,.88)!important;text-decoration:underline;text-underline-offset:.3em;text-decoration-thickness:1px}
section.hero-video.hero-inspiration .hero-video-actions>p{flex:0 0 100%;max-width:34rem;margin:.4rem 0 0!important;font-size:.86rem!important;line-height:1.6!important;color:rgba(255,255,255,.7)!important}
section.hero-video.hero-inspiration .hero-video-actions>p strong{font-weight:600!important}
section.hero-video.hero-inspiration .hero-note,section.hero-video.hero-inspiration .hero-example-switch{opacity:.7}
section.hero-video.hero-inspiration .hero-scroll-cue{opacity:.6}
section.hero-video.hero-inspiration .hero-economics .hero-metric{background:none!important;border:0!important;border-left:1px solid rgba(255,255,255,.16)!important;border-radius:0!important;box-shadow:none!important;backdrop-filter:none!important}
section.hero-video.hero-inspiration .hero-economics .hero-metric strong{font-weight:600!important}
section.hero-video.hero-inspiration .magnetic{transition:transform .6s cubic-bezier(.2,.6,.2,1),background-color .45s,color .45s,opacity .45s!important}
@media(prefers-reduced-motion:reduce){section.hero-video.hero-inspiration .magnetic{transition:none!important;transform:none!important}}
</style>`;
    // Contrast (WCAG 2.2 AA): muted labels were 2.1-4.4:1. Same greys, one step
    // darker; no layout, text or route change.
    const contrast = `<style id="v18-home-contrast">
html body :is(.proof-label,.leak-head span,.savings-kicker,.savings-note,.pulse-label,.pulse-card small,#motionStageLabel,#scenarioKicker,.flow-item span,.story-head span,.story-row small,.story-row em,.compare-note,.topic-link p,.signal-source small){color:#5d6b74!important}
html body .leak-sticky p{color:#5d6b74!important}
html body .signal-source em{color:#1f7a45!important}
html body .floating-toast.toast2{color:#fff!important}
html body .floating-toast.toast2 :is(b,strong,small,span){color:#fff!important}
html body :is(.v18-chaos-section,.evidence-calc,.motion-story,.product-story.dark,.platform-section,.big-cta-inner) .eyebrow:not(.yellow){background:rgba(255,255,255,.06)!important;border-color:rgba(255,255,255,.22)!important;color:#b9c4ff!important}
html body .motion-story .eyebrow:not(.yellow){color:#FFE86B!important}
@media(prefers-reduced-motion:reduce){html body [data-bg-process-step],html body [data-bg-change-flow] [data-bg-change-step]{opacity:1!important;filter:none!important}}
</style>`;
    home = home.replace('</head>', INHOUD_CSS + '\n' + VRAAG_CSS + '\n' + CONTEXT_CSS + '\n' + BEWEGING_CSS + '\n' + blauw + '\n' + rituals + '\n' + contrast + '\n</head>');
    home = home.replace('</body>', RING + '\n' + VRAAG_JS + '\n' + CONTEXT_JS + '\n' + BEWEGING_JS + '\n</body>');
    home = maakBeweeglijk(home);
  }

  home = metGegevens(home);
  home = routerLaatLinksDoor(home);
  home = hoofdletterMerk(home);
  await writeFile('index.html', home, 'utf8');
}

console.log(`V18-schil om ${goed} paginas gezet, ${v18Paginas.length} v18-paginas nagelopen`);
if (fouten.length) {
  console.error('Niet gelukt:\n' + fouten.map(f => '  - ' + f).join('\n'));
  process.exit(1);
}

// de norm voor de controle komt uit de gebouwde homepage, zodat kop en voet
// nooit uit de pas lopen met wat er live staat
{
  // uit een omgezette pagina, niet uit de homepage: daar staan nog knoppen
  const voorbeeld = await readFile('over-ons.html', 'utf8');
  const kop = voorbeeld.match(/<header class="v17-header"[\s\S]*?<\/header>/);
  const voet = voorbeeld.match(/<footer[\s\S]*?<\/footer>/);
  if (kop) await writeFile('.github/canoniek/kop.html', kop[0], 'utf8');
  if (voet) await writeFile('.github/canoniek/voet.html', voet[0], 'utf8');
}

// Rituals-richting stap 6 (besluit Arthur 17 nov 2026: rust en exclusieve begeerte
// voor site en portaal; energie en humor blijven voor social). Eén stille laag
// over alle binnenpagina's: lichtere kop, kleine hoofdletter-labels, haarlijnen
// in plaats van schaduwen, trage overgangen. Alleen vorm, ritme en toon; geen
// tekst, route of gedrag verandert. Pagina's zonder .inhoud-kop blijven ongemoeid.
{
  const ritualsBinnen = `<style id="v18-binnen-rituals">
.inhoud-kop{padding:clamp(104px,12vw,132px) 0 clamp(48px,6vw,68px)!important}
.inhoud-kop::after{background:linear-gradient(180deg,rgba(7,26,60,.5),rgba(7,26,60,.86))!important}
.inhoud-kop h1{font-size:clamp(2rem,4.2vw,3.1rem)!important;font-weight:600!important;line-height:1.12!important;letter-spacing:-.02em!important;max-width:24ch!important;margin:12px 0 16px!important}
.inhoud-kop .intro{font-size:clamp(1rem,1.5vw,1.1rem)!important;line-height:1.7!important;color:rgba(255,255,255,.74)!important;max-width:58ch!important}
.inhoud-kop .hero-kicker{font-size:11px!important;font-weight:500!important;letter-spacing:.22em!important;text-transform:uppercase;color:rgba(255,255,255,.7)!important}
.inhoud-kop .hero-kicker span{box-shadow:none!important;opacity:.7}
.inhoud-kop video{filter:brightness(.5) saturate(.8)!important}
.inhoud-kruim{border-bottom:1px solid rgba(15,23,42,.08)!important}
.inhoud-kruim nav{font-size:12.5px;letter-spacing:.02em}
.inhoud-body .bgx-vraagbalk,.inhoud-body .bgx-bereik,.inhoud-body .kaart,.inhoud-body .tegel{box-shadow:none!important;border:1px solid rgba(15,23,42,.1)!important;transition:border-color .5s ease,background-color .5s ease!important}
.inhoud-body .kaart:hover,.inhoud-body .tegel:hover{border-color:rgba(15,23,42,.28)!important;transform:none!important}
.inhoud-body .bgx-kop{font-weight:500!important;letter-spacing:.2em!important}
.inhoud-body h2{font-weight:600!important;letter-spacing:-.015em!important}
.inhoud-body .knop,.inhoud-body .btn{transition:background-color .5s ease,border-color .5s ease,color .5s ease!important;box-shadow:none!important}
@media(max-width:700px){.inhoud-kop h1{font-size:clamp(1.75rem,8vw,2.1rem)!important}}
@media(prefers-reduced-motion:reduce){.inhoud-body *{transition:none!important}}
</style>`;
  for (const pad of await allePaginas()) {
    let h = await readFile(pad, 'utf8');
    if (!h.includes('inhoud-kop') || h.includes('v18-binnen-rituals')) continue;
    h = h.replace('</head>', ritualsBinnen + '\n</head>');
    await writeFile(pad, h, 'utf8');
  }
}

// Rituals-belevenis (besluit Arthur 17 nov 2026): één gelinkt stylesheet met
// zelf gehoste Fraunces + Instrument Sans, papieren kop, boogvormig videoraam,
// stille cookiekaart. Alleen vorm; tekst, routes en gedrag blijven gelijk.
{
  // Megamenu-contract (V18): menulinks blijven zwart en vet. Inline, omdat
  // het gelinkte stylesheet in de browsercheck van productie komt en dus nog niet de
  // nieuwste versie heeft; zo klopt het contract op dezelfde build.
  const megamenuContract = '<style data-rb-megamenu>html body header.v17-header a[data-bg-megamenu-link][href],html body header.v17-header a[data-bg-megamenu-link][href] *{color:#000!important;font-weight:700!important}html body header.v17-header :is(.mega,.bgkop-paneel) h3:not([data-bg-megamenu-heading]){color:#fff!important;font-weight:700!important}</style>';
  const link = '<link rel="stylesheet" href="/assets/rituals-belevenis.css?v=20261231a">' + megamenuContract;
  for (const pad of await allePaginas()) {
    let h = await readFile(pad, 'utf8');
    if (!h.includes('</head>') || h.includes('rituals-belevenis.css')) continue;
    h = h.replace('</head>', link + '\n</head>');
    await writeFile(pad, h, 'utf8');
  }
}

// Rituals-beleving: interactielaag (onthulling bij scrollen, ademmoment, zachte
// overgangen). Alleen presentatie; zonder JS blijft alles gewoon zichtbaar.
{
  const script = '<script src="/assets/rituals-beleving.js?v=20261216a" defer></script>';
  for (const pad of await allePaginas()) {
    let h = await readFile(pad, 'utf8');
    if (!h.includes('</body>') || h.includes('rituals-beleving.js')) continue;
    h = h.replace('</body>', script + '\n</body>');
    await writeFile(pad, h, 'utf8');
  }
}

// De losse bouwstenen onder components/ zijn fragmenten, geen pagina's. Ze
// horen niet in Google: dunne inhoud die met echte pagina's concurreert.
for await (const p of glob('components/*/*.html')) {
  let h = await readFile(p, 'utf8');
  if (!/name="robots"/i.test(h)) {
    h = h.includes('</head>')
      ? h.replace('</head>', '<meta name="robots" content="noindex, follow">\n</head>')
      : '<meta name="robots" content="noindex, follow">\n' + h;
    await writeFile(p, h, 'utf8');
  }
}

// Sfeerfoto's kwamen van een fotosite. Een hotlink is trager, kan wegvallen en
// telt mee in de laadtijd die Google meet. Ze staan nu in de repo; de build zet
// de verwijzingen om, ook als er andere parameters achter de URL staan.
{
  const FOTOS = {
    "3184360": "/assets/foto/sfeer-3184360.jpg",
    "3184423": "/assets/foto/sfeer-3184423.jpg",
    "3184465": "/assets/foto/sfeer-3184465.jpg",
    "36733421": "/assets/foto/sfeer-36733421.jpg",
    "5673494": "/assets/foto/sfeer-5673494.jpg",
    "7710178": "/assets/foto/sfeer-7710178.jpg"
};
  for (const p of await allePaginas()) {
    let h = await readFile(p, 'utf8');
    let veranderd = false;
    for (const [nummer, doel] of Object.entries(FOTOS)) {
      const patroon = new RegExp('https://images\\.pexels\\.com/photos/' + nummer + '/[^"\'\\s)]*', 'g');
      if (patroon.test(h)) { h = h.replace(patroon, doel); veranderd = true; }
    }
    // laadt pas wanneer nodig; scheelt op een telefoon een halve seconde
    if (h.includes('<img') && !h.includes('loading="lazy"')) {
      h = h.replace(/<img (?![^>]*loading=)/g, '<img loading="lazy" decoding="async" ');
      veranderd = true;
    }
    if (veranderd) await writeFile(p, h, 'utf8');
  }
}

// Alle pagina's, in één lijst. blog/index.html matcht noch '*.html' noch
// 'blog/*/index.html' en viel daardoor al drie keer buiten een bewerking.
async function allePaginas() {
  const uit = [];
  for await (const p of glob('*.html')) uit.push(p);
  for await (const p of glob('blog/*/index.html')) uit.push(p);
  uit.push('blog/index.html');
  return [...new Set(uit)];
}

// Een zichtbaar bouwstempel onderaan elke pagina. Zonder dit is niet te zien of
// je naar de nieuwe versie kijkt of naar een gecachte oude, en dat kost meer
// tijd dan het stempel zelf.
{
  const nu = new Date();
  const stempel = nu.toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const merk = `<p class="bgx-stempel" data-bg-no-translate translate="no">versie ${stempel}</p>`;
  const wachter = `<script id="v18-versiewachter">
(function(){
  var mijn = ${JSON.stringify(nu.toISOString())};
  try {
    if (sessionStorage.getItem('bg-herladen') === mijn) return;
    fetch('/versie.txt', { cache: 'no-store' }).then(function(r){ return r.text(); }).then(function(t){
      var live = (t || '').trim();
      if (!live || live === mijn) return;
      // deze pagina komt uit een cache en is ouder dan wat er nu live staat
      sessionStorage.setItem('bg-herladen', mijn);
      location.reload();
    }).catch(function(){});
  } catch (e) {}
})();
</script>`;
  await writeFile('versie.txt', nu.toISOString(), 'utf8');
  const stijl = `<style id="v18-stempel">.bgx-stempel{margin:0;padding:14px 0 22px;text-align:center;font-size:11px;
    letter-spacing:.06em;color:rgba(255,255,255,.55);font-family:'IBM Plex Mono',ui-monospace,monospace}</style>`;
  for (const p of await allePaginas()) await stempelOp(p);

  async function stempelOp(pad) {
    let h = await readFile(pad, 'utf8');
    if (h.includes('bgx-stempel') || !h.includes('</footer>')) return;
    h = h.replace('</head>', stijl + '\n</head>');
    h = h.replace('</footer>', merk + '</footer>');
    // a horizontally scrollable table must be reachable by keyboard (axe: scrollable-region-focusable)
    h = h.replace("wrap.className='v18-table-scroll';", "wrap.className='v18-table-scroll';wrap.tabIndex=0;");
    h = h.replace('</body>', wachter + '\n</body>');
    await writeFile(pad, h, 'utf8');
  }
}

// The hero video is 2.9 MB and was most of the page weight on a phone. Show its
// first frame as a 4 kB poster and fetch the video only after the page has loaded.
{
  const poster = '/assets/hero-shanghai-v2-poster.webp';
  const loader = `<script id="bg-defer-hero-video">
(function(){
  function start(){
    if (navigator.connection && navigator.connection.saveData) return;
    document.querySelectorAll('video[data-bg-defer-video]').forEach(function(video){
      if (!video.getClientRects().length) return; // hidden on this screen: keep the poster, skip 2.9 MB
      video.querySelectorAll('source[data-src]').forEach(function(source){ source.src = source.getAttribute('data-src'); source.removeAttribute('data-src'); });
      video.autoplay = true;
      video.load();
      var playing = video.play();
      if (playing && playing.catch) playing.catch(function(){});
    });
  }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
</script>`;
  for (const p of await allePaginas()) {
    const h = await readFile(p, 'utf8');
    let deferred = false;
    let out = h.replace(/<video\b([^>]*)>(\s*)<source src="(\/assets\/hero-shanghai-v2\.mp4)"/g, (whole, attrs, gap, src) => {
      if (!/\sautoplay\b/.test(attrs)) return whole;
      deferred = true;
      const kept = attrs.replace(/\s(?:autoplay(?:="")?|preload="[^"]*"|poster="[^"]*")(?=\s|$)/g, '');
      return `<video${kept} preload="none" poster="${poster}" data-bg-defer-video>${gap}<source data-src="${src}"`;
    });
    if (!deferred) continue;
    out = out.replace('</head>', () => `<link rel="preload" as="image" href="${poster}" fetchpriority="high">\n</head>`);
    out = out.replace(/<\/body>(?![\s\S]*<\/body>)/, () => loader + '\n</body>');
    await writeFile(p, out, 'utf8');
  }
}

// de sitemap als laatste, want pas nu bestaan alle pagina's
await import('./bouw-sitemap.mjs');
