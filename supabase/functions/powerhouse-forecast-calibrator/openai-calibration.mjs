const text=(value,max=650)=>String(value??'').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[REDACTED_EMAIL]').replace(/(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,}\d{3,}/g,'[REDACTED_PHONE]').slice(0,max);
// The seconds and microseconds of a timestamp look like a phone number to the contact filter,
// which made the forecast window unreadable. Only a complete, valid UTC time skips that filter.
const timestamp=value=>/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00(?::00)?)$/.test(value)
  &&Number.isFinite(Date.parse(value.replace(' ','T').replace(/\+00$/,'Z')))?new Date(value.replace(' ','T').replace(/\+00$/,'Z')).toISOString():null;
const pick=(value,keys)=>Object.fromEntries(keys.filter(k=>['string','number'].includes(typeof value?.[k])).map(k=>[k,typeof value[k]==='string'?timestamp(value[k])??text(value[k]):value[k]]));
function sources({external_signals=[],search_signals=[]}) {
  const seen=new Set(), mapping=new Map();
  const refs=(rows,fields,kind)=>rows.slice(0,20).flatMap((row,index)=>{
    if(typeof row.ref!=='string'||!(/^(https?:\/\/|keyword:)/.test(row.ref))||seen.has(row.ref))return [];
    seen.add(row.ref);const ref=`${kind}:${index}`;mapping.set(ref,row.ref);
    return [{...pick(row,fields),ref}];
  });
  const external=refs(external_signals,['topic','title','summary','published_at','confidence'],'news');
  const search=refs(search_signals,['keyword','volume','competition','opportunity','position','measured_at'],'search');
  return {external,search,mapping};
}
// A forecast can only be proven by news on its own topic, published after it was made and
// before its horizon closed. Selecting a global top list first starves almost every topic.
export function selectHorizonSignals(rows,forecast) {
  const topic=String(forecast?.topic_key||'').toLowerCase(), first=topic.split(' ')[0];
  const start=Date.parse(forecast?.created_at), day=forecast?.horizon_end||forecast?.expected_by||'';
  const end=/^\d{4}-\d{2}-\d{2}$/.test(day)?Date.parse(day)+86400000-1:Date.parse(day);
  if(!first||!Number.isFinite(start)||!Number.isFinite(end))return [];
  return (rows||[]).filter(row=>{
    const at=Date.parse(row?.gepubliceerd_op);
    return Number.isFinite(at)&&at>=start&&at<=end
      &&(String(row.onderwerp||'').toLowerCase()===topic||String(row.titel||'').toLowerCase().split(/[^\p{L}\p{N}]+/u).includes(first));
  }).sort((a,b)=>Number(String(b.onderwerp||'').toLowerCase()===topic)-Number(String(a.onderwerp||'').toLowerCase()===topic)
    ||Number(b.vertrouwen||0)-Number(a.vertrouwen||0));
}
// canCommitCalibration needs two distinct references, so fewer can never be committed.
export function hasEnoughCalibrationEvidence(payload) {
  return new Set([...payload.external_signals,...payload.search_signals].map(s=>s.ref)).size>=2;
}
export function publicCalibrationPayload(context) {
  const {forecast}=context;
  if(!['segment','market','technology','regulation','behavior'].includes(forecast?.scope))throw new Error('CALIBRATION_PUBLIC_MARKET_SCOPE_REQUIRED');
  const {external,search}=sources(context);
  return {forecast:pick(forecast,['scope','scope_key','topic_key','predicted_event','predicted_problem','predicted_question','predicted_search_intent','probability','created_at','horizon_start','horizon_end','expected_by']),
    external_signals:external,search_signals:search};
}
export function resolveCalibrationReferences(refs,context) {
  const {mapping}=sources(context);
  if(refs.some(ref=>!mapping.has(ref)))throw new Error('CALIBRATION_UNKNOWN_REFERENCE');
  return refs.map(ref=>mapping.get(ref));
}
// Names the first rule that stops a verdict. Without it a proven forecast that fails a
// source or date rule looks identical to a forecast the model itself found unproven.
export function calibrationRejection(verdict,payload) {
  // Public observations cannot prove an event never happened. Missed requires an
  // independently verified negative-evidence process; keep it unresolved here.
  if(verdict?.outcome==='uncertain')return 'MODEL_UNCERTAIN';
  if(verdict?.outcome==='missed')return 'MODEL_MISSED_UNPROVEN';
  if(verdict?.outcome!=='materialized')return 'OUTCOME_INVALID';
  if(!Number.isFinite(verdict.confidence)||verdict.confidence<0.6||verdict.confidence>1)return 'CONFIDENCE_TOO_LOW';
  const refs=verdict.evidence_refs;
  const allowed=new Set([...payload.external_signals,...payload.search_signals].map(s=>s.ref));
  if(!Array.isArray(refs)||new Set(refs).size<2)return 'TOO_FEW_REFERENCES';
  if(refs.some(ref=>!allowed.has(ref)))return 'UNKNOWN_REFERENCE';
  // The database writes UTC as +00:00 and the model copies that. It is the same instant as Z.
  if(typeof verdict.actual_event_at!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00))?$/.test(verdict.actual_event_at))return 'EVENT_DATE_FORMAT';
  const event=Date.parse(verdict.actual_event_at),start=Date.parse(payload.forecast.created_at);
  const horizon=Date.parse(payload.forecast.horizon_end||payload.forecast.expected_by);
  const end=/^\d{4}-\d{2}-\d{2}$/.test(payload.forecast.horizon_end||payload.forecast.expected_by||'')?horizon+86400000-1:horizon;
  if(!Number.isFinite(event)||new Date(event).toISOString().slice(0,10)!==verdict.actual_event_at.slice(0,10))return 'EVENT_DATE_INVALID';
  if(!Number.isFinite(start)||!Number.isFinite(end))return 'FORECAST_WINDOW_INVALID';
  if(event<start)return 'EVENT_BEFORE_FORECAST';
  if(event>end||event>Date.now())return 'EVENT_AFTER_HORIZON';
  return null;
}
export function canCommitCalibration(verdict,payload) {
  return calibrationRejection(verdict,payload)===null;
}
