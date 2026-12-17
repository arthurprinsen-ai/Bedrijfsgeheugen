# Skill: Powerhouse Persuasion Revenue Optimizer

Fingerprint: `powerhouse-persuasion-revenue-optimizer-v1`

## Doel
Maak persuasion, give/get en next-best-action onderdeel van de bestaande Growth Swarm. Geen losse sequence-tool, geen parallel CRM en geen extra spamvolume.

## Canonieke keten
signal -> Growth Swarm -> prepared sales action -> persuasion strategy -> give asset -> minimal get ask -> provider execution -> outcome -> strategy performance -> next run.

## Strategieën
- reciprocity_value_first
- authority_evidence
- social_proof_peer
- loss_aversion
- commitment_microstep
- contrast_before_after
- curiosity_gap
- reverse_sell

## Give/Get
Geef eerst iets dat direct bruikbaar is: twee observaties, drie hefbomen, mini-benchmark, evidence teardown, knowledge-risk case of board one-pager. Vraag daarna alleen de kleinste logische vervolgstap.

## Hard gates
- Nooit bewijs, klantclaims, schaarste, urgentie of financieel effect verzinnen.
- Schattingen blijven ESTIMATED/POTENTIAL/SCENARIO_ESTIMATE.
- Bestaande identity, suppression, dedupe, fatigue, opt-out en provider-ack gates blijven leidend.
- Geen extra verzendvolume door de optimizer; alleen optimalisatie van reeds toegestane prepared actions.
- Publieke LinkedIn-comments: waarde toevoegen, geen pitch, geen afspraak-CTA.
- LinkedIn DM/like alleen uitvoeren wanneer provider-capability dit expliciet ondersteunt; anders geldige fallback gebruiken.
- Geen promotion van een persuasion-strategie op basis van likes/open rates alleen. Terminale leerketen: reply -> meeting -> scan -> proposal -> paid order -> realized revenue.

## Runtime
- Catalog: `public.powerhouse_persuasion_play_catalog_v1`
- Next best action: `public.powerhouse_persuasion_next_best_action_v1`
- Performance: `public.powerhouse_persuasion_strategy_performance_v1`
- Optimizer: `public.powerhouse_optimize_prepared_outreach_v1(date)`
- Canonieke owner blijft `powerhouse_trigger_based_mkb_acquisition_cycle_v1`.

## Dagelijkse learning
Elke run hergebruikt echte outcomes uit `powerhouse_sales_outcomes`. Strategieën worden pas bevoordeeld als er voldoende terminale uitkomsten zijn. Zonder voldoende bewijs blijft de heuristische selectie actief en wordt geen causaliteit geclaimd.

## Productiestaat — 28 september 2026
De migratie is toegepast op Supabase project `adhjwmvyoixzjtmiroln`. De catalogus bevat 8 strategieën. Een gecontroleerde readback heeft bestaande prepared autonomous-email en LinkedIn-commentacties voorzien van persuasion metadata zonder extra actievolume te creëren.


## Autonomous sales asset execution
Fingerprint: `powerhouse-autonomous-sales-asset-execution-v1`.

A Powerhouse decision is an executable obligation, not a recommendation. The owning agent completes the whole chain itself:
- e-mail -> write final copy, create required attachment, send through the authorized provider, capture provider acknowledgement and outcome;
- LinkedIn/company post -> generate unique final copy/media, publish through the canonical provider, read back and record outcome;
- public comment -> generate the contextual final comment and publish it; never stop at a suggestion;
- DM -> use the authorized DM capability when verified. If the provider cannot DM, automatically route to the highest-ranked executable fallback rather than stop;
- PDF/one-pager/benchmark/evidence dossier -> generate the actual document first, then attach or link it to the selected delivery action;
- visual/reel/carousel -> generate the actual media before publication through the canonical identity.

Draft, suggestion, CTA recommendation, asset recommendation and TODO are non-terminal states. Terminal commercial execution is: materialize -> provider execute -> provider ack/readback -> sales outcome -> learning.

### PDF execution rule
`asset_format=pdf` is authoritative. `board_one_pager`, `evidence_teardown`, `lost_knowledge_case`, `friction_business_case`, `mini_benchmark` and `peer_benchmark` default to PDF. The autonomous Gmail executor generates the PDF with the approved text-to-PDF provider and attaches it to the same outgoing e-mail before sending. Missing facts remain unknown; never invent evidence, ROI, benchmark values, urgency, scarcity or customer proof.

This rule is inherited by chats, agents, scheduled runs, Growth Swarm, LinkedIn sales, autonomous outreach and future commercial agents. Human intervention is reserved for missing authority/credentials, safety/legal boundaries or an irreducible business choice.


## 20/20 Growth Play execution
De Persuasion Revenue Optimizer is onderdeel van execution, niet een advieslaag. Alle 20 Growth Swarm plays hebben een canonical trigger -> decision -> executor/surface -> outcome pad.

De zeven eerder niet volledig uitvoerbare plays zijn geactiveerd:
- MKB Friction Index;
- Positive Public Teardown;
- Anti-consultancy Challenge;
- Boardroom Blindness;
- Problem/Competitor Switch Pages;
- Benchmark Data Contribution Flywheel;
- Conditional Risk Reversal.

`powerhouse_activate_all_growth_plays_v2(date)` maakt de play uitvoerbaar zodra evidence-gates slagen. `powerhouse_execute_growth_play_actions_v1(date)` routeert naar bestaande email-, LinkedIn-, content/SEO-, benchmark-, scan- of portalexecutors. Daarna blijft `powerhouse_optimize_prepared_outreach_v1(date)` de bestaande give/get en boodschap optimaliseren vóór provider execution.

Een optimizer-output, draft, recommendation of score is nooit terminal. Terminal is provider execution/readback of bewust wait/nurture omdat gates niet slagen.

Persuasion mag bedrijfscontext, rol, funnelstage en geverifieerde relatie-/triggerdata gebruiken. Gevoelige persoonskenmerken en psychologische persoonlijkheidsprofilering zijn verboden. Fake scarcity, nep-social-proof, unsupported fear en hidden commitment zijn harde verboden.

## 20/20 terminal proof — 28 september 2026
Status: `LIVE_PROVEN`.
The Growth Swarm 20/20 extension is merged through PR #3207 at `46739777d0a5563001a3520e046a29a57b0b9ec8`. Production readback confirms 20/20 executable plays and 8 active persuasion decisions. The Persuasion Revenue Optimizer remains in the canonical chain before provider execution and is measured on terminal commercial outcomes rather than activity volume.


## Behavioral landing-page revenue optimization
Fingerprint: `powerhouse-behavioral-landing-revenue-v2`.

Commercial website pages are an execution surface of the same Powerhouse Growth Swarm and Persuasion Revenue Optimizer; never create a parallel CRO stack. Powerhouse may autonomously choose hero/message match, CTA hierarchy, proof order, objection handling, risk reversal, section order, progressive disclosure and scan-versus-conversation routing from intent, funnel stage and measured outcomes.

Use Cialdini, loss aversion/prospect theory, Fogg, Hick-Hyman, cognitive fluency, commitment ladders, specificity and choice architecture only within truth/evidence guardrails. Optimize in this order: realized revenue -> paid orders -> qualified proposals -> qualified meetings -> qualified leads -> CTA progression -> engagement. Raw clicks, scroll depth and time-on-page are never standalone winner criteria.

All changes flow through `config/seo-growth-loop.json`, `config/seo-optimization-allowlist.json`, protected delivery, production readback and outcome learning. Maximum three reversible high-confidence changes per daily cycle. Roll back on trust, accessibility, mobile-readability or qualified-conversion regression. Fake scarcity, fake urgency, fake social proof, hidden costs, confirmshaming and preselected consent are forbidden.


### Behavioral revenue writeback closure
De fingerprint `powerhouse-behavioral-landing-revenue-v2` is onderdeel van de bestaande Powerhouse authority. Bij materiële wijzigingen moeten runtime-config, deze skill-laag, Brain learning, `docs/brain/component-registry.json`, `platform/system-map/canonical-system-map.mjs`, menselijke change/ledger-documentatie en regressietests in dezelfde delivery-lineage synchroon blijven. Een runtime- of copywijziging zonder deze writeback is niet terminal.


## €1M Revenue Operating Contract — 29 september 2026
Fingerprint: `powerhouse-one-million-revenue-operating-contract-v1`.

Deze skill erft verplicht `config/powerhouse-one-million-revenue-operating-contract-v1.json`.

Niet-onderhandelbaar:
- North star: €1.000.000 gerealiseerde omzet binnen 365 dagen; paid order en realized revenue wegen altijd zwaarder dan bereik, traffic, posts, scans, leads of meetings.
- Elke dagelijkse commerciële run kiest uit één gedeelde next-best-action ruimte: bedrijfspost, Mira-Instagram, SEO/blog/CRO, contextuele LinkedIn-reactie, warm/consented e-mail, ondersteunde private follow-up, due follow-up, offerte/offer follow-up, warme referral, partner/workshop follow-up of value asset.
- Een gekwalificeerde veilig uitvoerbare actie wordt uitgevoerd; alleen aanbevelen/draften is niet terminal wanneer de canonieke executor beschikbaar is.
- Achterstand op omzetpace verhoogt kwaliteit en aantal gekwalificeerde research/value/follow-up-acties, maar omzeilt nooit evidence, identity, privacy, consent, suppression, dedupe, fatigue of provider-ack gates.
- Generieke cold-bulk autosend blijft verboden. Koude prospects mogen automatisch worden gevonden, verrijkt, gescoord en voorbereid; extern verzenden gebeurt alleen binnen een afzonderlijk goedgekeurde lawful/consent-based eligibility route.
- Warm/consented outreach, bestaande relatie/opportunity follow-up, due follow-up en bestaande klant-/partnercontext mogen autonoom worden uitgevoerd wanneer de bestaande gates groen zijn.
- LinkedIn persoonlijk blijft personal-life-only; commercieel air-cover hoort op de Bedrijfsgeheugen-bedrijfspagina. Instagram blijft Mira-only.
- Iedere kanaalactie schrijft terug: provider/readback → reply/meeting/scan/proposal/order → realized revenue → learning → volgende prioritering.


## 24 november 2026 — Instagram organische groei en commerciële leerloop
Gebruik de bestaande eigenaar #120 → #140 → oorspronkelijke Meta-publisher → #177 → #171; geen extra sender/scheduler, geen extra advertentiebudget. Onderzoek en methoden: Meta Best Practices https://about.fb.com/news/2024/10/best-practices-education-hub-creators-instagram/ ; Trial Reels https://about.fb.com/news/2024/12/trial-reels-try-content-non-followers-first-see-what-perfoms-best/ ; Collabs https://about.fb.com/news/2023/08/music-and-collabs-on-instagram/ ; original content https://about.fb.com/news/2026/01/2026-ai-drives-performance/ ; benchmark https://www.socialinsider.io/social-media-benchmarks/instagram-engagement-report ; Insights https://developers.facebook.com/docs/insights/overview/ ; Meta AI labels https://about.fb.com/news/2024/02/labeling-ai-generated-images-on-facebook-instagram-and-threads/ ; ACM https://www.acm.nl/nl/verkoop-aan-consumenten/reclame-en-verleiden/spam-voorkomen-uw-reclame ; messaging limits https://developers.facebook.com/docs/graph-api/overview/rate-limiting/ . Bronnen periodiek verifiëren; geen algoritmegaranties of automatisch bewezen uplift.
- Discovery: niche/ICP en zoekintentie; relevante trefwoorden in naam/bio/caption en beschrijvende alttekst indien ondersteund; herkenbare eerste seconden, origineel bronverhaal, concrete oorzaak/gevolg, korte scène, retention, deelwaardige inzichten, toegankelijke captions/subtitles; testen van format, timing, frequentie en thema, niet blind trends of hashtags kopiëren. Muziek en assets uitsluitend met rechten en binnen Mira native mute contract.
- Persuasion: AIDA/PAS als optionele copy-hypothese, niet vaste template; nuttige nieuwsgierigheid met payoff, echte expertise, onderbouwd sociaal bewijs, wederkerigheid door vrije kennis, autonomie en concrete vrijwillige CTA; geen verzonnen klantcase, angst, schaarste, urgentie of misleidende AI-identiteit. Mira fictief én provider AI-label waar vereist.
- Retentie: bruikbare checklists, reeks, carrousels, Stories Q&A/polls, community/broadcast, Lives, Trial Reels en Collabs. Eerst concrete provider capability, toestemming, originele asset/format authority en idempotent test; niet beschikbare handelingen blijven capability backlog voor bestaande engineering, geen extra posts of fallback. Bestaande Mira Reel-only totdat nieuwe formaten expliciet beschermd en geverifieerd zijn.
- Outreach: sociale luistersignalen uitsluitend geautoriseerde openbare/owned bronnen, inhoudelijke reply op relevante eigen reacties of bestaande vrijwillige gesprekken; collab/referral voorstel bij echte relevantie en toestemming; inbound vraag beantwoorden in toegestane provider window. Geen follower-scraping, bulk-DM, follow/unfollow, likes bots, engagementpods, gekochte volgers of commerciële DM zonder aantoonbare toestemming. Respecteer opt-out, suppression, privacy, provider limieten; een like/follow/reply is geen marketingtoestemming. Geen automatisering buiten ondersteunde provider capabilities; geen betaald bereik zonder afzonderlijk budget.
- Conversie: profielbelofte, vrijwillige klik naar relevante live pagina via bestaande UTM/content-key, gratis waarde, opt-in, kwalificatie, afspraak, offerte, bewezen order. Niet pushen op kale likes. Gebruik alleen geautoriseerde brondata. #177 verzamelt echte provider-ID/metrics, 24/48/72 uur en 7/30 dagen; shares/saves/comments per eigen gemeten reach, kijktijd/skip rate/profile clicks/follows uitsluitend indien echte provider scope beschikbaar, onbekend=null, nooit cross-tenant. Meet lead en betaalde order onafhankelijk; geen causaliteit uit correlatie. Kies per dag één omkeerbare brongebonden copyhypothese via bestaande measured challenger of gecontroleerde exploratie, nooit extra post. Bevroren winnaar, bronhash, scène en mediabewijs blijven identiek; de originele publisher leest de onafhankelijke winner/rec/mediajob terug. Vergelijk leeftijd, formaat en bron, documenteer effect/ onzekerheid, behoud controle, selecteer volgende hypothese via ONE BRAIN. Alleen werkelijke providerreadback/consumptie/learning betekent bewezen werkend.

## Working together (17 December 2026)

- Hand your output to the next agent as real evidence; `.agents/skills/powerhouse-agent-team/SKILL.md` lists who consumes it.
- Before work and when stuck, read the team rules "Stuck or blocked work" and the latest `powerhouse-handoff-watch-v1` in `bg_gezondheid`.
- A problem at another agent is still yours to move: repair it at its owner or write the one action a person must take on START HIER. Never bypass a gate.
