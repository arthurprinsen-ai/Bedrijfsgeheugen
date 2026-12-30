# Skill: Powerhouse SEO Conversion-to-Orders

## 15 november 2026 — originele blogrenderer moet onderwerp behouden bij lange SEO-titels

Fingerprint: `powerhouse|daily-blog|generic-long-seo-title-and-keyword-erased-topic|20261115-v1`; eigenaar blijft dezelfde oorspronkelijke Supabase-first `powerhouse_content_artifacts` → `tools/site-shell/publish_powerhouse_blog_artifact.py` → `scripts/ci/blog_technical_seo_gate.py` → `.github/workflows/powerhouse-daily-blog.yml` → bestaande GitHub-protected/Netlify provider-readback → ONE BRAIN/Heartbeat. Geen extra publisher, scheduler, SEO-agent, Notion-runner of eigen contentstore.

De 15 november bron heeft de specifieke titel `Stap‑voor‑stap: MKB klaarmaken voor integratie tussen boekhouding en mobiele betaalapps`, maar de oude SEO-fallback kortte een lange titel af tot `Stap: wat verandert er voor jou?` en maakte focuskeyword `Stap`. Dit is aantoonbaar misleidende topicaliteit, niet een geldig klantzoekwoord. De bestaande renderer moet voor een bron die expliciet een integratie *tussen X en Y* noemt de concrete, verifieerbare systemen uit diezelfde brontitel behouden (zoals `boekhouding en mobiele betaalapps`). Bij lange andere titels behoud een begrensde bronsubstantieve formulering; nooit generieke `wat verandert er voor jou?` of vergelijkbare inhoudsloze SEO-suffixen genereren. Alleen een concreet merk zoals Twinfield mag een legitiem éénwoordzoekwoord zijn; geen universele twee-woordenverplichting.

Bestaande technische SEO-gate verwerpt zowel generieke zoekwoorden (`Stap`, `Plan`, `Tips`) als inhoudsloze templated titels vóór publicatie. Veronderstel hierbij geen echte vendor API-uitbreiding, first-party bewijs, bereik of omzet. Onvoldoende inhoudelijke bron/claims? Houd exact dezelfde dag/slug/identiteit OPEN en laat oorspronkelijke research/editorial-owner het artifact herstellen voordat de bestaande publisher opnieuw gaat; geen schijnpublicatie, geen herpublicatie of verzonnen bewijs. Gedeelde blog-index/RSS/sitemap bij herstel alleen additief op de actuele protected main, met behoud van andere artikelen; onafhankelijke Netlify HTTP/kanonieke datum/readback en volgende natuurlijke leermeting verplicht.

Regression: `tests/brain-powerhouse-daily-blog-seo-closure-20261022.test.mjs`; parent P0 [#4198](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198), oorspronkelijke dagblog [PR #5833](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/pull/5833). De specifieke blog blijft `APPROVED`, niet `LIVE_PROVEN`, tot protected merge en onafhankelijke publieke uitlezing. Deze regel verandert geen menselijke consent- of factcheckgates.

## 15 november 2026 — originele #175 → #140 → Heartbeat bronrevisie-zelfherstel (zelfde executor)

Oorspronkelijke bronwaarneming: na de natuurlijke #175-capture van 12:46 UTC verschenen nieuwe #177-providerwaarnemingen om 14:50 UTC. De oorspronkelijke #140-consumer zag 28 bronregels maar weigerde de oude sourceRevision; hij rapporteerde `consumer_accepted=false`. De oorspronkelijke #175-capture op 15:02:16 UTC gaf uitsluitend dezelfde canonical sourceRevision `e108560fd449a29c059c80079c843ea6a1c831d80c9342f87ffb7688186c89b7` opnieuw uit; de oorspronkelijke #140-consumer gaf daarna `consumer_accepted=true`, en dezelfde originele Heartbeat verifieerde die exacte SHA om 15:02:47 UTC. Dit is een echte bronoverdracht, **niet** bewijs van een site-interventie (`site_receipt_count=0`), experiment, lead, order of gerealiseerde euro.

De bestaande `powerhouse-content-loop` wordt al uitsluitend door originele #140 met de oorspronkelijke token, dag-idempotentie en lease aangeroepen. Bij uitsluitend een **actuele Amsterdamse dag** en een exacte `original-daily-growth-source-one-loop-v1`-ontvangst met `consumer_accepted=false` én expliciete `SOURCE_REVISION_MISMATCH_OR_PRODUCER_MISSING_RETRY_ORIGINAL_175` gebruikt dezelfde orchestrator eenmaal de oorspronkelijke `powerhouse_capture_growth_source_daily_v1`, vervolgens `powerhouse_daily_source_consume_v1` en bij echte consumer-ACK de oorspronkelijke `powerhouse_commercial_intelligence_heartbeat_v1`. De recovery-helper is alleen een zuivere beslissing/bevestiging, géén nieuw werkproces of autoriteit. De originele #175-functie gebruikt een advisory lock, daarom `SKIPPED_OVERLAP` afbreken, niet busy-retryen. Andere dag, broncontract, tenant, sourceRevision, ontvanger, eigenaar of providerbewijs = `EVIDENCE_DUE`.

De enige positieve bron-ACK vereist 64-tekens SHA256 met **exact identieke** dag, tenant `bedrijfsgeheugen`, bronrijaantal en revisie in 175 producer, 140 consumer en Heartbeat. Een geaccepteerde originele bron mag alleen `ORIGINAL_BRAIN_INPUT_ACCEPTED_WAIT_CRO_OUTCOME` betekenen. Ook bij exact herstel blijven ontbrekende GA4/GSC/technische bronwaarnemingen, independent Netlify/site action receipt, prospectieve controlegroep, causaliteit, daadwerkelijke besparingen, provider-URN en geleerde volgende uitvoering apart OPEN. De andere originele blog/LinkedIn/Instagram-uitvoerders blijven actief; een mislukte bronrecovery is een geïsoleerd `degraded` readback en mag nooit tot blind resend of fallback leiden.

Bewijs- en regressiebron: `tests/brain-original-growth-source-revision-recovery-20261115.test.mjs`, `supabase/functions/_shared/original-growth-source-revision-recovery.mjs`, canonieke GitHub P0 #4198. Bestaande #140 schedule, Supabase RPC-grants, single-tenant autorisatie en beveiligde main/CodeQL/Netlify/Edge-producer-readbacks blijven verplicht. Een code-merge zonder echte eerstvolgende natuurlijke #140 ACK is nog geen structureel bewezen herstel.

Fingerprint: `powerhouse-seo-conversion-orders-v1`

## Doel
Laat SEO nooit optimaliseren voor verkeer als einddoel. De canonieke uitkomstketen is:
zoekintentie -> SERP/message match -> engaged visit -> CTA -> gekwalificeerde lead -> order -> gerealiseerde omzet -> learning.

Deze skill breidt de bestaande SEO Growth Intelligence en SEO Order Engine uit. Geen parallel SEO-systeem, geen tweede contentmachine en geen los CRO-register.

## Canonieke authority
- `config/seo-growth-loop.json`
- `config/seo-optimization-allowlist.json`
- `site/seo-order-map.json`
- Search Console als primaire organische performancebron
- DataForSEO als begrensde aanvullende SERP/volume-bron
- Growth events -> BG211/BG168 -> BG166 -> BG167 voor outcome learning

## Commerciële prioritering
Gebruik bij opportunity-selectie:
`intent_strength * search_demand * ranking_feasibility * conversion_gap * expected_order_value`.

Impressies, clicks, traffic, engagement en scans zijn tussenmetrics. Zij zijn geen commerciële einduitkomst.

## Verplichte modellen
Gebruik waar passend:
- search-intent mapping;
- Jobs-to-be-Done;
- PAS;
- AIDA;
- 4P;
- risk reversal;
- message match;
- information scent;
- topic clusters;
- E-E-A-T evidence;
- conversion hierarchy;
- objection handling;
- outcome memory.

Deze modellen zijn hulpmiddelen voor relevantie en duidelijkheid, niet voor manipulatieve dark patterns.

## Money-page contract
Elke commerciële landingspagina moet, waar bewijs beschikbaar is, bevatten:
1. één primaire zoekintentie;
2. probleem en gewenste uitkomst in koperstaal;
3. duidelijke doelgroep;
4. concreet bewijs of transparante grens van wat wel/niet kan;
5. prijs-, tijd- of inspanningsverwachting waar bekend;
6. één primaire CTA;
7. een lagere-frictie secundaire CTA;
8. risk reversal zonder onbewezen garantie;
9. FAQ/bezwaarafhandeling;
10. contextuele interne links;
11. meetbare CTA-events.

## Bestaande pagina eerst
Als een canonieke money page de zoekintentie al bezit:
- verbeter die pagina;
- maak geen tweede pagina met dezelfde intentie;
- maak alleen nieuwe content bij een aantoonbaar aparte intent-gap en unieke gebruikerswaarde.

## Dagelijkse autonome lus
Per dagelijkse cyclus:
1. lees productie, sitemap, robots, canonicals, schema, Search Console/DataForSEO en conversion outcomes;
2. detecteer ranking-, content-, schema-, interne-link- en CRO-gaps;
3. prioriteer op commerciële waarde;
4. voer maximaal drie high-confidence, reversible, evidence-gated wijzigingen uit;
5. valideer SEO/CRO en relevante regressietests;
6. lever via protected GitHub flow;
7. verifieer productie-readback;
8. meet CTA -> lead -> order -> revenue;
9. routeer uitkomsten terug naar Powerhouse learning;
10. wijzig niets wanneer bewijs onvoldoende is.

## Hard guardrails
Verboden:
- doorway pages;
- scaled thin AI content;
- keyword stuffing;
- cloaking;
- link schemes;
- duplicate intent pages;
- fake reviews/testimonials;
- verzonnen resultaten/ROI;
- schema dat niet overeenkomt met zichtbare actuele content;
- conversion dark patterns.

## Huidige commerciële baseline
Baseline 29 september 2026, Nederland:
- bedrijfsprocessen automatiseren: ca. 480 zoekopdrachten/maand;
- AFAS koppeling: ca. 320;
- Exact Online koppeling: ca. 140;
- Power BI implementatie: ca. 50;
- kennisborging: ca. 40;
- AI automatisering mkb: ca. 20.

Volumes zijn momentopnames en moeten bij toekomstige beslissingen opnieuw worden geverifieerd.

## Learning-promotie
Een patroon mag pas van TESTING/CANDIDATE naar PROVEN wanneer:
- de wijziging aantoonbaar live staat;
- relevante productie-readback groen is;
- downstream outcome-data beschikbaar is;
- geen omzet wordt geclaimd zonder waargenomen order/revenue evidence;
- regressie- en guardrailtests groen blijven.

## Systeemkaart- en documentatieborging
Deze capability is canoniek zichtbaar als `seo-conversion-orders` in `platform/system-map/canonical-system-map.mjs` en als `CAPABILITY_SEO_CONVERSION_ORDERS` in `docs/brain/component-registry.json`.

Iedere materiële wijziging aan doelstelling, modellen, money-page contract, guardrails, dagelijkse autonomie, outcome-routing of authority moet in dezelfde candidate-lineage ook:
- deze skill bijwerken;
- de canonieke systeemkaart bijwerken;
- Brain learning en menselijke change-documentatie bijwerken;
- de regressietest `tests/brain-seo-conversion-orders-v1.test.mjs` groen houden;
- protected merge en relevante productie/provider-readback doorlopen vóór een terminale LIVE-claim.

Een skill-update zonder systeemkaart + learning + documentatie + regressiebewijs is `WRITEBACK_INCOMPLETE`.


## Behavioral landing-page revenue optimization
Fingerprint: `powerhouse-behavioral-landing-revenue-v2`.

Commercial website pages are an execution surface of the same Powerhouse Growth Swarm and Persuasion Revenue Optimizer; never create a parallel CRO stack. Powerhouse may autonomously choose hero/message match, CTA hierarchy, proof order, objection handling, risk reversal, section order, progressive disclosure and scan-versus-conversation routing from intent, funnel stage and measured outcomes.

Use Cialdini, loss aversion/prospect theory, Fogg, Hick-Hyman, cognitive fluency, commitment ladders, specificity and choice architecture only within truth/evidence guardrails. Optimize in this order: realized revenue -> paid orders -> qualified proposals -> qualified meetings -> qualified leads -> CTA progression -> engagement. Raw clicks, scroll depth and time-on-page are never standalone winner criteria.

All changes flow through `config/seo-growth-loop.json`, `config/seo-optimization-allowlist.json`, protected delivery, production readback and outcome learning. Maximum three reversible high-confidence changes per daily cycle. Roll back on trust, accessibility, mobile-readability or qualified-conversion regression. Fake scarcity, fake urgency, fake social proof, hidden costs, confirmshaming and preselected consent are forbidden.


### Behavioral revenue writeback closure
De fingerprint `powerhouse-behavioral-landing-revenue-v2` is onderdeel van de bestaande Powerhouse authority. Bij materiële wijzigingen moeten runtime-config, deze skill-laag, Brain learning, `docs/brain/component-registry.json`, `platform/system-map/canonical-system-map.mjs`, menselijke change/ledger-documentatie en regressietests in dezelfde delivery-lineage synchroon blijven. Een runtime- of copywijziging zonder deze writeback is niet terminal.

## Chat- en agent-erfenis — order-first production contract
Fingerprint: `commercial-website|orders-first|existing-pages|v1`.

Deze skill is bindend voor alle huidige en toekomstige chats, agents, scheduled runs en website-/growth-nodes die commerciële pagina's wijzigen.

Verplicht:
- bestaande canonieke money page eerst;
- primaire conversieroute alleen wijzigen op evidence, met gratis Frisse Blik als huidige default kwalificatiestap voor de MKB-money pages;
- public-copywijzigingen dragen in dezelfde lineage hun Engelse static-i18n cache entries;
- final build authority `tools/site-shell/apply-money-page-order-conversion.mjs` blijft leidend voor gegenereerde pagina's;
- protected main + Netlify exact-main + browser/readback zijn nodig voor LIVE;
- outcomes worden gemeten tot paid order en realized revenue;
- maximaal drie reversibele evidence-gated optimalisaties per dagelijkse cyclus;
- geen dark patterns of onbewezen commerciële claims.

Een chat-only instructie is geen borging. De volgende agent moet deze regel uit repository-preflight kunnen ontdekken.


## Bedrijfslek homepage qualification — 29 september 2026
Fingerprint: `seo-cro-bedrijfslek-value-first-v1`.

Voor de homepage is de primaire kwalificatie vanaf deze wijziging de ungated Bedrijfslek-ervaring op `/zelfscan`, niet eerst een afspraak. De bezoeker moet vóór leadcapture voldoende waarde krijgen om zelfstandig relevantie te beoordelen. De vaste volgorde is: herkenbaar probleem -> Bedrijfslek -> directe score/risico/quick wins -> portaal/demo/orderkeuze -> outcome learning. Geen verplichte leadform vóór de eerste volledige uitslag. Andere bestaande money pages mogen hun Frisse Blik-pad behouden wanneer dat intent-match technisch of commercieel beter is.

De final-build authority `tools/site-shell/apply-money-page-order-conversion.mjs` en regressietest `tests/seo-money-page-order-conversion-v2.test.mjs` moeten deze homepage-uitzondering expliciet afdwingen.


## Bedrijfslek route authority recovery — 29 september 2026
Fingerprint: `powerhouse-bedrijfslek-product-led-acquisition-v1` revision 2.

De route `/zelfscan` is een standalone product-led acquisitieroute met `zelfscan.html` als enige pagina-authority. De V18-generator mag `/zelfscan` niet overschrijven: `selfscan` hoort niet in `tools/v18-views-lijst.mjs`. Iedere build- of CRO-wijziging die deze route opnieuw door `tools/bouw-v18-views.mjs` laat genereren is een route-owner collision en moet fail-closed blokkeren.


## Bedrijfslek as canonical ungated qualification route

Fingerprint: `seo|bedrijfslek|ungated-product-led-qualification|v2`.

Voor generieke MKB-probleem- en homepage-acquisitie geldt `/zelfscan` als de canonieke lage-frictie kwalificatieroute. De route levert eerst inhoudelijke waarde en vraagt pas daarna om een commerciële vervolgstap.

SEO/CRO-regels:
- geen nieuwe leadgate vóór score, benchmark, quick wins, Mini en relevante challenge-mogelijkheid;
- geen tweede scan/quiz voor dezelfde intentie zolang `/zelfscan` de intentie al bezit;
- gebruik organische/sociale instroom om de gesloten product-led loop te voeden;
- meet minimaal resultaat, Mini-engagement, challenge-share, challenge-complete, checkout-start, paid order en realized revenue;
- optimalisatie mag de privacy-safe challenge payload of local-only Mini-opslag niet verruimen met PII;
- een copy/layout-experiment is alleen winnaar wanneer downstream gekwalificeerde order/revenue evidence dit ondersteunt; meer formulierstarts alleen is onvoldoende.


## Company Brain category capture — 30 september 2026
Fingerprint: `seo|company-brain|category-capture-to-revenue|v1`.

`Company Brain` is een aparte categorie-/zoekintentie en wordt canoniek bediend door `/company-brain`. Het is **geen hernoeming van Bedrijfsgeheugen** en mag geen parallel product of tweede funnel worden.

Vaste positionering:
- categorieclaim: **Een Company Brain is waar Bedrijfsgeheugen begint.**
- onderscheid: Company Brain = gedeelde kennis/context; Bedrijfsgeheugen = context + signalen + impact + beslissing + actie + resultaat + leren;
- merkbelofte blijft: **Uit hoofden, in je bedrijf. En dan werkend.**
- productprincipe: **Weten → Zien → Begrijpen → Doen → Leren.**
- Powerhouse is de onderliggende intelligence- en uitvoeringsmotor, niet het klantmerk dat de Company-Brain-categorie moet vervangen.

De route is een acquisitielaag bovenop de bestaande Bedrijfslek-/Frisse-Blik-keten. Meet tot `paid_order` en `realized_revenue`; verkeer, ranking, clicks en scans zijn alleen tussenmetrics. Search Console/DataForSEO en echte conversie-uitkomsten bepalen toekomstige copy/CRO-wijzigingen. Geen duplicate Company-Brain-pagina's zolang deze canonical owner bestaat.


### Company Brain production evidence
Status: `LIVE_PROVEN` op 30 september 2026. Protected main `936ca60ad5c2415ff2372880a61aea5b1d690875`, Netlify deploy `6abcd38195a83a25791474e5`, public route HTTP 200, correcte canonical/titel, mobile 390×844, 0 page errors en 0 failed assets. Een aparte pricing language-switch timeout verandert deze route-specifieke production truth niet. Optimalisatie blijft sturen op paid order en realized revenue.


## NL/EN revenue SEO architecture — 30 september 2026
Fingerprint: `seo|nl-en|keyword-ownership-to-revenue|v1`.

SEO is bilingual but never literal-translation-first. Dutch and English each have their own search-demand evidence, keyword owner, title/H1/message match and revenue path.

Canonical authorities:
- `site/seo-order-map.json` + `site/seo-order-expansion.json`: source intent owners, CTA and internal-link relationships;
- `site/seo-locale-revenue-map.json`: NL/EN keyword ownership, English title/H1/description, market evidence and conversion destination;
- `tools/site-shell/build-localized-routes.mjs`: self-canonical locale output, hreflang pairs, EN on-page metadata and same-origin link localization;
- `tools/genereer-sitemap.mjs`: final NL + EN canonicals and hreflang sitemap alternates;
- `tools/seo-order-engine/apply.mjs` + `validate.mjs`: final-build intent, link, structured-data, conversion and locale revenue gates.

Hard rules:
- one search intent/keyword cluster -> one canonical owner per locale;
- English keywords are selected from English-market evidence, not Dutch strings translated word-for-word;
- every indexable NL owner has an `/en/*` pair with self-canonical, `hreflang=nl`, `hreflang=en` and `x-default`;
- same-origin internal links, including absolute URLs, remain inside the selected locale;
- revenue-priority support pages may receive/enforce contextual inbound links without being converted into generic money-page templates;
- every commercial/support owner has a measurable conversion destination;
- sitemap is generated from final localized HTML and must include English canonicals; no invented `lastmod`;
- organic optimization order remains realized revenue -> paid orders -> qualified proposals -> qualified meetings -> qualified leads -> CTA progression -> engagement -> traffic/rankings.

Measured demand captured on 30 September 2026 includes NL `ai governance`, `data soevereiniteit`, `bedrijfsprocessen automatiseren`, and EN `AI model comparison`, `AI governance`, `sovereign AI`. High-volatility volume signals must be combined with SERP-intent evidence before scaling.

The AI Modelwijzer owns the model-comparison/selection intent. `/data-soevereiniteit` owns the distinct data-sovereignty/sovereign-AI intent and hands off commercially to AI governance. These pages must not cannibalize `/ai-governance`.


## CRO experiment-register closure — 28 oktober 2026
Fingerprint: `seo-cro-experiment-register-closure-v1`.

Aanleiding: op 28 oktober 2026 had 0 van 222 rijen in `public.social_experiments` een `pagina` of `basislijn`. De dagelijkse lus voert wijzigingen uit, maar legt niet vast wat er veranderde, wanneer, en wat het verschil was. Zonder die koppeling kan het portaal geen oud-versus-nieuw tonen en kan de lus niet van zichzelf leren. Dit is geen nieuw register: `public.social_experiments` en `bg_experimentcyclus_poort` blijven de enige authority.

### Registratie na elke EXECUTED-wijziging
Na protected merge en production readback registreert de agent in dezelfde lineage één experiment via `bg_experimentcyclus_poort('voorstellen')`:
- `pagina` = canonieke route, `onderdeel` = `site` of `seo`;
- `controle` = oude tekst/element, `variant` = nieuwe tekst/element;
- `meetpunt` = het hoogste beschikbare punt uit de ladder order > offerte > gesprek > lead > formulier > klik_doel > klik > scroll; kies nooit een zwakker punt dan nodig;
- `onderbouwing` = PR-nummer, merge-commit en Netlify-deploy-ID van de readback;
- de basislijn wordt vastgelegd op het moment van production readback, niet pas bij een latere menselijke goedkeuring.

Maximaal één lopend experiment per pagina en meetpunt: overlappende wijzigingen op dezelfde pagina en hetzelfde meetpunt zijn niet van elkaar te onderscheiden en worden uitgesteld.

### Meten
- Alleen mensen (`not is_robot`) via `bg_experiment_meet`; dagrollups zonder bewezen parity tellen niet als noemer.
- Naast "dezelfde pagina vóór versus tijdens" wordt een controlegroep van onveranderde money pages over dezelfde periode meegenomen (verschil-in-verschil). Een stijging die ook op de controlepagina's zit, is seizoen of verkeersmix en wordt niet als effect geclaimd.
- SEO-wijzigingen worden gemeten op positie en CTR uit `bg_zoekprestaties`, 28 dagen ervoor tegen 28 dagen erna, met een wachttijd van 2 tot 4 weken. Daarvoor geldt "te vroeg om te zeggen", nooit een winnaar.

### Autonome besluitregels
- `verlengen`: toegestaan, maximaal twee keer, wanneer de minimale steekproef niet is gehaald.
- `verwerpen` en terugdraaien: automatisch bij verslechtering van gekwalificeerde conversie, vertrouwen, toegankelijkheid of leesbaarheid op mobiel.
- `behouden` en promotie naar PROVEN: alleen bij minimale steekproef, p < 0,10, consistente richting op de controlegroep en geen guardrail-verslechtering, plus de bestaande learning-promotie-eisen.
- Anders `INSUFFICIENT_EVIDENCE`. Een mens is alleen nodig bij `HUMAN_AUTHORITY_REQUIRED`.

### Portaalweergave
Het portaal toont per wijziging: gebied, wijziging, toegepast op, oude waarde (doorgestreept), nieuwe waarde, verschil en zekerheid. De bron is uitsluitend dit register. Zonder voldoende bewijs staat er "te vroeg om te zeggen", nooit een schijnverbetering of een omzetclaim.

Let op: deze sectie is beleid. Het enforcement (de poort die automatisch goedkeurt en besluit onder deze regels, nu nog achter een menselijk token) volgt als aparte migratie en wordt niet als gedaan gemarkeerd voordat die migratie productie-readback heeft.


## CRO evidence-to-orders runtime assurance — 29 oktober 2026

Fingerprint: `cro|evidence-to-orders|telemetry-reconciliation|20261029-v1`. Verantwoordelijke: de BESTAANDE Powerhouse SEO Order Engine; samenwerking met Growth & Revenue OS, Metingen & Verzending en Daily Publisher. Dit is een contractverduidelijking en **geen bewijs van een al gerealiseerde runtime-wijziging, webrelease of omzetstijging**.

### 1. Dagelijkse datakwaliteits- en herstelpoort
Vóór selectie van een CRO-winnaar controleert dezelfde canonieke owner de werkelijk observeerbare keten: final NL/EN HTML en clientactie -> `/api/growth-event` -> Netlify receipt/Blob queue en bestaande drain/replay -> `public.growth_events` -> `public.growth_page_daily` -> consented lead/outcome -> onafhankelijk betaalbewijs. Koppel event_id, canonical, oorspronkelijke timestamp en ingest-timestamp met privacy- en tenantgrenzen. HTTP 202/beacon accepted, ingeschakelde automation, geslaagde GitHub-test en een klik-intent zijn **geen bewijs** van persistente conversie of omzet. Gebruik bestaande incidenten #4446 en #4900; geen tweede collector, scheduler, experimentregister of writer.

Classificeer per eventfamilie `OBSERVED`, `PERSISTENCE_NOT_VERIFIED`, `LAGGED`, `SOURCE_MISSING`, `BOT_OR_SYNTHETIC`, `OPTIONAL_DELIVERY_DISABLED` of `BLOCKED` met echte receipts. Beschouw afwezigheid van `page_view`, `primary_cta_click`, `form_start` en `form_submit_intent` nooit als nul bezoekers, nul klikken of 0% conversie wanneer de keten onvolledig is. Vergelijk `occurred_at` versus `created_at`, echte menselijke/cohort-dekking en identieke NL/EN-kanalen; een `page_exit` uit een ander ingestvenster mag geen CTA-noemer zijn. Historische replay heeft per item expliciete idempotency/providerautorisatie nodig; `BG211_DELIVERY_ENABLED=false` verbiedt ongeautoriseerde bulk-herverzending.

### 2. Continue datagedreven CRO-verbeterlus
Voer iedere bestaande dagelijkse Heartbeat-cyclus een gesloten `OBSERVE -> DATA-QUALITY -> DIAGNOSE -> HYPOTHESIS -> PRIORITIZE -> CONTROLLED EXPERIMENT -> PROTECTED IMPLEMENT -> EXACT-PRODUCTION READBACK -> CONSENTED OUTCOME -> BRAIN LEARNING -> REPEAT` uit. Bronnen: menselijke landingspagina-cohorten, toegestane GA4/GSC/DataForSEO-signalen, werkelijke formulier-, scan- en CTA-progressie, provider-ID's voor posts/e-mails, gekwalificeerde leads, offertes, orders en gerealiseerde omzet. Verwijder bots/synthetische tests uit causale conclusies. Ontbrekende providerdata blijft `UNKNOWN`; geen gefabriceerde conversiejoins.

CRO-opties zijn bestaande money-page copy/hero/CTA, waardevoorstel, prijsduidelijkheid, toegankelijke mobiele UX, formulierreductie, opt-in ná ungated scanwaarde, relevante WhatsApp-contactoptie, contextueel interactief formulier, meerstapsformulier en niet-misleidende gedragstrigger (scroll/click/exit intent) of pop-up. WhatsApp is altijd optioneel en klikgeïnitieerd, zonder ongevraagde verzending, persoonsgegevensdoorgifte of vooraf aangevinkte toestemming; pop-ups mogen navigatie, toetsenbord, schermlezer, consent, mobiel of scanresultaat niet blokkeren. Geen manipulerende urgentie/druk, ongevraagde cookies, persoonlijke surveillancetriggers of dark patterns. Voor introductie: bevestig wettelijke/privacy- en providervereisten en echte instrumentatie.

### 3. Experiment- en releasebewijs
Leg per kandidaat vast: werkelijk probleem/bron, hypothese, vooraf gemeten basislijn, control/treatment of passende vergelijkingsmethode, exposure-/assignment-ID, één eigenaar, doelgroep, één primaire commerciële uitkomst, secundaire guardrails, minimale steekproef, stop-/rollbackregel, platformkosten, start/einde, privacytoets en beslissing met onafhankelijke bewijslinks. Maximaal **drie** reversibele high-confidence wijzigingen per bestaande dagcyclus; maximaal één overlappend experiment per pagina/meetpunt. Gebruik het bestaande experimentregister, `bg_experimentcyclus_poort` en gecontroleerde toewijzing. Bij steekproeftekort of vervuiling `INCONCLUSIVE`, niet automatisch een winnaar. Meet 24u/72u/7d/30d op voldoende gerijpte cohorten; promotie naar `PROVEN` vereist geldige controle, betrouwbare persistente events en geen regressie in vertrouwen, toegankelijkheid of gekwalificeerde conversie.

Ieder voorstel blijft `CANDIDATE` tot geautoriseerde writer de echte code veilig door Required/BRAIN/CodeQL heeft gebracht, beschermde merge heeft plaatsgevonden en exact commit -> Netlify productie -> publieke browser plus eventuele ingelogde tenant-readback is bewezen. Alleen daadwerkelijke consented opt-ins en onafhankelijke order-/betalingsbewijzen zijn commerciële uitkomsten. Synchroniseer dezelfde lineage met bestaande ONE BRAIN, deze skill, menselijke change/ledger, canonieke System Map, portaalstatus, test en incidentregressie; nooit `ALL_GREEN` door alleen een beleidsupdate.

## CTA-to-verified-revenue event receipt invariant — 29 oktober 2026

Fingerprint: `powerhouse|cro|cta-event-alias-mismatch|20261029`; authority: bestaande `netlify/functions/growth-event.mjs`, `growth-replay.mjs`, `growth-outcome.mjs`, `public.bg_growth_ingest_event(jsonb)`, `growth_events`, `growth_page_daily`, `powerhouse_experiment_assignments` en bestaande Brain/Heartbeat. Geen nieuwe scheduler, eventwriter, analytics-cookie of CRM.

- Bij elke wijziging aan een website-CTA, formulieren of CRO-publicatie controleert de eigenaar de **exacte** `event_type`-namen tegen de Supabase rollup: `cta_click`, `primary_cta_click`, `secondary_cta_click`, `money_link_click`; test event-ID-uniciteit en robotfiltering.
- `/api/growth-event` met HTTP 202 is alleen `durable queued`. `datahub:'persisted'` vereist uit de **bestaande** Supabase RPC de correcte `datahub`-tabel, overeenkomende `event_id`/`outcome_id`, `queue_id` en exclusieve `stored` of `deduped` waarheidswaarde; bij mismatch blijf veilig in de bestaande retryqueue.
- Echte `form_submit_intent` bewijst uitsluitend intentie; zet geen lead of order op basis van een klik, scroll, 202 of intern `execution_completed`. Gekwalificeerde leads alleen na geverifieerde opt-in/kwalificatie met bronkoppeling; omzet alleen na contract-/factuur-/betalingsprovider-readback.
- Experimenten: eerst preregistratie, willekeurige persistente toewijzing vóór variantzicht, één exclusieve pagina/metric-owner, gelijke behandelings- en controlegroep volgens beleid, SRM, volwassen observatievenster, betrouwbaarheidsinterval, rollback bij guardrail-regressie, nooit promotiestatus GROEN zonder onafhankelijk bewezen verbetering. 1 assignment is onvoldoende.
- Elke gebeurtenis en fout krijgt bestaande Heartbeat/Brain-fingerprint, eigenaar, oorzaak, voor/na, test en provider-/Supabase-ID; projecteer status naar `Data & intelligence → Andere data` zodra eigen geauthenticeerde tenant- en productiereadback slaagt. Onbekende data = `UNVERIFIED`, nooit 0 of GROEN.
- Regressie: `tests/brain-growth-datahub-ack-cta-20261029.test.mjs`; beschermde merge, SQL-migratieledger en live browser→Netlify→Supabase→portal proof zijn aparte gates.

## CRO observability & experimentcontract (29 oktober 2026)
Canonieke bron: `docs/cro/website-observability-experimentcontract-20261029.md`.

Voor elk CRO-voorstel: lees eerst bestaande `bg_interacties`, `bg_meetoverzicht`, `bg_salescyclus`, `powerhouse_experiment_assignments` en `powerhouse_experiment_learning_v2`. Verifieer unieke menselijke sessies, datakwaliteit, consent, event ACK, laatste zichtbare sectie, scroll-dropoff, formulieruitval, CTA/WhatsApp-contact en gerealiseerde lead/order outcomes. Maak geen winstclaim op botverkeer of klik-events. Gebruik waar relevant website, blog, posts en e-mail in dezelfde omzetlus.

Bouw experimenten alleen via de bestaande experiment- en releasewriter. Een agent registreert vooraf hypothese, control, treatment, exposure-criterium, primaire metric, guardrails, SRM, minimale steekproef, stopregel, owner en uitkomst. Bij ontbrekende / onbetrouwbare data: `DATA_GAP`, root cause, veilige instrumentatie-PR, readback, pas dan experimentbesluit. Bij `bg-interactie` HTTP 503 / onvoldoende database-ACK is het event **NIET** opgeslagen. Dubbele retries moeten op `event_uid` dedupliceren. De bestaande `Andere data`-portaalpagina geeft toegang tot de beveiligde meetcontext, niet tot een extra publieke of parallelle analytics-stack.

### Incident #5141: verplichte betrouwbaarheidsgate en leerterugkoppeling
Na een persistente ACK-storing, `HTTP 503`, ontbrekende `event_uid`, brontruncatie, ontbrekende consentdekking of lokale `bg_meting_queue_overflow_v1` mag geen CRO-agent een afgeronde meetcyclus of winnende variant melden. De Browser bewaart de oudste onbevestigde gebeurtenissen en telt bufferoverschrijding; de teller is diagnostisch, **geen** bewezen server-readback. Agents reconstrueren nooit fictieve verloren events of bezoekers. Controleer één canonical money-page event writer (`bg-growth-measurement`) en classificeer primaire CTA's uitsluitend binnen `<main>` om dubbele intent-events te voorkomen. Leg fingerprint, oorzaak, herstel, verificatie, preventie en de overblijvende browser/pagehide-dekkingsbeperking in dezelfde lineage vast. Referenties: `brain/learning/2026-10-29-cro-raw-ack-5141-v1.json`, `docs/development-ledger-events/2026-10-29-cro-raw-ack-5141.md` en `tests/cro-measurement-contract.test.mjs`. De status blijft `NOT_LIVE` tot #5140 én de afhankelijke #5144 beschermd zijn gemerged en exacte Supabase/Netlify/browser-/owner-/twee-tenant-readback de nieuwe meting bewijzen.

### CodeQL HIGH — veilige event_uid (29 oktober 2026)
Voor iedere website-, CRO- of data-agent: gebruik voor een `event_uid` die database-idempotentie en exacte ontvangstbewijzen draagt uitsluitend cryptografisch veilige browserrandomness (`crypto.randomUUID()` of UUIDv4 op basis van `crypto.getRandomValues()`). `Math.random()`, timestamps of voorspelbare fallback-ID's zijn verboden. Ontbreekt Web Crypto, faal gesloten: geen event in de retryqueue, markeer de diagnostische datakloof, geen fictief bewijs. Inspecteer CodeQL PR-annotaties ook wanneer CodeQL-scanjobs zelf success melden; een HIGH code-scanning alert blokkeert merge. Documentatie `docs/changes/2026-10-29-cro-raw-ack-5141.md`, regressie `tests/cro-measurement-contract.test.mjs`, ONE BRAIN `brain/learning/2026-10-29-cro-raw-ack-5141-v1.json`. Behoud één writer/scheduler en alle bestaande beschermde checks.

### P0 Edge production declaration invariant — 29 oktober 2026
Bij elke wijziging van een bestaande Supabase Edge Function moet de bestaande `supabase-edge-production-authority.yml` eerst exact de functie in `supabase/config.toml` vinden met dezelfde beveiligingsmodus als de huidige provider. Voor `bg-interactie` is dat `[functions.bg-interactie]` met `verify_jwt=false` (bestaande publieke browser-ontvanger; géén nieuw auth- of toegangsbypass). Een ontbrekende declaratie is `SUPABASE_EDGE_FUNCTION_NOT_DECLARED_IN_CONFIG`: herstel via dezelfde beschermde PR-/incidentlijn, verzwak nooit de workflow of handhaaf geen ongeautoriseerde directe Edge-deploy. Na Required/CodeQL: geordende migratie- en Edge-productiereadback, Netlify exacte SHA, echte consented UID ACK/duplicate-retry en admin/twee-tenant portaalbewijs. Bij een onvolledige stap blijft ONE BRAIN `OBSERVED` en `proven_fix=NULL`. Incident #5141, menselijke handleiding `docs/changes/2026-10-29-cro-edge-allowlist-5141.md`, test `tests/brain-cro-edge-config-5141.test.mjs`.

## CRO_EVENT_CHECK_PARITY_23514_20261029 — Edge/Database allowlist parity (structurele preventie)
Fingerprint: `site|bg-interactie|event-type-db-check-mismatch|23514|20261029`; eigenaar blijft bestaande CRO/SEO Powerhouse backend-writer, issue #5141, beschermde herstel-PR #5153.

- Vóór iedere toevoeging of wijziging van een gebeurtenistype: vergelijk de expliciete `GEBEURTENISSEN`-set in `supabase/functions/bg-interactie/index.ts` met de daadwerkelijke productieconstraint `public.bg_interacties_gebeurtenis_check`. Beide verzamelingen moeten exact gelijk zijn. Een Edge-HTTP200 of Netlify READY is geen bewijs dat het DB-type wordt geaccepteerd.
- Test deze set-pariteit in `tests/cro-measurement-contract.test.mjs`, en registreer machine-verifieerbare `historical_replay`, `shadow` en `canary` via een reeds door CI ontdekte `tests/brain-*.test.mjs` test. Ontbrekende menselijke activiteitregistratie `docs/development-ledger-events/` blokkeert terecht de integratie.
- Gebruik uitsluitend beschermde schema-migraties met korte lock-wachttijd, behoud van RLS/consent, echte Supabase-migratieledger en check `pg_get_constraintdef` plus `convalidated`. `NOT VALID` is een tijdelijke expliciete status, nooit stilzwijgend `VALIDATED`.
- Bij `SQLSTATE 23514`, Edge-HTTP503, zero consented non-bot events of mismatch: zet datakwaliteit op `BLOCKED/UNVERIFIED`, log oorzaak + exacte bronevent-ID/antwoord + herstelregressie in ONE BRAIN, Heartbeat, menselijke docs en portaal ‘Andere data’. Geen synthetic conversion, geen bulk replay of extra scheduler. Een werkelijke consented event/zelfde UID retry en onafhankelijke databasebevestiging zijn vereist voordat CRO-uplift/lead/order conclusies volgen.


## ONE BRAIN CRO → commerciële uitkomst: zeven bewijsvoorwaarden (30-10-2026)
Fingerprint: `powerhouse|cro|growth-brain-queue-delivery-disabled-and-unproven-conversion|20261030-v1`.
Lees eerst het productiebewijs in `brain/learning/2026-10-30-cro-commercial-brain-proof-gates-v1.json` en de nieuwe `docs/changes/2026-10-30-cro-commercial-brain-proof-gates.md`.

Alle huidige en volgende Growth/SEO/CRO/Heartbeat-agents behandelen de bestaande `tools/growth-intelligence/heartbeat-adapter.mjs` als een bewijsvoorbereidende, niet-uitvoerende adapter. Gebruik `reconcileCommercialCroProof` uitsluitend met echte, veilige geaggregeerde provider- en Supabase-readbacks uit de bestaande Growth- en ONE BRAIN-authorities. Het contract toetst (1) een **daadwerkelijk afgeleverd** Brain-record, (2) persistente consented event-ACK, (3) echte CTA-interactie, (4) preregistratie én volwassen treatment/control, (5) onafhankelijk bevestigde gekwalificeerde lead, (6) onafhankelijk bevestigde providerbetaling en (7) toegepast Brain-learning op dezelfde attributielijn. Een nul, `QUEUED`, `delivery-disabled`, een HTTP 202, één treatment, `form_submit_intent` of een hypothetische revenue value sluit geen van deze stappen.

`croRecoveryProposals` is `PROPOSED_NOT_EXECUTED`, nooit providerwerk. De originele Heartbeat-owner #116 moet één echte evidence-backed herstelactie begrensd uitvoeren, in dezelfde lineage loggen, provider/tenant readback ophalen en resultaat opnieuw meten. Geen BG211 bulk replay, nieuwe scheduler, extra CRM/Brain, automatische omzetpromotie, consentbypass of gewijzigde statistische drempels. Zelfs een volledig geattesteerde kandidaat blijft `EVIDENCE_COMPLETE_REQUIRES_INDEPENDENT_AUDIT` tot echte onafhankelijke controle.

Deze wijziging is **source candidate** tot exact-head Required/BRAIN/CodeQL, protected main, werkelijke productie-Hearbeat-input, Supabase event+Brain readback, en geauthenticeerd portaal bewijs aantonen dat de volgende natuurlijke run de regel toepast. Werk het bestaande System Map-onderdeel alleen bij via zijn exclusieve current writer om shared-file botsingen te vermijden; een niet-gecommitteerde System Map-update is geen geverifieerde SkillOps projectie.


## Natuurlijke CRO-feedback in originele Heartbeat en bestaande Andere data — 30 oktober 2026
Fingerprint: `powerhouse|cro|heartbeat-readonly-adapter-not-wired-to-runtime-and-portal|20261030-v1`. Lees eerst `brain/learning/2026-10-30-cro-commercial-runtime-portal-v1.json`, `docs/changes/2026-10-30-cro-commercial-runtime-portal.md` en de originele Supabase-dagobservatie vóór enig herstel.

Iedere CRO, Growth, Revenue, Heartbeat, ONE BRAIN, Portal of release-agent moet de oorspronkelijke `supabase/functions/powerhouse-commercial-heartbeat-runner/index.ts` hergebruiken. Alleen een **natuurlijke** bestaande Heartbeat-run met service-token mag na de bestaande uitvoering een begrensd read-only CRO-brononderzoek doen en het bestaande `public.brain_records` dagrecord `canonical/cro-commercial-evidence:YYYY-MM-DD` idempotent upserten; technische readback na commit is verplicht. `executed=true` voor de technische run is géén gekwalificeerde lead of omzet; `verified=false` blijft totdat onafhankelijk resultaat en een werkelijk toegepast learning zijn aangetoond. Herhaal geen bulk-BG211 deliveries en voeg geen scheduler, actor, tabel of shadow Brain toe. Een herstelbaar bewijsprobleem schakelt de dagelijkse commerciële executor nooit uit.

Het originele `netlify/functions/powerhouse-cro-other-data.mjs` en `portal-v2/modules/andere-data.js` tonen altijd de zeven ontbrekende bewijsstappen met bronversheid en een aparte `commercialLoopStatus`. Alleen Identity-beheerders en tenant `canonical` hebben toegang; geen aanpassing van consent-, RLS-, status- of betaalbewijsgrenzen. False green preventie in `tests/brain-cro-commercial-runtime-portal-20261030.test.mjs` geldt voor alle volgende release-agents. Lees vóór publicatie exacte PR-head tests, beschermde merge, Edge-functie ACTIVE-versie en Netlify-productie-SHA; controleer de **volgende natuurlijke** run en 2 gescheiden geauthenticeerde portaaltenants. Wanneer een bewijs ontbreekt: log oorzaak, eigenaar en herstel in bestaande Brain, houd `NOT_VERIFIED`; zet geen `LIVE` of `REALIZED_REVENUE` op basis van broncode, geaggregeerde klikken of een groen cronresultaat.


## Preventie: één echt JSONB-object na natuurlijke Heartbeat (30 oktober)
Fingerprint: `powerhouse|cro|brain-jsonb-scalar-after-natural-heartbeat|20261030-v1`.
Bron en regressie: `brain/learning/2026-10-30-cro-heartbeat-jsonb-scalar-v1.json`, `docs/changes/2026-10-30-cro-heartbeat-jsonb-scalar.md`, `tests/brain-cro-commercial-runtime-portal-20261030.test.mjs`.

Alle CRO, Heartbeat, ONE BRAIN en Portal agents moeten naast een succesvolle INSERT en correct record-ID ook onafhankelijk `jsonb_typeof(public.brain_records.payload)='object'`, de originele `contract`-waarde en alle zeven booleaanse `gates` teruglezen. Bij postgres.js nooit `JSON.stringify(payload)` direct op een geïnferreerde `$n::jsonb` bind vertrouwen: gebruik een expliciete tekstparameter met server-side JSONB-parse `($n::text)::jsonb` en regressie. De productie-POST van 08:22Z op 30 oktober bewees dat eerdere code per ongeluk een JSONB **string scalar** opsloeg; dit is `OBSERVED`, niet `LIVE`. Herstel alleen de oorspronkelijke recordlijn, originele Edge runner en admin-only portaal; geen nieuwe cron, schijnomzet, contact-ID of BYPASS. De volgende natuurlijke run moet een object-readback tonen voordat dit incident kan promoveren.


## Eén organisme: originele 15 Heartbeat-lussen zichtbaar in Andere data (30-10-2026)
Fingerprint: `powerhouse|cro|15-loop-assurance-isolated-from-other-data|20261030-v1`.
De **bestaande** `public.powerhouse_loop_assurance_state_v1`, via de originele `brain/observability/one-loop-assurance-readback.mjs`, is leidend voor de actuele 15-lussenbron. De originele admin-only `netlify/functions/powerhouse-cro-other-data.mjs` combineert deze read-only met zijn **bestaande** CRO `brain_records` en experiment-/conversiebewijs. `portal-v2/modules/andere-data.js` toont de 15 bronstatussen en zeven CRO-bewijscontroles zonder een tweede classifier, executor of truth store. Wanneer de 15-lussenbron incompleet, oud, corrupt, inconsistent of ongeautoriseerd is, rapporteer `UNVERIFIED`, nooit vervangende `GREEN`. De zeven CRO-gates mogen niet automatisch promoveren omdat de Heartbeat-write technisch is geslaagd.

Op 30 oktober 08:29Z was de gecontroleerde bron **8 GREEN, 2 AMBER, 5 RED**. Dit zijn niet zeven commerciële successen. Agents prioriteren de originele rode guards binnen de bestaande eigenaar, met bewijs van analyse → beslisactie → providerreadback → geverifieerd bedrijfsresultaat → toegepast ONE BRAIN-learning → volgende natuurlijke run. Geen wijzigingen aan consent, CRM of omzetregistratie om groen te simuleren. Zie `brain/learning/2026-10-30-cro-canonical-15-loop-portal-v1.json`, `docs/changes/2026-10-30-cro-canonical-15-loop-portal.md` en `tests/brain-cro-one-loop-portal-20261030.test.mjs`. Geauthenticeerde twee-tenant-proef blijft bij oorspronkelijke Portal Auth-owner (PR #5181), geen parallelle accounts of scheduler. Elke latere CRO/SkillOps-update moet 15-lussenpariteit, verse echte source, originele zeven commerciële gates en tenant-proof apart aantonen.


## Bewijsvaste weekgroei in oorspronkelijke CRO — 30 oktober 2026
Fingerprint: `powerhouse|cro|weekly-growth-missing-comparable-closed-periods|20261030-v1`.
Alle bestaande SEO-, CRO-, Growth-, Social-, Outreach- en omzetagents lezen eerst de originele read-only `growth_page_daily`-trend via `projectWebsiteWeeklyGrowth` in `netlify/functions/powerhouse-cro-other-data.mjs`, plus dezelfde vijftien `powerhouse_loop_assurance_state_v1`-lussen en de originele zeven CRO-evidence-gates. De bestaande Portal V2-pagina `Andere data` toont twee *volledig afgesloten* Europese kalenderweken, met expliciete misdagen, nulbasislijn en steekproefkwaliteit. Bij ontbrekende bronrijen, ongeldige tellers of getrunceerde bron: `UNVERIFIED`, nooit uit nul imputeren of een trend tot commercieel succes promoveren. Een paginaweergave is geen unieke bezoeker. Geregistreerde leads/orders zijn niet automatisch koper-, betalings- of toerekenbaar omzetbewijs.
Gebruik een neerwaartse trend alleen als hypothese/meetgat voor de bestaande Brain/Heartbeat SEO/CRO-cyclus en een gecontroleerd, privacyveilig experiment met originele eigenaar; geen automatische outbound, extra scheduler, parallel register of onbewezen codepromotie. Social views/likes/comments/reposts, websiteverkeer, CTA, gekwalificeerde leads, mailantwoorden, orders en gerealiseerde klantwaarde zijn verschillende funnelstappen; de financiële uitkomst en bewezen leertoepassing hebben voorrang boven vanity metrics. Borg met `tests/brain-cro-weekly-growth-evidence-20261030.test.mjs`, `brain/learning/2026-10-30-cro-weekly-growth-evidence-v1.json`, `docs/changes/2026-10-30-cro-weekly-growth-evidence.md`, System Map en protected productiereadback. Geen groeigarantie of kunstmatig groen.

## Eén stijgende-lijn groeikompas met bewijs (30 oktober 2026)
Fingerprint: `powerhouse|cro|cross-channel-reach-to-paid-order-growth-direction-unjoined-and-unproven|20261030-v1`. Bronnen: `brain/learning/2026-10-30-one-brain-growth-direction-v1.json` en `docs/changes/2026-10-30-one-brain-growth-direction-v1.md`; regressie `tests/brain-powerhouse-growth-direction-20261030.test.mjs`.
Alle bestaande CRO-, SEO-, content-, social-, e-mail- en omzetagents moeten dezelfde `powerhouse_growth_source_daily_v1`, de originele leeftijdsgelijke `social_metric_snapshots`, `powerhouse_email_reply_events`, `powerhouse_cro_conversion_evidence_v1` en `brain_records` gebruiken. Het bestaande owner-only Andere data toont de samengevoegde wekelijkse **7 volledige UTC-dagen versus voorafgaande 7** voor niet-bot-sessieheuristieken en werkelijk geobserveerde websitekliks (minimaal vijf meetdagen per venster). Social blijft 48h ±6h na publicatie per echt eigen LinkedIn persoonlijk/bedrijf/Instagram kanaal (minimaal vijf volledige vergelijkbare posts voor groei). Niet-verifieerbare providerdata, oude of gemengde posts en geen toestemming zijn **UNKNOWN**, geen `RISING`, `0` of geverifieerde orders.

Originele uitvoerders werken in één PDCA: bronkwaliteit → hypothese → gerandomiseerd treatment/holdout met vooraf vastgelegde KPI en voldoende volwassen samples → veilige release → onafhankelijk provider-, bezoek-, lead-, order- en betaalbewijs → toegepaste ONE BRAIN-learning in een volgende natuurlijke Heartbeat → meten. Als meetbron ontbreekt, herstel die **in de bestaande eigenaar** vóór CRO-promotie. Ontbrekende GSC/GA4, social 48h, CTA/consent, e-mail-reply-naar-order en betaalbewijs zijn leidende prioriteiten, niet automatisch uitgevoerde acties. Een hogere like- of viewcount is niet gelijk aan lead of betaling. Werk naar stijgende KPI's en hogere website→order-conversie, maar garandeer geen stijging, vervals geen telling en versoepel geen consent-/privacy- of productiegates. Bestaande scheduler, Brain en portal blijven exclusief; geen nieuwe verzender of parallelle meting.


## CRO ingest-recency vs echte orders (30-10-2026)
Gebruik de bestaande read-only `projectCroEventRecency` en `projectWebsiteWeeklyGrowth` van de oorspronkelijke `netlify/functions/powerhouse-cro-other-data.mjs` vóór elke geautomatiseerde SEO/CRO-hypothese. De oorspronkelijke restricted `last_persisted_event_at` vertegenwoordigt gebeurtenistijd, niet ingest-Ack; stilte >6h/24h is alleen `NO_RECENT_EVENT_EVIDENCE` / `EVENT_RECENCY_EVIDENCE_DUE`, nooit bewezen nulconversie of defect. Eerst bron- en consentbewijs met echte ID's, daarna originele experimentholdout en werkelijke afspraken/offertes/betaalde orders naar ONE BRAIN learning application. Alleen de bestaande Heartbeat gebruikt de learning; sluit geen green business obligation bij een technische 204, pageview of like. Fingerprint `powerhouse|cro|event-recency-hidden-under-healthy-minute-drain|20261030-v1`. Regression `tests/brain-cro-event-recency-proof-20261030.test.mjs`. Geen tweede writer/scheduler, kunstmatige uplift of verplicht dagelijks stijgende aantallen.

## Kanaal → CTA → vrijwillige lead → onafhankelijke order in één bestaande CRO-lus (30 oktober 2026)
Fingerprint: `powerhouse|cro|consented-channel-to-cta-attribution-and-session-root-split|20261030-v1`.
De twee bestaande website-meetproducenten `assets/meting.js` (sitebreed) en `tools/seo-order-engine/measurement.mjs` (gegenereerde money pages) blijven **wederzijds exclusief** voor commerciële CTA-events en delen dezelfde tabblad-sessie-ID via `bg_meting_sessie` en `bg_growth_session`. Alleen na actuele analytics-toestemming krijgt een Growth Event een **gecontroleerde kanaalcategorie**, medium en vaste campagnecategorie voor LinkedIn persoonlijk/bedrijf, Instagram, e-mail, Google/Bing of overige referral. Ruwe UTM-waarden, referrer-URL's, persoonsgegevens en gratis tekst worden niet naar de oorspronkelijke `/api/growth-event` verzonden. Zonder toestemming geen nieuwe marketingbronattributie. Een HTTP 202 is alleen queue-acceptatie: onafhankelijk persisteren/Brain-readback noodzakelijk.

De eigenaar gebruikt uitsluitend bestaande `growth_events`, `growth_page_daily`, `social_metric_snapshots`, `growth_outcomes`, `powerhouse_sales_outcomes` en de originele ONE BRAIN/Heartbeat. De eigenaar-alleen pagina `Andere data` toont broncategorieën van echte CTA-registraties als **waargenomen**, nooit als gekwalificeerde lead, betaalde order of bewezen groei. Eerst bronkwaliteit en bot/consent + 7/14-daagse cohort, dan vrijwillige CTA en A/B-test met control+treatment, pas daarna onafhankelijke betaalprovider-ID, echte orderattributie en toegepast leereffect. Geen tweede eventwriter, scheduler, BG211 backlog-bulk-replay, GA4-bypass of synthetische order. Zie `brain/learning/2026-10-30-cro-consented-first-touch-attribution-v1.json`, `docs/changes/2026-10-30-cro-consented-first-touch-attribution.md` en `tests/brain-cro-consented-first-touch-attribution-20261030.test.mjs`. Verbetering pas groen na natuurlijke productie-observatie en onafhankelijk resultaat.

## Drie resultaatlussen op één originele CRO-bron — 30-10-2026
Voordat CRO/SEO agents een hogere conversie, organische groei, nieuwe orders of een betere klantreis claimen, lees `compoundImprovement` in de originele beveiligde `/api/powerhouse-cro-other-data`. De eerste lus vereist echte consented CTA-event-ID → gekwalificeerde koper → onafhankelijke betaalprovider + attributie → toegepast ONE BRAIN-resultaat. Tweede lus vereist tenant-geautoriseerde klantportaalactivatie, taakvoltooiing, gecontroleerde UX-variant en klantresultaat; ruwe `/portal-v2` page-events kunnen admin/previews zijn. Derde lus vereist incidentherstel, werkelijk volgende natuurlijke agentrun en gemeten lagere foutrecidive. Leerregels zonder onafhankelijke evaluatie = `EVIDENCE_DUE`; optimaliseer alleen via originele experimentpolicy en voldoende sample/holdout. Geen extra scheduled collector, outreach, ongeoorloofde meting of gebruikersprofiel. Volg fingerprint `powerhouse|compound-organism|connected-not-proven-daily-value|20261030-v1`.


## Evidence-first traffic → CTA → buyer → paid order — 30-10-2026
Contract `POWERHOUSE_ONE_BRAIN_COMMERCIAL_FUNNEL_V1`. Read original `/api/powerhouse-cro-other-data` `commercialGrowthFunnel` in addition to original exact CRO counts, 7-day closed-week source and 15-loop truth. Stage statuses distinguish descriptive social views/likes/comments/reposts, consented nonbot website event records (NOT unique visitors), actual primary_cta_click persist IDs (a Netlify 202/204 is NOT persist confirmation), real voluntarily qualified leads, provider-authorized PAID order and naturally applied ONE BRAIN learning. Missing/stale/incomparable source is UNVERIFIED; zero stored CTA does not show visitors never clicked. Discover, code and protected-test a safe measurable correction before experiment; then champion/challenger with real holdout and customer/paid outcome, not likes alone. No new tracking without consent, no second scheduler, no cross-tenant customer data and no paid outcome claim on provider reference alone. Log original fingerprint `powerhouse|one-brain|growth-funnel-observed-engagement-not-attributed-sales|20261030-v1`, code SHA, original provider ID, exact prod, next natural skill application and human docs; keep heartbeat reality 8/3/4 until independent proof. Regression `tests/brain-commercial-growth-funnel-closed-loop-20261030.test.mjs`.


## Exclusive generated-primary CTA route parity / verified order proof (30-10-2026)
Fingerprint `powerhouse|cro|seo-generated-cta-owner-route-parity-gap|20261030-v1`. Existing `#bg-growth-measurement` SEO/money-page producer is the sole CTA writer when present; `assets/meting.js` must continue suppressing duplicate commercial events. Track same-origin in-<main> /zelfscan, /frisse-blik, /afsluiten, /contact, /aanmelden, /prijzen with original event-ID/first-party source; outside-main and external href never become marketing CTA under fallback. Preserve user consent, campaign privacy, bot/tenant/duplicate gates, original original growth-event queue/drain/readback. Observe actual Supabase persisted original event-ID first; HTTP202, synthetic tests, page views, forecast and provider-reference alone do not prove conversion or paid orders. Compare controlled actual buyer cohorts, log source root cause/PR+production SHA, document and next-natural learning. Validate `tests/brain-cro-generated-primary-cta-owner-gap-20261030.test.mjs`, keep original one-loop red guards until separate real outcome.


## Checkout page-error recovery and payment safety — 2026-11-02

Original canonical page/SEO CI run `41430693011` failed on `/afsluiten` because a decorative plan-benefit DOM target was null at the checkout runtime's `textContent` assignment. The root page output contract differs from runtime expectations at the moment of execution; the specific transforming builder step is not independently proven. Fingerprint: `powerhouse|website|checkout-benefit-dom-missing|20261102-v1`. Never dismiss this as SEO copy debt or stop at a green unit test.

**Original recovery contract:** use the existing checkout runtime only. For the three non-payment plan-benefit IDs `sources`, `freshness`, `automation`, restore a missing `li` inside the original plan card before rendering text (idempotently); mark restored DOM for readback. Missing plan container and unknown IDs must still fail. Never recover/forge the payment form, readiness, success confirmation, customer/order reference or identity: provider readiness `selfServeAvailable===true`, actual checkout creation and independently verified completed payment remain mandatory.

**Prevention and learning:** test missing DOM benefit fixture and malformed/unknown-ID negative paths in `tests/brain-checkout-benefit-dom-recovery-20261102.test.mjs`; replay existing `tests/brain-saas-checkout-build-preservation-v1.test.mjs` and browser `Pagina- en SEO-controle` with all 89 pages. Require exact-head Required, BRAIN, CodeQL, production Netlify commit equality and postdeploy real-browser /afsluiten readback. Track the 90 medium and 18 low SEO findings separately from the one blocking JavaScript error. Maintain one original ONE BRAIN incident with evidence and no-recurrence checks; no extra scheduler, publisher, telemetry producer or false paid order.

## Checkout status element fail-closed regeneration — 2026-11-02

The original page/SEO native browser run `41436276607` on protected checkout main `95b098996b724f79ad210c3b733250029dad5b1b` still observed one JavaScript TypeError: `Cannot read properties of null (reading 'style')` in the original `setCheckoutReady` at `/afsluiten`. The tracked HTML contains `id="status"`, but the built browser DOM did not expose it at the moment of readiness display. This is independent of the already repaired decorative plan-benefit nodes (#5283). The original page/SEO candidate PR creation also failed with `GitHub Actions is not permitted to create or approve pull requests`; never count that failed candidate handoff as product green.

The original checkout may idempotently rebuild ONLY the non-financial `div#status.status[role="status"][aria-live="polite"]` inside the already-existing real payment form when it is missing. Require the existing form AND submit control as preconditions, and set `checkoutReady=false`/disable existing controls if any prerequisite cannot be independently proven. Never fabricate a form, submit button, provider status, payment success, subscription, order or authorization. Keep server-side readiness `selfServeAvailable===true`, real checkout creation and provider payment receipt as absolute authority. Historical/shadow/canary tests shall delete the cosmetic status DOM node and verify idempotent restoration, visibility of the fail-closed message, blocked inputs/submit, no forged form, unchanged payment provider path and no side effects. Require full original exact-head Required, CodeQL, BRAIN, Page/SEO runtime 89-page check, protected main merge and native Netlify exact-commit deploy before calling the browser incident resolved. The older 90 medium/18 low SEO findings remain separate open obligations.

**Checkout build source-identifier false-positive prevention (02-11-2026):** Original Required #41437697752 preflight rejected `CHECKOUT_TARGET_INVALID:source:status:2` because the existing `checkout-build-integrity.mjs` counts a raw `id='status'` sequence *inside JavaScript* alongside the real static HTML element. When rebuilding an optional non-payment DOM node, use `el.setAttribute('id','status')` rather than `el.id='status'` while preserving actual status uniqueness and accessibility. The original VM fixture must reflect the new node ID as browsers do. Keep the existing integrity gate strict and test `assertCheckoutContract` on the actual candidate HTML plus real built-site browser checks. Never confuse a textual duplicate with a verified runtime DOM duplicate; record provenance and keep payment provider/revenue claims fail-closed.

## Original Pagina/SEO writer: no date-only PR churn (2026-11-02)

Original native Page/SEO #41439896307 proved **89 pages with zero browser JS errors**, but a generated `seo-status.json` clock-only diff forced `gh pr create` under an Actions token that is *not allowed* to create PRs. Preserve the original repository PR-creation restriction and one writer. `.github/scripts/seocontrole.py` must preserve the last substantive `bijgewerkt` date and produce **no write** when the canonical SEO owner/pillar payload has not changed. If it changes, require a real bounded candidate, original writer lease, protected Required/CodeQL and independent readback; never silently swallow the unavailable PR-creation permission. The regression `tests/brain-page-seo-status-delta-handoff-20261102.test.mjs` asserts no-op and real-change behaviors and that the existing PR handoff remains fail-closed. Incident #4439 and PR #5294 retain complete native evidence. The 90 medium/18 low SEO backlog and any financial outcomes are separate unresolved obligations. Avoid leaking internal PR/agent/CI jargon into customer-facing pages.

## Incidentbewijs in het bestaande beheerdersportaal (2026-11-02)
Het bestaande `portal-v2/modules/powerhouse-observability.js` toont uitsluitend een geaggregeerde allowlisted projectie van de oorspronkelijke Supabase `brain_failure_registry`; de serverfunctie `brain/observability/failure-coverage-projection.mjs` ziet het afgeschermde bronbewijs. Checkout `SOFTWARE_LIVE_VERIFIED` is technisch, geen betaalde order; SEO `SOURCE_LIVE_NATURAL_PENDING` blijft oranje tot een nieuwe natuurlijke run; `OPEN_AUTHORIZATION` voor native GitHub Actions PR-creatie blijft oranje, nooit via een ongerelateerde deploy op groen. Ontbrekend providerbewijs of onjuiste fingerprints geven `UNVERIFIED`, geen nulwaarden. Geen rauwe incident-/tenantgegevens of geheimen in de browser, geen andere scheduler, writer of automatische betaal/publicatieactie. Regressietest: `tests/brain-portal-failure-coverage-readback-20261029.test.mjs`.


## 2026-11-02 — original Portal source-recovery projection must be tested at all three bounded reads

Original full BRAIN delivery for protected/merged #5298, https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/actions/runs/41451145109, failed exactly one original backend assertion `server-to-server coverage keeps private incident evidence out of portal`: `3 !== 2`. Cause is a stale **test-only** `fakeFetch` and 2-call assertion, not independent evidence of a data leak. The original server contract now performs three authenticated bounded source reads (aggregate failure registry, predictive exact fingerprint, allowlisted checkout/SEO/PR-handoff group). The third read is *required* for the existing truthful website incident status. Retain all three and never return raw `evidence`/fingerprints/keys to the frontend.

**Mandatory protected regression:** `tests/brain-predictive-portal-runtime-truth-20261030.test.mjs` must verify the exact call order and scoped `fingerprint=in.` third read, use three structurally exact allowlisted incident rows with a private canary marker, assert `websiteRecovery.status==='READBACK_COMPLETE'`, all three separate non-green statuses in absence of proof, and `DO_NOT_LEAK` absent from the resulting browser-facing projection. Run the same test under learning historical replay, shadow and canary. Do not weaken original authenticated Netlify server read model, add a public incident endpoint, collapse sources into zeros, or mark an incident `PROVEN` because a mock returns data.

Fingerprint `powerhouse|portal|brain-failure-coverage-third-server-readback-test-drift|20261102-v1` and original PR #5298 preserve historical FAIL; original new protected recovery is a bounded privacy-replay fix, with human documentation `docs/changes/2026-11-02-portal-three-source-private-regression.md` and no new portal writer. Existing original #5245 UI approval truth writer lease remains BLOCKED for non-owner; it must independently reconcile and merge before its UI is live.

- Visitor target (`config/visitor-growth-target.json`): measure daily qualified visits (7-day average, unmeasured = UNKNOWN); max 3 changes per day, measured after 14 days; one keyword one canonical page (5 Nov 2026, fingerprint `seo|visitor-target-skill-sync|20261105-v1`).


## Permanente CRO-waarheidsregel · 9 november 2026

De originele weekly `bg-experimentcyclus` mag een geslaagde cron, AI-voorstel, PLANNED-record, post, metricsnapshot, groen guard-receipt of registratie van een learning NOOIT als daadwerkelijk uitgevoerd experiment of verbeterde omzet tellen. Rapporteer gescheiden: plan, autorisatie, GitOps-mutatie, protected merge, exact productie-readback, real-world assignment en exposure, volwassen control/treatment-meting, gekwalificeerd outcome/providerbewijs en hergebruik van les in de volgende natuurlijke actie. Bij een PLANNED-record zonder productiebehandeling: `PROPOSED_NOT_DEPLOYED`, eigenaar + concrete herstelactie en geen groen `bg_bewijs`. Bij te weinig meetbewijs: `INSUFFICIENT_OBSERVED_TRAFFIC`, niet als positieve of negatieve conversie. Instrumentatienamen zoals `BUTTON` niet verwarren met echte DOM-copy; eerst exacte oorspronkelijke pagina en releasehash controleren.

Het bestaande admin-token voor website-experimentactivatie blijft verplicht; geen service-role omweg. De oude `growth_brain_queue` `delivery-disabled`-registraties nooit massaal replayen, nooit robot-events in zakelijke uitkomsten omzetten. De eigenaar dient een echte omkeerbare wijziging via de bestaande protected branch/release te sturen, bij te weinig volume slechts descriptief te rapporteren en conclusies met consent-aware bron-/providerbewijzen te onderbouwen. Geen tweede planner of executor. Bronincident: `docs/changes/2026-11-09-cro-execution-truth-gate.md`, P0 issues #4900 en #4198.

## Permanente websitebrede dagelijkse SEO- en CRO-lus — 10 november 2026
Fingerprint: `seo|sitewide|daily-audit-to-conversion-learning|20261110-v1`. Dit is een aanscherping van de **bestaande** Powerhouse SEO Order Engine, niet een nieuw uitvoerpad. Authority: `config/seo-growth-loop.json#optimization.sitewide_daily_audit` en uitsluitend de bestaande dagelijkse taak/website-writer BG169.

Iedere natuurlijke dagelijkse uitvoering moet de hele publiek indexeerbare productie-estate ontdekken door LIVE sitemap.xml, robots.txt, canonieke NL/EN registry en publieke gekoppelde routes te reconciliëren. Leg `discovered`, `scanned`, `excluded-with-reason`, `failed`, `missing`, UTC-tijdstip en bron per canonical vast. Zonder afgedekte routes is de status `COVERAGE_INCOMPLETE`, niet groen. Controleer status/redirects, noindex/robots, canonicals, hreflang, titel/description/H1, valide zichtbare schema-data, crawlbare interne links/orphans, mobiele toegankelijkheid, afbeeldingen, snelheid/Core Web Vitals mét echte velddata waar beschikbaar, privacy en beveiligingsimpact.

Koppel iedere zoekvraag in GSC (afgeronde 28 dagen versus eerdere 28, met latentie) aan de juiste NL/EN canonical en zoekintentie. Gebruik DataForSEO uitsluitend begrensd en als complement voor commerciële SERP-/volume-opportunities; markeer verouderde of ontbrekende data UNKNOWN. Werk bestaande canonieke money pages bij vóór nieuwe publicaties en voorkom kannibalisatie. Koppel CRO aan echte niet-robot-bezoeken, CTA's, serverbevestigde leads, kwalificatie, afspraken, orders en externe betaalbewijzen. A/B-experimenten alleen via het ene bestaande register, met echte control/treatment-toewijzing en voldoende volwassen uitkomsten; de homepage-/zelfscan-uitzondering blijft intact.

Neem maximaal drie veilige, omkeerbare, onderbouwde verbeteringen per cyclus; bij onvoldoende bewijs `NO_SAFE_CHANGE_WITH_EVIDENCE` plus volgende bronactie. Per wijziging: hypothese, bron, canonical, metric, baseline, rollbackconditie, eigenaar/lease en test. Direct autonoom via bestaande protected Required/BRAIN/CodeQL, preview en CI naar BG169/Netlify zodra alle gates groen zijn; nooit direct naar main, geen tweede publisher, geen nieuwe cron, geen consent/payment-omweg. Na merge: controleer exact commit SHA in Netlify én publieke pagina plus meetevent/echte outcome. Zonder onafhankelijk bewijs geen LIVE-claim. Herstel herstelbare fout in dezelfde lineage, met dedupe, backoff en open Brain-verplichting. Handshake met originele ONE BRAIN owner ACK → Heartbeat → portaal → volgende dag; les pas bewezen na werkelijk hergebruik. Echte menselijke bevoegdheidsgrenzen blijven HUMAN_ONLY, terwijl andere acties doorlopen.

Writeback voor deze fingerprint vereist dezelfde release-lineage voor: deze skill, `config/seo-growth-loop.json`, `platform/system-map/canonical-system-map.mjs`, `docs/brain/component-registry.json`, `brain/learning/2026-11-10-sitewide-seo-cro-daily-audit-v1.json`, change + ledger en de regressietest `tests/brain-seo-conversion-orders-v1.test.mjs`. Een policy-check alleen bewijst geen dagelijkse crawl, experiment, veilige merge of productieconversie.


## 2026-11-11 — Canonical Portal→CRO autonomous decision and closed-loop receipt (#4215)

Fingerprint: \`portal|cro|source-verified-autonomous-decision-receipt|20261111-v1\`. This **extends the existing original** Portal V2 / ONE BRAIN / Heartbeat / Powerhouse CRO owner, not a second agent, scheduler, experiment registry, writer, publisher, CRM, tenant store or delivery lane. The existing \`platform/agents/agent-team.mjs\` growth, UX and reliability specialists have advisory/verification tasks; only the original leased implementation/release executor may write the authorized change.

1. **Source and trigger.** Read an actual authenticated tenant-scoped saved \`/api/portal-state\` revision and independently acknowledged original \`BusinessInput\` record, or a fresh original authorized market/GSC/GA4/operational source observation. Link its immutable source revision, principal/tenant, affected pages, model/causal dependencies and provenance to the **same** original Brain obligation. An unsaved draft, demo, POST-only acceptance or memory-only UI runtime event does **not** trigger a claimed durable customer change. Empty numeric values remain unknown; never invent baselines or financial effects.
2. **Choose autonomously, within evidence.** Reuse original \`powerhouse_optimization_candidate_v1\`, \`powerhouse_optimization_closure_truth_v1\`, \`powerhouse_autonomous_experiment_readiness_v1\`, \`powerhouse_cro_experiment_evidence_v1\` and the existing experiment assignment authority. Rank eligible reversible candidate changes by evidence freshness, customer relevance, severity of friction, plausible value, engineering risk, testability and rollback readiness. Reject a candidate lacking an original owner/lease, consent, measurement baseline, independent revision/readback, uncontaminated control/treatment allocation or safe release gate. Return \`REVIEW_REQUIRED\` / \`NO_SAFE_CHANGE_WITH_EVIDENCE\` and the **specific next original source action** rather than forging treatment or declaring green. Do not change protected rights, compliance, billing, content safety, third-party outreach or security constraints automatically.
3. **Single original execution.** For an eligible candidate, select one hypothesis, one primary metric, one variable, one owner, one canonical action ID, eligible exposure denominator, baseline, holdout/control, guardrail metrics, minimum maturity, stop/rollback rule, source SHA and due time. Claim the original writer lease. Use original controlled experiment assignment (never double-assign) and protected PR→Required/BRAIN/CodeQL/security checks→protected merge→Netlify/Supabase exact-source production readback. Autonomously promote a safe reversible change **after** all obligatory checks succeed; user reapproval is not required unless a provider, consent, payment, authorization or irreversible act truly requires it. No direct main push and no unauthorized automatic email/LinkedIn send.
4. **Mandatory handshakes.** Preserve an immutable \`sourceRevision + tenant + candidate/action/experimentId\` lineage. On an original-tenant portal write, prove server GET readback, original BusinessInput consumer ACK, exact affected-page recalculation or explicit \`REVIEW_REQUIRED\`, original Powerhouse decision consumption, Heartbeat stage receipt, exact deployment/provider evidence and separately observed customer action/outcome. Each original consumer must be matched to the same ID and revision before advancing. No consumer ACK merely because the producer emitted 2xx. If a stage is absent, keep the original obligation \`OPEN\` with owner, failure reason, retry-after, escalation and next original dispatch; never silently age out, skip or reset the executor. Retry in the already-owned lineage with idempotency/backoff; on genuine source conflict fail closed and re-read rather than overwriting a newer customer value.
5. **Measure and learn.** Observe real eligible traffic and assignment denominators, treatment/holdout contamination, full mature measurement window, privacy consent, qualifying CTA, persisted lead, qualified conversation, order and independently paid revenue separately. \`INSUFFICIENT_MATURED_ASSIGNMENTS\` is **not** winning CRO; before/after is not causal attribution. Only an independently comparable outcome plus original BRAIN learning receipt allows a subsequent natural run to reuse the lesson. A learning-record write alone is not proof of a better next action. Show entrepreneurs the one prioritized source-backed next action, the updated dependent sections and honest \`PENDING/REVIEW_REQUIRED/PROVEN\` stages in the original protected portal.
6. **Prevention and incident.** On every unacknowledged handoff, stale source, routing mismatch, tenant conflict, test error or missing outcome, update the original P0 #4215 / original #4198 fingerprint, owner, source evidence, root cause, tests, rollback, repair attempt, independent readback and prevention; do not spawn another executor or close the source incident. Regression \`tests/brain-portal-cro-autonomous-decision-handoff-20261111.test.mjs\`; human runbook \`docs/changes/2026-11-11-portal-cro-autonomous-decision-handoff.md\`. Code/skill projection is only **source-policy** proof; two authenticated tenants, actual original CRO treatment, provider/outcome readback and learned next-cycle effect still need independent production evidence.

Real production readback at 2026-11-11 08:58 UTC: original \`powerhouse_autonomous_experiment_readiness_v1\` state \`LATENT_WAITING_FOR_ELIGIBLE_ACTION\`, zero assignments and zero treatment/holdout allocations; \`powerhouse_cro_experiment_evidence_v1\` reports \`INSUFFICIENT_MATURED_ASSIGNMENTS\`; 14 \`powerhouse_optimization_candidate_v1\` rows are \`candidate\` and their original closure projection is \`REVIEW_REQUIRED\`. This is a truthful baseline, **not an instruction to mass-promote** or fake experiment results. Next step belongs to the original CRO decision owner using verified eligibility and original lease.

## 11 november 2026 — CRO neemt autonoom een veilige beslissing binnen dezelfde bewezen Powerhouse-ontvangstketen

Fingerprint: `powerhouse|all-loops|one-owner-receipt-cro-autonomous-decision-continuity|20261111-v1`. Gebruik uitsluitend de 14 bestaande Agent Fabric-specialisten, bestaande tenant-eigen Portal V2 BusinessInput, ONE BRAIN, Powerhouse, Heartbeat, `powerhouse_loop_assurance_registry_v1`, `powerhouse_loop_assurance_state_v1`, bestaande bronclaims en oorspronkelijke scheduler #171. Alle 15 lussen moeten onafhankelijk gecontroleerd worden; geen tweede executor, nieuwe cron, dubbele writer, nieuwe commerciële store of alternatieve publicatie. Een kanaalfout mag niet automatisch alle andere onafhankelijke kanalen stilzetten; ontbrekende centrale evidence laat alle betrokken lussen RED.

**Eerst de exacte overdracht:** per `tenant + sourceRevision + capability + providerEventId` de serverpersistente bron GET, oorspronkelijke producer-ID, originele consumer claim, zaak-/experiment-ID, downstream Powerhouse/Heartbeat-ACK en de afhankelijke Portal-weergaven verifiëren. Niet als voltooid tellen bij slechts HTTP 200, POST, cron, ACK_RECEIVED_NOT_PROCESSED of bronzichtbaarheid. Historische overdue records niet laten verouderen uit de controle. Bij `RESULT_UNKNOWN` eerst originele provider-idempotente readback, nooit blind een e-mail, blog, socialpost of transactie herhalen. `OPEN`, `REVIEW_REQUIRED` en `EVIDENCE_DUE` blijven staan tot onafhankelijke uitkomst en echte volgende natuurlijke leeruitvoering.

**Zelfstandig CRO kiezen:** Growth/SEO/UX-agent selecteert de hoogst kansrijke bron-bewezen kandidaat uit `powerhouse_optimization_candidate_v1`, `powerhouse_optimization_closure_truth_v1`, `powerhouse_autonomous_experiment_readiness_v1` en `powerhouse_cro_experiment_evidence_v1`, met privacy/consent, risico- en kostenlimiet, eenduidige oorspronkelijke eigenaar, werkelijk gebruikersprobleem, falsifieerbare hypothese, meetbron en baseline. Kies maximaal één daadwerkelijk eligible, veilige, omkeerbare CRO-aanpassing per oorspronkelijke writer lease. Zet zonder verdere livegangvraag via bestaande protected Required + CodeQL + Supabase preview + main merge + provider-exact Netlify/Supabase-productie-readback door zodra alle harde gates groen zijn. Randomiseer en registreer treatment + holdout met echte toewijzingen; behoud controlegroep, voorkom sample-contaminatie en meet voldoende volwassen acties/uitkomsten. Laat pas een bewezen winnende aanpak toepassen in een later oorspronkelijk run met onafhankelijke Heartbeat/ONE BRAIN-ACK. Een pagina-optimalisatie, zoekwoordwijziging of extra CTA zonder gemeten conversie is experiment-hypothese, geen bewezen omzet.

**Als gegevens niet eligible zijn:** kies zelfstandig de veiligste eerstvolgende bronreparatie, met `NO_SAFE_CHANGE_WITH_EVIDENCE`, concrete source gap, `recovery_owner`, `recovery_action`, due_at, achterliggende ONE BRAIN-verplichting en readback op de volgende natuurlijke run. Zet `REVIEW_REQUIRED` kandidaten niet automatisch live en verzin geen holdout, conversie, toestemming, gegarandeerde Google-ranking of inkomsten. Bronstatus op 11 november 2026: `LATENT_WAITING_FOR_ELIGIBLE_ACTION`, `assignments=0`, `treatment_assignments=0`, `holdout_assignments=0`. De norm is een doorlopende betrouwbare beslis- en verbeterketen, **niet** dat uitvoering of uplift zonder werkelijk bewijs groen wordt verklaard.

Original incidenten: https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198 en https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4215. Regression: `tests/brain-original-all-loop-cro-handoff-continuity-20261111.test.mjs`, learning `brain/learning/2026-11-11-original-all-loop-cro-handoff-continuity-v1.json`.

## 11 november 2026 — Pricing package advisor: één native keuze en één originele CRO-intent

Fingerprint `pricing|package-advisor|three-fields-not-measured-or-linked|20261111-v1`, originele eigenaar #4198 en context #4215. De `pkgSize`, `pkgGoal` en `pkgMode` selecties op NL/EN `/prijzen` blijven op de actuele pagina en bepalen vóór een klik exact één gewone, toetsenbordtoegankelijke `/pakketadvies?size=...&goal=...&mode=...` link. De website registreert `data-bg-conversion=pakketadvies` via de **bestaande ene** `bg-growth-measurement` emitter, dus geen andere uitvoerder, trackingtabel, cron of klikomleiding. Een prijsadvies-klik is `consider`, niet een gekochte licentie, geautoriseerde broninformatie of externe providerontvangst. Bestaande catalogustarieven, checkout en toestemming blijven de autoriteit; een anonieme selectie mag nooit automatisch in een klanttenant worden gekoppeld. Bron-/effectanalyse in de bestaande Powerhouse/Heartbeat-lus pas na onafhankelijke eventreadback, volwassen treatment/holdout en volgende geautoriseerde uitvoering. De Engelstalige marketingpagina mag niet claimen dat de onderliggende Nederlandse `/pakketadvies` al een volledig gelokaliseerde EN-bestemming is. Regressie `tests/brain-pricing-advisor-original-cro-handoff-20261111.test.mjs`; publiceer uitsluitend via original protected Required/CodeQL, exact Netlify/current-main production readback.


## 12 november 2026 — ONE BRAIN over alle commerciële invoervlakken, alleen werkelijke Heartbeat-closure

Fingerprint `portal|all-fields-external-scans-pricing|original-source-consumer-heartbeat-receipts|20261112-v1`. Houd alle originele prijsregels, `/prijzen` en `/pakketadvies`, checkout-provider, publieke scans, website CRO, klantportaalvelden en geautoriseerde externe connectoruitkomsten in **dezelfde** oorspronkelijke commerciële verplichtingsketen (#4198, gekoppeld #4215). De prijsadviseur/websiteklik is uitsluitend `INTENT_OBSERVED`; `scan_completed` is uitsluitend technische source/growth-ACK, geen gekwalificeerde klant. Alleen expliciete toestemming, juiste tenant, betrouwbare externe bronidentiteit, afzonderlijke provider-ID of order/afspraak-readback, onafhankelijke eindmeting, geldig treatment+holdout en next-run toegepaste leerregel mogen een zakelijke uitkomst afsluiten.

Verplicht bron→consumer-revisie en originele owner-ACK bij elke overdracht. Bij niet-geregistreerde connector, verouderde GA4, ontbrekende commerciële providerontvangst, scan zonder geautoriseerde claim of onvolwassen A/B-experiment blijft het concrete causale gat `EVIDENCE_DUE` bij de oorspronkelijke eigenaar en mag website-live, SEO-groen, CI-green of Powerhouse-status niet als `FULL_GREEN` worden gecommuniceerd. Herstel veilige problemen autonoom in originele queue/journal met idempotentie en logging; nooit nieuwe executor of parallel publicatiepad. Regressie `tests/brain-original-all-inputs-one-loop-contract-20261112.test.mjs`.

## 12 november 2026 — ChatGPT- en Claude-vindbaarheid als onderdeel van de bestaande SEO-lus

Fingerprint `seo|public-ai-search-discovery-and-proposition-truth|20261111-v1`; één oorspronkelijke uitvoerder: **Powerhouse SEO Order Engine / BG169**. Dit is geen extra scheduler, contentuitgever, meetdatabase, parallelle SEO-machine of marketingclaim. Registratie in `config/seo-growth-loop.json#optimization.ai_answer_visibility`, systeemkaart, agent-team, ONE BRAIN-learning en menselijke wijzigingsdocumentatie is verplicht.

**Discoverability-broncontrole per bestaande dagelijkse SEO-audit:** leg per publiek canoniek NL/EN-pad de effectieve HTTP-indexeerbaarheid, sitemap, canonical, zichtbare inhoud, Organization/SoftwareApplication-schema en link naar bestaande intent-owner vast. Controleer `robots.txt` voor **OAI-SearchBot**, **ChatGPT-User**, **Claude-SearchBot**, **Claude-User**; houd trainingsbots GPTBot/ClaudeBot conceptueel gescheiden. Controleer `llms.txt` op actuele portal-/dienstverleningsterminologie, prijsclaims en strijd met zichtbare productpagina's. Een crawler-Allow of `llms.txt` is **geen bewijs van vermelding in ChatGPT/Claude**.

**Antwoordzichtbaarheid:** gebruik een vaste, versiebeheerste steekproef van 20 zakelijke niet-merkgebonden probleemvragen (kennisborging, AFAS/Exact/M365 koppelingen, AI-adoptie, bedrijfsvoering, data/AI-governance, mkb-zelfscan), met aparte provider- en datumregistratie. Alleen met toegestane daadwerkelijke ChatGPT/Claude-antwoorden mag je `observed_mention`, `observed_citation` en bestemmings-URL registreren; zonder toegang is de status **NOT_MEASURED** in plaats van 0%. Geen fictieve quotes, garanties over AI-rankings of kunstmatig gecreëerde vermeldingen. Gebruik echte verwijzende pagina's en gemeten scans, gekwalificeerde leads en betaalde orders voor CRO. Behoud bron- en privacyregels.

**Eén volledige overdracht:** publiceer alleen via originele BG169 writer lease en beschermde Required/CodeQL/preview; verifieer exacte gemergede commit op Netlify + publieke `/robots.txt` en `/llms.txt`. Maak pas na onafhankelijke readback een technische LIVE-claim; AI-vermelding is een afzonderlijk gemeten resultaat. Elke meet-/release-fout houdt oorspronkelijke ONE BRAIN-verplichting open met `owner`, `correlation`, `retry/backoff`, `source_revision` en onafhankelijke `consumer_ack`; pas daarna naar Heartbeat, Portal en volgende oorspronkelijke run. Geen bypass van beschermde checks, tweede planner of afsluiten zonder resultaat.

Regressie: `tests/brain-ai-discovery-20261111.test.mjs`. Bronstatus bij toevoeging: PR #5631 auto-merge ingesteld; Required/CodeQL-providerqueued zonder jobs, productie en daadwerkelijke AI-citaties **niet bewezen**. Controleer officiële providerstatus voordat je groen meldt.


## Blog href integrity — 12 november 2026
Fingerprint `seo|blog-href-canonical-integrity|20261112-v1`. De bestaande `agent-seo-content` en de oorspronkelijke blogpublicatiepoort blijven enige uitvoerder; geen tweede writer, cron of publicatiekanaal.

Vóór een nieuw publiek artikel de beschermde PR kan passeren: controleer **iedere** `<a href="…">` binnen de artikel-body. Verwerp lege links, relatieve padgissingen zonder root, `javascript:`, `data:`, http, schemaloze externe links en een niet-canoniek apex-host; valideer iedere eerste-partijbestemming tegen de **uiteindelijke canonieke sitemap**. Externe verwijzingen zijn volledige HTTPS-links; controleer die daarnaast op echte status/redirects in de bestaande dagelijkse live-crawl, zonder een extern antwoord te verzinnen. De huidige preflight accepteert bestaande geldige root-relative interne links, maar nieuwe publicatie-output gebruikt bij voorkeur volledige canonieke HTTPS-URL's. Bewaak altijd NL/EN canonicals, wederzijdse hreflang, unieke intent-owner en betekenisvolle ankertekst. Geen auto-publicatie bij gebroken of niet-gepubliceerde interne bestemming; herstel dezelfde kandidaat binnen de bestaande owner/lease en voer de poort opnieuw uit.

Bewijs: `scripts/ci/blog_technical_seo_gate.py#validate_public_href_targets`; regressie: `tests/brain-blog-href-integrity-20261112.test.mjs`. De broncontrole bewijst geen live HTTP-respons en geen ChatGPT/Claude-citatie: noteer die onafhankelijk na productie-readback als `LIVE_PROVEN`, `NOT_MEASURED` of open herstelstatus. Originele BG169 → ONE BRAIN → Heartbeat → Portal leerlus blijft verplicht.


## 12 november 2026 — dagelijkse aantoonbare bezoekersgroei uit Google, ChatGPT en Claude

Fingerprint `seo|daily-google-chatgpt-claude-qualified-traffic|20261112-v1`. Eén blijvende uitvoerder: bestaande Powerhouse SEO Order Engine / BG169 met **dezelfde oorspronkelijke** publisher, ONE BRAIN, Heartbeat, Portal en originele schrijflease. Geen extra cron, meetdatabase, publicatiestroom of parallel agentteam. Elke dag een brongegronde verbetering uitvoeren **waar veilig**, maar geen dagelijkse positieve bezoekertoename of AI-vermelding garanderen.

**Wat telt als succes?** Werkelijke, niet-robotische en aantoonbaar toe te schrijven Google-organische landingsbezoeken, ChatGPT-verwijzingen en Claude-verwijzingen (als drie afzonderlijke kanalen), plus betekenisvolle CTA, scan, gekwalificeerde lead en betaalde order. Google Search Console-klikken/impressies, Google AI-rapport, AI-crawlerhits, AI-citaties en provider-antwoordvermeldingen krijgen aparte metrics. **316 events zijn geen 316 personen**; een zoekbot is geen bezoeker; ontbrekende attribution is `UNKNOWN`, niet automatisch direct of Google. Gebruik de oorspronkelijke consent- en privacyregels. Rapporteer dagacties en volledige 7/28-dagen-trends; neem GSC-lag expliciet mee en vergelijk 28 afgeronde dagen met de voorgaande 28.

**Aangetoonde defecten in bronstaat op 12-11-2026:** In `growth_events` 316 niet als robot gemarkeerde events / 125 `page_view` events / 38 pagina's afgelopen 7 dagen, maar de referrer-velden van de 125 pageview-payloads bevatten **nul bronwaarden**. 15 `powerhouse_seo_keyword_intelligence_v1` records zijn alle ouder dan 7 dagen (nieuwste 25-10-2026). `bg_ga4_sync` rapporteerde `ok` met negen opgehaalde pagina's en **nul ingevulde metingen**, na eerdere fouten `GA4_ZERO_DESPITE_CONSENTED_SITE_EVENTS`. DataForSEO gaf lege NL organic domain-rank-resultaten, geen geldig bewijs van nul rankings. Alle problemen terug naar de oorspronkelijke bron-/meeteigenaar; herstel dezelfde ingestie, attribuutmapping, GSC-auth/versheid en source/consumer-ACK. Een groene scheduler of `ok` met nul geverifieerde nieuwe data is geen groene meting.

**Dagelijkse actievolgorde:** (1) Bronstatus en consent-correcte GA4/GSC/edge-observaties én attribution herstellen en readback; (2) op verse GSC-query × bestaande canonieke pagina × CTR × positie 4–20 × commerciële kans prioriteren; (3) volledige NL/EN technical SEO, echte toegankelijke OAI-SearchBot/Claude-SearchBot/Claude-User en informatieve evidence-based servicepagina's controleren; (4) liever bestaande commerciële landing verbeteren dan dubbele blogs schrijven; (5) maximaal drie veilige, omkeerbare en onafhankelijke brongegronde acties via beschermde Required/BRAIN/CodeQL → Netlify exacte SHA → publiek live URL; (6) 7/14/28-dagen-effect plus next-run leertoepassing exact terugschrijven naar ONE BRAIN → Powerhouse → Heartbeat → Portal. Meten in ChatGPT/Claude: alleen echte provider-antwoordcitaties met promptversie/tijd en afzonderlijke menselijke referral; zonder toegestane provider-toegang `NOT_MEASURED`. `llms.txt` helpt hooguit bronverduidelijking, is geen rankingsnelweg. GSC en echte eerstelijnservaring zijn leidend; geen massaal AI-tekstproductie, linkspam of schijnreviews.

**Historische kansen, opnieuw valideren vóór uitvoering:** `/bedrijfsprocessen-automatiseren`, `/ai-governance`, `/exact-online-koppeling`, `/api-koppeling-laten-maken` en `/twinfield-koppeling`. Volume- en CPC-schattingen uit september/oktober mogen nooit als actuele marktdata worden gepresenteerd. Leg per pagina intent-owner, source-revision, eerste bewijs, beoogde actie, origineel owner-ACK, provider-event, downstream consumer-processed-ACK en leereffect vast. Blokkerende of ontbrekende data blijven `SOURCE_OR_ATTRIBUTION_DEGRADED` tot onafhankelijk bewezen herstel; bestaande executor blijft actief, zelfde herstelfingerprint, geen onjuiste groenverklaring. Broncodecontract `config/seo-growth-loop.json#optimization.daily_search_and_ai_traffic_growth`; regressie `tests/brain-seo-ai-daily-traffic-growth-20261112.test.mjs`.


## 2026-11-12 — Original blog provider-identity / ONE BRAIN handshake

A first-party blog's provider publication proof is its independently recorded live HTTP 200, exact `www.bedrijfsgeheugen.nl/blog/` canonical URL, original `live_proven_at`, immutable Netlify `netlify_deploy_id` and published/measured state — NOT a mandatory social `external_id`. Keep this as a channel-specific condition inside existing `powerhouse_content_handoff_receipts_v1`; external IDs and `provider_truth_verified` remain strictly mandatory for Instagram/LinkedIn. Never claim GA4/GSC/source_event_id, measurement, analysis, subsequent publication or learning from a successful blog deployment alone. Preserve `tenant_id`, day, original owner, same #171 executor and idempotent ONE BRAIN ACK. Regression `tests/brain-original-blog-netlify-provider-proof-20261112.test.mjs`.


12 november 2026 — gerenderde sitebrede href-integriteit en originele consumer-ACK

Fingerprint `seo|rendered-nl-en-href-full-inventory-and-consumer-ack|20261112-v1`. De bestaande **website release lane** bezoekt alle publieke URLs uit de uiteindelijke sitemap, inclusief NL/EN-gerenderde routes, op mobiel, tablet en desktop. De desktop DOM-run controleert daarnaast **alle** werkelijke `a[href]` met exacte inventaristelling: lege en `#`-placeholder-links, HTTP, `javascript:`, `data:`, scheme-relative, niet-canonieke eigen host en ambigue relatieve links zijn fouten; geldige canonieke eerste-partijbestemmingen moeten in de finale sitemap staan of een expliciet niet-indexeerbare functionele route zijn. Externe HTTPS-hrefs zijn syntactisch geverifieerd; externe HTTP- en redirect-/fragment-/klikreadback vereist de **bestaande** aanvullende live-audit. Geen claim 100% bij een niet-bezochte URL, afgekapt linkoverzicht of afwezige consumer-ACK.

Originele keten, géén tweede scheduler, writer of sitecrawler: SEO/BG169 + website agent → beschermd CI/BRAIN/CodeQL → exacte Netlify-release → publiek URL/redirectbewijs → oorspronkelijke ONE BRAIN-registratie (tenant + source revision + idempotent fingerprint + producer ID) → geaccepteerd **en daadwerkelijk verwerkt** consumer-ACK → Powerhouse → Heartbeat → Portal → op echte metingen gebaseerde verbeterbeslissing en later bewezen leertoepassing. Een mislukte href- of downstream stap blijft OPEN bij de originele eigenaar met oorzaak, veilige begrensde herstelactie, regressie en provider-readback. Een statusbericht of scheduler-uitvoering is geen resultaat. Geen onbewezen claim dat alle website-agenten groen zijn of Google/ChatGPT/Claude-verkeer dagelijks stijgt.

Technische bewijsbestanden: `tools/site-shell/sitewide-href-integrity.mjs`, `tools/site-shell/standalone-visibility-check.mjs`, `tests/brain-sitewide-href-integrity-20261112.test.mjs`; canonieke scope: `config/seo-growth-loop.json#optimization.sitewide_daily_audit.rendered_href_integrity`. HTML en alle linkdoelen moeten eerst door exact-head Required + CodeQL + veilige Netlify-preview en vervolgens onafhankelijke productie-readback; alleen dan is deze wijziging LIVE_PROVEN.


**12-11-2026 extra correcties uit eerste volledige href-browserreplay.** Regressie `43220422656` detecteerde 15 echte candidate issues. De bestaande `assets/js/i18n.js` mag Engelse `/en/<slug>`-links alleen tonen wanneer die routes bestaan; acht zelfstandig alleen-Nederlandse AI-modellen en vergelijkingen verwijzen bij EN-taalkeuze voorlopig naar de beschikbare `/en/ai-modelwijzer` (niet naar fictieve Engelse vertalingen), en checkout blijft de bestaande gedeelde `/afsluiten`-route met behoud van pakketquery. `connect.html` gebruikt een echte dynamisch verrijkte mailto-fallback; `privacy.html` een canonieke fragment-link naar het cookiehoofdstuk en JS-preferences waar beschikbaar. Deze constateringen zijn gegenereerd via de **bestaande** sitebrede browserpoort en moeten na de broncorrectie opnieuw volledig PASS bewijzen; niets wegfilteren om groen te claimen. Zie `tests/brain-sitewide-href-integrity-20261112.test.mjs`.


**Correctie na tweede onafhankelijke browserreplay (12-11-2026, Required `43222505384`):** de enige resterende `/en/afsluiten`-melding was geen 404 maar een ten onrechte als SEO-pagina behandelde **bestaande, bewust niet-indexeerbare Engelse checkout**. `tools/site-shell/checkout-browser-check.mjs` test `/en/afsluiten` en `/afsluiten` afzonderlijk; `tools/site-shell/checkout-build-integrity.mjs` verifieert `en/afsluiten.html`. De eerdere poging om Engelse checkout naar NL door te leiden is teruggedraaid. De href-gate laat nu **uitsluitend deze exact geverifieerde functionele EN-route** toe buiten de indexeerbare sitemap; geen algemene uitzondering voor ontbrekende Engelse routes. Volledige exacte browser- en release-readback opnieuw vereist. Historische mislukte CI-runs blijven voor leren zichtbaar.


### 12 november — regressie nadat installable app in main arriveerde
De volledige nieuwe samengevoegde run `43232244775` detecteerde **279 keer** `UNSAFE_OR_HTTP_HREF`, één per gescande publieke pagina. Het eerder afzonderlijk goedgekeurde nieuwe app-shellbestand `assets/bg-app-experience.js` vulde openbare dock-hrefs met `location.origin`; dat is `http://...` bij de bestaande originele lokale browserrelease, ondanks de broncommentaar dat alle links HTTPS waren. Dit is géén reden om de bestaande hrefvalidator uit te zetten: de app-shell gebruikt nu bij niet-HTTPS-testherkomst altijd de echte volledige canonieke HTTPS-origin `https://www.bedrijfsgeheugen.nl`, terwijl productie en HTTPS-preview hun eigen oorsprong behouden. Test `tests/brain-sitewide-href-integrity-20261112.test.mjs` beschermt tegen regressie. De enige afsluitbevoegdheid is opnieuw exact-head Required/BRAIN, CodeQL, full 279-route replay, beschermde merge en onafhankelijke Netlify current-SHA productie-readback. Niet als LIVE registreren vóór dat bewijs.



## 12 november 2026 — Ahrefs-klasse audit + relevante DataForSEO-kansen in één originele lus
**Fingerprint** `seo|ahrefs-class-sitemap-audit-and-dataforseo-commercial-opportunities|20261112-v1`. Ahrefs is een referentiestandaard voor Site Audit (170+ afzonderlijke checks, historische audits, internal linking, indexeerbaarheid, JS-rendering, canonicals, hreflang, structured data, Core Web Vitals en prioritering). **Claim nooit equivalentie** met Ahrefs' volledige index, rank tracker, Brand Radar, concurrentie, 24/7 crawler, backlinked data of bewezen traffic als deze niet zijn gebouwd en provider-getest.

De **bestaande** volledige sitemap Playwright releasepoort `tools/site-shell/standalone-visibility-check.mjs` inspecteert op elke NL/EN desktoproute de canonieke `href`-integriteit en maakt in dezelfde stap `SEO_SITE_AUDIT_V1` met exacte route-dekking, bron SHA, aantallen issue-ernst, problemen per rubriek en controleerbare voorbeeldroutes. Relevante bronfuncties: `tools/site-shell/seo-site-audit-intelligence.mjs`, regressie `tests/brain-sitewide-seo-audit-intelligence-20261112.test.mjs`. Technische checks omvatten titel, description, H1, canonical, robots/noindex, taalcodering, JSON-LD parseerbaarheid, afbeeldingen zonder alt, dubbele titels en descriptions en sociale metadata; de bestaande aanvullingen blijven de autoriteit voor CLS, responsive UX, http/href/robots, conversie en veiligheid. Nieuwe diagnostische issues blijven **ISSUES_DETECTED** en krijgen oorspronkelijke eigenaar en herstelbewijs; een browser PASS is géén bewijs dat alle Ahrefs-checks of alle zichtbare waarschuwingen groen zijn.

Externe kansensignalen gaan via `triageExternalSeoOpportunities`. Vereist oorspronkelijke DataForSEO provider-ID en bronactualiteit, NL-markt, geverifieerde commerciële fit ≥0,75, bestaande canonieke intentie-eigenaar en waar beschikbaar exacte GSC query/pagina; overschot uit Keyword Ideas (zoals 'online dobbelsteen', woordenbetekenissen) wordt geweigerd. Leeftijd >30 dagen of afwezige eigenaar gaat naar originele recovery, **nooit** direct publish. DataForSEO 12-11 schat Google maandvraag: AI governance 390 (bronrecord 17 sept STALE); AFAS koppeling 170 (19 okt), bedrijfsprocessen automatiseren 170 (20 okt), Exact Online koppeling 70 (12 nov). AI-vraag oktober: AFAS 22, governance 7, bedrijfsprocessen 3, Exact 5; dit zijn geen bezoeken, rankings, citaten of sales. Vraag/effect apart bijhouden per echte provider/method, geen artificial AI-referrals.

Alle uitvoering blijft bij **bestaande Powerhouse SEO Order Engine BG169**: scan en data-readback → originele opportunity fingerprint + tenant/source revision → prioritering → maximaal 3 veilige omkeerbare wijzigingen → beschermd Required/CodeQL/Netlify exact SHA → onafhankelijke productie-/event-readback → duurzame ONE BRAIN producer- en named consumer-**processed** ACK → Powerhouse → Heartbeat → Portal V2 → GSC/GA4/AI human-referral, lead, order, omzet en gecontroleerd experiment → bewezen toepassing bij volgende run. Geen tweede scheduler, geen onbegrensde DataForSEO-calls, geen verzonnen 100% score, geen vals gesloten open backlog. Behoud origineel incident/retry/reversibility en geef nooit een opdracht door zonder aannemelijke named consumer die verwerking daadwerkelijk bevestigt.


## 12-11-2026 — audit health-score, functionele Ahrefs-benchmark en originele consumer-ACK

De oorspronkelijke website-releasebrowser schrijft .artifacts/sitewide-seo-health-report.json met 17 transparante on-page controles, aantallen ERROR/WARNING/NOTICE, de volledige NL/EN sitemapdekking, exacte release-SHA en een gezondheidspercentage. Het percentage is uitsluitend het aandeel werkelijk gecontroleerde canonical URLs zonder gedetecteerde ERROR onder deze regels; bij onvolledige URL-dekking is de score null en mag de agent niet groen verklaren. De bestaande href-, HTTP-, CLS-, mobiele en checkout-gates blijven intact. De originele website CI uploadt de audit als testartefact, ook bij failure. Het artefact is een PRODUCER-observatie, geen onafhankelijk downstream processed ACK.

Functionele Ahrefs-benchmark: config/ahrefs-functional-benchmark.json; 17 modules met bewezen of ontbrekende API/bron- en uitvoeringsstatus. Site Audit is PARTIAL_IMPLEMENTED met 17 eigen regels, niet Ahrefs' volledige 170+ regelset of eigen zoek-/linkindex. Keywords, Rank Tracker, Site Explorer, Brand Radar, Backlinks, Link Intersect, Content Gap, Traffic Analytics, Content Explorer en rapportage vereisen eigen recente bronmetingen. Recente DataForSEO-check op 12 november: backlinks_summary items=[]; Google organic competitors items=[]; AI mentions Netherlands gaf invalid location_name 40501. Dat zijn provider- en attribuutfouten, nooit metingen van nul of bewijs van live functiedekking.

Elke run van de bestaande SEO Order Engine (geen tweede cron/writer) volgt bronstatus → originele tenant/source revision/owner/idempotency → site-audit artefact → prioritering op foutzwaarte, rankingkans, conversie en omzet → maximaal drie veilige omkeerbare updates via Required/BRAIN/CodeQL → exacte Netlify current-deploy SHA + publieke route-readback → originele ONE BRAIN producer-ACK en onafhankelijk verwerkte consumer-ACK → Powerhouse/Heartbeat/Portal → GSC/GA4/AI/echte leads en betalingen → analyse, experiment en aantoonbaar toegepaste les op volgende natuurlijke run. Elke niet-verwerkte overdracht blijft OPEN met oorzaak, oorspronkelijke eigenaar en begrensde retry. Bewijs van browser-CI is niet hetzelfde als omzetgroei of AI-verwijzing. Regressie tests/brain-sitewide-seo-health-score-20261112.test.mjs. Status van deze code blijft CANDIDATE tot production readback.

## 2026-11-12 — Provider SEO-bron is geen zoekwoordranking; dagelijkse BRAIN/Heartbeat-ACK

De bestaande SEO/DataForSEO-agent haalt echte technische SEO, keywords en externe kansen op en schrijft eerst naar de originele bron/tabellen. Originele #175 `powerhouse_daily_source_archive_v1` bewaart per dag aparte `dataforseo_provider_activity`, `seo_keyword_provider`, `external_intelligence`, `website_page_cro`, `blog_publication`, `ai_content_recommendations`, `technical_seo_audit` observaties in de bestaande dagopslag met bronrevisie, quality en real observed_at. DataForSEO `UPSTREAM_PLAN_LIMIT` en provider-run `found` bewijzen **geen** zoekvolume of ranking. Een "ok" SEO-resolver bewijst **geen** volledige onafhankelijke technische audit. Originele #175→ONE BRAIN→#140→Heartbeat gebruikt SHA256-verifieerde producer/consumer ACK en bewaart ontbrekende data/experimenten als OPEN. CRO-hypothesen alleen veilig, terugdraai­baar en brongestuurd; experimenteffect/omzet pas groen na onafhankelijke echte meet- en leerreadback. Geen tweede scheduler, duplicaatexecutor of kunstmatige opslag. Uitvoercontract `docs/changes/2026-11-12-original-daily-source-brain-heartbeat-one-loop.md`, test `tests/brain-original-daily-source-brain-heartbeat-one-loop-20261112.test.mjs`.

## 2026-11-12 — Originele Posts toegevoegd aan dagelijkse SEO/website/AI/CRO-BRAIN-bronmanifesten

Publicaties en metingen zijn verschillende bewijzen. De achtste bestaande Powerhouse-bron `posts_publication_and_metrics` bewaart dagelijkse aantallen originele LinkedIn persoonlijk/bedrijf/Instagram-publicaties, originele provider/live-verificatie en post-specifieke authentieke meetdekking, met bronrevisie, timestamps en kwaliteit. Persoonlijke originele postbron `canonical`; bedrijfspostbron `bedrijfsgeheugen`; geen andere tenants. Originele #175 schaalt niet naar tweede scheduler, maar bewaart het aanvullende type in de **zelfde** dagmanifest SHA256. Originele #140 matcht bronhash, verklaart missing/partial provider metrics en legt veilige niet-uitgevoerde post-hook/CTA-holdout-hypothese vast. Originele Heartbeat leest dezelfde ACK. Nooit als uitgevoerd experiment/omzet/zoeksucces meetellen zonder echte provider/causale bewijsbron. Test `tests/brain-original-daily-post-source-handoff-20261112.test.mjs`, eigenaar #4198 en originele protected release.

## 2026-11-12 — Permanente BRAIN immutable-ID/current-source-revision handshake

Productie gaf `P0001 OBLIGATION_IDENTITY_IMMUTABLE` op dagelijkse bronarchivering na de nieuwe posts. De beveiligingsregel is correct; update `payload_sha256` nooit. Elke werkelijk gewijzigde SEO/website/blog/DataForSEO/externe/AI/Post bronversie hoort in mutable `evidence.source_revision`, reset oude consumer-ACK en schrijft unieke append-only source-revision-event. Originele #140 leest dezelfde bron opnieuw en vergelijkt de actuele hash; Heartbeat markeert groen alleen als oorspronkelijke actuele brontabel, BRAIN current revision en accepted consumer SHA exact overeenkomen. Ontbrekende echte providerbewijzen blijven open, omkeerbare CRO/hook/CTA-holdout wordt nooit als uitgevoerd geclaimd. Geen tweede executor/cron, geen identity-trigger uitschakelen of vals groen. SQL `supabase/migrations/20261112194500_original_growth_source_revision_identity_fix_v1.sql`, test `tests/brain-original-source-identity-versioned-ack-20261112.test.mjs`, P0 #4198.



## 12-11-2026 — Commercial evidence opportunity prioritization v2 (one original BG169 loop)
Fingerprint: `seo|google-ai-external-evidence-revenue-priority|20261112-v2`. Source: `tools/site-shell/seo-opportunity-evidence-model.mjs`; caller: original `triageExternalSeoOpportunities`; full policy: `config/seo-growth-loop.json#opportunity_intelligence.evidence_priority_v2`. No second scheduler, executor, publisher or SEO source-of-truth.

**How opportunities are determined** (100 points): commercial service fit **30**, organic attainability **20**, real localized search demand **15**, owned GSC query/page gap **15**, verified fresh industry/regulatory/product signal **10**, site technical problems and verified independent sources **10**. Every score emits per-factor values (no black box), `missingEvidence`, `evidenceConfidence`, original canonical owner, source proof, next safe task and an explanation. A high score is a hypothesis and work order, NEVER promised ranking, clicks, Claude/ChatGPT citation, lead or revenue.

Source distinctions are mandatory. DataForSEO Google search volume is approximate monthly demand; `keyword_properties.keyword_difficulty` is organic ranking difficulty; Google Ads `competition` and `cpc` are paid advertising signals only. `search_intent_info.main_intent`, 12-month trend and real competitor SERP/backlink provider result inform fit and attainability, each with timestamp/country/language. Real GSC `query + page + complete date` measures impressions/clicks/position/CTR; if missing, mark **NOT_MEASURED**, NEVER fake 0 clicks, traffic or conversion. AI search-volume estimates are market proxies, not verified actual ChatGPT/Claude referrals or citation share.

Only independently dated HTTPS sources count as external industry evidence. Prefer authoritative regulation and official AFAS/Exact/API provider release notes, industry bodies, credible trade and factual competitor SERP. Community/Reddit and social discussion propose hypotheses for corroboration, not fact or publishing. Different headlines from the same domain count as a single source. Old/future/unsourced evidence is excluded from the external-event factor. Provider staleness >30 days, unknown mapped canonical owner, or fit <0.75 keep original recovery open, not a new SEO writer. Avoid irrelevant high-volume ideas from broad DataForSEO suggestions.

**Action decision:** if the current URL has real technical errors, repair; when GSC position is >30 and there are verified impressions, fix intent/content/interlinking before CTR cosmetics; at 4–30 inspect intent and snippets; without GSC reconcile that original source first; only create a new page if a *distinct* business search intent and non-cannibalizing original owner are proven. Cap safe reversible changes at original maximum of 3/day. Each one retains tenant+source revision+opportunity fingerprint+idempotent correlation+owner and exact provider readback. Original GitHub protected CI → Netlify exact production SHA → ONE BRAIN source receipt → named consumer processed ACK → Powerhouse → Heartbeat → Portal → real measured 7/28d Google/AI human referral and conversion/paid-order effect → next natural run learning. Missing consumer processing = OPEN; don't create duplicate provider writes or AI visibility claims.

Initial verified 12 Nov NL market-size examples: AFAS koppeling 170 Google searches/month (organic difficulty 10, source updated 19 Oct), bedrijfsprocessen automatiseren 170, Exact Online koppeling 70, AI governance 390 but source updated 17 Sept so STALE. GSC 12 Oct–9 Nov shows AFAS/Lightspeed page rank ~73 and 0 actual clicks for specific queries; indicates ranking/relevance challenge, not demonstrated CTR opportunity. Never treat monthly estimated demand as current visitors or sales. Tests: `tests/brain-seo-opportunity-evidence-priority-20261112.test.mjs` and original `tests/brain-sitewide-seo-audit-intelligence-20261112.test.mjs`.


## Provider GA4 source evidence is not social attribution — 12 November 2026
Fingerprint: `growth|ga4|observed-website-source-vs-social-post-attribution|20261112-v1`.

**All existing SEO/CRO, social, Heartbeat, Portal and ONE BRAIN agents:** the original `bg-analytics-sync-composio` can observe real GA4 source page rows without any matching `social_posts.source_campaign_id`. Report separately (a) provider rows and date, (b) consent-qualified GA4 sessions/landing sources, (c) tagged campaign rows and (d) provider-post-identity verified imported measurements. A 9-row GA4 source batch with 0 attributed social-post measurements is neither 0 website sessions nor proof of fully processed social measurements. Historical source-only duplicates must not get a fabricated `ok` post-measurement readback.

Follow exactly the original GA4 6-hour collector, existing ONE BRAIN CAS repair when **tagged** campaigns are unmatched, and existing Powerhouse SEO Order Engine for Google/Bing/AI/LinkedIn landing-page acquisition. Noncampaign (direct/organic/referral) rows are valid acquisition source, not automatically an attribution error. Reconcile 7/14/28 full-day GA4, GSC (lag-aware), organic/social direct referrals and logged CTA/scan/lead/paid outcomes; absent proof stays `NOT_MEASURED`. DataForSEO records older than seven complete days must be refreshed by the original source owner before ranking claims. Never start another scheduler, bypass consent, infer unique persons from sessions, or claim traffic lift from a code PR.

Permanent regression: `tests/brain-ga4-empty-source-autonomous-owner-20261104.test.mjs`. Original learning receipt: `brain/learning/2026-11-12-ga4-source-attribution-truth-v1.json`. Production + next natural collector and original consumer processed ACK are required for terminal closure.

## 2026-11-12 — Repareer de ontbrekende originele DataForSEO-cache → canonieke SEO-bronoverdracht

Fingerprint: `seo|original-cache-canonical-owner-and-brain-tenant-handshake|20261112-v1`. Geen nieuwe DataForSEO-collector, scheduler, tenant of provider-ID; hergebruik originele SEO-resolver cron **#105**, originele dagarchivering **#175**, originele ONE BRAIN consumer **#140**, dezelfde Powerhouse/Heartbeat/Portal-keten.

Gecontroleerde productieoorzaak: `bg_zoekwoordkansen` bevat 180 DataForSEO-cachetrefwoorden, waarvan 95 gezien binnen 7 dagen (laatste 9 november); `powerhouse_seo_keyword_intelligence_v1` bevat 15 historische records, alle onder de oorspronkelijke bron-tenant `canonical`, laatste 25 oktober. De resolver leest de eerste bron, maar schreven deze niet door naar de tweede; de bronarchivering filterde bovendien ten onrechte `tenant_id='bedrijfsgeheugen'` in plaats van de canonieke geïsoleerde oorspronkelijke keyword-source `canonical`. Geen data-overzicht mag dit als 0 echte Google-vraag of 0 bezoekers presenteren.

De originele #105 schrijft daarom uitsluitend recente, geverifieerde `bron='dataforseo'` cache-records met exacte bronobservatietijd, Nederlandse markt, canonieke eigen URL en enige oorspronkelijke pagina-eigenaar via de bestaande composite key. Niet-relevante/andere brontypen, ontbrekende owners, brondata ouder dan 7 dagen en regressie naar oudere source `observed_at` worden geweigerd. Google Ads CPC zonder geverifieerde wisselkoers wordt niet `cpc_eur`; betaalde competitie wordt nooit organische keyword difficulty. Geen nieuwe bron/ophaal-timestamp, nieuwe provider-ID of geclaimde ranking/AI/omzet.

Schrijven telt pas bij onafhankelijke exacte readback van `keyword,observed_at,canonical_owner,search_volume`; schrijf- of readbackfouten zijn niet groen. Originele #175 leest daarna de **canonieke bron-tenant**, projecteert uitsluitend bedrijfsgeheugen-bronnen naar originele dag/tenant `bedrijfsgeheugen`, behoudt timestamp en versiehash, #140 en Heartbeat erkennen de actuele bronrevisie. Een ouder cachedatum is niet een 'vandaag gemeten' keywordrij; dagelijks bronmanifest blijft OPEN totdat een echte latere producer- en consumer-ACK, uitgevoerde omkeerbare actie en effectmeting bestaan. Geen duplicaat in een andere tenant; geen sociale publicatie of extra cron.

Regressie `tests/brain-original-seo-keyword-cache-bridge-20261112.test.mjs`; oorspronkelijke migratie `supabase/migrations/20261112203000_original_seo_keyword_tenant_alignment_v1.sql`; learning `brain/learning/2026-11-12-seo-original-keyword-cache-brain-handoff-v1.json`. Alleen echte protected CI, autonome oorspronkelijke Edge/migratie-deployment en onafhankelijke originele consumer-readback tellen als live en afgerond.


**Oorspronkelijke directe DataForSEO-producer:** `powerhouse-dataforseo-intelligence` heeft op 12 november 04:21 UTC daadwerkelijk een provider-run gedaan met `items=0; stored=0` en ten onrechte `status=ok` gezet. Behoud zijn eigen bestaande aanroeper en heartbeat, maar registreer een leeg providerresultaat als `NO_NEW_PROVIDER_KEYWORDS` / `source_data_available=false` / status `onvolledig`. Bewijs van providertransport is geen actuele search-volume-, ranking-, CTR- of Brain-ingest. Deze preventieregel zit in `tests/supabase-powerhouse-dataforseo-intelligence-v1.test.mjs` en mag nooit worden overgeslagen. De originele #105 mag alleen het werkelijke laatste cachetijdstip (9 november) overnemen, nooit doen alsof de provider vandaag nieuwe trefwoorden heeft opgeleverd.


### Seven-day original-source snapshot with exact observation timestamp
The original #175 source manifest can include cached DataForSEO source records up to seven days old **only** as an explicitly labelled `CACHED_PROVIDER_KEYWORDS_WITHIN_7D` snapshot; it retains actual `source_observed_at` from the historic provider/cache (for example 9 November, even in a 12 November archive). Only same-day source evidence receives `PROVIDER_KEYWORDS_OBSERVED`. A byte-identity source-revision now includes locale, market, actual keyword, observed_at, estimated volume and original canonical owner; changes invalidate old consumer ACK without changing immutable obligation identity. A cache snapshot cannot become a new provider call, new ranking or realized traffic. Original SQL preflight confirmed the three exact source fragments each occur once; old table consumers and other tenant sources remain unchanged. A later natural original provider observation, exact #175 producer manifest, #140 processed ACK, outcome and next-run learning remain necessary.

## 12 november 2026 — bronregister vóór SEO-verwerking, nooit vals groen
Fingerprint `seo|original-resolver-derived-source-registry-before-write|20261112-v1`. Een echte originele #105-run faalde met HTTP 503 `SOURCE_NOT_REGISTERED:seo-opportunity-intelligence`, terwijl 18 gedateerde cacheprojecties al waren opgeslagen. Het origineel `public.powerhouse_evidence_sources` is autoriteit; iedere derived SEO-resolver-output gebruikt één vooraf geregistreerde `source_key='seo-opportunity-intelligence'`, `source_class='projection'`, writer `powerhouse-seo-opportunity-resolver-v1` en dezelfde oorspronkelijke eigenaar. Dat is niet de externe bron `dataforseo-intelligence`, niet een providerbezoek, ranking of uitgevoerd experiment. Voor elke schrijfactie een eigenaar/contract-bronregistratiecheck; ontbreekt die, stop vóór upsert, forecast, aanbeveling en groene health. Na echte source-observation-write pas een gezonde afgeronde resolverstatus. Voer door via bestaande #105→#175→#140→Heartbeat/Portal; niets anders aanroepen of als succesvol verkopen zonder consumer SHA en zelfstandig gemeten bezoek/CTA/lead en leeruitkomst. Permanente migratie `supabase/migrations/20261112211600_original_seo_opportunity_source_registry_v1.sql`; regressie `tests/brain-original-seo-evidence-source-registry-20261112.test.mjs`; ONE BRAIN learning `brain/learning/2026-11-12-original-seo-opportunity-source-registration-v1.json`.

## 12 november 2026 — Afgeleide SEO-kans moet in hetzelfde dagelijkse ONE BRAIN-manifest zitten

Fingerprint `seo|original-derived-daily-manifest-ack|20261112-v1`. Het oorspronkelijke `powerhouse-seo-opportunity-resolver` heeft na beschermde livegang één echte `seo-opportunity-intelligence`-waarneming onder dedupe-key `seo-opportunity-resolver:2026-11-12` geschreven, met `observation_id=e1dd5ffa-8aa7-47cf-a979-64197d3e71d9`, vijf forecast-receipts en twee owner-handoffs; HTTP 200, zonder nieuwe externe providerwaarneming. Originele dagelijkse archivering #175 en ONE BRAIN-consumer #140 hadden die aparte bron nog niet als eigen `source_key` in de 20-regelige bronmanifest; de andere bronnen en commerciële Heartbeat hadden wél dezelfde 20-bronnen-SHA `d3babe73edb07aebb77b54e30285d0a428f0ce30a9ecb7a7970b17794ad88e55` bevestigd. Dit is een ontbrekende *expliciete bronoverdracht*, niet een nieuw SEO-resultaat.

De originele #175 moet met dezelfde tenant `bedrijfsgeheugen` én dezelfde datum ook `seo_opportunity_intelligence` archiveren vanuit de **bestaande** bron `powerhouse_evidence_source_observations` met oorspronkelijke `source_key=seo-opportunity-intelligence`, observation-ID, echte `observed_at`, oorspronkelijke afgeleide evidencehash en juiste `projection`-status. Kwaliteit bij aanwezigheid: `DERIVED_SEO_OPPORTUNITY_OBSERVED`; bij ontbreken: `MISSING_DERIVED_SEO_OPPORTUNITY` (nooit groen). Een afgeleide aanbeveling is geen GSC-/DataForSEO-data, menselijke sessie, werkelijke SEO-ranking, uitvoering, experiment of omzet. Een gewijzigde observation-ID/tijd/evidence moet de gehele dagelijkse manifest-SHA veranderen. 

Geen nieuwe cron of lus. Originele #175 schrijft hetzelfde brondagsnapshot, #140 verwerkt de **actuele SHA**, bestaande commerciële Heartbeat bevestigt exact deze SHA (niet een oude ACK), en Portal V2 mag pas `verwerkt` tonen na consumer-ACK; `CRO-uitgevoerd` alleen na bestaande uitvoerder/providerreadback, `effect` na onafhankelijke GA4/GSC/CTA/lead-meting. Houd oorspronkelijke verplichting OPEN zolang een resultaat ontbreekt. De bestaande daglus blijft ook bij onvolledige providerbronnen actief. Bewijs en preventie: migratie `20261112214500_original_seo_derived_brain_manifest_handoff_v1.sql`, regressie `tests/brain-original-seo-derived-manifest-handoff-20261112.test.mjs`, learning `brain/learning/2026-11-12-original-seo-derived-manifest-handoff-v1.json`. Alle deploys via originele beschermde CI en native Supabase-integratie, gevolgd door eigen providerreadback, #175→#140→Heartbeat-verificatie, incidentregistratie en volgende leercyclus.


## Original #175 ninth SEO source — executable cardinality prevention (12 november 2026)

Fingerprint: `seo|original-archive-derived-cardinality-regression|20261112-v1`.

Actual original producer execution failed with `GROWTH_SOURCE_MANIFEST_INCOMPLETE:9`: the new `seo_opportunity_intelligence` source increased the original archive CTE from eight to nine rows but `powerhouse_daily_source_archive_v1` still demanded exactly eight. A protected merge and stored source observation are insufficient to claim complete delivery. The original #175 archive, original #140 consumer and commercial Heartbeat MUST be replayed/observed with exact same new source revision and independent ACK after a protected provider migration. Keep CRO / traffic / order outcomes OPEN until independently measured.

The original archive must accept at least nine producer projection rows **and** independently require the `seo_opportunity_intelligence` row for the same tenant/day; future valid additions must not break a brittle exact-cardinality check. Any source-definition drift fails closed. No second scheduler, direct SQL bypass, arbitrary provider recreation, fake SEO clicks or declared revenue. The corresponding machine replay is `tests/brain-original-seo-daily-archive-cardinality-20261112.test.mjs`; the original agent task is `verify-original-seo-archive-nine-source-guard-and-140-ack`; the Brain learning and change ledger remain in the same release lineage.


## Eén bestaande SEO→money-page→ONE BRAIN→Heartbeat→CRO-lus (12 november 2026)

Fingerprint: `seo|original-money-page-candidate-to-production-ack-one-loop|20261112-v1`. De oorspronkelijke SEO-kandidaat uit `powerhouse-seo-opportunity-resolver` is nooit zelfstandig bewijs van gewijzigde pagina, klikken of omzet. De originele aanbevelingen `seo-owner-update:2026-11-12:exact-online-koppeling` en `seo-owner-update:2026-11-12:twinfield-koppeling` blijven de enige `seo_money_page_update`-overdracht onder `SEO_ORIGINAL_MONEY_OWNER_HANDOFF_V1`. Zij zijn `suggested/EVIDENCE_DUE` tot de **bestaande** Powerhouse SEO Order Engine / websitepagina-eigenaar de exacte aanbevelings-ID, tenant, bronrevisie, canonical route, eigenaar en idempotente sleutel daadwerkelijk verwerkt heeft. Niet opnieuw plannen of in een parallelle publicatiemachine plaatsen.

Het afdwingbare proces in dezelfde originele bron- en writer-lineage is: echte GSC/DataForSEO-bron met timestamp en expliciete ontbrekende GA4/GSC-data → originele resolver / bestaande recommendation-ID → oorspronkelijke canonical intent owner → één reversibele websitewijziging op diezelfde pagina → finale site-shell (`assets/stijl.js` + `tools/site-shell/money-prerender.mjs`) mét correcte zichtbare FAQ, FAQPage, besliskaart en EN-cache → protected Required, CodeQL, Preview → exact-current-main Netlify READY → onafhankelijke publieke URL / HTTPS-canonical / CTA / mobiel / prijs / structured-data-readback → originele #175-dagbronarchivering → originele ONE BRAIN #140 **actuele SHA consumer-ACK** → commerciële Heartbeat **dezelfde SHA** → CRO treatment/holdout en echte CTA→lead→order→omzetmetingen → 7/14/28-daagse vergelijking → bewezen les terug in de **volgende natuurlijke run**.

Bewijs is per stap afzonderlijk: een `seo_money_page_update`-aanbeveling is **niet** `DONE`, een merge is **niet** live, een gezonde Heartbeat is **niet** commercieel effect. `ORIGINAL_BRAIN_INPUT_ACCEPTED_WAIT_CRO_OUTCOME` blijft OPEN met `optimization_status=NOT_EXECUTED` en `causal_lift_proven=false` zolang er geen onafhankelijk bewijs van uitgevoerde CRO-actie, relevante controlegroep, echte conversie en toegepaste learning bestaat. Geen provider-ID/URL + exact commit-SHA + current branch/main = `EVIDENCE_DUE`; ontbrekende Search Console/GA4 is `MISSING/UNKNOWN`, nooit verkeer=0 of stil groen.

Foutpreventie: gebruik de **definitief gebouwde pagina** als controleoppervlak. Bij Exact Online leverde de oude `assets/stijl.js` nog `Meestal € 1.500–€ 5.000` aan de vooraf gegenereerde besliskaart, terwijl de nieuwe bron-FAQ en FAQPage € 3.500–€ 6.000 voor één richting en tot circa € 12.000 voor complexe koppelingen toonden. De originele SEO-money-page contracttest `tests/brain-seo-money-page-trust-20261112.test.mjs` moet alle drie de oppervlakken én de Engelse vertaling, canonical, echte CTA en idempotente site-build afvangen. Herstel altijd in dezelfde originele PR-/writer-lineage; geen tweede scheduler, database, job, websitegenerator of autonome copywriter. Bij regressie: oorzaak, eigenaar, bron- en uitkomstbewijs, herstel, regressie en preventieregel in bestaande ONE BRAIN learning plus menselijk ledger. Alleen een werkelijk onafhankelijke productie-readback rechtvaardigt een release-groen; aantoonbare klanten/omzet vergen afzonderlijk causaal uitkomstbewijs.


## Original money-page delivery: provider-ACK ≠ causale CRO-winst (13 november 2026)

Permanent bewijs- en overdrachtscontract `seo|original-money-page-exact-owner-ack|20261113-v1`: controleer bij iedere originele `seo_money_page_update` de oorspronkelijke recommendation-ID, tenant, canonical page, bronrevisie en eigenaar. Pas na protected GitHub-merge, exact actuele Netlify `READY` + main SHA, onafhankelijke publieke HTTP 200/canonical/CTA/prijs-/FAQ-readback en provider-ID mag de **uitvoering** `done / WEBSITE_CHANGE_LIVE_PROVEN_METRICS_DUE` worden. Daggebonden identieke oudere `suggested`-records mogen dan uitsluitend met aantoonbare gedeelde `source_observed_at` en canonical owner als `skipped / SUPERSEDED_BY_VERIFIED_CANONICAL_OWNER_EXECUTION` gekoppeld worden aan de bewezen laatste uitvoerings-ID; hun bronbewijs mag niet verdwijnen. Bij minder dan alle benodigde providerbewijzen: `EVIDENCE_DUE`, nooit stil groen.

Na originele owner-ACK onmiddellijk de **bestaande** `powerhouse_daily_source_archive_v1` (#175) → `powerhouse_daily_source_consume_v1` (#140) → `powerhouse_commercial_intelligence_heartbeat_v1` op exact dezelfde tenant/dag en bijbehorende bron-SHA laten aansluiten. Bewijs zowel producer, consumer als Heartbeat onafhankelijk en leg SHA, provider-ID, root cause en preventieregel vast in bestaand ONE BRAIN/leerdossier. Een `done` SEO-websiteopdracht is **niet** een causale CRO- of omzetuitkomst: originele treatment/holdout, GA4/GSC, werkelijke Frisse Blik-leads, order en 7/14/28-daagse meting blijven OPEN tot onafhankelijk bewijs. De oude crawler/GA4/leads-pijplijn blijft actief, geen nieuwe scheduler, kopie of parallel marketingproces.


## P0_20261113_SEO_ONE_CHAIN_ORIGINAL_HANDOFF — aantoonbare SEO → CRO → omzet → leren-overdracht
- Gebruik uitsluitend de **bestaande** Powerhouse #175 bronregistratie, `brain_obligations.GROWTH_SOURCE_DAILY_HANDOFF`, originele ONE BRAIN/Heartbeat #140-ontvanger, beschermde websitewriter BG169 en bestaande `seo-opportunity-resolver` assurance. Maak geen parallelle cron, agent, publisher, datastore, opdrachtgever of verzender.
- Producentbewijs: `tenant_id=bedrijfsgeheugen`, Amsterdam-dag, bronobservatietijd, SHA256-`source_revision`, completheid, oorspronkelijke `obligation_id`. De keywordbron gebruikt tenant `canonical`; de dagelijkse source archive gebruikt tenant `bedrijfsgeheugen`. Leg de mapping expliciet vast; ontbrekende/te late GSC-, GA4- of auditgegevens zijn UNKNOWN, geen nulmetingen.
- Ontvangersbewijs: `consumer_ack.accepted=true` met exacte `consumed_revision=source_revision=analysis.source_revision`, originele ontvanger en tijd. ACK = RECEIVED_NOT_PROCESSED. Een revisiewijziging vereist een nieuw ACK; dubbele invoer mag geen tweede publicatie opleveren.
- Originele hoofdredactie kiest **voor** uitvoering per zoekintentie één bewezen actie: `UPDATE_EXISTING_PAGE`, `NEW_BLOG`, `TECHNICAL_FIX`, `CONTROLLED_CRO_EXPERIMENT` of `NO_ACTION`. Motiveer met URL/keyword/locale, commerciële waarde, zoekbron, concurrentie, bestaande inhoud, inhoudelijke kwaliteit en conversiebestemming. Niet publiceren uitsluitend omdat het een nieuwe dag is.
- Actiebewijs: onveranderlijk bronrecord en versie, beschermde CI/CodeQL/preview, originele release SHA + Netlify productie-ID + publieke canonical HTTP readback; gewone repository-merge is niet gelijk aan LIVE_PROVEN. Geautoriseerde productie-acties vinden alleen via de bestaande exclusieve writer plaats.
- Uitkomstbewijs: brongebonden exposure / controle/treatment, meetvenster, provider- of formulierontvangst-ID, gekwalificeerde lead, afspraak, order, betaalde transactie en effect-onzekerheid. Een plan, CTA-klik, queryimpressie of `done`-aanbeveling telt niet als bewezen omzet. `INSUFFICIENT_SAMPLE` is toegestaan en blijft OPEN.
- Leerverplichting: exact `learning_id` wordt in de oorspronkelijke volgende run gelezen en aantoonbaar toegepast (ID, bronrevisie, readback). Pas dan kan de hele overdracht afzonderlijk sluiten; anders blijft zij OPEN met eigenaar, oorzaak, deadline, herstelpoging en regressietest.
- De oorspronkelijke functie `powerhouse_refresh_seo_assurance_v1` moet `guard.pass=false` rapporteren zolang originele productie-, meting-, uitkomst- of volgende-run-bewijzen ontbreken. Zij mag niet groen worden uitsluitend door SEO-voorspellingen, aanbevelingen of een succesvolle cron.
- Registreer herstel onder bestaand dossier https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198, behoud technische evidence in de oorspronkelijke ONE BRAIN-lineage, en laat Heartbeat en portaal de specifieke bewijsstatus zien. Security, consent, tenantisolatie, RBAC, bot-filtering, kwaliteitsgates en duplicaatbeveiliging blijven verplicht.
- Regressie: `tests/brain-seo-original-handoff-assurance-20261113.test.mjs`; bij productievalidatie controleer eerst de functie-readback, daarna `powerhouse_loop_assurance_state_v1` en alle originele obligations 11–13 november. Zonder onafhankelijk productiebewijs nooit ALL_GREEN.


## P0_20261113_ORIGINAL_SEO_BRAND_SITE_DELIVERY_CRO_CROSSLINK — herstel originele SEO → BRAIN → pagina → CRO-overdracht
- Gebruik altijd de bestaande *enige* SEO-resolver #105, originele groeibron #175, ONE BRAIN/Heartbeat ACK #140, originele websitewriter BG169 en canonieke `powerhouse_content_recommendations`. Geen parallelle scheduler, publicatie-agent, tracking-API, herstelregister of nieuwe autonome executor.
- De bestaande resolver verifieert per `done` SEO-money-page-aanbeveling dezelfde originele `GROWTH_SOURCE_DAILY_HANDOFF`-obligation, tenant, lokale datum, `source_revision` en acceptatie van de oorspronkelijke consument, inclusief exacte `consumed_revision`. Een ontvangen bron is géén uitgevoerde actie.
- Bevestig daadwerkelijke site-uitvoering pas wanneer het originele source manifest met geverifieerde site-release dezelfde publieke route en Git-merge-SHA bevat als het SEO-aanbevelingsrecord, en onafhankelijke DataForSEO publieke HTTP/canonical/CTA-readback en Netlify-deploy-ID aanwezig zijn. Leg alleen dan `evidence.original_delivery_crosslink` vast op **dezelfde** aanbevelingsrij met source-obligation-ID, bron-SHA, ACK, canonical, commit, deploymentidentiteit en providerrequest.
- Gebruik optimistic CAS op originele `updated_at` plus zelfstandige database-readback; parallelle writes mogen niet overschreven worden. Bestaande exacte proof betekent idempotent geen tweede write. Nieuwe source-revisie of nieuwe provider-commit betekent nieuwe bewijscontrole. Geen bronbewijs of mismatched revisie = `WAIT_EXACT_ORIGINAL_SITE_PROOF` met expliciete reden; nooit een groen aannemen.
- Een geverifieerde live SEO-pagina mag als *site-uitvoering bewezen* gelden, terwijl prospectieve control/treatment, brongebonden GA4/GSC, leads, orders, causal uplift en volgende natuurlijke learning nog openstaan. De commerciële originele obligation en SEO-assurance blijven `OPEN/RED` tot al die afzonderlijke claims zijn aangetoond. Geen uitkomsten fabriceren.
- Deze verbinding draait alleen binnen de bestaande natuurlijke cron #105. Andere cron/jobs blijven actief en ongemoeid, consent- en securitygates blijven van kracht.
- Regressietest `tests/brain-seo-original-delivery-crosslink-20261113.test.mjs`. Beschermde Required/BRAIN/CodeQL en native Supabase Edge delivery via bestaande release authority, exacte provider-versie/readback en na *natuurlijke* cron de originele aanbevelingsrecord-readback zijn verplicht vóór een LIVE-vinkje.
- Root incident en learning blijven op https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4198. Zie `docs/changes/2026-11-13-seo-original-brain-website-delivery-crosslink.md`.

## P0_20261113_ORIGINAL_SEO_HEARTBEAT_CRO_CONSUMER_ACK — exacte ontvangst door bestaande #140
Na `SEO_ORIGINAL_DELIVERY_CRO_LINK_V1` van dezelfde originele #105 SEO-writer mag **alleen de bestaande commerciële Heartbeat binnen job #140** daadwerkelijk de volgende CRO-ontvangstbewijsschijf verzorgen. Hij leest de originele #175 BRAIN bronrevisie, originele #140 accepted ACK en exact geverifieerde website- `done` recommendation (Exact Online/Twinfield), inclusief de onafhankelijke Netlify/DataForSEO public readbacks en originele merge-SHA. Hij geeft **uitsluitend** `original_site_to_cro_handoff` in de bestaande `commercial-intelligence-heartbeat:<Amsterdam-datum>` runtime-event met ontvangen aantallen, bronobligation-ID, SHA, aanbevelingssleutels en volgende eigenaar. Een herhaalde run hergebruikt dezelfde dedupe-key; geen tweede queue, cron, publiceerder, database of agent. Ontbrekende bron of mismatched bron-SHA, tenant, ACK, site-release of request-ID = NIET ONTVANGEN, niet vals groen.
De volgende stap `CRO_PROSPECTIVE_EXPERIMENT_REQUIRED` is **niet** gelijk aan een actief gecontroleerd experiment: echte prospectieve control/treatment, blootstellings-ID, bronmeetvenster, leads, orders, betaling en next-run learning blijven afzonderlijk rood. Nooit een voorstel, een ACK of 200 HTTP gebruiken als daadwerkelijke order/CRO uplift. De SQL-RPC blijft service-only. Bestaande 11-13 november obligations OPEN totdat onafhankelijke uitslag/experiment/learning bewezen is.
Regressie: `tests/brain-original-seo-heartbeat-cro-consumer-20261113.test.mjs`. Verplichte canonieke learning `brain/learning/2026-11-13-original-heartbeat-cro-site-consumer-v1.json`, incident #4198, human change/ledger; protected Required + CodeQL, originele Supabase provider-migratie en echte productie-readback vóór status LIVE. Geen los systeem, geen handmatige neven-scheduler.

## Technical SEO is part of every run

Always apply `.agents/skills/powerhouse-technical-seo/SKILL.md`: live audit, fix at the source, build gate `blocking=0`, live audit again after merge.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.

## #4198 — SERP en integratiepagina’s

Gebruik de bestaande resolver. Ontbrekende posities blijven null. Bewaar provider-taak en kosten per run. Plan diepte 10/30/100 alleen offline, maximaal 20 unieke sleutels en USD 1 totaal. Geen automatische retry of extra betaalde call. Vereis eerst onafhankelijke vrijgave, actueel tarief en duurzame atomaire budgetreservering.
Controleer Exact Online op de exacte deploy met HTTP, canonical, sitemap en GSC-inspectie. Laat alleen de bestaande eigenaar indexering aanvragen. Behoud op Twinfield de bankroute en Frisse Blik. Draag commerciële zoekintentie met bronrevisie over naar #4900. Controleer consumer-ACK, opvolgende toepassing en rijpe bedrijfsuitkomsten apart van impressies.

For /prijzen controlled_only, use bg-experimentcyclus with the original protected consent owner. Verify the canonical fixed 50/50 assignment before exposure. Require both mature arms, confirmed business outcomes, consumer ACK and matching later use before reporting reuse. Keep activation closed without authority. Never promote from clicks, preview or before/after evidence.

Follow the existing meting.js page ACK through bg-interactie and bg_pricing_runtime_v1. Only a protected, independently verified subject and consent binding permits the original assignment RPC. Keep BG_PRICING_RUNTIME off without release evidence. Revoke on withdrawal. Require independent observation verification and reconcile Calendly receipts by session, canonical and horizon. Verify the persisted report, next-day decision and consumer readback in bg-experimentcyclus. Never infer payment or promotion from a booking.
- Add keywords to `seo-status.json` in sorted order, exactly as the page check writes the file. Another order opens a useless candidate on every site change.

## #4900 — actual persisted editorial identity

The original DataHub SQL writer persists `p_event.payload`, not the top-level editorial metadata. Verify the existing normalization → durable original queue → ingest → persisted payload → learning-export chain with the same event ID and attribution root. Only mirror constrained public CMS/blog identities for eligible consent-derived website events; never copy arbitrary payloads, conflate incoming publication keys with outbound Calendly tab UUIDs or infer revenue from a booking. Keep missing or unverified attribution unknown; require an independently verified provider publication and paid outcome before closing the journey.

### Company publication references (original #4900, candidate 2026-12-30)
The existing `bg_campaign_links` and verified company `social_posts.source_campaign_id` are the publication authority, not a new register. The company redirect's bounded date key may be captured as an untrusted first-touch claim only with analytics permission, excluding GPC/DNT. Existing DataHub ingestion validates the exact active registration, original landing destination, dated LIVE_PROVEN obligation and matching tenant/channel/provider post. Keep validated campaign reference separate from CMS content identity, source category, root and Calendly tab UUID. Invalid or absent proof stays unknown; valid reference is not native click, qualified buyer, paid order or revenue proof. Verify exact merged source and actual persisted eligible event before declaring this fixed. Extend other channels only through their existing publisher and evidence; no backfill guesses.
