// Existing catalog is authoritative; this runtime mirror is checked against it by CI.
// Never treat an external sector signal or fictional scene as observed customer evidence.
export const MIRA_ENTREPRENEUR_CAPTION_CONTRACT='mira-entrepreneur-problem-to-portal-caption-v1';
export const MIRA_CANONICAL_LIBRARY_PATH='config/powerhouse-problem-library.json';
export const MIRA_CASES=Object.freeze([
  {
    "id": "PH-P001",
    "name": "Eigenaar is operationele bottleneck",
    "description": "Besluiten, kennis en dagelijkse uitvoering zijn te afhankelijk van de eigenaar/directeur.",
    "signal": "veel approvals bij directie",
    "action": "delegatiematrix opstellen",
    "capability": "Owner Dependency Reduction",
    "metric": "doorlooptijd approvals",
    "impact": "risk",
    "page": "bedrijfssituatie",
    "scene": "Mira wil haar laptop dichtklappen. Op haar telefoon staan nog drie verzoeken die alleen de directeur kan goedkeuren.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P002",
    "name": "Offertes zonder opvolging",
    "description": "Openstaande offertes krijgen niet tijdig een aantoonbare vervolgactie.",
    "signal": "offertes > X dagen zonder activiteit",
    "action": "stale opportunities analyseren",
    "capability": "Opportunity Recovery",
    "metric": "follow-up tijd",
    "impact": "revenue",
    "page": "klanten-commercie",
    "scene": "Vrijdagmiddag. Mira ziet een offerte zonder volgende taak. Niemand weet wie de klant vandaag terugbelt.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P003",
    "name": "Groei zonder winst",
    "description": "Omzet of volume groeit sneller dan winst of marge.",
    "signal": "omzet stijgt en brutomarge daalt",
    "action": "marge-driver analyse",
    "capability": "Margin Intelligence",
    "metric": "brutomarge",
    "impact": "cost",
    "page": "cijfers-maatstaven",
    "scene": "Mira ziet dat er meer opdrachten binnenkomen. Toch voelt het alsof er aan het einde van de maand minder overblijft.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P004",
    "name": "Dalende projectmarge",
    "description": "Projecten leveren structureel minder marge dan verwacht.",
    "signal": "meeruren",
    "action": "afwijkende projecten analyseren",
    "capability": "Project Margin Guard",
    "metric": "projectmarge",
    "impact": "risk",
    "page": "operatie",
    "scene": "Mira kijkt naar een project dat volgens de planning klaar was. De extra uren staan in een ander bestand.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P005",
    "name": "Kennis bij sleutelpersonen",
    "description": "Kritieke bedrijfskennis is onvoldoende overdraagbaar.",
    "signal": "één eigenaar per proces",
    "action": "kritieke kennis inventariseren",
    "capability": "Knowledge Capture",
    "metric": "kritieke processen gedocumenteerd",
    "impact": "risk",
    "page": "mensen",
    "scene": "Mira krijgt een vraag over een uitzonderingsafspraak. Degene die het antwoord weet, heeft vandaag vrij.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P006",
    "name": "Excel-afhankelijkheid",
    "description": "Kernprocessen of stuurinformatie draaien op losse spreadsheets.",
    "signal": "veel handmatige exports",
    "action": "spreadsheets classificeren",
    "capability": "Spreadsheet Risk Reduction",
    "metric": "aantal kritieke spreadsheets",
    "impact": "risk",
    "page": "data-ai",
    "scene": "Mira krijgt drie spreadsheets met hetzelfde cijfer. Alleen: elk bestand geeft een ander antwoord.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P007",
    "name": "Dubbele invoer",
    "description": "Dezelfde gegevens worden handmatig in meerdere systemen ingevoerd.",
    "signal": "copy-paste tussen systemen",
    "action": "datastroom mappen",
    "capability": "Data Flow Automation",
    "metric": "uren handwerk",
    "impact": "risk",
    "page": "operatie",
    "scene": "Mira voert één klantwijziging opnieuw in. Eerst in het CRM, daarna in de planning, en nog een keer bij finance.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P008",
    "name": "Capaciteitstekort",
    "description": "Beschikbare capaciteit dreigt de vraag niet te kunnen volgen.",
    "signal": "bezetting > drempel",
    "action": "vraag/capaciteit voorspellen",
    "capability": "Capacity Forecasting",
    "metric": "bezettingsgraad",
    "impact": "capacity",
    "page": "mensen",
    "scene": "Mira ziet de werkvoorraad groeien. De planning zegt dat iedereen al vol zit.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P009",
    "name": "Overcapaciteit",
    "description": "Capaciteit is structureel hoger dan de actuele of verwachte vraag.",
    "signal": "lage bezetting",
    "action": "capaciteitsplan herijken",
    "capability": "Capacity Forecasting",
    "metric": "bezettingsgraad",
    "impact": "capacity",
    "page": "mensen",
    "scene": "Twee lege bureaus en een stille telefoon. Mira schuift vrijdag alvast naar een halve dag.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P010",
    "name": "Debiteuren lopen op",
    "description": "Openstaande posten worden ouder en drukken op cash.",
    "signal": "DSO stijgt",
    "action": "aging analyseren",
    "capability": "Receivables Accelerator",
    "metric": "DSO",
    "impact": "cash",
    "page": "overzicht",
    "scene": "Mira bladert door betaalherinneringen. De oudste dateert van voor de zomer.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P011",
    "name": "Late facturering",
    "description": "Werk wordt te laat of onvolledig gefactureerd.",
    "signal": "lange tijd tussen oplevering en factuur",
    "action": "factureertrigger analyseren",
    "capability": "Billing Acceleration",
    "metric": "dagen tot factuur",
    "impact": "cash",
    "page": "overzicht",
    "scene": "De monteur is allang klaar. Mira vindt de werkbon drie weken later onder een koffiekop.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P012",
    "name": "Klantconcentratie",
    "description": "Een te groot aandeel omzet of marge hangt af van weinig klanten.",
    "signal": "top-1/top-5 omzetconcentratie",
    "action": "concentratie meten",
    "capability": "Customer Concentration Monitor",
    "metric": "top-1/top-5 aandeel",
    "impact": "risk",
    "page": "due-diligence",
    "scene": "Eén opdrachtgever belt af. Mira kijkt naar haar scherm en ziet de helft van het jaar verdwijnen.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P013",
    "name": "Klantverlies/churn",
    "description": "Bestaande klanten verminderen of stoppen hun afname.",
    "signal": "bestelfrequentie daalt",
    "action": "at-risk klanten detecteren",
    "capability": "Churn Radar",
    "metric": "retentie",
    "impact": "revenue",
    "page": "klanten-commercie",
    "scene": "Vroeger bestelde deze klant elke maandag. Mira beseft ineens dat het al weken stil is.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P014",
    "name": "Lage leadconversie",
    "description": "Veel leads worden niet omgezet naar gekwalificeerde kansen of klanten.",
    "signal": "lage MQL→SQL",
    "action": "funnelanalyse",
    "capability": "Conversion Intelligence",
    "metric": "leadconversie",
    "impact": "revenue",
    "page": "klanten-commercie",
    "scene": "De mailbox zit vol aanvragen. Mira telt hoeveel er ooit een gesprek werden: twee.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P015",
    "name": "Prijslekkage",
    "description": "Prijsafwijkingen, kortingen of verouderde tarieven drukken onnodig op marge.",
    "signal": "veel uitzonderingskorting",
    "action": "prijsafwijkingen detecteren",
    "capability": "Pricing Guard",
    "metric": "gemiddelde korting",
    "impact": "cost",
    "page": "overzicht",
    "scene": "'Doe maar tien procent eraf.' Mira hoort het die ochtend voor de vierde keer.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P016",
    "name": "Slechte klantwinstgevendheid",
    "description": "Omzetrijke klanten blijken na uren, service en uitzonderingen onvoldoende winstgevend.",
    "signal": "hoge service-uren",
    "action": "cost-to-serve berekenen",
    "capability": "Customer Profitability",
    "metric": "contributiemarge klant",
    "impact": "cost",
    "page": "overzicht",
    "scene": "Mira bekijkt een werkoverzicht en ziet een signaal dat aandacht vraagt: hoge service-uren. Ze zoekt wie het oppakt.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P017",
    "name": "Voorraad te hoog",
    "description": "Voorraad bindt onnodig cash of bevat slow movers.",
    "signal": "days inventory stijgt",
    "action": "ABC/XYZ analyse",
    "capability": "Inventory Intelligence",
    "metric": "voorraadwaarde",
    "impact": "risk",
    "page": "operatie",
    "scene": "Mira wringt zich langs dozen die er vorig jaar ook al stonden. Het stof ligt er inmiddels dik op.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P018",
    "name": "Voorraadtekorten",
    "description": "Beschikbaarheid is onvoldoende om vraag betrouwbaar te leveren.",
    "signal": "stockouts",
    "action": "vraagpatroon analyseren",
    "capability": "Inventory Intelligence",
    "metric": "stockout rate",
    "impact": "risk",
    "page": "operatie",
    "scene": "Het schap is leeg en de koper staat al bij de balie. Mira belt een leverancier.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P019",
    "name": "Doorlooptijden lopen op",
    "description": "Proces- of levertijden nemen structureel toe.",
    "signal": "backlog groeit",
    "action": "bottleneckanalyse",
    "capability": "Flow Optimization",
    "metric": "doorlooptijd",
    "impact": "risk",
    "page": "operatie",
    "scene": "'Volgende week klaar', stond er in september. Mira verplaatst het kaartje opnieuw.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P020",
    "name": "Veel herstelwerk/fouten",
    "description": "Een significant deel van capaciteit gaat naar correcties en rework.",
    "signal": "rework-uren",
    "action": "fouttypen clusteren",
    "capability": "Quality Guard",
    "metric": "first-time-right",
    "impact": "risk",
    "page": "overzicht",
    "scene": "Mira pakt een retourdoos uit. Zelfde bestelling, zelfde vergissing, derde keer.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P021",
    "name": "Versnipperde managementinformatie",
    "description": "Directie krijgt geen tijdig, consistent stuurbeeld.",
    "signal": "verschillende KPI-definities",
    "action": "KPI-definities harmoniseren",
    "capability": "Executive Intelligence",
    "metric": "rapportagetijd",
    "impact": "risk",
    "page": "overzicht",
    "scene": "Drie afdelingen, drie grafieken. Mira vraagt welke klopt en iedereen wijst naar zichzelf.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P022",
    "name": "Acties worden niet opgevolgd",
    "description": "Besluiten en acties uit overleg verdwijnen of missen eigenaarschap.",
    "signal": "veel open acties",
    "action": "actiecontract invoeren",
    "capability": "Execution Follow-through",
    "metric": "actieclosure rate",
    "impact": "risk",
    "page": "overzicht",
    "scene": "Mira opent de notulen van vorige maand. Alle afgesproken punten staan nog open.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P023",
    "name": "Strategie komt niet in uitvoering",
    "description": "Strategische doelen zijn onvoldoende verbonden met concrete uitvoering.",
    "signal": "doelen zonder eigenaar",
    "action": "doelen aan capabilities/actions koppelen",
    "capability": "Strategy Execution",
    "metric": "strategic objective progress",
    "impact": "risk",
    "page": "strategie-naar-maandagochtend",
    "scene": "Aan de muur hangt een prachtig jaarplan. Mira's collega's lopen er elke ochtend langs.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P024",
    "name": "ERP wordt onvoldoende benut",
    "description": "Een kernsysteem is aanwezig maar processen blijven eromheen handmatig.",
    "signal": "veel Excel naast ERP",
    "action": "proces-fit analyseren",
    "capability": "ERP Value Recovery",
    "metric": "adoptie",
    "impact": "risk",
    "page": "data-ai",
    "scene": "Het dure pakket draait netjes op de achtergrond. Mira houdt haar eigen lijstje bij op papier.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P025",
    "name": "Systemen zijn slecht gekoppeld",
    "description": "Informatie stroomt niet betrouwbaar tussen kernsystemen.",
    "signal": "handmatige imports",
    "action": "integratiematrix maken",
    "capability": "Integration Fabric",
    "metric": "sync-fouten",
    "impact": "risk",
    "page": "data-ai",
    "scene": "Mira downloadt een export, hernoemt hem en uploadt hem elders. Iedere dag om negen uur.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P026",
    "name": "Datakwaliteit onvoldoende",
    "description": "Besluiten of automatiseringen rusten op onvolledige of inconsistente data.",
    "signal": "missende velden",
    "action": "quality rules",
    "capability": "Data Quality Guard",
    "metric": "completeness",
    "impact": "risk",
    "page": "overzicht",
    "scene": "Zoekopdracht: Jansen. Mira vindt hem vijf keer, met vier telefoonnummers.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P027",
    "name": "Onboarding duurt te lang",
    "description": "Nieuwe medewerkers bereiken te langzaam zelfstandige productiviteit.",
    "signal": "lange inwerktijd",
    "action": "kennisroute bouwen",
    "capability": "Onboarding Accelerator",
    "metric": "time-to-productivity",
    "impact": "capacity",
    "page": "mensen",
    "scene": "Eerste werkdag voorbij. De nieuwe collega vraagt Mira weer waar alles staat.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P028",
    "name": "Compliance/regulatoir risico",
    "description": "Nieuwe of gewijzigde regels zijn onvoldoende vertaald naar processen en bewijs.",
    "signal": "open compliance-acties",
    "action": "impact bepalen",
    "capability": "Regulatory Impact Monitor",
    "metric": "open compliance gaps",
    "impact": "risk",
    "page": "due-diligence",
    "scene": "Een brief over gewijzigde wetgeving belandt op Mira's stapel. Daaronder ligt die van het voorjaar.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P029",
    "name": "Exit readiness onvoldoende",
    "description": "Bedrijf is operationeel of informatie-technisch onvoldoende verkoopklaar.",
    "signal": "eigenaar-afhankelijkheid",
    "action": "readiness assessment",
    "capability": "Exit Readiness",
    "metric": "readiness gaps",
    "impact": "risk",
    "page": "overzicht",
    "scene": "Een mogelijke koper vraagt om documenten. Mira opent zeven mappen en een schoenendoos.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P030",
    "name": "Overname-integratierisico",
    "description": "Na acquisitie zijn processen, systemen en verantwoordelijkheden onvoldoende geïntegreerd.",
    "signal": "dubbele systemen",
    "action": "integration map",
    "capability": "Post-Merger Integration",
    "metric": "synergie realisatie",
    "impact": "risk",
    "page": "overzicht",
    "scene": "Twee logo's op één deur. Mira logt in bij het oude én het overgenomen bedrijf.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P031",
    "name": "Ziekteverzuim structureel hoog",
    "description": "Ziekteverzuim ligt structureel boven de relevante eigen trend of branchebenchmark en beperkt beschikbare capaciteit.",
    "signal": "verzuimpercentage boven trend/benchmark",
    "action": "verzuimtrend segmenteren",
    "capability": "Absence Intelligence",
    "metric": "verzuimpercentage",
    "impact": "capacity",
    "page": "mensen",
    "scene": "Weer een ziekmelding voor acht uur. Mira puzzelt het rooster bij elkaar.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P032",
    "name": "Langdurig verzuim en re-integratierisico",
    "description": "Langdurige uitval veroorzaakt disproportionele kosten, capaciteitsverlies en dossier- of re-integratierisico.",
    "signal": ">6 weken ziek",
    "action": "langdurige dossiers prioriteren",
    "capability": "Long-term Absence Case Guard",
    "metric": "langdurig verzuimvolume",
    "impact": "cost",
    "page": "mensen",
    "scene": "Op een bureau staat al maanden een vergeten plant. Mira geeft hem water en denkt aan haar collega.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P033",
    "name": "Werkdruk en overbelasting",
    "description": "Vraag, bezetting en werkorganisatie veroorzaken structureel hoge werkdruk met risico op fouten, uitval en verloop.",
    "signal": "structurele overuren",
    "action": "vraag-capaciteit vergelijken",
    "capability": "Workload Pressure Radar",
    "metric": "overuren per FTE",
    "impact": "capacity",
    "page": "mensen",
    "scene": "Het is donker buiten. Mira hoort nog overal toetsenborden tikken.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P034",
    "name": "Personeelsverloop te hoog",
    "description": "Ongewenste uitstroom is hoger dan gewenst en veroorzaakt wervingskosten, capaciteitsverlies en kennisverlies.",
    "signal": "uitstroom stijgt",
    "action": "uitstroom segmenteren",
    "capability": "Retention Radar",
    "metric": "vrijwillig verloop",
    "impact": "cost",
    "page": "mensen",
    "scene": "Alweer taart met een afscheidskaart. Mira weet niet meer wat ze erop moet schrijven.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P035",
    "name": "Werving en vacaturevervulling stagneert",
    "description": "Openstaande functies blijven te lang onvervuld of leveren onvoldoende passende kandidaten op.",
    "signal": "vacatures lang open",
    "action": "vacaturefunnel analyseren",
    "capability": "Recruitment Funnel Intelligence",
    "metric": "time-to-fill",
    "impact": "capacity",
    "page": "mensen",
    "scene": "De vacaturetekst hangt er sinds maart. Mira ziet vooral de zon het papier verbleken.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P036",
    "name": "Skills-gap en onvoldoende ontwikkeling",
    "description": "Beschikbare vaardigheden sluiten onvoldoende aan op huidige of toekomstige processen, technologie en klantvraag.",
    "signal": "kritieke skills ontbreken",
    "action": "skills matrix bouwen",
    "capability": "Skills Graph",
    "metric": "skill coverage",
    "impact": "capacity",
    "page": "mensen",
    "scene": "Een nieuwe machine glimt in de hal. Mira zoekt iemand die hem durft aan te zetten.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P037",
    "name": "Personeelskosten drukken marge",
    "description": "Loon-, inhuur-, overwerk- en vervangingskosten groeien sneller dan productiviteit of omzet.",
    "signal": "loonkosten stijgen sneller dan omzet",
    "action": "personeelskosten per output berekenen",
    "capability": "Workforce Cost Intelligence",
    "metric": "personeelskosten/omzet",
    "impact": "cost",
    "page": "mensen",
    "scene": "Mira legt loonstroken naast de verkoopcijfers. De ene stapel groeit harder.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P038",
    "name": "HR-compliance en personeelsdossiers niet op orde",
    "description": "Contract-, verzuim-, dossier- of arbeidsrechtelijke verplichtingen worden niet aantoonbaar tijdig uitgevoerd.",
    "signal": "HR-termijnen gemist",
    "action": "kritieke termijnen monitoren",
    "capability": "HR Compliance Guard",
    "metric": "open compliance gaps",
    "impact": "risk",
    "page": "mensen",
    "scene": "Een contract liep gisteren af. Mira ontdekt het bij toeval, tijdens de lunch.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P039",
    "name": "Leiderschap en teamdynamiek veroorzaken uitval of vertrek",
    "description": "Verzuim, verloop, klachten of lage prestaties concentreren zich aantoonbaar rond specifieke teams, rollen of leidinggevende patronen.",
    "signal": "teamverschil in verzuim/verloop",
    "action": "teamverschillen objectief analyseren",
    "capability": "Team Health Radar",
    "metric": "teamverzuim",
    "impact": "risk",
    "page": "mensen",
    "scene": "In de ene kantine wordt gelachen. In de andere eet Mira in stilte.",
    "source": "config/powerhouse-problem-library.json"
  },
  {
    "id": "PH-P040",
    "name": "Sociale of fysieke arbeidsveiligheid onder druk",
    "description": "Incidenten, ongewenst gedrag of fysieke belasting creëren aantoonbaar risico voor medewerkers, continuïteit en werkgeverschap.",
    "signal": "incidenten stijgen",
    "action": "incidentpatronen analyseren",
    "capability": "Workplace Safety Radar",
    "metric": "incidentfrequentie",
    "impact": "risk",
    "page": "mensen",
    "scene": "Mira stapt over een losliggende kabel. Een collega zegt dat iedereen dat hier zo doet.",
    "source": "config/powerhouse-problem-library.json"
  }
].map(p=>Object.freeze(p)));
export function selectMiraProblem(runDate){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(String(runDate||'')))throw new Error('MIRA_RUN_DATE_REQUIRED');
 const d=new Date(runDate+'T00:00:00.000Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==runDate)throw new Error('MIRA_RUN_DATE_INVALID');
 const epoch=Math.floor(d.getTime()/86400000);
 // Fixed deterministic rotation, no AI inventing which canonical problem exists.
 return MIRA_CASES[((epoch%MIRA_CASES.length)+MIRA_CASES.length)%MIRA_CASES.length];
}
/** Exactly one whitelisted, source-linked, date-bound caption hypothesis. */
export function miraExplorationKind(exploration,runDate){
 if(!exploration||exploration.state!=='ONE_REVERSIBLE_DAILY_COPY_HYPOTHESIS'||exploration.channel!=='instagram_company'||exploration.run_date!==runDate)return null;
 if(exploration.causal_lift_proven!==false||exploration.additional_publications!==0||exploration.requires_readback!==true)return null;
 for(const key of ['SCENE_HOOK','CONSEQUENCE','RELEVANT_QUESTION']){
  if(exploration.hypothesis_id===`instagram_company:${key}:${runDate}`)return key;
 }
 return null;
}
/** Keep the fixed words few. The uniqueness gate compares words of four letters or more; the first
 *  version carried over forty fixed ones, so every caption counted as a repeat of the previous. */
export const MIRA_PUBLIC_COPY_CONTRACT = 'mira-plain-nl-prospective-20261231-v1';
const PUBLIC_COPY = Object.freeze({
 "PH-P001": [
  "Wie beslist er als jij vrij bent?",
  "Met Bedrijfsgeheugen maak je afspraken over wie wat beslist. Zo hoeft niet alles langs jou."
 ],
 "PH-P002": [
  "Offerte verstuurd. En nu?",
  "Met Bedrijfsgeheugen kun je zien wie de klant terugbelt en wanneer. Zo wordt het makkelijker om een verkoopkans niet te vergeten."
 ],
 "PH-P003": [
  "Meer verkopen, minder overhouden?",
  "Met Bedrijfsgeheugen kun je zien waar de kosten oplopen en welke actie kan helpen. Zo weet je wat er van je omzet overblijft."
 ],
 "PH-P004": [
  "Een klus klaar, maar de extra uren vergeten?",
  "Met Bedrijfsgeheugen breng je kosten en uren per klus bij elkaar. Zo zie je op tijd waar je winst verdwijnt."
 ],
 "PH-P005": [
  "Je collega is vrij. Wie weet nu hoe die klantafspraak zit?",
  "Met Bedrijfsgeheugen kun je belangrijke afspraken op één plek vastleggen, zodat je team ook zonder die collega verder kan. Minder zoeken, minder wachten."
 ],
 "PH-P006": [
  "Drie lijstjes, drie verschillende antwoorden.",
  "Met Bedrijfsgeheugen breng je de informatie bij elkaar. Zo hoef je niet iedere keer uit te zoeken welk cijfer klopt."
 ],
 "PH-P007": [
  "Eén wijziging. Drie keer typen.",
  "Met Bedrijfsgeheugen kun je zien waar dezelfde gegevens opnieuw worden ingevuld en welke stap je kunt schrappen."
 ],
 "PH-P008": [
  "Meer werk dan vrije handen?",
  "Met Bedrijfsgeheugen kun je zien wat er nog moet gebeuren en waar tijd ontbreekt. Zo kun je werk beter verdelen."
 ],
 "PH-P009": [
  "Een lege agenda kost ook geld.",
  "Met Bedrijfsgeheugen kun je zien waar nog ruimte is voor werk. Zo kun je die tijd slimmer gebruiken."
 ],
 "PH-P010": [
  "Je hebt het werk gedaan. Maar waar blijft de betaling?",
  "Met Bedrijfsgeheugen kun je zien welke rekeningen nog openstaan en wie ze opvolgt. Zo kun je een betaalherinnering op tijd opvolgen."
 ],
 "PH-P011": [
  "Klaar met de klus, nog geen rekening?",
  "Met Bedrijfsgeheugen kun je zien welke afgeronde klussen nog niet zijn gefactureerd. Zo kun je sneller besluiten wat nog gefactureerd moet worden."
 ],
 "PH-P012": [
  "Wat als je grootste klant morgen stopt?",
  "Met Bedrijfsgeheugen kun je zien welk deel van je verkoop van één klant afhangt. Zo kun je op tijd aan alternatieven werken."
 ],
 "PH-P013": [
  "Een vaste klant wordt ineens stil.",
  "Met Bedrijfsgeheugen kun je zien wanneer bestellingen achterblijven. Zo kun je vragen wat er speelt voordat je de klant uit het oog verliest."
 ],
 "PH-P014": [
  "Veel aanvragen, maar weinig afspraken?",
  "Met Bedrijfsgeheugen kun je zien waar aanvragen blijven steken. Zo weet je welke volgende stap je kunt verbeteren."
 ],
 "PH-P015": [
  "Iedereen krijgt korting. Wat houd je nog over?",
  "Met Bedrijfsgeheugen kun je zien waar kortingen en extra kosten je winst raken. Zo kun je bewuster afspraken maken."
 ],
 "PH-P016": [
  "Een goede klant kan toch veel tijd kosten.",
  "Met Bedrijfsgeheugen breng je verkoop en extra werk samen. Zo kun je zien welke afspraken aandacht nodig hebben."
 ],
 "PH-P017": [
  "Dozen die maar blijven staan?",
  "Met Bedrijfsgeheugen kun je zien welke spullen lang niet zijn verkocht. Zo kun je gerichter inkopen."
 ],
 "PH-P018": [
  "De klant staat klaar. Het schap is leeg.",
  "Met Bedrijfsgeheugen kun je op tijd zien waar voorraad tekort dreigt te ontstaan. Zo kun je eerder actie nemen."
 ],
 "PH-P019": [
  "Volgende week klaar. Alweer.",
  "Met Bedrijfsgeheugen kun je zien waar werk blijft hangen en wie het verder kan helpen. Zo wordt een belofte weer een plan."
 ],
 "PH-P020": [
  "Dezelfde fout, voor de derde keer?",
  "Met Bedrijfsgeheugen kun je terugkerende fouten en de afgesproken oplossing vastleggen. Zo kun je ervan leren."
 ],
 "PH-P021": [
  "Iedere afdeling heeft haar eigen cijfers.",
  "Met Bedrijfsgeheugen breng je bronnen bij elkaar en zie je waar verschillen vandaan komen."
 ],
 "PH-P022": [
  "Mooie vergadering. Wie gaat het doen?",
  "Met Bedrijfsgeheugen koppel je een afspraak aan iemand en een datum. Zo blijft de volgende stap zichtbaar."
 ],
 "PH-P023": [
  "Een jaarplan aan de muur is nog geen resultaat.",
  "Met Bedrijfsgeheugen maak je plannen concreet: wie doet wat, wanneer en wat levert het op?"
 ],
 "PH-P024": [
  "Dure software, maar toch een papieren lijstje?",
  "Met Bedrijfsgeheugen kun je zien waar werk buiten het bestaande systeem omgaat. Zo kun je onderzoeken welke stap makkelijker kan."
 ],
 "PH-P025": [
  "Elke ochtend hetzelfde bestand heen en weer?",
  "Met Bedrijfsgeheugen kun je zien welke systemen dezelfde gegevens gebruiken. Zo vind je waar handwerk kan verdwijnen."
 ],
 "PH-P026": [
  "Vijf nummers voor dezelfde klant. Welke klopt?",
  "Met Bedrijfsgeheugen kun je zien waar gegevens elkaar tegenspreken. Zo kun je met je team de juiste bron kiezen."
 ],
 "PH-P027": [
  "Nieuwe collega? Waar staat de handleiding?",
  "Met Bedrijfsgeheugen kun je belangrijke werkinstructies op één plek vinden, zodat nieuwe mensen sneller hun weg vinden."
 ],
 "PH-P028": [
  "Nieuwe regels, nog geen tijd gehad?",
  "Met Bedrijfsgeheugen houd je bij welke wijzigingen aandacht vragen en wie ze onderzoekt. Zo blijft de volgende stap zichtbaar."
 ],
 "PH-P029": [
  "Een koper vraagt om informatie. Waar begin je?",
  "Met Bedrijfsgeheugen kun je belangrijke bedrijfsdocumenten en afspraken bij elkaar brengen. Zo wordt overdracht overzichtelijker."
 ],
 "PH-P030": [
  "Twee bedrijven worden één. En nu?",
  "Met Bedrijfsgeheugen kun je verschillen in processen en afspraken zichtbaar maken, zodat teams weten wat nog geregeld moet worden."
 ],
 "PH-P031": [
  "Een rooster dat telkens opnieuw moet?",
  "Met Bedrijfsgeheugen kun je op groepsniveau zien waar planning onder druk staat. Zo kun je praktische opvolging afspreken."
 ],
 "PH-P032": [
  "Een collega lang afwezig?",
  "Met Bedrijfsgeheugen kun je algemene werkafspraken en open taken overzichtelijk houden. Persoonlijke gegevens blijven bij de bevoegde mensen."
 ],
 "PH-P033": [
  "Het is laat en het werk is nog niet af.",
  "Met Bedrijfsgeheugen kun je zien waar taken opstapelen. Zo kun je samen kiezen wat eerst moet gebeuren."
 ],
 "PH-P034": [
  "Weer een afscheidstaart?",
  "Met Bedrijfsgeheugen kun je overdracht van werkinstructies en open taken regelen. Zo blijft kennis niet bij één persoon."
 ],
 "PH-P035": [
  "Een vacature die maar open blijft?",
  "Met Bedrijfsgeheugen kun je zien waar de zoektocht naar nieuwe collega's stokt, zonder persoonlijke gegevens publiek te maken."
 ],
 "PH-P036": [
  "Nieuwe spullen, maar wie weet hoe ze werken?",
  "Met Bedrijfsgeheugen kun je in kaart brengen welke kennis nodig is en welke instructies nog ontbreken."
 ],
 "PH-P037": [
  "Het werk groeit, de personeelskosten ook.",
  "Met Bedrijfsgeheugen kun je algemene personeelskosten en productie naast elkaar leggen. Zo zie je waar onderzoek nodig is."
 ],
 "PH-P038": [
  "Een belangrijke datum gemist?",
  "Met Bedrijfsgeheugen kun je zakelijke termijnen en verantwoordelijken bijhouden. De bevoegde medewerker beoordeelt de details."
 ],
 "PH-P039": [
  "Waarom loopt het ene team beter dan het andere?",
  "Met Bedrijfsgeheugen kun je algemene werkprocessen vergelijken en samen kijken welke afspraken helpen, zonder individuele beoordelingen."
 ],
 "PH-P040": [
  "Een klein ongemak kan een groter probleem worden.",
  "Met Bedrijfsgeheugen kun je gemelde knelpunten en opvolgacties bijhouden. De verantwoordelijke mensen beoordelen de veiligheid."
 ]
});

export function miraCaption(problem,exploration=null,runDate=null){
 if(!problem?.id||!/^PH-P\d{3}$/.test(problem.id))throw new Error('MIRA_CANONICAL_PROBLEM_REQUIRED');
 const kind=miraExplorationKind(exploration,exploration?.run_date);
 if(runDate && runDate >= '2026-12-31'){
  const copy=PUBLIC_COPY[problem.id];
  if(!copy)throw new Error('MIRA_PUBLIC_COPY_REQUIRED');
  const [hook,help]=copy;
  return [
   kind==='SCENE_HOOK'?problem.scene:hook,
   kind==='SCENE_HOOK'?hook:help,
   kind==='SCENE_HOOK'?help:kind==='CONSEQUENCE'?'Wat kost dit jou op een drukke werkdag?':kind==='RELEVANT_QUESTION'?'Herkenbaar in jouw bedrijf?':'',
   'https://www.bedrijfsgeheugen.nl/frisse-blik',
   'Mira is een fictief AI-personage.'
  ].filter(Boolean).join('\n\n');
 }
 const effects={revenue:'omzet schelen',risk:'misgaan',cost:'geld kosten',capacity:'gaan knellen',cash:'je kas raken',strategic:'plannen stilleggen',people:'het team raken',operational:'vertragen',financial:'tegenvallen'};
 const effect=effects[problem.impact]||'vertragen';
 return [
  kind==='SCENE_HOOK'?'Een gewone werkdag. '+problem.scene:problem.scene,
  problem.description,
  (kind==='CONSEQUENCE'?'Pakt niemand dit op, dan kan het ':'Dat kan ')+effect+'.',
  'Bedrijfsgeheugen-portaal › '+problem.page+' › '+problem.capability+': '+problem.action+', met één eigenaar. Let op: '+problem.metric+'.',
  (kind==='RELEVANT_QUESTION'?'Wie let hier bij jullie op? ':'')+'https://www.bedrijfsgeheugen.nl/frisse-blik',
  'Mira is een fictief AI-personage.'
 ].join('\n\n');
}
export function miraProductionEvidence(problem,runDate=null){return {...(runDate&&runDate>='2026-12-31'?{mira_public_copy_contract:MIRA_PUBLIC_COPY_CONTRACT}:{}),contentPersona:'mira',contentClass:'mira_daily_life',caption_contract:MIRA_ENTREPRENEUR_CAPTION_CONTRACT,canonical_problem_id:problem.id,problem_name:problem.name,problem_description:problem.description,problem_signal:problem.signal,portal_page:problem.page,portal_capability:problem.capability,portal_action:problem.action,portal_metric:problem.metric,portal_impact_label:'POTENTIAL',source_catalog:MIRA_CANONICAL_LIBRARY_PATH,fictional_scene:true,source_evidence_status:'CANONICAL_PROBLEM_HYPOTHESIS',scene:problem.scene};}
export function validateMiraCaptionForDelivery(runDate,body,evidence={}){
 let problem;try{problem=selectMiraProblem(runDate)}catch(e){return {ok:false,reason:String(e.message||e)};}
 const exploration=evidence?.editorial_exploration;
 const active=miraExplorationKind(exploration,runDate)&&typeof exploration?.source_recommendation_id==='string'
  &&exploration.source_recommendation_id.length>0&&exploration.source_recommendation_id===evidence?.recommendation_id;
 const expected=miraCaption(problem,active?exploration:null,runDate);const normalized=v=>String(v||'').replace(/\s+/g,' ').trim();
 const actual=normalized(body);
 if(runDate>='2026-12-31'&&evidence.mira_public_copy_contract!==MIRA_PUBLIC_COPY_CONTRACT)return {ok:false,reason:'MIRA_PUBLIC_COPY_CONTRACT_REQUIRED',problem_id:problem.id};
 if(actual!==normalized(expected))return {ok:false,reason:'MIRA_CAPTION_FIVE_PARTS_OR_EXACT_SOURCE_MISSING',problem_id:problem.id};
 if(evidence.caption_contract!==MIRA_ENTREPRENEUR_CAPTION_CONTRACT||evidence.canonical_problem_id!==problem.id||evidence.source_catalog!==MIRA_CANONICAL_LIBRARY_PATH||evidence.portal_capability!==problem.capability||evidence.portal_page!==problem.page||evidence.portal_action!==problem.action||evidence.portal_metric!==problem.metric||evidence.portal_impact_label!=='POTENTIAL')return {ok:false,reason:'MIRA_PORTAL_LINEAGE_OR_IMPACT_NOT_VERIFIED',problem_id:problem.id};
 if(!/Mira is een fictief AI-personage/.test(body))return {ok:false,reason:'MIRA_FICTION_DISCLOSURE_REQUIRED'};
 return {ok:true,problem_id:problem.id,contract:MIRA_ENTREPRENEUR_CAPTION_CONTRACT};
}
