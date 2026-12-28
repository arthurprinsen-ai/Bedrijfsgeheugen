import {assessHumanOutreachCopy,inferObservedOutreachIntent,classifyFounderOutreachSegment,hasDocumentedCommercialEmailAuthority} from '../_shared/outreach-human-copy-guard.mjs';
import {loadContentFeedback as loadContentFeedback_raw,CONTENT_FEEDBACK_GUIDE} from '../_shared/content-feedback-context.mjs';
import {composerQualityProvenance,composerSourcePreflight,relationshipFact} from '../_shared/composer-quality-provenance.mjs';
import {sourceVerifiedComposerHandoff} from '../_shared/verified-research-composer-handoff.mjs';
import {buildEditorialCouncilBrief} from '../_shared/editorial-council-context.mjs';
import {selectCooledDownActionIds} from '../_shared/composer-failure-cooldown.mjs';
const loadContentFeedback:(...args:any[])=>any=loadContentFeedback_raw;
import { createClient } from 'npm:@supabase/supabase-js@2';

const CONTRACT='powerhouse-human-commercial-message-composer-v2';
const clean=(v:unknown)=>String(v??'').trim();
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
async function secret(db:any,name:string){const e=Deno.env.get(name);if(e)return clean(e);const {data}=await db.rpc('bg_geheim',{p_naam:name});return clean(data);}
async function sha256(v:string){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function words(v:string){return clean(v).split(/\s+/).filter(Boolean).length;}
function questions(v:string){return (v.match(/\?/g)||[]).length;}
function normalize(v:string){return clean(v).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[‐‑‒–—―]/g,'-').replace(/[^a-z0-9%€$£@._+\-\s]/g,' ').replace(/\s+/g,' ').trim();}
function extractJson(text:string){const t=clean(text);try{return JSON.parse(t);}catch{}const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a>=0&&b>a){try{return JSON.parse(t.slice(a,b+1));}catch{}}throw new Error('AI_JSON_INVALID');}
const banned=[/ik zag (je|jouw) profiel/i,/we zijn al een tijd verbonden/i,/just following up/i,/even opvolgen/i,/heb je mijn (mail|bericht)/i,/ik heb nog niets gehoord/i,/in het huidige digitale landschap/i,/revolutionair/i,/game.?changer/i,/mis deze kans niet/i,/laatste kans/i,/synergie/i,/boek (hier|nu).*(agenda|meeting|afspraak)/i,/calendly\.com/i,/\b(inspirerend|indrukwekkend|geweldig|fantastisch|super interessant|mooi om te zien|goed om te zien|gaaf om te zien)\b[!.]?/i,/\bveel (bedrijven|organisaties|founders|ondernemers|teams|mkb.?bedrijven)\b/i,/\bals (founder|oprichter|directeur|eigenaar|mede.?oprichter) merk ik\b/i];
function numberClaims(text:string){return [...text.matchAll(/\b\d+(?:[.,]\d+)?%?\b/g)].map(x=>x[0]);}
function canonicalNumber(v:string){const raw=clean(v).replace(/%/g,'').replace(',','.');const n=Number(raw);return Number.isFinite(n)?String(n)+(clean(v).endsWith('%')?'%':''):normalize(v);}
function quality(action:any,plan:any,out:any,history:any[]=[]){
  const msg=clean(out?.message),subject=clean(out?.subject),anchor=clean(out?.personalization_anchor);
  const max=Number(plan?.max_words||100),channel=clean(action.channel_norm);
  const ev=action?.evidence||{},pub=ev?.public_source_evidence?.evidence||{};
  const humanContext={
    person_name:action.person_name,company_name:action.company_name,role:action.role,source_url:action.source_url,
    headline:ev?.headline,summary:ev?.summary,
    public_source_evidence:ev?.public_source_evidence,
    public_headline:pub?.headline,public_summary:pub?.summary,
    inbound_message:ev?.inbound?.message,reply_text:ev?.reply_text,last_message:ev?.last_message,
    action_reason:action.reason,
    relationship_evidence:ev?.relationship_evidence
  };
  const sourceSpecificContext={
    headline:ev?.headline,summary:ev?.summary,
    public_headline:pub?.headline,public_summary:pub?.summary,
    public_source_evidence:ev?.public_source_evidence,
    inbound_message:ev?.inbound?.message,reply_text:ev?.reply_text,last_message:ev?.last_message,
    relationship_fact:relationshipFact(action).text,
    relationship_evidence:ev?.relationship_evidence
  };
  const context=normalize(JSON.stringify(humanContext));
  const sourceContext=normalize(JSON.stringify(sourceSpecificContext));
  const contextNumbers=new Set(numberClaims(JSON.stringify(humanContext)).map(canonicalNumber));
  const machineTerms=['ai_data_digitalisation','buy_sell_ma','erp_afas_change','hot_trigger','commercial_buying_window'];const machineHits=machineTerms.filter(x=>normalize(msg).includes(x)); const humanLabelHits=[/\\btrigger\\b/i,/hot.?trigger/i,/buying.?window/i,/taxonom/i,/intent.?score/i,/commercial.?state/i].filter(r=>r.test(msg)).map(r=>'internal:'+String(r));const qCount=questions(msg),bannedHits=[...banned.filter(r=>r.test(msg)).map(r=>String(r)),...machineHits.map(x=>'machine:'+x),...humanLabelHits],nums=numberClaims(msg).filter(n=>!contextNumbers.has(canonicalNumber(n)));
  const anchorNormalized=normalize(anchor);
  const anchorMachine=!anchor||anchor.includes('_')||machineTerms.includes(anchorNormalized)||/\\b(trigger|buying window|intent score|commercial state)\\b/i.test(anchor);
  const anchorTokens=anchorNormalized.split(/\\s+/).filter(x=>x.length>=3);
  const anchorTokenHits=anchorTokens.filter(x=>sourceContext.includes(x)).length;
  const anchorOk=!!anchor&&!anchorMachine&&sourceContext.length>20&&(sourceContext.includes(anchorNormalized)||(anchorTokens.length>=2&&anchorTokenHits/anchorTokens.length>=0.8));
  const reasonNormalized=normalize(action.reason);
  const messageTokens=normalize(msg).split(/\s+/).filter((x:string)=>x.length>=4);
  const reasonEvidenceHits=messageTokens.filter((x:string)=>reasonNormalized.includes(x)).length;
  const followupEvidenceOk=plan?.play_key==='followup_new_angle'&&reasonNormalized.length>20&&reasonEvidenceHits>=3;
  const oneQuestion=plan?.cta_style==='no_question'?qCount===0:qCount<=1;
  const lengthOk=words(msg)>=8&&words(msg)<=max;
  const subjectOk=!['email','e-mail','reply_email'].includes(channel)||(words(subject)>=2&&words(subject)<=8);
  const triggerReadableOk=plan?.play_key!=='trigger_outreach'||plan?.human_readable_context===true;
  const specificOk=(anchorOk||followupEvidenceOk)&&triggerReadableOk;
  const humanCopy=['email','e-mail','reply_email'].includes(channel)?assessHumanOutreachCopy(action,plan,out):{passed:true,intent:'NOT_EMAIL',reasons:[]};
  const factsOk=nums.length===0,noBanned=bannedHits.length===0;
  const predictedTrigger=clean(action?.predicted_buying_trigger).toLowerCase();
  const irrelevantTrigger=plan?.source_trigger_relevance===false;
  let topicLeak=false;
  if(irrelevantTrigger&&/buy_sell_ma/.test(predictedTrigger)){
    const topic=/\b(m&a|merger|acquisit|overname|overnemen|verkooptraject|bedrijf verkopen|deal-readiness|due diligence)\b/i;
    topicLeak=topic.test(msg)&&!topic.test(context);
  }
  if(irrelevantTrigger&&/ai_data_digitalisation/.test(predictedTrigger)){
    const topic=/\b(ai[- /]?data|data governance|data-governance|use[- ]?cases?|governance|ai[- ]?initiatief|ai project|artificial intelligence|machine learning)\b/i;
    topicLeak=topic.test(msg)&&!topic.test(context);
  }
  const sourceSpecificEvidenceOk=composerSourcePreflight(action,plan).ok;
  const terms=(s:string)=>new Set(normalize(s).split(/\s+/).filter(x=>x.length>=5));
  const candidateTerms=terms(msg);
  const genericAsk=(s:string)=>/proces|process|overdrachtsmoment|kennis/i.test(s)&&/slimmer|verbeter|effici|voorbeeld|kost|tijd/i.test(s);
  const historicalMessages=history.map(h=>clean(h?.message_draft||h?.evidence?.sent_message_text));
  const semanticNoveltyOk=historicalMessages.every(prev=>{
    if(!prev)return false;
    const earlier=terms(prev),shared=[...candidateTerms].filter(x=>earlier.has(x)).length;
    const similarity=shared/Math.max(1,Math.min(candidateTerms.size,earlier.size));
    return similarity<0.56&&!(genericAsk(prev)&&genericAsk(msg));
  });
  const previousSentAt=Math.max(0,...history.map(h=>Date.parse(clean(h?.executed_at))||0));
  const newEvidenceAt=Date.parse(clean(ev?.public_source_evidence?.occurred_at||ev?.inbound?.occurred_at))||0;
  const newFollowupEvidenceOk=plan?.play_key!=='followup_new_angle'||(history.length>0&&newEvidenceAt>previousSentAt);
  const checks:any={semantic_novelty_ok:semanticNoveltyOk,new_followup_evidence_ok:newFollowupEvidenceOk,prior_messages_checked:history.length,source_specific_evidence_ok:sourceSpecificEvidenceOk,length_ok:lengthOk,word_count:words(msg),max_words:max,question_count:qCount,question_rule_ok:oneQuestion,banned_ok:noBanned,banned_hits:bannedHits,subject_ok:subjectOk,personalization_anchor_ok:specificOk,followup_evidence_match:followupEvidenceOk,personalization_anchor:anchor,personalization_anchor_human:!anchorMachine,trigger_human_readable_context_ok:triggerReadableOk,semantic_topic_leak_free:!topicLeak,unsupported_numeric_claims:nums,facts_ok:factsOk,one_primary_problem_declared:clean(out?.primary_problem).length>0,micro_commitment_present:plan?.cta_style==='no_question'||clean(out?.micro_commitment).length>0,human_reason_present:clean(out?.human_reason).length>0,natural_copy_ok:humanCopy.passed,natural_copy_rejections:humanCopy.reasons,observed_contact_intent:humanCopy.intent};
  const vals=[checks.source_specific_evidence_ok,checks.semantic_novelty_ok,checks.new_followup_evidence_ok,checks.length_ok,checks.question_rule_ok,checks.banned_ok,checks.subject_ok,checks.personalization_anchor_ok,checks.personalization_anchor_human,checks.trigger_human_readable_context_ok,checks.semantic_topic_leak_free,checks.facts_ok,checks.one_primary_problem_declared,checks.micro_commitment_present,checks.human_reason_present,checks.natural_copy_ok];
  const score=vals.filter(Boolean).length/vals.length;
  const passed=score>=0.90&&lengthOk&&oneQuestion&&noBanned&&subjectOk&&specificOk&&!anchorMachine&&factsOk&&!topicLeak&&sourceSpecificEvidenceOk&&semanticNoveltyOk&&newFollowupEvidenceOk&&humanCopy.passed;
  return {passed,score:Number(score.toFixed(4)),checks};
}

const COMPOSIO_BASE='https://backend.composio.dev/api/v3.1';

async function anthropicGenerate(apiKey:string,model:string,system:string,allowed:any){
  const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':apiKey,'anthropic-version':'2023-06-01','content-type':'application/json'},body:JSON.stringify({model,max_tokens:900,temperature:0.35,system,messages:[{role:'user',content:JSON.stringify(allowed)}]}),signal:AbortSignal.timeout(45000)});
  const body:any=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error('ANTHROPIC_'+r.status+':'+clean(body?.error?.message).slice(0,220));
  return {text:clean((body?.content||[]).find((x:any)=>x.type==='text')?.text),provider:'Anthropic',model};
}
async function openaiGenerate(apiKey:string,model:string,system:string,allowed:any){
  const response=await fetch('https://api.openai.com/v1/responses',{
    method:'POST',headers:{'authorization':'Bearer '+apiKey,'content-type':'application/json'},
    body:JSON.stringify({model,instructions:system,input:'Antwoord uitsluitend als JSON-object. Invoer (JSON):\n'+JSON.stringify(allowed),text:{format:{type:'json_object'}}}),
    signal:AbortSignal.timeout(45000)
  });
  const body:any=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error('OPENAI_'+response.status+':'+clean(body?.error?.message).slice(0,220));
  const text=clean(body?.output_text)||clean((body?.output||[]).flatMap((item:any)=>item?.content||[]).filter((item:any)=>item?.type==='output_text').map((item:any)=>item?.text).join(''));
  if(!text)throw new Error('OPENAI_EMPTY_RESPONSE');
  return {text,provider:'OpenAI',model};
}
async function groqGenerate(composioKey:string,system:string,allowed:any){
  const model='openai/gpt-oss-120b';
  const r=await fetch(COMPOSIO_BASE+'/tools/execute/COMPOSIO_SEARCH_GROQ_CHAT',{
    method:'POST',
    headers:{'content-type':'application/json','x-api-key':composioKey},
    body:JSON.stringify({version:'latest',arguments:{
      model,temperature:0.3,max_tokens:1800,stream:false,
      messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(allowed)}]
    }}),
    signal:AbortSignal.timeout(45000)
  });
  const body:any=await r.json().catch(()=>({}));
  if(!r.ok||body?.successful!==true)throw new Error('GROQ_'+r.status+':'+clean(body?.error||body?.message||JSON.stringify(body)).slice(0,220));
  const d=body?.data||body;
  const text=clean(d?.choices?.[0]?.message?.content);
  if(!text)throw new Error('GROQ_EMPTY');
  return {text,provider:'Composio/Groq',model};
}
async function generate(db:any,anthropicKey:string,anthropicModel:string,action:any,persuasion:any,commercialFeedback:any){
  const plan=action.message_plan||{};
  const triggerRelevant=plan?.source_trigger_relevance===true;
  const rawEvidence=action?.evidence||{};
  const safeEvidence:any={
    headline:rawEvidence?.headline||null,
    summary:rawEvidence?.summary||null,
    source_url:rawEvidence?.source_url||action.source_url||null,
    public_source_evidence:rawEvidence?.public_source_evidence||null,
    relationship_evidence:rawEvidence?.relationship_evidence||null,
    inbound:rawEvidence?.inbound||null,
    reply_text:rawEvidence?.reply_text||null,
    touch_number:rawEvidence?.touch_number||null
  };
  if(triggerRelevant){
    safeEvidence.predictive_brief=rawEvidence?.predictive_brief||null;
    safeEvidence.trigger_key=rawEvidence?.trigger_key||null;
    safeEvidence.trigger_type=rawEvidence?.trigger_type||null;
  }
  // Original commercial composer owns B2B outbound. Newsletter remains a different, non-executable lane.
  const emailCouncil=/^(?:email|e-mail|email_outreach|gmail)$/i.test(clean(action.channel_norm))
    ?buildEditorialCouncilBrief({channel:'email_outreach',commercialFeedback}):null;
  const allowed={editorial_council:emailCouncil,commercial_feedback:commercialFeedback,observed_contact_intent:inferObservedOutreachIntent(action,plan),founder_audience_hypothesis:classifyFounderOutreachSegment(action),person_name:action.person_name,company_name:action.company_name,role:action.role,channel:action.channel_norm,action_type:action.action_type,source_url:action.source_url,predicted_problem:triggerRelevant?action.predicted_problem:null,predicted_buying_trigger:triggerRelevant?action.predicted_buying_trigger:null,predicted_objection:action.predicted_objection,action_reason:action.reason,evidence:safeEvidence,play:{play_key:plan.play_key,play_name:plan.play_name,objective:plan.objective,psychology:persuasion?.principles||plan.psychology,message_structure:plan.message_structure,cta_style:plan.cta_style,tone_rules:plan.tone_rules,prohibited:[...(Array.isArray(plan.prohibited)?plan.prohibited:[]),...(Array.isArray(persuasion?.do_not_use)?persuasion.do_not_use:[])],max_words:plan.max_words,source_trigger_relevance:triggerRelevant},canonical_persuasion:persuasion||null,brand_voice:plan.brand_voice,quality_contract:plan.quality_contract};
  const system='Je bent de Human Commercial Composer van Bedrijfsgeheugen. Gebruik alleen leesbare prospectcontext zoals een echte headline, samenvatting, concreet openbaar feit, eerder gesprek of relatiecontext. Toon nooit interne taxonomylabels, snake_case, scores, source keys of het woord trigger als intern systeembegrip. Schrijf als een slimme, sympathieke Nederlandse ondernemer; niet als een salesbot. Gebruik ALLEEN aangeleverde feiten. Verzin nooit persoonsdetails, gebeurtenissen, cijfers, urgentie, bewijs of problemen. Een hypothese moet hoorbaar als hypothese klinken (kan, mogelijk, ik vraag me af of). Externe AI-content of een AI-product is nooit automatisch bewijs van een intern data-, governance- of implementatieprobleem. Als source_trigger_relevance false is, negeer voorspelde problemen/triggers volledig en schrijf alleen vanuit de leesbare bron- of relatiecontext. Productwaarheid: Bedrijfsgeheugen is geen extra AI-tool, chatbot, dashboard of los adviestraject, maar helpt een ondernemer dagelijks sturen door interne en externe veranderingen te verbinden met strategie, gevolgen, besluiten, acties met eigenaar en meetbare resultaten. AI en POWERHOUSE zijn middelen onder de motorkap; presenteer geen lijst van agents, modellen of modules. Benoem dit onderscheid alleen wanneer het duidelijk aansluit op het bewezen probleem of signaal bij deze specifieke ontvanger; maak het geen standaardpitch. Geen onbewijsbare voorspelling, resultaat of claim dat alles autonoom wordt uitgevoerd. Doel: de kleinste logische commitment, niet meteen een afspraak. De rolgebaseerde founder_audience_hypothesis is slechts een redactionele indeling, geen bewezen probleemsituatie. FINANCE: cijfers, betrouwbare besluitvorming en accountability; DATA_IT_INNOVATION: technologische implementatie en beheersbaarheid; HR_OPERATIONS: kennisoverdracht en uitvoeringscontinuïteit; FOUNDER_LEADERSHIP: beslissingen, eigenaarschap en minder personenafhankelijkheid; GENERAL_UNVERIFIED: alleen concrete geverifieerde aanleiding, nooit generieke pijn claimen. Kies één onderwerp dat bij de werkelijke bron aansluit; bedenk geen problemen. Voor eerste outreach geen meetingdruk of verplichte follow-up. De kleine waarde voor de ontvanger is in de eerste mail al zichtbaar. Formuleer geen kunstmatige geruststelling als "zonder vervolgafspraak" of een belofte dat je later pas waarde levert. Verzin ook geen toestemming omdat iemand een eerstegraads LinkedIn-connectie is. Gebruik alleen echte relevante broninformatie; ontbreekt die, geef een inhoudelijk afkeurresultaat in plaats van een generieke mail. Pas exact de gekozen sales play en psychologische mechanismen toe zonder manipulatief te worden. Menselijk: korte zinnen, spreektaal, concreet, warm, licht droge humor alleen als die vanzelf past. Geen lege complimenten zoals inspirerend, indrukwekkend, geweldig of mooi om te zien. Vermijd onbewezen generalisaties zoals veel bedrijven, veel founders of veel organisaties. Als er geen echte bronpost, concrete publieke observatie of inbound/reply-context is, forceer dan geen persoonlijke boodschap: de quality gate moet die actie tegenhouden. Nooit humor ten koste van de prospect. Verboden: generieke complimenten/openingen, dienstencatalogus, AI-hype, corporate jargon, nep-schaarste, schuldgevoel bij geen reactie, agendalink, meerdere CTAs. LinkedIn-DM: maximaal 80 woorden. E-mail: maximaal het opgegeven maximum. Eén vraag maximaal. Follow-up: altijd nieuwe invalshoek; nooit even opvolgen, heb je mijn mail gezien of verwijt. Graceful close: geen vraag. DMs mogen niet eindigen als reclame voor Bedrijfsgeheugen. Geef uitsluitend JSON met keys: subject, message, personalization_anchor, fact_used, hypothesis_used, primary_problem, micro_commitment, predicted_objection, objection_response, human_reason. personalization_anchor moet een KORTE LETTERLIJKE frase zijn uit de aangeleverde context die de tekst werkelijk uniek maakt.';
  if(!anthropicKey)throw new Error('OPENAI_KEY_MISSING');
  const generated=await openaiGenerate(anthropicKey,anthropicModel,system+' '+"Voor e-mails geldt de specifieke contactintentie uit observed_contact_intent; die is gebaseerd op werkelijk contact, niet op een voorspelde verkoopscore. FIRST_CONTACT: schrijf alleen met een concreet geverifieerd inhoudelijk haakje, nooit uitsluitend een functietitel. WARM_RECONNECT: benoem alleen een bewezen bestaande relatie. FOLLOWUP_WITH_NEW_FACT: nieuw relevant feit, geen herinnering aan onbeantwoorde mail. REPLY_TO_CONTACT: antwoord op de echte vraag of zorg en geef nuttige inhoud. Houd interne analysevelden uitsluitend binnen het JSON-object; laat nooit kopjes of woorden zoals Probleem:, Observatie:, Praktische les:, Beperking:, Hypothese:, Alternatief:, verkennende hypothese, geen interne data of niets doen terugkomen in het klantbericht. Bied niet standaard twee observaties aan. Een mail van Arthur hoort te klinken alsof Arthur hem zelf kort geschreven heeft, zonder AI-agenthandtekening. Bij LINKEDIN_CONNECTION_RECONNECT is de verbinding geverifieerd in de export: maak de LinkedIn-connectie kort en natuurlijk herkenbaar (bijv. We zijn via LinkedIn verbonden), zonder een ontmoeting of eerder gesprek te insinueren. Vertel daarna in eigen woorden dat ik Bedrijfsgeheugen ben begonnen en wat ik ermee wil oplossen; voeg één inhoudelijke aansluiting bij het werk van de contactpersoon toe en sluit af met één ontspannen interessevraag. Gebruik geen recent/onlangs tenzij bekend. Voor elke e-mail: alleen de inhoud in message; geen groet of handtekening; die wordt centraal door de Gmail-verzender met logo en link toegevoegd. Vermijd lange lijsten, gedwongen verkoopdruk, verkoopclaims en technische taal. Begin met de ontvanger en waarom dit bericht voor haar/hem relevant is, niet met ons product. Voor iemand die je niet persoonlijk kent moet de tekst sympathie en nieuwsgierigheid oproepen met een echt klein, herkenbaar ondernemersinzicht of een interessante vraag, geen kunstmatige spanning, clickbait, schijnvriendelijkheid of verzonnen anekdote. Eerst menselijke verbinding, daarna één concreet inzicht en één laagdrempelige interessevraag; vraag niet meteen naar een meeting. Maak nieuwsgierigheid waar in dezelfde mail: niet alleen beloven later waarde te sturen. Vermijd functietitel als enige haak, lange bedrijfsopsommingen, AI-woorden, onbewijsbare claims, clichématige openingszinnen en generieke outreach-sjablonen. Houd de body bij voorkeur 50 tot 100 woorden en drie tot vijf spreektaalzinnen, maar houd de bestaande harde woordlimiet van de gekozen play aan. Onderwerp concreet en waarheidsgetrouw, meestal één tot vier woorden bij een drukke beslisser, zonder nep-Re:/Fwd:, misleidende urgentie of uitroeptekens. Kies op basis van de individuele bron één van deze echte invalshoeken: herkenbare vraag, kleine originele persoonlijke motivatie, verifieerbare recente ontwikkeling, inzicht dat aansluit bij het vak, of warme LinkedIn-relatie. Gebruik per mail maar één invalshoek zodat geen twee mails als hetzelfde template voelen. Laat iedere zin een reden hebben om er te staan. Sympathie wordt niet bewezen door een AI-score maar beoordeeld op echt relevant antwoordgedrag; presenteer respons nooit als omzet."+' '+CONTENT_FEEDBACK_GUIDE+(emailCouncil?' '+emailCouncil.instruction+' '+emailCouncil.editorial:''),allowed);
  return {output:extractJson(generated.text),provider:generated.provider,model:generated.model,primary_error:null};
}
// Reuse ONLY the canonical message-plan view; legacy SQL definitions of that
// view are already deployed in production but unavailable in hosted preview.
// This is a read-only recovery path inside the ORIGINAL composer, not a
// second queue, sender or scheduler. The independent source verification below
// is required before any held item reaches generation.
async function originalVerifiedSourceHeldCandidates(db:any,limit:number,channels:string[],actionIds:string[],now:string){
  if(channels.length&&!channels.some(c=>['email','e-mail'].includes(c)))return [];
  // A fixed top-50 can starve source-ready held actions forever behind
  // older unsourced items. Scan a capped, stable original-view window across
  // pages; no new sender, action, scheduler or provider call is introduced.
  const resumed:any[]=[];
  const pageSize=50,maxPages=4;
  for(let page=0;page<maxPages&&resumed.length<limit;page++){
    let q=db.from('powerhouse_commercial_message_plan_v1').select('*')
      .eq('status','waiting')
      .contains('evidence',{execution_gate:{reason:'SOURCE_SPECIFIC_EVIDENCE_REQUIRED'}})
      .order('priority',{ascending:false}).order('action_id',{ascending:true})
      .range(page*pageSize,(page+1)*pageSize-1);
    if(channels.length)q=q.in('channel_norm',channels);
    if(actionIds.length)q=q.in('action_id',actionIds);
    const {data:waiting,error}=await q;
    if(error)throw new Error('ORIGINAL_HELD_PLAN_READ:'+error.message);
    for(const action of waiting||[]){
      if(!clean(action?.action_id)||!clean(action?.person_key)||!clean(action?.company_key))continue;
      const{data:research,error:researchErr}=await db.from('powerhouse_sales_actions')
        .select('action_id,status,person_key,company_key,source_url,executed_at,evidence')
        .eq('dedupe_key','relationship-research:outreach-source:'+action.action_id)
        .eq('action_type','research_enrichment').eq('channel','internal')
        .eq('person_key',action.person_key).eq('company_key',action.company_key)
        .eq('status','done').maybeSingle();
      if(researchErr)throw new Error('ORIGINAL_HELD_RESEARCH_READ:'+researchErr.message);
      const sourceUrl=clean(research?.evidence?.public_research_execution?.source_url);
      if(!sourceUrl)continue;
      const{data:news,error:newsErr}=await db.from('bg_bedrijfsnieuws')
        .select('url,bedrijf,titel,haak,over_dit_bedrijf,afgewezen_reden,zekerheid,gepubliceerd_op,opgehaald_op')
        .eq('url',sourceUrl).eq('over_dit_bedrijf',true)
        .order('opgehaald_op',{ascending:false}).limit(1).maybeSingle();
      if(newsErr)throw new Error('ORIGINAL_HELD_NEWS_READ:'+newsErr.message);
      // No company-news source or failed independent verification => HOLD.
      const verified=sourceVerifiedComposerHandoff(action,research,news,now);
      if(verified)resumed.push(verified);
      if(resumed.length>=limit)break;
    }
    if((waiting||[]).length<pageSize)break;
  }
  return resumed;
}

Deno.serve(async(req:Request)=>{
  if(req.method!=='POST')return json({ok:false,error:'POST_ONLY'},405);
  const url=Deno.env.get('SUPABASE_URL')||'',service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';if(!url||!service)return json({ok:false,error:'CONFIG'},500);
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}}),expected=await secret(db,'powerhouse_daily_scheduler_token');
  if(!expected||req.headers.get('x-powerhouse-token')!==expected)return json({ok:false,error:'UNAUTHORIZED'},401);
  let input:any={};try{input=await req.json();}catch{}
  const limit=Math.max(1,Math.min(Number(input?.limit||10),50)),channels=Array.isArray(input?.channels)?input.channels.map((x:any)=>normalize(x).replace(/\s+/g,'_')):[],actionIds=Array.isArray(input?.action_ids)?input.action_ids.map(clean).filter(Boolean):[],dryRun=input?.dry_run===true,now=new Date().toISOString();
  try{
    await db.rpc('powerhouse_refresh_message_plans_v1',{p_limit:Math.max(limit,50)});
    const apiKey=await secret(db,'OPENAI_API_KEY');if(!apiKey)throw new Error('OPENAI_API_KEY_MISSING');
    const {data:gov,error:gErr}=await db.from('brain_ai_governance_registry').select('model_id,provider,approved,lifecycle_status').eq('tenant_id','canonical').eq('use_case_id','supabase-bg-native-content-generate-v4').maybeSingle();
    if(gErr||!gov||gov.approved!==true||gov.lifecycle_status!=='ACTIVE'||gov.provider!=='OpenAI')throw new Error('AI_GOVERNANCE_UNAVAILABLE');
    // Actions that failed the quality gate 3+ times in 24h are skipped for the rest of
    // the window so they stop using model calls and candidate slots. The gate is
    // unchanged; an operator can still force an action through action_ids.
    let cooled=new Set<string>();
    if(actionIds.length===0){
      const {data:qrows,error:qerr}=await db.from('powerhouse_message_quality_v1').select('action_id,passed,evaluated_at').gte('evaluated_at',new Date(Date.parse(now)-24*3600*1000).toISOString()).limit(5000);
      if(!qerr)cooled=selectCooledDownActionIds(qrows||[],Date.parse(now));
    }
    const {data,error}=await db.rpc('powerhouse_commercial_message_candidates_v1',{p_limit:Math.min(50,limit+cooled.size),p_channels:channels.length?channels:null,p_action_ids:actionIds.length?actionIds:null});
    if(error)throw new Error('PLAN_READ:'+error.message);
    let rows=(data||[]);
    // SQL RPC is unchanged. Earlier quality-passed WAITING drafts are excluded
    // by its original filter, so reconcile matching source-verified originals
    // from the SAME original plan view before the normal composer evaluation.
    const sourceHeld=await originalVerifiedSourceHeldCandidates(db,limit,channels,actionIds,now);
    const known=new Set(sourceHeld.map((a:any)=>a.action_id));
    rows=[...sourceHeld,...rows.filter((a:any)=>!known.has(a.action_id))].filter((a:any)=>!cooled.has(a.action_id)).slice(0,limit);
    rows=rows.filter((a:any)=>
      (a.status==='waiting' && a.evidence?.verified_research_composer_handoff?.contract==='POWERHOUSE_VERIFIED_RESEARCH_COMPOSER_HANDOFF_V1')
      || a.evidence?.commercial_intelligence?.composer?.contract!==CONTRACT
      || a.evidence?.commercial_intelligence?.composer?.quality_passed!==true
      || !clean(a.message_draft));
    if(dryRun)return json({ok:true,contract:CONTRACT,dry_run:true,candidates:rows.map((a:any)=>({action_id:a.action_id,play_key:a.play_key,channel:a.channel_norm}))});
    const out:any[]=[];
    for(const action of rows){
      try{
        // Reject recipient-ineligible rows BEFORE any chargeable model generation.
        // CRM human_approved or first-degree LinkedIn membership is not a
        // recipient's documented opt-in or an existing-customer exception.
        if(['email','e-mail','reply_email'].includes(clean(action.channel_norm))){
          const recipient=clean(action?.evidence?.recipient_email);
          const personKey=clean(action?.person_key);
          if(!recipient||!personKey||action?.evidence?.human_approved!==true){
            out.push({action_id:action.action_id,status:'RECIPIENT_AUTHORITY_UNVERIFIED',
              model_generated:false,external_outreach_executed:false});
            continue;
          }
          const {data:authority,error:authorityError}=await db.from('bg_connecties')
            .select('sleutel,email,extra').eq('sleutel',personKey)
            .eq('email',recipient).limit(1).maybeSingle();
          if(authorityError)throw new Error('RECIPIENT_AUTHORITY_READ:'+authorityError.message);
          if(!authority||authority.extra?.human_approved!==true
             ||!hasDocumentedCommercialEmailAuthority(authority.extra)){
            out.push({action_id:action.action_id,status:'RECIPIENT_AUTHORITY_UNVERIFIED',
              model_generated:false,external_outreach_executed:false});
            continue;
          }
        }
        let workingAction:any=action;
        const sourceRef=clean(action?.evidence?.source_ref);
        const match=sourceRef.match(/^powerhouse_runtime_event:([0-9a-f-]{36})$/i);
        if(match){
          const {data:sourceEvent}=await db.from('powerhouse_runtime_events').select('event_id,event_type,source,occurred_at,evidence,context').eq('event_id',match[1]).maybeSingle();
          if(sourceEvent){
            workingAction={...action,evidence:{...(action.evidence||{}),public_source_evidence:{event_id:sourceEvent.event_id,event_type:sourceEvent.event_type,source:sourceEvent.source,occurred_at:sourceEvent.occurred_at,evidence:sourceEvent.evidence,context:sourceEvent.context}}};
          }
        }
        // Close the ORIGINAL research->composer loop. The existing research action
        // must be done, belong to this same person+company, and match a current,
        // independently screened record in the canonical company-news source.
        // Failed research and SERP-only candidates never loosen the source gate.
        if(!composerSourcePreflight(workingAction,workingAction.message_plan).ok &&
          action?.evidence?.execution_gate?.reason==='SOURCE_SPECIFIC_EVIDENCE_REQUIRED'){
          const {data:research,error:researchErr}=await db.from('powerhouse_sales_actions')
            .select('action_id,status,person_key,company_key,source_url,executed_at,evidence')
            .eq('dedupe_key','relationship-research:outreach-source:'+action.action_id)
            .eq('action_type','research_enrichment').eq('channel','internal')
            .eq('status','done').maybeSingle();
          if(researchErr)throw new Error('ORIGINAL_RESEARCH_READ:'+researchErr.message);
          const candidateUrl=clean(research?.evidence?.public_research_execution?.source_url);
          if(candidateUrl){
            const {data:news,error:newsErr}=await db.from('bg_bedrijfsnieuws')
              .select('url,bedrijf,titel,haak,over_dit_bedrijf,afgewezen_reden,zekerheid,gepubliceerd_op,opgehaald_op')
              .eq('url',candidateUrl).eq('over_dit_bedrijf',true)
              .order('opgehaald_op',{ascending:false}).limit(1).maybeSingle();
            if(newsErr)throw new Error('ORIGINAL_COMPANY_NEWS_READ:'+newsErr.message);
            const enriched=sourceVerifiedComposerHandoff(workingAction,research,news,now);
            if(enriched)workingAction=enriched;
          }
        }
        // Original CRM LinkedIn export is the authoritative first-degree relationship source.
        // Do not require the action's source_url to be a profile: it can be a news link.
        // Match BOTH canonical person key and exact recipient email so a bare LinkedIn
        // URL/role/claim never creates false relationship identity or send permission.
        if(['email','e-mail','reply_email'].includes(clean(workingAction.channel_norm))){
          const recipientEmail=clean(workingAction.evidence?.recipient_email);
          const personKey=clean(workingAction.person_key);
          if(personKey&&recipientEmail){
            const {data:connection,error:connectionError}=await db.from('bg_connecties')
              .select('sleutel,email,linkedin_url,bron,extra')
              .eq('sleutel',personKey).eq('email',recipientEmail).limit(1).maybeSingle();
            if(connectionError)throw new Error('LINKEDIN_CONNECTION_EVIDENCE_READ:'+connectionError.message);
            const connectedOn=clean(connection?.extra?.verbonden_op);
            const profileUrl=clean(connection?.linkedin_url);
            if(connection?.bron==='linkedin-export'&&connectedOn&&
              /^https:\/\/www\.linkedin\.com\/in\//i.test(profileUrl)){
              workingAction={...workingAction,evidence:{...(workingAction.evidence||{}),
                relationship_evidence:{...(workingAction.evidence?.relationship_evidence||{}),
                  linkedin_connection:{verified:true,connected_on:connectedOn,
                    source:'canonical_bg_connecties_linkedin_export',
                    linkedin_url:profileUrl,
                    matching_basis:'person_key_and_recipient_email'}}}};
            }
          }
        }

        const sourceGate=composerSourcePreflight(workingAction,workingAction.message_plan);
        if(!sourceGate.ok){
          out.push({action_id:action.action_id,status:'SOURCE_SPECIFIC_EVIDENCE_REQUIRED',quality_passed:false,model_generated:false,missing_contract_fields:sourceGate.missing});
          continue;
        }
        const {data:persuasionRaw,error:persuasionError}=await db.rpc('powerhouse_persuasion_revenue_optimizer_v1',{
          p_company_key:clean(workingAction.company_key),
          p_play_key:clean(workingAction.play_key||workingAction.message_plan?.play_key||'value_first'),
          p_channel:clean(workingAction.channel_norm),
          p_funnel_stage:clean(workingAction.stage_hint||'consideration')
        });
        if(persuasionError)throw new Error('PERSUASION_AUTHORITY:'+persuasionError.message);
        const persuasion=persuasionRaw||{};
        let history:any[]=[];
        if(clean(workingAction.person_key)){
          const {data:past,error:hErr}=await db.from('powerhouse_sales_actions').select('action_id,channel,message_draft,evidence,executed_at')
            .eq('person_key',workingAction.person_key).eq('status','done')
            .in('channel',['email','e-mail','reply_email','linkedin_dm']).not('executed_at','is',null)
            .neq('action_id',workingAction.action_id).order('executed_at',{ascending:false}).limit(12);
          if(hErr)throw new Error('OUTREACH_HISTORY_UNAVAILABLE:'+hErr.message);
          history=past||[];
        }
        const commercialFeedback=['email','e-mail','reply_email'].includes(clean(workingAction.channel_norm))
          ?await loadContentFeedback(db,{channel:clean(workingAction.channel_norm),tenantId:'canonical',playKey:clean(workingAction.play_key),now:new Date(now)})
          :null;
        const gen=await generate(db,apiKey,clean(gov.model_id),workingAction,persuasion,commercialFeedback),generated=gen.output,qv=quality(workingAction,workingAction.message_plan,generated,history),message=clean(generated.message),hash=await sha256(message);
        const {error:qualityEvidenceError}=await db.from('powerhouse_message_quality_v1').upsert({action_id:action.action_id,composer_version:CONTRACT,play_key:action.play_key,channel:action.channel_norm,message_hash:hash,passed:qv.passed,score:qv.score,checks:qv.checks,evidence:{model:gen.model,provider:gen.provider,primary_provider_error:gen.primary_error,generated_at:now,personalization_anchor:generated.personalization_anchor,fact_used:generated.fact_used,hypothesis_used:generated.hypothesis_used,primary_problem:generated.primary_problem,micro_commitment:generated.micro_commitment,predicted_objection:generated.predicted_objection,objection_response:generated.objection_response,human_reason:generated.human_reason}},{onConflict:'action_id,message_hash'});
        if(qualityEvidenceError)throw new Error('COMPOSER_QUALITY_PROOF_WRITE:'+clean(qualityEvidenceError.message).slice(0,200));
        const provenance=composerQualityProvenance({actionId:action.action_id,hash,contract:CONTRACT,previousScore:action.evidence?.commercial_intelligence?.composer?.quality_score,currentScore:qv.score});
        const ci={...(action.evidence?.commercial_intelligence||{}),commercial_feedback:commercialFeedback,commercial_feedback_use:commercialFeedback?'MODEL_INPUT_CONTEXT_ONLY':'NOT_APPLICABLE',message_strategy:action.play_key,persuasion_authority:{contract:'powerhouse-persuasion-revenue-optimizer-v1',play_key:clean(persuasion?.play_key),principles:persuasion?.principles||[],primary_message_strategy:clean(persuasion?.primary_message_strategy),micro_cta:clean(persuasion?.micro_cta),do_not_use:persuasion?.do_not_use||[],confidence:persuasion?.confidence??null,truth_boundary:clean(persuasion?.truth_boundary)},predicted_objection:clean(generated.predicted_objection),objection_response:clean(generated.objection_response),quality_passed:qv.passed,quality_score:qv.score,message_hash:hash,composer_contract:CONTRACT,composer:{contract:CONTRACT,...provenance,model:gen.model,provider:gen.provider,primary_provider_error:gen.primary_error,quality_passed:qv.passed,quality_score:qv.score,message_hash:hash,source_specific_evidence_ok:qv.checks.source_specific_evidence_ok,semantic_novelty_ok:qv.checks.semantic_novelty_ok,new_followup_evidence_ok:qv.checks.new_followup_evidence_ok,natural_copy_ok:qv.checks.natural_copy_ok,observed_contact_intent:qv.checks.observed_contact_intent,generated_at:now,personalization_anchor:clean(generated.personalization_anchor),micro_commitment:clean(generated.micro_commitment),human_reason:clean(generated.human_reason)}};
        const evidence={...(workingAction.evidence||{}),commercial_intelligence:ci};if(['email','e-mail','reply_email'].includes(action.channel_norm))evidence.email_subject=clean(generated.subject)||clean(action.evidence?.email_subject);
        const update:any={evidence,updated_at:now};
        if(qv.passed)update.message_draft=message;
        if(qv.passed){
          // One canonical handoff: an original research-held email can return
          // to the ORIGINAL sender only after fresh source and full composer
          // quality are independently proven. No second send queue is created.
          if(action.status==='waiting' &&
             action?.evidence?.execution_gate?.reason==='SOURCE_SPECIFIC_EVIDENCE_REQUIRED' &&
             workingAction?.evidence?.verified_research_composer_handoff?.contract==='POWERHOUSE_VERIFIED_RESEARCH_COMPOSER_HANDOFF_V1' &&
             qv.checks.source_specific_evidence_ok===true &&
             qv.checks.semantic_novelty_ok===true){
            update.status='prepared';update.due_at=now;
            evidence.execution_gate={
              ...action.evidence.execution_gate,
              reason:'SOURCE_VERIFIED_COMPOSER_ACCEPTED',resolved_at:now,
              original_research_action_id:workingAction.evidence.verified_research_composer_handoff.research_action_id,
              quality_passed:true,provider_attempted:false,provider_readback_verified:false,
              resumed_by:'powerhouse-commercial-message-composer'
            };
          }
        }else if(clean(action.message_draft))update.message_draft='';
        const {error:uErr}=await db.from('powerhouse_sales_actions').update(update).eq('action_id',action.action_id);if(uErr)throw new Error('ACTION_WRITE:'+uErr.message);
        out.push({action_id:action.action_id,channel:action.channel_norm,play_key:action.play_key,quality_passed:qv.passed,quality_score:qv.score,word_count:qv.checks.word_count,personalization_anchor:qv.checks.personalization_anchor});
      }catch(e:any){out.push({action_id:action.action_id,status:'error',error:clean(e?.message||e).slice(0,300)});}
    }
    return json({ok:true,contract:CONTRACT,processed:out.length,passed:out.filter(x=>x.quality_passed).length,cooldown:{status:'REPEATED_QUALITY_FAILURE_COOLDOWN',skipped_actions:cooled.size,model_generated:false},results:out});
  }catch(e:any){return json({ok:false,contract:CONTRACT,error:clean(e?.message||e).slice(0,500)},503);}
});