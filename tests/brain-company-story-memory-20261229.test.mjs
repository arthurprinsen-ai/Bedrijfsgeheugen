import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toldLedgerTopics as told} from '../supabase/functions/_shared/company-ledger-story-rotation.mjs';

test('a refused draft is remembered for the rest of the day, also after a second refusal',()=>{
 const first=told({refusedToday:true,todayEvidence:{company_ledger_topic:'kennisoverdracht'}});
 assert.deepEqual(first.refused,['kennisoverdracht']);
 const second=told({refusedToday:true,todayEvidence:{company_ledger_topic:'debiteuren',refused_ledger_topics:first.refused}});
 assert.deepEqual(second.refused,['kennisoverdracht','debiteuren']);
});
test('without a refusal the topic of today stays available; posted topics are known',()=>{
 assert.deepEqual(told({todayEvidence:{company_ledger_topic:'debiteuren'},publishedEvidence:[{company_ledger_topic:'kennisoverdracht'},{},null]}),
  {refused:[],posted:['kennisoverdracht']});
 assert.deepEqual(told(),{refused:[],posted:[]});
});
test('the writer drops refused topics from its list and stores the chosen topic',()=>{
 const source=readFileSync('supabase/functions/powerhouse-content-orchestrator/index.ts','utf8');
 assert.match(source,/\.filter\(\(x:any\)=>!told\.refused\.includes\(x\.topic_key\)\);/);
 assert.match(source,/return told\.posted\.includes\(t\)\|\|/);
 assert.match(source,/company_ledger_topic:companyLedgerAnchor\?\.topic_key\|\|null,refused_ledger_topics:refusedLedgerTopics/);
});
