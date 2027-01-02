import { createClient } from 'npm:@supabase/supabase-js@2';

const TOKEN_HASH='0ca9abe4469bea5e83355a193662d5d9455b04f7b6f76a668755e87348eadb75';
const ORIGIN='https://www.bedrijfsgeheugen.nl';
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
const clean=(v:unknown,max=500)=>String(v??'').trim().slice(0,max);
async function sha256(value:string){const bytes=new TextEncoder().encode(value);const digest=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');}
const uuidRe=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function num(v:unknown,min:number,max:number){const n=Number(v);return Number.isFinite(n)&&n>=min&&n<=max?n:null;}
function validKey(v:string){return /^[A-Za-z0-9._:-]{12,180}$/.test(v);}
function safeObj(v:unknown){return v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};}
function safeAnswers(v:unknown){return Array.isArray(v)?v.slice(0,100).map((x:any)=>({vraag:clean(x?.vraag,500),antwoord:clean(x?.antwoord,500),dim:clean(x?.dim,80),ctx:clean(x?.ctx,500)})):[];}
function portalIntake(v:unknown){
  const x=safeObj(v);
  const email=clean(x.email,320).toLowerCase();
  const company=clean(x.company_name,240);
  const contact=clean(x.contact_name,240);
  const consent=x.consent===true;
  if(!consent||!company||!contact||!/^\S+@\S+\.\S+$/.test(email))return null;
  return {
    company_name:company,contact_name:contact,email,
    phone:clean(x.phone,80)||null,
    website:clean(x.website,1000)||null,
    employees:clean(x.employees,120)||null,
    sector:clean(x.sector,160)||null,
    region:clean(x.region,160)||null
  };
}
function preprovisionProjection(scan:any,intake:any,tenantId:string){
  const now=new Date().toISOString();
  const domainScores=Object.fromEntries(Object.entries(scan.dimensions).map(([k,v])=>[k,Math.round(Number(v)*20)]));
  return {
    schemaVersion:2,tenantId,origin:'canonical-brain',updatedBy:'workshop-scan',updatedAt:now,sourceUpdatedAt:now,
    data:{
      company:{name:intake.company_name,employees:intake.employees,sector:intake.sector,region:intake.region,website:intake.website,lastSync:now},
      contact:{name:intake.contact_name,email:intake.email,phone:intake.phone},
      managementSummary:{
        title:'Jouw persoonlijke workshopscan',
        score:scan.score,
        summary:'Dit portaal is vooraf gevuld met de uitkomsten van jouw workshopscan.',
        priorities:String(scan.doel||'').split(' | ').filter(Boolean).slice(0,3)
      },
      healthCards:Object.entries(domainScores).map(([key,value])=>({id:key,label:key,score:value,source:'workshop_scan'})),
      businessInputs:{
        workshopScan:{submissionKey:scan.submissionKey,score:scan.score,niveau:scan.niveau,dimensions:scan.dimensions,answers:scan.answers,branche:scan.branche,omvang:scan.omvang,doel:scan.doel,scanDate:scan.datum}
      },
      sourceMeta:{kind:'canonical-brain',live:true,label:'Workshopscan · vooraf gevuld',updatedAt:now}
    }
  };
}
const BEDRIJFSLEK_DOMAINS:Record<string,{label:string,action:string}>={
  verkoop:{label:'Verkoop en opvolging',action:'Maak één eigenaar en opvolgstatus voor alle open offertes.'},
  planning:{label:'Planning en capaciteit',action:'Maak één gedeelde planning voor werk en capaciteit.'},
  klantkennis:{label:'Klantkennis',action:'Leg klantafspraken vast buiten individuele inboxen.'},
  systemen:{label:'Systemen en data',action:'Selecteer één dubbele invoerstap om te standaardiseren.'},
  administratie:{label:'Administratie',action:'Verminder de meest herhaalde maandelijkse handmatige stap.'},
  inwerken:{label:'Inwerken en kennis',action:'Borg de vijf belangrijkste inwerkvragen met een eigenaar.'},
  ai:{label:'AI en governance',action:'Leg AI-gebruiksregels voor data en menselijke controle vast.'},
  continuiteit:{label:'Continuïteit',action:'Test of een tweede medewerker een kritieke rol kan overnemen.'}
};
function mergeProjectionItems(previous:unknown,items:any[]){
  const result=Array.isArray(previous)?[...previous]:[];
  for(const item of items){const pos=result.findIndex((row:any)=>row?.id===item.id);if(pos>=0)result[pos]=item;else result.push(item);}
  return result;
}
function claimedBedrijfslekProjection(scan:any,tenantId:string,current:any){
  const now=new Date().toISOString();
  const previous=safeObj(current?.data);
  const previousPortal=safeObj(previous.portal);
  const previousAssessments=safeObj(previousPortal.assessments);
  const sourceRef=scan.powerhouse_event_id?`powerhouse_runtime_events:${scan.powerhouse_event_id}`:`scan_inzendingen:${scan.id}`;
  const dims=Object.entries(safeObj(scan.niveaus)).filter(([key,val])=>Object.hasOwn(BEDRIJFSLEK_DOMAINS,key)&&num(val,0,5)!==null)
    .map(([key,val])=>({key,label:BEDRIJFSLEK_DOMAINS[key].label,score:Math.round(Number(val)*20)}))
    .sort((a,b)=>a.score-b.score||a.key.localeCompare(b.key));
  const score=num(scan.score,0,100);
  const snapshot={submissionKey:scan.submission_key,scanId:scan.id,score,dimensions:Object.fromEntries(dims.map(x=>[x.key,x.score])),scanDate:scan.scan_datum,source:sourceRef,truthClass:'SELF_REPORTED',verifiedIdentity:true};
  const input={id:`bedrijfslek-scan:${scan.id}`,inputType:'DigitalMaturityAssessment',modelId:'bedrijfslek-selfscan',
    instanceId:scan.submission_key,schemaVersion:1,answers:{score,dimensions:snapshot.dimensions,scanDate:scan.scan_datum},
    metadata:{truthClass:'SELF_REPORTED',identityVerification:'VERIFIED',sourceRef,notFinancialFact:true},
    sourcePortal:'website-zelfscan',submittedAt:now,truthClass:'SELF_REPORTED',updatedAt:now};
  const recommendations=dims.slice(0,3).map(x=>({
    id:`bedrijfslek:${x.key}`,title:BEDRIJFSLEK_DOMAINS[x.key].action,
    priority:x.score<40?'Hoog':x.score<70?'Middel':'Laag',
    source:sourceRef,reason:`${x.label}: indicatieve zelfscan ${x.score}/100`,
    confidence:null,status:'voorgesteld',executed:false,verified:false,updatedAt:now
  }));
  const signal={id:`bedrijfslek-scan:${scan.id}`,category:'self_assessment',title:'Bedrijfslek-nulmeting geclaimd',
    source:sourceRef,status:'Observed',confidence:null,impact:'indicatief',summary:'Zelfgerapporteerde score; de uitkomst is geen geverifieerde bedrijfsprestatie.',updatedAt:now};
  const cards=dims.map(x=>({id:`bedrijfslek:${x.key}`,label:x.label,score:x.score,value:x.score,source:'bedrijfslek_scan',truthClass:'SELF_REPORTED',updatedAt:now}));
  const nextData:any={...previous,
    portal:{...previousPortal,assessments:{...previousAssessments,bedrijfslekScan:snapshot}},
    signals:mergeProjectionItems(previous.signals,[signal]),
    recommendedActions:mergeProjectionItems(previous.recommendedActions,recommendations),
    healthCards:mergeProjectionItems(previous.healthCards,cards),
    sourceMeta:{...safeObj(previous.sourceMeta),kind:'canonical-brain',live:true,label:'Geverifieerde Bedrijfslek-claim · indicatieve score',updatedAt:now}
  };
  // Existing business inputs can be a legacy object; never overwrite that shape.
  if(Array.isArray(previous.businessInputs)||previous.businessInputs===undefined){
    nextData.businessInputs=mergeProjectionItems(previous.businessInputs,[input]);
  }
  if(!previous.managementSummary){
    nextData.managementSummary={title:'Jouw Bedrijfslek-nulmeting',score,summary:'Indicatieve uitslag op basis van eigen antwoorden. Verdiep en meet voordat je conclusies over euro’s of prestaties trekt.',priorities:recommendations.map(x=>x.title)};
  }
  return {...safeObj(current),schemaVersion:2,tenantId,origin:'canonical-brain',updatedBy:'verified-bedrijfslek-claim',updatedAt:now,sourceUpdatedAt:now,data:nextData};
}

function normalize(body:any){
  const input=safeObj(body?.scan);
  const submissionKey=clean(body?.submission_key||input.submission_key,180);
  if(!validKey(submissionKey))throw new Error('INVALID_SUBMISSION_KEY');
  const score=num(input.score,0,100); if(score===null)throw new Error('INVALID_SCORE');
  const niveau=num(input.niveau,1,5);
  const dimIn=safeObj(input.dimAvg||input.niveaus); const dimensions:Record<string,number>={};
  for(const [k,v] of Object.entries(dimIn)){const n=num(v,0,5);if(n!==null)dimensions[clean(k,80)]=n;}
  if(!Object.keys(dimensions).length)throw new Error('INVALID_DIMENSIONS');
  const canonical=clean(body?.canonical||`${ORIGIN}/frisse-blik`,1000);
  const isFrisse=canonical===`${ORIGIN}/frisse-blik`||canonical.startsWith(`${ORIGIN}/frisse-blik?`);
  const isWorkshop=canonical===`${ORIGIN}/scan`||canonical.startsWith(`${ORIGIN}/scan?`);
  const isBedrijfslek=canonical===`${ORIGIN}/zelfscan`||canonical.startsWith(`${ORIGIN}/zelfscan?`);
  if(!(isFrisse||isWorkshop||isBedrijfslek))throw new Error('INVALID_CANONICAL');
  const kind=isBedrijfslek?'bedrijfslek_scan':isWorkshop?'workshop_scan':'frisse_blik';
  return {submissionKey,score,niveau,dimensions,answers:safeAnswers(input.antwoorden),branche:clean(input.branche,120)||null,omvang:clean(input.omvang,120)||null,doel:clean(input.doel,500)||null,datum:clean(input.datum,40)||new Date().toISOString().slice(0,10),canonical,kind,raw:input};
}

Deno.serve(async(req:Request)=>{
  if(req.method!=='POST')return json({error:'METHOD_NOT_ALLOWED'},405);
  const token=req.headers.get('x-bg-service-token')||'';
  if(await sha256(token)!==TOKEN_HASH)return json({error:'UNAUTHORIZED'},401);
  let body:any;try{body=await req.json()}catch{return json({error:'INVALID_JSON'},400)}
  const url=Deno.env.get('SUPABASE_URL'); const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key)return json({error:'SERVER_CONFIG'},500);
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});

  // Risk-report intake is private service-to-service only. The public proxy
  // denies this action; preserve the anonymous selfscan contract unchanged.
  if(body?.action==='risk_report_scan'){
    const version='risk-scan-v1',canonical=`${ORIGIN}/bedrijfsrisicoscan`;
    const key=clean(body?.submission_key,120),input=safeObj(body?.scan);
    const domains=['strategy','market','customers','finance','people','knowledge','process','supplier','systems','cyber','data','ai','legal','change','continuity'];
    const ids=domains.flatMap(d=>[0,1,2].map(n=>`${d}-${n}`));
    if(body?.canonical!==canonical||input.version!==version||!validKey(key)||!Array.isArray(input.answers)||input.answers.length!==ids.length)return json({error:'INVALID_RISK_SCAN'},422);
    const map=new Map<string,number|string>();
    for(const entry of input.answers){
      const a=safeObj(entry),id=typeof a.id==='string'?a.id:'',v=a.value;
      if(!ids.includes(id)||map.has(id)||!(v==='?'||v==='NVT'||typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=3))return json({error:'INVALID_RISK_ANSWER'},422);
      map.set(id,v as string|number);
    }
    const answers=ids.map(id=>({id,value:map.get(id)!}));
    const requestDigest=await sha256(JSON.stringify([version,key,answers]));
    if(input.request_digest!==requestDigest)return json({error:'INVALID_RISK_DIGEST'},422);
    const known=answers.filter(a=>typeof a.value==='number');
    const unknown=answers.filter(a=>a.value==='?').length,notApplicable=answers.filter(a=>a.value==='NVT').length;
    const risk=(values:number[])=>values.length?Math.round(100*(1-values.reduce((a,b)=>a+b,0)/values.length/3)):null;
    const summary={overall:risk(known.map(a=>a.value as number)),known:known.length,unknown,notApplicable,domains:Object.fromEntries(domains.map(d=>{const set=answers.filter(a=>a.id.startsWith(d+'-'));const values=set.filter(a=>typeof a.value==='number').map(a=>a.value as number);return [d,{known:values.length,unknown:set.filter(a=>a.value==='?').length,notApplicable:set.filter(a=>a.value==='NVT').length,risk:risk(values)}]}))};
    // Existing scan score is a maturity score. Risk assessment deliberately has
    // NULL maturity score/empty maturity dimensions, to keep benchmarks honest.
    const row={submission_key:key,schema_version:2,soort:'bedrijfsrisico_scan',scan_datum:new Date().toISOString().slice(0,10),score:null,niveaus:{},taken:[],doel:'individueel bedrijfsrisicorapport',bron:'website',bron_url:canonical,organisatie_id:null,tenant_identity_status:'unverified',company_key:null,payload:{contract:version,request_digest:requestDigest,truth_class:'SELF_REPORTED',score_semantics:'RISK_NOT_MATURITY',risk_assessment:summary,benchmark_consent:false}};
    const {data:created,error:insertError}=await client.from('scan_inzendingen').upsert(row,{onConflict:'submission_key',ignoreDuplicates:true}).select('id,submission_key,soort,payload').maybeSingle();
    if(insertError)return json({error:'RISK_SCAN_STORE_FAILED'},503);
    let stored=created;
    if(!stored){const r=await client.from('scan_inzendingen').select('id,submission_key,soort,payload').eq('submission_key',key).maybeSingle();if(r.error||!r.data)return json({error:'RISK_SCAN_READBACK_FAILED'},503);stored=r.data;}
    if(stored.soort!=='bedrijfsrisico_scan'||safeObj(stored.payload).request_digest!==requestDigest)return json({error:'SUBMISSION_CONFLICT'},409);
    const dedupe=`risk-scan:${key}`;
    const eventRow={dedupe_key:dedupe,event_type:'scan_submitted',source:'website.bedrijfsrisico',channel:'website',topic_key:'business_risk_assessment',occurred_at:new Date().toISOString(),evidence:{scan_id:stored.id,submission_key:key,canonical},context:{scan_kind:'bedrijfsrisico_scan',tenant_identity_status:'unverified',truth_class:'SELF_REPORTED',known:summary.known,unknown:summary.unknown,not_applicable:summary.notApplicable,learning_scope:'aggregate_only'},state:'observed',data_quality:'OBSERVED'};
    const eventWrite=await client.from('powerhouse_runtime_events').upsert(eventRow,{onConflict:'dedupe_key',ignoreDuplicates:true}).select('event_id,dedupe_key').maybeSingle();
    if(eventWrite.error)return json({error:'RISK_SCAN_EVENT_FAILED'},503);
    let event=eventWrite.data;
    if(!event){const read=await client.from('powerhouse_runtime_events').select('event_id,dedupe_key').eq('dedupe_key',dedupe).maybeSingle();if(read.error||!read.data)return json({error:'RISK_SCAN_EVENT_READBACK_FAILED'},503);event=read.data;}
    if(event.dedupe_key!==dedupe||!event.event_id)return json({error:'RISK_SCAN_EVENT_READBACK_FAILED'},503);
    const link=await client.from('scan_inzendingen').update({powerhouse_event_id:event.event_id,bijgewerkt_op:new Date().toISOString()}).eq('id',stored.id);
    if(link.error)return json({error:'RISK_SCAN_EVENT_LINK_FAILED'},503);
    // Existing anonymous event spine. Not a lead/marketing permission/customer outcome.
    const {error:eventError}=await client.from('growth_events').upsert({event_id:dedupe,event_type:'scan_completed',canonical,intent:'bedrijfsrisico_scan',intent_owner:'bedrijfsgeheugen',source:'website',medium:'unattributed',occurred_at:new Date().toISOString(),page_role:'diagnosis',funnel_stage:'assessment',value:0,is_robot:false,payload:{scan_id:stored.id,scan_kind:'bedrijfsrisico_scan',privacy_scope:'no_pii',measurement_scope:'REPORT_REQUESTED_ANONYMOUS_RISK_SCAN'}},{onConflict:'event_id',ignoreDuplicates:true});
    if(eventError)return json({error:'RISK_SCAN_GROWTH_HANDOFF_FAILED'},503);
    const receipt=await client.from('growth_events').select('event_id,event_type,payload').eq('event_id',dedupe).maybeSingle();
    if(receipt.error||receipt.data?.event_id!==dedupe||receipt.data?.event_type!=='scan_completed'||String(safeObj(receipt.data?.payload).scan_id||'')!==String(stored.id))return json({error:'RISK_SCAN_GROWTH_HANDOFF_UNCONFIRMED'},503);
    return json({ok:true,stored:true,deduped:!created,submission_key:key,risk_contract:version,scan_id:stored.id,event_id:event.event_id,growth_event_id:dedupe,growth_event_readback_proven:true},created?201:200);
  }

  if(body?.action==='health'){
    const {count,error}=await client.from('scan_inzendingen').select('*',{count:'exact',head:true});
    if(error)return json({ok:false,error:'SCAN_STORE_UNAVAILABLE'},503);
    return json({ok:true,contract:'powerhouse-canonical-scan-loop-v1',scan_store:'scan_inzendingen',scan_count:count??0});
  }

  if(body?.action==='history'){
    const tenantId=clean(body?.tenant_id,180); if(!tenantId)return json({error:'INVALID_TENANT'},422);
    let query=client.from('powerhouse_scan_history_v1').select('scan_id,submission_key,schema_version,tenant_identity_status,soort,bron,bron_url,scan_datum,aangemaakt,score,vorige_score,score_delta,branche,omvang,niveaus,doel,powerhouse_event_id').order('aangemaakt',{ascending:false}).limit(50);
    query=uuidRe.test(tenantId)?query.eq('organisatie_id',tenantId):query.eq('klant_slug',tenantId);
    const {data,error}=await query; if(error){console.error('SCAN_HISTORY_FAILED',error.message);return json({error:'SCAN_HISTORY_FAILED'},500);}
    return json({ok:true,contract:'powerhouse-canonical-scan-loop-v1',tenant_id:tenantId,scans:data||[]});
  }

  if(body?.action==='claim'){
    const tenantId=clean(body?.tenant_id,180);const submissionKey=clean(body?.submission_key,180);
    if(!tenantId||!validKey(submissionKey))return json({error:'INVALID_CLAIM'},422);
    let org:any=null;
    if(uuidRe.test(tenantId)){
      const result=await client.from('organisaties').select('id,slug,naam').eq('id',tenantId).maybeSingle();
      if(result.error||!result.data)return json({error:'ORGANISATION_NOT_FOUND'},404);
      org=result.data;
    }
    const {data:scan,error:scanError}=await client.from('scan_inzendingen').select('id,submission_key,soort,score,niveaus,scan_datum,tenant_identity_status,organisatie_id,company_key,klant_slug,powerhouse_event_id').eq('submission_key',submissionKey).maybeSingle();
    if(scanError||!scan)return json({error:'SCAN_NOT_FOUND'},404);
    if(scan.soort==='bedrijfsrisico_scan')return json({error:'RISK_SCAN_CLAIM_REQUIRES_VERIFIED_IDENTITY'},403);
    if(scan.organisatie_id&&(!org||scan.organisatie_id!==org.id))return json({error:'SCAN_ALREADY_CLAIMED'},409);
    const companyKey=org?`org:${org.slug||org.id}`:`tenant:${tenantId}`;
    // A receipt is never sufficient to transfer an already-verified scan across tenants.
    if(scan.tenant_identity_status==='verified'&&
       (!scan.company_key||scan.company_key!==companyKey))return json({error:'SCAN_ALREADY_CLAIMED'},409);
    if(scan.klant_slug&&!org&&scan.klant_slug!==tenantId)return json({error:'SCAN_ALREADY_CLAIMED'},409);
    const patch:any={company_key:companyKey,tenant_identity_status:'verified',bijgewerkt_op:new Date().toISOString()};
    if(org){patch.organisatie_id=org.id;patch.klant_slug=org.slug||null;}
    else patch.klant_slug=tenantId;
    const {data:claimed,error:claimError}=await client.from('scan_inzendingen').update(patch)
      .eq('id',scan.id).eq('tenant_identity_status',scan.tenant_identity_status)
      .select('id,submission_key,organisatie_id,company_key,tenant_identity_status').single();
    // Two customers racing a previously unverified receipt must never transfer ownership.
    if(claimError?.code==='PGRST116')return json({error:'SCAN_ALREADY_CLAIMED'},409);
    if(claimError)return json({error:'SCAN_CLAIM_FAILED',detail:claimError.message.slice(0,200)},500);

    const preTenant=`scan:${submissionKey}`;
    const {data:pre,error:preReadError}=await client.rpc('bg_portal_state_get_internal',{p_tenant_id:preTenant,p_layer:'canonical-brain'});
    if(preReadError)return json({error:'PORTAL_PROJECTION_READ_FAILED'},500);
    const prePayload=Array.isArray(pre)&&pre[0]?.payload?pre[0].payload:null;
    const {data:currentClaimState,error:currentClaimError}=await client.rpc('bg_portal_state_get_internal',{p_tenant_id:tenantId,p_layer:'canonical-brain'});
    if(currentClaimError)return json({error:'PORTAL_PROJECTION_READ_FAILED'},500);
    const currentClaimPayload=Array.isArray(currentClaimState)&&currentClaimState[0]?.payload?currentClaimState[0].payload:null;
    if(scan.soort!=='bedrijfslek_scan'){
      // Every claimed assessment is available to the same Brain without
      // replacing customer edits with anonymous preprovisioning defaults.
      const previous=safeObj(currentClaimPayload?.data),portal=safeObj(previous.portal),assessments=safeObj(portal.assessments);
      const snapshot={scanId:scan.id,submissionKey:scan.submission_key,kind:scan.soort,score:scan.score,dimensions:scan.niveaus,scanDate:scan.scan_datum,truthClass:'SELF_REPORTED',verifiedIdentity:true,source:`scan_inzendingen:${scan.id}`};
      const projection={...(prePayload||{}),...(currentClaimPayload||{}),schemaVersion:2,tenantId,origin:'canonical-brain',updatedBy:'verified-scan-claim',updatedAt:new Date().toISOString(),sourceUpdatedAt:new Date().toISOString(),
        data:{...safeObj(prePayload?.data),...previous,portal:{...portal,assessments:{...assessments,scanHistory:mergeProjectionItems(assessments.scanHistory,[{id:scan.id,...snapshot}])}}}};
      const {data:stored,error:storeError}=await client.rpc('bg_portal_state_put_internal',{p_tenant_id:tenantId,p_layer:'canonical-brain',p_payload:projection});
      if(storeError)return json({error:'PORTAL_CLAIM_FAILED'},500);
      if(!Array.isArray(stored)||stored[0]?.stored!==true)return json({error:'PORTAL_PROJECTION_NOT_STORED'},409);
    }
    let bedrijfslekProjected=false;
    if(scan.soort==='bedrijfslek_scan'){
      // Only after the server has verified tenant ownership, read the established
      // canonical-brain layer, preserve its richer content and add self-reported scan context.
      const {data:current,error:projectionReadError}=await client.rpc('bg_portal_state_get_internal',{p_tenant_id:tenantId,p_layer:'canonical-brain'});
      if(projectionReadError)return json({error:'PORTAL_PROJECTION_READ_FAILED'},500);
      const currentPayload=Array.isArray(current)&&current[0]?.payload?current[0].payload:null;
      const projection=claimedBedrijfslekProjection(scan,tenantId,currentPayload);
      const {data:put,error:projectionError}=await client.rpc('bg_portal_state_put_internal',{p_tenant_id:tenantId,p_layer:'canonical-brain',p_payload:projection});
      if(projectionError)return json({error:'PORTAL_BEDRIJFSLEK_PROJECTION_FAILED',detail:projectionError.message.slice(0,200)},500);
      if(!Array.isArray(put)||put[0]?.stored!==true)return json({error:'PORTAL_PROJECTION_NOT_STORED'},409);
      bedrijfslekProjected=true;
    }

    await client.from('workshop_portal_intakes').update({status:'claimed',claimed_tenant_id:tenantId,claimed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('submission_key',submissionKey);

    const verifyKey=`scan-identity:${submissionKey}:${tenantId}`;
    const {error:eventError}=await client.from('powerhouse_runtime_events').upsert({dedupe_key:verifyKey,event_type:'scan_identity_verified',source:'portal.identity',company_key:companyKey,channel:'portal',topic_key:'digital_maturity',occurred_at:new Date().toISOString(),evidence:{scan_id:scan.id,submission_key:submissionKey,original_event_id:scan.powerhouse_event_id},context:{organisation_id:org?.id||null,organisation_slug:org?.slug||null,portal_tenant_id:tenantId,tenant_identity_status:'verified',learning_scope:'account_and_aggregate'},state:'observed',data_quality:'VERIFIED',confidence:1},{onConflict:'dedupe_key',ignoreDuplicates:true});
    if(eventError)return json({error:'IDENTITY_EVENT_FAILED',scan:claimed,detail:eventError.message.slice(0,200)},500);
    return json({ok:true,claimed:true,scan:claimed,portal_preprovisioned:Boolean(prePayload)||bedrijfslekProjected,bedrijfslek_portal_projected:bedrijfslekProjected});
  }

  let scan:any;try{scan=normalize(body)}catch(e){return json({error:String((e as Error).message||'INVALID_SCAN')},422)}
  if(body?.dry_run===true)return json({ok:true,dry_run:true,contract:'powerhouse-canonical-scan-loop-v1',normalized:{submission_key:scan.submissionKey,score:scan.score,niveau:scan.niveau,dimensions:Object.keys(scan.dimensions).length}});
  const scanRow={submission_key:scan.submissionKey,schema_version:2,soort:scan.kind,scan_datum:scan.datum,score:scan.score,branche:scan.branche,omvang:scan.omvang,niveaus:scan.dimensions,taken:[],doel:scan.doel,bron:'website',bron_url:scan.canonical,organisatie_id:null,tenant_identity_status:'unverified',company_key:null,payload:{contract:'powerhouse-canonical-scan-loop-v1',niveau:scan.niveau,dimensions:scan.dimensions,antwoorden:scan.answers,source_version:clean(scan.raw?.stempel,120)||null,source_kind:clean(scan.raw?.source_kind,80)||scan.kind,attribution:safeObj(scan.raw?.attribution),benchmark_consent:scan.raw?.benchmark_consent===true}};
  const {data:created,error:insertError}=await client.from('scan_inzendingen').upsert(scanRow,{onConflict:'submission_key',ignoreDuplicates:true}).select('id,submission_key,score,tenant_identity_status,powerhouse_event_id,aangemaakt').maybeSingle();
  if(insertError)return json({error:'SCAN_STORE_FAILED',detail:insertError.message.slice(0,300)},500);
  let stored=created;
  if(!stored){const {data,error}=await client.from('scan_inzendingen').select('id,submission_key,score,tenant_identity_status,powerhouse_event_id,aangemaakt').eq('submission_key',scan.submissionKey).maybeSingle();if(error||!data)return json({error:'SCAN_READBACK_FAILED'},500);stored=data;}
  const dedupe=`scan:${scan.submissionKey}`;
  // Public provider smoke checks exercise the real original scan protocol.
  // They are NOT customer conversions, market signals or Heartbeat learning.
  // Both canonical fixture fields must match to avoid blanket suppression.
  const productionSmoke=scan.doel==='__PRODUCTION_SMOKE__'&&scan.omvang==='verification-only';
  const eventRow={dedupe_key:dedupe,event_type:'scan_submitted',source:scan.kind==='bedrijfslek_scan'?'website.bedrijfslek':scan.kind==='workshop_scan'?'website.workshop_scan':'website.frisse_blik',channel:'website',topic_key:'digital_maturity',occurred_at:new Date().toISOString(),evidence:{scan_id:stored.id,submission_key:scan.submissionKey,canonical:scan.canonical},context:{score:scan.score,niveau:scan.niveau,dimensions:scan.dimensions,scan_kind:scan.kind,tenant_identity_status:'unverified',learning_scope:productionSmoke?'testing_only':'aggregate_only',synthetic_production_smoke:productionSmoke},state:'observed',data_quality:productionSmoke?'SYNTHETIC':'OBSERVED',confidence:0.9};
  const {data:eventCreated,error:eventError}=await client.from('powerhouse_runtime_events').upsert(eventRow,{onConflict:'dedupe_key',ignoreDuplicates:true}).select('event_id,dedupe_key').maybeSingle();
  if(eventError)return json({error:'POWERHOUSE_EVENT_FAILED',scan_id:stored.id,detail:eventError.message.slice(0,300)},500);
  let event=eventCreated;
  if(!event){const {data,error}=await client.from('powerhouse_runtime_events').select('event_id,dedupe_key').eq('dedupe_key',dedupe).maybeSingle();if(error||!data)return json({error:'POWERHOUSE_EVENT_READBACK_FAILED',scan_id:stored.id},500);event=data;}
  const {error:updateError}=await client.from('scan_inzendingen').update({powerhouse_event_id:event.event_id,bijgewerkt_op:new Date().toISOString()}).eq('id',stored.id);
  if(updateError)return json({error:'SCAN_EVENT_LINK_FAILED',scan_id:stored.id,event_id:event.event_id},500);

  let portalPreprovisioned=false;
  if(scan.kind==='workshop_scan'){
    const intake=portalIntake(body?.portal_intake);
    if(intake){
      const portalTenantId=`scan:${scan.submissionKey}`;
      const snapshot={score:scan.score,niveau:scan.niveau,dimensions:scan.dimensions,answers:scan.answers,branche:scan.branche,omvang:scan.omvang,doel:scan.doel,datum:scan.datum};
      const {error:intakeError}=await client.from('workshop_portal_intakes').upsert({
        submission_key:scan.submissionKey,portal_tenant_id:portalTenantId,
        company_name:intake.company_name,contact_name:intake.contact_name,email:intake.email,phone:intake.phone,website:intake.website,
        employees:intake.employees,sector:intake.sector,region:intake.region,scan_snapshot:snapshot,updated_at:new Date().toISOString()
      },{onConflict:'submission_key'});
      if(intakeError)return json({error:'PORTAL_INTAKE_STORE_FAILED',detail:intakeError.message.slice(0,200)},500);
      const projection=preprovisionProjection(scan,intake,portalTenantId);
      const {error:portalError}=await client.rpc('bg_portal_state_put_internal',{p_tenant_id:portalTenantId,p_layer:'canonical-brain',p_payload:projection});
      if(portalError)return json({error:'PORTAL_PREPROVISION_FAILED',detail:portalError.message.slice(0,200)},500);
      portalPreprovisioned=true;
    }
  }

  // The scan and Powerhouse receipt are not yet the separate commercial
  // growth-event consumer ACK. Preserve the SAME original deterministic ID on
  // retried requests; no second sender, lead, tenant identity or queue.
  const {error:growthError}=await client.from('growth_events').upsert({
    event_id:dedupe,event_type:'scan_completed',canonical:scan.canonical,
    intent:scan.kind==='bedrijfslek_scan'?'bedrijfslek':scan.kind==='workshop_scan'?'workshop_scan':'frisse_blik',
    intent_owner:'bedrijfsgeheugen',source:'website',medium:'unattributed',
    occurred_at:scan.datum||new Date().toISOString(),page_role:'diagnosis',
    funnel_stage:scan.kind==='bedrijfslek_scan'?'assessment':'lead',value:0,
    is_robot:productionSmoke,
    payload:{scan_id:stored.id,score:scan.score,niveau:scan.niveau,
      scan_kind:scan.kind,privacy_scope:'no_pii',
      synthetic_production_smoke:productionSmoke,
      measurement_scope:productionSmoke?'NOT_CUSTOMER_CONVERSION':'ANONYMOUS_SCAN'}
  },{onConflict:'event_id',ignoreDuplicates:true});
  if(growthError)return json({ok:false,error:'SCAN_GROWTH_HANDOFF_FAILED',
    scan_id:stored.id,event_id:event.event_id,retryable:true},503);
  const {data:growthReceipt,error:growthReadError}=await client.from('growth_events')
    .select('event_id,event_type,payload').eq('event_id',dedupe).maybeSingle();
  if(growthReadError||growthReceipt?.event_id!==dedupe||
      growthReceipt?.event_type!=='scan_completed'||
      String(growthReceipt?.payload?.scan_id||'')!==String(stored.id)){
    return json({ok:false,error:'SCAN_GROWTH_HANDOFF_UNCONFIRMED',
      scan_id:stored.id,event_id:event.event_id,retryable:true},503);
  }
  return json({ok:true,stored:true,deduped:!created,contract:'powerhouse-canonical-scan-loop-v1',
    scan_id:stored.id,event_id:event.event_id,growth_event_id:dedupe,
    growth_event_readback_proven:true,tenant_identity_status:'unverified',
    portal_preprovisioned:portalPreprovisioned},created?201:200);
});
