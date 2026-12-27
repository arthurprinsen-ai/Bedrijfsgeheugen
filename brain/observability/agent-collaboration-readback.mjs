// Agent handoffs for the existing Powerhouse Control Center: read-only, admin-only by its
// Netlify caller. Reads the latest result of the existing handoff watch instead of the
// status view, because that view aggregates the full health log on every poll.
export const AGENT_COLLABORATION_CONTRACT='agent-collaboration-readback-v1';
const SOURCE='public.bg_gezondheid/powerhouse-handoff-watch-v1';
const MAX_AGE_MS=3*60*60*1000;
const MAX_HANDOFFS=60;
const HANDOFF=/^([a-z][a-z0-9_]{1,40})>([a-z][a-z0-9_]{1,40})(?::([A-Z_]{3,20}))?$/;
const IDLE_STATES=new Set(['STALE','EMPTY','UNDATED','UNMEASURED']);

// Causes measured on 27 December 2026 (.agents/skills/powerhouse-agent-team/SKILL.md).
// A cause only applies in the state it was measured in; anything else stays unknown.
const CAUSES=Object.freeze({
 'revenue>cfo:EMPTY':'WAIT_FIRST_CUSTOMER','cfo>revenue:EMPTY':'WAIT_FIRST_CUSTOMER',
 'customer>sales:EMPTY':'WAIT_FIRST_CUSTOMER',
 'cro>data_science_ml:STALE':'WAIT_ENOUGH_VISITORS','cro>content:STALE':'WAIT_ENOUGH_VISITORS',
 'cro>engineering:STALE':'WAIT_ENOUGH_VISITORS',
 'innovation>engineering:STALE':'MEASURE_EXISTING_CANDIDATES'
});
const unavailable=reason=>Object.freeze({contract:AGENT_COLLABORATION_CONTRACT,status:'UNVERIFIED',
 reason,source:SOURCE,measuredAt:null,counts:null,idle:[],stopped:[]});

export function projectAgentCollaboration(rows,{observedAt=new Date().toISOString()}={}){
 const row=Array.isArray(rows)&&rows.length===1?rows[0]:null;
 if(!row)return unavailable('HANDOFF_WATCH_NOT_FOUND');
 const now=Date.parse(observedAt),measured=Date.parse(row.gemeten_op||'');
 if(!Number.isFinite(now)||!Number.isFinite(measured)||measured>now+60000||now-measured>MAX_AGE_MS)
  return unavailable('HANDOFF_WATCH_NOT_FRESH');
 const lists=['producing','idle','stopped'].map(key=>row.gegevens?.[key]);
 if(!lists.every(Array.isArray))return unavailable('HANDOFF_WATCH_SHAPE_INVALID');
 const total=lists.reduce((sum,list)=>sum+list.length,0);
 if(!total||total>MAX_HANDOFFS)return unavailable('HANDOFF_WATCH_SHAPE_INVALID');
 const parsed=lists.map(list=>list.map(value=>HANDOFF.exec(String(value))));
 if(parsed.flat().some(match=>!match)||parsed[1].some(match=>!IDLE_STATES.has(match[3])))
  return unavailable('HANDOFF_WATCH_SHAPE_INVALID');
 const [producing,idle,stopped]=parsed;
 return Object.freeze({contract:AGENT_COLLABORATION_CONTRACT,status:'READBACK_COMPLETE',reason:null,
  source:SOURCE,measuredAt:new Date(measured).toISOString(),
  counts:Object.freeze({total,producing:producing.length,idle:idle.length,stopped:stopped.length}),
  idle:idle.map(([,from,to,state])=>Object.freeze({from,to,state,
   cause:CAUSES[`${from}>${to}:${state}`]||'CAUSE_NOT_ESTABLISHED'})),
  stopped:stopped.map(([,from,to])=>Object.freeze({from,to}))});
}

export async function loadAgentCollaboration({baseUrl='',key='',fetchImpl=globalThis.fetch,now=()=>new Date().toISOString()}={}){
 if(!/^https:\/\//.test(baseUrl)||!key)return unavailable('HANDOFF_WATCH_NOT_CONFIGURED');
 try{
  const url=new URL('/rest/v1/bg_gezondheid',baseUrl);
  url.searchParams.set('select','gemeten_op,gegevens');
  url.searchParams.set('onderdeel','eq.powerhouse-handoff-watch-v1');
  url.searchParams.set('order','gemeten_op.desc');
  url.searchParams.set('limit','1');
  const response=await fetchImpl(url.toString(),{method:'GET',
   headers:{apikey:key,authorization:`Bearer ${key}`,accept:'application/json'},
   signal:AbortSignal.timeout(5000)});
  if(!response?.ok)return unavailable('HANDOFF_WATCH_PROVIDER_'+(Number(response?.status)||'UNKNOWN'));
  return projectAgentCollaboration(await response.json().catch(()=>null),{observedAt:now()});
 }catch{return unavailable('HANDOFF_WATCH_READBACK_FAILED');}
}
