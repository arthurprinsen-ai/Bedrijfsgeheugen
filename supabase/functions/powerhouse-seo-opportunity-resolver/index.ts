import { createClient } from 'npm:@supabase/supabase-js@2';
import owners from './intent-owners.json' with { type: 'json' };
import {planOriginalSeoKeywordCacheProjection} from './keyword-cache-bridge.mjs';
import { decideSeoBlogCandidate } from './blog-decision.mjs';
import { selectOriginalSeoMoneyHandoffs,reconcileOriginalSeoMoneyHandoffs,SEO_MONEY_OWNER_HANDOFF } from './money-page-handoff.mjs';
import {adviseExternalSignalChannels,externalSignalRecommendationRows,EXTERNAL_SIGNAL_OPPORTUNITY} from './external-signal-opportunities.mjs';
import {verifyOriginalSeoDeliveryLink,sameOriginalSeoDeliveryLink,SEO_ORIGINAL_DELIVERY_CRO_LINK} from './original-delivery-crosslink.mjs';

const CONTRACT='powerhouse-seo-opportunity-resolver-v1';
const clean=(v:unknown)=>String(v??'').replace(/\s+/g,' ').trim();
const num=(v:unknown,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const clamp=(v:number,min=0,max=100)=>Math.max(min,Math.min(max,v));
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
const localDate=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());

function norm(v:unknown){
  return clean(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
function tokenSet(v:unknown){
  return new Set(norm(v).split(' ').filter(x=>x.length>=4));
}
function overlap(a:unknown,b:unknown){
  const aa=tokenSet(a), bb=tokenSet(b);
  if(!aa.size||!bb.size)return 0;
  let hit=0; for(const x of aa) if(bb.has(x)) hit++;
  return hit/Math.max(aa.size,bb.size);
}
function ownerFor(keyword:string){
  const k=norm(keyword);
  let best:any=null,score=0;
  for(const page of (owners as any).pages||[]){
    const candidates=[page.primary_keyword,...(page.secondary_keywords||[])];
    for(const candidate of candidates){
      const c=norm(candidate);
      const s=k===c?1:overlap(k,c);
      if(s>score){score=s;best=page;}
    }
  }
  return score>=0.72?{...best,match_score:score}:null;
}
function scoreKeyword(row:any,gsc:any,forecast:any){
  const volume=Math.max(0,num(row.zoekvolume));
  const cpc=Math.max(0,num(row.cpc));
  const position=num(row.positie,0);
  const volumeScore=Math.min(30,Math.log10(volume+1)*11);
  const cpcScore=Math.min(25,Math.log10(cpc+1)*16);
  const rankGap=position<=0?25:position>50?24:position>30?20:position>10?12:5;
  const gscScore=Math.min(10,Math.log10(num(gsc?.impressions)+1)*5);
  const forecastScore=Math.min(10,num(forecast?.first_mover_score)/10);
  return clamp(volumeScore+cpcScore+rankGap+gscScore+forecastScore,0,100);
}
function chooseForecast(keyword:string,forecasts:any[]){
  let best:any=null,bestScore=0;
  for(const row of forecasts||[]){
    const s=Math.max(overlap(keyword,row.topic_key),overlap(keyword,row.predicted_search_intent),overlap(keyword,row.predicted_question));
    if(s>bestScore){bestScore=s;best=row;}
  }
  return bestScore>=0.34?{...best,semantic_overlap:bestScore}:null;
}

Deno.serve(async(req:Request)=>{
  if(req.method!=='POST') return json({ok:false,error:'POST_ONLY'},405);
  const url=Deno.env.get('SUPABASE_URL')||'', service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
  if(!url||!service) return json({ok:false,error:'CONFIG'},500);
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const expected=clean((await db.rpc('bg_geheim',{p_naam:'powerhouse_daily_scheduler_token'})).data);
  if(!expected||req.headers.get('x-powerhouse-token')!==expected) return json({ok:false,error:'UNAUTHORIZED'},401);

  const runDate=localDate();
  const observedAt=new Date().toISOString();
  try{
    // First prove the ORIGINAL registered derived-source identity. Before this
    // guard, an unregistered source could write keywords and forecasts and
    // even an 'ok' health record, then fail only at its final Brain handoff.
    // Fail closed BEFORE any durable candidate, forecast or health write.
    const {data:originalSource,error:sourceLookupError}=await db.from('powerhouse_evidence_sources')
      .select('source_key,source_class,required,writer_contract,owner_component')
      .eq('source_key','seo-opportunity-intelligence').maybeSingle();
    if(sourceLookupError)throw new Error('SEO_SOURCE_REGISTRY_READ:'+sourceLookupError.message);
    if(!originalSource||originalSource.source_class!=='projection'||originalSource.required!==false||
       originalSource.writer_contract!==CONTRACT||
       originalSource.owner_component!=='powerhouse-seo-opportunity-resolver'){
      throw new Error('SEO_ORIGINAL_SOURCE_OWNER_NOT_REGISTERED');
    }
    const [kwResult,gscResult,forecastResult,blogResult,externalResult,dailyBlogResult]=await Promise.all([
      db.from('bg_zoekwoordkansen')
        .select('zoekwoord,zoekvolume,concurrentie,cpc,kansscore,positie,rankende_url,bron,opgehaald_op')
        .eq('bron','dataforseo')
        .gte('opgehaald_op',new Date(Date.now()-7*86400000).toISOString())
        .order('opgehaald_op',{ascending:false})
        .limit(500),
      db.from('bg_zoekprestaties')
        .select('datum,pagina,zoekterm,klikken,vertoningen,ctr,positie,opgehaald_op')
        .gte('opgehaald_op',new Date(Date.now()-72*3600000).toISOString())
        .gte('datum',new Date(Date.now()-35*86400000).toISOString().slice(0,10))
        .limit(3000),
      db.from('powerhouse_forecasts')
        .select('forecast_id,topic_key,predicted_search_intent,predicted_question,first_mover_score,confidence,signal_acceleration,whitespace_score,evidence,created_at')
        .eq('scope','market').eq('status','active')
        .gte('created_at',new Date(Date.now()-30*86400000).toISOString())
        .order('first_mover_score',{ascending:false}).limit(250),
      // Read only publication metadata. Unapproved copy stays in private canonical state.
      db.from('content_publication_obligations')
        .select('slug,status,publication_date').eq('tenant_id','canonical')
        .eq('channel','blog')
        .gte('publication_date',new Date(Date.now()-90*86400000).toISOString().slice(0,10))
        .lte('publication_date',runDate)
        .order('publication_date',{ascending:false})
        .limit(150),
      db.from('bg_externe_signalen')
        .select('url,onderwerp,titel,vertrouwen,gepubliceerd_op,opgehaald_op,toegestaan')
        .eq('toegestaan',true)
        .gte('gepubliceerd_op',new Date(Date.now()-60*86400000).toISOString())
        .order('gepubliceerd_op',{ascending:false})
        .limit(100),
      // A skipped recommendation is a rejected candidate, not a daily reservation.\n      // Only active/consumed decisions may hold the single-flight slot.
      db.from('powerhouse_content_recommendations')
        .select('dedupe_key').eq('run_date',runDate).eq('target_channel','blog')
        .eq('recommendation_type','seo_first_mover_intent_gap')
        .in('status',['suggested','accepted','done']).limit(1)
    ]);
    if(kwResult.error) throw new Error('KEYWORD_CACHE_READ:'+kwResult.error.message);
    if(gscResult.error) throw new Error('GSC_READ:'+gscResult.error.message);
    if(forecastResult.error) throw new Error('FORECAST_READ:'+forecastResult.error.message);
    if(blogResult.error) throw new Error('BLOG_METADATA_READ:'+blogResult.error.message);
    if(externalResult.error) throw new Error('EXTERNAL_EVIDENCE_READ:'+externalResult.error.message);
    if(dailyBlogResult.error) throw new Error('DAILY_BLOG_RESERVATION_READ:'+dailyBlogResult.error.message);
    const hasDailyBlogReservation=(dailyBlogResult.data||[]).length>0;
    const existingBlogSlugs=(blogResult.data||[]).map((row:any)=>row.slug).filter(Boolean);
    const datedExternalSignals=(externalResult.data||[]).map((row:any)=>({
      topic:row.onderwerp,title:row.titel,trust:num(row.vertrouwen),
      allowed:row.toegestaan===true,published_at:row.gepubliceerd_op
    }));
    const externalAdvice=adviseExternalSignalChannels({signals:externalResult.data||[],keywords:kwResult.data||[],blogSlugs:existingBlogSlugs,owners:(owners as any).pages||[],asOf:observedAt});

    const latestByKeyword=new Map<string,any>();
    for(const row of kwResult.data||[]){
      const key=norm(row.zoekwoord); if(!key)continue;
      const prior=latestByKeyword.get(key);
      if(!prior||Date.parse(row.opgehaald_op)>Date.parse(prior.opgehaald_op)) latestByKeyword.set(key,row);
    }

    // Reuse ORIGINAL daily SEO resolver #105: never create a second keyword collector.
    // Source observed_at is the real upstream cache timestamp, not this run's clock.
    const {data:priorProjection,error:priorError}=await db.from('powerhouse_seo_keyword_intelligence_v1')
      .select('keyword,observed_at').eq('tenant_id','canonical')
      .eq('locale','nl').eq('market','Netherlands').limit(500);
    if(priorError)throw new Error('SEO_CANONICAL_KEYWORD_READ:'+priorError.message);
    const sourceProjection=planOriginalSeoKeywordCacheProjection([...latestByKeyword.values()],{
      resolveOwner:ownerFor,existingRows:priorProjection||[],asOf:observedAt,maxAgeDays:7,maxRows:80
    });
    let projectionReadback=0;
    if(sourceProjection.rows.length){
      const {error:projectionError}=await db.from('powerhouse_seo_keyword_intelligence_v1').upsert(
        sourceProjection.rows,{onConflict:'tenant_id,locale,market,keyword'});
      if(projectionError)throw new Error('SEO_ORIGINAL_KEYWORD_PROJECTION_WRITE:'+projectionError.message);
      const {data:readback,error:readbackError}=await db.from('powerhouse_seo_keyword_intelligence_v1')
        .select('keyword,observed_at,canonical_owner,search_volume').eq('tenant_id','canonical')
        .eq('locale','nl').eq('market','Netherlands')
        .in('keyword',sourceProjection.rows.map(x=>x.keyword)).limit(100);
      if(readbackError)throw new Error('SEO_ORIGINAL_KEYWORD_PROJECTION_READBACK:'+readbackError.message);
      const seen=new Map((readback||[]).map((x:any)=>[x.keyword.toLocaleLowerCase('nl'),x]));
      for(const expectedRow of sourceProjection.rows){
        const actual:any=seen.get(expectedRow.keyword.toLocaleLowerCase('nl'));
        if(!actual||actual.canonical_owner!==expectedRow.canonical_owner||
          Date.parse(actual.observed_at)!==Date.parse(expectedRow.observed_at)||
          Number(actual.search_volume)!==expectedRow.search_volume){
          throw new Error('SEO_ORIGINAL_KEYWORD_CONSUMER_READBACK_MISMATCH:'+expectedRow.keyword);
        }
        projectionReadback++;
      }
    }
    const latestProjectionAt=[...(priorProjection||[]).map((x:any)=>x.observed_at),
      ...sourceProjection.rows.map(x=>x.observed_at)].map(x=>Date.parse(x)).filter(Number.isFinite);
    const projectionFresh=latestProjectionAt.some(ms=>Date.parse(observedAt)-ms<=7*86400000 && ms<=Date.parse(observedAt));
    const sourceProjectionStatus=projectionFresh?'OBSERVED_ORIGINAL_CACHE_WITH_READBACK':'MISSING_FRESH_OWNED_CACHE';
    const sourceProjectionReceipt={
      ...Object.fromEntries(Object.entries(sourceProjection).filter(([key])=>key!=='rows')),
      status:sourceProjectionStatus,readback_processed_rows:projectionReadback,
      latest_source_observed_at:latestProjectionAt.length?new Date(Math.max(...latestProjectionAt)).toISOString():null,
      cache_not_live_provider_fetch:true,no_causal_growth_claim:true
    };

    const gscByQuery=new Map<string,any>();
    for(const row of gscResult.data||[]){
      const key=norm(row.zoekterm); if(!key)continue;
      const agg=gscByQuery.get(key)||{impressions:0,clicks:0,positionWeighted:0,positionWeight:0,pages:new Set<string>()};
      agg.impressions+=num(row.vertoningen); agg.clicks+=num(row.klikken);
      const w=Math.max(1,num(row.vertoningen)); agg.positionWeighted+=num(row.positie)*w; agg.positionWeight+=w;
      if(row.pagina)agg.pages.add(row.pagina);
      gscByQuery.set(key,agg);
    }

    const opportunities:any[]=[];
    for(const row of latestByKeyword.values()){
      const keyword=clean(row.zoekwoord);
      const g0=gscByQuery.get(norm(keyword));
      const gsc=g0?{impressions:g0.impressions,clicks:g0.clicks,position:g0.positionWeight?g0.positionWeighted/g0.positionWeight:null,pages:[...g0.pages]}:null;
      const owner=ownerFor(keyword);
      const forecast=chooseForecast(keyword,forecastResult.data||[]);
      const score=scoreKeyword(row,gsc,forecast);
      const commercial=(num(row.cpc)>=2||num(row.zoekvolume)>=100);
      const ownerExists=!!owner;
      const preliminaryAction=ownerExists?'UPDATE_MONEY_PAGE':(!ownerExists&&commercial&&score>=68&&(num(row.cpc)>=5||num(forecast?.first_mover_score)>=55)?'CREATE_INTENT_GAP_CONTENT':'NO_ACTION_EVIDENCE_INSUFFICIENT');
      const blogDecision=decideSeoBlogCandidate({
        keyword,existingOwner:owner,pages:(owners as any).pages||[],
        blogSlugs:existingBlogSlugs,search:gsc,
        forecast:{external_sources:datedExternalSignals},
        market:{search_volume:row.zoekvolume,cpc:row.cpc,observed_at:row.opgehaald_op},
        score,asOf:observedAt
      });
      // The existing commercial pre-gate can reject an unowned candidate.
      // A nearby canonical brand owner may still request an existing-page update.
      const action=blogDecision.action==='UPDATE_MONEY_PAGE'?'UPDATE_MONEY_PAGE':
        preliminaryAction==='CREATE_INTENT_GAP_CONTENT'?blogDecision.action:preliminaryAction;
      const resolvedOwner=owner||((owners as any).pages||[]).find((p:any)=>p.route===blogDecision.canonical_owner)||null;
      opportunities.push({keyword,row,gsc,owner:resolvedOwner,forecast,score,action,decisionReason:blogDecision.reason});
    }
    opportunities.sort((a,b)=>b.score-a.score);
    const top=opportunities.slice(0,5);

    const originalMoneyCandidates=selectOriginalSeoMoneyHandoffs(top,{runDate,observedAt,max:3});
    // Original canonical recommendation state is the cross-day writer receipt.
    // Do not create a new day-scoped task for a page with pending work or
    // unchanged evidence from already completed/rejected work.
    const historicalFrom=new Date(Date.parse(runDate+'T12:00:00Z')-45*86400000).toISOString().slice(0,10);
    const {data:priorMoneyOwnerHandoffs,error:historyError}=await db.from('powerhouse_content_recommendations')
      .select('dedupe_key,run_date,status,target_channel,recommendation_type,evidence')
      .eq('target_channel','website').eq('recommendation_type','seo_money_page_update')
      .gte('run_date',historicalFrom).lte('run_date',runDate)
      .order('run_date',{ascending:false}).limit(500);
    if(historyError)throw new Error('SEO_ORIGINAL_OWNER_HISTORY_READ:'+historyError.message);
    const {selected:originalSeoMoneyHandoffs,suppressed:suppressedOriginalMoneyHandoffs}=
      reconcileOriginalSeoMoneyHandoffs(originalMoneyCandidates,priorMoneyOwnerHandoffs||[]);
    let recommendations=0, forecastsWritten=0, ownerHandoffsWritten=0;
    for(const item of top){
      const forecastKey='seo:'+runDate+':'+norm(item.keyword).replaceAll(' ','-').slice(0,120);
      const probability=Math.max(.05,Math.min(.95,item.score/100));
      const evidence={
        contract:CONTRACT,
        source_chain:['google-search-console','dataforseo-cache','powerhouse-market-forecasts'],
        keyword:item.keyword,
        search_volume:num(item.row.zoekvolume)||null,
        cpc:num(item.row.cpc)||null,
        measured_position:num(item.row.positie)||null,
        ranking_url:item.row.rankende_url||null,
        dataforseo_observed_at:item.row.opgehaald_op,
        gsc:item.gsc,
        intent_owner:item.owner,
        external_forecast:item.forecast?{forecast_id:item.forecast.forecast_id,first_mover_score:num(item.forecast.first_mover_score),confidence:num(item.forecast.confidence),semantic_overlap:num(item.forecast.semantic_overlap)}:null,
        opportunity_score:item.score,
        action:item.action,
        blog_decision_reason:item.decisionReason,
        truth_boundary:'forecast and CPC are prioritization signals; they are not realized revenue'
      };
      const {error:fError}=await db.from('powerhouse_forecasts').upsert({
        forecast_key:forecastKey,horizon_start:runDate,horizon_end:new Date(Date.now()+30*86400000).toISOString().slice(0,10),
        scope:'market',scope_key:'seo:'+norm(item.keyword),topic_key:item.keyword,
        predicted_event:'search opportunity progression',predicted_problem:item.owner?'existing intent owner undercaptures demand':'possible distinct intent gap',
        predicted_question:item.keyword,predicted_search_intent:item.keyword,
        predicted_buying_trigger:item.action==='CREATE_INTENT_GAP_CONTENT'?'publish evidence-led first-mover content':item.action==='UPDATE_MONEY_PAGE'?'strengthen canonical money page':null,
        probability,confidence:Math.max(.55,Math.min(.95,.55+(item.score/250))),
        expected_lead_days:30,first_mover_score:item.score,strategic_fit:Math.min(1,item.score/100),
        revenue_potential:0,evidence_signal_ids:[],evidence,status:'active',expected_by:new Date(Date.now()+30*86400000).toISOString().slice(0,10),
        signal_acceleration:Math.min(1,num(item.forecast?.signal_acceleration,item.score/100)),
        market_saturation:Math.max(0,Math.min(1,1-(num(item.forecast?.whitespace_score,.5)))),
        whitespace_score:Math.max(0,Math.min(1,num(item.forecast?.whitespace_score,item.action==='CREATE_INTENT_GAP_CONTENT'?.8:.5))),
        prediction_mode:item.action==='CREATE_INTENT_GAP_CONTENT'?'category_creation':'anticipatory',last_scored_at:observedAt,updated_at:observedAt
      },{onConflict:'forecast_key'});
      if(fError) throw new Error('SEO_FORECAST_WRITE:'+fError.message);
      forecastsWritten++;

      if(item.action==='CREATE_INTENT_GAP_CONTENT' && !hasDailyBlogReservation && recommendations < 1){
        const dedupe='seo-first-mover:'+runDate+':'+norm(item.keyword).replaceAll(' ','-').slice(0,120);
        const reason='SEO first-mover opportunity: '+item.keyword+'; score='+item.score.toFixed(1)+'; volume='+num(item.row.zoekvolume)+'; CPC='+num(item.row.cpc)+'. Distinct intent gap only; verify no canonical owner before publication.';
        const {error:rError}=await db.from('powerhouse_content_recommendations').upsert({
          dedupe_key:dedupe,run_date:runDate,topic_key:item.keyword,content_key:'seo:'+norm(item.keyword),
          target_channel:'blog',recommendation_type:'seo_first_mover_intent_gap',priority:item.score,reason,
          evidence:{...evidence,publication_guard:'CREATE_INTENT_GAP_CONTENT only; canonical owner match must remain absent',cta_target:'/frisse-blik'},
          status:'suggested',updated_at:observedAt
        },{onConflict:'dedupe_key'});
        if(rError) throw new Error('SEO_RECOMMENDATION_WRITE:'+rError.message);
        recommendations++;
      }
    }

    // Tavily + DataForSEO channel advice: blog or post, never published here.
    let externalSignalRecommendations=0;
    if(!hasDailyBlogReservation||externalAdvice.some(a=>a.channel==='linkedin_company')){
      for(const row of externalSignalRecommendationRows(externalAdvice.filter(a=>a.channel!=='blog'||!hasDailyBlogReservation),{runDate})){
        const {data:ins,error:extError}=await db.from('powerhouse_content_recommendations')
          .upsert({...row,updated_at:observedAt},{onConflict:'dedupe_key',ignoreDuplicates:true}).select('dedupe_key');
        if(extError)throw new Error('SEO_EXTERNAL_SIGNAL_RECOMMENDATION_WRITE:'+extError.message);
        externalSignalRecommendations+=(ins||[]).length;
      }
    }

    // Same canonical recommendation table; website is NOT a social/blog publisher.
    // Never reset an existing accepted/done receipt to suggested on repeat cron.
    for(const handoff of originalSeoMoneyHandoffs){
      const {data:inserted,error:handoffError}=await db.from('powerhouse_content_recommendations')
        .upsert({...handoff,updated_at:observedAt},{onConflict:'dedupe_key',ignoreDuplicates:true})
        .select('dedupe_key');
      if(handoffError)throw new Error('SEO_ORIGINAL_OWNER_HANDOFF_WRITE:'+handoffError.message);
      if((inserted||[]).some(x=>x.dedupe_key===handoff.dedupe_key))ownerHandoffsWritten++;
    }

    const {error:sourceObservationError}=await db.rpc('powerhouse_record_source_observation_v1',{
      p_source_key:'seo-opportunity-intelligence',
      p_dedupe_key:'seo-opportunity-resolver:'+runDate,
      p_external_event_id:'seo-opportunity-resolver:'+runDate,
      p_observed_at:observedAt,
      p_evidence:{contract:CONTRACT,run_date:runDate,recommendations,forecasts_written:forecastsWritten,owner_handoffs_written:ownerHandoffsWritten,owner_handoffs_suppressed:suppressedOriginalMoneyHandoffs.length,original_pending_handoff_refs:suppressedOriginalMoneyHandoffs.map(x=>x.prior_dedupe_key),owner_handoff_contract:SEO_MONEY_OWNER_HANDOFF,external_signal_contract:EXTERNAL_SIGNAL_OPPORTUNITY,external_signal_advice:externalAdvice.map(a=>({channel:a.channel,reason:a.reason,keyword:a.keyword,topic:a.topic,source_url:a.source_url})),external_signal_recommendations_written:externalSignalRecommendations,execution_readback:'EVIDENCE_DUE',top:top.map(x=>({keyword:x.keyword,score:x.score,action:x.action}))}
    });
    if(sourceObservationError)throw new Error('SEO_SOURCE_OBSERVATION_WRITE:'+sourceObservationError.message);
    // SAME original #105 resolver: bind already-deployed website changes back
    // to the original #175 source revision and #140 ACK; no second executor.
    // Old/day source records may only be available after the original 6h
    // producer; bounded historical readback reconciles them on the next tick.
    const originalSince=new Date(Date.parse(runDate+'T12:00:00Z')-3*86400000)
      .toISOString().slice(0,10);
    const [sourceHandoffs,deliveredPages]=await Promise.all([
      db.from('brain_obligations')
        .select('id,obligation_type,capability_id,business_entity,business_timezone,business_period,state,evidence')
        .eq('obligation_type','GROWTH_SOURCE_DAILY_HANDOFF')
        .eq('capability_id','website-seo-dataforseo-ai-cro')
        .eq('business_entity','bedrijfsgeheugen.nl:bedrijfsgeheugen')
        .gte('business_period',originalSince).lte('business_period',runDate)
        .order('business_period',{ascending:false}).limit(5),
      db.from('powerhouse_content_recommendations')
        .select('dedupe_key,run_date,target_channel,recommendation_type,status,evidence,updated_at')
        .eq('recommendation_type','seo_money_page_update')
        .eq('target_channel','website').eq('status','done')
        .gte('run_date',originalSince).lte('run_date',runDate)
        .order('run_date',{ascending:false}).limit(30)
    ]);
    if(sourceHandoffs.error)throw new Error('SEO_ORIGINAL_BRAIN_RECEIPT_READ:'+sourceHandoffs.error.message);
    if(deliveredPages.error)throw new Error('SEO_ORIGINAL_SITE_READBACK_READ:'+deliveredPages.error.message);
    const sourceByDay=new Map((sourceHandoffs.data||[]).map((o:any)=>[o.business_period,o]));
    const deliveryCrosslink={contract:SEO_ORIGINAL_DELIVERY_CRO_LINK,
      source_rows:(sourceHandoffs.data||[]).length,site_done_rows:(deliveredPages.data||[]).length,
      proven:0,already_proven:0,still_missing:[] as any[],no_new_scheduler:true,
      cro_outcome_not_inferred:true};
    for(const rec of deliveredPages.data||[]){
      const original=sourceByDay.get(rec.run_date);
      const proof=verifyOriginalSeoDeliveryLink(original,rec);
      if(!proof.ok){
        deliveryCrosslink.still_missing.push({
          recommendation_key:rec.dedupe_key,original_date:rec.run_date,
          original_obligation_id:proof.original_obligation_id,
          missing:proof.issues,owner:'original SEO/CRO/ONE BRAIN chain'});
        continue;
      }
      const prior=rec.evidence?.original_delivery_crosslink;
      if(sameOriginalSeoDeliveryLink(prior,proof)){
        deliveryCrosslink.already_proven++;
        continue;
      }
      // Optimistic revision fence. A concurrent original website writer update
      // must NOT be overwritten by this secondary source/ACK reconciliation.
      const {data:written,error:writeError}=await db.from('powerhouse_content_recommendations')
        .update({evidence:{...rec.evidence,original_delivery_crosslink:proof},
                 updated_at:observedAt})
        .eq('dedupe_key',rec.dedupe_key).eq('status','done')
        .eq('updated_at',rec.updated_at)
        .select('dedupe_key,evidence').maybeSingle();
      if(writeError)throw new Error('SEO_ORIGINAL_DELIVERY_CAS_WRITE:'+writeError.message);
      if(!written)throw new Error('SEO_ORIGINAL_DELIVERY_CAS_CONFLICT:'+rec.dedupe_key);
      const {data:verified,error:readError}=await db.from('powerhouse_content_recommendations')
        .select('evidence').eq('dedupe_key',rec.dedupe_key).maybeSingle();
      if(readError||!sameOriginalSeoDeliveryLink(
          verified?.evidence?.original_delivery_crosslink,proof)){
        throw new Error('SEO_ORIGINAL_DELIVERY_READBACK_MISMATCH:'+rec.dedupe_key);
      }
      deliveryCrosslink.proven++;
    }

    const {error:hError}=await db.from('bg_gezondheid').insert({
      gemeten_op:observedAt,onderdeel:'seo-opportunity-resolver',soort:'search-opportunity-intelligence',status:projectionFresh?'ok':'onvolledig',
      detail:'keywords='+latestByKeyword.size+'; gsc_queries='+gscByQuery.size+'; top='+top.length+'; blog_recommendations='+recommendations+'; money_owner_handoffs='+ownerHandoffsWritten+'; money_owner_suppressed='+suppressedOriginalMoneyHandoffs.length+'; execution_readback=EVIDENCE_DUE',
      gegevens:{contract:CONTRACT,run_date:runDate,keywords:latestByKeyword.size,gsc_queries:gscByQuery.size,market_forecasts:(forecastResult.data||[]).length,top:top.map(x=>({keyword:x.keyword,score:x.score,action:x.action,owner:x.owner?.route||null})),recommendations,forecasts_written:forecastsWritten,owner_handoffs_written:ownerHandoffsWritten,owner_handoffs_suppressed:suppressedOriginalMoneyHandoffs.length,original_pending_handoff_refs:suppressedOriginalMoneyHandoffs.map(x=>x.prior_dedupe_key),owner_handoff_contract:SEO_MONEY_OWNER_HANDOFF,source_projection:sourceProjectionReceipt,original_delivery_crosslink:deliveryCrosslink,execution_readback:'EVIDENCE_DUE'}
    });
    if(hError) throw new Error('HEALTH_WRITE:'+hError.message);
    return json({ok:projectionFresh,contract:CONTRACT,source_projection:sourceProjectionReceipt,run_date:runDate,recommendations,forecasts_written:forecastsWritten,owner_handoffs_written:ownerHandoffsWritten,original_delivery_crosslink:deliveryCrosslink,execution_readback:'EVIDENCE_DUE',top:top.map(x=>({keyword:x.keyword,score:x.score,action:x.action,owner:x.owner?.route||null}))},projectionFresh?200:207);
  }catch(error:any){
    const detail=clean(error?.message||error).slice(0,500);
    await db.from('bg_gezondheid').insert({gemeten_op:observedAt,onderdeel:'seo-opportunity-resolver',soort:'search-opportunity-intelligence',status:'fout',detail,gegevens:{contract:CONTRACT,run_date:runDate}}).then(()=>{},()=>{});
    return json({ok:false,contract:CONTRACT,error:detail},503);
  }
});
