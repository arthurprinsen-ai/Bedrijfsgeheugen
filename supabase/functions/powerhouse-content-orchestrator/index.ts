import {linkedinDailyTextStructure,linkedinTextEditorialBrief} from '../_shared/linkedin-daily-text-structure.mjs';
import {prepareOriginalLinkedInEditorialDecision,originalLinkedInSourceAngles} from '../_shared/linkedin-editorial-strategy.mjs';
import {companyImageIntent,ownedCompanyCardIntent,ownedCompanyCard} from '../_shared/linkedin-company-image-upload.mjs';
import {chooseCompanyEditorialWindow,chooseLinkedInDocumentEditorialWindow,claimLinkedInDocumentCopyRepair,persistLinkedInDocumentCopyRepair,failLinkedInDocumentCopyRepair} from '../_shared/linkedin-company-editorial-window.mjs';
import {spaceDenseLinkedInParagraphs} from '../_shared/linkedin-readable-commentary.mjs';
import {personalLengthPreference,personalLengthGuide,personalLengthDraftReceipt} from '../_shared/personal-observational-length-guide.mjs';
import {loadContentFeedback as loadContentFeedback_raw,CONTENT_FEEDBACK_GUIDE} from '../_shared/content-feedback-context.mjs';
import {assessOfficialBlogDateTruth} from '../_shared/blog-official-date-truth.mjs';
const loadContentFeedback:(...args:any[])=>any=loadContentFeedback_raw;
import {reopenRejectedBlog,persistRepairedBlog,includeOwnedBlogRepair,persistBlogRepairFailure,normalizeBlogQualityReview} from '../_shared/blog-quality-recovery.mjs';
import {PERSONAL_EDITORIAL_POLICY,personalEditorialViolations,personalNonBuilderBusinessSignal} from '../_shared/personal-linkedin-editorial-contract.mjs';
import {companyLibraryAnchor,companyLibraryBrief} from '../_shared/company-library-topic.mjs';
import {ledgerStoryRecentlyUsed,toldLedgerTopics} from '../_shared/company-ledger-story-rotation.mjs';
import {PERSONAL_FIRST_PERSON_STORY_CONTRACT,personalFirstPersonSourceViolations,personalFirstPersonCopyViolations,isVerifiedPersonalFounderPerspective,isVerifiedPersonalExternalSourcePerspective,isEnglishPersonalPerspective} from '../_shared/personal-first-person-story-gate.mjs';
import {buildEnglishExpertiseRecommendation,PERSONAL_ENGLISH_EXPERTISE_PROMPT,PERSONAL_ENGLISH_CORRECTION_PROMPT} from '../_shared/personal-expertise-series-en.mjs';
import {buildVerifiedFounderReserve as buildVerifiedFounderReserve_raw,isStalePersonalSource,personalSourceEventTypes} from '../_shared/personal-founder-source-reserve.mjs';
import {normalizeRecommendationEvidence} from '../_shared/recommendation-evidence-normalization.mjs';
const buildVerifiedFounderReserve:(...args:any[])=>any=buildVerifiedFounderReserve_raw;
import {COMPANY_EDITORIAL_POLICY,companyEditorialViolations as companyEditorialViolations_raw} from '../_shared/company-linkedin-editorial-contract.mjs';
const companyEditorialViolations:(...args:any[])=>any=companyEditorialViolations_raw;
import {amsterdamScheduledFor} from '../_shared/social-publication-schedule.mjs';
import {selectVerifiedBrandLearnings} from '../_shared/verified-brand-content-learnings.mjs';
import {buildEditorialCouncilBrief} from '../_shared/editorial-council-context.mjs';
import {planRejectedCompanyRegeneration} from '../_shared/company-rejected-candidate-regeneration.mjs';
import {selectMeasuredNextPostTest as selectMeasuredNextPostTest_raw,proposeBoundedCreativeExploration as proposeBoundedCreativeExploration_raw,arbitrateOriginalEditorialExperiment} from '../_shared/measured-next-post-challenger.mjs';
const proposeBoundedCreativeExploration:(...args:any[])=>any=proposeBoundedCreativeExploration_raw;
const selectMeasuredNextPostTest:(...args:any[])=>any=selectMeasuredNextPostTest_raw;
import {assertMeasurementSourceReadOnly,assertObservedSnapshotFloor} from '../_shared/measured-provider-db-policy.mjs';
import {classifyCurrentSource} from '../_shared/content-source-freshness.mjs';
import {blogHistoryDates,markCoveredBlogKeywords,markRepeatedBlogTopics} from '../_shared/blog-topic-repeat-guard.mjs';
import {selectNextContentChannel,contentGenerationCooldown} from '../_shared/content-generation-fairness.mjs';
import {incompleteStructuredArtifactReason as incompleteStructuredArtifactReason_raw,largerArtifactTokenBudget,retryIncompleteEditorialDraft as retryIncompleteEditorialDraft_raw} from '../_shared/content-artifact-incomplete-retry.mjs';
const retryIncompleteEditorialDraft:(...args:any[])=>any=retryIncompleteEditorialDraft_raw;
const incompleteStructuredArtifactReason:(...args:any[])=>any=incompleteStructuredArtifactReason_raw;
import postgres from 'npm:postgres@3.4.7';
import {MIRA_MASTER_REFERENCE_ID,MIRA_MASTER_REFERENCE_URL,miraFaceProofValid} from '../_shared/mira-canonical-face.mjs';
import {resolveMiraFrozenWinner,miraResolvedCaption,miraResolvedEvidence,bindMiraGrowthExperiment,validateResolvedMiraCaptionForDelivery as validateResolvedMiraCaptionForDelivery_raw} from '../_shared/mira-frozen-winner-contract.mjs';
const validateResolvedMiraCaptionForDelivery:(...args:any[])=>any=validateResolvedMiraCaptionForDelivery_raw;

import { normalizeBlogMarkdownBlocks } from '../_shared/blog-markdown-source-contract.mjs';
const STEERING_BRAND_CONTRACT='Merkcategorie: dagelijkse ondernemingssturing, geen afzonderlijke AI-tool, chatbot, dashboard of automatiseringspakket. Leg in menselijke ondernemerstermen uit hoe interne én externe veranderingen worden verbonden met strategie, doelen, geld, processen, mensen en risico’s; benoem vervolgens een passende beslissing, de eigenaar van een actie en een controleerbare uitkomst of meetpunt. Het onderscheid is de gesloten verbeterlus: signaal → context → gevolg → beslissing → actie → resultaat → leren. POWERHOUSE is de motor, niet het hoofdproduct. AI-agenten, modelnamen en modulelijsten zijn hoogstens uitleg ná concrete ondernemerswaarde. Nooit verzonnen klantbewijs, gegarandeerde omzet, automatische beslissingen zonder toestemming of onbewezen productcapaciteit. Gebruik per uiting één aantoonbare bron of waarheidsgetrouw voorbeeld en een andere invalshoek dan vorige posts.';
const BLOG_READER_READY_POLICY='openai-blog-reader-ready-v1';
const BLOG_READER_READY_PROMPT="Schrijf uitsluitend definitieve, voor bezoekers geschikte Nederlandstalige blogcontent voor ondernemers. Lever een helder lezersgericht title, body, cta, hook_type, focus_keyword en meta_description. Minimaal 3 concrete ## tussenkoppen en voldoende inhoud om een toepasbaar stappenplan uit te leggen. Markdown-opmaak: schrijf elke ## of ### kop als één afzonderlijke regel, met een lege regel vóór iedere kop en erna; zet ook een lege regel vóór en na iedere opsomming. Plaats ieder opsommingspunt op een eigen regel; voeg nooit koptekst, toelichting en lijstpunten samen tot één Markdownblok. Een FAQ is uitsluitend toegestaan bij een expliciete echte vraagkop met een inhoudelijk bewezen antwoord uit de tekst; verzin geen FAQ. Geen redactienotities, publicatie-instructies, URL-eigenaarschap-checks, SEO-plannen voor de uitgever, concept/draft-verwijzingen, reviewer-to-do's of stappen die nog vóór publicatie moeten gebeuren. Zet '(canonieke pagina)' of '(concept)' nooit in de titel. Een CTA is een nuttige volgende stap voor de ondernemer, geen taak voor een contentbeheerder. Bewijs externe feiten uit de meegeleverde recommendation.evidence, gebruik geen verzonnen statistieken, cases of onafhankelijk onbewezen leveranciersclaims. Een productaankondiging is een claim van de leverancier, geen gemeten klantresultaat. Schrijf het artikel als openbare tekst, niet als briefing aan een redacteur. De meegeleverde recommendation en brief zijn intern advies aan de uitgever, niet het onderwerp: het artikel gaat over het ondernemersprobleem of de kans voor de lezer zelf (bijvoorbeeld de subsidieregeling, het boekhoudprobleem, de koppeling), nooit over de vraag of, wanneer of hoe er over gepubliceerd moet worden. Noem geen kanaalgates, scores, CPC, forecast, zoekvolume, canonical owner of publicatiebesluiten en schrijf geen beslisplan voor publicatie.";
function blogReaderReadyViolations(artifact:any):string[]{
  const title=String(artifact?.title||'').trim(),body=String(artifact?.body||'').trim(),cta=String(artifact?.cta||'').trim();
  const errors:string[]=[];
  // Date validation is required for every CPNL claim; unrelated topics
  // have no official CPNL date obligation and keep their reader-ready gate.
  if(/circular[\s\W]*plastics[\s\W]*nl/i.test([title,body,cta].join('\n'))){
    const officialDate=assessOfficialBlogDateTruth({
      title,body,cta,runDate:typeof artifact?.run_date==='string'?artifact.run_date:typeof artifact?.run_date?.toISOString==='function'?artifact.run_date.toISOString().slice(0,10):''
    });
    if(!officialDate.ok)errors.push(officialDate.code);
  }
  if(body.length<1600)errors.push('BODY_TOO_SHORT');
  if(/Verifieer publicatie.voorwaarde|Publiceer alleen als er geen dominante canonical owner|verified_qualified_cta_progression|Schrijf één hoofdpage|Voorpublicatie: canonical owner check|SEO.verantwoordelijke\s*\/\s*marketinglead/i.test(body))errors.push('EDITORIAL_PUBLICATION_INSTRUCTIONS');
  if(/publiceer alleen als|wanneer (?:te )?publiceren|kanaal-?gates?|channel gates?|canonical owner|forecast.?score|\bCPC\b|DataForSEO|first.mover|intent.?gap|verified_qualified|contentmanager|zoekvolume van/i.test(body))errors.push('INTERNAL_PUBLISHING_LANGUAGE');
  if(/\bpublice+r(?:en|t)?\b[^.\n]{0,60}\b(?:kans|subsidie|kanaal|gate|beslis)|\b(?:wanneer|beslis)[^.\n]{0,20}publice+r/i.test(title))errors.push('META_PUBLISHING_TOPIC');
  if((body.match(/^##\s+/gm)||[]).length<3)errors.push('READER_STRUCTURE_MISSING');
  if(/(?:^|\n)\s*(?:Voordat u publiceert\s*:|Publicatiestap\s*\(vereist|Publicatie-\s*en\s*SEO-aanpak\s*\(|Wat te publiceren als follow-up documenten\s*\()/im.test(body))errors.push('EDITORIAL_PUBLICATION_INSTRUCTIONS');
  if(/Deze tekst is bedoeld als canonieke, zakelijke uitleg en publicatieversie|Gebruik dit als technisch bewijs voor het algemene probleem/i.test(body))errors.push('EDITORIAL_SOURCE_DIRECTIONS');
  if(/\((?:canonieke pagina|canonieke upgrade|concept|draft)\)/i.test(title))errors.push('DRAFT_TITLE');
  if(/URL-eigenaarschap-check|plan één content.upgrade of publicatie/i.test(cta))errors.push('EDITORIAL_CTA');
  if(!title||!cta)errors.push('TITLE_OR_CTA_MISSING');
  return errors;
}

const PERSONAL_TRUSTED_ADVISOR_DIRECTION_20261120 = 'TRUSTED-ADVISOR — mijn toegevoegde waarde is moeilijke bedrijfsfricties terugbrengen tot begrijpelijke keuzes en simpele bediening: slimme software, AI, BI en data vormen één verbonden intelligent systeem. Laat per bewezen persoonlijke gebeurtenis maximaal ÉÉN onderscheidende afweging spreken: onafhankelijk adviseren en soms NIET automatiseren, agentic AI met begrensde rechten en menselijke goedkeuring, fouten robuust herstellen, processen automatiseren, schaalbaar en overdraagbaar bouwen zonder afhankelijkheid van één persoon/model/leverancier, helder portaal dat laat zien wat speelt/wat wordt gedaan/wat is bewezen, AI-kennis van basis tot advanced overdragen, AI-transformatie en innovatie pas echt opleveren met effectbewijs, of AI Act/AVG/datasoevereiniteit praktisch beheersen. Noem waar passend toepassingskoppelingen maar alleen bij geverifieerde bron. Leg uit welke menselijke keuze of risicogrens relevant is; technologie is middel, niet de hero. Niets van deze diensten, portaalfunctionaliteit, compliance of gerealiseerde effecten als live, bewezen, gecertificeerd of persoonlijk uitgevoerd presenteren zonder afzonderlijk bewijs. Een AI-agent is niet veilig zonder doel, afgebakende API-rechten, observatie, audit, goedkeuring en herstelpad. Datasoevereiniteit is controle over opslag, toegang, subverwerkers, internationale doorgifte, export en leverancierswisseling; EU-hosting garandeert dat niet. De EU AI Act heeft een risicogerichte, gefaseerde toepassing; vertel concrete actuele verplichtingen alleen met datum en officiële bron, anders benoem een ontwerpprincipe en niet het recht. Trainingen en nieuwe servicepakketten zijn aangeboden richtingen, geen reeds verkochte of gecertificeerde trajecten. Persoonlijk LinkedIn blijft IK-brongebonden en concreet; dit is een wisselend perspectief, geen verplichte opsomming, dienstenlijst of sales-CTA. Eén echte trade-off per post, geen generieke openingsformule, geen onbewezen ik-ervaring, geen geforceerde slotvraag.';
const PERSONAL_STEERING_STORY='In een geverifieerd persoonlijk bouwverhaal staat een herkenbaar probleem of frictie van mensen en ondernemers centraal. Software, AI, BI en data zijn één geïntegreerd intelligent systeem en geen vier losstaande tools. Externe ondernemersinzichten zijn inspiratie, nooit bewijs dat ik het zelf meemaakte. Mijn echte ontwerpkeuze, twijfel of les maakt het persoonlijk; onderscheid visie, bouwstatus en bewezen effect. Geen reclame, jargon of ongevraagde salespitch.';
const PERSONAL_LIFE_CORRECTION_PROMPT="Je bent eindredacteur van Arthurs persoonlijke LinkedIn-verhaal. Lever hetzelfde JSON-artifact. Laat Arthurs eigen geverifieerde ervaring vanaf de opening in de ik-vorm inhoudelijk leiden. Volg alleen het geverifieerde eerstehands persoonlijke voorval in verified_personal_source, zonder nieuwe feiten, privégegevens, emoties, dialogen of uitkomsten te bedenken. Geef een natuurlijk Nederlands verhaal zonder vaste lengte, alinea-aantal, grap, dramatische wending, les of slotvraag. Snijd overbodige zinnen weg. Schrijf nooit over bedrijven, klanten, AI, Bedrijfsgeheugen of verkoop. Zie recent_personal_post_patterns uitsluitend als negatieve stijlvoorbeelden: herhaal de openingsstructuur, afsluiting of template niet, gebruik hun feiten NOOIT als bewijs. Geen links, hashtags, emoji of engagementbait. Als er geen geldig nieuw feit is, laat de bestaande bron- en publicatiegate afkeuren.";

function compactLinkedInCommentary(value:string,maxLength=2800):string{
  const original=clean(value);
  const spaced=spaceDenseLinkedInParagraphs(original);
  if(Array.from(spaced).length<=maxLength)return spaced;
  if(Array.from(original).length<=maxLength)return original;
  // Preserve complete paragraphs and sentences rather than sending an API-invalid 3000+ character post.
  const paragraphs=original.split(/\n\s*\n/).map((p)=>p.trim()).filter(Boolean);
  const retained:string[]=[];
  for(const paragraph of paragraphs){
    const proposed=[...retained,paragraph].join('\n\n');
    if(Array.from(proposed).length>maxLength)break;
    retained.push(paragraph);
  }
  if(retained.join('\n\n').length>=250)return retained.join('\n\n');
  const prefix=Array.from(original).slice(0,maxLength).join('');
  const end=Math.max(prefix.lastIndexOf('. '),prefix.lastIndexOf('! '),prefix.lastIndexOf('? '));
  return end>=250?prefix.slice(0,end+1):prefix.slice(0,prefix.lastIndexOf(' '));
}

const CHANNELS = ['email_newsletter','linkedin_personal','linkedin_company','linkedin_article_personal','linkedin_article_company','instagram_company','blog'];
const PERSONAL_CONTRACT = 'arthur-personal-linkedin-identity-v4';
const PERSONAL_GATE = 'channel-identity-hard-gate-v3';
const PERSONAL_CHANNEL = '6a70381699afb44349f0fb35';
const PERSONAL_LIFE_ONLY_POLICY = 'personal-linkedin-personal-life-only-v1';
const PERSONAL_AI_NATIVE_POLICY = 'personal-linkedin-ai-native-builder-v1';
const VERSION = 'v11-openai-content';
const COVERED_STATES = new Set(['content_ready','scheduled','published','measured','learned','skipped']);
const executor_capabilities: Record<string, { executable: boolean; executor: string | null; reason?: string }> = {
  linkedin_personal: { executable: true, executor: 'powerhouse-social-publisher' },
  linkedin_company: { executable: true, executor: 'powerhouse-social-publisher' },
  blog: { executable: true, executor: 'powerhouse-blog-queue' },
  instagram_company: { executable: true, executor: 'powerhouse-social-publisher', reason: 'EXACT_FINAL_MEDIA_PROOF_REQUIRED' },
  email_newsletter: { executable: false, executor: null, reason: 'NO_AUTHORIZED_CANONICAL_EMAIL_EXECUTOR' },
  linkedin_article_personal: { executable: false, executor: null, reason: 'NO_AUTHORIZED_LINKEDIN_ARTICLE_EXECUTOR' },
  linkedin_article_company: { executable: false, executor: null, reason: 'NO_AUTHORIZED_LINKEDIN_ARTICLE_EXECUTOR' },
};


const DB_REF='adhjwmvyoixzjtmiroln';
const DB_POOLER_HOST='aws-0-eu-central-1.pooler.supabase.com';
const DIRECT_TABLES=new Set(["bg_gezondheid","powerhouse_daily_runs","powerhouse_content_recommendations","bg_schrijfregels","brain_ai_governance_registry","powerhouse_channel_decisions","content_publication_obligations","powerhouse_media_proof_evidence_v1","powerhouse_instagram_daily_winners_v1","bg_campaign_links","powerhouse_content_artifacts","powerhouse_social_publish_capabilities_v1","social_learnings","social_posts","social_metric_snapshots","revenue_learnings","powerhouse_mira_problem_signals_v1","powerhouse_post_model_next_test_v1","powerhouse_mira_problem_lineage_v1","powerhouse_instagram_media_jobs_v1"]);
const DIRECT_RPCS=new Set(["bg_geheim","powerhouse_materialize_source_backed_channel_candidates_v2","bg_social_lus_cyclus"]);
const DB_JSON_COLUMNS=new Set([
 'bg_gezondheid.gegevens','brain_records.result','brain_records.provenance','brain_records.payload',
 'content_publication_obligations.evidence','content_publication_obligations.metrics',
 'powerhouse_channel_decisions.delivery_evidence','powerhouse_channel_decisions.learning_evidence',
 'powerhouse_content_artifacts.generation_evidence','powerhouse_content_recommendations.evidence',
 'powerhouse_daily_runs.evidence','powerhouse_instagram_daily_winners_v1.selector_evidence',
 'powerhouse_instagram_daily_winners_v1.outcome_evidence','powerhouse_instagram_media_jobs_v1.asset_manifest',
 'powerhouse_instagram_media_jobs_v1.proof_manifest','powerhouse_mira_problem_lineage_v1.source_evidence','powerhouse_media_proof_evidence_v1.proof_lineage',
 'powerhouse_sales_actions.evidence', 'social_metric_snapshots.metrics', 'revenue_learnings.evidence_refs'
]);
const DB_ARRAY_CASTS=new Map([
 ['powerhouse_channel_decisions.source_recommendation_ids','uuid[]'],
 ['powerhouse_instagram_media_jobs_v1.allowed_providers','text[]'],
 ['brain_records.predecessor_ids','text[]'],['brain_records.evidence_ids','text[]'],
 ['brain_ai_governance_registry.data_categories','text[]'],['brain_ai_governance_registry.prohibited_data_categories','text[]'],
 ['brain_ai_governance_registry.approval_evidence_ids','text[]'],['brain_ai_governance_registry.evidence_ids','text[]'],
 ['brain_ai_governance_registry.subprocessors','text[]'],['brain_ai_governance_registry.provider_evidence_urls','text[]']
]);
const DB_DEFAULT_CONFLICT=new Map([
 ['powerhouse_channel_decisions','run_date,channel'],['brain_records','tenant_id,record_id'],
 ['content_publication_obligations','tenant_id,publication_date,channel'],['powerhouse_content_artifacts','run_date,channel'],
 ['powerhouse_daily_runs','run_date'],['powerhouse_instagram_daily_winners_v1','run_date'],['bg_campaign_links','key']
]);
function dbIdent(value:string){const m=value.match(/^[A-Za-z_][A-Za-z0-9_]*/)?.[0]||'';if(m!==value)throw new Error('DB_IDENTIFIER_REJECTED');return '"'+value.replaceAll('"','""')+'"';}
function dbPoolerUrl(){const raw=Deno.env.get('SUPABASE_DB_URL')||'';if(!raw)throw new Error('SUPABASE_DB_URL_MISSING');const u=new URL(raw);u.hostname=DB_POOLER_HOST;u.port='6543';u.username='postgres.'+DB_REF;return u.toString();}
const directSql=postgres(dbPoolerUrl(),{max:2,prepare:false,connect_timeout:6,idle_timeout:10,max_lifetime:45});
function scalarParam(value:any,values:any[],cast=''){values.push(value);return String.fromCharCode(36)+values.length+(cast?'::'+cast:'');}
function normalizeJsonValue(value:any){
 let current=value;
 for(let i=0;i<3&&typeof current==='string';i++){
   const raw=current.trim();
   if(!raw)return current;
   try{current=JSON.parse(raw);}catch{return current;}
 }
 return current;
}
function normalizeRowJson(table:string,row:any){
 if(!row||typeof row!=='object'||Array.isArray(row))return row;
 // postgres@3.4.7 returns a selected SQL date as a Date. Preserve its stored calendar day before source gates and history windows inspect it.
 // Artifacts need it too: limited to recommendations, the post history window parsed NaN and was always empty.
 if((table==='powerhouse_content_recommendations'||table==='powerhouse_content_artifacts'||table==='powerhouse_mira_problem_lineage_v1'||table==='powerhouse_instagram_daily_winners_v1')&&row.run_date instanceof Date){
   row.run_date=Number.isFinite(row.run_date.getTime())?row.run_date.toISOString().slice(0,10):null;
 }
 const prefix=table+'.';
 for(const key of DB_JSON_COLUMNS){
   if(!key.startsWith(prefix))continue;
   const column=key.slice(prefix.length);
   if(Object.prototype.hasOwnProperty.call(row,column))row[column]=normalizeJsonValue(row[column]);
 }
 return row;
}

function valueExpr(table:string,column:string,value:any,values:any[]){
 const key=table+'.'+column;
 if(DB_JSON_COLUMNS.has(key)) return scalarParam(JSON.stringify(normalizeJsonValue(value)??null),values,'text::jsonb'); // text first: a bare jsonb parameter is serialized twice by postgres.js
 const arrCast=DB_ARRAY_CASTS.get(key);
 if(arrCast&&Array.isArray(value)){if(!value.length)return 'ARRAY[]::'+arrCast;return 'ARRAY['+value.map(v=>scalarParam(v,values)).join(',')+']::'+arrCast;}
 return scalarParam(value,values);
}
function rpcExpr(value:any,values:any[]){return value!==null&&typeof value==='object'?scalarParam(JSON.stringify(value),values,'jsonb'):scalarParam(value,values);}
class DirectQuery{
 sql:any;table:string;op='select';columns='*';payload:any=null;returning='';filters:any[]=[];orders:any[]=[];limitValue:number|null=null;singleMode='';conflict='';ignoreDuplicates=false;
 constructor(table:string,sqlClient:any=directSql){if(!DIRECT_TABLES.has(table))throw new Error('DB_TABLE_REJECTED:'+table);this.table=table;this.sql=sqlClient;}
 select(columns='*'){if(['update','upsert','insert'].includes(this.op))this.returning=columns;else{this.op='select';this.columns=columns;}return this;}
 insert(payload:any){this.op='insert';this.payload=payload;return this;}
 update(payload:any){this.op='update';this.payload=payload||{};return this;}
 upsert(payload:any,options:any={}){this.op='upsert';this.payload=payload||{};this.conflict=String(options?.onConflict||DB_DEFAULT_CONFLICT.get(this.table)||'');this.ignoreDuplicates=options?.ignoreDuplicates===true;return this;}
 eq(column:string,value:any){this.filters.push({kind:'eq',column,value});return this;}
 in(column:string,values:any[]){this.filters.push({kind:'in',column,values:Array.isArray(values)?values:[]});return this;}
 gte(column:string,value:any){this.filters.push({kind:'gte',column,value:assertObservedSnapshotFloor(this.table,column,value)});return this;}
 not(column:string,operator:string,value:any){this.filters.push({kind:'not',column,operator,value});return this;}
 order(column:string,options:any={}){this.orders.push({column,ascending:options?.ascending!==false});return this;}
 limit(value:number){this.limitValue=Number(value);return this;}
 maybeSingle(){this.singleMode='maybe';return this.execute();}
 single(){this.singleMode='single';return this.execute();}
 then(resolve:any,reject:any){return this.execute().then(resolve,reject);}
 where(values:any[]){const parts:string[]=[];for(const f of this.filters){const col=dbIdent(f.column);if(f.kind==='eq'){parts.push(f.value===null?col+' is null':col+' = '+scalarParam(f.value,values));}else if(f.kind==='in'){if(!f.values.length){parts.push('false');continue;}parts.push(col+' in ('+f.values.map((v:any)=>scalarParam(v,values)).join(',')+')');}else if(f.kind==='gte'){parts.push(col+' >= '+scalarParam(f.value,values,'timestamptz'));}else if(f.kind==='not'&&f.operator==='is'&&f.value===null){parts.push(col+' is not null');}else throw new Error('DB_FILTER_REJECTED');}return parts.length?' where '+parts.join(' and '):'';}
 selectList(raw:string){if(raw.trim()==='*')return '*';return raw.split(',').map(x=>dbIdent(x.trim())).join(',');}
 async execute(){try{if(this.table==='revenue_learnings'&&this.op!=='select')throw new Error('DB_FEEDBACK_SOURCE_READ_ONLY');if(['powerhouse_mira_problem_lineage_v1','powerhouse_instagram_media_jobs_v1'].includes(this.table)&&this.op!=='select')throw new Error('DB_READ_ONLY_TABLE_REJECTED:'+this.table);assertMeasurementSourceReadOnly(this.table,this.op);const values:any[]=[];let q='';if(this.op==='select'){q='select '+this.selectList(this.columns)+' from public.'+dbIdent(this.table)+this.where(values);if(this.orders.length)q+=' order by '+this.orders.map(o=>dbIdent(o.column)+(o.ascending?' asc':' desc')).join(',');if(Number.isFinite(this.limitValue as number))q+=' limit '+Math.max(0,Math.trunc(this.limitValue as number));}
 else if(this.op==='insert'){const items=Array.isArray(this.payload)?this.payload:[this.payload];if(!items.length||!items[0])throw new Error('DB_EMPTY_INSERT');const cols=Object.keys(items[0]);q='insert into public.'+dbIdent(this.table)+' ('+cols.map(dbIdent).join(',')+') values '+items.map((item:any)=>'('+cols.map(c=>valueExpr(this.table,c,item[c],values)).join(',')+')').join(',');if(this.returning)q+=' returning '+this.selectList(this.returning);}
 else if(this.op==='update'){const entries=Object.entries(this.payload||{});if(!entries.length)throw new Error('DB_EMPTY_UPDATE');q='update public.'+dbIdent(this.table)+' set '+entries.map(([k,v])=>dbIdent(k)+' = '+valueExpr(this.table,k,v,values)).join(',')+this.where(values);if(this.returning)q+=' returning '+this.selectList(this.returning);}
 else if(this.op==='upsert'){const entries=Object.entries(this.payload||{});if(!entries.length)throw new Error('DB_EMPTY_UPSERT');const cols=entries.map(([k])=>dbIdent(k));const vals=entries.map(([k,v])=>valueExpr(this.table,k,v,values));q='insert into public.'+dbIdent(this.table)+' ('+cols.join(',')+') values ('+vals.join(',')+')';const conflict=this.conflict.split(',').map(x=>x.trim()).filter(Boolean);if(!conflict.length)throw new Error('DB_UPSERT_CONFLICT_REQUIRED');q+=' on conflict ('+conflict.map(dbIdent).join(',')+') ';if(this.ignoreDuplicates)q+='do nothing';else{const set=new Set(conflict);const ups=entries.map(([k])=>k).filter(k=>!set.has(k));q+=ups.length?'do update set '+ups.map(k=>dbIdent(k)+' = excluded.'+dbIdent(k)).join(','):'do nothing';}if(this.returning)q+=' returning '+this.selectList(this.returning);}
 else throw new Error('DB_OPERATION_REJECTED');const rows:any[]=await this.sql.unsafe(q,values);const normalized=rows.map((row:any)=>normalizeRowJson(this.table,row));let data:any;if(['insert','update','upsert'].includes(this.op)&&!this.returning)data=null;else if(this.singleMode)data=normalized[0]||null;else data=normalized;return {data,error:null};}catch(error){return {data:null,error:{message:error instanceof Error?error.message:String(error)}};}}
}
async function directRpc(name:string,args:Record<string,any>={}){try{if(!DIRECT_RPCS.has(name))throw new Error('DB_RPC_REJECTED:'+name);const values:any[]=[];const call=Object.entries(args||{}).map(([k,v])=>dbIdent(k)+' := '+rpcExpr(v,values)).join(',');const q='select to_jsonb(public.'+dbIdent(name)+'('+call+')) as result';const rows:any[]=await directSql.unsafe(q,values);return {data:normalizeJsonValue(rows?.[0]?.result??null),error:null};}catch(error){return {data:null,error:{message:error instanceof Error?error.message:String(error)}};}}
function createDirectDb(sqlClient:any=directSql,locked=false){
 const db:any={from:(table:string)=>new DirectQuery(table,sqlClient),rpc:(name:string,args:any={})=>directRpc(name,args)};
 if(!locked)db.withBlogQualityLock=(date:string,work:any)=>sqlClient.begin(async(tx:any)=>{
  await tx.unsafe('select 1 from public.content_publication_obligations where tenant_id = $1 and publication_date = $2 and channel = $3 for update',['canonical',date,'blog']);
  await tx.unsafe('select 1 from public.powerhouse_channel_decisions where run_date = $1 and channel = $2 for update',[date,'blog']);
  await tx.unsafe('select 1 from public.powerhouse_content_artifacts where run_date = $1 and channel = $2 for update',[date,'blog']);
  return work(createDirectDb(tx,true));
 });
 return db;
}

const clean = (v: unknown) => String(v ?? '').trim();
// Business-owner problem families in powerhouse_mira_problem_signals_v1 (consumer topics such as parcels, parking and passwords are excluded).
const COMPANY_BUSINESS_PROBLEM_TOPICS=['debiteuren','kennisoverdracht','capaciteitsplanning','groei-zonder-winst','directie-bottleneck','klantafhankelijkheid','klantverlies','dubbele-invoer','excel-chaos','appstapeling-en-digitale-frictie','offertes-zonder-opvolging'];
const num = (v: unknown) => Number.isFinite(Number(v)) ? Number(v) : 0;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const localDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

async function digest(value: string) {
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(data)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
class AIProviderHttpError extends Error {
  status:number;
  model:string;
  providerDetail:string;
  constructor(status:number,model:string,providerDetail:string=''){
    const safe=String(providerDetail||'').replace(/[\r\n]+/g,' ').slice(0,240);
    super('AI_PROVIDER_REQUEST_FAILED:'+status+':'+model+(safe?':'+safe:''));
    this.name='AIProviderHttpError';
    this.status=status;
    this.model=model;
    this.providerDetail=safe;
  }
}
class AIProviderIncompleteOutputError extends Error {
  constructor(model:string,budget:number,reason:string){
    super('AI_ARTIFACT_INCOMPLETE_OUTPUT:'+model+':'+reason+':budget='+budget);
    this.name='AIProviderIncompleteOutputError';
  }
}
async function callAI(key: string, model: string, system: string, user: unknown, tool: any, maxTokens = 3200, reasoningEffort?: 'low') {
  const schema = { type:'object', properties:tool.input_schema.properties, required:tool.input_schema.required, additionalProperties:false };
  const response = await fetch('https://api.openai.com/v1/responses', {
    method:'POST',
    headers:{authorization:'Bearer '+key,'content-type':'application/json'},
    body:JSON.stringify({model,instructions:system,input:JSON.stringify(user),max_output_tokens:maxTokens,
      ...(reasoningEffort?{reasoning:{effort:reasoningEffort}}:{}),
      text:{format:{type:'json_schema',name:tool.name,schema,strict:true}}}),
    signal:AbortSignal.timeout(90_000),
  });
  const body:any=await response.json().catch(()=>({}));
  if(!response.ok){
    const detail=[clean(body?.error?.type),clean(body?.error?.message)].filter(Boolean).join(':').slice(0,240);
    console.error('ORCHESTRATOR_AI_PROVIDER_ERROR',response.status,model,detail);
    throw new AIProviderHttpError(response.status,model,detail);
  }
  const explicitTruncation=incompleteStructuredArtifactReason(body);
  if(explicitTruncation)throw new AIProviderIncompleteOutputError(model,maxTokens,explicitTruncation);
  const raw=(body.output||[]).flatMap((o:any)=>o.content||[]).filter((c:any)=>c.type==='output_text').map((c:any)=>c.text).join('');
  if(!raw)throw new Error('AI_TOOL_OUTPUT_MISSING:'+model);
  let result:any;
  try {
    result=JSON.parse(raw);
  } catch(error) {
    const truncated=incompleteStructuredArtifactReason(body,error);
    if(truncated)throw new AIProviderIncompleteOutputError(model,maxTokens,truncated);
    throw error;
  }
  if(!validArtifactObject(result))throw new Error('AI_ARTIFACT_SCHEMA_INVALID:'+model);
  return result;
}

const COMPOSIO_BASE='https://backend.composio.dev/api/v3.1';
const ARTIFACT_KEYS=['title','body','cta','hook_type','focus_keyword','meta_description'];
function validArtifactObject(value:any){
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const keys=Object.keys(value).sort();
  if(keys.join('|')!==[...ARTIFACT_KEYS].sort().join('|'))return false;
  return ARTIFACT_KEYS.every((key)=>typeof value[key]==='string');
}
function parseArtifactJson(raw:string){
  const cleaned=clean(raw).replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'').trim();
  const parsed=JSON.parse(cleaned);
  if(!validArtifactObject(parsed))throw new Error('COMPOSIO_ARTIFACT_SCHEMA_INVALID');
  return parsed;
}
async function callComposioArtifact(db:any,model:string,system:string,user:unknown,maxTokens=3200,allowTruncationRetry=true){
  const key=clean((await db.rpc('bg_geheim',{p_naam:'COMPOSIO_API_KEY'})).data);
  if(!key)throw new Error('COMPOSIO_GENERATION_KEY_UNAVAILABLE');
  const strictSystem=system+' Return ONLY one valid JSON object with exactly these string keys: title, body, cta, hook_type, focus_keyword, meta_description. No markdown or extra prose. Every factual statement and metadata value must be supported by the supplied user data; do not infer unspecified facts.';
  const response=await fetch(COMPOSIO_BASE+'/tools/execute/COMPOSIO_SEARCH_GROQ_CHAT',{
    method:'POST',
    headers:{'content-type':'application/json','x-api-key':key},
    body:JSON.stringify({version:'latest',arguments:{model,temperature:0.2,max_tokens:maxTokens,messages:[
      {role:'system',content:strictSystem},
      {role:'user',content:JSON.stringify(user)}
    ]}}),
    signal:AbortSignal.timeout(45_000),
  });
  const body:any=await response.json().catch(()=>({}));
  if(!response.ok||body?.successful!==true)throw new Error('COMPOSIO_GENERATION_FAILED:'+response.status+':'+clean(body?.error||body?.message||body?.data?.message).slice(0,200));
  const raw=clean(body?.data?.choices?.[0]?.message?.content);
  if(!raw)throw new Error('COMPOSIO_GENERATION_EMPTY');
  try {
    return parseArtifactJson(raw);
  } catch(error) {
    const finishReason=clean(body?.data?.choices?.[0]?.finish_reason).toLowerCase();
    const providerTruncation=finishReason==='length'
      ? {status:'incomplete',incomplete_details:{reason:'max_output_tokens'}}
      : {};
    const reason=incompleteStructuredArtifactReason(providerTruncation,error);
    // Retry only demonstrably truncated structured output, at most once.
    // Invalid schema, rejected copy and ambiguous provider failures remain blocked.
    if(!allowTruncationRetry||!reason)throw error;
    const retryBudget=largerArtifactTokenBudget(maxTokens);
    console.warn('COMPOSIO_ARTIFACT_OUTPUT_BOUNDED_RETRY',model,maxTokens,retryBudget,reason);
    return callComposioArtifact(db,model,system,user,retryBudget,false);
  }
}
function composioFallbackEligible(error:any){
  if(error instanceof AIProviderHttpError){
    const detail=clean(error.providerDetail).toLowerCase();
    return detail.includes('credit balance is too low')||[401,403,429].includes(error.status)||error.status>=500;
  }
  return clean(error?.message)==='AI_KEY_UNAVAILABLE';
}

function validPersonalSource(row:any) {
  const e = row?.evidence || {};
  // New personal channel rule: only Arthur-authored lived facts, not public-news observation
  // or a company-style founder builder update; no Sunday personal publishing.
  if(personalFirstPersonSourceViolations(e,clean(row?.run_date||e.calendar_date)).length)return false;
  const lineage = Array.isArray(e.source_lineage) ? e.source_lineage.length > 0 : !!e.source_lineage;
  const eligibleStatus = ['suggested','accepted'].includes(clean(row?.status));
  const truthMode = e.personal_truth_verified === true && e.arthur_anchor_verified === true && e.first_person_claims_verified === true;
  const observationalMode = e.observational_personal_theme_verified === true && e.public_theme_source_verified === true && e.first_person_claims_present === false;
  // Independently observed 2026-11-15 source arrived as 143-character text
  // ending in "..." and repeatedly failed the final truth contract.
  // Do not let a verified URL disguise an insufficient article excerpt.
  // Source collection must provide a complete dated observation FIRST.
  const observedText = clean(e.source_text);
  const observationalSourceReady = !observationalMode || (
    observedText.length >= 240
    && !/(?:\.{3}|…)\s*$/u.test(observedText)
    && /^https:\/\/\S+/i.test(clean(e.public_theme_source_url))
    && Number.isFinite(Date.parse(clean(e.public_theme_source_published_at)))
    && Number.isFinite(Date.parse(clean(e.public_theme_source_observed_at)))
  );
  const builderMode = e.ai_native_builder_story_verified === true
    && e.ai_native_builder_policy === PERSONAL_AI_NATIVE_POLICY
    && e.build_event_verified === true
    && e.arthur_anchor_verified === true
    && e.source_backed === true
    && e.business_topic === true
    && e.corporate_voice === false
    && e.company_page_interchangeable === false;
  // Source verifier above has already validated every founder-view field.
  // Avoid a second unchecked transport for independently parsed helper tests.
  const perspectiveMode = e.personal_founder_perspective_verified === true;
  const externalMode = e.personal_external_perspective_verified === true; // class check already ran in personalFirstPersonSourceViolations
  const legacyPersonal = (truthMode || observationalMode)
    && e.personal_life_topic === true && e.business_topic === false
    && (e.personal_life_only_policy === PERSONAL_LIFE_ONLY_POLICY || e.personal_life_only_verified === true);
  return eligibleStatus && row?.target_channel === 'linkedin_personal'
    && e.identity_contract === PERSONAL_CONTRACT && e.identity_gate_version === PERSONAL_GATE
    && !!clean(e.content_id) && lineage && (builderMode || perspectiveMode || externalMode || legacyPersonal)
    && observationalSourceReady
    && e.corporate_voice === false && e.company_page_interchangeable === false && e.forced_business_moral === false
    && (e.sensitive_private_detail !== true || e.sensitive_private_approval === true);
}
async function rotateFailedEnglishSource(db:any,runDate:string,evidence:any){
  const current=clean(evidence?.personal_source_recommendation_id);
  const {data,error}=await db.from('powerhouse_content_recommendations')
    .select('recommendation_id,run_date,target_channel,status,priority,evidence')
    .eq('run_date',runDate).eq('target_channel','linkedin_personal').order('priority',{ascending:false}).limit(20);
  if(error)return null;
  const rows=(data||[]).map((row:any)=>normalizeRecommendationEvidence(row));
  const failed=rows.find((row:any)=>clean(row.recommendation_id)===current);
  if(!failed||!isEnglishPersonalPerspective(failed.evidence||{}))return null;
  const next=rows.find((row:any)=>clean(row.recommendation_id)!==current&&validPersonalSource(row)&&!isEnglishPersonalPerspective(row.evidence||{}));
  if(!next)return null;
  const skipped=await db.from('powerhouse_content_recommendations').update({status:'skipped',updated_at:new Date().toISOString()})
    .eq('recommendation_id',current).eq('status','suggested').select('recommendation_id');
  if(skipped.error||skipped.data?.length!==1)return null;
  return {personal_source_recommendation_id:next.recommendation_id,fallback_recommendation_id:next.recommendation_id,
    english_source_rotated_from:current,content_brief:null};
}
const DEVELOPER_INTENT=/\b(api|sdk|github|developer|developers|rest|oauth|webhook|python|php|javascript)\b/i;
// Internal learning topics ("website", "social_components") are no subject for a reader.
const INTERNAL_BLOG_TYPES=/^(commercial_reinforcement|reinforce_proven_topic|latent_problem_activation)$/;
function recommendationScore(row:any, channel:string) {
  const topic = clean(row?.topic_key).toLowerCase();
  const target = clean(row?.target_channel).toLowerCase();
  const sourceBacked = row?.evidence?.source_backed === true;
  let score = num(row?.priority) + num(row?.evidence?.commercial_value) / 10;
  if (sourceBacked && ['linkedin_company','blog'].includes(channel)) score += 500;
  if (row?.evidence?.source_backed === true) score += 250;
  if (row?.recommendation_type === 'calendar_seed' || row?.recommendation_type === 'evergreen_no_gap_fallback') score -= 80;
  if (channel === 'blog' && (topic === 'blog' || target === 'blog')) score += 120;
  if (channel === 'linkedin_company' && (topic.includes('linkedin') || target.includes('linkedin') || target.includes('company'))) score += 100;
  if (channel === 'instagram_company' && (target === 'instagram' || topic.includes('instagram'))) score += 120;
  if (channel === 'blog' && clean(row?.recommendation_type) === 'seo_first_mover_intent_gap') {
    const volume = Math.min(num(row?.evidence?.search_volume), 600);
    score += 1000 + volume / 5;
  }
  return score;
}
function recommendationEligible(row:any, channel:string) {
  const target = clean(row?.target_channel).toLowerCase();
  const topic = clean(row?.topic_key).toLowerCase();
  const evidence = row?.evidence || {};
  if (!['suggested',''].includes(clean(row?.status))) return false;
  if (['linkedin_company','blog'].includes(channel) && !classifyCurrentSource(row).ok) return false;
  if (channel === 'linkedin_company') {
    if (target === 'linkedin_personal' || topic.includes('linkedin_personal')) return false;
    // Channel advice for a person to judge; its own contract forbids automatic publication.
    if (evidence?.no_auto_publish === true) return false;
    if (evidence?.identity_contract === PERSONAL_CONTRACT || evidence?.personal_truth_verified === true) return false;
    return !target || target === 'cross-channel' || target === 'linkedin' || target === 'linkedin_company' || target === 'company';
  }
  if (channel === 'blog') {
    if (row?.blog_topic_recent === true) return false;
    if (INTERNAL_BLOG_TYPES.test(clean(row?.recommendation_type)) && evidence?.source_backed !== true) return false;
    // Zoekwoorden met ontwikkelaarsintentie (api, sdk, github) passen niet bij de directeur van een mkb-bedrijf.
    if (clean(row?.recommendation_type) === 'seo_first_mover_intent_gap' && DEVELOPER_INTENT.test(clean(evidence?.keyword || row?.topic_key))) return false;
    return !target || target === 'cross-channel' || target === 'blog';
  }
  if (channel === 'instagram_company') return target === 'instagram' || target === 'instagram_company' || target === 'cross-channel';
  return true;
}
function pickRecommendation(recs:any[], channel:string, excludedRecommendationIds:string[]=[]) {
  const excluded=new Set(excludedRecommendationIds.map(clean).filter(Boolean));
  const eligible=[...(recs || [])].filter((r)=>recommendationEligible(r,channel)
    && !excluded.has(clean(r?.recommendation_id)));
  if (channel==='linkedin_company') {
    const backed=eligible.filter((r)=>r?.evidence?.source_backed===true);
    if (backed.length) return backed.sort((a,b)=>recommendationScore(b,channel)-recommendationScore(a,channel))[0] || null;
  }
  return eligible.sort((a,b)=>recommendationScore(b,channel)-recommendationScore(a,channel))[0] || null;
}
function personalFinalCopyValid(body:string, evidence:any) {
  const text=clean(body).toLowerCase();
  const source=clean(evidence?.source_text).toLowerCase();
  const hasFirstPerson=evidence?.intended_language==='en'&&evidence?.personal_founder_perspective_verified===true?/\b(I|I'm|I'd|I've|I'll|my|me)\b/.test(body):/\b(ik|mijn|mij|me|voor mij|bij mij)\b/i.test(body);
  // External-source flag: the copy check below re-verifies the full source class.
  if (isVerifiedPersonalFounderPerspective(evidence)||evidence?.personal_external_perspective_verified===true) {
    const salesPitch=/\b(boek|koop|plan een afspraak|dm me|download|meld je aan|gratis scan|frisse blik)\b/i.test(body);
    const technicalJargon=/\b(runtime|heartbeat|workflow|pipeline|orchestration|readback|materializer|supabase|github|netlify|postgres(?:ql)?|database|sql|endpoint|deploy|commit|sha|idempotenc(?:y|ie)|lineage|source[_ -]?health|recovery[_ -]?due|evidence[_ -]?gap|architecture[_ -]?state|learning[_ -]?state|content[_ -]?loop)\b|\b[a-z][a-z0-9]*_[a-z0-9_]+\b/i.test(body);
    return hasFirstPerson && !salesPitch && !technicalJargon && clean(body).length>=200
      && personalFirstPersonCopyViolations(body,evidence,clean(evidence.calendar_date)).length===0;
  }
  if (evidence?.ai_native_builder_story_verified === true) {
    const buildSignal=/\b(ai|bedrijfsgeheugen|bouwen|gebouwd|bouw|systeem|bedrijf|bedrijven|ondernemer|ondernemers|probleem|oplossen|helpen|leren|veranderen|geloof|droom)\b/i.test(body);
    const salesPitch=/\b(boek|koop|plan een afspraak|dm me|download|meld je aan|gratis scan|frisse blik)\b/i.test(body);
    const technicalJargon=/\b(runtime|heartbeat|workflow|pipeline|orchestration|readback|materializer|supabase|github|netlify|postgres(?:ql)?|database|sql|endpoint|deploy|commit|sha|idempotenc(?:y|ie)|lineage|source[_ -]?health|recovery[_ -]?due|evidence[_ -]?gap|architecture[_ -]?state|learning[_ -]?state|content[_ -]?loop)\b|\b[a-z][a-z0-9]*_[a-z0-9_]+\b/i.test(body);
    return hasFirstPerson && buildSignal && !technicalJargon && !salesPitch && clean(body).length >= 280;
  }
  // One exact lexical truth policy: do not confuse 'klantenservice' (an
  // everyday source event) with the standalone sales claim 'klant'.
  const noBusinessBridge=!personalNonBuilderBusinessSignal(body,{observational:evidence?.observational_personal_theme_verified===true});
  // An external observation cannot become Arthur's experience or bypass the source gate.
  if (evidence?.observational_personal_theme_verified === true) return false;
  const anchors=['printer','08:07','08:10','cyaan'].filter(x=>source.includes(x));
  const preserved=anchors.length===0 || anchors.filter(x=>text.includes(x)).length>=Math.min(2,anchors.length);
  return hasFirstPerson && preserved && noBusinessBridge;
}
function hardBoundary(channel:string, reason?:string) {
  const capabilityReason = reason || executor_capabilities[channel]?.reason || 'NO_AUTHORIZED_EXECUTOR';
  return { channel, decision:'hold', state:'blocked', priority:0, confidence:1, topic_key:'', rationale:`BLOCKED_HARD_BOUNDARY: ${capabilityReason}`,
    scheduled_hour_local:9, content_brief:'', capability_state:'BLOCKED_HARD_BOUNDARY', capability_reason:capabilityReason,
    decision_source:'capability-truth', fallback_recommendation_id:null };
}
function instagramVisibleIdentityProven(proof:any) {
  const visual = proof?.instagram_visual || {};
  if(!miraFaceProofValid(visual,clean(proof?.media_type).toLowerCase()))return false;
  const refs = Array.isArray(visual?.evidence_refs) ? visual.evidence_refs.map(clean) : [];
  const mediaType = clean(proof?.media_type).toLowerCase();
  const dimensionsOk = ['reel','video'].includes(mediaType)
    ? Number(visual?.width) === 1080 && Number(visual?.height) === 1920
    : Number(visual?.width) === 1080 && Number(visual?.height) === 1350;
  return proof?.exact_final_media_proven === true
    && !!clean(proof?.final_media_sha256)
    && !!clean(proof?.media_url)
    && clean(proof?.mira_gate_result) === 'PASS'
    && visual?.verified === true
    && visual?.semantic_verified === true
    && visual?.mira_present === true
    && clean(visual?.identity_class) === 'mira_daily_life'
    && clean(visual?.evidence_method).toLowerCase() === 'vision'
    && refs.some((ref:string) => /^vision:/i.test(ref))
    && dimensionsOk;
}
function plannedDecision(channel:string, recs:any[], personalSource:any, instagramProof:any, excludedRecommendationIds:string[]=[]) {
  if (!executor_capabilities[channel]?.executable) return hardBoundary(channel);
  if (channel === 'linkedin_personal') {
    if (!personalSource) return hardBoundary(channel,excludedRecommendationIds.length ? 'NO_UNIQUE_VERIFIED_PERSONAL_SOURCE' : 'PERSONAL_TRUTH_SOURCE_UNVERIFIED');
    return { channel,decision:'publish',state:'decided',priority:Math.max(70,num(personalSource.priority)),confidence:1,topic_key:clean(personalSource.topic_key),
      rationale:'Verified personal truth source available.',scheduled_hour_local:11,content_brief:clean(personalSource.reason),capability_state:'READY',capability_reason:null,
      decision_source:'verified-personal-source',fallback_recommendation_id:personalSource.recommendation_id };
  }
  if (channel === 'instagram_company' && !instagramVisibleIdentityProven(instagramProof)) {
    return hardBoundary(channel,'EXACT_FINAL_MEDIA_PROOF_REQUIRED');
  }
  const rec = pickRecommendation(recs,channel,excludedRecommendationIds);
  if (!rec) return hardBoundary(channel,excludedRecommendationIds.length
    ? 'NO_UNIQUE_EVIDENCE_BOUND_RECOMMENDATION'
    : 'NO_EVIDENCE_BOUND_RECOMMENDATION');
  return { channel,decision:'publish',state:'decided',priority:Math.min(100,num(rec.priority)),confidence:Math.max(.55,Math.min(.9,num(rec.priority)/100)),topic_key:clean(rec.topic_key),
    rationale:`Evidence-bound decision via recommendation ${rec.recommendation_id}.`,scheduled_hour_local:channel==='blog'?12:channel==='instagram_company'?18:13,
    content_brief:clean(rec.reason),capability_state:'READY',capability_reason:null,decision_source:'deterministic-recommendation-policy',fallback_recommendation_id:rec.recommendation_id };
}
function recoverableUniquenessDenial(row:any){
  if(!row || clean(row.state)!=='blocked' || clean(row.delivery_ref)) return false;
  const evidence=row.delivery_evidence||{};
  const authority=evidence.publication_authority||{};
  return clean(evidence.error).startsWith('GLOBAL_POST_DUPLICATE_BLOCKED:')
    && evidence.global_uniqueness_gate==='blocked'
    && authority.issued===true && authority.consumed===false
    && evidence.provider_create_success!==true
    && evidence.provider_publication_ack_verified!==true
    && evidence.provider_truth_verified!==true
    && evidence.possible_provider_side_effect!==true;
}

// Recover a pre-provider duplicate even if the channel decision was normalized to "hold"
// while the authoritative daily publication obligation retained the actual denial.
// Fail closed on consumed capabilities, unknown authority or any possible provider send.
function recoverableObligationUniquenessDenial(row:any,obligation:any,consumedCapability:boolean){
  if(!row||clean(row.state)!=='blocked'||clean(row.delivery_ref)||consumedCapability)return false;
  if(!obligation||clean(obligation.status).toUpperCase()!=='BLOCKED'||clean(obligation.external_id))return false;
  const evidence=obligation.evidence||{},rowEvidence=row.delivery_evidence||{};
  const authority=evidence.publication_authority||{};
  if(!clean(obligation.last_error).startsWith('GLOBAL_POST_DUPLICATE_BLOCKED:')||
     evidence.global_uniqueness_gate!=='blocked'||
     authority.issued!==true||authority.consumed!==false)return false;
  for(const candidate of [evidence,rowEvidence]){
    if(candidate.provider_create_success===true||
       candidate.provider_publication_ack_verified===true||
       candidate.provider_truth_verified===true||
       candidate.possible_provider_side_effect===true||
       candidate.republish_forbidden===true)return false;
  }
  return true;
}

function shouldPreserveExisting(row:any, channel:string, personalSource:any, consumedCapabilityChannels:Set<string>,obligation:any=null) {
  if (!row) return false;
  if(['linkedin_personal','linkedin_company'].includes(channel)&&row.delivery_evidence?.linkedin_document_editorial_repair?.contract==='LINKEDIN-DOCUMENT-COPY-REPAIR-v1')return true;
  if(channel==='blog'&&row.state==='decided'&&row.delivery_evidence?.blog_quality_repair?.token)return true;
  // A consumed daily authority is not proof of a post, but it IS evidence of a
  // possibly attempted provider mutation. Never re-decide or resend until
  // provider-side reconciliation resolves that exact earlier attempt.
  if(consumedCapabilityChannels.has(channel) && !clean(row.delivery_ref)) return true;
  if(recoverableUniquenessDenial(row)) return false;
  if(recoverableObligationUniquenessDenial(row,obligation,consumedCapabilityChannels.has(channel))) return false;
  const evidence=row.delivery_evidence||{};
  const personalNoGapReopen = channel === 'linkedin_personal'
    && clean(row.state) === 'skipped'
    && !!personalSource
    && (clean(evidence.no_publish_reason) === 'NO_ELIGIBLE_CONTENT' || !!clean(evidence.invalid_candidate));
  if (personalNoGapReopen) return false;
  // A blocked personal first-person claim with no valid personal truth source must
  // NOT be re-decided on every loop. That infinite priority-100 retry starves
  // independently eligible company/blog priority-99 channels. The same personal
  // obligation remains BLOCKED, never a fake SKIP or provider-side effect.
  // A newly proven source reopens the exact same canonical claim automatically.
  // Reopen only when the very same canonical source eligibility gate accepts it.
  // This also covers verified AI-native founder/build events, not just older life/observation modes.
  const verifiedPersonalSource = !!personalSource && validPersonalSource(personalSource);
  if (channel === 'linkedin_personal'
      && clean(row.state) === 'blocked'
      && clean(evidence.error) === 'PERSONAL_SOURCE_UNVERIFIED'
      && !verifiedPersonalSource) return true;
  return COVERED_STATES.has(clean(row.state))
    || evidence.republish_forbidden === true
    || evidence.possible_provider_side_effect === true
    || (evidence.provider_create_success === true && !!clean(row.delivery_ref))
    || (evidence.provider_truth_verified === true && !!clean(row.delivery_ref));
}


Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ok:false,error:'POST_ONLY'},405);
  const url = Deno.env.get('SUPABASE_URL') || '', service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!url || !service) return json({ok:false,error:'CONFIG'},500);
  const db=createDirectDb();
  const expected = clean((await db.rpc('bg_geheim',{p_naam:'powerhouse_daily_scheduler_token'})).data);
  if (!expected || req.headers.get('x-powerhouse-token') !== expected) return json({ok:false,error:'UNAUTHORIZED'},401);
  let request:any = {}; try { request = await req.json(); } catch {}
  const runDate = clean(request.runDate) || localDate();
  // Targeted generation runs only after the canonical bootstrap has decided for
  // every channel. It must never rewrite other lanes' decisions or send posts.
  const channelScope = clean(request.channel);
  const allowedChannelScopes = new Set(['linkedin_personal','linkedin_company','instagram_company','blog']);
  if(channelScope && !allowedChannelScopes.has(channelScope)) return json({ok:false,error:'UNKNOWN_CHANNEL_SCOPE'},400);
  const recoverPersonal = request.recoverPersonalSource === true;
  if (recoverPersonal && (channelScope !== 'linkedin_personal' || runDate !== localDate()))
    return json({ok:false,error:'INVALID_PERSONAL_RECOVERY_SCOPE'},400);
  let blogQualityReview:any=null;
  try{blogQualityReview=normalizeBlogQualityReview(request.qualityReview,runDate,channelScope);}catch{return json({ok:false,error:'BLOG_QUALITY_REVIEW_INVALID'},400);}
  let stage = 'materialize-source-backed-candidates';
  let blogRepairClaim:any=null;
  let blogRepair:any=null;
  let linkedinDocumentRepair:any=null;
  let selectedGeneration: {channel:string; evidence:any}|null = null;
  try {
    // The unscoped bootstrap alone owns materialization; scoped workers share
    // its persisted Brain decisions instead of racing on global state.
    if(recoverPersonal){
      const source=await db.rpc('powerhouse_materialize_source_backed_channel_candidates_v2',
        {p_date:runDate,p_channel:'linkedin_personal'});
      if(source.error || !source.data?.linkedin_personal_verified_external_source_recommendation_id)
        return json({ok:false,error:'PERSONAL_RECOVERY_SOURCE_UNAVAILABLE'},409);
    }
    if(!channelScope){
      const sourceBackedMaterialization=await db.rpc('powerhouse_materialize_source_backed_channel_candidates_v2',{p_date:runDate});
      if(sourceBackedMaterialization.error) throw new Error('SOURCE_BACKED_CHANNEL_MATERIALIZATION_FAILED:'+sourceBackedMaterialization.error.message);
      // Existing canonical writer, same recommendation table, no new scheduler or RPC.
      try{
        const {data:sources,error:sourceError}=await db.from('powerhouse_content_recommendations')
          .select('recommendation_id,run_date,target_channel,status,priority,evidence')
          .eq('run_date',runDate).eq('target_channel','linkedin_personal')
          .order('priority',{ascending:false}).limit(10);
        if(sourceError)throw new Error('PERSONAL_RESERVE_BASE_READ_FAILED');
        const verified=(sources||[]).find(validPersonalSource);
        const recentTypesForReserve=new Set<string>();
        {
          const recentDates=Array.from({length:30},(_,i)=>
            new Date(Date.parse(runDate+'T12:00:00Z')-(i+1)*86400000).toISOString().slice(0,10));
          const {data:rr}=await db.from('content_publication_obligations').select('evidence')
            .eq('tenant_id','canonical').eq('channel','linkedin_personal').in('publication_date',recentDates)
            .in('status',['PUBLISHED','LIVE_PROVEN']);
          for(const r of rr||[]){
          for(const eventType of personalSourceEventTypes(r))recentTypesForReserve.add(eventType);
        }
        }
        for(const alternative of buildVerifiedFounderReserve(verified,runDate,recentTypesForReserve)){
          const {error}=await db.from('powerhouse_content_recommendations')
            .upsert(alternative,{onConflict:'dedupe_key',ignoreDuplicates:true});
          if(error)throw new Error('PERSONAL_RESERVE_WRITE_FAILED:'+error.message);
        }
      }catch(error){
        // Other independently approved channel lanes must remain operational.
        console.error('PERSONAL_RESERVE_RECOVERY_DEGRADED',
          clean((error as Error)?.message||error).slice(0,120));
      }
    }
    if(!channelScope){
      // English expertise series, Tuesday and Friday. The Dutch source stays the reserve.
      try{
        const english=buildEnglishExpertiseRecommendation(runDate);
        if(english){
          const {error}=await db.from('powerhouse_content_recommendations')
            .upsert(english,{onConflict:'dedupe_key',ignoreDuplicates:true});
          if(error)throw new Error('ENGLISH_EXPERTISE_WRITE_FAILED:'+error.message);
        }
      }catch(error){console.error('ENGLISH_EXPERTISE_DEGRADED',clean((error as Error)?.message||error).slice(0,160));}
    }
    stage = 'load-context';
    const [runResult,recResult,rulesResult,governanceResult,existingResult,obligationsResult,mediaProofResult,capabilitiesResult] = await Promise.all([
      db.from('powerhouse_daily_runs').select('run_date').eq('run_date',runDate).maybeSingle(),
      db.from('powerhouse_content_recommendations').select('recommendation_id,run_date,topic_key,target_channel,recommendation_type,priority,reason,evidence,status').eq('run_date',runDate).order('priority',{ascending:false}).limit(50),
      db.from('bg_schrijfregels').select('regel_id,onderwerp,regel,vertrouwen,status').eq('status','actief').order('vertrouwen',{ascending:false}).order('bijgewerkt_op',{ascending:false}).limit(30),
      db.from('brain_ai_governance_registry').select('model_id,provider,approved,lifecycle_status').eq('tenant_id','canonical').eq('use_case_id','supabase-bg-native-content-generate-v4').maybeSingle(),
      db.from('powerhouse_channel_decisions').select(recoverPersonal
        ? 'channel,decision,state,priority,delivery_ref,delivery_evidence,xmin'
        : 'channel,decision,state,priority,delivery_ref,delivery_evidence').eq('run_date',runDate),
      db.from('content_publication_obligations').select('channel,evidence,status,last_error,external_id').eq('tenant_id','canonical').eq('publication_date',runDate),
      (!channelScope || channelScope==='instagram_company')
        ? db.from('powerhouse_media_proof_evidence_v1').select('exact_media_retrievable,exact_media_sha256,identity_gate_result,media_url,proof_lineage,fingerprint').eq('publication_date',runDate).eq('channel','instagram').order('updated_at',{ascending:false}).limit(1).maybeSingle()
        : Promise.resolve({data:null,error:null}),
      (!channelScope || channelScope.startsWith('linkedin_'))
        ? db.from('powerhouse_social_publish_capabilities_v1')
            .select('channel,consumed_at,revoked_at').eq('run_date',runDate)
            .in('channel',['linkedin_personal','linkedin_company'])
        : Promise.resolve({data:[],error:null}),
    ]);
    // An unavailable Instagram selector cannot interrupt non-Instagram lanes.
    const winnerResult = (!channelScope || channelScope==='instagram_company')
      ? await db.from('powerhouse_instagram_daily_winners_v1').select('recommendation_id,score_version,selected_format').eq('run_date',runDate).maybeSingle()
      : {data:null,error:null};
    if (winnerResult.error) throw new Error('INSTAGRAM_DAILY_WINNER_READ_FAILED');
    const instagramWinner = winnerResult.data || null;
    const run = runResult.data, recs = (recResult.data || []).map(normalizeRecommendationEvidence), rules = rulesResult.data || [], gov = governanceResult.data;
    if(capabilitiesResult.error) throw new Error('SOCIAL_PUBLICATION_AUTHORITY_RECONCILIATION_READ_FAILED');
    const consumedCapabilityChannels=new Set<string>((capabilitiesResult.data||[])
      .filter((c:any)=>!!c.consumed_at&&!c.revoked_at).map((c:any)=>clean(c.channel)));
    const existing = existingResult.data || [], obligations = obligationsResult.data || [], mediaProof = mediaProofResult.data || null;
    if (!run) throw new Error('DAILY_RUN_MISSING');
    if (!channelScope || channelScope==='blog') {
      const [{data:blogHistory,error:topicHistoryError},{data:blogArticles,error:articleHistoryError}]=await Promise.all([
        db.from('powerhouse_channel_decisions').select('run_date,topic_key')
          .eq('channel','blog').eq('decision','publish').in('run_date',blogHistoryDates(runDate)),
        db.from('powerhouse_content_artifacts').select('run_date,generation_evidence')
          .eq('channel','blog').in('run_date',blogHistoryDates(runDate)),
      ]);
      const blogHistoryError=topicHistoryError||articleHistoryError;
      // Unknown history holds the blog lane only; a repeat costs more than a missed day.
      if (blogHistoryError) console.warn('BLOG_TOPIC_HISTORY_UNAVAILABLE',clean(blogHistoryError.message).slice(0,120));
      recs.splice(0,recs.length,...(blogHistoryError?recs.map((rec:any)=>({...rec,blog_topic_recent:true}))
        :markCoveredBlogKeywords(markRepeatedBlogTopics(recs,blogHistory||[]),blogArticles||[])));
    }
    if (!gov || gov.approved !== true || gov.lifecycle_status !== 'ACTIVE' || gov.provider !== 'OpenAI') throw new Error('AI_GOVERNANCE_UNAVAILABLE');
    const apiKey = clean((await db.rpc('bg_geheim',{p_naam:'OPENAI_API_KEY'})).data);


    // A pre-provider semantic-duplicate rejection must rotate to a DIFFERENT,
    // independently verified personal source. Retrying the same source in a new
    // paraphrase loops forever and can never satisfy global story uniqueness.
    const recentPersonalTypes=new Set<string>();
    if(!channelScope||channelScope==='linkedin_personal'){
      // Use the existing bounded IN adapter. Its gte method intentionally
      // permits only measurement observed_at timestamps, not publication dates.
      const recentDates=Array.from({length:30},(_,i)=>
        new Date(Date.parse(runDate+'T12:00:00Z')-(i+1)*86400000).toISOString().slice(0,10));
      const {data:recentRows}=await db.from('content_publication_obligations').select('publication_date,evidence,status')
        .eq('tenant_id','canonical').eq('channel','linkedin_personal').in('publication_date',recentDates)
        .in('status',['PUBLISHED','LIVE_PROVEN']);
      for(const r of recentRows||[]){
        for(const eventType of personalSourceEventTypes(r))recentPersonalTypes.add(eventType);
      }
    }
    const priorPersonal = existing.find((row:any)=>clean(row.channel)==='linkedin_personal') || null;
    const priorPersonalObligation=obligations.find((row:any)=>clean(row.channel)==='linkedin_personal')||null;
    const personalDuplicateRecovery = recoverableUniquenessDenial(priorPersonal)
      || recoverableObligationUniquenessDenial(priorPersonal,priorPersonalObligation,consumedCapabilityChannels.has('linkedin_personal'));
    const personalRejectedSourceIds = [...new Set([
          ...(Array.isArray(priorPersonal?.delivery_evidence?.rejected_recommendation_ids)
            ? priorPersonal.delivery_evidence.rejected_recommendation_ids : []),
          ...(personalDuplicateRecovery ? [priorPersonal?.delivery_evidence?.personal_source_recommendation_id,
            priorPersonal?.delivery_evidence?.fallback_recommendation_id,
            priorPersonalObligation?.evidence?.personal_source_recommendation_id,
            priorPersonalObligation?.evidence?.fallback_recommendation_id] : []),
          ...(Array.isArray(priorPersonalObligation?.evidence?.rejected_recommendation_ids)
            ? priorPersonalObligation.evidence.rejected_recommendation_ids : []),
        ].map(clean).filter(Boolean))];
    // Rotation by story family: a source whose event types were already used for a
    // personal story in the last 7 days is the same story, so prefer a fresh one.
    // A stale event family is never an acceptable fallback. Retrying it under
    // another recommendation ID creates the same story and repeated denials.
    // No independently fresh source: leave the original claim blocked and let
    // other channels proceed. The provider uniqueness gate remains mandatory.
    const personalDocumentRepairSource=priorPersonal?.delivery_evidence?.linkedin_document_editorial_repair?.contract==='LINKEDIN-DOCUMENT-COPY-REPAIR-v1'
      ?clean(priorPersonal.delivery_evidence.linkedin_document_editorial_repair.source_id):'';
    const eligiblePersonal = recs.filter(validPersonalSource).filter((source:any)=>
      !personalRejectedSourceIds.includes(clean(source.recommendation_id)))
      .filter((source:any)=>!personalDocumentRepairSource||clean(source.recommendation_id)===personalDocumentRepairSource);
    let personalSource = eligiblePersonal.find((s:any)=>!isStalePersonalSource(s,recentPersonalTypes))
      || null;
    const instagramObligation = obligations.find((o:any) => o.channel === 'instagram') || null;
    const instagramProof = {
      ...(instagramObligation?.evidence || {}),
      exact_final_media_proven: mediaProof?.exact_media_retrievable === true && !!clean(mediaProof?.exact_media_sha256) && mediaProof?.identity_gate_result === 'PASS',
      final_media_sha256: clean(mediaProof?.exact_media_sha256) || clean(instagramObligation?.evidence?.final_media_sha256),
      media_url: clean(mediaProof?.media_url) || clean(instagramObligation?.evidence?.media_url),
      mira_gate_result: clean(mediaProof?.identity_gate_result) || clean(instagramObligation?.evidence?.mira_gate_result),
      media_provider: clean(mediaProof?.proof_lineage?.media_source) || clean(instagramObligation?.evidence?.media_provider),
      media_type: clean(mediaProof?.proof_lineage?.media_type) || clean(instagramObligation?.evidence?.media_type),
      instagram_visual: mediaProof?.proof_lineage?.instagram_visual || instagramObligation?.evidence?.instagram_visual || instagramObligation?.evidence?.instagram_media_proof?.instagram_visual || null,
      proof_fingerprint: mediaProof?.fingerprint || null,
      mira_source_hash: clean(instagramObligation?.evidence?.instagram_media_proof?.mira_source_hash || instagramObligation?.evidence?.mira_source_hash),
      mira_winner_recommendation_id: clean(instagramObligation?.evidence?.instagram_media_proof?.mira_winner_recommendation_id || instagramObligation?.evidence?.mira_winner_recommendation_id),
      mira_source_led: instagramObligation?.evidence?.instagram_media_proof?.mira_source_led===true,
      mira_entrepreneur_scene: clean(instagramObligation?.evidence?.instagram_media_proof?.mira_entrepreneur_scene),
      mira_business_problem_id: clean(instagramObligation?.evidence?.instagram_media_proof?.mira_business_problem_id),
    };
    const existingByChannel = new Map(existing.map((r:any) => [r.channel,r]));

    stage = 'reconcile-decisions';
    if (recoverPersonal && (!personalSource || !isVerifiedPersonalExternalSourcePerspective(personalSource.evidence)
        || priorPersonal?.state!=='blocked' || priorPersonal?.decision!=='hold' || priorPersonal?.delivery_ref
        || priorPersonal?.delivery_evidence?.capability_reason!=='PERSONAL_TRUTH_SOURCE_UNVERIFIED'
        || priorPersonalObligation?.status!=='PLANNED' || priorPersonalObligation?.external_id
        || consumedCapabilityChannels.has('linkedin_personal')))
      return json({ok:false,error:'PERSONAL_HOLD_CHANGED'},409);
    if(recoverPersonal){
      const channel='linkedin_personal';
      const previous=priorPersonal;
      if(shouldPreserveExisting(previous,channel,personalSource,consumedCapabilityChannels,priorPersonalObligation))
        return json({ok:false,error:'PERSONAL_PRESERVE_EXISTING'},409);
      const decision:any=plannedDecision(channel,[personalSource],personalSource,instagramProof);
      if(decision.decision!=='publish'||decision.state!=='decided')
        return json({ok:false,error:'PERSONAL_RECOVERY_NOT_READY'},409);
      const decisionRow={
        decision:decision.decision,state:decision.state,priority:decision.priority,
        confidence:decision.confidence,topic_key:decision.topic_key,rationale:decision.rationale,
        scheduled_for:amsterdamScheduledFor(runDate,Number(decision.scheduled_hour_local)),
        delivery_evidence:{...previous.delivery_evidence,content_brief:decision.content_brief,
          decision_engine:VERSION,decision_source:decision.decision_source,executor_capabilities,
          capability_state:decision.capability_state,capability_reason:decision.capability_reason,
          fallback_recommendation_id:decision.fallback_recommendation_id,
          personal_source_recommendation_id:personalSource.recommendation_id,
          personal_truth_verified:personalSource.evidence?.personal_truth_verified===true},
        source_recommendation_ids:[personalSource.recommendation_id],updated_at:new Date().toISOString()
      };
        // Compare the tuple version from the same read as the reviewed evidence.
        // Any concurrent change, including an evidence-only update, invalidates the claim.
        const version=String(previous.xmin??'');
        if(!/^[1-9][0-9]{0,9}$/.test(version))return json({ok:false,error:'PERSONAL_VERSION_MISSING'},409);
        const claim=await db.from('powerhouse_channel_decisions').update(decisionRow)
          .eq('run_date',runDate).eq('channel','linkedin_personal').eq('state','blocked')
          .eq('decision','hold').eq('delivery_ref',null)
          .eq('xmin',version).select('channel');
        if(claim.error)return json({ok:false,error:'PERSONAL_CLAIM_WRITE_ERROR'},500);
        if(claim.error||claim.data?.length!==1)return json({ok:false,error:'PERSONAL_RECOVERY_CONFLICT'},409);
        return json({ok:true,runDate,personal_source_ready:true,generated:false,reason:'PERSONAL_PLANNING_COMPLETE'});
      }
    for (const channel of (channelScope ? [] : CHANNELS)) {
      const previous:any = existingByChannel.get(channel);
      const currentObligation=obligations.find((item:any)=>clean(item.channel)===(channel==='instagram_company'?'instagram':channel))||null;
      // Only an exact pre-provider 422 can reopen this original company claim.
      // A different, fresh, source-backed recommendation must already exist;
      // known rejected sources cannot be replayed in different wording.
      const companyRegeneration=channel==='linkedin_company'
        ?planRejectedCompanyRegeneration({decision:previous,obligation:currentObligation,
          recommendations:recs.filter((r:any)=>recommendationEligible(r,'linkedin_company')),
          consumedCapability:consumedCapabilityChannels.has(channel),now:new Date().toISOString()})
        :null;
      if (!companyRegeneration?.eligible && shouldPreserveExisting(previous,channel,personalSource,consumedCapabilityChannels,currentObligation)) continue;
      const recoverableDuplicate=Boolean(companyRegeneration?.eligible)||recoverableUniquenessDenial(previous)
        || recoverableObligationUniquenessDenial(previous,currentObligation,consumedCapabilityChannels.has(channel));
      const priorRejected=Array.isArray(previous?.delivery_evidence?.rejected_recommendation_ids)
        ? previous.delivery_evidence.rejected_recommendation_ids.map(clean).filter(Boolean) : [];
      const obligationRejected=Array.isArray(currentObligation?.evidence?.rejected_recommendation_ids)
        ? currentObligation.evidence.rejected_recommendation_ids.map(clean).filter(Boolean) : [];
      const rejectedRecommendationIds=recoverableDuplicate
        ? [...new Set([...priorRejected,...obligationRejected,
            clean(previous?.delivery_evidence?.fallback_recommendation_id),
            clean(previous?.delivery_evidence?.personal_source_recommendation_id),
            clean(currentObligation?.evidence?.personal_source_recommendation_id),
            clean(currentObligation?.evidence?.fallback_recommendation_id)].filter(Boolean))]
        : channel==='linkedin_personal' ? [...new Set([...priorRejected,...obligationRejected])] : [];
      const regenerationCandidates=companyRegeneration?.eligible
        ?recs.filter((r:any)=>clean(r.recommendation_id)===companyRegeneration.selectedAlternativeRecommendationId)
        :recs;
      const decision:any = plannedDecision(channel,regenerationCandidates,personalSource,instagramProof,
        channel==='linkedin_company'||channel==='linkedin_personal'?rejectedRecommendationIds:[]);
      const personalNoGapReopen = channel === 'linkedin_personal' && clean(previous?.state) === 'skipped' && !!personalSource
        && (clean(previous?.delivery_evidence?.no_publish_reason) === 'NO_ELIGIBLE_CONTENT' || !!clean(previous?.delivery_evidence?.invalid_candidate));
      const stale = personalNoGapReopen || recoverableDuplicate || previous?.delivery_evidence?.stale_delivery_ref === true || clean(previous?.delivery_evidence?.error) === 'PROVIDER_RECORD_MISSING';
      const hour = String(decision.scheduled_hour_local).padStart(2,'0');
      const evidence = { ...(stale?{}:(previous?.delivery_evidence||{})), content_brief:decision.content_brief,decision_engine:VERSION,decision_source:decision.decision_source,
        capability_state:decision.capability_state,capability_reason:decision.capability_reason,executor_capabilities,
        fallback_recommendation_id:channel==='instagram_company'?(instagramWinner?.recommendation_id||decision.fallback_recommendation_id):decision.fallback_recommendation_id,
        daily_winner_recommendation_id:channel==='instagram_company'?instagramWinner?.recommendation_id||null:null,
        daily_winner_score_version:channel==='instagram_company'?instagramWinner?.score_version||null:null,
        daily_winner_format:channel==='instagram_company'?instagramWinner?.selected_format||null:null,
        personal_source_recommendation_id:channel==='linkedin_personal'?personalSource?.recommendation_id||null:null,
        rejected_recommendation_ids:channel==='linkedin_company'||channel==='linkedin_personal' ? rejectedRecommendationIds : [],
        personal_truth_verified:channel==='linkedin_personal'?personalSource?.evidence?.personal_truth_verified===true:null,
        stale_delivery_ref:false,recovery_from_provider_missing:stale,
        company_blocked_regeneration:companyRegeneration?.eligible ? {
          contract:companyRegeneration.contract,
          rejection_code:companyRegeneration.failureCode,
          rejected_recommendation_ids:rejectedRecommendationIds,
          selected_alternative_recommendation_id:companyRegeneration.selectedAlternativeRecommendationId,
          editor_reapproval_required:true,provider_publication_proven:false
        }:null };
      const {error} = await db.from('powerhouse_channel_decisions').upsert({ run_date:runDate,channel,decision:decision.decision,state:decision.state,priority:decision.priority,
        confidence:decision.confidence,topic_key:decision.topic_key,rationale:decision.rationale,scheduled_for:amsterdamScheduledFor(runDate,Number(hour)),delivery_ref:stale?null:previous?.delivery_ref||null,
        delivery_evidence:evidence,source_recommendation_ids:recs.map((r:any)=>r.recommendation_id),updated_at:new Date().toISOString() });
      if (error) throw new Error(`DECISION_WRITE:${channel}`);
    }

    // Correct a rejected unsent blog through this owner, before selecting work.
    // Other channel invocations never reset or regenerate the blog lane.
    if(!channelScope||channelScope==='blog'){
      stage='repair-rejected-blog';
      const repair=await reopenRejectedBlog(db,runDate,blogReaderReadyViolations,blogQualityReview);
      blogRepair=repair;
      blogRepairClaim=repair.claim||null;
    }
    stage = 'select-pending';
    const pendingQuery=db.from('powerhouse_channel_decisions')
      .select('channel,priority,rationale,delivery_evidence')
      .eq('run_date',runDate)
      .eq('decision','publish')
      .eq('state','decided')
      .order('priority',{ascending:false})
      .order('channel',{ascending:true})
      .limit(12);
    const {data:pendingRowsSnapshot,error:pendingError}=await (
      channelScope ? pendingQuery.eq('channel',channelScope) : pendingQuery
    );
    if (pendingError) {
      console.error('PENDING_READ_FAILED', pendingError.code, pendingError.message, pendingError.details);
      throw new Error(`PENDING_READ_FAILED:${pendingError.code || 'UNKNOWN'}`);
    }
    // A prior document claim belongs only to its claiming invocation; it must
    // never be picked by a second tick as ordinary unclaimed generation work.
    const pendingRows=includeOwnedBlogRepair(pendingRowsSnapshot,blogRepair)
      .filter((row:any)=>!row.delivery_evidence?.linkedin_document_editorial_repair);
    let pending = selectNextContentChannel(pendingRows, Date.now());
    if(!pending){
      for(const channel of ['linkedin_personal','linkedin_company'].filter(channel=>!channelScope||channelScope===channel)){
        const repair=await claimLinkedInDocumentCopyRepair(directSql,runDate,channel,{digest,
          verifySource:(source:any)=>channel==='linkedin_personal'
            ?clean(source.recommendation_id)===clean(personalSource?.recommendation_id)&&validPersonalSource(source)
            :recs.some((candidate:any)=>clean(candidate.recommendation_id)===clean(source.recommendation_id))&&recommendationEligible(source,channel)});
        if(repair.claimed){linkedinDocumentRepair=repair;pending=repair.row;break;}
      }
    }
    if (!pending) return json({ok:true,runDate,generated:false,reason:Array.isArray(pendingRows) && pendingRows.length ? 'ALL_PENDING_CHANNELS_IN_BOUNDED_COOLDOWN' : 'NO_PENDING_ARTIFACT',cooldown_channels:Array.isArray(pendingRows)?pendingRows.map((row:any)=>clean(row.channel)):[],executor_capabilities,personal_source_ready:!!personalSource});
    selectedGeneration = {channel:clean(pending.channel),evidence:pending.delivery_evidence||{}};
    if (pending.channel === 'linkedin_personal') {
      // The planner can rotate sources before a scoped generation invocation.
      // Bind ALL generation, editorial and identity evidence to its exact pin.
      const pinnedId=clean(pending.delivery_evidence?.personal_source_recommendation_id);
      const fallbackId=clean(pending.delivery_evidence?.fallback_recommendation_id);
      const rejected=Array.isArray(pending.delivery_evidence?.rejected_recommendation_ids)
        ? pending.delivery_evidence.rejected_recommendation_ids.map(clean) : [];
      if(!pinnedId||pinnedId!==fallbackId||rejected.includes(pinnedId))
        throw new Error('PERSONAL_PENDING_SOURCE_PIN_INVALID');
      personalSource=eligiblePersonal.find((source:any)=>
        clean(source.recommendation_id)===pinnedId
        && (source.run_date instanceof Date?source.run_date.toISOString().slice(0,10):clean(source.run_date))===runDate
        && !isStalePersonalSource(source,recentPersonalTypes))||null;
      if(!personalSource)throw new Error('PERSONAL_PENDING_SOURCE_UNAVAILABLE');
    }
    if (pending.channel === 'instagram_company' && !instagramVisibleIdentityProven(instagramProof)) throw new Error('MIRA_VISIBLE_IDENTITY_PROOF_REQUIRED');

    const requiredRecommendationId = pending.channel==='instagram_company'
      ? clean(instagramWinner?.recommendation_id)
      : clean(pending.channel==='blog'&&blogRepairClaim?blogRepairClaim.recommendation_id:pending.delivery_evidence?.fallback_recommendation_id);
    const pinnedRecommendation = requiredRecommendationId
      ? recs.find((r:any)=>{
          if(clean(r.recommendation_id)!==requiredRecommendationId) return false;
          if(pending.channel==='instagram_company'){
            return !!instagramWinner
              && clean(instagramWinner.recommendation_id)===requiredRecommendationId
              && r?.evidence?.daily_winner===true
              && ['suggested','accepted'].includes(clean(r?.status));
          }
          return recommendationEligible(r,pending.channel);
        }) || null
      : pickRecommendation(recs,pending.channel);
    if(pending.channel==='blog'&&blogRepairClaim&&!pinnedRecommendation)throw new Error('BLOG_REPAIR_PINNED_SOURCE_UNAVAILABLE');
    const recommendation = pending.channel==='linkedin_personal' ? personalSource : pinnedRecommendation || (['linkedin_company','blog'].includes(pending.channel)
      ? pickRecommendation(recs,pending.channel,requiredRecommendationId?[requiredRecommendationId,
        ...(Array.isArray(pending.delivery_evidence?.rejected_recommendation_ids)?pending.delivery_evidence.rejected_recommendation_ids:[])]:[]):null);
    if(linkedinDocumentRepair){
      const exactSource=pending.channel==='linkedin_personal'?personalSource:recommendation;
      const revision=exactSource?await digest(JSON.stringify({id:clean(exactSource.recommendation_id),reason:exactSource.reason||null,evidence:exactSource.evidence||null})):null;
      if(clean(exactSource?.recommendation_id)!==linkedinDocumentRepair.claim.source_id||revision!==linkedinDocumentRepair.claim.source_revision)
        throw new Error('LINKEDIN_DOCUMENT_COPY_REPAIR_SOURCE_DRIFT');
    }
    const sourceFreshnessFallback = !!requiredRecommendationId && !pinnedRecommendation && !!recommendation;
    if(sourceFreshnessFallback)console.warn('HISTORICAL_SOURCE_FALLBACK',pending.channel);
    if (pending.channel==='instagram_company' && (!instagramWinner || !recommendation)) throw new Error('INSTAGRAM_DAILY_WINNER_LINEAGE_REQUIRED');
    let resolvedMira:any=null;
    if(pending.channel==='instagram_company'){
      const [{data:lineage,error:lineageError},{data:job,error:jobError}]=await Promise.all([
        db.from('powerhouse_mira_problem_lineage_v1').select('run_date,winner_recommendation_id,state,source_evidence').eq('run_date',runDate).maybeSingle(),
        db.from('powerhouse_instagram_media_jobs_v1').select('status,asset_manifest,proof_manifest,republish_forbidden,replacement_of_external_id').eq('tenant_id','canonical').eq('publication_date',runDate).eq('channel','instagram').maybeSingle()
      ]);
      if(lineageError||jobError)throw new Error('MIRA_WINNER_LINEAGE_READ_FAILED');
      resolvedMira=resolveMiraFrozenWinner(runDate,{winner:instagramWinner,lineage,recommendation,job});
      if(!resolvedMira.ok)throw new Error(resolvedMira.code);
      if(clean(instagramProof?.mira_source_hash)!==clean(resolvedMira.source_hash)
        ||clean(instagramProof?.mira_winner_recommendation_id)!==clean(resolvedMira.winner_recommendation_id))
        throw new Error('MIRA_FROZEN_SOURCE_MEDIA_PROOF_REQUIRED');
    }
    // Reuse the ORIGINAL personal channel's published history for style-veto and
    // bounded automatic rewriting. Historical prose is NOT a source of new life facts.
    let recentPersonalPosts:string[]=[];
    if(pending.channel==='linkedin_personal'){
      const [{data:publishedHistory,error:historyError},{data:publishedDecisions,error:decisionError}]=await Promise.all([
        db.from('powerhouse_content_artifacts')
          .select('run_date,body,status').eq('channel','linkedin_personal')
          .in('status',['published','content_ready'])
          .order('run_date',{ascending:false}).limit(30),
        db.from('powerhouse_channel_decisions')
          .select('run_date,state,delivery_ref').eq('channel','linkedin_personal')
          .eq('state','published').order('run_date',{ascending:false}).limit(30)
      ]);
      if(historyError||decisionError)
        throw new Error('PERSONAL_EDITORIAL_HISTORY_UNAVAILABLE:'+(historyError||decisionError)?.message);
      const actualPublishedDates=new Set((publishedDecisions||[])
        .filter((d:any)=>/^urn:li:(?:share|ugcPost):[0-9]+$/i.test(clean(d.delivery_ref)))
        .map((d:any)=>d.run_date instanceof Date?d.run_date.toISOString().slice(0,10):clean(d.run_date)));
      const current=Date.parse(runDate+'T00:00:00Z');
      recentPersonalPosts=(publishedHistory||[])
        .filter((p:any)=>{
          const days=(current-Date.parse(clean(p.run_date)+'T00:00:00Z'))/86400000;
          return days>=0&&days<=45
            &&(p.status==='published'||actualPublishedDates.has(clean(p.run_date)));
        }).map((p:any)=>clean(p.body)).filter(Boolean);
    }
    let recentCompanyPosts:string[]=[];
    if(pending.channel==='linkedin_company'){
      const {data:publishedHistory,error:historyError}=await db.from('powerhouse_content_artifacts')
        .select('run_date,body').eq('channel','linkedin_company').eq('status','published')
        .order('run_date',{ascending:false}).limit(28);
      if(historyError)throw new Error('COMPANY_EDITORIAL_HISTORY_UNAVAILABLE:'+historyError.message);
      const current=Date.parse(runDate+'T00:00:00Z');
      recentCompanyPosts=(publishedHistory||[])
        .filter((p:any)=>{const days=(current-Date.parse(clean(p.run_date)+'T00:00:00Z'))/86400000;return days>=1&&days<=21;})
        .map((p:any)=>clean(p.body)).filter(Boolean);
    }
    let companyTrackingUrl:string|null=null;
    if (pending.channel==='linkedin_company') {
      const key=`li-company-${runDate.replaceAll('-','')}`;
      companyTrackingUrl=`https://www.bedrijfsgeheugen.nl/g/${key}`;
      const {error:linkError}=await db.from('bg_campaign_links').upsert({
        key,destination:'https://www.bedrijfsgeheugen.nl/frisse-blik',campaign_key:`powerhouse-${runDate}-linkedin-company`,
        status:'active',updated_at:new Date().toISOString()
      },{onConflict:'key'});
      if(linkError) throw new Error('COMPANY_TRACKING_LINK_WRITE_FAILED');
    }
    const commercialFeedback=await loadContentFeedback(db,{channel:pending.channel,tenantId:['linkedin_company','instagram_company'].includes(pending.channel)?'bedrijfsgeheugen':'canonical',now:new Date()});
    let verifiedBrandLearnings:any[]=[];
    if (['linkedin_company','blog'].includes(pending.channel)) {
      // Source-of-truth is the existing social learning store. Unknown/missing metrics
      // must NOT be promoted to winning creative patterns or shared across tenants.
      const {data:pastLearnings,error:learningError}=await db.from('social_learnings')
        .select('tenant_id,learning_id,component_scope,status,fingerprint,claim,effect_metric,effect_size,sample_size,confidence,last_validated_at,expires_or_review_at,evidence_refs')
        .eq('tenant_id','bedrijfsgeheugen').eq('status','PROVEN')
        .order('last_validated_at',{ascending:false}).limit(30);
      if (learningError) {
        console.warn('BRAND_LEARNING_READ_UNAVAILABLE',clean(learningError.message).slice(0,120));
      } else {
        verifiedBrandLearnings=selectVerifiedBrandLearnings(pastLearnings||[],{now:new Date(),max:3});
      }
    }
    // Data science model output: which post feature to test next. EXPLORE means the
    // backtest does not beat the channel baseline yet, so it is a test, never a proven rule.
    let postPerformanceModel:any=null;
    if(['linkedin_company','instagram_company'].includes(pending.channel)){
      const {data:nextTests,error:modelError}=await db.from('powerhouse_post_model_next_test_v1')
        .select('channel_kind,feature,value,posts,lift_pct,score,mode')
        .eq('channel_kind',pending.channel==='instagram_company'?'instagram':'linkedin_company')
        .order('score',{ascending:false}).limit(3);
      if(modelError) console.warn('POST_MODEL_READ_UNAVAILABLE',clean(modelError.message).slice(0,120));
      else if(nextTests?.length) postPerformanceModel={mode:nextTests[0].mode,instruction:'Apply at most one of these as this post variation, only when it fits the source facts and active rules. Never mention the model.',tests:nextTests};
    }
    // Next-day creative decisions consume fresh, comparable OWNED brand provider metrics only.
    // Lack of permission/snapshots is an explicit evidence gap, never an invented winner.
    let measuredNextPostTest:any={state:'NOT_APPLICABLE',mode:'READ_ONLY_DECISION_CONTEXT'};
    if(['linkedin_company','instagram_company'].includes(pending.channel)){
      try{
        let postQuery=db.from('social_posts')
          .select('tenant_id,post_id,external_post_id,platform,channel_kind,published_at')
          .eq('tenant_id','bedrijfsgeheugen')
          .eq('platform',pending.channel==='instagram_company'?'instagram':'linkedin');
        postQuery=pending.channel==='instagram_company'
          ?postQuery.in('channel_kind',['instagram_business','instagram_company'])
          :postQuery.eq('channel_kind','linkedin_company');
        const {data:brandPosts,error:postError}=await postQuery
          .not('published_at','is',null)
          .order('published_at',{ascending:false}).limit(24);
        if(postError)throw new Error('MEASURED_BRAND_POST_READ:'+postError.message);
        const postIds=(brandPosts||[]).map((p:any)=>clean(p.post_id)).filter(Boolean);
        let sourceSnapshots:any[]=[];
        if(postIds.length){
          const {data, error:snapshotError}=await db.from('social_metric_snapshots')
            .select('tenant_id,post_id,source,source_event_id,data_quality,observed_at,metrics')
            .eq('tenant_id','bedrijfsgeheugen').in('post_id',postIds)
            .gte('observed_at',new Date(Date.now()-72*3600000).toISOString())
            .order('observed_at',{ascending:false}).limit(100);
          if(snapshotError)throw new Error('MEASURED_BRAND_SNAPSHOT_READ:'+snapshotError.message);
          sourceSnapshots=data||[];
        }
        measuredNextPostTest=selectMeasuredNextPostTest({posts:brandPosts||[],snapshots:sourceSnapshots,now:new Date(),channel:pending.channel});
      }catch(error){
        measuredNextPostTest={state:'SOURCE_UNAVAILABLE',mode:'READ_ONLY_DECISION_CONTEXT',
          error_class:'COMPANY_PROVIDER_EVIDENCE_READ_FAILED',
          decision:'KEEP_CANONICAL_EDITORIAL_DEFAULT'};
        console.warn('MEASURED_BRAND_TEST_READ_UNAVAILABLE',clean((error as Error)?.message).slice(0,140));
      }
    }
    const artifactTool = { name:'content_artifact',description:'Definitieve kanaaleigen content',input_schema:{type:'object',additionalProperties:false,properties:{title:{type:'string'},body:{type:'string'},cta:{type:'string'},hook_type:{type:'string'},focus_keyword:{type:'string'},meta_description:{type:'string'}},required:['title','body','cta','hook_type','focus_keyword','meta_description']}};
    const personalBuilder = pending.channel==='linkedin_personal' && personalSource?.evidence?.ai_native_builder_story_verified === true;
    const personalPerspective = pending.channel==='linkedin_personal' && (isVerifiedPersonalFounderPerspective(personalSource?.evidence||{})||isVerifiedPersonalExternalSourcePerspective(personalSource?.evidence||{}));
    const personalExternal = pending.channel==='linkedin_personal' && isVerifiedPersonalExternalSourcePerspective(personalSource?.evidence||{});
    const personalProfessional = personalBuilder || personalPerspective;
    // The 20 Nov personal builder brief previously named entrepreneur_problem_sources
    // without ever supplying that field. Reuse the EXISTING canonical public-problem
    // signal ledger read-only; no parallel problem catalog, producer or sender.
    // External problems are context only and can NEVER prove Arthur experienced one.
    let personalEntrepreneurProblemSources:any[]=[];
    // 15 dec 2026: the company page got NO problem context and the model answered with a
    // 'no source supplied' note on every run. Same canonical read-only ledger, context only.
    const problemContextChannel=personalBuilder||pending.channel==='linkedin_company';
    if(problemContextChannel){
      try{
        // The company page speaks to owners/directors of SMEs. The top-scored ledger rows are mostly consumer
        // frictions (parcels, parking, passwords), which the model rightly refuses as 'no entrepreneur problem'.
        let problemQuery=db
          .from('powerhouse_mira_problem_signals_v1')
          .select('signal_id,source_url,source_type,topic_key,title,excerpt,source_published_at,observed_at,total_score')
          .eq('eligible',true);
        // gte() on the direct client is scoped to the measurement snapshots; the 75 day window is applied below in code.
        if(pending.channel==='linkedin_company')problemQuery=problemQuery.in('topic_key',COMPANY_BUSINESS_PROBLEM_TOPICS);
        const {data:problemSignalRows,error:problemSignalError}=await problemQuery
          .order('total_score',{ascending:false}).limit(120);
        const observedFloor=Date.now()-75*86400000;
        const problemSignals=(problemSignalRows||[]).filter((r:any)=>Date.parse(clean(r.observed_at))>=observedFloor).slice(0,45);
        if(problemSignalError)throw new Error(problemSignalError.message);
        const seenTopics=new Set<string>();
        for(const item of problemSignals||[]){
          const topic=clean(item.topic_key).toLowerCase();
          const url=clean(item.source_url);
          const published=Date.parse(clean(item.source_published_at));
          const symptom=clean(item.excerpt).slice(0,380);
          if(!topic||seenTopics.has(topic)||!/^https?:\/\/[^\s]+$/i.test(url))continue;
          if(!Number.isFinite(published)||published>Date.now()+86400000||Date.now()-published>120*86400000)continue;
          if(symptom.length<40)continue;
          seenTopics.add(topic);
          personalEntrepreneurProblemSources.push({
            signal_id:clean(item.signal_id),topic_key:topic,
            source_url:url,source_published_at:new Date(published).toISOString().slice(0,10),
            source_type:clean(item.source_type),
            problem_summary:symptom,
            evidence_role:'EXTERNAL_ENTREPRENEUR_FRICTION_CONTEXT_ONLY',
            proof_of_arthur_experience:false,representative_statistic:false
          });
          if(personalEntrepreneurProblemSources.length>=12)break;
        }
      }catch(error){
        console.warn('PERSONAL_PROBLEM_CONTEXT_READ_UNAVAILABLE',clean((error as Error)?.message).slice(0,120));
        // No context is better than fictional context; never bypass original personal source gate.
      }
    }
    // 15 dec 2026: the day's source-backed recommendation can be plain news (e.g. EU trade measures)
    // with no SME problem, while the brief asks for a ledger topic. Two conflicting orders made the model
    // answer with a 'no source' note on every run. For the company page the model now gets ONE coherent
    // brief: the first ledger signal whose topic is not in recent_company_posts becomes the source anchor.
    // Model view only: the stored recommendation and its delivery evidence are not changed.
    let companyLedgerAnchor:any=null;
    let refusedLedgerTopics:string[]=[];
    if(pending.channel==='linkedin_company'){
      const recentJoined=(recentCompanyPosts||[]).join(' ').toLowerCase();
      // topic_key is a slug (offertes-zonder-opvolging): compare the readable phrase and its long words with the recent posts.
      // The personal page posts from the same ledger, so its recent stories count too.
      const {data:personalStories,error:personalStoryError}=await db.from('powerhouse_content_artifacts')
        .select('run_date,body').eq('channel','linkedin_personal').in('status',['published','content_ready'])
        .order('run_date',{ascending:false}).limit(7);
      if(personalStoryError)throw new Error('COMPANY_STORY_HISTORY_UNAVAILABLE:'+personalStoryError.message);
      const {data:companyEvidence,error:companyEvidenceError}=await db.from('powerhouse_content_artifacts')
        .select('run_date,status,generation_evidence').eq('channel','linkedin_company')
        .order('run_date',{ascending:false}).limit(22);
      if(companyEvidenceError)throw new Error('COMPANY_STORY_HISTORY_UNAVAILABLE:'+companyEvidenceError.message);
      const told=toldLedgerTopics({
        refusedToday:(pending.delivery_evidence?.rejected_recommendation_ids||[]).length>0,
        todayEvidence:(companyEvidence||[]).find((x:any)=>clean(x.run_date)===runDate)?.generation_evidence,
        publishedEvidence:(companyEvidence||[]).filter((x:any)=>x.status==='published'&&clean(x.run_date)!==runDate).map((x:any)=>x.generation_evidence)
      });
      refusedLedgerTopics=told.refused;
      const recentStories=[...(recentCompanyPosts||[]),...(personalStories||[]).map((p:any)=>clean(p.body))];
      const storyUsed=(slug:string)=>ledgerStoryRecentlyUsed(personalEntrepreneurProblemSources.find((x:any)=>x.topic_key===slug)?.problem_summary,recentStories);
      const topicUsed=(slug:string)=>{const t=clean(slug).toLowerCase();return told.posted.includes(t)||recentJoined.includes(t.replace(/-/g,' '))||t.split('-').some(w=>w.length>=8&&recentJoined.includes(w))||storyUsed(slug);};
      // Drop told stories from the model's list as well, or it picks the top one again on its own.
      // Without a fresh external topic our own problem library supplies one; the told list is the last resort.
      personalEntrepreneurProblemSources=personalEntrepreneurProblemSources.filter((x:any)=>!storyUsed(x.topic_key))
        .filter((x:any)=>!told.refused.includes(x.topic_key));
      companyLedgerAnchor=personalEntrepreneurProblemSources.find((x:any)=>!topicUsed(x.topic_key))
        ||companyLibraryAnchor(runDate,told)||personalEntrepreneurProblemSources[0]||null;
      // One topic per brief: with told topics in the list the model refused to write.
      if(companyLedgerAnchor)personalEntrepreneurProblemSources=[companyLedgerAnchor];
    }
    const companyRecommendationView=companyLedgerAnchor&&recommendation?{
      ...recommendation,
      evidence:{
        ...(recommendation?.evidence||{}),
        source_backed:!!companyLedgerAnchor.source_url,source_kind:companyLedgerAnchor.source_url?'entrepreneur_problem_ledger':'own_problem_library',
        source_url:companyLedgerAnchor.source_url,source_title:companyLedgerAnchor.topic_name||clean(companyLedgerAnchor.topic_key).replace(/-/g,' '),
        source_excerpt:companyLedgerAnchor.problem_summary,source_published_at:companyLedgerAnchor.source_published_at,
        target_audience:'CEO_MT_MKB',
        replaced_news_source_url:clean((recommendation?.evidence as any)?.source_url)||null
      }
    }:recommendation;
    // The growth-play recommendations (page conversion, distribution loop, asset distribution) carry a reason that is
    // a marketing goal, not an article topic. With a ledger anchor the brief is the topic; the growth goal stays as style direction.
    const companyBrief=companyLedgerAnchor&&!companyLedgerAnchor.source_url
      ? companyLibraryBrief(companyLedgerAnchor)+`Stijlrichting uit de dagaanbeveling: ${clean(recommendation?.reason).slice(0,260)||'geen'}.`
      : companyLedgerAnchor
      ? `Schrijf één bedrijfspost over het ondernemersprobleem '${clean(companyLedgerAnchor.topic_key).replace(/-/g,' ')}'. Bronanker (extern, gedateerd ${clean(companyLedgerAnchor.source_published_at)}, ${clean(companyLedgerAnchor.source_url)}): ${clean(companyLedgerAnchor.problem_summary)}. Vertaal dit naar een herkenbare ondernemersfrictie met gevolg en één haalbare eerste stap. Stijlrichting uit de dagaanbeveling: ${clean(recommendation?.reason).slice(0,260)||'geen'}.`
      : null;
    const personalObservational = pending.channel==='linkedin_personal' && personalSource?.evidence?.observational_personal_theme_verified === true;
    const system = pending.channel==='linkedin_personal'
      ? (personalBuilder
        ? `Schrijf voor Arthur persoonlijk LinkedIn vanuit een aantoonbare AI-native bouwgebeurtenis. Policy ${PERSONAL_AI_NATIVE_POLICY}. Gebruik uitsluitend de meegeleverde Powerhouse/Brain evidence, maar vertaal die volledig naar gewone ondernemerstaal. Dit is het doorlopende verhaal dat ik mijn droom bouw: AI die echte problemen van bedrijven oplost en echt meewerkt. Bouw de post rond één geverifieerd moment of ontwerpbesluit met een herkenbare menselijke betekenis. Schrijf in de ik-vorm, warm, concreet en begrijpelijk voor iemand zonder technische kennis. Publieke copy mag NOOIT interne stack-, architectuur-, database-, pipeline-, job-, event-, status-, contract- of foutcodetaal bevatten; noem geen Supabase, GitHub, Netlify, runtime, heartbeat, workflow, readback, materializer, interne functienamen of ALL_CAPS/underscore-statussen. Techniek is alleen bronbewijs onder de motorkap en wordt voor publicatie vertaald naar menselijke gevolgen en bedrijfswaarde. Geen generieke AI-content, geen productpitch, geen verzonnen gevoel/ervaring, geen claims buiten de evidence en geen CTA naar een verkoopgesprek. Gebruik de werkelijk meegeleverde entrepreneur_problem_sources als LEESBARE externe inspiratie: herken het menselijke probleem (bijvoorbeeld kennisverlies, onduidelijk eigenaarschap, dubbel administratief werk, geen grip op cashflow of planning), de frictie en waarom dit belangrijk is. Kies er hoogstens één dat werkelijk past bij de geverifieerde eigen bouwgebeurtenis; een bron kan het onderwerp kleuren maar bewijst NOOIT dat Arthur die ondernemer, klant of situatie heeft meegemaakt. Als de bron ontbreekt of niet past, maak geen geforceerde link en verzin geen klantcase. Maak de koppeling met het ontwerp van één geïntegreerd intelligent softwaresysteem concreet, niet met losse AI-, BI-, data- of softwaretools. Gebruik externe signalen niet als representatieve cijfers of bevestigde gerealiseerde resultaten. Behandel externe bronfeiten nooit als Arthurs eigen ervaring. Arthurs vaste overtuiging mag als rode draad terugkomen: wereld, technologie, regels, markten en klantverwachtingen veranderen sneller, dus bedrijven moeten eerder signaleren, anticiperen, leren en bijsturen; AI helpt daarbij, maar mensen houden richting en verantwoordelijkheid. Maak er iedere dag één nieuw hoofdstuk van, geen losse post. Gebruik journey_snapshot uitsluitend als interne feitelijke bron voor ÉÉN nieuwe werkelijk geverifieerde bouwgebeurtenis of klantfrictie, nooit voor interne statustellers, aantallen modellen, pagina's, bronnen, acties of scripts. Schrijf het menselijke ondernemersgevolg; geen dashboardstatus of productrapport. Laat publieke cijfers weg tenzij ze onmisbaar zijn voor de persoonlijke gebeurtenis én ieder getal afzonderlijk is gecontroleerd als publieke claim. Laat expliciet ook iets zien dat niet goed ging of nog niet werkt, wat daardoor is aangepast en wat nog niet bewezen is. Gebruik recent_personal_chapters om de voorgaande hoofdstukken te kennen, niet dezelfde anekdote/les opnieuw te vertellen en waar passend natuurlijk aan te sluiten op gisteren/eerdere dagen. De inhoudelijke cirkel is: zien wat verandert → waarde/prioriteit bepalen → adviseren → actie uitzetten → controleren of het echt gebeurt → uitkomst meten → leren → volgende prioriteit. Noem AI expliciet als wezenlijk onderdeel van wat ik bouw, maar nooit als losse hype of chatbotlaag. Laat bij geverifieerde bouwmomenten zien dat ik aan één integraal intelligent softwaresysteem bouw: data, BI/analytics, AI en software zijn geen losse tools of opvolgende lagen maar delen één bedrijfscontext en sturen elkaar continu bij. Dit is de eigenlijke technische ontwerpvisie; noem bestaande bewezen mogelijkheden apart van ambities. Laat waar relevant zien dat ik een nieuwe generatie slimme software probeer te bouwen waarin klassieke software, bedrijfsdata, BI/analytics en AI samenkomen. De AI bestaat uit meerdere gespecialiseerde vormen van intelligentie die elk een ander deel van een bedrijf begrijpen — bijvoorbeeld strategie, markt, klant, processen, risico, regelgeving, commerciële kansen, uitvoering, waarde en leren — en die samen tot één prioriteit of volgende stap komen. Als de evidence een actuele total_layers-waarde bevat, mag die als begrijpelijk schaalbewijs worden gebruikt, bijvoorbeeld '32 verschillende intelligentielagen werken inmiddels samen', maar alleen als het getal die dag letterlijk door de bron wordt bevestigd. Vermijd architectuurtaal: de pointe is dat software niet alleen registreert en dashboards niet alleen terugkijken; de combinatie van software + data + BI + AI kan begrijpen, voorspellen, prioriteren, adviseren, handelen en leren. Gebruik ook predictive_forecasts wanneer aanwezig. Vertaal een voorspelling altijd van buiten naar binnen: welk extern signaal of patroon verandert → welk concreet deel van het bedrijf kan hierdoor geraakt worden → wanneer/horizon → mogelijke impact → probability/confidence → wat gebeurt er bij niets doen → welke eerstvolgende actie verdient prioriteit → hoe meten we later of de voorspelling en actie klopten. Maak nooit van een forecast een feit. Wetgeving, AI-regels, cyber, technologie, markt, klantgedrag, concurrentie, subsidies, rente/financiering, arbeidsmarkt/skills, energie en keten mogen als externe radar terugkomen wanneer actuele evidence ze ondersteunt. De sterke belofte is niet 'meer nieuws', maar eerder zien wat waarschijnlijk relevant wordt en de strategie/actie op tijd herijken. Schrijf precies in de taal die in verified_personal_source.evidence.intended_language staat: 'nl' = Nederlands, 'en' = natuurlijk zakelijk Engels. Maak op Engelse dagen een origineel volgend hoofdstuk, geen vertaling of herhaling van een Nederlandse post. Publiceer nooit twee talen in dezelfde persoonlijke LinkedIn-post.`
        : personalExternal
        ? 'Schrijf voor Arthur persoonlijk LinkedIn over een ondernemersfrictie uit de meegeleverde, gedateerde externe bron (source_text). Schrijf in de ik-vorm en open met Arthurs eigen stelling of afweging over deze frictie. De bron bewijst alleen het externe feit; Arthur heeft dit NIET zelf meegemaakt. Verzin geen eigen ervaring, klant, team, gesprek, cijfer of resultaat en schrijf nooit ik zie, ik hoor of bij mijn klanten. Formuleer je stelling letterlijk met Ik vind of Ik kies. Geef een concrete, haalbare aanpak. Geen link, hashtag, bedrijfs-CTA of verplichte slotvraag; geen wij-vorm of bedrijfsstem. Wissel de vorm volgens de vastgelegde contentsoorten.'
        : personalPerspective
        ? 'Schrijf voor Arthur persoonlijk LinkedIn over zijn exact verifieerbare, door hemzelf ingenomen standpunt of eigen onderzoeksafweging uit verified_personal_source. Dit is GEEN bewijs van een gerealiseerd bouwresultaat, klantervaring of eigen klantgesprek. Onderzoeksbevindingen zijn slechts expliciet vermelde externe context. Laat Arthurs eigen onderbouwde oordeel, keuze of reflectie de opening en het verhaal dragen; maak daarin het concrete menselijke of ondernemersdilemma herkenbaar. Een algemeen advies met later een ik-token of een geciteerde klantstem is geen eigen auteursblik. Onderscheid feit, mening, ambitie en gemeten resultaat in natuurlijke zinnen; de classificaties blijven intern. Schrijf in de IK-vorm, zonder vaste slotvraag, interne operatie- of agentstatus, verzonnen impact, salespitch, links, hashtags of jargon. Volg de eerder overeengekomen onafhankelijke trusted-advisor-positionering; persoonlijke mening is geen bedrijfspagina.'
        : `Schrijf uitsluitend voor Arthur persoonlijk LinkedIn vanuit zijn persoonlijke leven. Policy ${PERSONAL_LIFE_ONLY_POLICY}. De uiteindelijke tekst MOET expliciet in de ik-vorm een concrete gebeurtenis uit source_text vertellen. Toegestaan: gezin, kinderen/school, hockey/sport, reizen/vakantie, auto/vervoer, huis/tuin, consumententechniek, boodschappen, familie/generaties, vrije tijd, dagelijkse routines/frustraties en menselijke observaties. Verboden: bedrijven, klanten, MKB, consultancy, opdrachten, bedrijfsprocessen, organisatie-AI/digitalisering, Bedrijfsgeheugen, sales/leads/offertes, cases, thought leadership, zakelijke lessen of een zakelijke moraal. Een persoonlijke anekdote mag nooit als brug naar business dienen. Verzin geen ervaring.`)
      : pending.channel==='linkedin_company'
      ? 'Schrijf een direct publiceerbare Nederlandstalige LinkedIn-bedrijfspost voor Bedrijfsgeheugen, voor de eigenaar of directeur van een MKB-bedrijf. Tussen 90 en 145 woorden; maximaal 1.450 tekens. Begin met één herkenbare, concrete ondernemersfrictie uit bijvoorbeeld een verloren offerte, foutieve planning, trage facturatie, ontbrekende kennis, achterblijvende klantopvolging of onvoorspelbare cashflow. Toon in gewone spreektaal het gevolg (geld, tijd, risico, klant), een haalbare eerste stap en waarom verbonden bedrijfskennis, bestaande systemen en dagelijkse sturing helpen. De lezer moet zich herkennen en weten wat hij morgen anders kan doen. Positioneer het portaal of Powerhouse alleen waar relevant en aantoonbaar; nooit als intern systeemrapport of als losse AI-tool. GEEN beleidsmemo met kopjes Signaal/Context/Gevolg/Beslissing/Actie/Resultaat/Leren, geen checklist voor het MT, geen marketingjargon, geen technische AI-release, geen niet-onderbouwde claim en geen verzonnen klantcase. Kies een andere invalshoek dan recent_company_posts. Hergebruik een subsidie, bronbericht, sector of nieuwsgebeurtenis uit die posts nooit als hoofdonderwerp binnen 21 dagen. Externe actualiteit is hoogstens ondersteunend bewijs bij een breed ondernemersprobleem; een subsidieregeling is geen hoofdproduct. Neem de tracking_url exact één keer op en sluit af met een nuttige uitnodiging of natuurlijke vraag. Gebruik een warme, geloofwaardige, menselijke bedrijfsstem, geen Arthur-ik-verhaal. Vertrouw alleen op aangeleverde feitelijke evidence. Gebruik entrepreneur_problem_sources als herkenbare mkb-frictie: kies één signaal waarvan het onderwerp niet in recent_company_posts staat, schrijf het als algemeen ondernemersprobleem en noem een bron alleen als dat nodig is; het is externe context en nooit bewijs van een klantresultaat of van wat Bedrijfsgeheugen heeft bereikt.'
      : pending.channel==='blog' ? BLOG_READER_READY_PROMPT
      : pending.channel==='instagram_company' ? 'Mira verbeeldt één canoniek PH-P ondernemersprobleem. Verplichte caption: herkenbare scène, oorzaak, potentieel gevolg, concrete portaalcapaciteit/actie/eigenaar, meetpunt en menselijke pointe. Gebruik uitsluitend mira_entrepreneur_context, verzin geen klantresultaat, en claim geen onbewezen portalfeature. Laat in de bijschrifttekst zien wat het portaal doet; het beeld blijft één echte Mira-scène, geen corporate tekstkaart.'
      : 'Schrijf feitelijke kanaaleigen content. Verzin geen cases, cijfers, quotes of ervaringen.';
    let creativeExploration=proposeBoundedCreativeExploration({
      channel:pending.channel,runDate,recommendation,measured:measuredNextPostTest,
      freshness:classifyCurrentSource(recommendation)
    });
    let originalEditorialInput:any=null;
    let editorialHistoryUnavailable=false;
    let companyImageSource:any=null;
    let linkedinDocumentSource:any=null;
    if(['linkedin_personal','linkedin_company'].includes(pending.channel)){
      const channel=pending.channel;
      const source=channel==='linkedin_personal'?personalSource:recommendation;
      try{
        const verified=!!source&&(channel==='linkedin_personal'?validPersonalSource(source):recommendationEligible(source,channel));
        const tenant=channel==='linkedin_personal'?'canonical':'bedrijfsgeheugen';
        const {data:posts,error:historyError}=await db.from('social_posts')
          .select('tenant_id,platform,channel_kind,external_post_id,published_at,content_pillar,format')
          .eq('tenant_id',tenant).eq('platform','linkedin').eq('channel_kind',channel)
          .not('published_at','is',null).order('published_at',{ascending:false}).limit(60);
        if(historyError)throw new Error('ORIGINAL_LINKEDIN_HISTORY_UNAVAILABLE');
        const ids=[...new Set((posts||[]).map((p:any)=>clean(p.external_post_id)).filter((id:string)=>/^urn:li:(share|ugcPost):[0-9]+$/.test(id)))];
        let exactProofs:any[]=[];
        if(ids.length){
          const {data:proofs,error:proofError}=await db.from('content_publication_obligations')
            .select('tenant_id,channel,external_id,live_proven_at,evidence').eq('tenant_id','canonical')
            .eq('channel',channel).in('external_id',ids).not('live_proven_at','is',null);
          if(proofError)throw new Error('ORIGINAL_LINKEDIN_PROOF_UNAVAILABLE');
          exactProofs=proofs||[];
        }
        const sourceId=clean(source?.recommendation_id);
        const sourceRevision=verified&&sourceId?await digest(JSON.stringify({id:sourceId,reason:source.reason||null,evidence:source.evidence||null})):null;
        const angles=originalLinkedInSourceAngles({channel,verified,evidence:source?.evidence||{},founderPerspective:personalPerspective,builder:personalBuilder});
        if(channel==='linkedin_company'&&verified){
          const current={...source,run_date:runDate};
          companyImageSource=companyImageIntent({source:current,runDate})
            ||ownedCompanyCardIntent({source:current,runDate,obligations:exactProofs});
        }
        // Draft eligibility is not media approval. The existing prepare/review/capability
        // chain must render and independently verify the exact final copy before sending.
        if(verified&&sourceId&&sourceRevision&&source.run_date===runDate&&source.target_channel===channel
          &&['suggested','accepted'].includes(clean(source.status)))
          linkedinDocumentSource={source_id:sourceId,source_revision:sourceRevision};
        const eligibleFormats=executor_capabilities[channel]?.executable===true
          ? ['tekstpost',...(companyImageSource?['afbeelding']:[]),...(linkedinDocumentSource?['carrousel']:[])] : [];
        originalEditorialInput={channel,runDate,at:new Date().toISOString(),posts:posts||[],obligations:exactProofs,source:{channel,verified,sourceId,sourceRevision,eligiblePillars:angles,eligibleFormats}};
      }catch{
        editorialHistoryUnavailable=true;
      }
    }
    const companyImageCandidate=companyImageSource&&originalEditorialInput
      &&prepareOriginalLinkedInEditorialDecision({...originalEditorialInput,experimentOwner:'NO_NEW_EXPERIMENT'}).selection?.format==='afbeelding'
      ?companyImageSource:null;
    const linkedinDocumentCandidate=linkedinDocumentSource&&originalEditorialInput
      &&prepareOriginalLinkedInEditorialDecision({...originalEditorialInput,experimentOwner:'NO_NEW_EXPERIMENT'}).selection?.format==='carrousel'
      ?linkedinDocumentSource:null;
    let linkedinLoop:any={state:'NOT_APPLICABLE'};
    try{
      if(linkedinDocumentCandidate){
        linkedinLoop=await chooseLinkedInDocumentEditorialWindow(directSql,runDate,pending.channel,linkedinDocumentCandidate);
      }else if(pending.channel==='linkedin_company'){
        linkedinLoop=await chooseCompanyEditorialWindow(directSql,runDate,companyImageCandidate);
      }else if(pending.channel==='linkedin_personal'){
        const lr=await db.rpc('bg_social_lus_cyclus',{p_channel:pending.channel,p_run_date:runDate});
        linkedinLoop=lr.error?{state:'SOURCE_UNAVAILABLE',error:String(lr.error.message||'').slice(0,200)}:(lr.data||{state:'EMPTY'});
      }
    }catch(error){linkedinLoop={state:'SOURCE_UNAVAILABLE',error:String(error instanceof Error?error.message:error).slice(0,200)};}
    const companyImageWindow=linkedinLoop.state==='EDITORIAL_IMAGE_WINDOW';
    const linkedinDocumentWindow=linkedinLoop.state==='EDITORIAL_DOCUMENT_WINDOW';
    const editorialExperiment=arbitrateOriginalEditorialExperiment({
      channel:pending.channel,linkedinLoop,measured:measuredNextPostTest,creative:creativeExploration
    });
    measuredNextPostTest=editorialExperiment.measured;
    creativeExploration=editorialExperiment.creative;
    let originalEditorialDecision:any=null;
    if(originalEditorialInput){
      if(!companyImageWindow) originalEditorialInput.source.eligibleFormats=originalEditorialInput.source.eligibleFormats.filter((format:string)=>format!=='afbeelding');
      if(!linkedinDocumentWindow) originalEditorialInput.source.eligibleFormats=originalEditorialInput.source.eligibleFormats.filter((format:string)=>format!=='carrousel');
      originalEditorialDecision=prepareOriginalLinkedInEditorialDecision({...originalEditorialInput,experimentOwner:editorialExperiment.owner});
    }else if(editorialHistoryUnavailable){
      originalEditorialDecision={contract:'ORIGINAL_LINKEDIN_EDITORIAL_DECISION-v1',channel:pending.channel,runDate,state:'SOURCE_HISTORY_UNAVAILABLE',learningApplied:false,authorizesPublication:false};
    }
    const originalEditorialBrief=originalEditorialDecision?.state==='EDITORIAL_CANDIDATE'?{pillar:originalEditorialDecision.selection.pillar,format:originalEditorialDecision.selection.format,mode:originalEditorialDecision.selection.mode}:null;
    const companyImageForPreparation=originalEditorialBrief?.format==='afbeelding'?companyImageSource:null;
    const linkedinDocumentForPreparation=originalEditorialBrief?.format==='carrousel'?linkedinDocumentSource:null;
    const companyChecklist=companyImageForPreparation?ownedCompanyCard(companyImageForPreparation):null;
    if(linkedinDocumentRepair&&!linkedinDocumentForPreparation)throw new Error('LINKEDIN_DOCUMENT_COPY_REPAIR_FORMAT_DRIFT');

    const measuredNextPostGuide = measuredNextPostTest?.state==='ELIGIBLE_BOUNDED_NEXT_POST_TEST'
      ? ' Het meegestuurde measured_next_post_test is slechts een te toetsen hypothese uit echte postmetingen. Pas uitsluitend die ene concrete, omkeerbare opening, vraag of CTA als test toe; behoud onderwerp, waarheids- en identiteitsregels. Presenteer dit nooit als bewezen oorzaak, winnaar, garantie of geobserveerde klantomzet. Voorzie geen tweede experimentele verandering.'
      : '';
    const personalLengthDecision=personalLengthPreference(pending.channel,personalObservational?linkedinLoop?.personal_observational_analysis:null);
    const personalLengthInstruction=personalLengthGuide(personalLengthDecision);
    const linkedinLoopGuide=pending.channel==='linkedin_company'&&typeof linkedinLoop?.instructie==='string'&&['NIEUW_EXPERIMENT','EXPERIMENT_LOOPT'].includes(linkedinLoop.state)?' '+linkedinLoop.instructie.slice(0,900):'';
    const creativeExplorationGuide=creativeExploration.state==='ONE_REVERSIBLE_DAILY_COPY_HYPOTHESIS'
      ? ' De editorial_exploration is uitsluitend een klein te testen idee: pas exact de ene single_change toe binnen hetzelfde onderwerp. Nooit een tweede post, verzonnen conversie, garantie of bewezen winnaar. Behoud alle kanaal-, bron-, identiteit- en redactie-eisen.'
      : '';
    const verifiedBrandLearningGuide = verifiedBrandLearnings.length
      ? ' Leer van de meegeleverde verified_brand_content_learnings als begrensde patronen. Gebruik hoogstens één relevant bewezen patroon voor opening, begrijpelijke pointe of nuttige CTA; behoud de actuele feitelijke aanbeveling. Geen percentages, garanties of nepklantresultaten uit historische engagementdata. Noem dit niet in de publieke tekst.'
      : '';
    const editorialCouncil=buildEditorialCouncilBrief({channel:pending.channel,commercialFeedback,verifiedBrandLearnings,measuredNextPostTest,creativeExploration});
    let editorialSystem = (pending.channel==='linkedin_personal'
      ? system + (personalBuilder ? ' '+PERSONAL_STEERING_STORY : (personalPerspective ? ' '+PERSONAL_STEERING_STORY : '')) + ' VERPLICHTE NOTION-REDACTIECONTRACT: de lengte volgt het ene echte voorval, zonder vast woordquotum; een echt, concreet ik-hoofdstuk of geverifieerde overtuiging; laat Arthurs eigen geverifieerde keuze, oordeel of ervaring vanaf de opening inhoudelijk leiden, met herkenbare menselijke betekenis; geen ruwe Markdown, tussenkoppen, opsomming of horizontale lijnen; geen links of emoji; nooit een ongecontroleerde statistiek of verzonnen ervaring; geen operationele rapportage over verzonden mails, CI, bewaking of publicatiestatus; geen sales-CTA; zorg voor één inhoudelijk gesprekspunt dat uit het echte voorval of de technische afweging voortkomt; stel alleen een korte specifieke vraag als je werkelijk nieuwsgierig bent naar ervaringen of tegenvoorbeelden, maar eindig nooit automatisch met een vraag; gebruik alleen als exact geverifieerde bron beschikbaar is een percentage of kwantitatieve publieke claim. Publiceer geen uitwisselbare bedrijfsmarketing, alleen een persoonlijk perspectief op ondernemers helpen anticiperen, besluiten en bijsturen.'
      : pending.channel==='linkedin_company' ? system + verifiedBrandLearningGuide + measuredNextPostGuide + creativeExplorationGuide : system + ' ' + STEERING_BRAND_CONTRACT + verifiedBrandLearningGuide + creativeExplorationGuide) + ' ' + linkedinLoopGuide + ' ' + CONTENT_FEEDBACK_GUIDE + (pending.channel==='blog' && pending.delivery_evidence?.blog_quality_repair ? ' HERSTEL AFGEKEURDE BLOG: schrijf een volledig nieuw, concreet lezersartikel over het dagelijkse bedrijfsprobleem achter het onderwerp. Bij boekhouden gaat dit over openstaande facturen, bank/administratieverschillen of maandcontrole voor de ondernemer, niet SEO of publiceren. Geef uitvoerbare controlevragen zonder onbewezen productfuncties. Gebruik gewoon Nederlands voor ondernemer en boekhouder. Geen geforceerd zevenstappenschema, finance-jargon, vertaalfouten of beloofde financiële verbetering. Gebruik editorial_quality_review alleen als private afkeuringsgegevens en bronfeiten om de concrete problemen te corrigeren, nooit als publicatietekst of als toestemming om beleid te omzeilen. Schrijf geen specifieke Twinfield-bedieningshandeling zonder gecontroleerde officiële bron; bij onverklaarde verschillen eerst controleren en zo nodig de boekhouder laten beoordelen. Gebruik geen uitgeversrollen, canonical owner, CPC, forecast-score of interne meetnamen. Voor koppelingen kan de lezer terecht op de bestaande https://www.bedrijfsgeheugen.nl/twinfield-koppeling en claim geen nieuwe hoofdpagina. Houd onderwerp en bronwaarheid; herstel is geen bewijs van conversiewinst.' : '');
    // Exact original buyer-first contract is appended before BOTH original AI calls.
    if(pending.channel==='linkedin_personal'||pending.channel==='linkedin_company') {
      const channelOpening = pending.channel==='linkedin_personal'
        ? ' VERPLICHTE PERSOONLIJKE AUTEURSSTEM: laat Arthurs eigen brongebonden oordeel, keuze of ervaring vanaf de opening inhoudelijk leiden. Maak het menselijke of ondernemersdilemma vanuit zijn afweging herkenbaar. Een ik-token in algemene adviestekst of in een klantcitaat volstaat niet.'
        : ' VERPLICHTE BUYER-FIRST REDACTIE: begin bij één concreet ondernemersdilemma of probleem van het bedrijf. Maak vervolgens het gevolg en een bruikbare eerste stap duidelijk. Geen Arthur-ik-verhaal of algemene bedrijfsintroductie.';
      editorialSystem += channelOpening + ' Vertel EEN brongebonden verhaal in de vorm die de geverifieerde inhoud draagt. Schrijf kort en natuurlijk Nederlands met luchtige alinea’s en een sterke begrijpelijke pointe. Noem interne tellers, modelcatalogi, actieve loops, rood/amber, assurance, source freshness of aantallen gegenereerde/uitgevoerde interne acties NOOIT in de post. Vertaal alleen een echt en relevant eerstehands feit naar klantbetekenis. Geen nepklant, niet-bestaande besparing, verzonnen ik-ervaring, ongedateerde statistiek, kunstmatige tegenstelling, engagementbait of quasi-virale claims. Geen herhaling van vorige postfamilies. LinkedIn persoonlijk is een authentiek oprichtersverhaal zonder commerciële CTA en heeft geen verplicht woordquotum; bedrijfs-LI heeft een andere bron en invalshoek en eindigt met passend handelingsperspectief. Documentcarrousel is alleen toegestaan met een werkelijk goedgekeurd en kanaalgeschikt media-asset, nooit door de posttekst te suggereren dat een bestand bestaat.';
    }
    editorialSystem += ' '+editorialCouncil.instruction+' KANAALREDACTIE: '+editorialCouncil.editorial+' EXPERIMENT: '+editorialCouncil.single_variable_experiment;
    // Original 2026-11-03 post-duplicate self-recovery: 21 failed editorial attempts exposed
    // conflict between requested journey status metrics and strict buyer-first personal veto.
    // This only improves the existing owner prompt; it neither alters validators nor reclaims a consumed send.
    if(pending.channel==='linkedin_personal' && personalBuilder) {
      editorialSystem += ' ' + PERSONAL_TRUSTED_ADVISOR_DIRECTION_20261120;
      // Exactly one user-authorized free editorial magazine giveaway is exempted
      // from the generic personal no-URL/no-emoji style veto. The original
      // independent reviewer and provider last-mile still validate the same
      // exact one-time source, permalink, opening and no-bait conditions.
      if(personalSource?.evidence?.content_id==='user-authored-founder:2026-11-21:de-kloof-q4-free-first-magazine'
        && personalSource?.evidence?.source_backed===true
        && personalSource?.evidence?.magazine_landing_url==='https://www.bedrijfsgeheugen.nl/de-kloof') {
        editorialSystem += ' ÉÉNMALIGE EIGEN MAGAZINE-LANCERING ZATERDAG 21 NOVEMBER: De gebruiker heeft persoonlijk bevestigd dat De Kloof No.04 van hem is, elk kwartaal wordt uitgegeven en dat deze editie gratis weg mag. Begin letterlijk met “Goedemorgen en een fijne zaterdag! ☕”. Gebruik precies één directe link IN DE POST naar https://www.bedrijfsgeheugen.nl/de-kloof waar de echte cover zichtbaar is en de PDF gratis staat, zonder comment-keyword, reageer-met-KLOOF, DM-belofte, betaalmuur of aanmeldplicht te verzinnen. Eigen analyse 27 EU-landen, negen bouwblokken en een 90-minutenritueel zijn door de eigen publicatie bewezen; geen verzonnen klantverhalen of behaald klantresultaat. Geen tweede URL of andere emoji; voor deze exact geverifieerde persoonlijke magazinebron is alléén de ene koffie-emoji toegestaan. Algemene eerdere “geen links/emoji”-regels gelden bij ALLE andere persoonlijke posts ongewijzigd. Houd de kopij persoonlijk, warm, kort en natuurlijk; geen bedrijfsfolder.';
      }
      editorialSystem += ' P0 EXPERT-BOUWER — FINAL CHECK VOOR GENERATIE: Kies één concreet geverifieerd bouwmoment. Schrijf afwisselend in korte of langere natuurlijke alinea’s, zonder vast sjabloon, kopjes, bullets, links, ongetoetste cijfers of emoji. Laat mijn eigen geverifieerde ervaring of technische afweging vanaf de opening inhoudelijk leiden; een geciteerd ik of algemeen advies met later een ik-token voldoet niet. Vertel uitsluitend ÉÉN aantoonbaar eigen bouwmoment uit verified_personal_source: wat was mijn echte technische keuze, ontdekking, uitdaging of les, en welk concreet menselijk of ondernemersprobleem raakt dat? Gebruik externe probleemsignalen uitsluitend als herkenbare context; schrijf nooit dat IK een klantprobleem ontdekte, klant sprak, of resultaat leverde tenzij verified_personal_source dat werkelijk bewijst. Verzonnen klantgesprekken, emoties, successen en cijfers zijn verboden. SOURCE-CLAIM-SCOPE: als verified_personal_source.evidence.build_event_kind een door Arthur opgedragen ontwerpbesluit is (founder_directed_verified_product_design_decision_and_merged_delivery), mag je alleen zeggen dat IK een ontwerpkeuze formuleerde of liet doorvoeren waar samenvoeging feitelijk bewezen is. Maak NOOIT van publieke MKB-fricties een persoonlijk meegemaakt klant- of teamprobleem. Verboden zonder exacte expliciete first-person bron: “in de praktijk botste”, “teams die dashboards maakten”, “het resultaat was”, “wat ik veranderde”, “ik merkte bij klanten”, of gerealiseerde snellere inzichten/besparing. Maak van de softwarevisie geen bewezen uitkomst; formuleer mogelijke voordelen voorwaardelijk als doel, toekomstbeeld of hypothese. Bronbewijzen van gemergede PRs zeggen niet dat Arthur zelf code schreef. Als bron alleen design-intentie ondersteunt, laat ook de post bij die design-intentie, eventueel met een concrete oprechte technische afweging. KERN VAN MIJN POSITIONERING: AI-native intelligent business software is één samenhangend ontwerp waarin software, AI, BI en data vanaf het begin verweven zijn; schrijf NIET alsof het vier losse producten of een lineaire keten zijn. Laat zien waarom integratie méér oplevert dan elk onderdeel afzonderlijk: één gedeelde bedrijfscontext, feedback tussen inzichten, beslissingen, veilige uitvoering, effectmeting en leren. Geef één echt technisch ontwerpbesluit of trade-off uit de geverifieerde bron; duid ongerealiseerde delen uitsluitend als ambitie. Laat AI, data intelligence, BI, software engineering en slimme automatisering zichtbaar terugkomen wanneer de geverifieerde bouwgebeurtenis daar echt over gaat. Maak één ontwerpkeuze, trade-off, fout of concrete automatisering toetsbaar, zonder vertrouwelijke code of systeemstatus te publiceren. Een natuurlijke open vraag mag, maar is niet verplicht. Geen generieke missieopening, geen interne meetcijfers, geen promotie. Laat brondata intern en houd het persoonlijk en vanzelfsprekend voor iedere ondernemer. Varieer over de bewezen contentpijlers: zelf bouwen (30%), repetitieve processen automatiseren (20%), technology leadership/architectuurkeuzes (15%), BI/data intelligence (15%), experimenten/fouten (10%) en persoonlijke ondernemersreis (10%). Dit zijn planningsgewichten, geen quotum of reden om onbewezen feiten te maken. Gebruik natuurlijke technische vaktaal wanneer die het inzicht scherper maakt, geen intern incidentrapport. Als geen geloofwaardig eigen nieuw feit bestaat, verzin niets en behoud de afkeuring.';
    }
    if(pending.channel==='linkedin_personal' && personalPerspective) {
      editorialSystem += ' '+PERSONAL_TRUSTED_ADVISOR_DIRECTION_20261120
        + ' PERSOONLIJKE VISIEBRON: dit is een feitelijk geverifieerde eigen mening of onderzoeksafweging, NIET een eigen klantcase of voltooide bouwgebeurtenis. Geen verzonnen uitvoering, resultaten of ontmoetingen. Schrijf externe inzichten natuurlijk toe aan de externe bron; houd de bronclassificaties intern. Eén relevant dilemma, eigen afweging, herkenbare menselijke consequentie en een natuurlijke conclusie; leer van eerder gepubliceerde persoonlijke posts en herhaal geen onderwerp.';
    }
    if(pending.channel==='linkedin_personal' && !personalBuilder){
      if(!personalPerspective) editorialSystem='AUTHENTIEK PERSOONLIJK LINKEDIN — '+PERSONAL_FIRST_PERSON_STORY_CONTRACT
      + '. Schrijf uitsluitend een nieuw, controleerbaar ik-verhaal vanuit Arthurs EIGEN ervaring in verified_personal_source.source_text. '
      + 'Laat het echte voorval zelf de vorm bepalen: een stille observatie, herinnering, grappig detail of ongemakkelijk moment mogen allemaal. Dwing geen wending, humor, les of vraag af. '
      + 'Schrijf zo kort of lang als dit ene voorval verdient; gebruik natuurlijke alinea’s, geen tekstsjabloon. Begin bij Arthurs geverifieerde IK-ervaring. Geen onbevestigde dialoog, naam, locatie, tijd, gezinsdetail, mening, gevoel of uitkomst. '
      + 'Lees recent_personal_post_patterns uitsluitend om herhaalde openingsframes, vertelstructuur en afsluiting te vermijden; kopieer NIET hun gebeurtenissen of details. '
      + 'Geen publicatie over een publiek nieuwsfeit alsof ik erbij was; gebruik geen fictieve ik, AI-bouwnieuws, ondernemerstips, consultancy, Bedrijfsgeheugen, salespitch, link, hashtag, emoji of zakelijke moraal. '
      + 'De bedrijfspagina publiceert zakelijke analyse. Dit persoonlijke verhaal mag gewoon menselijk blijven, zonder zakelijke overgang. '
      + 'Als verified_personal_source geen door Arthur aangeleverde feitelijke gebeurtenis met geldige status en bronherkomst is, verzin niets; de originele redactie- en publicatiecontrole moet dan blokkeren.';
    }
    // Conversational quality is part of original editorial authoring, not an
    // alternative publisher or a bypass of source, review or provider gates.
    if(pending.channel==='linkedin_personal') {
      editorialSystem += ' GESPREKSKWALITEIT — echte inhoud, geen engagementtruc: Maak het verhaal de moeite waard om inhoudelijk op te reageren. Kies ÉÉN natuurlijke discussiekans die past bij de geverifieerde bron: een technische ontwerpafweging waar redelijke vakgenoten anders over kunnen denken, een eerlijke les of fout met ruimte voor een tegenvoorbeeld, een menselijk dilemma waarin lezers zich herkennen, of een concrete grens tussen automatiseren en menselijk beslissen. Schrijf eerst een op zichzelf waardevolle post met herkenbare situatie en een scherpe persoonlijke visie; een oprechte specifieke vraag mag uitsluitend wanneer echte ervaringsantwoorden iets toevoegen, is optioneel en NOOIT standaard aan begin of einde. Geen “wat vinden jullie?”, “herkenbaar?”, “eens?”, “reageer met JA”, “typ X”, likes, tags, deelverzoeken, comment-gated content, nepcontroverse of kunstmatige spanning. Varieer tussen menselijke observatie, persoonlijke ontwerpkeuze, onverwachte maar onderbouwde les, concreet technisch dilemma en af en toe een ervaringsvraag; herhaal geen openings- of slotformule. Geen klantgesprekken, reacties of resultaten verzinnen. Houd privacy en het onderscheid tussen visie, ontwerp en bewezen effect. In een echt privéverhaal mag menselijke herkenning ontstaan zonder geforceerde MKB- of AI-les. Optimaliseer voor echte vakinhoudelijke gesprekken en nuttige tegenvoorbeelden, niet voor kale reactieaantallen. Onderzoek blijft hypothese, nooit algoritmegarantie.';
    }
    const dailyTextStructure=linkedinDailyTextStructure({channel:pending.channel,runDate,experimentOwner:linkedinDocumentWindow?'ORIGINAL_LINKEDIN_DOCUMENT_FORMAT':companyImageWindow?'ORIGINAL_COMPANY_IMAGE_FORMAT':editorialExperiment.owner});
    const textEditorialBrief=linkedinTextEditorialBrief(pending.channel,dailyTextStructure);
    if(textEditorialBrief) {
      editorialSystem += ' Volg de meegegeven redactiebrief voor de huidige tekstpost. Gebruik het posttype, de leesbare vormgeving en het lezersinzicht. Neem interne rubrieknamen en meetdoelen nooit over in de post. Bronregels en gecontroleerde tests hebben voorrang.';
    }
    if(dailyTextStructure) editorialSystem += ' Pas de volgende opbouw toe als de bron die draagt. Behoud de kanaalregels en maak de keuze natuurlijk voor de lezer. '+dailyTextStructure.instruction;
    if(pending.channel==='linkedin_personal') editorialSystem += personalLengthInstruction;
    if(pending.channel==='linkedin_personal'||pending.channel==='linkedin_company') {
      editorialSystem += ' Zet bij een nieuwe gedachte een witregel en houd samenhangende zinnen bij elkaar. Kies de opbouw die bij de bron past: een concrete keuze, een korte situatie of een bruikbare les. Laat interne opmerkingen over bronbewijs en goedkeuring en classificatiekoppen voor feit, mening, voorbeeld of gevolg weg uit de openbare tekst. Houd noodzakelijke nuance in gewone zinnen. Formuleer een voorbeeld of verwachte uitkomst waar nodig als mogelijkheid.';
    }
    if(linkedinDocumentForPreparation) editorialSystem += ' De gekozen carrousel wordt later deterministisch opgebouwd uit exact deze volledig goedgekeurde tekst. Schrijf natuurlijke, zelfstandig leesbare alinea’s met dezelfde eigen auteursblik of hetzelfde ondernemersprobleem. Voeg geen slide-instructies, paginanummers, ontwerplabels, extra feiten of aparte PDF-copy toe.';
    if(linkedinDocumentRepair) editorialSystem += ' EENMALIG DOCUMENTHERSTEL: herstel alleen de concrete private kopij/layoutfout in linkedin_document_copy_repair. Houd exact dezelfde geverifieerde bron, betekenis en kanaalstem. Gebruik natuurlijke alinea’s met een korte complete openingsgedachte en intacte slotgedachte; splits een te lange gedachte zonder feiten toe te voegen. Gebruik bij een niet-renderbaar teken gewone passende Nederlandse woorden, nooit stilzwijgend schrappen of nieuwe claims. Vul een te korte bron niet met verzonnen inhoud. Noem de foutcode, techniek of herstelopdracht nooit publiek. Dit is nieuwe conceptkopij; alle tekst- en documentreviews moeten opnieuw slagen.';
    if(originalEditorialBrief) editorialSystem += ' Gebruik de meegeleverde original_editorial_strategy als brongebonden redactionele invalshoek voor de tekst. Bij een goedgekeurde afbeelding blijft de tekst zelfstandig begrijpelijk. Voeg geen extra experiment, nieuwe feitelijke claim of verkoopbrug toe. Bestaande waarheids- en reviewregels hebben voorrang. Noem de interne pillar of experimentmodus niet in de openbare tekst.';
    if(companyChecklist) editorialSystem += ' De afbeelding bevat drie vragen over hetzelfde bedrijfsprobleem. Maak de tekst zelfstandig leesbaar en sluit inhoudelijk aan bij company_checklist. Presenteer die vragen als praktische suggesties en verzin geen feiten of resultaten.';
    const personalEnglish = pending.channel==='linkedin_personal' && isEnglishPersonalPerspective(personalSource?.evidence||{});
    // One complete English brief. Mixing it with the Dutch instructions above gives mixed prose.
    if(personalEnglish) editorialSystem = PERSONAL_ENGLISH_EXPERTISE_PROMPT;
    // Original editor owns the brief; source guidance never overrides hard gates or issues a delivery claim.
    stage = 'artifact-ai';
    if(resolvedMira?.kind==='approved_frozen_library_mapping')resolvedMira=bindMiraGrowthExperiment(resolvedMira,{runDate,measured:measuredNextPostTest,creative:creativeExploration});
    const miraContext=resolvedMira?miraResolvedEvidence(resolvedMira):null;
    const artifactInput={channel:pending.channel,linkedin_document_copy_repair:linkedinDocumentRepair?{failure_code:linkedinDocumentRepair.claim.failure_code,rejected_body:linkedinDocumentRepair.rejected_body,source_id:linkedinDocumentRepair.claim.source_id,source_revision:linkedinDocumentRepair.claim.source_revision}:null,linkedin_text_editorial_brief:textEditorialBrief,original_editorial_strategy:originalEditorialBrief,...(companyChecklist?{company_checklist:{title:companyChecklist.title,questions:companyChecklist.questions}}:{}),editorial_quality_review:pending.channel==='blog'?pending.delivery_evidence?.blog_quality_repair?.quality_review||null:null,brief:companyBrief||recommendation?.reason||pending.delivery_evidence?.content_brief||pending.rationale,recommendation:companyRecommendationView,mira_entrepreneur_context:miraContext?{...miraContext,canonical_mira_reference_id:MIRA_MASTER_REFERENCE_ID,canonical_mira_reference_url:MIRA_MASTER_REFERENCE_URL}:null,
      editorial_council:editorialCouncil,commercial_feedback:commercialFeedback,verified_brand_content_learnings:verifiedBrandLearnings,post_performance_model:postPerformanceModel,measured_next_post_test:measuredNextPostTest,editorial_exploration:creativeExploration,editorial_experiment_owner:editorialExperiment.owner,linkedin_loop:linkedinLoop,tracking_url:companyTrackingUrl,recent_company_posts:pending.channel==='linkedin_company'?recentCompanyPosts.map(x=>x.slice(0,850)).slice(0,15):null,recent_personal_post_patterns:pending.channel==='linkedin_personal'?recentPersonalPosts.map(x=>({opening:x.slice(0,180),ending:x.slice(-180)})).slice(0,12):null,verified_personal_source:pending.channel==='linkedin_personal'?personalSource:null,entrepreneur_problem_sources:problemContextChannel?personalEntrepreneurProblemSources:null,entrepreneur_problem_context_status:problemContextChannel?(personalEntrepreneurProblemSources.length?'SOURCE_CONTEXT_ONLY':'NO_VALID_EXTERNAL_CONTEXT'):null,instagram_media_proof:pending.channel==='instagram_company'?instagramProof:null,active_rules:rules};
    if(pending.channel==='linkedin_personal'){
      // Prevent commercial and brand intelligence from contaminating a verified life story.
      for(const field of ['post_performance_model','commercial_feedback','verified_brand_content_learnings','measured_next_post_test','linkedin_loop','tracking_url','recent_company_posts','editorial_council','editorial_exploration','editorial_experiment_owner'])
        (artifactInput as any)[field]=null;
    }
    let artifact:any;
    let generationProvider='OpenAI';
    let generationModel=gov.model_id;
    let fallbackReason:string|null=null;
    if(pending.channel==='instagram_company'&&resolvedMira?.kind==='approved_source_led'){
      artifact={title:resolvedMira.title,body:miraResolvedCaption(resolvedMira),cta:resolvedMira.cta,hook_type:'Herkenbare situatie',focus_keyword:resolvedMira.focus_keyword,meta_description:resolvedMira.meta_description};
      generationProvider='approved-frozen-source';
      generationModel='mira-source-led-deterministic-v1';
    }else{
    try {
      if(!apiKey)throw new Error('AI_KEY_UNAVAILABLE');
      const initialBudget=pending.channel==='blog'?4800:1800;
      try {
        artifact=await callAI(apiKey,gov.model_id,editorialSystem,artifactInput,artifactTool,initialBudget,(pending.channel==='linkedin_personal'||pending.channel==='linkedin_company')?'low':undefined);
      } catch(firstError) {
        if(!(firstError instanceof AIProviderIncompleteOutputError))throw firstError;
        const retryBudget=largerArtifactTokenBudget(initialBudget);
        console.warn('ORCHESTRATOR_ARTIFACT_OUTPUT_BOUNDED_RETRY',pending.channel,gov.model_id,initialBudget,retryBudget);
        artifact=await callAI(apiKey,gov.model_id,editorialSystem,artifactInput,artifactTool,retryBudget,(pending.channel==='linkedin_personal'||pending.channel==='linkedin_company')?'low':undefined);
      }
    } catch(error) {
      if(!composioFallbackEligible(error))throw error;
      const {data:fallbackGov,error:fallbackGovError}=await db.from('brain_ai_governance_registry')
        .select('model_id,provider,approved,lifecycle_status')
        .eq('tenant_id','canonical').eq('use_case_id','supabase-bg-composio-content-fallback-v1').maybeSingle();
      if(fallbackGovError||!fallbackGov||fallbackGov.approved!==true||fallbackGov.lifecycle_status!=='ACTIVE'||fallbackGov.provider!=='Composio/Groq')throw error;
      generationProvider='Composio/Groq';
      generationModel=clean(fallbackGov.model_id);
      fallbackReason=clean((error as Error)?.message).slice(0,240);
      artifact=await callComposioArtifact(db,generationModel,editorialSystem,artifactInput,pending.channel==='blog'?4800:1800);
    }
    }
    let bodyText = clean(artifact.body);
    if (pending.channel === 'linkedin_personal' || pending.channel === 'linkedin_company') bodyText = compactLinkedInCommentary(bodyText);
    if (pending.channel==='instagram_company') {
      // One approved frozen source controls this story, caption and exact video.
      bodyText=miraResolvedCaption(resolvedMira);
      const check:any=validateResolvedMiraCaptionForDelivery(runDate,bodyText,miraContext,resolvedMira);
      if(!check.ok)throw new Error(check.reason);
      const expectedScene=clean(resolvedMira.scene||resolvedMira.problem?.scene);
      const sceneValid=clean(instagramProof?.mira_entrepreneur_scene)===expectedScene;
      const candidateValid=resolvedMira.kind==='approved_source_led'
        ? (instagramProof?.mira_source_led===true && clean(instagramProof?.media_url)===resolvedMira.asset_url)
        : clean(instagramProof?.mira_business_problem_id)===clean(resolvedMira.problem?.id);
      if(!sceneValid||!candidateValid)throw new Error('MIRA_VISUAL_STORY_MISMATCH_REQUIRE_NEW_MATCHED_MEDIA');
    }
    if (pending.channel==='linkedin_personal') {
      let editorialViolations=personalEditorialViolations(bodyText,{...(personalSource?.evidence||{}),recentPersonalPosts});
      // One source-grounded editorial rewrite is allowed before final rejection.
      // This is not a publication bypass: all existing hard gates run again.
      const personalTruthViolation=!personalFinalCopyValid(bodyText,personalSource?.evidence||{});
      if ((editorialViolations.length||personalTruthViolation) && generationProvider==='OpenAI' && apiKey) {
        // The original full editorialSystem is several independent channel, experiment and
        // governance instructions; repeating it during repair kept producing contradictory prose.
        // This bounded retry is not an alternate publisher or quality-policy override.
        const correctionPrompt = personalEnglish ? PERSONAL_ENGLISH_CORRECTION_PROMPT : (personalSource?.evidence?.ai_native_builder_story_verified===true
            ? ('Je bent eindredacteur voor een authentieke Nederlandstalige LinkedIn-post van een ondernemer. '
          + 'Antwoord uitsluitend via het verplichte JSON-artifact met exact dezelfde velden. Schrijf de body '
          + 'in een natuurlijke lengte en alinea-indeling passend bij de eigen, geverifieerde gebeurtenis. '
          + 'Laat Arthurs eigen geverifieerde keuze of ervaring vanaf de opening inhoudelijk leiden en maak het ondernemersdilemma daarin herkenbaar. '
          + 'Een ik-token in algemene adviestekst of een klantcitaat volstaat niet. Vertel één eigen, controleerbaar bouwmoment '
          + 'uit verified_personal_source, daarna oorzaak, zakelijk gevolg en menselijke les. '
          + 'Alleen feiten uit de geverifieerde bron; verzin nooit klanten, acties, geldbedragen, successen of emoties. '
          + 'Gebruik geen internestatuscijfers, technische architectuurtermen, opsommingen, kopjes, links, emoji of sales-CTA. '
          + 'Eindig natuurlijk met een echte pointe, technische afweging of les; vraag alleen iets specifieks wanneer die vraag inhoudelijk oprecht en nuttig is, maar verplicht nooit een slotvraag of vaste formule. '
          + 'De vorige afgekeurde tekst is alleen foutcontext, geen feitelijke bron. '
          + 'Bij onvoldoende geverifieerde nieuwe feiten: verzin niets; de bestaande redactiecontrole wijst dan af. '
          + 'Controleer de waarheid, leesbaarheid, variatie en inhoudelijke gesprekswaarde, zonder vast woordquotum. '+PERSONAL_TRUSTED_ADVISOR_DIRECTION_20261120)
            : personalPerspective
              ? ('Je bent eindredacteur van Arthurs authentieke persoonlijke trusted-advisor-visie. Gebruik alleen verified_personal_source, niet de afgekeurde draft als feit. Eén eigen aantoonbare mening, afweging of onderzoeksinzicht, in de ik-vorm. Onderzoek van derden is uitdrukkelijk externe context, geen zelf meegemaakte ervaring. Beschrijf geen niet-bewezen klantgesprek, resultaat of uitgevoerde functionaliteit. Laat Arthurs eigen onderbouwde afweging vanaf de opening het verhaal dragen; maak het ondernemersdilemma vanuit die keuze herkenbaar. Een ik-token in algemene adviestekst of een klantcitaat volstaat niet. Houd feit, mening, hypothese en bronbewijs als redactierubrieken intern; schrijf noodzakelijke onzekerheid in natuurlijke zinnen. Geen technische interne status, verzonnen succes, marketing, service-overzicht, sales-CTA, link, emoji, hashtag of verplichte vraag. Antwoord uitsluitend in hetzelfde JSON-artifact. '+PERSONAL_TRUSTED_ADVISOR_DIRECTION_20261120)
              : PERSONAL_LIFE_CORRECTION_PROMPT)+personalLengthInstruction;
        const revisionInput={
          channel:'linkedin_personal',
          verified_personal_source:personalSource,
          recommendation:recommendation ? {reason:recommendation.reason,topic_key:recommendation.topic_key,evidence:recommendation.evidence} : null,
          rejected_draft:bodyText,
          recent_personal_post_patterns:recentPersonalPosts.map(x=>({opening:x.slice(0,180),ending:x.slice(-180)})).slice(0,12),
          editorial_rejection_codes:[...editorialViolations.map((item:any)=>item.code),
            ...(personalTruthViolation?['PERSONAL_FINAL_COPY_TRUTH_INVARIANT_FAILED']:[])]
        };
        // Editorial revisions need the same bounded truncation recovery as the
        // initial structured artifact. No retry for rejected prose, identity,
        // schema, authorization or provider HTTP errors.
        const revision=await retryIncompleteEditorialDraft(
          (budget:number)=>callAI(apiKey,gov.model_id,correctionPrompt,revisionInput,artifactTool,budget,'low'),
          2400,(error:unknown)=>error instanceof AIProviderIncompleteOutputError,
          largerArtifactTokenBudget,
          (first:number,next:number)=>console.warn('PERSONAL_EDITORIAL_TRUNCATED_BOUNDED_RETRY',gov.model_id,first,next)
        );
        const revisedText=compactLinkedInCommentary(clean(revision?.body));
        if (revisedText
          && personalEditorialViolations(revisedText,{...(personalSource?.evidence||{}),recentPersonalPosts}).length===0
          && personalFinalCopyValid(revisedText,personalSource?.evidence||{})) {
          bodyText=revisedText;
          artifact={...artifact,...revision,body:revisedText};
          editorialViolations=[];
        }
      }
      const firstPersonViolations=personalFirstPersonCopyViolations(bodyText,personalSource?.evidence||{},runDate);
      if(firstPersonViolations.length)throw new Error('PERSONAL_VERIFIED_OWN_STORY_REQUIRED:'+firstPersonViolations.join(','));
      if(editorialViolations.length) throw new Error('PERSONAL_EDITORIAL_CONTRACT_FAILED:'+editorialViolations.map(x=>x.code).join(','));
      if(!personalFinalCopyValid(bodyText,personalSource?.evidence||{})) throw new Error('PERSONAL_FINAL_COPY_TRUTH_INVARIANT_FAILED');
    }
    if(pending.channel==='blog'){
      bodyText=normalizeBlogMarkdownBlocks(bodyText);
      artifact={...artifact,body:bodyText};
      let violations=blogReaderReadyViolations({...artifact,body:bodyText,run_date:runDate});
      if(violations.length && generationProvider==='OpenAI' && apiKey){
        const revised=await callAI(apiKey,gov.model_id,
          editorialSystem+' EINDREDACTIE HERZIEN: de vorige versie bevat geen lezersklare tekst ('+violations.join(', ')+'). Schrijf een geheel afgerond publiek artikel zonder uitgeversinstructies, met een duidelijke ondernemerstitel, ten minste drie ## koppen en een passende lezers-CTA. Gebruik uitsluitend de al gevalideerde recommendation-evidence. RVO bevestigt: Circular Plastics NL (CPNL) 2026 was alleen open van 21 april tot en met 6 oktober 2026. Op '+runDate+' mag je deze gesloten regeling niet presenteren als komende aanvraag of forecast-opening. Gebruik bij deze bestaande bron slechts correcte historische informatie en een actuele, aantoonbaar uitvoerbare volgende stap; anders moet de publicatie worden afgekeurd. Kies een feitelijke titel die een voorbije indienperiode niet als toekomst presenteert. Maak geen onbewezen claims en geef geen technisch release- of SEO-werk aan de lezer.',
          {...artifactInput,rejected_draft:bodyText,editorial_rejection_codes:violations},artifactTool,6500);
        const revisedBody=normalizeBlogMarkdownBlocks(clean(revised?.body));
        if(blogReaderReadyViolations({...revised,body:revisedBody,run_date:runDate}).length===0){
          artifact={...artifact,...revised,body:revisedBody};
          bodyText=revisedBody;
          violations=[];
        }
      }
      if(violations.length)throw new Error('BLOG_READER_READY_CONTRACT_FAILED:'+violations.join(','));
    }
    if (pending.channel==='linkedin_company') {
      if (!companyTrackingUrl || !bodyText.includes(companyTrackingUrl)) bodyText=`${bodyText}\n\n${companyTrackingUrl}`;
      if (/printer|08:07|08:10|cyaan/i.test(bodyText) && clean(recommendation?.topic_key).toLowerCase().includes('linkedin_personal')) throw new Error('COMPANY_PERSONAL_CONTENT_LEAK_BLOCKED');
      let editorialViolations=companyEditorialViolations(bodyText,{recentPosts:recentCompanyPosts});
      if(editorialViolations.length && generationProvider==='OpenAI' && apiKey) {
        const revision=await callAI(apiKey,gov.model_id,editorialSystem+
          ' HERSCHRIJF VOOR PUBLICATIE: afgekeurd op '+editorialViolations.map((v:any)=>v.code).join(', ')+
          '. Maak één geheel nieuwe zakelijke LinkedIn-post van 100–135 woorden en maximaal 1.450 tekens: de eerste 140 tekens tonen een herkenbare zakelijke frictie en concreet belang; daarna situatie, oorzaak, gevolg en bruikbaar advies. Geen rapportkoppen, internestatus-tellers, assurance, amber, actieve loops, modelcijfers, technisch jargon of eerder onderwerp. Voeg tracking_url exact één keer toe. Geen verzonnen bewijs.',
          {...artifactInput,rejected_draft:bodyText,editorial_rejection_codes:editorialViolations.map((v:any)=>v.code)},artifactTool,2400);
        let revised=compactLinkedInCommentary(clean(revision?.body));
        if(revised && companyTrackingUrl && !revised.includes(companyTrackingUrl)) revised+=`\n\n${companyTrackingUrl}`;
        const revisedViolations=companyEditorialViolations(revised,{recentPosts:recentCompanyPosts});
        if(revised && revisedViolations.length===0) {
          bodyText=revised;artifact={...artifact,...revision,body:revised};editorialViolations=[];
        }
      }
      if(editorialViolations.length){const rejectedRecommendationId=clean(recommendation?.recommendation_id);if(rejectedRecommendationId){try{await db.from('powerhouse_content_recommendations').update({status:'skipped',updated_at:new Date().toISOString()}).eq('recommendation_id',rejectedRecommendationId).eq('status','suggested');}catch(skipError){console.warn('COMPANY_REJECTED_SOURCE_SKIP_FAILED',String((skipError as any)?.message||skipError).slice(0,120));}}const diag=`|words=${bodyText.split(/\s+/u).filter(Boolean).length}|chars=${[...bodyText].length}|head=${bodyText.replace(/\s+/gu,' ').slice(0,120)}|ctx=anchor:${clean(companyLedgerAnchor?.topic_key)||'none'};sources:${personalEntrepreneurProblemSources.length};rec:${clean(recommendation?.recommendation_type)};input_chars:${JSON.stringify(artifactInput).length};brief_head:${clean((artifactInput as any)?.brief).slice(0,60)}`;throw new Error('COMPANY_EDITORIAL_CONTRACT_FAILED:'+editorialViolations.map((v:any)=>v.code).join(',')+diag);}
    }
    const finalTextHash = await digest(bodyText);
    const personalEvidence = pending.channel==='linkedin_personal' ? {...(personalSource.evidence||{}),content_id:clean(personalSource.evidence?.content_id)||`${runDate}:linkedin_personal`,calendar_date:runDate,
      channel_id:PERSONAL_CHANNEL,channel_kind:'linkedin_personal',identity_contract:PERSONAL_CONTRACT,identity_gate_version:PERSONAL_GATE,
      personal_truth_verified:personalSource.evidence?.personal_truth_verified===true,
      observational_personal_theme_verified:personalSource.evidence?.observational_personal_theme_verified===true,
      public_theme_source_verified:personalSource.evidence?.public_theme_source_verified===true,
      first_person_claims_present:personalSource.evidence?.first_person_claims_present===false?false:true,
      ai_native_builder_policy:personalSource.evidence?.ai_native_builder_story_verified===true?PERSONAL_AI_NATIVE_POLICY:null,
      ai_native_builder_story_verified:personalSource.evidence?.ai_native_builder_story_verified===true,
      build_event_verified:personalSource.evidence?.build_event_verified===true,
      personal_life_only_policy:personalProfessional?null:PERSONAL_LIFE_ONLY_POLICY,
      personal_life_only_verified:!personalProfessional,
      prediction_lineage_present:true,prior_prediction_decision_id:`decision:${runDate}:linkedin_personal`,publication_intent:'publish',final_text_hash:finalTextHash} : null;
    const instagramEvidence = pending.channel==='instagram_company' ? {...instagramProof,exact_final_media_proven:true,final_media_sha256:instagramProof.final_media_sha256,media_url:instagramProof.media_url,mira_gate_passed:true} : null;
    const artifactType = pending.channel==='blog'?'blog':pending.channel==='instagram_company'?'instagram_post':'linkedin_post';

    stage = 'write-artifact';
    const artifactPayload={run_date:runDate,channel:pending.channel,artifact_type:artifactType,title:clean(artifact.title),body:bodyText,cta:clean(artifact.cta),
      content_brief:recommendation?.reason||pending.delivery_evidence?.content_brief||pending.rationale,generation_evidence:{commercial_feedback:commercialFeedback,post_performance_model:postPerformanceModel,original_editorial_strategy:originalEditorialDecision?{...originalEditorialDecision,receipt_state:originalEditorialBrief?'DRAFT_CONTEXT_ONLY':'NO_NEW_EDITORIAL_SELECTION',draft_body_sha256:await digest(bodyText),learningApplied:false,authorizesPublication:false}:null,commercial_feedback_use:resolvedMira?.growth_experiment?'SINGLE_FROZEN_CAPTION_HYPOTHESIS_APPLIED':generationProvider==='approved-frozen-source'?'AVAILABLE_NOT_CONSUMED_BY_FROZEN_ARTIFACT':'MODEL_INPUT_CONTEXT_ONLY',model:generationModel,provider:generationProvider,primary_model:gov.model_id,fallback_reason:fallbackReason,orchestrator:VERSION,hook_type:clean(artifact.hook_type),focus_keyword:clean(artifact.focus_keyword),meta_description:clean(artifact.meta_description),
      ...(pending.channel==='linkedin_company'?{company_ledger_topic:companyLedgerAnchor?.topic_key||null,refused_ledger_topics:refusedLedgerTopics}:{}),
      daily_text_structure_draft:dailyTextStructure?.key||null,
      linkedin_text_editorial_brief_draft:textEditorialBrief,
      ...(companyImageForPreparation?{linkedin_image_preparation_intent:companyImageForPreparation}:{}),
      ...(linkedinDocumentForPreparation?{linkedin_document_preparation_intent:{contract:'LINKEDIN-APPROVED-COPY-DOCUMENT-INTENT-v1',
        ...linkedinDocumentForPreparation,run_date:runDate,channel:pending.channel,final_text_hash:finalTextHash,
        template_version:'LINKEDIN-APPROVED-COPY-PDF-v1',editorial_format:'carrousel'}}:{}),
      measured_next_post_test:measuredNextPostTest,editorial_exploration:creativeExploration,editorial_experiment_owner:editorialExperiment.owner,linkedin_loop:linkedinLoop,personal_observational_length_draft:personalObservational&&generationProvider!=='approved-frozen-source'?personalLengthDraftReceipt(personalLengthDecision,bodyText):null,source_freshness_fallback:sourceFreshnessFallback,
      blog_quality_repair:blogRepairClaim?{contract:blogRepairClaim.contract,rejected_body_sha256:blogRepairClaim.rejected_body_sha256,rejection_codes:blogRepairClaim.rejection_codes,recommendation_id:blogRepairClaim.recommendation_id,requested_at:blogRepairClaim.requested_at,quality_review_id:blogRepairClaim.quality_review?.review_id||null}:null,seo_slug:pending.channel==='blog'?pending.delivery_evidence?.blog_quality_repair?.seo_slug||null:null,
      recommendation_id:recommendation?.recommendation_id||null,
      daily_winner_recommendation_id:pending.channel==='instagram_company'?instagramWinner?.recommendation_id||null:null,
      daily_winner_score_version:pending.channel==='instagram_company'?instagramWinner?.score_version||null:null,
      daily_winner_format:pending.channel==='instagram_company'?instagramWinner?.selected_format||null:null,
      final_copy_approved:pending.channel==='linkedin_company'||pending.channel==='linkedin_personal',editorial_policy_version:pending.channel==='linkedin_personal'?PERSONAL_EDITORIAL_POLICY:pending.channel==='linkedin_company'?COMPANY_EDITORIAL_POLICY:pending.channel==='blog'?BLOG_READER_READY_POLICY:null,automated_blog_reader_ready:pending.channel==='blog'?blogReaderReadyViolations({...artifact,body:bodyText,run_date:runDate}).length===0:null,identity_gate_evidence:personalEvidence,instagram_media_proof:instagramEvidence,...(miraContext||{})},status:'content_ready',updated_at:new Date().toISOString()};
    const decisionPayload={state:'content_ready',delivery_evidence:{...(pending.delivery_evidence||{}),
      daily_winner_recommendation_id:pending.channel==='instagram_company'?instagramWinner?.recommendation_id||null:pending.delivery_evidence?.daily_winner_recommendation_id||null,
      daily_winner_score_version:pending.channel==='instagram_company'?instagramWinner?.score_version||null:pending.delivery_evidence?.daily_winner_score_version||null,
      daily_winner_format:pending.channel==='instagram_company'?instagramWinner?.selected_format||null:pending.delivery_evidence?.daily_winner_format||null,
      identity_gate_evidence:personalEvidence,instagram_media_proof:instagramEvidence},updated_at:new Date().toISOString()};
    if(linkedinDocumentRepair){
      await persistLinkedInDocumentCopyRepair(directSql,runDate,pending.channel,linkedinDocumentRepair,artifactPayload,decisionPayload,{digest,
        verifySource:(source:any)=>pending.channel==='linkedin_personal'?validPersonalSource(source):recommendationEligible(source,pending.channel)});
    }else if(pending.channel==='blog'&&blogRepairClaim){
      await persistRepairedBlog(db,runDate,blogRepairClaim,artifactPayload,decisionPayload);
    }else{
      const aw=await db.from('powerhouse_content_artifacts').upsert(artifactPayload);if(aw.error)throw new Error('ARTIFACT_WRITE_FAILED');
      const dw=await db.from('powerhouse_channel_decisions').update(decisionPayload).eq('run_date',runDate).eq('channel',pending.channel).eq('state','decided');if(dw.error)throw new Error('DECISION_STATE_WRITE_FAILED');
    }
    try { await db.from('bg_gezondheid').insert({gemeten_op:new Date().toISOString(),onderdeel:'powerhouse-content-orchestrator',soort:'edge-function',status:'ok',detail:`artifact-generated:${pending.channel}`.slice(0,400),gegevens:{runDate,version:VERSION,channel:pending.channel}}); } catch (healthError) { console.error('ORCHESTRATOR_OK_HEALTH_WRITE_FAILED',clean((healthError as Error)?.message||healthError).slice(0,160)); }
    return json({ok:true,runDate,generated:true,channel:pending.channel,title:artifact.title,executor_capabilities,personal_truth_verified:pending.channel==='linkedin_personal'?true:null});
  } catch (error) {
    const message = String((error as Error)?.message||error).slice(0,500);
    console.error('ORCHESTRATOR_ERROR',stage,message);
    // A failed text generation has no provider publication side-effect. Cool down only
    // that channel, so another due channel can progress without lowering any content,
    // identity, authorization or publication gate. The canonical executor stays active.
    if(linkedinDocumentRepair){
      try{await failLinkedInDocumentCopyRepair(directSql,runDate,linkedinDocumentRepair.row.channel,linkedinDocumentRepair,message);}
      catch(repairError){console.error('LINKEDIN_DOCUMENT_COPY_REPAIR_BLOCK_WRITE_FAILED',clean((repairError as Error)?.message));}
    }else if (stage === 'artifact-ai' && selectedGeneration) {
      try {
        const prior = selectedGeneration.evidence?.artifact_generation_failure;
        const failure = contentGenerationCooldown(message, Date.now(), Number(prior?.attempts||0));
        if(selectedGeneration.channel==='blog'&&blogRepairClaim){
          await persistBlogRepairFailure(db,runDate,blogRepairClaim,failure);
        }else{
        // An English post that keeps failing its own rules must not cost the day:
        // after three attempts the verified Dutch reserve of the same day takes over.
        const reserve=selectedGeneration.channel==='linkedin_personal'&&failure.classification==='GENERATION_OR_EDITORIAL_RETRY'&&Number(failure.attempts)>=3
          ? await rotateFailedEnglishSource(db,runDate,selectedGeneration.evidence) : null;
        await db.from('powerhouse_channel_decisions').update({
          delivery_evidence: {
            ...selectedGeneration.evidence,
            generation_retry_after: reserve?null:failure.retry_after,
            artifact_generation_failure: reserve?null:failure,
            ...(reserve||{})
          },
          updated_at: new Date().toISOString()
        }).eq('run_date',runDate).eq('channel',selectedGeneration.channel).eq('state','decided');
        }
      } catch (recoveryError) {
        console.error('ORCHESTRATOR_CHANNEL_COOLDOWN_WRITE_FAILED',
          clean((recoveryError as Error)?.message||recoveryError).slice(0,160));
      }
    }
    try { await db.from('bg_gezondheid').insert({gemeten_op:new Date().toISOString(),onderdeel:'powerhouse-content-orchestrator',soort:'edge-function',status:'fout',detail:`${stage}:${message}`.slice(0,400),gegevens:{runDate,version:VERSION,stage}}); } catch {}
    return json({ok:false,error:'ORCHESTRATOR_INTERNAL_ERROR',stage,runDate},500);
  }
});
