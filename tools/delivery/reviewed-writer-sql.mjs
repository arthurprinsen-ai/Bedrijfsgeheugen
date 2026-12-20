import {reviewedStatements} from "./reviewed-statements.mjs";
// Exact, static SQL surface for the existing writer. Reviewed prewrite calls
// remain opt-in for a separately authorized consumer, not the v1 entrypoint.
const legacy = [
 'select token, valid_until from writer_control.acquire($1,$2,$3,$4,$5,$6)',
 'select writer_control.verify($1,$2,$3,$4,$5,$6) as verified',
 'select writer_control.release($1,$2,$3) as released',
];
const prewrite = 'select generation,revision,state from delivery_control.prepare_prewrite($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)';
const readback = `select i.repository,i.generation,i.revision,i.holder,i.pr_number,i.head_sha,i.main_sha,i.branch,i.obligation,
 i.commit_sha,i.tree_sha,i.manifest_digest,i.intent_digest,e.evidence_digest,r.state
 from delivery_control.promotion_prewrite_intent i
 join delivery_control.promotion_reservation r on r.repository=i.repository and r.generation=i.generation
 and r.revision=i.revision and r.holder=i.holder and r.pr_number=i.pr_number and r.head_sha=i.head_sha
 and r.main_sha=i.main_sha and r.manifest_digest=i.manifest_digest
 join delivery_control.promotion_reservation_event e on e.repository=i.repository and e.generation=i.generation
 and e.revision=i.revision and e.holder=i.holder and e.pr_number=i.pr_number and e.head_sha=i.head_sha
 and e.main_sha=i.main_sha and e.manifest_digest=i.manifest_digest and e.action='prepare_prewrite' and e.state=r.state
 where i.repository=$1 and i.generation=$2 and r.state='prewrite_pending'`;
const normalize = sql => sql.trim().replace(/\s+/g,' ');
const base = new Map(legacy.map(sql=>[normalize(sql),sql]));
const reviewed = new Map([...reviewedStatements,prewrite,readback,readback+' and r.valid_until>clock_timestamp()'].map(sql=>[normalize(sql),sql]));
// Accept the existing recovery caller's exact comma spelling, mapped to the
// same static statement. No general punctuation normalization or SQL widening.
reviewed.set(normalize(readback.replace('i.obligation,\n i.commit_sha','i.obligation,i.commit_sha')),readback);
export function bindWriterSql(sql,params,{reviewedConsumer=false}={}) {
 if(typeof sql!=='string'||!Array.isArray(params))throw Error('UNAUTHORIZED_SQL');
 const key=normalize(sql), canonical=base.get(key)??(reviewedConsumer===true?reviewed.get(key):undefined);
 if(!canonical)throw Error('UNAUTHORIZED_SQL');
 const seen=new Set(),bound=[];
 const statement=canonical.replace(/\$(\d+)/g,(_,n)=>{
  const index=Number(n)-1;
  if(!Number.isSafeInteger(index)||index<0||index>=params.length||!Object.hasOwn(params,index)||params[index]===undefined)throw Error('INVALID_SQL_PARAMETERS');
  seen.add(index);bound.push(params[index]);return '%s';
 });
 if(seen.size!==params.length)throw Error('INVALID_SQL_PARAMETERS');
 return {sql:statement,params:bound};
}
