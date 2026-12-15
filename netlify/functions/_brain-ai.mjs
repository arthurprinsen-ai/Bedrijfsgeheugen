import { runGovernedProductionAI } from '../../platform/brain/production-ai.mjs';
import { createProviderRegistry } from '../../platform/intelligence/provider-registry.mjs';
import { ACTIONS, DECISIONS } from '../../platform/policy/policy-engine.mjs';
import { createAIUseCase, AI_RISK_CLASSES, AI_USE_CASE_STATES } from '../../platform/policy/ai-register.mjs';
import { normalizeProviderTokenUsage } from '../../platform/cost/ai-token-usage.mjs';
import { createAiUsageStore } from './_ai-usage-store.mjs';
import { createDataSovereigntyClient } from './_data-sovereignty-client.mjs';

const MODEL_ID = 'OPENAI-GPT-5-MINI';
const MODEL = 'gpt-6.1-terra';
const TRANSLATION_MODEL_ID = 'OPENAI-GPT-5-MINI-TRANSLATION';
const TRANSLATION_MODEL = 'gpt-6.1-terra';

async function assertTenantAiAllowed(tenantId,sovereigntyClient=null){
  if(!tenantId)throw Object.assign(new Error('DATA_SOVEREIGNTY_TENANT_REQUIRED'),{code:'DATA_SOVEREIGNTY_TENANT_REQUIRED'});
  return (sovereigntyClient??createDataSovereigntyClient()).assertAiAllowed(tenantId);
}

const providerRegistry = createProviderRegistry([
  {
    id:MODEL_ID, provider:'OpenAI', model:MODEL, status:'Approved',
    allowedDataClasses:['Public','Confidential'], allowedPurposes:['website-answer','portal-project-answer'],
    trainingAllowed:false, persistentProviderMemory:false,
  },
  {
    id:TRANSLATION_MODEL_ID, provider:'OpenAI', model:TRANSLATION_MODEL, status:'Approved',
    allowedDataClasses:['Public','Confidential'], allowedPurposes:['ui-translation'],
    trainingAllowed:false, persistentProviderMemory:false,
  }
]);

const aiUseCases = [
  createAIUseCase({ id:'AI-WEBSITE-QA', tenantId:'PUBLIC', purpose:'website-answer', ownerId:'Bedrijfsgeheugen', legalRole:'Deployer', riskClass:AI_RISK_CLASSES.TRANSPARENCY, providerModelId:MODEL_ID, dataClasses:['Public'], humanOversight:'Escalate when provided sources do not answer', autonomy:'L1', controls:['SOURCE_ONLY','TRANSPARENCY','NO_PERSISTENCE'], evidence:['WEBSITE-INDEX'], state:AI_USE_CASE_STATES.ACTIVE }),
  createAIUseCase({ id:'AI-PORTAL-QA', tenantId:'REQUEST_SCOPED', purpose:'portal-project-answer', ownerId:'Bedrijfsgeheugen', legalRole:'Deployer', riskClass:AI_RISK_CLASSES.TRANSPARENCY, providerModelId:MODEL_ID, dataClasses:['Confidential'], humanOversight:'User initiates every request; no autonomous action', autonomy:'L1', controls:['REQUEST_SCOPED_CONTEXT','NO_PERSISTENCE'], evidence:['PORTAL-REQUEST-CONTEXT'], state:AI_USE_CASE_STATES.ACTIVE }),
  createAIUseCase({ id:'AI-PUBLIC-TRANSLATION', tenantId:'PUBLIC', purpose:'ui-translation', ownerId:'Bedrijfsgeheugen', legalRole:'Deployer', riskClass:AI_RISK_CLASSES.TRANSPARENCY, providerModelId:TRANSLATION_MODEL_ID, dataClasses:['Public'], humanOversight:'User can switch back to canonical Dutch source', autonomy:'L1', controls:['TRANSLATION_ONLY','NO_PERSISTENCE'], evidence:['SOURCE-TEXT'], state:AI_USE_CASE_STATES.ACTIVE }),
  createAIUseCase({ id:'AI-PORTAL-TRANSLATION', tenantId:'REQUEST_SCOPED', purpose:'ui-translation', ownerId:'Bedrijfsgeheugen', legalRole:'Deployer', riskClass:AI_RISK_CLASSES.TRANSPARENCY, providerModelId:TRANSLATION_MODEL_ID, dataClasses:['Confidential'], humanOversight:'User can switch back to canonical Dutch source', autonomy:'L1', controls:['REQUEST_SCOPED_CONTEXT','TRANSLATION_ONLY','NO_PERSISTENCE'], evidence:['VISIBLE-PORTAL-TEXT'], state:AI_USE_CASE_STATES.ACTIVE }),
];

const policies = [
  { id:'PUBLIC-WEBSITE-QA', subjectId:'public-visitor', action:ACTIONS.AI_PROCESS, resourceType:'QuestionContext', purpose:'website-answer', dataClass:'Public', tenantId:'PUBLIC', decision:DECISIONS.ALLOW },
  { id:'PORTAL-REQUEST-QA', subjectId:'portal-requester', action:ACTIONS.AI_PROCESS, resourceType:'QuestionContext', purpose:'portal-project-answer', dataClass:'Confidential', tenantId:'REQUEST_SCOPED', decision:DECISIONS.ALLOW },
  { id:'PUBLIC-UI-TRANSLATION', subjectId:'public-visitor', action:ACTIONS.AI_PROCESS, resourceType:'TranslationContext', purpose:'ui-translation', dataClass:'Public', tenantId:'PUBLIC', decision:DECISIONS.ALLOW },
  { id:'PORTAL-UI-TRANSLATION', subjectId:'portal-requester', action:ACTIONS.AI_PROCESS, resourceType:'TranslationContext', purpose:'ui-translation', dataClass:'Confidential', tenantId:'REQUEST_SCOPED', decision:DECISIONS.ALLOW },
];

async function openai({ authorized, apiKey, system, maxTokens, renderUser, provenance, model = MODEL, fetchImpl = fetch }) {
  if (!apiKey) throw new Error('OpenAI API key missing');
  const response = await fetchImpl('https://api.openai.com/v1/chat/completions', {
    method:'POST',
    headers:{ 'content-type':'application/json', authorization:'Bearer '+apiKey },
    body:JSON.stringify({
      model, reasoning_effort:'low', max_completion_tokens:maxTokens,
      messages:[{ role:'system', content:system }, { role:'user', content:renderUser(authorized.context) }]
    }),
  });
  if (!response.ok) {
    let detail = '';
    try { const body = await response.json(); detail = [body.error?.type, body.error?.message].filter(Boolean).join(' - ').slice(0,200); } catch { detail = 'geen leesbare melding'; }
    throw new Error('OPENAI_PROVIDER_ERROR_'+response.status+':'+detail);
  }
  const data = await response.json();
  if (data.choices?.[0]?.message?.refusal) throw new Error('OPENAI_REFUSAL');
  const text = String(data.choices?.[0]?.message?.content ?? '').trim();
  if (!text) {
    // Reasoning models use invisible reasoning tokens from the same completion budget.
    // A finish_reason=length with no visible text is an exhausted budget, NOT a valid answer.
    // Never expose provider payload or customer question in logs/headers.
    if (data.choices?.[0]?.finish_reason === 'length') throw new Error('OPENAI_OUTPUT_BUDGET_EXHAUSTED');
    throw new Error('OPENAI_EMPTY_RESPONSE');
  }
  return { type:'Observation', text, provenance, confidence:0.7, containsRestrictedData:false, containsUnexpectedPII:false, providerUsage:data.usage ?? null };
}

async function attachTokenUsage(result, { requestId, componentKey, usageStore, usageContext, at = new Date().toISOString() }) {
  const { providerUsage, ...safeResult } = result;
  if (!providerUsage) return Object.freeze({ ...safeResult, tokenUsage:null, tokenMetering:'UNAVAILABLE', canonicalTokenMetering:'UNAVAILABLE' });
  const tokenUsage = normalizeProviderTokenUsage({ provider:'OpenAI', providerModelId:safeResult?.provenance?.providerModelId ?? MODEL_ID, componentKey, requestId, usage:providerUsage, at });
  try {
    const metering=await (usageStore ?? createAiUsageStore()).record(tokenUsage, usageContext);
    return Object.freeze({
      ...safeResult,
      tokenUsage,
      tokenMetering:'RECORDED',
      canonicalTokenMetering:metering?.canonicalRecorded===true?'RECORDED':'PENDING',
    });
  } catch {
    return Object.freeze({ ...safeResult, tokenUsage, tokenMetering:'UNAVAILABLE', canonicalTokenMetering:'UNAVAILABLE' });
  }
}

export async function runWebsiteAnswer({ question, fragments, apiKey, system, fetchImpl = fetch, usageStore, usageContext, requestId = crypto.randomUUID() }) {
  const result = await runGovernedProductionAI({
    request:{ requestId, tenantId:'PUBLIC', requesterId:'public-visitor', aiUseCaseId:'AI-WEBSITE-QA', purpose:'website-answer', resourceType:'QuestionContext', resourceId:requestId, providerModelId:MODEL_ID, dataClass:'Public', context:{ question, fragments } },
    policies, providerRegistry, aiUseCases, contextPolicy:{ allowedFields:['question','fragments'], pseudonymizeFields:[] },
    invokeModel:authorized => openai({ authorized, apiKey, system, maxTokens:2200, fetchImpl, provenance:{ source:'website-index', providerModelId:MODEL_ID }, renderUser:ctx => `FRAGMENTEN VAN DE SITE:\n\n${ctx.fragments}\n\n---\n\nVRAAG VAN DE BEZOEKER:\n${ctx.question}` }),
  });
  return attachTokenUsage(result, { requestId, componentKey:'agent:website-qa', usageStore, usageContext:{ ...(usageContext ?? {}), tenantId:'PUBLIC', activityType:'website_qa' } });
}

export async function runPortalAnswer({ question, projectContext, tenantId, apiKey, system, fetchImpl = fetch, usageStore, usageContext, sovereigntyClient=null, requestId = crypto.randomUUID() }) {
  await assertTenantAiAllowed(tenantId,sovereigntyClient);
  const result = await runGovernedProductionAI({
    request:{ requestId, tenantId:'REQUEST_SCOPED', requesterId:'portal-requester', aiUseCaseId:'AI-PORTAL-QA', purpose:'portal-project-answer', resourceType:'QuestionContext', resourceId:requestId, providerModelId:MODEL_ID, dataClass:'Confidential', context:{ question, projectContext } },
    policies, providerRegistry, aiUseCases, contextPolicy:{ allowedFields:['question','projectContext'], pseudonymizeFields:[] },
    invokeModel:authorized => openai({ authorized, apiKey, system, maxTokens:2200, fetchImpl, provenance:{ source:'request-scoped-project-context', providerModelId:MODEL_ID }, renderUser:ctx => `PROJECTGEGEVENS (JSON):\n\n${ctx.projectContext}\n\n---\n\nVRAAG VAN DE KLANT:\n${ctx.question}` }),
  });
  return attachTokenUsage(result, { requestId, componentKey:'agent:portal-qa', usageStore, usageContext:{ ...(usageContext ?? {}), activityType:'portal_qa' } });
}


export async function runTranslation({ strings, source='nl', target='en', dataClass='Public', tenantId=null, apiKey, fetchImpl=fetch, usageStore, sovereigntyClient=null, requestId=crypto.randomUUID() }) {
  const isPortal = dataClass === 'Confidential';
  if(isPortal)await assertTenantAiAllowed(tenantId,sovereigntyClient);
  const policyTenantId = isPortal ? 'REQUEST_SCOPED' : 'PUBLIC';
  const requesterId = isPortal ? 'portal-requester' : 'public-visitor';
  const aiUseCaseId = isPortal ? 'AI-PORTAL-TRANSLATION' : 'AI-PUBLIC-TRANSLATION';
  const system = 'You are the Bedrijfsgeheugen translation layer. Translate faithfully between Dutch and English. Preserve meaning, product names, numbers, currencies, URLs, punctuation and placeholders. Never add claims, explanations or marketing copy. Return ONLY a valid JSON array of strings in the same order and same length as the input.';
  const result = await runGovernedProductionAI({
    request:{ requestId, tenantId:policyTenantId, requesterId, aiUseCaseId, purpose:'ui-translation', resourceType:'TranslationContext', resourceId:requestId, providerModelId:TRANSLATION_MODEL_ID, dataClass, context:{ strings, source, target } },
    policies, providerRegistry, aiUseCases,
    contextPolicy:{ allowedFields:['strings','source','target'], pseudonymizeFields:[] },
    invokeModel:authorized => openai({
      authorized, apiKey, system, maxTokens:2600, model:TRANSLATION_MODEL, fetchImpl,
      provenance:{ source:isPortal?'visible-portal-text':'public-site-text', providerModelId:TRANSLATION_MODEL_ID },
      renderUser:ctx => JSON.stringify({source:ctx.source,target:ctx.target,strings:ctx.strings})
    }),
  });
  let translations;
  const raw = String(result.text || '').trim();
  const candidates = [raw];
  const fenced = raw.match(/\`\`\`(?:json)?\\s*([\\s\\S]*?)\`\`\`/i);
  if (fenced?.[1]) candidates.push(fenced[1].trim());
  const firstBracket = raw.indexOf('[');
  const lastBracket = raw.lastIndexOf(']');
  if (firstBracket >= 0 && lastBracket > firstBracket) candidates.push(raw.slice(firstBracket,lastBracket+1));
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (Array.isArray(parsed)) { translations = parsed; break; }
    } catch {}
  }
  if (!Array.isArray(translations)) throw new Error('Translation response was not valid JSON');
  if (translations.length !== strings.length || translations.some(x=>typeof x !== 'string')) throw new Error('Translation response shape mismatch');
  const metered = await attachTokenUsage(result, {
    requestId,
    componentKey:isPortal?'agent:portal-translation':'agent:website-translation',
    usageStore,
    usageContext:{tenantId:tenantId||policyTenantId,activityType:'ui_translation'}
  });
  return Object.freeze({ translations, tokenUsage:metered.tokenUsage, tokenMetering:metered.tokenMetering, canonicalTokenMetering:metered.canonicalTokenMetering });
}
