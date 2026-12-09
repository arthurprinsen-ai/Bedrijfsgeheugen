import { createHash } from 'node:crypto';
import seoOrderMap from '../../site/seo-order-map.json' with { type: 'json' };
import { qualifyCommercialOpportunity, prioritizeCommercialOpportunities } from '../../brain/revenue/commercial-opportunity-qualification.mjs';
import { planOpportunityFollowups } from '../../brain/revenue/opportunity-next-action-coverage.mjs';
import { planDailyConversion } from '../../tools/seo-growth/daily-conversion-planner.mjs';
import { createGrowthDailyBatch } from '../../tools/seo-growth/daily-batched-writeback.mjs';
import {evidenceConvergence,latentDemandScore,choosePortfolio,offerLearning,buildPrediction,intelligenceScorecard,learningLifecycle,buildRelationshipRecord,companyIntelligenceProfile,whitespaceScore,calibratePrediction,decayConfidence,attributionSummary} from '../../platform/growth-intelligence-engine.mjs';

const isoDay=d=>d.toISOString().slice(0,10);
const slug=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80);
const n=v=>Number.isFinite(Number(v))?Number(v):0;
const uniq=a=>[...new Set((a||[]).filter(Boolean).map(String))];

function createRestStore({fetchFn=globalThis.fetch,baseUrl=process.env.BG_SOCIAL_LEARNING_SUPABASE_URL||process.env.BG_PORTAL_EU_SUPABASE_URL,token=process.env.BG_SOCIAL_LEARNING_SERVICE_TOKEN||process.env.BG_PORTAL_EU_SERVICE_ROLE_TOKEN||process.env.SUPABASE_SERVICE_ROLE_KEY}={}){
  if(!fetchFn||!baseUrl||!token)throw new Error('growth intelligence store configuration missing');
  // Existing Netlify service-role fallback must belong to this exact Supabase project.
  // Never send privileged credentials to a mismatched PostgREST host.
  if(token===process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY){
    let claim;try{claim=JSON.parse(Buffer.from(String(token).split('.')[1]||'', 'base64url').toString('utf8'));}catch{throw new Error('GROWTH_STORE_SERVICE_ROLE_JWT_INVALID');}
    const host=new URL(baseUrl).hostname;const project=host.endsWith('.supabase.co')?host.split('.')[0]:null;
    if(!project||claim.ref!==project||claim.role!=='service_role')throw new Error('GROWTH_STORE_SERVICE_ROLE_PROJECT_MISMATCH');
  }
  const root=String(baseUrl).replace(/\/$/,'')+'/rest/v1';
  const headers={apikey:token,authorization:`Bearer ${token}`,'content-type':'application/json'};
  async function call(path,init={}){const r=await fetchFn(root+path,{...init,headers:{...headers,...(init.headers||{})}});const text=await r.text();if(!r.ok)throw new Error(`growth intelligence store ${r.status}: ${text.slice(0,300)}`);return text?JSON.parse(text):null;}
  const read=(table,query)=>call(`/${table}?${query}`);
  const upsert=(table,rows,onConflict)=>call(`/${table}?on_conflict=${encodeURIComponent(onConflict)}`,{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify(Array.isArray(rows)?rows:[rows])});
  const patch=(table,query,row)=>call(`/${table}?${query}`,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(row)});
  // Queue only within THIS invocation; durable writes still go to existing Supabase tables.
  const batch=createGrowthDailyBatch({upsert,patch,maxRows:40});
  const scheduledOpportunityDates=new Map();
  return {
    async listInputs(){const [signals,keywords,bilingualKeywords,engagement,connections,opportunities,learnings,offers,applications,decisions,obligations,evidence,growthOutcomes,salesOutcomes,growthEvents,humanViewProbe,growthPageDaily,seoSearch]=await Promise.all([
      read('bg_externe_signalen','select=*&toegestaan=eq.true&order=opgehaald_op.desc&limit=200'),
      read('bg_zoekwoordkansen','select=*&order=kansscore.desc.nullslast&limit=100'),
      read('powerhouse_seo_keyword_revenue_priority_v1','select=*&order=revenue_opportunity_score.desc&limit=100'),
      read('linkedin_engagement_events','select=*&is_test=eq.false&order=occurred_at.desc&limit=200'),
      read('bg_connecties','select=linkedin_url,naam,bedrijf,rol,prioriteit,status,extra,bijgewerkt_op&order=prioriteit.desc.nullslast&limit=500'),
      read('powerhouse_opportunities','select=*&status=eq.open&order=updated_at.desc&limit=1000'),
      read('revenue_learnings','select=*&order=updated_at.desc&limit=200'),
      read('offerte_inzendingen','select=*&order=aangemaakt.desc&limit=100'),
      read('revenue_learning_applications','select=*&order=updated_at.desc&limit=500'),
      read('revenue_learning_decisions','select=*&order=recorded_at.desc&limit=500'),
      read('revenue_learning_obligations','select=*&status=eq.OPEN&order=due_at.asc.nullslast&limit=500'),
      read('revenue_learning_evidence','select=*&order=evaluated_at.desc.nullslast&limit=500'),
      read('growth_outcomes','select=*&order=occurred_at.desc&limit=500'),
      read('powerhouse_sales_outcomes','select=*&order=occurred_at.desc&limit=500'),
      read('growth_events', 'select=event_id,event_type,canonical,occurred_at,is_robot&event_type=in.(engaged_view,primary_cta_click)&is_robot=eq.false&occurred_at=gte.'+encodeURIComponent(new Date(Date.now()-28*86400000).toISOString())+'&order=occurred_at.desc&limit=2500'),
      // Separate read-only human-event freshness probe. No identifiers, browser fingerprint, session reconstruction or extra scheduler.
      read('growth_events','select=event_type,canonical,occurred_at,is_robot&event_type=eq.page_view&is_robot=eq.false&occurred_at=gte.'+
        encodeURIComponent(new Date(Date.now()-28*86400000).toISOString())+'&order=occurred_at.desc&limit=100'),
      read('growth_page_daily', 'select=day,canonical,intent_owner,page_views,cta_clicks,qualified_leads,won_orders,revenue_eur,updated_at&day=gte.'+new Date(Date.now()-28*86400000).toISOString().slice(0,10)+'&order=day.desc&limit=1500'),
      read('bg_zoekprestaties', 'select=datum,pagina,zoekterm,klikken,vertoningen,ctr,positie,opgehaald_op&datum=gte.'+new Date(Date.now()-35*86400000).toISOString().slice(0,10)+'&order=opgehaald_op.desc&limit=2000')]);
      return {signals,keywords,bilingualKeywords,engagement,connections,opportunities,learnings,offers,applications,decisions,obligations,evidence,growthOutcomes,salesOutcomes,growthEvents,humanViewProbe,growthPageDaily,seoSearch};},
    upsertOpportunity:r=>batch.queueUpsert('powerhouse_opportunities',r,'opportunity_key'),
    // Compare-and-set guarded by the exact opportunity and the original due-date cut-off:
    // a newer independently scheduled follow-up may never be overwritten.
    scheduleOpportunity:(key,dueAt,cutoff)=>{
      scheduledOpportunityDates.set(key,{key,dueAt,cutoff});
      return Promise.resolve();
    },
    recordDecision:r=>batch.queueUpsert('revenue_learning_decisions',r,'tenant_id,decision_id'),
    recordObligation:r=>batch.queueUpsert('revenue_learning_obligations',r,'tenant_id,obligation_id'),
    recordBrain:r=>batch.queueUpsert('brain_records',r,'tenant_id,record_id'),
    recordOfferEvidence:r=>batch.queueUpsert('revenue_learning_evidence',r,'tenant_id,evidence_id'),
    recordApplication:r=>batch.queueUpsert('revenue_learning_applications',r,'tenant_id,application_id'),
    updateObligation:(id,row)=>batch.queuePatch('revenue_learning_obligations',`tenant_id=eq.canonical&obligation_id=eq.${encodeURIComponent(id)}`,row),
    reviewLearning:(id,row)=>batch.queuePatch('revenue_learnings',`tenant_id=eq.canonical&learning_id=eq.${encodeURIComponent(id)}`,row),
    flush:async()=>{
      // Complete existing canonical upserts first: never race a generated opportunity
      // upsert against its next-action-date update.
      const durable=await batch.flush();
      let applied=0,concurrent=0;
      const items=[...scheduledOpportunityDates.values()];
      for(let i=0;i<items.length;i+=4){
        const group=await Promise.all(items.slice(i,i+4).map(async item=>{
          const query='opportunity_key=eq.'+encodeURIComponent(item.key)+
            '&status=eq.open&or='+encodeURIComponent(
              '(next_action_at.is.null,next_action_at.lte.'+item.cutoff+')');
          const rows=await patch('powerhouse_opportunities',query,{
            next_action_at:item.dueAt,updated_at:item.cutoff
          });
          if(!Array.isArray(rows))throw new Error('FOLLOWUP_PROVIDER_READBACK_MISSING');
          return rows.length===1;
        }));
        applied+=group.filter(Boolean).length;
        concurrent+=group.filter(v=>!v).length;
      }
      return {...durable,followupDatesApplied:applied,followupDatesConcurrentlyChanged:concurrent};
    }
  };
}

function brainEntity({id,subject,payload,evidenceIds=[],at}){return {tenant_id:'canonical',record_id:id,record_type:'Entity',record_kind:'entity',subject_id:subject,status:'VERIFIED',observed_at:at,executed:true,verified:true,result:{state:'ENTITY_CURRENT'},evidence_ids:uniq(evidenceIds),provenance:{runtime:'growth-intelligence-v2'},payload,idempotency_key:id,source_revision:'growth-intelligence-v2',updated_at:at};}

function outcomeValue(e,metric){if(!e)return null;const m=String(metric||'qualified_leads');if(m==='revenue_eur')return n(e.revenue_eur);if(m==='orders')return n(e.orders);if(m==='proposals')return n(e.proposals);return n(e.qualified_leads);}
function baselineValue(e,metric){const a=e?.attributes||{},m=String(metric||'qualified_leads');return a[`baseline_${m}`]===null||a[`baseline_${m}`]===undefined?null:n(a[`baseline_${m}`]);}

export function createGrowthIntelligenceDaily({store,now=()=>new Date()}={}){
  return async()=>{const active=store||createRestStore();const at=now(),atIso=at.toISOString(),day=isoDay(at);const input=await active.listInputs();
    const signals=(input.signals||[]).map(s=>({type:'external_market',quality:n(s.brontrouw||s.vertrouwen)/100||.5,relevance:n(s.relevantie)/100||.5,ref:s.url}));
    const bilingual=(input.bilingualKeywords||[]).map(s=>({
      zoekwoord:s.keyword,
      zoekvolume:s.search_volume,
      cpc:s.cpc_eur,
      kansscore:s.revenue_opportunity_score,
      locale:s.locale,
      market:s.market,
      canonical_owner:s.canonical_owner,
      conversion_destination:s.conversion_destination,
      bron:s.source||'dataforseo'
    }));
    const seenKeywords=new Set();
    const keywordRows = [];
    for (const row of [...bilingual, ...(input.keywords || [])]) {
      const query = String(row.zoekwoord || '').trim();
      if (!query) continue;
      const locale = String(row.locale || '').trim() || 'nl';
      const market = String(row.market || '').trim() || 'Netherlands';
      const parts = [locale, market, query].map(value => value.normalize('NFC').toLowerCase());
      const identity = JSON.stringify(parts);
      if (seenKeywords.has(identity)) continue;
      seenKeywords.add(identity);
      keywordRows.push({ row, query, locale, market, identity, ref: `search:${parts.map(encodeURIComponent).join(':')}` });
    }
    const selectedKeywords = keywordRows.sort((a, b) => n(b.row.kansscore) - n(a.row.kansscore)).slice(0, 30);
    const keywords = selectedKeywords.map(({ row, ref }) => ({
      type: 'search',
      quality: Math.min(1, n(row.kansscore) / 130 || .5),
      relevance: Math.min(1, Math.log10(n(row.zoekvolume) + 1) / 5),
      ref
    }));
    const engagement=(input.engagement||[]).map(s=>({type:'engagement',quality:s.engagement_type==='dm'?1:.7,relevance:.8,ref:s.event_key}));
    const convergence=evidenceConvergence([...signals,...keywords,...engagement]);
    let graphEntities=0,graphRelations=0,whitespaceRecords=0;

    const companyNames=uniq([...(input.engagement||[]).map(e=>e.company_name),...(input.connections||[]).filter(c=>n(c.prioriteit)>=80).map(c=>c.bedrijf)]).slice(0,50);
    for(const company of companyNames){const connection=(input.connections||[]).filter(c=>String(c.bedrijf||'').toLowerCase()===company.toLowerCase()).sort((a,b)=>n(b.prioriteit)-n(a.prioriteit))[0]||null;const profile=companyIntelligenceProfile({company,connection,engagementEvents:input.engagement||[],externalSignals:input.signals||[],now:atIso});await active.recordBrain(brainEntity({id:`entity:company:${slug(company)}`,subject:`company:${slug(company)}`,payload:{entity_type:'company',fact_status:'OBSERVED',profile,review_at:new Date(at.getTime()+90*86400000).toISOString()},evidenceIds:profile.sourceRefs,at:atIso}));graphEntities++;
      if(profile.observed.role){await active.recordBrain(buildRelationshipRecord({fromType:'company',fromKey:company,toType:'role',toKey:profile.observed.role,relation:'has_role',confidence:Math.max(.5,Math.min(1,profile.observed.connectionPriority/100)),evidenceRefs:profile.sourceRefs,observedAt:atIso,reviewAt:new Date(at.getTime()+90*86400000).toISOString()}));graphRelations++;}
      for(const e of (input.engagement||[]).filter(x=>String(x.company_name||'').toLowerCase()===company.toLowerCase()&&x.content_key).slice(0,10)){await active.recordBrain(buildRelationshipRecord({fromType:'company',fromKey:company,toType:'content',toKey:e.content_key,relation:'engaged_with',confidence:e.engagement_type==='dm'?1:.75,evidenceRefs:[e.event_key],observedAt:e.occurred_at||atIso,reviewAt:new Date(at.getTime()+90*86400000).toISOString()}));graphRelations++;}
    }

    for (const { row, query, locale, market, identity, ref } of selectedKeywords) {
      // The same full keyword can have distinct intent owners across locales and markets.
      const key = createHash('sha256').update(identity).digest('hex');
      const tokens = query.toLowerCase().split(/\s+/).filter(token => token.length > 2);
      const matching = (input.signals || []).filter(signal => {
        const text = [signal.titel, signal.samenvatting, signal.onderwerp].filter(Boolean).join(' ').toLowerCase();
        return tokens.some(token => text.includes(token));
      });
      const evidenceQuality = matching.length
        ? matching.reduce((sum, signal) => sum + (n(signal.vertrouwen || signal.brontrouw) / 100 || .5), 0) / matching.length
        : convergence.score;
      const whitespace = whitespaceScore({
        searchDemand: n(row.kansscore), observedSupply: Math.min(100, matching.length * 20),
        evidenceQuality, commercialFit: .75
      });
      const refs = uniq([ref, ...matching.map(signal => signal.url)]);
      const reviewAt = new Date(at.getTime() + 30 * 86400000).toISOString();
      await active.recordBrain(brainEntity({
        id: `entity:market-whitespace:${key}`, subject: `market-topic:${key}`, at: atIso, evidenceIds: refs,
        payload: {
          entity_type: 'market_whitespace', fact_status: 'MIXED', query, locale, market,
          canonical_owner: row.canonical_owner || null, conversion_destination: row.conversion_destination || null,
          search_volume: n(row.zoekvolume), cpc: n(row.cpc), search_demand: n(row.kansscore),
          observed_supply_count: matching.length, observed_supply_domains: uniq(matching.map(signal => signal.domein)),
          whitespace, review_at: reviewAt
        }
      }));
      graphEntities++;
      whitespaceRecords++;
      await active.recordBrain(buildRelationshipRecord({
        fromType: 'search_term', fromKey: key, toType: 'market_whitespace', toKey: key,
        relation: 'indicates_gap', confidence: whitespace.score, evidenceRefs: refs, observedAt: atIso, reviewAt
      }));
      graphRelations++;
    }

    // All canonical opportunities are read within the existing daily executor; never open a second CRM or scheduler.
    // External signals and social attention cannot qualify a buyer without independently linked first-party proof.
    const commercialReadiness=prioritizeCommercialOpportunities(input.opportunities||[],{salesOutcomes:input.salesOutcomes||[],now:atIso});
    const commercialReadinessByKey=new Map(commercialReadiness.prioritized.map(item=>[item.opportunityKey,item]));
    // Reuse canonical assessment; schedule ONLY internal review obligations, never an outbound send.
    // Each review has a stable idempotency key and its source opportunity gets a guarded due-date.
    const followupPlan=planOpportunityFollowups({
      opportunities:input.opportunities||[],assessments:commercialReadiness.prioritized,
      now:atIso,limit:24,highPriorityLimit:8
    });
    if(followupPlan.actions.length&&typeof active.scheduleOpportunity!=='function')
      throw new Error('CANONICAL_FOLLOWUP_DURABLE_STORE_REQUIRED');
    for(const planned of followupPlan.actions){
      await active.recordObligation(planned.obligation);
      await active.scheduleOpportunity(planned.opportunityKey,planned.dueAt,atIso);
    }
    const immediate=commercialReadiness.prioritized.filter(item=>item.classification!=='RESEARCH_REQUIRED'&&item.classification!=='NO_CONTACT').slice(0,8);
    const research=commercialReadiness.prioritized.filter(item=>item.classification==='RESEARCH_REQUIRED');
    const researchStart=research.length?(Math.floor(Date.parse(day+'T00:00:00Z')/86400000)*12)%research.length:0;
    const dailyResearch=Array.from({length:Math.min(Math.max(0,12-immediate.length),research.length)},
      (_,index)=>research[(researchStart+index)%research.length]);
    for(const item of [...immediate,...dailyResearch]){
      const id='commercial-readiness:'+day+':'+slug(item.opportunityKey);
      await active.recordBrain({tenant_id:'canonical',record_id:id,record_type:'CurrentState',record_kind:'current_state',
        subject_id:'growth-revenue-os-1m-2027-v1',status:'OBSERVED',observed_at:atIso,executed:false,verified:false,
        result:{state:item.classification,next_best_action:item.nextAction,commercial_action_executed:false,
          sellable:item.sellable,qualification_score:item.qualificationScore,observed_revenue_eur:item.observedRevenueEur,
          verified_funnel:item.verifiedFunnel},evidence_ids:item.evidenceRefs,
        provenance:{runtime:'growth-intelligence-daily-v2',date:day,assessment_contract:'commercial-opportunity-evidence-v1',
          outcome_scan_scope:'bounded_latest_500',offer_not_same_as_payment:true},
        payload:{opportunity_key:item.opportunityKey,missing_evidence:item.missingEvidence,
          expected_value_eur:item.expectedValueEur,execution_authority:item.status,
          privacy_outreach_gate:'NOT_GRANTED_BY_QUALIFICATION'},
        idempotency_key:id,source_revision:'commercial-opportunity-evidence-v1',updated_at:atIso});
    }
    const byCompany=new Map();for(const e of input.engagement||[]){if(!e.company_name)continue;const key=e.company_name.trim(),x=byCompany.get(key)||{events:0,latest:e.occurred_at};x.events++;if(String(e.occurred_at)>String(x.latest))x.latest=e.occurred_at;byCompany.set(key,x);}
    const existingByKey=new Map((input.opportunities||[]).filter(o=>o.opportunity_key).map(o=>[String(o.opportunity_key),o]));
    const scored=[];
    for(const [company,ev] of byCompany){
      const connection=(input.connections||[]).filter(c=>String(c.bedrijf||'').toLowerCase()===company.toLowerCase()).sort((a,b)=>n(b.prioriteit)-n(a.prioriteit))[0];
      const oppKey='latent-demand:'+slug(company),existing=existingByKey.get(oppKey);
      const qualified=existing?commercialReadinessByKey.get(oppKey):null;
      const expectedValue=qualified?.expectedValueEur??null;
      const score=latentDemandScore({problemProbability:Math.min(95,50+convergence.independentTypes*8),
        timing:Math.min(95,55+ev.events*8),fit:connection?n(connection.prioriteit):50,
        relationshipWarmth:Math.min(100,ev.events*20+(connection?20:0)),evidenceQuality:convergence.score,
        expectedValueEur:expectedValue??0});
      const companyRefs=uniq((input.engagement||[]).filter(e=>String(e.company_name||'').toLowerCase()===company.toLowerCase()).map(e=>e.event_key)).slice(0,25);
      scored.push({id:company,company,opportunityKey:oppKey,novelty:n(existing?.score_components?.novelty)||.5,
        ...score,expectedRevenueValue:expectedValue==null?null:score.expectedRevenueValue,expectedValue,
        commercialQualified:qualified?.sellable===true});
      await active.upsertOpportunity({opportunity_key:oppKey,company_key:company,stage:'signal',
        expected_value_eur:expectedValue??0,probability:score.probability,confidence:convergence.score,
        expected_revenue_value:expectedValue==null?0:score.expectedRevenueValue,
        score_components:{...(existing?.score_components||{}),...score.components,
          cross_source_types:convergence.independentTypes,engagement_events:ev.events,
          novelty:n(existing?.score_components?.novelty)||.5,
          commercial_evidence_status:qualified?.classification||'RESEARCH_REQUIRED',
          qualification_is_execution_authority:false},
        evidence:{...(existing?.evidence||{}),inference:true,source_refs:companyRefs,
          economic_model_hypothesis_not_revenue:true,
          economic_value_verified:expectedValue!==null,
          economic_unknown_database_zero_sentinel:expectedValue===null,
          commercial_missing_evidence:qualified?.missingEvidence||['verified_first_party_buying_signal'],
          falsifier:'no verified opportunity-linked intent or commercial outcome in evaluation window'},
        last_evidence_at:ev.latest||existing?.last_evidence_at||null,status:'open',updated_at:atIso});
      await active.recordBrain(buildRelationshipRecord({fromType:'company',fromKey:company,
        toType:'opportunity',toKey:oppKey,relation:'has_latent_demand',confidence:score.probability,
        evidenceRefs:companyRefs,observedAt:ev.latest||atIso,
        reviewAt:new Date(at.getTime()+30*86400000).toISOString()}));
      graphRelations++;
    }
    const portfolio=choosePortfolio(scored.filter(item=>item.commercialQualified),{explorationRate:.25});
    for(const item of portfolio.slice(0,10)){const decisionId=`prediction:${day}:${slug(item.company)}`,prediction=buildPrediction({id:decisionId,subject:item.company,channel:'cross_channel',metric:'qualified_leads',expectedLift:item.probability,confidence:convergence.score,horizonHours:24,evidenceRefs:uniq([...signals,...keywords,...engagement].map(x=>x.ref)).slice(0,20),falsifier:'no qualified downstream signal above baseline'});await active.recordDecision({tenant_id:'canonical',decision_id:decisionId,content_id:`company:${slug(item.company)}`,channel:'cross_channel',decision:{...prediction,portfolio_role:item.portfolioRole,expected_revenue_value:item.expectedRevenueValue,counterfactual_required:true,attribution_classes:['DIRECT','ASSISTED','INFLUENCED','UNKNOWN']},recorded_at:atIso});for(const h of [24,72,168])await active.recordObligation({tenant_id:'canonical',obligation_id:`${decisionId}:${h}h`,type:'PREDICTION_CALIBRATION',content_id:`company:${slug(item.company)}`,window_hours:h,status:'OPEN',payload:{decision_id:decisionId,baseline_required:true,counterfactual_required:true,portfolio_role:item.portfolioRole},due_at:new Date(at.getTime()+h*3600000).toISOString(),updated_at:atIso});}

    let offerEvidence=0;for(const o of input.offers||[]){const ol=offerLearning({amount:o.totaal,signed:o.getekend,weeks:o.weken,components:Array.isArray(o.onderdelen)?o.onderdelen:Object.keys(o.onderdelen||{})});await active.recordOfferEvidence({tenant_id:'canonical',evidence_id:`offer:${o.id}`,content_id:`offer:${o.id}`,channel:'offer',canonical:null,attribution_key:`offer:${o.klant_slug||o.id}`,data_quality:'OBSERVED',published_at:o.aangemaakt,publication_date:String(o.aangemaakt||'').slice(0,10)||null,window_hours:0,component_fingerprint:ol.fingerprint,exposures:1,proposals:1,orders:0,revenue_eur:ol.revenueEur,attributes:{signed:Boolean(o.getekend),signed_quote_not_provider_verified_order:true,amount:ol.amount,order_value_eur:ol.orderValueEur,weeks:ol.weeks,components:o.onderdelen||null,counterfactual_status:'PENDING_BASELINE'},source_refs:[`offerte_inzendingen:${o.id}`],evaluated_at:atIso,updated_at:atIso});offerEvidence++;}

    let reviewed=0;for(const l of input.learnings||[]){const decay=decayConfidence({confidence:l.confidence,lastValidatedAt:l.last_validated_at,now:atIso,halfLifeDays:90});const expired=l.expires_or_review_at&&new Date(l.expires_or_review_at)<=at,next=learningLifecycle({status:l.status,confidence:decay.confidence,sampleSize:l.sample_size,contradictions:n(l.evidence_refs?.filter?.(x=>String(x).includes('contradiction')).length),expired:expired||decay.reviewRequired});if(next!==l.status){await active.reviewLearning(l.learning_id,{status:next,updated_at:atIso,expires_or_review_at:new Date(at.getTime()+90*86400000).toISOString()});reviewed++;}}

    const decisionById=new Map((input.decisions||[]).map(d=>[d.decision_id,d]));let calibrations=0,insufficient=0;const calibrated=[];
    for(const o of input.obligations||[]){if(o.type!=='PREDICTION_CALIBRATION'||o.status!=='OPEN'||!o.due_at||new Date(o.due_at)>at)continue;const did=o.payload?.decision_id,decision=decisionById.get(did);if(!decision){insufficient++;continue;}const candidates=(input.evidence||[]).filter(e=>e.content_id===o.content_id&&(!o.window_hours||n(e.window_hours)===n(o.window_hours)));const ev=candidates.sort((a,b)=>String(b.evaluated_at||'').localeCompare(String(a.evaluated_at||'')))[0];if(!ev){insufficient++;continue;}const metric=decision.decision?.metric||decision.decision?.prediction?.metric||'qualified_leads',raw=outcomeValue(ev,metric),baseline=baselineValue(ev,metric);if(raw===null||(o.payload?.baseline_required&&baseline===null)){insufficient++;continue;}const observed=raw>0?1:0,predicted=n(decision.decision?.expectedLift??decision.decision?.prediction?.expected_effect??decision.decision?.confidence),cal=calibratePrediction({predictedProbability:predicted,observedBinary:observed,baseline});await active.recordApplication({tenant_id:'canonical',application_id:`calibration:${o.obligation_id}`,content_id:o.content_id,channel:decision.channel||'cross_channel',learning_id:'growth-intelligence-calibration-v2',decision_id:did,applied_at:atIso,application_role:'CALIBRATION',expected_effect:predicted,actual_effect:observed,verification_status:'VERIFIED',updated_at:atIso});await active.updateObligation(o.obligation_id,{status:'CLOSED',payload:{...(o.payload||{}),calibration:cal,evidence_id:ev.evidence_id},updated_at:atIso});calibrations++;calibrated.push({predicted,observed});}

    const prior=(input.applications||[]).filter(a=>a.verification_status==='VERIFIED'&&a.expected_effect!==null&&a.actual_effect!==null).map(a=>({predicted:a.expected_effect,observed:a.actual_effect}));const scorecard=intelligenceScorecard({predictions:[...prior,...calibrated]});const attribution=attributionSummary({growthOutcomes:input.growthOutcomes||[],salesOutcomes:input.salesOutcomes||[]});
    // One daily read-only CRO decision surface, projected into the EXISTING Brain.
    // Actual website edits remain governed by the incumbent candidate PR/Required/CodeQL/Netlify readback process.
    const recentOutcomes=(input.growthOutcomes||[]).filter(x=>Number.isFinite(Date.parse(x.occurred_at))&&Date.parse(x.occurred_at)>=at.getTime()-28*86400000);
    const cro=planDailyConversion({searchRows:input.seoSearch||[],events:input.growthEvents||[],humanViewProbe:input.humanViewProbe||[],pageDailyRows:input.growthPageDaily||[],outcomes:recentOutcomes,registry:seoOrderMap,now:at});
    for(const candidate of cro.candidates){const id='growth-cro-candidate:'+day+':'+slug(candidate.canonical);await active.recordBrain({tenant_id:'canonical',record_id:id,record_type:'CurrentState',record_kind:'current_state',subject_id:'growth-revenue-os-1m-2027-v1',status:'VERIFIED',observed_at:atIso,executed:true,verified:true,result:{state:candidate.terminal.state,reason_code:candidate.terminal.reason_code,canonical:candidate.canonical,action:candidate.action,target_metric:candidate.target_metric,site_change_executed:false},evidence_ids:candidate.evidence_refs,provenance:{runtime:'growth-intelligence-daily-v2',date:day,source_status:cro.sourceStatus},payload:{candidate,approval_required:true,release_proof_required:true,source_freshness:cro.sourceFreshness},idempotency_key:id,source_revision:'growth-intelligence-cro-v1',updated_at:atIso});}
    const croPrimaryCtaEvidence = uniq(cro.pages.map(page => page.latestObservedPrimaryCta?.sourceRef));
    const scoreId=`growth-intelligence-scorecard-${day}`;await active.recordBrain({tenant_id:'canonical',record_id:scoreId,record_type:'CurrentState',record_kind:'current_state',subject_id:'growth-revenue-os-1m-2027-v1',status:'VERIFIED',observed_at:atIso,executed:true,verified:true,result:{state:'DAILY_INTELLIGENCE_EXECUTED',companies_scored:scored.length,commercial_opportunities_reviewed:commercialReadiness.analyzed,commercial_classifications:commercialReadiness.classificationCounts,commercial_evidence_gaps:commercialReadiness.missingEvidenceCounts,commercial_sellable:commercialReadiness.prioritized.filter(item=>item.sellable).length,commercial_revenue_verified_by_this_run:false,predictions_written:portfolio.slice(0,10).length,offer_evidence_written:offerEvidence,learnings_reviewed:reviewed,cross_source_types:convergence.independentTypes,graph_entities_written:graphEntities,graph_relations_written:graphRelations,market_whitespace_records:whitespaceRecords,calibrations_evaluated:calibrations,calibration_insufficient_evidence:insufficient,realized_revenue_eur:attribution.realizedRevenueEur,order_value_eur:attribution.orderValueEur,attribution_counts:attribution.counts,explore_count:portfolio.filter(x=>x.portfolioRole==='EXPLORE').length,exploit_count:portfolio.filter(x=>x.portfolioRole==='EXPLOIT').length,scorecard,cro_source_status:cro.sourceStatus,cro_pages_reviewed:cro.pagesReviewed,cro_candidates_generated:cro.candidates.length,cro_rejected_with_evidence:cro.candidates.filter(c=>c.terminal.state==='REJECTED_WITH_EVIDENCE').length,cro_live_changes_verified:null,followups_planned:followupPlan.planned,followups_remaining_due:followupPlan.remainingDue,followups_without_date:followupPlan.withoutNextActionDate,followups_overdue:followupPlan.overdue,followup_execution_verified:false},evidence_ids:croPrimaryCtaEvidence,provenance:{runtime:'growth-intelligence-daily-v2',date:day},payload:{exploration_rate:.25,counterfactual_required:true,attribution_classes:['DIRECT','ASSISTED','INFLUENCED','UNKNOWN'],cro_source_freshness:cro.sourceFreshness,cro_measurement_integrity:cro.sourceFreshness.measurementStatus,cro_page_observations:cro.pages,cro_publication_status:cro.publicationStatus},idempotency_key:scoreId,source_revision:'v2',updated_at:atIso});// A daily run is not complete until every buffered canonical write is durably acknowledged.
    const durableWriteback=typeof active.flush==='function'?await active.flush():null;
    return {day,durableWriteback,followupCoverage:{open:followupPlan.open,planned:followupPlan.planned,remainingDue:followupPlan.remainingDue,previouslyScheduled:followupPlan.alreadyScheduled,executionVerified:false},companiesScored:scored.length,commercialOpportunitiesReviewed:commercialReadiness.analyzed,commercialQualified:commercialReadiness.prioritized.filter(item=>item.sellable).length,missingEvidence:commercialReadiness.missingEvidenceCounts,predictions:portfolio.slice(0,10).length,offerEvidence,learningsReviewed:reviewed,crossSourceTypes:convergence.independentTypes,graphEntities,graphRelations,calibrations,insufficient,attribution,scorecard,cro:{sourceStatus:cro.sourceStatus,pagesReviewed:cro.pagesReviewed,candidates:cro.candidates.length,publicationStatus:cro.publicationStatus}};};
}

export default async()=>Response.json(await createGrowthIntelligenceDaily()());
export const config={schedule:'0 6 * * *'};
