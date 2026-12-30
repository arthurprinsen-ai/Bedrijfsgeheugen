// Aggregated error completeness for the existing authenticated admin portal.
const missing = value => value == null || String(value).trim() === '';
export function summarizeFailureCoverage(rows, expectedTotal, observedAt = new Date().toISOString()) {
  if (!Array.isArray(rows) || !Number.isSafeInteger(expectedTotal) || rows.length !== expectedTotal || expectedTotal > 1000)
    return {status:'UNVERIFIED',reason:'INCOMPLETE_REGISTRY_READBACK'};
  const totals = {patterns:rows.length,observed:0,validated:0,proven:0,other:0,observedMissingCause:0,observedMissingRegression:0,observedMissingPrevention:0};
  let sourceLatestAt = null;
  for (const row of rows) {
    if (!row || typeof row !== 'object') return {status:'UNVERIFIED',reason:'INVALID_REGISTRY_RECORD'};
    const maturity = String(row.maturity || '').toUpperCase();
    if (maturity === 'OBSERVED') {
      totals.observed++;
      if (missing(row.root_cause)) totals.observedMissingCause++;
      if (missing(row.regression_ref)) totals.observedMissingRegression++;
      if (missing(row.prevention_rule)) totals.observedMissingPrevention++;
    } else if (maturity === 'VALIDATED') totals.validated++;
    else if (maturity === 'PROVEN') totals.proven++;
    else totals.other++;
    if (typeof row.last_seen_at === 'string' && !Number.isNaN(Date.parse(row.last_seen_at)) &&
      (!sourceLatestAt || Date.parse(row.last_seen_at) > Date.parse(sourceLatestAt))) sourceLatestAt = row.last_seen_at;
  }
  return {status:'READBACK_COMPLETE',authority:'Supabase brain_failure_registry',totals,observedAt,sourceLatestAt};
}
// Only a bounded, whitelisted incident summary leaves the admin-only server.
// Raw incident evidence, source IDs, and forecast content stay in Supabase.
const PREDICTIVE_PUBLIC_SOURCE_FINGERPRINT='predictive|public-market|unfiltered-top80-crowds-out-valid-source-types|20261030-v1';

const ORIGINAL_SITE_INCIDENTS=Object.freeze({
 checkout:'powerhouse|website|checkout-status-dom-null-after-benefit-fix|20261102-v1',
 seoDate:'powerhouse|website|page-seo-date-only-pr-handoff-churn|20261102-v1',
 prHandoff:'powerhouse|website|paginacontrole-github-actions-pr-create-denied|20261102-v1'
});
// Exact source IDs are used by the authenticated server only. Never send raw
// incident evidence, provider IDs, actor identities or customer records to UI.
export function summarizeOriginalSiteRecovery(rows){
 const unknown={status:'UNVERIFIED',checkout:'UNVERIFIED',seoDate:'UNVERIFIED',prHandoff:'UNVERIFIED'};
 if(!Array.isArray(rows)||rows.length!==3)return unknown;
 const byKey={};
 for(const row of rows){
   if(!row||!Object.values(ORIGINAL_SITE_INCIDENTS).includes(row.fingerprint)||byKey[row.fingerprint])return unknown;
   byKey[row.fingerprint]=row;
 }
 if(Object.keys(byKey).length!==3)return unknown;
 const checkout=byKey[ORIGINAL_SITE_INCIDENTS.checkout];
 const seo=byKey[ORIGINAL_SITE_INCIDENTS.seoDate];
 const handoff=byKey[ORIGINAL_SITE_INCIDENTS.prHandoff];
 const proof=row=>row?.evidence&&typeof row.evidence==='object'&&!Array.isArray(row.evidence)?row.evidence:{};
 const c=proof(checkout),s=proof(seo),h=proof(handoff);
 const checkoutProven=checkout.maturity==='PROVEN'
   &&/^[a-f0-9]{40}$/.test(String(c.merge_commit||''))
   &&String(c.netlify_deploy||'').length>10
   &&Number(c.production_readback_run)>0
   &&Number(c.page_browser_pages)>=89
   &&c.page_browser_js_errors===0;
 const seoProven=seo.maturity==='PROVEN'
   &&/^[a-f0-9]{40}$/.test(String(s.protected_commit||''))
   &&String(s.native_netlify_deploy||'').length>10
   &&Number(s.production_release_readback_run)>0
   &&s.live_readback_success===true;
 const handoffProven=handoff.maturity==='PROVEN'
   &&h.github_actions_create_pr_authorization_fixed===true
   &&h.original_natural_handoff_proven===true;
 return {
   status:'READBACK_COMPLETE',
   checkout:checkoutProven?'SOFTWARE_LIVE_VERIFIED':'RECOVERY_EVIDENCE_PENDING',
   seoDate:seoProven?(s.next_natural_recurrence_confirmed===true?'SOURCE_AND_NATURAL_VERIFIED':'SOURCE_LIVE_NATURAL_PENDING'):'RECOVERY_EVIDENCE_PENDING',
   prHandoff:handoffProven?'NATURAL_HANDOFF_VERIFIED':'OPEN_AUTHORIZATION',
   noClaimOfPaidOrders:true
 };
}

export function summarizePredictiveSourceRecovery(row){
  if(!row||row.fingerprint!==PREDICTIVE_PUBLIC_SOURCE_FINGERPRINT)
    return {status:'UNVERIFIED',reason:'PREDICTIVE_INCIDENT_NOT_RETURNED'};
  const evidence=row.evidence&&typeof row.evidence==='object'&&!Array.isArray(row.evidence)?row.evidence:{};
  const technical= evidence.runtime_canary_proven===true
    && evidence.source_parity===true
    && evidence.authorized_runtime_http===200
    && Number(evidence.new_forecasts_written)>0
    && Number(evidence.independent_db_forecast_evidence_count)>=2;
  const natural=evidence.next_natural_runtime_proven===true;
  const maturity=['OBSERVED','VALIDATED','PROVEN'].includes(String(row.maturity||'').toUpperCase())?String(row.maturity).toUpperCase():'UNVERIFIED';
  const outcome=evidence.forecast_outcome_proven===true&&maturity==='PROVEN';
  return {
    status:technical?(natural?(outcome?'OUTCOME_EVIDENCE_PROVEN':'NATURAL_RUNTIME_PROVEN_OUTCOME_PENDING'):'TECHNICAL_RUNTIME_PROVEN_NATURAL_PENDING'):'RECOVERY_EVIDENCE_PENDING',
    maturity,
    technicalRuntimeProven:technical,
    naturalRuntimeProven:technical&&natural,
    outcomeProven:technical&&natural&&outcome,
    observedAt:typeof row.last_seen_at==='string'&&Number.isFinite(Date.parse(row.last_seen_at))?row.last_seen_at:null
  };
}

// Canonical system-level evidence, only for the existing authorized platform
// admin projection. This is intentionally not an independent skill evaluation.
const SECURITY_REPAIR_FINGERPRINT='powerhouse|security|browser-write-on-view|v1';
const SECURITY_REPAIR_ACTION='repair:BROWSER_WRITE_ON_VIEW';
const SECURITY_SWEEP='powerhouse-security-sweep-v1';
const securityUnproven=()=>({status:'UNPROVEN',fullSecurityProven:false,independentSkillEvaluation:false});
const clockOf=value=>typeof value==='string'?Date.parse(value):NaN;
export function summarizeSecurityRepairContinuity({incident,repairs,sweep,observedAt=new Date().toISOString()}={}){
  const now=clockOf(observedAt), originalAt=clockOf(incident?.last_seen_at), sweepAt=clockOf(sweep?.gemeten_op);
  if(!Number.isFinite(now)||!Number.isFinite(originalAt)||!Number.isFinite(sweepAt)||
    originalAt>now||sweepAt>now||sweepAt-originalAt<20*3600000||now-sweepAt>36*3600000||
    incident?.fingerprint!==SECURITY_REPAIR_FINGERPRINT||incident.maturity!=='PROVEN'||
    [incident.proven_fix,incident.prevention_rule,incident.regression_ref].some(v=>typeof v!=='string'||!v.trim())||
    sweep?.onderdeel!==SECURITY_SWEEP||!['ok','waarschuwing'].includes(sweep.status)||
    !Array.isArray(sweep.gegevens?.open)||sweep.gegevens.open.length!==0||
    !Array.isArray(repairs)||repairs.length===0||repairs.length>100)return securityUnproven();
  const unique=new Set();
  for(const row of repairs){
    if(row?.action!==SECURITY_REPAIR_ACTION||row.source!=='scheduled_scan'||
      clockOf(row.detected_at)!==originalAt||typeof row.table_schema!=='string'||!row.table_schema||
      typeof row.table_name!=='string'||!row.table_name)return securityUnproven();
    const id=JSON.stringify([row.table_schema,row.table_name]);
    if(unique.has(id))return securityUnproven();
    unique.add(id);
  }
  // No table names, raw incident data, security finding locations or IDs leave the server.
  return {status:'HISTORICAL_REPAIR_PERSISTENCE_OBSERVED',repairedObjects:unique.size,originalRepairAt:incident.last_seen_at,
    latestSweepAt:sweep.gemeten_op,currentSweepStatus:sweep.status,observedAt,
    fullSecurityProven:false,independentSkillEvaluation:false};
}
export async function loadSecurityRepairContinuity({baseUrl,key,fetchImpl=globalThis.fetch,observedAt=new Date().toISOString()}={}){
  if(!baseUrl||!key)return securityUnproven();
  const root=String(baseUrl).replace(/\/$/,'')+'/rest/v1/';
  const read=async(table,params,count=false)=>{
    const response=await fetchImpl(root+table+'?'+new URLSearchParams(params),{
      method:'GET',headers:{apikey:key,authorization:'Bearer '+key,accept:'application/json',...(count?{prefer:'count=exact'}:{})},
      signal:AbortSignal.timeout(5000)});
    if(!response.ok)return null;
    const rows=await response.json();
    if(!Array.isArray(rows))return null;
    if(count){
      const match=/\/(\d+)$/.exec(response.headers.get('content-range')||'');
      if(!match||Number(match[1])!==rows.length)return null;
    }
    return rows;
  };
  try{
    const [incidents,sweeps]=await Promise.all([
      read('brain_failure_registry',{select:'fingerprint,maturity,proven_fix,prevention_rule,regression_ref,last_seen_at',
        fingerprint:'eq.'+SECURITY_REPAIR_FINGERPRINT,limit:'2'}),
      read('bg_gezondheid',{select:'onderdeel,gemeten_op,status,gegevens',onderdeel:'eq.'+SECURITY_SWEEP,
        order:'gemeten_op.desc',limit:'1'})
    ]);
    if(incidents?.length!==1||sweeps?.length!==1||!Number.isFinite(clockOf(incidents[0].last_seen_at)))return securityUnproven();
    const incident=incidents[0];
    const repairs=await read('powerhouse_security_guard_events',{select:'action,source,detected_at,table_schema,table_name',
      action:'eq.'+SECURITY_REPAIR_ACTION,source:'eq.scheduled_scan',detected_at:'eq.'+incident.last_seen_at,limit:'101'},true);
    return summarizeSecurityRepairContinuity({incident,repairs,sweep:sweeps[0],observedAt});
  }catch{return securityUnproven();}
}

// Reads only server-to-server; only aggregate counts enter the browser response.
export async function loadFailureCoverage({baseUrl,key,fetchImpl=globalThis.fetch,includeSecurityRepairContinuity=false}={}) {
  if (!baseUrl || !key) return {status:'UNAVAILABLE',reason:'FAILURE_COVERAGE_CONFIG_MISSING'};
  const url=String(baseUrl).replace(/\/$/,'')+'/rest/v1/brain_failure_registry?select=maturity,root_cause,regression_ref,prevention_rule,last_seen_at&limit=1000';
  try {
    const response=await fetchImpl(url,{method:'GET',headers:{apikey:key,authorization:'Bearer '+key,accept:'application/json',prefer:'count=exact'},signal:AbortSignal.timeout(5000)});
    if (!response.ok) return {status:'UNAVAILABLE',reason:'FAILURE_COVERAGE_HTTP_'+response.status};
    const contentRange=response.headers.get('content-range')||'';
    const match=/\/(\d+)$/.exec(contentRange);
    const aggregate=summarizeFailureCoverage(await response.json(),match?Number(match[1]):null);
    if(aggregate.status!=='READBACK_COMPLETE')return {...aggregate,predictiveRecovery:{status:'UNVERIFIED',reason:'INCOMPLETE_REGISTRY_READBACK'}};

    let predictiveRecovery={status:'UNVERIFIED',reason:'INCIDENT_READBACK_FAILED'};
    const incidentUrl=String(baseUrl).replace(/\/$/,'')+'/rest/v1/brain_failure_registry?select=fingerprint,maturity,evidence,last_seen_at&fingerprint=eq.'+encodeURIComponent(PREDICTIVE_PUBLIC_SOURCE_FINGERPRINT)+'&limit=1';
    try{
      const evidenceResponse=await fetchImpl(incidentUrl,{method:'GET',headers:{apikey:key,authorization:'Bearer '+key,accept:'application/json'},signal:AbortSignal.timeout(5000)});
      if(!evidenceResponse.ok)predictiveRecovery={status:'UNVERIFIED',reason:'INCIDENT_READBACK_HTTP_'+evidenceResponse.status};
      else {
        const rows=await evidenceResponse.json();
        predictiveRecovery=summarizePredictiveSourceRecovery(Array.isArray(rows)&&rows.length===1?rows[0]:null);
      }
    }catch{}
    let websiteRecovery={status:'UNVERIFIED',checkout:'UNVERIFIED',seoDate:'UNVERIFIED',prHandoff:'UNVERIFIED'};
    const siteUrl=String(baseUrl).replace(/\/$/,'')+'/rest/v1/brain_failure_registry?select=fingerprint,maturity,evidence&fingerprint=in.('+Object.values(ORIGINAL_SITE_INCIDENTS).map(encodeURIComponent).join(',')+')&limit=3';
    try{
      const source=await fetchImpl(siteUrl,{method:'GET',headers:{apikey:key,authorization:'Bearer '+key,accept:'application/json'},signal:AbortSignal.timeout(5000)});
      if(source.ok)websiteRecovery=summarizeOriginalSiteRecovery(await source.json());
    }catch{}
    const securityRepairContinuity=includeSecurityRepairContinuity?await loadSecurityRepairContinuity({baseUrl,key,fetchImpl}):null;
    return {...aggregate,predictiveRecovery,websiteRecovery,...(includeSecurityRepairContinuity?{securityRepairContinuity}:{})};
  } catch {
    return {status:'UNAVAILABLE',reason:'FAILURE_COVERAGE_READ_FAILED'};
  }
}
