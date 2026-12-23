import {PDFDocument,StandardFonts,rgb} from 'npm:pdf-lib@1.17.1';
import {reviewLinkedInDocumentBytes} from '../_shared/linkedin-document-media.mjs';
import {reviewLinkedInImageBytes} from '../_shared/linkedin-image-independent-review.mjs';
import {PERSONAL_EDITORIAL_POLICY,personalEditorialViolations,personalNonBuilderBusinessSignal,personalObservationalLifeContextSignal} from '../_shared/personal-linkedin-editorial-contract.mjs';
import {personalFirstPersonCopyViolations,personalFirstPersonSourceViolations,isVerifiedPersonalMagazineGift,magazineGiftLinkIsExact,isVerifiedPersonalFounderPerspective,isVerifiedPersonalExternalSourcePerspective,isEnglishPersonalPerspective} from '../_shared/personal-first-person-story-gate.mjs';
import {englishFirstPerson} from '../_shared/personal-english-copy.mjs';
import {COMPANY_EDITORIAL_POLICY,companyEditorialViolations as companyEditorialViolations_raw} from '../_shared/company-linkedin-editorial-contract.mjs';
const companyEditorialViolations:(...args:any[])=>any=companyEditorialViolations_raw;
import { createClient } from 'npm:@supabase/supabase-js@2';

const PARENT_CONTRACT = 'channel-identity-hard-gate-v3';
const PERSONAL_CONTRACT = 'arthur-personal-linkedin-identity-v4';
const PERSONAL_CHANNEL = '6a70381699afb44349f0fb35';
const PERSONAL_LIFE_ONLY_POLICY = 'personal-linkedin-personal-life-only-v1';
const PERSONAL_AI_NATIVE_POLICY = 'personal-linkedin-ai-native-builder-v1';
const COMPANY_CHANNEL = '6a70381699afb44349f0fb36';
const INSTAGRAM_CHANNEL = '6a70384d99afb44349f0fba9';
const MAX_RULE_AGE_MS = 96 * 60 * 60 * 1000;

const clean = (value: unknown) => String(value ?? '').trim();
const evidenceRefs = (value: any) => Array.isArray(value?.evidence_refs) ? value.evidence_refs.filter((ref: unknown) => clean(ref).length > 0) : [];
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});
async function digest(value: string) {
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(data)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function readCurrentLinkedInDocumentPlan(db:any,art:any,runDate:string,textHash:string){
  const plan=art.generation_evidence?.linkedin_document_preparation_intent;
  const strategy=art.generation_evidence?.original_editorial_strategy;
  if(!['linkedin_personal','linkedin_company'].includes(art.channel)
    ||plan?.contract!=='LINKEDIN-APPROVED-COPY-DOCUMENT-INTENT-v1'
    ||plan.channel!==art.channel||plan.run_date!==runDate||plan.final_text_hash!==textHash
    ||plan.template_version!=='LINKEDIN-APPROVED-COPY-PDF-v1'||plan.editorial_format!=='carrousel'
    ||strategy?.contract!=='ORIGINAL_LINKEDIN_EDITORIAL_DECISION-v1'
    ||strategy.sourceId!==plan.source_id||strategy.sourceRevision!==plan.source_revision
    ||strategy.selection?.format!=='carrousel'||strategy.channel!==art.channel
    ||strategy.runDate!==runDate||strategy.draft_body_sha256!==textHash
    ||art.generation_evidence?.final_copy_approved!==true||!/^[a-f0-9]{64}$/.test(plan.source_revision||''))
    throw new Error('LINKEDIN_DOCUMENT_SOURCE_BINDING_REQUIRED');
  const {data:source,error}=await db.from('powerhouse_content_recommendations')
    .select('recommendation_id,run_date,target_channel,status,reason,evidence')
    .eq('recommendation_id',plan.source_id).maybeSingle();
  if(error||!source)throw new Error('LINKEDIN_DOCUMENT_SOURCE_READ_FAILED');
  if(source.target_channel!==art.channel||source.run_date!==runDate
    ||!['suggested','accepted'].includes(clean(source.status)))
    throw new Error('LINKEDIN_DOCUMENT_SOURCE_REJECTED_OR_STALE');
  const revision=await digest(JSON.stringify({id:clean(source.recommendation_id),reason:source.reason||null,evidence:source.evidence||null}));
  if(revision!==plan.source_revision)throw new Error('LINKEDIN_DOCUMENT_SOURCE_REVISION_DRIFT');
  if(art.channel==='linkedin_personal'&&personalFirstPersonSourceViolations(source.evidence||{},runDate).length)
    throw new Error('LINKEDIN_DOCUMENT_PERSONAL_SOURCE_TRUTH_REQUIRED');
  return plan;
}

const aliases: Record<string, string> = {
  linkedin_personal: 'linkedin_personal', [PERSONAL_CHANNEL]: 'linkedin_personal', arthurprinsen: 'linkedin_personal',
  linkedin_company: 'linkedin_company', [COMPANY_CHANNEL]: 'linkedin_company', bedrijfsgeheugen: 'linkedin_company',
  instagram_company: 'instagram_company', instagram: 'instagram_company', [INSTAGRAM_CHANNEL]: 'instagram_company', 'bedrijfsgeheugen.nl': 'instagram_company',
};

function firstPersonSignal(text: string, english = false) {
  if (english) return englishFirstPerson.test(text);
  return /\b(ik|mijn|mij|me|voor mij|bij mij)\b/i.test(text);
}
function personalLifeContextSignal(text: string) {
  return /\b(thuis|vanochtend|vanmorgen|vanmiddag|vanavond|vannacht|vandaag|gisteren|weekend|vakantie|hockey|wedstrijd|training|tuin|auto|fiets|trein|school|kind(?:eren)?|dochter|zoon|gezin|boodschappen|supermarkt|pakket|bezorging|printer|telefoon|laptop|robotstofzuiger|dweilrobot|dweilrobots|dweilen|waterleiding|afvoer|file|regen|keuken|straat|buurt|verjaardag|restaurant|wandeling|sport|winkel|app|afhaalpunt|scherm|schermtijd|offline|smartphone)\b/i.test(text);
}
function concretePersonalLifeSignal(text: string) {
  const firstPerson = firstPersonSignal(text);
  const context = personalLifeContextSignal(text);
  const action = /\b(stond|zat|liep|reed|ging|kwam|probeerde|vergat|wachtte|zocht|bracht|haalde|belde|sprak|keek|baalde|lachte|schrok|voelde|dacht ineens)\b/i.test(text);
  const ownedConcrete = /\bmijn\s+(kind|dochter|zoon|gezin|auto|fiets|tuin|telefoon|printer|weekend|vakantie|training|wedstrijd)\b/i.test(text);
  return firstPerson && ((context && action) || ownedConcrete);
}
function consultantVoiceSignal(text: string) {
  return /\b(thought leadership|best practice|proces(?:sen)? slimmer|effici[eë]nter werken|waarde creëren|transformatie|governance|roadmap|stakeholder|executie|implementatie|optimaliseren|schaalbaar|future.?proof|leiderschap|strategie concreet maken)\b/i.test(text)
    || /\b(dit geldt ook voor organisaties|de les voor bedrijven|wat organisaties hiervan kunnen leren|in mijn werk zie ik|bij een klant|voor leiders|managementles|de les is|wat we hiervan kunnen leren|dit leert mij dat)\b/i.test(text);
}
function publicTechnicalJargonSignal(text: string) {
  return /\b(runtime|heartbeat|workflow|pipeline|orchestration|readback|materializer|supabase|github|netlify|postgres(?:ql)?|database|sql|endpoint|deploy|commit|sha|idempotenc(?:y|ie)|lineage|source[_ -]?health|recovery[_ -]?due|evidence[_ -]?gap|architecture[_ -]?state|learning[_ -]?state|content[_ -]?loop)\b|\b[a-z][a-z0-9]*_[a-z0-9_]+\b/i.test(text);
}
function personalViolations(text: string, body: any, finalHash: string) {
  const out: Array<{ code: string; message: string }> = [];
  const require = (ok: boolean, code: string, message: string) => { if (!ok) out.push({ code, message }); };
  require(!!clean(body.content_id), 'CONTENT_ID_REQUIRED', 'content_id ontbreekt.');
  require(/^\d{4}-\d{2}-\d{2}$/.test(clean(body.calendar_date)), 'CALENDAR_DATE_REQUIRED', 'calendar_date ontbreekt of is ongeldig.');
  require(clean(body.channel_id || body.channel || body.buffer_channel_id) === PERSONAL_CHANNEL, 'CHANNEL_ID_MISMATCH', 'Exact Arthur persoonlijk kanaal is verplicht.');
  require(body.channel_kind === 'linkedin_personal', 'CHANNEL_KIND_MISMATCH', 'channel_kind moet linkedin_personal zijn.');
  require(body.identity_contract === PERSONAL_CONTRACT, 'IDENTITY_CONTRACT_MISMATCH', 'Persoonlijk identity-contract ontbreekt.');
  require(body.identity_gate_version === PARENT_CONTRACT, 'IDENTITY_GATE_VERSION_MISMATCH', 'Parent identity-gate ontbreekt.');
  require(Array.isArray(body.source_lineage) ? body.source_lineage.length > 0 : !!body.source_lineage, 'SOURCE_LINEAGE_REQUIRED', 'Bron/evidence-lineage ontbreekt.');
  // Unconditional post-content review. Neither an accepted article excerpt nor a
  // founder-business claim may impersonate Arthur's own lived experience.
  // Exact approved magazine gift must have the one direct cover-page link;
  // keep the normal personal no-URL rule for every other source and copy.
  if(isVerifiedPersonalMagazineGift(body))
    require(magazineGiftLinkIsExact(text,body),'PERSONAL_MAGAZINE_GIFT_DIRECT_LINK_REQUIRED','Deze exact geautoriseerde gratis magazinepost moet één correcte landingspaginalink bevatten.');
  for(const code of personalFirstPersonCopyViolations(text,body,body.calendar_date)){
    require(false,code,'Alleen een eigen, geverifieerd ik-verhaal uit een door Arthur aangeleverde bron mag op zijn persoonlijke profiel.');
  }


  const builderMode = body.ai_native_builder_story_verified === true;
  const founderPerspectiveMode = isVerifiedPersonalFounderPerspective(body);
  const externalPerspectiveMode = !builderMode && !founderPerspectiveMode && isVerifiedPersonalExternalSourcePerspective(body);
  const observationalMode = !builderMode && !founderPerspectiveMode && !externalPerspectiveMode && body.observational_personal_theme_verified === true;

  if (builderMode) {
    require(body.ai_native_builder_policy === PERSONAL_AI_NATIVE_POLICY, 'AI_NATIVE_BUILDER_POLICY_REQUIRED', 'AI-native builder policy ontbreekt of is verouderd.');
    require(body.build_event_verified === true, 'BUILD_EVENT_UNVERIFIED', 'Bouwgebeurtenis is niet runtime-backed geverifieerd.');
    require(body.arthur_anchor_verified === true, 'ARTHUR_ANCHOR_UNVERIFIED', 'Arthur als verteller is niet geverifieerd.');
    require(firstPersonSignal(text), 'AI_NATIVE_FIRST_PERSON_REQUIRED', 'Builder-verhaal moet vanuit Arthur in de ik-vorm worden verteld.');
    require(!publicTechnicalJargonSignal(text), 'AI_NATIVE_TECHNICAL_JARGON_BLOCKED', 'Publieke builder-copy bevat interne technische systeemtaal. Vertaal de technische bron naar gewone ondernemerstaal vóór publicatie.');
    require(/\b(ai|powerhouse|bedrijfsgeheugen|supabase|github|netlify|runtime|heartbeat|workflow|data|model|agent|bouwen|gebouwd|bouw|systeem)\b/i.test(text),
      'AI_NATIVE_BUILD_SIGNAL_REQUIRED', 'Tekst bevat geen concrete AI-native bouwcontext.');
    require(!/\b(boek|koop|plan een afspraak|dm me|download|meld je aan|gratis scan|frisse blik)\b/i.test(text),
      'AI_NATIVE_SALES_PITCH_BLOCKED', 'Persoonlijk builder-verhaal mag geen directe verkooppitch bevatten.');
    require(body.business_topic === true, 'AI_NATIVE_BUSINESS_CONTEXT_REQUIRED', 'Builder-verhaal moet als zakelijke bouwcontext zijn geclassificeerd.');
    require(body.corporate_voice === false, 'CORPORATE_VOICE_BLOCKED', 'Corporate/consultantstem is geblokkeerd.');
    require(body.company_page_interchangeable === false, 'COMPANY_PAGE_INTERCHANGEABLE_BLOCKED', 'Tekst mag niet uitwisselbaar zijn met de bedrijfspagina.');
  } else if (founderPerspectiveMode) {
    // A directly user-owned viewpoint is not evidence of a completed build
    // or of a personally witnessed client event.
    require(body.personal_truth_verified===true&&body.first_person_claims_verified===true,
      'FOUNDER_PERSPECTIVE_TRUTH_REQUIRED','De eigen mening vereist aantoonbare gebruikersbron.');
    require(firstPersonSignal(text,isEnglishPersonalPerspective(body)),'FOUNDER_PERSPECTIVE_FIRST_PERSON_REQUIRED',
      'Schrijf uitsluitend vanuit de geverifieerde eigen opvatting.');
    require(body.business_topic===true&&body.corporate_voice===false
      &&body.company_page_interchangeable===false,'FOUNDER_PERSPECTIVE_CHANNEL_SCOPE',
      'Een persoonlijke opvatting is geen bedrijfsbericht.');
    require(!publicTechnicalJargonSignal(text),'FOUNDER_PERSPECTIVE_TECH_STATUS_BLOCKED',
      'Geen interne agent- of technische statuspublicatie.');
    require(!/\b(boek|koop|plan een afspraak|dm me|download|meld je aan|gratis scan|frisse blik)\b/i.test(text),
      'FOUNDER_PERSPECTIVE_SALES_PITCH_BLOCKED','Geen verkoopoproep op persoonlijk.');
  } else if (externalPerspectiveMode) {
    // The external source proves the outside fact only; lived-experience claims
    // are rejected by personalFirstPersonCopyViolations above.
    require(firstPersonSignal(text),'EXTERNAL_PERSPECTIVE_FIRST_PERSON_REQUIRED',
      'Schrijf vanuit een eigen stelling of afweging.');
    require(body.business_topic===true&&body.corporate_voice===false
      &&body.company_page_interchangeable===false,'EXTERNAL_PERSPECTIVE_CHANNEL_SCOPE',
      'Een persoonlijke stellingname is geen bedrijfsbericht.');
    require(!publicTechnicalJargonSignal(text),'EXTERNAL_PERSPECTIVE_TECH_STATUS_BLOCKED',
      'Geen interne agent- of technische statuspublicatie.');
    require(!/\b(boek|koop|plan een afspraak|dm me|download|meld je aan|gratis scan|frisse blik)\b/i.test(text),
      'EXTERNAL_PERSPECTIVE_SALES_PITCH_BLOCKED','Geen verkoopoproep op persoonlijk.');
  } else if (observationalMode) {
    require(body.public_theme_source_verified === true, 'PUBLIC_THEME_SOURCE_UNVERIFIED', 'De publieke bron voor de dagelijkse observatie is niet geverifieerd.');
    require(body.first_person_claims_present === false, 'OBSERVATIONAL_MODE_FIRST_PERSON_FORBIDDEN', 'Observerende fallback mag geen eerste-persoonsclaims bevatten.');
    require(!firstPersonSignal(text), 'OBSERVATIONAL_MODE_FINAL_TEXT_FIRST_PERSON_FORBIDDEN', 'Observerende fallback bevat toch eerste-persoonstaal.');
    require(personalObservationalLifeContextSignal(text), 'OBSERVATIONAL_PERSONAL_LIFE_CONTEXT_REQUIRED', 'Observerende fallback moet concreet over dagelijks leven gaan.');
    require(body.personal_life_topic === true, 'PERSONAL_LIFE_TOPIC_REQUIRED', 'Persoonlijk onderwerp is niet bewezen.');
    require(body.personal_life_only_policy === PERSONAL_LIFE_ONLY_POLICY, 'PERSONAL_LIFE_ONLY_POLICY_REQUIRED', 'Personal-life-only policy ontbreekt of is verouderd.');
    require(body.personal_life_only_verified === true, 'PERSONAL_LIFE_ONLY_UNVERIFIED', 'Tekst is niet als uitsluitend persoonlijk leven geverifieerd.');
    require(body.business_topic === false, 'BUSINESS_TOPIC_DEFAULT_BLOCK', 'Zakelijk onderwerp is geblokkeerd in legacy personal-life mode.');
    require(body.corporate_voice === false, 'CORPORATE_VOICE_BLOCKED', 'Corporate/consultantstem is geblokkeerd.');
    require(body.company_page_interchangeable === false, 'COMPANY_PAGE_INTERCHANGEABLE_BLOCKED', 'Tekst mag niet uitwisselbaar zijn met de bedrijfspagina.');
  } else {
    require(body.personal_truth_verified === true, 'PERSONAL_TRUTH_UNVERIFIED', 'De persoonlijke waarheid is niet expliciet geverifieerd.');
    require(body.arthur_anchor_verified === true, 'ARTHUR_ANCHOR_UNVERIFIED', 'Een geverifieerd Arthur-anker is verplicht.');
    require(body.first_person_claims_verified === true, 'FIRST_PERSON_CLAIMS_UNVERIFIED', 'Eerste-persoonsclaims zijn niet geverifieerd.');
    require(concretePersonalLifeSignal(text), 'FINAL_TEXT_CONCRETE_PERSONAL_EVENT_REQUIRED', 'Tekst moet zelf een concrete persoonlijke gebeurtenis bevatten.');
    require(body.personal_life_topic === true, 'PERSONAL_LIFE_TOPIC_REQUIRED', 'Persoonlijk onderwerp is niet bewezen.');
    require(body.personal_life_only_policy === PERSONAL_LIFE_ONLY_POLICY, 'PERSONAL_LIFE_ONLY_POLICY_REQUIRED', 'Personal-life-only policy ontbreekt of is verouderd.');
    require(body.personal_life_only_verified === true, 'PERSONAL_LIFE_ONLY_UNVERIFIED', 'Tekst is niet als uitsluitend persoonlijk leven geverifieerd.');
    require(body.business_topic === false, 'BUSINESS_TOPIC_DEFAULT_BLOCK', 'Zakelijk onderwerp is geblokkeerd in legacy personal-life mode.');
    require(body.corporate_voice === false, 'CORPORATE_VOICE_BLOCKED', 'Corporate/consultantstem is geblokkeerd.');
    require(body.company_page_interchangeable === false, 'COMPANY_PAGE_INTERCHANGEABLE_BLOCKED', 'Tekst mag niet uitwisselbaar zijn met de bedrijfspagina.');
  }

  require(body.forced_business_moral === false, 'FORCED_BUSINESS_MORAL_BLOCKED', 'Geforceerde businessmoraal is geblokkeerd.');
  require(body.final_copy_approved === true, 'PERSONAL_EDITORIAL_APPROVAL_MISSING', 'Definitieve persoonlijke tekst is niet inhoudelijk goedgekeurd.');
  require(body.editorial_policy_version === PERSONAL_EDITORIAL_POLICY, 'PERSONAL_EDITORIAL_POLICY_OUTDATED', 'Canoniek persoonlijk redactiecontract ontbreekt.');
  out.push(...personalEditorialViolations(text,body));
  require(body.prediction_lineage_present === true && !!clean(body.prior_prediction_decision_id), 'PREDICTION_LINEAGE_REQUIRED', 'Prediction/decision-lineage ontbreekt.');
  require(body.publication_intent === 'publish', 'PUBLICATION_INTENT_REQUIRED', 'publication_intent=publish ontbreekt.');
  require(clean(body.final_text_hash) === finalHash, 'FINAL_TEXT_HASH_MISMATCH', 'Final-text hash is niet exact gebonden aan de beoordeelde tekst.');
  if (body.sensitive_private_detail === true && body.sensitive_private_approval !== true) {
    out.push({ code: 'SENSITIVE_PRIVATE_DETAIL_BLOCK', message: 'Privé/sensitief detail vereist exacte goedkeuring.' });
  }
  if (!builderMode) {
    // Preserve existing outside-builder checks for legacy personal-life mode.
    if (!founderPerspectiveMode && !externalPerspectiveMode) {
      const businessBlocked = personalNonBuilderBusinessSignal(text,{observational:observationalMode});
    if (businessBlocked) out.push({ code: 'FINAL_TEXT_BUSINESS_SIGNAL_BLOCK', message: 'Uiteindelijke tekst bevat zakelijke/Bedrijfsgeheugen-signalen.' });
      if (consultantVoiceSignal(text)) out.push({ code: 'FINAL_TEXT_CONSULTANT_VOICE_BLOCK', message: 'Uiteindelijke tekst klinkt als consultant/thought-leadership of forceert een zakelijke moraal.' });
    }
  }
  return out;
}
function hasVisionEvidence(value: any) {
  return evidenceRefs(value).some((ref: string) => /^vision:/i.test(ref));
}
function isVisibleMiraProof(value: any) {
  return value?.verified === true
    && value?.semantic_verified === true
    && value?.mira_present === true
    && clean(value?.identity_class) === 'mira_daily_life'
    && clean(value?.evidence_method).toLowerCase() === 'vision'
    && hasVisionEvidence(value);
}
function instagramProofViolations(body: any) {
  const out: Array<{ code: string; message: string }> = [];
  const exactChannel = clean(body.channel_id || body.buffer_channel_id);
  const mediaType = clean(body.media_type).toLowerCase();
  const finalAsset = clean(body.final_asset_url || body.asset_url || body.media_url);
  const visual = body.instagram_visual && typeof body.instagram_visual === 'object' ? body.instagram_visual : null;
  const width = Number(visual?.width);
  const height = Number(visual?.height);
  if (exactChannel !== INSTAGRAM_CHANNEL) out.push({ code: 'INSTAGRAM_CHANNEL_ID_MISMATCH', message: 'Exact Instagram Buffer-profiel is verplicht.' });
  if (!clean(body.final_media_sha256)) out.push({ code: 'FINAL_MEDIA_DIGEST_REQUIRED', message: 'Exact finale-media digest ontbreekt.' });
  if (body.exact_final_media_proven !== true) out.push({ code: 'EXACT_FINAL_MEDIA_UNPROVEN', message: 'Exact finale bytes/frames zijn niet bewezen.' });
  if (!finalAsset) out.push({ code: 'INSTAGRAM_FINAL_ASSET_REQUIRED', message: 'Exact final asset URL ontbreekt.' });
  if (!visual || !clean(visual.asset_url) || evidenceRefs(visual).length === 0) out.push({ code: 'INSTAGRAM_VISUAL_EVIDENCE_REQUIRED', message: 'Visual evidence met evidence_refs en exact asset ontbreekt.' });
  if (visual && !isVisibleMiraProof(visual)) out.push({ code: 'INSTAGRAM_MIRA_VISIBLE_IDENTITY_REQUIRED', message: 'Mira moet aantoonbaar zichtbaar zijn in de finale pixels; template-, layer- of caller-metadata is geen identiteitsbewijs.' });
  if (visual?.placeholder_detected === true) out.push({ code: 'INSTAGRAM_PLACEHOLDER_BLOCKED', message: 'Placeholder/broken render is geblokkeerd.' });
  if (finalAsset && clean(visual?.asset_url) && clean(visual.asset_url) !== finalAsset) out.push({ code: 'INSTAGRAM_FINAL_ASSET_MISMATCH', message: 'Geïnspecteerde media is niet exact de finale publicatie-asset.' });
  if (visual?.format_verified !== true) out.push({ code: 'INSTAGRAM_MEDIA_FORMAT_UNVERIFIED', message: 'Publish-format is niet geverifieerd.' });
  if (mediaType === 'reel' || mediaType === 'video') {
    if (width !== 1080 || height !== 1920) out.push({ code: 'INSTAGRAM_REEL_DIMENSIONS_INVALID', message: 'Mira reel/video moet exact 1080x1920 zijn.' });
    const frames = Array.isArray(visual?.frame_evidence) ? visual.frame_evidence : [];
    const complete = ['start','middle','end'].every((position) => frames.some((frame: any) => frame?.position === position && isVisibleMiraProof(frame)));
    if (!complete) out.push({ code: 'INSTAGRAM_VIDEO_FRAME_EVIDENCE_REQUIRED', message: 'Start-, midden- en eindframe moeten elk vision-geverifieerd zichtbaar Mira-bewijs hebben.' });
    if (frames.some((frame: any) => frame?.placeholder_detected === true)) out.push({ code: 'INSTAGRAM_VIDEO_PLACEHOLDER_BLOCKED', message: 'Video bevat placeholder/broken frame.' });
  } else {
    if (width !== 1080 || height !== 1350) out.push({ code: 'INSTAGRAM_STATIC_DIMENSIONS_INVALID', message: 'Mira feed-afbeelding moet exact 1080x1350 zijn.' });
  }
  return out;
}
function otherIdentityViolations(channel: string, text: string, body: any) {
  const out: Array<{ code: string; message: string }> = [];
  if (channel === 'linkedin_company' && /\bik (heb|had|was|ben|ging|kwam|zat|voelde|dacht)\b/i.test(text) && !/\bArthur\b/i.test(text)) out.push({ code: 'COMPANY_CHANNEL_PERSONAL_DIARY_VOICE', message: 'Bedrijfspagina mag niet ongemarkeerd als Arthurs dagboekstem publiceren.' });
  if (channel === 'instagram_company') {
    if (body.mira_gate_passed !== true) out.push({ code: 'MIRA_GATE_NOT_PROVEN', message: 'Mira hard gate ontbreekt.' });
    out.push(...instagramProofViolations(body));
    const mediaType = clean(body.media_type).toLowerCase();
    const source = clean(body.media_source).toLowerCase();
    if ((mediaType === 'reel' || mediaType === 'video') && source !== 'openart') out.push({ code: 'INSTAGRAM_VIDEO_SOURCE_INVALID', message: 'Mira video/reel moet OpenArt zijn.' });
    if (['static','image'].includes(mediaType) && !['placid','openart'].includes(source)) out.push({ code: 'INSTAGRAM_IMAGE_SOURCE_INVALID', message: 'Mira image moet OpenArt of Placid zijn.' });
    if (mediaType === 'carousel') {
      const slides = Array.isArray(body.carousel_manifest?.slides) ? body.carousel_manifest.slides : [];
      if (slides.length < 2) out.push({ code: 'INSTAGRAM_CAROUSEL_MANIFEST_REQUIRED', message: 'Carousel vereist minimaal twee bewezen slides.' });
      for (const slide of slides) {
        const sp = clean(slide?.provider).toLowerCase(), sk = clean(slide?.kind || 'image').toLowerCase();
        if (sk === 'video' && sp !== 'openart') out.push({ code: 'INSTAGRAM_CAROUSEL_VIDEO_OPENART_REQUIRED', message: 'Video-slide in carousel moet OpenArt zijn.' });
        if (sk === 'image' && !['openart','placid'].includes(sp)) out.push({ code: 'INSTAGRAM_CAROUSEL_IMAGE_PROVIDER_INVALID', message: 'Image-slide in carousel moet OpenArt of Placid zijn.' });
        if (!clean(slide?.asset_url) || !clean(slide?.sha256) || slide?.proof?.identity_gate_result !== 'PASS') out.push({ code: 'INSTAGRAM_CAROUSEL_SLIDE_PROOF_REQUIRED', message: 'Iedere carousel-slide vereist exact asset + PASS proof.' });
      }
    }
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: false, can_generate: false, can_publish: false, error: 'METHOD_NOT_ALLOWED' }, 405);
  const url = Deno.env.get('SUPABASE_URL') || '';
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!url || !key) return json({ ok: false, can_generate: false, can_publish: false, error: 'SERVER_CONFIG' }, 503);
  let body: any = {};
  try { body = await req.json(); } catch { return json({ ok: false, can_generate: false, can_publish: false, error: 'INVALID_JSON' }, 400); }
  const wantsLinkedInImageReview = body.linkedin_image_review_requested === true;
  const wantsLinkedInDocumentReview = body.linkedin_document_review_requested === true;
  if (wantsLinkedInImageReview && wantsLinkedInDocumentReview) return json({ok:false,can_publish:false,error:'LINKEDIN_EXCLUSIVE_MEDIA_REQUIRED'},422);
  if ((wantsLinkedInImageReview || wantsLinkedInDocumentReview) && req.headers.get('authorization') !== 'Bearer ' + key) {
    return json({ ok:false,can_publish:false,error:'IMAGE_REVIEW_SERVICE_AUTH_REQUIRED' },401);
  }
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const raw = clean(body.channel || body.channel_id || body.buffer_channel_id).toLowerCase();
  const channel = aliases[raw];
  if (!channel) return json({ ok: false, can_generate: false, can_publish: false, error: 'CHANNEL_REQUIRED_OR_UNKNOWN' }, 422);

  const [{ data: contracts, error: contractError }, { data: rules, error: rulesError }] = await Promise.all([
    db.from('brain_records').select('record_id,status,verified,result').eq('tenant_id','canonical').in('record_id',[PARENT_CONTRACT,PERSONAL_CONTRACT]),
    // Freshness must be checked against recent, sufficiently trusted ACTIVE rules.
    // Ranking only by confidence selected 24 old 1.0 rules and excluded recent 0.85-0.95
    // validated rules, permanently returning RULE_CONTEXT_STALE despite daily updates.
    // Keep the 96-hour gate and independently VERIFIED identity contracts unchanged.
    db.from('bg_schrijfregels').select('regel_id,onderwerp,regel,vertrouwen,status,bijgewerkt_op')
      .eq('status','actief').gte('vertrouwen',0.85)
      .order('bijgewerkt_op',{ ascending: false }).order('vertrouwen',{ ascending: false }).limit(24),
  ]);
  if (contractError) return json({ ok: false, can_publish: false, error: 'CHANNEL_IDENTITY_CONTRACT_UNAVAILABLE' }, 503);
  const parent = (contracts || []).find((x: any) => x.record_id === PARENT_CONTRACT);
  const personal = (contracts || []).find((x: any) => x.record_id === PERSONAL_CONTRACT);
  if (!parent || parent.status !== 'VERIFIED' || parent.verified !== true || parent.result?.enforcement !== 'FAIL_CLOSED' || !personal || personal.status !== 'VERIFIED' || personal.verified !== true) return json({ ok: false, can_publish: false, error: 'CHANNEL_IDENTITY_CONTRACT_UNAVAILABLE' }, 503);
  if (rulesError || !(rules || []).length) return json({ ok: false, can_publish: false, error: 'RULE_CONTEXT_UNAVAILABLE' }, 503);
  const newest = Math.max(...(rules || []).map((r: any) => Date.parse(r.bijgewerkt_op)).filter(Number.isFinite));
  if (!Number.isFinite(newest) || Date.now() - newest > MAX_RULE_AGE_MS) return json({ ok: false, can_publish: false, error: 'RULE_CONTEXT_STALE' }, 503);

  const text = clean(body.post_text);
  const finalHash = await digest(text);
  if (!text) return json({ ok: true, can_generate: true, can_publish: false, identity_gate_decision: 'BLOCKED_IDENTITY_GATE', channel, final_text_hash: finalHash }, 200);

  // Independent prior-publication readback: source-proven history, not model
  // guesses or caller-supplied pattern labels. Existing original reviewer only.
  let personalHistory: string[] = [];
  if(channel==='linkedin_personal'){
    const [{data:previous,error:historyError},{data:publishedDecisions,error:decisionError}]=await Promise.all([
      db.from('powerhouse_content_artifacts')
        .select('run_date,body,status').eq('channel','linkedin_personal')
        .in('status',['published','content_ready'])
        .order('run_date',{ascending:false}).limit(30),
      db.from('powerhouse_channel_decisions')
        .select('run_date,state,delivery_ref').eq('channel','linkedin_personal')
        .eq('state','published').order('run_date',{ascending:false}).limit(30)
    ]);
    if(historyError||decisionError)return json({ok:false,can_generate:false,can_publish:false,error:'PERSONAL_EDITORIAL_HISTORY_UNAVAILABLE',channel},503);
    // The original artifact can remain content_ready after a provider-backed
    // published decision. A real URN then proves eligibility as NEGATIVE style
    // context; an unpublished draft never becomes published by inference.
    const actualPublishedDates=new Set((publishedDecisions||[])
      .filter((d:any)=>/^urn:li:(?:share|ugcPost):[0-9]+$/i.test(clean(d.delivery_ref)))
      .map((d:any)=>clean(d.run_date)));
    const currentDate=Date.parse(clean(body.calendar_date)+'T00:00:00Z');
    personalHistory=(previous||[]).filter((p:any)=>{
      const posted=Date.parse(clean(p.run_date)+'T00:00:00Z');
      const age=(currentDate-posted)/86400000;
      return Number.isFinite(age)&&age>=0&&age<=45
        &&(p.status==='published'||actualPublishedDates.has(clean(p.run_date)));
    }).map((p:any)=>clean(p.body)).filter(Boolean);
  }
  const identityBlockers = channel === 'linkedin_personal'
    ? personalViolations(text, {...body,recentPersonalPosts:personalHistory}, finalHash)
    : otherIdentityViolations(channel, text, body);
  let genericBlockers: any[] = [];
  if (channel === 'linkedin_company') {
    const { data: violations, error: ruleError } = await db.rpc('bg_brein_regels_check', {
      p_connectie_id: clean(body.connectie_id) || null,
      p_tekst: text,
      p_haaktype: clean(body.hook_type) || null,
    });
    if (ruleError) return json({ ok: false, can_generate: false, can_publish: false, error: 'RULE_CHECK_FAILED', channel }, 503);
    genericBlockers = (violations || []).filter((v: any) => v.violation);
  }
  let companyEditorialBlockers:any[]=[];
  if(channel==='linkedin_company'){
    const reviewedDate=/^\d{4}-\d{2}-\d{2}$/.test(clean(body.run_date))
      ? clean(body.run_date) : new Date().toISOString().slice(0,10);
    const {data:previous,error:historyError}=await db.from('powerhouse_content_artifacts')
      .select('run_date,body').eq('channel','linkedin_company').eq('status','published')
      .order('run_date',{ascending:false}).limit(28);
    if(historyError)return json({ok:false,can_generate:false,can_publish:false,error:'COMPANY_EDITORIAL_HISTORY_UNAVAILABLE',channel},503);
    const current=Date.parse(reviewedDate+'T00:00:00Z');
    const recentPosts=(previous||[]).filter((p:any)=>{
      const ageDays=(current-Date.parse(clean(p.run_date)+'T00:00:00Z'))/86400000;
      return ageDays>=1&&ageDays<=21;
    }).map((p:any)=>clean(p.body)).filter(Boolean);
    companyEditorialBlockers=companyEditorialViolations(text,{recentPosts});
    if(body.editorial_policy_version!==COMPANY_EDITORIAL_POLICY)
      companyEditorialBlockers.unshift({code:'COMPANY_EDITORIAL_POLICY_OUTDATED',message:'Canoniek bedrijfspagina-redactiecontract ontbreekt.'});
    if(body.final_copy_approved!==true)
      companyEditorialBlockers.unshift({code:'COMPANY_EDITORIAL_APPROVAL_MISSING',message:'Exacte bedrijfspagina-tekst is niet redactioneel goedgekeurd.'});
  }
  const blockers = [...identityBlockers, ...genericBlockers, ...companyEditorialBlockers];
  let imageReview:any = null;
  if (wantsLinkedInImageReview && blockers.length === 0) {
    const runDate = clean(body.run_date);
    if ((channel==='linkedin_personal'||channel==='linkedin_company') && /^\d{4}-\d{2}-\d{2}$/.test(runDate)) {
      const [{data:artifact,error:artifactError},{data:decision,error:decisionError}]=await Promise.all([
        db.from('powerhouse_content_artifacts').select('body,generation_evidence').eq('run_date',runDate).eq('channel',channel).maybeSingle(),
        db.from('powerhouse_channel_decisions').select('state,delivery_evidence').eq('run_date',runDate).eq('channel',channel).maybeSingle()
      ]);
      if (artifactError || decisionError) return json({ok:false,can_publish:false,error:'LINKEDIN_IMAGE_REVIEW_INPUT_UNAVAILABLE'},503);
      if (decision?.state==='content_ready' && artifact && await digest(clean(artifact.body))===finalHash) {
        try {
          imageReview=await reviewLinkedInImageBytes({channel,runDate,textHash:finalHash,
            manifest:artifact.generation_evidence?.linkedin_image_manifest,
            uploadReceipt:decision.delivery_evidence?.linkedin_image_upload_receipt,storageBase:url});
        } catch {
          return json({ok:false,can_publish:false,error:'LINKEDIN_IMAGE_BYTES_UNAVAILABLE'},503);
        }
      }
    }
    if (!imageReview) blockers.push({code:'LINKEDIN_EXACT_IMAGE_REVIEW_REQUIRED',message:'Het bestand, de upload en de goedgekeurde tekst zijn niet exact aan elkaar gekoppeld.'});
  }
  let documentReview:any = null;
  if(wantsLinkedInDocumentReview && blockers.length===0){
    const runDate=clean(body.run_date);
    if(['linkedin_personal','linkedin_company'].includes(channel)&&/^\d{4}-\d{2}-\d{2}$/.test(runDate)){
      const [{data:artifact,error:artifactError},{data:decision,error:decisionError}]=await Promise.all([
        db.from('powerhouse_content_artifacts').select('channel,status,body,generation_evidence').eq('run_date',runDate).eq('channel',channel).maybeSingle(),
        db.from('powerhouse_channel_decisions').select('state,delivery_evidence').eq('run_date',runDate).eq('channel',channel).maybeSingle()
      ]);
      if(artifactError||decisionError)return json({ok:false,can_publish:false,error:'LINKEDIN_DOCUMENT_REVIEW_INPUT_UNAVAILABLE'},503);
      if(decision?.state==='content_ready'&&artifact?.status==='content_ready'
        &&await digest(clean(artifact.body))===finalHash
        &&!Object.hasOwn(artifact.generation_evidence||{},'linkedin_image_manifest')){
        try{
          // Re-read the current source, not a caller-supplied media assertion.
          const intent=await readCurrentLinkedInDocumentPlan(db,artifact,runDate,finalHash);
          documentReview=await reviewLinkedInDocumentBytes({manifest:artifact.generation_evidence?.linkedin_document_manifest,
            uploadReceipt:decision.delivery_evidence?.linkedin_document_upload_receipt,body:clean(artifact.body),intent,
            runDate,channel,channelId:channel==='linkedin_personal'?PERSONAL_CHANNEL:COMPANY_CHANNEL,
            storageBase:url,pdfLib:{PDFDocument,StandardFonts,rgb},fetchFile:fetch});
        }catch(error){
          const code=clean((error as Error)?.message);
          if(code==='LINKEDIN_DOCUMENT_SOURCE_READ_FAILED')return json({ok:false,can_publish:false,error:code},503);
          documentReview=null;
        }
      }
    }
    if(documentReview?.reason==='DOCUMENT_INDEPENDENT_REVIEW_UNAVAILABLE')
      return json({ok:false,can_publish:false,error:'LINKEDIN_DOCUMENT_REVIEW_TRANSIENT_UNAVAILABLE'},503);
    if(documentReview?.approved!==true)blockers.push({code:'LINKEDIN_EXACT_DOCUMENT_REVIEW_REQUIRED',message:'Het PDF-bestand, de actuele bron, de upload en exact goedgekeurde tekst zijn niet onafhankelijk aan elkaar gekoppeld.'});
  }
  const pass = blockers.length === 0;
  return json({
    ok: pass,
    can_generate: true,
    can_publish: pass,
    identity_gate_decision: pass ? 'PASS' : 'BLOCKED_IDENTITY_GATE',
    identity_gate_version: PARENT_CONTRACT,
    identity_contract: channel === 'linkedin_personal' ? PERSONAL_CONTRACT : PARENT_CONTRACT,
    channel,
    final_text_hash: finalHash,
    violations: blockers,
    ...(imageReview?{linkedin_image_review:imageReview}:{}),
    ...(documentReview?.approved===true?{linkedin_document_review:documentReview}:{}),
    personal_truth_verified: channel === 'linkedin_personal' ? body.personal_truth_verified === true : null,
    ai_native_builder_story_verified: channel === 'linkedin_personal' ? body.ai_native_builder_story_verified === true : null,
    ai_native_builder_policy: channel === 'linkedin_personal' && body.ai_native_builder_story_verified === true ? clean(body.ai_native_builder_policy) : null,
    build_event_verified: channel === 'linkedin_personal' ? body.build_event_verified === true : null,
    personal_life_only_policy: channel === 'linkedin_personal' && body.ai_native_builder_story_verified !== true ? PERSONAL_LIFE_ONLY_POLICY : null,
    personal_life_only_verified: channel === 'linkedin_personal' ? body.personal_life_only_verified === true : null,
    rule_context: { source_updated_at: new Date(newest).toISOString(), generic_rule_check_applied: channel === 'linkedin_company', personal_recent_published_compared: channel === 'linkedin_personal' ? personalHistory.length : null },
  }, pass ? 200 : 422);
});