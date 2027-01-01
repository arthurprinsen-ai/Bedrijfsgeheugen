import { createClient } from 'npm:@supabase/supabase-js@2';
import { completedSocialEvaluationWindows, readBoundedPages, tagDuePostsWithObservedWindows } from '../_shared/social-learning-due-evidence.mjs';
import { verifiedSocialWindowAck, selectQualifiedSocialCohortSnapshot, pendingObservedWindowHandoff, OBSERVED_WINDOW_HANDOFF, SOCIAL_WINDOW_HANDOFF_TYPES } from '../_shared/social-learning-window-ack.mjs';

const TOKEN_HASH='0ca9abe4469bea5e83355a193662d5d9455b04f7b6f76a668755e87348eadb75';
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
async function sha256(value:string){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');}
const tenantOf=(b:any)=>String(b?.tenantId||b?.post?.tenantId||b?.snapshot?.tenantId||b?.evaluation?.tenantId||b?.experiment?.tenantId||b?.learning?.tenantId||b?.application?.tenantId||b?.decision?.tenantId||b?.projection?.tenantId||b?.obligation?.tenantId||b?.data?.tenantId||'canonical');
const camelPost=(p:any)=>({postId:p.post_id,tenantId:p.tenant_id,externalPostId:p.external_post_id,platform:p.platform,channelId:p.channel_id,channelName:p.channel_name,channelKind:p.channel_kind,publishedAt:p.published_at,format:p.format,funnelStage:p.funnel_stage,contentPillar:p.content_pillar,hookType:p.hook_type,narrativeType:p.narrative_type,emotion:p.emotion,ctaType:p.cta_type,learningStatus:p.learning_status,learningId:p.learning_id});

Deno.serve(async(req:Request)=>{
  if(req.method!=='POST')return json({error:'METHOD_NOT_ALLOWED'},405);
  if(await sha256(req.headers.get('x-bg-service-token')||'')!==TOKEN_HASH)return json({error:'UNAUTHORIZED'},401);
  let body:any;try{body=await req.json()}catch{return json({error:'INVALID_JSON'},400)}
  const action=String(body?.action||''),tenantId=tenantOf(body),url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key)return json({error:'SERVER_CONFIG'},500);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  try{
    if(action==='put_post'){
      const p=body.post||{};if(!p.postId||!p.platform||!p.externalPostId)return json({error:'INVALID_POST'},400);
      const row={tenant_id:tenantId,post_id:p.postId,platform:p.platform,channel_id:p.channelId||null,channel_name:p.channelName||null,channel_kind:p.channelKind||null,external_post_id:p.externalPostId,published_at:p.publishedAt||null,content_hash:p.contentHash||null,topic:p.topic||null,content_pillar:p.contentPillar||null,audience:p.audience||null,funnel_stage:p.funnelStage||null,format:p.format||null,hook_type:p.hookType||null,narrative_type:p.narrativeType||null,emotion:p.emotion||null,cta_type:p.ctaType||null,source_campaign_id:p.sourceCampaignId||null,updated_at:new Date().toISOString()};
      const {error}=await db.from('social_posts').upsert(row,{onConflict:'tenant_id,post_id'});if(error)throw error;return json({stored:true});
    }
    if(action==='append_snapshot'){
      const s=body.snapshot||{};if(!s.snapshotId||!s.postId||!s.observedAt)return json({error:'INVALID_SNAPSHOT'},400);
      const {data:post,error:postError}=await db.from('social_posts').select('published_at').eq('tenant_id',tenantId).eq('post_id',s.postId).maybeSingle();if(postError)throw postError;
      const ageHours=post?.published_at?(new Date(s.observedAt).getTime()-new Date(post.published_at).getTime())/36e5:null;
      const row={tenant_id:tenantId,snapshot_id:s.snapshotId,post_id:s.postId,observed_at:s.observedAt,age_hours:Number.isFinite(ageHours)?ageHours:null,source:s.source||'unknown',source_event_id:s.sourceEventId||s.snapshotId,data_quality:s.dataQuality||'OBSERVED',metrics:s.metrics||{}};
      const {data:existing}=await db.from('social_metric_snapshots').select('snapshot_id,metrics,source_event_id').eq('tenant_id',tenantId).eq('snapshot_id',s.snapshotId).maybeSingle();
      if(existing){if(JSON.stringify(existing.metrics)!==JSON.stringify(row.metrics)||existing.source_event_id!==row.source_event_id)return json({error:'SNAPSHOT_CONFLICT'},409);return json({stored:false,duplicate:true});}
      const {error}=await db.from('social_metric_snapshots').insert(row);if(error){if(error.code==='23505')return json({error:'SNAPSHOT_CONFLICT'},409);throw error;}return json({stored:true});
    }
    if(action==='get_post'){const {data,error}=await db.from('social_posts').select('*').eq('tenant_id',tenantId).eq('post_id',body.postId).maybeSingle();if(error)throw error;return json({post:data?camelPost(data):null});}
    if(action==='get_snapshots'){const {data,error}=await db.from('social_metric_snapshots').select('*').eq('tenant_id',tenantId).eq('post_id',body.postId).order('observed_at',{ascending:true});if(error)throw error;return json({snapshots:(data||[]).map((r:any)=>({snapshotId:r.snapshot_id,postId:r.post_id,tenantId:r.tenant_id,observedAt:r.observed_at,ageHours:r.age_hours,source:r.source,sourceEventId:r.source_event_id,dataQuality:r.data_quality,metrics:r.metrics}))});}
    if(action==='list_due_posts'){
      const now=new Date(body.now||Date.now());const {data:posts,error}=await db.from('social_posts').select('*').eq('tenant_id',tenantId).not('published_at','is',null).lte('published_at',new Date(now.getTime()-24*36e5).toISOString());if(error)throw error;
      const {data:evals,error:e2}=await db.from('social_learning_evaluations').select('evaluation_id,post_id,window_hours,metric_vector').eq('tenant_id',tenantId).like('evaluation_id','evaluation:%');
      if(e2)throw e2;
      const done=completedSocialEvaluationWindows(evals||[]),out:any[]=[];
      for(const p of posts||[])for(const w of [24,48,72])if(now.getTime()>=new Date(p.published_at).getTime()+w*36e5&&!done.has(`${p.post_id}:${w}`))out.push({...camelPost(p),dueWindow:w});
      // One bounded extra read in the EXISTING store, not a second
      // metric-ingestion engine. No provider credentials, visitor data, or
      // synthetic timestamps are introduced.
      const since=new Date(now.getTime()-100*86400000).toISOString();
      // New posts collect many observations. One page of 900 pushed every post older
      // than about a month out of sight, so its measured windows were never evaluated.
      const {rows:observations,complete}=await readBoundedPages(async(from:number,to:number)=>{
        const {data,error:snapshotError}=await db.from('social_metric_snapshots')
          .select('tenant_id,post_id,observed_at,data_quality,source,source_event_id,metrics').eq('tenant_id',tenantId)
          .gte('observed_at',since).order('observed_at',{ascending:false}).order('snapshot_id').range(from,to);
        if(snapshotError)throw snapshotError;
        return data||[];
      },{pageSize:900,maxPages:8});
      // A partial scan can prove individual windows. Unseen windows stay unknown.
      const annotated=tagDuePostsWithObservedWindows(out,observations,{toleranceHours:6,coverageComplete:complete});
      return json({posts:annotated,source_window_evidence:complete?'OBSERVED_WINDOW_INDEX':'COVERAGE_TRUNCATED_POSITIVE_ONLY',provider_rows_scanned:observations.length});
    }
    if(action==='get_cohort'){
      const input=body.query||{},target=input.post||{},windowHours=Number(input.windowHours||24),tolerance=Number(input.toleranceHours||6);
      let pq=db.from('social_posts').select('*').eq('tenant_id',tenantId).neq('post_id',target.postId).not('published_at','is',null);
      if(target.platform)pq=pq.eq('platform',target.platform);if(target.channelKind)pq=pq.eq('channel_kind',target.channelKind);if(target.format)pq=pq.eq('format',target.format);if(target.funnelStage)pq=pq.eq('funnel_stage',target.funnelStage);if(target.contentPillar)pq=pq.eq('content_pillar',target.contentPillar);
      const {data:posts,error}=await pq.order('published_at',{ascending:false}).limit(30);if(error)throw error;const ids=(posts||[]).map((p:any)=>p.post_id);if(!ids.length)return json({posts:[]});
      const {data:snaps,error:sErr}=await db.from('social_metric_snapshots').select('*').eq('tenant_id',tenantId).in('post_id',ids);if(sErr)throw sErr;const byPost=new Map<string,any[]>();for(const s of snaps||[]){const a=byPost.get(s.post_id)||[];a.push(s);byPost.set(s.post_id,a);}
      const out:any[]=[];
      for(const p of posts||[]){
        const best=selectQualifiedSocialCohortSnapshot({
          post:p,snapshots:byPost.get(p.post_id)||[],windowHours,toleranceHours:tolerance
        });
        if(best)out.push({...camelPost(p),observedAt:best.observed_at,
          ageHours:(Date.parse(best.observed_at)-Date.parse(p.published_at))/36e5,
          metrics:best.metrics});
      }
      return json({posts:out});
    }
    if(action==='put_evaluation'){const e=body.evaluation||{};const row={tenant_id:tenantId,evaluation_id:e.evaluationId,post_id:e.postId,window_hours:e.windowHours,observed_at:e.observedAt,metric_vector:e.metricVector||{},cohort_size:e.cohortSize||0,evidence:e.evidence||null};const {error}=await db.from('social_learning_evaluations').upsert(row,{onConflict:'tenant_id,evaluation_id'});if(error)throw error;return json({stored:true});}
    if(action==='upsert_experiment'){const e=body.experiment||{};if(!e.experimentId||!e.hypothesis||!e.primaryMetric||!e.startedAt)return json({error:'INVALID_EXPERIMENT'},400);const row={tenant_id:tenantId,experiment_id:e.experimentId,hypothesis:e.hypothesis,primary_metric:e.primaryMetric,comparison_scope:e.comparisonScope||{},started_at:e.startedAt,ended_at:e.endedAt||null,status:e.status||'ACTIVE',updated_at:new Date().toISOString()};const {error}=await db.from('social_experiments').upsert(row,{onConflict:'tenant_id,experiment_id'});if(error)throw error;return json({stored:true});}
    if(action==='upsert_learning'){const l=body.learning||{};const row={tenant_id:tenantId,learning_id:l.learningId,fingerprint:l.fingerprint,component_scope:l.componentScope||'social_components',claim:l.claim||'',baseline_definition:l.baselineDefinition||null,effect_metric:l.effectMetric||null,effect_size:l.effectSize??null,sample_size:l.sampleSize||0,confidence:l.confidence||0,evidence_window:l.evidenceWindow||null,status:l.status||'CANDIDATE',first_seen_at:l.firstSeenAt||null,last_validated_at:l.lastValidatedAt||null,expires_or_review_at:l.expiresOrReviewAt||null,evidence_refs:l.evidenceRefs||[],updated_at:new Date().toISOString()};const {error}=await db.from('social_learnings').upsert(row,{onConflict:'tenant_id,learning_id'});if(error)throw error;return json({stored:true});}
    if(action==='list_current_learnings'){const {data,error}=await db.from('social_learnings').select('*').eq('tenant_id',tenantId).in('status',['PROVEN','TESTING','WEAKENING']).order('confidence',{ascending:false}).limit(50);if(error)throw error;return json({learnings:(data||[]).map((r:any)=>({learningId:r.learning_id,fingerprint:r.fingerprint,componentScope:r.component_scope,claim:r.claim,baselineDefinition:r.baseline_definition,effectMetric:r.effect_metric,effectSize:r.effect_size,sampleSize:r.sample_size,confidence:r.confidence,evidenceWindow:r.evidence_window,status:r.status,firstSeenAt:r.first_seen_at,lastValidatedAt:r.last_validated_at,expiresOrReviewAt:r.expires_or_review_at,evidenceRefs:r.evidence_refs}))});}
    if(action==='record_application'){const a=body.application||{};const row={tenant_id:tenantId,application_id:a.applicationId,post_id:a.postId,learning_id:a.learningId,decision_id:a.decisionId||null,applied_at:a.appliedAt||new Date().toISOString(),application_role:a.applicationRole||'PRIMARY',expected_effect:a.expectedEffect??null,actual_effect:a.actualEffect??null,verification_status:a.verificationStatus||'PENDING',updated_at:new Date().toISOString()};const {error}=await db.from('social_learning_applications').upsert(row,{onConflict:'tenant_id,application_id'});if(error)throw error;return json({stored:true});}
    if(action==='record_decision'){const d=body.decision||{};const {error}=await db.from('social_learning_decisions').upsert({tenant_id:tenantId,decision_id:d.decisionId,post_id:d.postId,decision:d,recorded_at:d.recordedAt||new Date().toISOString()},{onConflict:'tenant_id,decision_id'});if(error)throw error;return json({tenantId,decisionId:d.decisionId,postId:d.postId});}
    if(action==='reconcile_application'){const a=body.application||{};const {error}=await db.from('social_learning_applications').update({actual_effect:a.actualEffect??null,verification_status:a.verificationStatus||'VERIFIED',updated_at:new Date().toISOString()}).eq('tenant_id',tenantId).eq('application_id',a.applicationId);if(error)throw error;return json({stored:true});}
    if(action==='reconcile_applications'){const d=body.data||{};const {error}=await db.from('social_learning_applications').update({actual_effect:d.effect??null,verification_status:d.verificationStatus||'VERIFIED',updated_at:new Date().toISOString()}).eq('tenant_id',tenantId).eq('post_id',d.postId);if(error)throw error;return json({stored:true});}
    if(action==='record_obligation'){
      const o=body.obligation||{};
      if(!o.id)return json({error:'INVALID_OBLIGATION_ID'},400);
      const isWindow=['MISSED_OBLIGATION','UNVERIFIED_OR_PARTIAL_WINDOW'].includes(o.type);
      if(isWindow&&(!o.postId||![24,48,72].includes(Number(o.windowHours))))
        return json({error:'INVALID_WINDOW_OBLIGATION'},400);
      // Never reopen a source-verified ACK during a retry of an old missing-window run.
      const {data,error}=await db.from('social_learning_obligations').upsert({
        tenant_id:tenantId,obligation_id:o.id,
        type:o.type||'MISSED_OBLIGATION',owner:o.owner||'POWERHOUSE_SOCIAL_LEARNING',
        post_id:o.postId,window_hours:Number(o.windowHours),due_at:o.dueAt||null,
        status:o.status||'OPEN',payload:o,updated_at:new Date().toISOString()
      },{onConflict:'tenant_id,obligation_id',ignoreDuplicates:true}).select('obligation_id');
      if(error)throw error;
      return json({stored:(data||[]).length>0,duplicate:(data||[]).length===0});
    }
    if(action==='reconcile_verified_obligations'){
      if(!['canonical','bedrijfsgeheugen'].includes(tenantId))return json({error:'UNAUTHORIZED_TENANT'},403);
      // This only consumes original tables and creates an ACK for a REAL 
      // independent 24/48/72-hour post observation + original evaluator.
      // Missing and partial-only provider windows remain OPEN, not zero or GREEN.
      // Always check the newest 30 original evaluations; rotate a bounded 20
      // historical receipts per hour so old debt cannot starve after 250+ rows.
      // No new scheduler and no false success on a truncated source read.
      const {count:total,error:countError}=await db.from('social_learning_evaluations')
        .select('evaluation_id',{count:'exact',head:true})
        .eq('tenant_id',tenantId).like('evaluation_id','evaluation:%');
      if(countError)throw countError;
      const olderCount=Math.max(0,(total||0)-30);
      const oldPages=Math.max(1,Math.ceil(olderCount/20));
      const oldPage=Math.floor(Date.now()/3600000)%oldPages;
      const query=()=>db.from('social_learning_evaluations')
        .select('tenant_id,evaluation_id,post_id,window_hours,observed_at,metric_vector')
        .eq('tenant_id',tenantId).like('evaluation_id','evaluation:%')
        .order('created_at',{ascending:false});
      const [recent,older]=await Promise.all([
        query().range(0,29),
        olderCount>0?query().range(30+oldPage*20,49+oldPage*20)
          :Promise.resolve({data:[],error:null})
      ]);
      if(recent.error||older.error)throw (recent.error||older.error);
      const evals=[...(recent.data||[]),...(older.data||[])];
      const ids=[...new Set((evals||[]).map((e:any)=>e.post_id).filter(Boolean))];
      if(!ids.length)return json({checked:0,resolved:0,unverified_preserved:true});
      const [os,ps,ss]=await Promise.all([
        db.from('social_learning_obligations').select('tenant_id,obligation_id,type,status,post_id,window_hours,payload')
          .eq('tenant_id',tenantId)
          .in('type',[...SOCIAL_WINDOW_HANDOFF_TYPES])
          .in('post_id',ids).limit(250),
        db.from('social_posts').select('tenant_id,post_id,published_at,external_post_id')
          .eq('tenant_id',tenantId).in('post_id',ids).limit(250),
        db.from('social_metric_snapshots').select('tenant_id,post_id,source,source_event_id,observed_at,data_quality,metrics')
          .eq('tenant_id',tenantId).in('post_id',ids).order('observed_at',{ascending:false}).limit(750)
      ]);
      if(os.error||ps.error||ss.error)throw (os.error||ps.error||ss.error);
      if((os.data||[]).length>=250||(ss.data||[]).length>=750)
        return json({error:'EVIDENCE_COVERAGE_TRUNCATED',checked:0,resolved:0},503);
      const posts=new Map((ps.data||[]).map((p:any)=>[p.post_id,p]));
      const byPost=new Map<string,any[]>();
      for(const snap of ss.data||[])byPost.set(snap.post_id,[...(byPost.get(snap.post_id)||[]),snap]);
      const byKey=new Map<string,any>(evals.map((e:any)=>[e.post_id+':'+e.window_hours,e]));
      const existingKeys=new Set((os.data||[]).map((o:any)=>o.post_id+':'+o.window_hours));
      const pending=[...byKey.entries()].flatMap(([key,evaluation])=>{
        if(existingKeys.has(key))return [];
        const row=pendingObservedWindowHandoff({post:posts.get(evaluation.post_id),
          evaluation,snapshots:byPost.get(evaluation.post_id)||[]});
        return row?[row]:[];
      });
      // Keep the new source OPEN until the original Brain projector has accepted it.
      // A repeated hourly evaluation can fill a missing source row, without reopening one.
      let registered=0;
      if(pending.length){
        const {data:stored,error:se}=await db.from('social_learning_obligations')
          .upsert(pending,{onConflict:'tenant_id,obligation_id',ignoreDuplicates:true})
          .select('obligation_id');
        if(se)throw se;
        registered=(stored||[]).length;
      }
      async function readOpenBrainMirror(o:any){
        const {data:mirrors,error:mirrorReadError}=await db.from('brain_obligations')
          .select('id,capability_id,owner,state,version,evidence')
          .eq('obligation_type','CONTENT_HANDOFF')
          .eq('business_entity','original-provider-to-learning-chain')
          .eq('business_period','continuous')
          .eq('business_timezone','Europe/Amsterdam')
          .eq('state','OPEN')
          .contains('evidence',{original_obligation_id:o.obligation_id,
            original_tenant_id:tenantId,original_post_id:o.post_id})
          .limit(2);
        if(mirrorReadError)throw mirrorReadError;
        if((mirrors||[]).length>1)throw Error('DUPLICATE_ORIGINAL_BRAIN_MIRROR');
        const mirror=mirrors?.[0];
        if(!mirror)return null;
        if(!String(mirror.capability_id||'').startsWith('social-learning:')||
          mirror.owner!=='POWERHOUSE_SOCIAL_LEARNING'||
          !Number.isSafeInteger(Number(mirror.version)))throw Error('BRAIN_MIRROR_AUTHORITY_MISMATCH');
        return mirror;
      }
      let resolved=0;
      for(const o of os.data||[]){
        if(o.status!=='OPEN')continue;
        const e=byKey.get(o.post_id+':'+o.window_hours);
        const proof=verifiedSocialWindowAck({obligation:o,post:posts.get(o.post_id),
          evaluation:e,snapshots:byPost.get(o.post_id)||[]});
        if(!proof)continue;
        if(o.type===OBSERVED_WINDOW_HANDOFF&&!(await readOpenBrainMirror(o)))continue;
        const {data:ack,error:we}=await db.from('social_learning_obligations')
          .update({status:'MEASUREMENT_VERIFIED',
            payload:{...(o.payload||{}),resolution:proof},
            updated_at:new Date().toISOString()})
          .eq('tenant_id',tenantId).eq('obligation_id',o.obligation_id)
          .eq('status','OPEN').select('obligation_id');
        if(we)throw we;
        resolved+=(ack||[]).length;
      }
      // Consume the next ORIGINAL BRAIN mirror receipt in the same hourly owner.
      // Source measurement ACK and BRAIN receipt are distinct; both are
      // independently checked before calling this measurement window fulfilled.
      // Historical debt replay is bounded by the original evaluation page.
      const {data:acknowledged,error:ackReadError}=await db.from('social_learning_obligations')
        .select('tenant_id,obligation_id,type,status,post_id,window_hours,payload')
        .eq('tenant_id',tenantId).eq('status','MEASUREMENT_VERIFIED')
        .in('type',[...SOCIAL_WINDOW_HANDOFF_TYPES])
        .in('post_id',ids).limit(250);
      if(ackReadError)throw ackReadError;
      if((acknowledged||[]).length>=250)
        return json({error:'BRAIN_ACK_SOURCE_COVERAGE_TRUNCATED',resolved},503);
      let brainAcked=0,brainMirrorMissing=0;
      for(const o of acknowledged||[]){
        const originalProof=verifiedSocialWindowAck({
          obligation:{...o,status:'OPEN'},post:posts.get(o.post_id),
          evaluation:byKey.get(o.post_id+':'+o.window_hours),
          snapshots:byPost.get(o.post_id)||[]
        });
        const persisted=o.payload?.resolution;
        if(!originalProof||!persisted||
          persisted.contract!=='ORIGINAL_SOCIAL_WINDOW_EVIDENCE_ACK_V1'||
          persisted.status!=='MEASUREMENT_VERIFIED'||
          persisted.source_event_id!==originalProof.source_event_id||
          persisted.evaluation_id!==originalProof.evaluation_id||
          persisted.post_id!==originalProof.post_id||
          Number(persisted.window_hours)!==originalProof.window_hours)continue;
        const mirror=await readOpenBrainMirror(o);
        if(!mirror){brainMirrorMissing++;continue;}
        const expectedVersion=Number(mirror.version);
        const {data:written,error:mirrorWriteError}=await db.rpc('brain_transition_obligation',{
          p_obligation_id:mirror.id,
          p_expected_version:expectedVersion,
          p_state:'FULFILLED',
          p_evidence:{...(mirror.evidence||{}),
            stage:'MEASUREMENT_WINDOW_ACK_VERIFIED',
            original_source_status:'MEASUREMENT_VERIFIED',
            exact_source_receipt:originalProof,
            next_action:'MEASUREMENT_ACK_FINISHED_NEXT_POST_CAUSAL_EFFECT_REQUIRES_SEPARATE_PROOF',
            measurement_only:true,causal_lift_proven:false,
            forbid_unsupported_repost:true}
        }).single();
        // Another original run can advance the mirror between the read and CAS.
        // Leave the source receipt intact so the next run can reconcile it.
        if(mirrorWriteError?.code==='P0001'&&mirrorWriteError.message==='STATE_VERSION_CONFLICT')continue;
        if(mirrorWriteError)throw mirrorWriteError;
        if(written?.id!==mirror.id||written.state!=='FULFILLED'||
          Number(written.version)!==expectedVersion+1||
          written.evidence?.exact_source_receipt?.source_event_id!==originalProof.source_event_id||
          written.evidence?.exact_source_receipt?.evaluation_id!==originalProof.evaluation_id)
          throw Error('ORIGINAL_BRAIN_ACK_READBACK_MISMATCH');
        brainAcked++;
      }
      return json({contract:'ORIGINAL_SOCIAL_WINDOW_EVIDENCE_ACK_V1',
        checked:(os.data||[]).length,resolved,missing_source_tasks_registered:registered,
        brain_receipts_acknowledged:brainAcked,brain_mirror_missing:brainMirrorMissing,
        unverified_preserved:true,
        total_evaluations:total,history_page:oldPage,history_pages:oldPages,
        learned_or_causal_effect_proven:false,parallel_executor_created:false});
    }
    if(action==='get_projection'){const {data,error}=await db.from('social_learning_projections').select('projection').eq('tenant_id',tenantId).maybeSingle();if(error)throw error;return json({projection:data?.projection||null});}
    if(action==='put_projection'){const p=body.projection||{};const {error}=await db.from('social_learning_projections').upsert({tenant_id:tenantId,version:p.version,projection:p,updated_at:new Date().toISOString()},{onConflict:'tenant_id'});if(error)throw error;return json({stored:true});}
    return json({error:'INVALID_ACTION'},400);
  }catch(error:any){console.error(error);return json({error:'STORE_OPERATION_FAILED'},500);}
});
