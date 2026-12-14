import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bindWriterSql} from '../tools/delivery/reviewed-writer-sql.mjs';
import {createHash} from 'node:crypto';
import {recoverReviewedPrewrite} from '../tools/delivery/reviewed-cas.mjs';
const acquire='select token, valid_until from writer_control.acquire($1,$2,$3,$4,$5,$6)';
const prepare='select generation,revision,state from delivery_control.prepare_prewrite($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)';
const params=Array.from({length:13},(_,i)=>'parameter-'+(i+1));
test('legacy exact lease statements retain parameter binding',()=>{
 assert.deepEqual(bindWriterSql(acquire,params.slice(0,6)),{sql:'select token, valid_until from writer_control.acquire(%s,%s,%s,%s,%s,%s)',params:params.slice(0,6)});
 assert.equal(bindWriterSql('select writer_control.release($1,$2,$3) as released',params.slice(0,3)).params.length,3);
});
test('reviewed durable prewrite is denied by default',()=>{
 assert.throws(()=>bindWriterSql(prepare,params),/UNAUTHORIZED_SQL/);
 assert.throws(()=>bindWriterSql(prepare,params,{reviewedConsumer:'true'}),/UNAUTHORIZED_SQL/);
});
test('all thirteen reviewed prewrite parameters bind in order, never as %s0',()=>{
 const result=bindWriterSql(prepare,params,{reviewedConsumer:true});
 assert.equal(result.sql,'select generation,revision,state from delivery_control.prepare_prewrite('+Array(13).fill('%s').join(',')+')');
 assert.deepEqual(result.params,params);
});
test('unknown statements, stacked statements and parameter drift fail closed',()=>{
 for(const sql of ['select 1',prepare+'; select 1',prepare.replace('$13','$14'),prepare.replace('prepare_prewrite','reserve_promotion')])assert.throws(()=>bindWriterSql(sql,params,{reviewedConsumer:true}),/UNAUTHORIZED_SQL/);
 for(const p of [params.slice(0,12),[...params,'extra'],[...params.slice(0,12),undefined]])assert.throws(()=>bindWriterSql(prepare,p,{reviewedConsumer:true}),/INVALID_SQL_PARAMETERS/);
});
test('untrusted parameter text stays data and cannot change the statement',()=>{
 const p=[...params];p[0]="x'; drop table delivery_control.promotion_reservation;--";
 const result=bindWriterSql(prepare,p,{reviewedConsumer:true});
 assert.ok(!result.sql.includes('drop table'));assert.equal(result.params[0],p[0]);
});
const readback=`select i.repository,i.generation,i.revision,i.holder,i.pr_number,i.head_sha,i.main_sha,i.branch,i.obligation,
 i.commit_sha,i.tree_sha,i.manifest_digest,i.intent_digest,e.evidence_digest,r.state
 from delivery_control.promotion_prewrite_intent i
 join delivery_control.promotion_reservation r on r.repository=i.repository and r.generation=i.generation
 and r.revision=i.revision and r.holder=i.holder and r.pr_number=i.pr_number and r.head_sha=i.head_sha
 and r.main_sha=i.main_sha and r.manifest_digest=i.manifest_digest
 join delivery_control.promotion_reservation_event e on e.repository=i.repository and e.generation=i.generation
 and e.revision=i.revision and e.holder=i.holder and e.pr_number=i.pr_number and e.head_sha=i.head_sha
 and e.main_sha=i.main_sha and e.manifest_digest=i.manifest_digest and e.action='prepare_prewrite' and e.state=r.state
 where i.repository=$1 and i.generation=$2 and r.state='prewrite_pending'`;
test('only the exact live and recovery readback queries are accepted',()=>{
 for(const sql of [readback,readback+' and r.valid_until>clock_timestamp()']){
  const result=bindWriterSql(sql,['arthurprinsen-ai/Bedrijfsgeheugen',3],{reviewedConsumer:true});
  assert.equal((result.sql.match(/%s/g)||[]).length,2);
  assert.deepEqual(result.params,['arthurprinsen-ai/Bedrijfsgeheugen',3]);
  assert.throws(()=>bindWriterSql(sql,['arthurprinsen-ai/Bedrijfsgeheugen',3]),/UNAUTHORIZED_SQL/);
 }
 assert.throws(()=>bindWriterSql(readback.replace("r.state='prewrite_pending'","r.state='reserved'"),['repo',3],{reviewedConsumer:true}),/UNAUTHORIZED_SQL/);
});

test('actual pending-intent recovery reaches independent readback through the reviewed SQL binder',async()=>{
 const fields={
  repository:'arthurprinsen-ai/Bedrijfsgeheugen',state:'prewrite_pending',prNumber:123,
  head:'a'.repeat(40),main:'b'.repeat(40),branch:'fix/original',obligation:'original',
  holder:'github-actions:12:1',manifestSha256:'c'.repeat(64),generation:3,revision:2,
  commit:'d'.repeat(40),tree:'e'.repeat(40)
 };
 const intent={...fields,intentDigest:createHash('sha256').update(JSON.stringify(fields)).digest('hex')};
 const row={repository:intent.repository,generation:intent.generation,revision:intent.revision,
  holder:intent.holder,pr_number:intent.prNumber,head_sha:intent.head,main_sha:intent.main,
  branch:intent.branch,obligation:intent.obligation,commit_sha:intent.commit,tree_sha:intent.tree,
  manifest_digest:intent.manifestSha256,intent_digest:intent.intentDigest,evidence_digest:intent.intentDigest,
  state:intent.state};
 let queries=0,providerReads=0;
 const github={
  readReviewedPR:async()=>{providerReads++;return {open:true,number:intent.prNumber,branch:intent.branch,obligation:intent.obligation,headSha:intent.head,baseSha:intent.main}},
  readHead:async branch=>{providerReads++;return branch==='main'?intent.main:intent.head},
  readCommit:async()=>assert.fail('unchanged ref must not request commit')
 };
 const authorizedPgQuery=async(sql,params)=>{
  queries++;
  assert.throws(()=>bindWriterSql(sql,params),/UNAUTHORIZED_SQL/);
  const bound=bindWriterSql(sql,params,{reviewedConsumer:true});
  assert.equal((bound.sql.match(/%s/g)||[]).length,2);
  assert.deepEqual(bound.params,[intent.repository,intent.generation]);
  assert.match(bound.sql,/r\.state='prewrite_pending'/);
  return [row];
 };
 const result=await recoverReviewedPrewrite({intent,authorizedPgQuery,github});
 assert.equal(result.state,'RECOVERY_READBACK_OWNER_REVIEW');
 assert.equal(result.providerState,'UNCHANGED_HEAD_UNRESOLVED');
 assert.equal(queries,2);
 assert.ok(providerReads>0);
 assert.equal(result.mutationAuthority,false);
 assert.equal(result.releaseAuthorized,false);
 assert.equal(result.retryAuthorized,false);
 assert.equal(result.mergeAuthorized,false);
});
