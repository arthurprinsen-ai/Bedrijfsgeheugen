// English counterpart of the Dutch personal copy rules. Same strictness, other language.
// It never accepts a source; it only judges text for an already verified founder perspective.
const clean=v=>String(v??'').trim();
const words=t=>clean(t).toLowerCase().match(/[a-z\u00c0-\u024f']+/gu)||[];
const EN=new Set('the and of to is that a in it you for not with are be this on who what when your an or as can before should if but'.split(' '));
const NL=new Set('de het een en van dat niet je voor met zijn op te er maar ook als wordt naar bij wat dan deze door geen'.split(' '));
export function isEnglishText(text){
  const w=words(text);
  if(w.length<40)return false;
  const en=w.filter(x=>EN.has(x)).length/w.length,nl=w.filter(x=>NL.has(x)).length/w.length;
  return en>=0.2&&nl<=0.04;
}
export const englishFirstPerson=/\b(?:I|I'm|I'd|I've|I'll|my|me)\b/u;
const stance=/\bI(?:'d|'m| would| do not| don't| still| also| rather)?\s*(?:believe|think|prefer|choose|want|would|ask|start|expect|trust|look|decide|argue|doubt|care|judge|keep|begin|draw|see it|am|do|don't|rather|put|take|favou?r|insist|worry|like|need|call|consider)\b/iu;
const group='(?:clients?|customers?|compan(?:y|ies)|organi[sz]ations?|teams?|boards?|leaders?|executives?|directors?|ministr(?:y|ies)|municipalit(?:y|ies)|colleagues?|people)';
const lived=[
  new RegExp(`\\b(?:I|we)(?:'ve| have| often| regularly| always| frequently| recently| once| keep| still| now)*\\s+(?:see|saw|seen|seeing|notice|noticed|hear|heard|hearing|meet|met|meeting|spoke|spoken|talk|talked|visit|visited|advise|advised|help|helped|helping|work|worked|working|coach|coached|train|trained)\\b[^.!?\\n]{0,80}\\b${group}\\b`,'iu'),
  /\b(?:my|our)\s+(?:clients?|customers?|team|employer|colleagues?|projects?|assignments?)\b/iu,
  /\bat (?:a|one|another|my|our) (?:client|customer|company|employer|bank|ministry|municipality)\b/iu,
  /\b(?:last (?:week|month|year)|yesterday|this morning|recently),? I\b|\bI (?:recently|once)\b/iu,
  /\bin my (?:\d+ |many |daily )?(?:years|work|experience|career|practice|projects?)\b/iu,
];
const impact=/\b(?:I|we)(?:'ve| have)?\s+(?:saved|reduced|cut|increased|doubled|halved|delivered|achieved|improved|built|launched|implemented|rolled out|migrated)\b/iu;
const praise=/\b(?:world[- ]class|leading expert|one of the (?:few|best)|thought leader|visionary|guru|I know everything|nobody else|unlike (?:other|most) (?:agencies|consultants|experts)|just another (?:AI )?agency|my (?:unique )?expertise)\b/iu;
const hype=/\b(?:game[- ]chang(?:er|ing)|unlock(?:s|ing)?|revolution(?:ary|ise|ize)?|supercharge|fast-paced world|in today's|cutting[- ]edge|the future is (?:here|now)|disrupt(?:ive|ion)?)\b/iu;
const cta=/\b(?:book a|sign up|send me a|message me|dm me|get in touch|reach out|contact me|visit (?:our|my)|download|free scan|buy now|schedule a (?:call|demo))\b/iu;
const bait=/\b(?:comment (?:yes|no|below|with)|like (?:this )?if|tag (?:someone|a)|share this post|follow me|repost if|agree\?|thoughts\?)/iu;
const stats=/\b\d+(?:[.,]\d+)?\s*(?:%|percent|per cent|times|x\b|million|billion|companies|organi[sz]ations|employees|models|hours)|\b(?:one|two|three|four|five|six|seven|eight|nine)\s+(?:out of|in)\s+(?:three|four|five|ten|a hundred)\b|[€$£]\s?\d/iu;
const names=/\b(?:Swift|SWIFT|Fluor|Patagonia|Asito|Cargill|IKEA|Achmea|[Ii]rixs|Proposo|Ikwilvanmijnautoaf)\b/u;
const vendors=/\b(?:OpenAI|ChatGPT|GPT-?\d|Anthropic|Claude|Gemini|Mistral|Llama|Copilot|DeepSeek|Grok)\b/iu;
const guarantee=/\b(?:guarantee[sd]?|fully compliant|100% secure|(?:GDPR|AI Act)[- ](?:proof|certified|compliant))\b/iu;
export function englishPersonalCopyViolations(text){
  const body=clean(text),out=[];
  const no=(re,code)=>{if(re.test(body))out.push(code);};
  if(!isEnglishText(body))out.push('PERSONAL_ENGLISH_LANGUAGE_REQUIRED');
  if(!stance.test(body))out.push('PERSONAL_CONCRETE_OWN_MOMENT_REQUIRED');
  if(lived.some(re=>re.test(body)))out.push('PERSONAL_FOUNDER_UNVERIFIED_LIVED_TEAM_OR_CLIENT_CLAIM');
  no(impact,'PERSONAL_FOUNDER_UNVERIFIED_IMPLEMENTATION_OR_IMPACT_CLAIM');
  no(praise,'PERSONAL_ENGLISH_SELF_PRAISE');
  no(hype,'PERSONAL_ENGLISH_GENERIC_HYPE');
  no(cta,'PERSONAL_SALES_CTA_NOT_ALLOWED');
  no(bait,'PERSONAL_ENGAGEMENT_BAIT_NOT_ALLOWED');
  no(stats,'PERSONAL_ENGLISH_UNSOURCED_STATISTIC');
  no(names,'PERSONAL_ENGLISH_EMPLOYER_OR_CLIENT_NAME');
  no(vendors,'PERSONAL_ENGLISH_VENDOR_OR_MODEL_NAME');
  no(guarantee,'PERSONAL_ENGLISH_LEGAL_OR_SECURITY_GUARANTEE');
  return out;
}
export const englishBuyerOpening=/\b(?:compan(?:y|ies)|business(?:es)?|organi[sz]ations?|leaders?|boards?|executives?|governments?|public|decisions?|decid(?:e|ing)|risks?|costs?|budgets?|time|people|teams?|customers?|citizens?|owners?|suppliers?|contracts?|strateg(?:y|ies)|polic(?:y|ies)|work)\b/iu;
