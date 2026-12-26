import fs from 'node:fs';
import path from 'node:path';

const catalog=JSON.parse(fs.readFileSync('data/ai-model-catalog-v1.json','utf8'));
const now=new Date();
const staleAfter=14;
const providers=[...new Set(catalog.models.map(m=>m.provider))].sort();
const missingSource=catalog.models.filter(m=>!/^https:\/\//.test(String(m.source||''))).map(m=>m.id);
const missingJurisdiction=catalog.models.filter(m=>!m.jurisdiction).map(m=>m.id);
const missingVerifiedAt=catalog.models.filter(m=>!m.verified_at).map(m=>m.id);
const staleModels=catalog.models.filter(m=>{
  if(!m.verified_at)return true;
  const d=new Date(String(m.verified_at).length===10?m.verified_at+'T00:00:00Z':m.verified_at);
  return !Number.isFinite(+d)||((now-d)/86400000)>staleAfter;
}).map(m=>m.id);
// Product decision 2026-10-15: research-only records may be old as long as they
// can never be recommended. A recommendable record must be current on BOTH its
// verification date and its latest supplier check. Old records stay visible.
const tooOld=value=>{
  const d=new Date(String(value||'').length===10?value+'T00:00:00Z':value||NaN);
  const age=(now-d)/86400000;
  return !Number.isFinite(age)||age<0||age>staleAfter;
};
const recommendable=catalog.models.filter(m=>m.auto_recommendation_eligible===true||m.supplier_audit?.automatic_recommendation_eligible===true);
const staleRecommendable=recommendable.filter(m=>tooOld(m.verified_at)||tooOld(m.verification_evidence?.checked_on)).map(m=>m.id);
const staleSupplierCheck=catalog.models.filter(m=>tooOld(m.verification_evidence?.checked_on)).map(m=>m.id);
const missingSupplierCheck=catalog.models.filter(m=>!/^\d{4}-\d{2}-\d{2}$/.test(String(m.verification_evidence?.checked_on||''))).map(m=>m.id);
const unknownEuProcessing=catalog.models.filter(m=>m.eu_processing==null).map(m=>m.id);
const unknownEuStorage=catalog.models.filter(m=>m.eu_storage==null).map(m=>m.id);
const missingLimitations=catalog.models.filter(m=>!Array.isArray(m.limitations)).map(m=>m.id);
const missingGovernance=catalog.models.filter(m=>!m.governance||!Object.prototype.hasOwnProperty.call(m.governance,'storage_residency')||!Object.prototype.hasOwnProperty.call(m.governance,'inference_residency')).map(m=>m.id);
const classCoverage={
  image_generation:catalog.models.some(m=>(m.strengths||[]).join(' ').toLowerCase().includes('image generation')),
  audio:catalog.models.some(m=>(m.modalities||[]).includes('audio')),
  ocr:catalog.models.some(m=>(m.strengths||[]).join(' ').toLowerCase().includes('ocr')),
  embeddings:catalog.models.some(m=>(m.strengths||[]).join(' ').toLowerCase().includes('embedding')),
  moderation:catalog.models.some(m=>(m.strengths||[]).join(' ').toLowerCase().includes('moderation')),
  video:catalog.models.some(m=>(m.modalities||[]).includes('video')),
  self_host:catalog.models.some(m=>m.self_host===true)
};
const report={
  capability:'ai-model-intelligence-advisor-v2',
  checked_at:now.toISOString(),
  verified_at:catalog.verified_at,
  stale_after_days:staleAfter,
  state:(missingSource.length||missingJurisdiction.length||missingVerifiedAt.length||missingSupplierCheck.length||staleRecommendable.length||missingLimitations.length||missingGovernance.length||Object.values(classCoverage).some(v=>!v)||catalog.models.length<100)?'REFRESH_REQUIRED':(staleModels.length||staleSupplierCheck.length)?'RESEARCH_ONLY_STALE':'FRESH',
  model_count:catalog.models.length,
  provider_count:providers.length,
  providers,
  class_coverage:classCoverage,
  official_source_coverage:{missing:missingSource,count:catalog.models.length-missingSource.length,total:catalog.models.length},
  freshness:{missing_verified_at:missingVerifiedAt,stale_models:staleModels,missing_supplier_check:missingSupplierCheck,stale_supplier_check:staleSupplierCheck,recommendable_count:recommendable.length,stale_recommendable:staleRecommendable},
  record_contract:{missing_limitations:missingLimitations,missing_governance:missingGovernance},
  governance_unknowns:{jurisdiction:missingJurisdiction,eu_processing:unknownEuProcessing,eu_storage:unknownEuStorage},
  invariant:'unknown governance values remain unknown and cannot be promoted to guaranteed'
};
fs.mkdirSync(path.join('artifacts','quality'),{recursive:true});
fs.writeFileSync(path.join('artifacts','quality','ai-model-intelligence-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
if(report.state==='RESEARCH_ONLY_STALE'&&staleSupplierCheck.length)console.log(`::warning::${staleSupplierCheck.length} of ${catalog.models.length} model records have no supplier check within ${staleAfter} days. None can be recommended; re-verify them at the supplier.`);
if(report.state==='REFRESH_REQUIRED') process.exitCode=1;
