// One strictly scoped, readback-verified projection; no scheduler, registry, approval or tenant data.
import { HANDBOOK_SOURCE } from './notion-agent-handbook-source.generated.mjs';

export const HANDBOOK_MARKER='[BG_AGENT_HANDBOOK_PROJECTION_V1]';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const healthStates=new Set(['ok','waarschuwing','fout','onbekend']);
const loopStates=new Set(['GREEN','AMBER','RED','UNKNOWN']);
const toEpoch=(value)=>typeof value==='string'?Date.parse(value):NaN;
const integer=(n,max=1000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const exactText=(block)=>(block?.paragraph?.rich_text??[]).map(r=>r?.plain_text??r?.text?.content??'').join('');
const assert=(condition,code)=>{if(!condition)throw new Error(code);};
function keyed(rows,key){
 assert(Array.isArray(rows),'HANDBOOK_SOURCE_ROWS_INVALID');
 const result=new Map();
 for(const row of rows){const id=row?.[key];assert(typeof id==='string'&&id&&!result.has(id),'HANDBOOK_SOURCE_DUPLICATE_OR_MISSING_ID');result.set(id,row);}
 return result;
}
const formatTime=(v)=>new Date(v).toISOString();
function checkBlock(block,blockId,pageId){
 assert(block?.object==='block'&&block.id===blockId&&block.type==='paragraph'&&block.archived!==true&&block.in_trash!==true,'HANDBOOK_TARGET_INVALID');
 assert(block.parent?.type==='page_id'&&block.parent.page_id===pageId,'HANDBOOK_TARGET_OUTSIDE_APPROVED_PAGE');
 const text=exactText(block);
 assert(text===HANDBOOK_MARKER||text.startsWith(HANDBOOK_MARKER+'\n'),'HANDBOOK_TARGET_MARKER_MISSING');
 return text;
}
function richText(lines){
 const output=lines.map((content,i)=>({type:'text',text:{content:(i?'\n':'')+content}}));
 assert(output.length<=100&&output.every(x=>x.text.content.length<=1900),'HANDBOOK_PAYLOAD_LIMIT');
 assert(output.map(x=>x.text.content).join('').length<=28000,'HANDBOOK_PAYLOAD_LIMIT');
 return output;
}
export function buildHandbookProjection({objectives,health,loops,runtime,now=Date.now(),source=HANDBOOK_SOURCE}){
 assert(Number.isFinite(now),'HANDBOOK_CLOCK_INVALID');
 assert(source?.roles?.length===13&&source?.concepts?.length===9,'HANDBOOK_SOURCE_CONTRACT_INVALID');
 const roleIds=source.roles.map(x=>x.agent_id);
 const objectiveBy=keyed(objectives,'agent_id'),healthBy=keyed(health,'agent_id'),loopBy=keyed(loops,'loop_key');
 assert(objectiveBy.size===roleIds.length&&healthBy.size===roleIds.length&&roleIds.every(id=>objectiveBy.has(id)&&healthBy.has(id)),'HANDBOOK_AGENT_REGISTRY_PARITY_FAILED');
 const observed=toEpoch(runtime?.observed_at);
 assert(Number.isFinite(observed)&&observed<=now+60000&&now-observed<=15*60*1000,'HANDBOOK_RUNTIME_STALE_OR_INVALID');
 assert(['total_layers','wired_layers','required_jobs','active_jobs','current_runtime_errors'].every(k=>integer(runtime?.[k])),'HANDBOOK_RUNTIME_COUNTS_INVALID');
 assert(runtime.wired_layers<=runtime.total_layers&&runtime.active_jobs<=runtime.required_jobs,'HANDBOOK_RUNTIME_COUNTS_INVALID');
 assert(loopBy.size>0&&loopBy.size<=40,'HANDBOOK_LOOP_SOURCE_INVALID');
 const totals={GREEN:0,AMBER:0,RED:0,UNKNOWN:0};
 for(const row of loopBy.values()){assert(loopStates.has(row.status),'HANDBOOK_LOOP_STATE_INVALID');const checked=toEpoch(row.checked_at);assert(Number.isFinite(checked)&&checked<=now+60000,'HANDBOOK_LOOP_TIME_INVALID');totals[row.status]++;}
 const lines=[HANDBOOK_MARKER,'Automatisch afgeleid — versie '+source.source_commit,
   'Bronobservatie UTC: '+formatTime(observed),
   'Deze sectie is uitsluitend een leesprojectie van de bestaande agentidentiteiten, doelen en runtimebeweging. Actief is geen bewijs van effect of leren.',
   'Bron: '+source.sources[0].url+' | Git blob '+source.sources[0].blob_sha,
   'Agentpaspoorten: '+source.sources[1].url+' | Git blob '+source.sources[1].blob_sha,
   'Productie: '+runtime.wired_layers+'/'+runtime.total_layers+' lagen; '+runtime.active_jobs+'/'+runtime.required_jobs+' jobs; '+runtime.current_runtime_errors+' runtimefouten.',
   'Cycli (laatste bronstatus): '+totals.GREEN+' groen, '+totals.AMBER+' oranje, '+totals.RED+' rood, '+totals.UNKNOWN+' onbekend.',
   '9 architectuurconcepten — canonieke definities, geen nieuwe bevoegdheden'];
 for(const c of source.concepts)lines.push(c.name+' — '+c.anchor+' | Acceptatie: '+c.acceptance+' | Eigenaar: '+c.owner);
 lines.push('13 functionele AI-medewerkers — doelen en technische status');
 for(const role of source.roles){
    const o=objectiveBy.get(role.agent_id),h=healthBy.get(role.agent_id);
    assert(typeof o.primary_metric==='string'&&/^[a-z0-9_]{1,120}$/.test(o.primary_metric)&&['max','min'].includes(o.direction),'HANDBOOK_OBJECTIVE_INVALID');
    assert(healthStates.has(h.agent_health),'HANDBOOK_AGENT_HEALTH_INVALID');
    const signal=toEpoch(h.last_signal_at);
    assert(h.last_signal_at===null||Number.isFinite(signal)&&signal<=now+60000,'HANDBOOK_AGENT_SIGNAL_INVALID');
    const current=Number.isFinite(signal)&&now-signal<=24*3600000;
    lines.push(role.label+' ('+role.agent_id+') — '+role.responsibility+' | Mogelijke bronnen: '+role.possible_sources+' | Doelmetric: '+o.primary_metric+' ('+o.direction+') | Technisch: '+(current?h.agent_health:'ONBEKEND / VEROUDERD')+' | Laatste signaal: '+(Number.isFinite(signal)?formatTime(signal):'ONBEKEND')+' | Onafhankelijke evaluatie, toegepaste leerregel en gerealiseerde waarde: NIET BEWEZEN via deze projectie.');
 }
 lines.push('Bewijsgrens: geen learning zonder bewijs; geen wijziging zonder onafhankelijke evaluatie; geen deployment zonder regressiebewijs. Geen klantgegevens, credentials, individuele kwetsbaarheidsgegevens of fictieve waarde.');
 return {agent_count:roleIds.length,concept_count:source.concepts.length,source_commit:source.source_commit,observed_at:formatTime(observed),totals,rich_text:richText(lines),text:lines.join('\n')};
}
async function selectRows(db,relation,columns){
 const {data,error}=await db.from(relation).select(columns);
 assert(!error&&Array.isArray(data),'HANDBOOK_SOURCE_READ_FAILED:'+relation);
 return data;
}
export async function syncAgentHandbook(db,token,notion,{blockId,pageId,now=Date.now()}={}){
 assert(typeof blockId==='string'&&UUID.test(blockId),'HANDBOOK_TARGET_BLOCK_NOT_CONFIGURED');
 assert(typeof pageId==='string'&&UUID.test(pageId)&&pageId!==blockId,'HANDBOOK_TARGET_PAGE_NOT_CONFIGURED');
 const path='/blocks/'+blockId;
 const before=await notion(token,path);
 const prior=checkBlock(before,blockId,pageId);
 const [objectives,health,loops,runtimeRows]=await Promise.all([
   selectRows(db,'powerhouse_agent_objective_registry_v1','agent_id,primary_metric,direction'),
   selectRows(db,'powerhouse_agent_team_health_v1','agent_id,agent_health,last_signal_at'),
   selectRows(db,'powerhouse_loop_assurance_state_v1','loop_key,status,checked_at'),
   selectRows(db,'powerhouse_one_brain_runtime_health_v1','observed_at,total_layers,wired_layers,required_jobs,active_jobs,current_runtime_errors')
 ]);
 assert(runtimeRows.length===1,'HANDBOOK_RUNTIME_CARDINALITY');
 const projected=buildHandbookProjection({objectives,health,loops,runtime:runtimeRows[0],now});
 const previousTime=prior.match(/^Bronobservatie UTC: (.+)$/m);
 if(previousTime)assert(toEpoch(previousTime[1])<=toEpoch(projected.observed_at),'HANDBOOK_STALE_WRITE_REJECTED');
 let updated=false;
 if(prior!==projected.text){
   await notion(token,path,{method:'PATCH',body:JSON.stringify({paragraph:{rich_text:projected.rich_text}})});
   updated=true;
 }
 // Fresh provider GET, not the mutation response, constitutes functional readback.
 const readback=checkBlock(await notion(token,path),blockId,pageId);
 assert(readback===projected.text,'HANDBOOK_EXACT_READBACK_MISMATCH');
 return {ok:true,updated,agent_count:projected.agent_count,concept_count:projected.concept_count,source_commit:projected.source_commit,observed_at:projected.observed_at,exact_provider_readback:true,independent_agent_learning_proven:false};
}
