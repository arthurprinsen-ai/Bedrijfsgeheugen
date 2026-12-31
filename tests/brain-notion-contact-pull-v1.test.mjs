import test from 'node:test';
import assert from 'node:assert/strict';
import { CORE_ID } from '../supabase/functions/bg-notion-sync/notion-contact-projection.mjs';
import { projectedBatch, pullNotionContacts } from '../supabase/functions/bg-notion-sync/notion-contact-pull.mjs';

const makePage = (id, profile) => ({object:'page',id,last_edited_time:'2026-10-08T12:00:00Z',parent:{type:'data_source_id',data_source_id:CORE_ID},properties:{LinkedIn:{type:'url',url:profile},Contactbeleid:{type:'select',select:{name:'Niet benaderen'}},Kanaal:{type:'select',select:{name:'LinkedIn DM'}},'Tekst goedgekeurd':{type:'checkbox',checkbox:false}}});

test('invalid and duplicate contacts are not treated as send-ready',()=>{
 const x=projectedBatch([makePage('one','https://linkedin.com/in/test-person'),makePage('two','https://linkedin.com/in/test-person/'),makePage('three','https://example.net/in/a')]);
 assert.equal(x.items.length,1);
 assert.equal(x.rejected,1);
 assert.equal(x.items[0].metadata.can_send,false);
});
test('broken cursor must fail rather than incorrectly succeed',async()=>{
 const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})})})};
 await assert.rejects(()=>pullNotionContacts(db,'token',async()=>({results:[],has_more:true,next_cursor:null}),{pages:1}),/CURSOR_INVALID/);
});
test('missing persistent state must prevent an unbounded replay',async()=>{
 const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:{message:'missing'}})})})})};
 await assert.rejects(()=>pullNotionContacts(db,'token',async()=>{throw Error('never called')}),/CURSOR_READ_FAILED/);
});

const invalidCursor = new Error('NOTION_400: The start_cursor provided is invalid. Restart the query without a start_cursor.');
function fakeCheckpoint(saved = { next_cursor: 'stale-cursor', pages_processed: 4151, contacts_updated: 8769, cycle_completed_at: '2026-12-30T12:00:00Z' }) {
 const writes = [];
 const db = { from(table) {
  assert.equal(table, 'bg_notion_contact_pull_state');
  return { select: () => ({ eq: () => ({ maybeSingle: async () => ({data:saved,error:null}) }) }),
   upsert: async (record) => {writes.push(record); return {error:null};} };
 } };
 return {db,writes};
}
const emptyPage = (next = null) => ({results:[],has_more:next!==null,next_cursor:next});

test('provider-rejected saved cursor restarts once without cursor, then checkpoints only real successful pages', async () => {
 const {db,writes}=fakeCheckpoint(); const inputs=[];
 const result=await pullNotionContacts(db,'unused',async (_token,_path,opts)=>{
  const input=JSON.parse(opts.body); inputs.push(input);
  assert.equal(writes.length,0);
  if(inputs.length===1) throw invalidCursor;
  return emptyPage('new-provider-cursor');
 },{pages:1});
 assert.equal(inputs.length,2);
 assert.equal(inputs[0].start_cursor,'stale-cursor');
 assert.equal(Object.hasOwn(inputs[1],'start_cursor'),false);
 assert.deepEqual(inputs[0].sorts,inputs[1].sorts);
 assert.equal(writes.length,1);
 assert.equal(writes[0].next_cursor,'new-provider-cursor');
 assert.equal(writes[0].pages_processed,4152);
 assert.equal(writes[0].contacts_updated,8769);
 assert.equal(writes[0].cycle_completed_at,'2026-12-30T12:00:00Z');
 assert.equal(result.cursor_restarted,true);
 assert.equal(result.pages,1);
 assert.equal(result.did_send_messages,false);
});
test('other Notion failures retain the previous checkpoint and are not retried',async()=>{
 for(const error of ['NOTION_ACCESS: restricted','NOTION_400: other invalid property','NOTION_429: rate limit','NOTION_500: provider unavailable']){
  const {db,writes}=fakeCheckpoint(); let calls=0;
  await assert.rejects(()=>pullNotionContacts(db,'unused',async()=>{calls++; throw Error(error);},{pages:1}),e=>e.message===error);
  assert.equal(calls,1); assert.equal(writes.length,0);
 }
});
test('a rejected cursor with no supplied cursor fails closed; no restart and no checkpoint write',async()=>{
 const {db,writes}=fakeCheckpoint({next_cursor:null}); let calls=0;
 await assert.rejects(()=>pullNotionContacts(db,'unused',async()=>{calls++; throw invalidCursor;},{pages:1}),/start_cursor provided is invalid/);
 assert.equal(calls,1); assert.equal(writes.length,0);
});
test('only one cursor restart per run; a subsequent rejected cursor remains a failure',async()=>{
 const {db,writes}=fakeCheckpoint(); const inputs=[];
 await assert.rejects(()=>pullNotionContacts(db,'unused',async(_token,_path,opts)=>{
  inputs.push(JSON.parse(opts.body));
  if(inputs.length===1||inputs.length===3)throw invalidCursor;
  return emptyPage('new-provider-cursor');
 },{pages:3}),/start_cursor provided is invalid/);
 assert.equal(inputs.length,3); assert.equal(writes.length,1);
 assert.equal(writes[0].next_cursor,'new-provider-cursor');
});
test('failed restart has no successful checkpoint or claim',async()=>{
 const {db,writes}=fakeCheckpoint(); let calls=0;
 await assert.rejects(()=>pullNotionContacts(db,'unused',async()=>{calls++; if(calls===1) throw invalidCursor; throw Error('NOTION_ACCESS: restricted');},{pages:1}),/NOTION_ACCESS/);
 assert.equal(calls,2); assert.equal(writes.length,0);
});
test('restart preserves idempotent projection and cannot overwrite newer existing CRM context',async()=>{
 const {db:stateDb,writes}=fakeCheckpoint(); const inputs=[];
 const existing = {sleutel:'test-only',linkedin_url:'https://www.linkedin.com/in/test-person',extra:{notion_contact_context:{page_id:'same',modified_at:'2026-10-09T12:00:00Z',can_send:false},other:'preserve'},bijgewerkt_op:'2026-10-09T12:00:00Z'};
 let updates=0;
 const db={from(table){if(table==='bg_notion_contact_pull_state')return stateDb.from(table);assert.equal(table,'bg_connecties');return {select:()=>({in:async()=>({data:[existing],error:null})}),update:()=>{updates++;throw new Error('must not update older CRM data');}};}};
 const result=await pullNotionContacts(db,'unused',async(_token,_path,opts)=>{
  inputs.push(JSON.parse(opts.body));
  if(inputs.length===1)throw invalidCursor;
  return {results:[makePage('same','https://linkedin.com/in/test-person')],has_more:false,next_cursor:null};
 },{pages:1});
 assert.equal(result.scanned,1); assert.equal(result.matched,1); assert.equal(result.updated,0);
 assert.equal(result.did_send_messages,false); assert.equal(updates,0);
 assert.equal(writes.length,1); assert.equal(writes[0].next_cursor,null);
 assert.equal(writes[0].contacts_updated,8769);
 assert.ok(writes[0].cycle_completed_at);
});
test('restart adds at most one provider query to the original three-page bound',async()=>{
 const {db,writes}=fakeCheckpoint(); let calls=0;
 const result=await pullNotionContacts(db,'unused',async()=>{calls++;if(calls===1)throw invalidCursor;return emptyPage('cursor-'+calls);},{pages:100});
 assert.equal(calls,4); assert.equal(result.pages,3); assert.equal(writes.length,3);
 assert.equal(writes[2].pages_processed,4154);assert.equal(result.cursor_restarted,true);
});
