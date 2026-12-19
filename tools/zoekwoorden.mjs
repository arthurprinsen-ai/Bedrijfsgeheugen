// CANONICAL_GENERATED_SEO_OWNERS_V1 — generated page keyword/title overrides must mirror the canonical SEO registry.
// Eén zoekwoord, één pagina. Deze lijst komt uit de zoekwoordstrategie en is
// dezelfde die .github/scripts/seocontrole.py hanteert: wijzigt de strategie,
// werk dan beide bij.
//
// Waarom dit bestand er is: de schil van de homepage draagt haar eigen
// zoekwoordmeta mee. Zonder deze lijst erven alle pagina's dat woord, en op
// 1 september 2026 claimden 72 van de 81 pagina's zo 'digitalisering mkb' —
// pagina's die met elkaar concurreren verliezen allebei.

export const ZOEKWOORD_PER_PAGINA = {
  "/blog/systemen-koppelen-mkb/": "systemen koppelen mkb",
  "/blog/wat-kost-digitalisering-mkb/": "wat kost digitalisering mkb",
  "/blog/bedrijfsopvolging-begin-bij-het-geheugen/": "bedrijfsopvolging",
  "/blog/eu-ai-act-mkb/": "eu ai act mkb",
  "/blog/wat-kost-een-afas-koppeling/": "afas koppeling kosten",
  "/afas-pocket-koppelen": "afas pocket app koppelen",
  "/blog/automatiseren-zonder-traject/": "erp implementatie mislukt",
  "/ai-marketing-mkb": "ai marketing mkb",
  "/product": "bedrijfsgeheugen platform",
  "/blog/werkinstructie-voorbeeld/": "werkinstructie voorbeeld",
  "/blog/raci-matrix/": "raci matrix",
  "/blog/pdca-cyclus/": "pdca cyclus",
  "/blog/ishikawa-diagram/": "ishikawa diagram",
  "/ai-adoptie": "ai adoptie mkb",
  "/ai-act": "ai act",
  "/workshops": "ai workshop",
  "/ai-governance": "ai governance",
  "/ai-capability-model": "ai capability model",
  "/data-soevereiniteit": "data soevereiniteit",
  "/business-case-ai": "business case ai mkb",
  "/ai-voor-bestuurders": "ai strategie directie",
  "/ai-implementeren": "ai implementeren mkb",
  "/ai-poc": "ai pilot opzetten mkb",
  "/bedrijfsprocessen-automatiseren": "bedrijfsprocessen automatiseren",
  "/exact-online-koppeling": "exact online koppeling",
  "/api-koppeling-laten-maken": "api koppeling laten maken",
  "/twinfield-koppeling": "twinfield koppeling",
  "/webshop-koppeling": "webshop koppeling mkb",
  "/ai-scan": "ai scan mkb",
  "/benchmark": "benchmark mkb digitalisering",
  "/afmaakindex": "afmaakindex",
  "/bedrijfsgeheugen": "bedrijfsgeheugen",
  "/blog/wat-is-een-bedrijfsgeheugen/": "kennisverlies mkb",
  "/begrippen": "begrippenlijst mkb",
  "/afas-koppeling": "afas koppeling",
  "/blog/afas-api/": "afas api koppeling",
  "/blog/exact-online-api/": "exact online koppeling maken",
  "/blog/afas-exact-koppelen/": "afas exact koppelen",
  "/blog/wat-kost-een-afas-partner/": "afas partner kosten",
  "/blog/planning-in-excel-vervangen/": "planning excel vervangen",
  "/blog/offertes-opvolgen-zonder-crm/": "offertes opvolgen zonder crm",
  "/blog/kennis-borgen-in-je-bedrijf/": "kennis borgen bedrijf",
  "/blog/microsoft-copilot-mkb/": "microsoft copilot mkb",
  "/blog/klantvragen-automatiseren-zonder-controle-te-verliezen/": "klantvragen automatiseren",
  "/blog/": "digitalisering mkb kennisbank",
  "/connect": "shopify koppelen boekhouding",
  "/due-diligence": "due diligence processen",
  "/investeerders-ma": "bedrijfskennis bij overname",
  "/excel-als-crm": "excel als crm",
  "/monitor": "digitaliseringsmonitor mkb",
  "/kennisverlies-vergrijzing-mkb": "kennis borgen pensionering",
  "/cijfers-bedrijfsoverdracht": "cijfers bedrijfsoverdracht",
  "/ai-cijfers-mkb": "ai gebruik mkb cijfers",
  "/ai-in-bi": "ai business intelligence mkb",
  "/ai-in-data-engineering": "ai data engineering",
  "/waarom-ai-projecten-mislukken": "waarom ai projecten mislukken",
  "/voor-mkb": "digitalisering voor het mkb",
  "/expertises": "expertises digitalisering",
  "/hoe-het-werkt": "hoe digitalisering werkt",
  "/wijzigingen": "wijziging doorvoeren impact",
  "/wijzigingen-uitgelegd": "impactanalyse wijziging",
  "/offerte": "power bi dashboard offerte",
  "/brochure": "brochure digitalisering mkb",
  "/onderzoeken": "onderzoek digitalisering mkb",
  "/templates": "templates mkb automatisering",
  "/procesboek-voorbeeld": "procesboek voorbeeld",
  "/swimlane-diagram": "swimlane diagram",
  "/draaiboek-voorbeeld": "draaiboek voorbeeld",
  "/security": "beveiliging bedrijfsdata mkb",
  "/partners": "partners digitalisering",
  "/de-kloof": "ai kloof mkb magazine",
  "/help": "helpcentrum bedrijfsgeheugen",
  "/changelog": "changelog bedrijfsgeheugen",
  "/contact": "contact bedrijfsgeheugen",
  "/start": "beginnen met digitaliseren",
  "/meer": "overzicht bedrijfsgeheugen",
  "/systemen-koppelen": "systemen koppelen mkb"
};

// Het pad van een bestand terug naar het adres zoals het in de lijst staat.
// het woord van de homepage: geen andere pagina mag dit claimen
// Bewust zonder zoekwoord: inloggen, aanmelden, privacy en juridisch horen
// niet in Google te concurreren.
export const HOMEPAGE_WOORD = 'digitalisering mkb';

export function zoekwoordVoor(bestand) {
  const pad = bestand === 'index.html'
    ? '/'
    : bestand.endsWith('/index.html')
      ? '/' + bestand.slice(0, -'index.html'.length)
      : '/' + bestand.replace(/\.html$/, '');
  return ZOEKWOORD_PER_PAGINA[pad] || ZOEKWOORD_PER_PAGINA[pad.replace(/\/$/, '')] || '';
}


// Titels die te lang waren voor de zoekresultaten (Google kapt rond 65 tekens)
// of die hun eigen zoekwoord niet noemden. Staat een pagina hier, dan wint deze
// titel van wat er in het bestand of in de weergavelijst staat.
export const TITEL_PER_PAGINA = {
  "/product": "Bedrijfsgeheugen platform voor het mkb | Bedrijfsgeheugen",
  "/zelfscan": "Gratis zelfscan: waar lekt je tijd weg? | Bedrijfsgeheugen",
  "/frisse-blik": "Frisse blik: van gevoel naar agenda | Bedrijfsgeheugen",
  "/security": "Beveiliging en eigenaarschap van je data | Bedrijfsgeheugen",
  "/templates": "Templates en calculators voor het mkb | Bedrijfsgeheugen",
  "/procesboek-voorbeeld": "Procesboek voorbeeld en sjabloon | Bedrijfsgeheugen",
  "/swimlane-diagram": "Swimlane diagram maken: uitleg en voorbeeld | Bedrijfsgeheugen",
  "/draaiboek-voorbeeld": "Draaiboek voorbeeld en sjabloon | Bedrijfsgeheugen",
  "/onderzoeken": "Onderzoek en cijfers over digitalisering | Bedrijfsgeheugen",
  "/de-kloof": "De Kloof No. 04: AI in het mkb | Bedrijfsgeheugen",
  "/data-soevereiniteit": "Data-soevereiniteit: ChatGPT en je data | Bedrijfsgeheugen",
  "/cases": "Praktijkvoorbeelden digitalisering mkb | Bedrijfsgeheugen",
  "/oplossingen": "Digitalisering oplossingen mkb | Bedrijfsgeheugen",
  "/prijzen": "Kosten digitalisering mkb: vaste prijzen | Bedrijfsgeheugen",
  "/api-koppeling-laten-maken": "API-koppeling laten maken: kosten | Bedrijfsgeheugen",
  "/ai-governance": "AI governance voor het mkb | Bedrijfsgeheugen",
  "/systemen-koppelen": "Systemen koppelen mkb | Bedrijfsgeheugen",
  "/blog/": "Digitalisering mkb kennisbank | Bedrijfsgeheugen",
  "/investeerders-ma": "Bedrijfskennis bij overname | Bedrijfsgeheugen",
  "/voor-mkb": "Digitalisering voor het mkb | Bedrijfsgeheugen",
  "/wijzigingen-uitgelegd": "Impactanalyse van een wijziging | Bedrijfsgeheugen",
  "/meer": "Overzicht Bedrijfsgeheugen | Bedrijfsgeheugen"
};

export function titelVoor(bestand) {
  const pad = bestand === 'index.html' ? '/'
    : bestand.endsWith('/index.html') ? '/' + bestand.slice(0, -'index.html'.length)
    : '/' + bestand.replace(/\.html$/, '');
  return TITEL_PER_PAGINA[pad] || TITEL_PER_PAGINA[pad.replace(/\/$/, '')] || '';
}
