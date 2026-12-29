import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const sql=readFileSync(new URL('../supabase/migrations/20261229213000_rebuild_completeness_v1.sql',import.meta.url),'utf8');
const inventory={
 "tables": [
  "cms_content_items",
  "cms_content_revisions",
  "powerhouse_execution_policies",
  "powerhouse_revenue_event_types_v1",
  "powerhouse_sales_playbook_v1"
 ],
 "functions": [
  "public.powerhouse_commercial_execution_policy_v1",
  "public.powerhouse_linkedin_dm_capability_v1",
  "public.powerhouse_apply_message_plan_v1",
  "public.powerhouse_sales_message_execution_guard_v1",
  "public.powerhouse_sales_message_plan_after_insert_v1",
  "public.powerhouse_sales_outcome_message_lineage_v1",
  "public.powerhouse_sales_outcome_message_learning_v1",
  "public.powerhouse_action_provenance_v1",
  "public.powerhouse_identity_to_nba_assurance_v1",
  "public.powerhouse_sales_machine_architecture_assurance_v1",
  "public.powerhouse_refresh_sales_play_learnings_v1",
  "public.powerhouse_outbound_copy_gate_assurance_v1",
  "public.powerhouse_sales_play_learning_v1",
  "public.powerhouse_ensure_personal_source_rotation_v1",
  "private.ai_model_supplier_receipts_keep_in_sync_20261014"
 ],
 "views": [
  "powerhouse_revenue_event_spine_v1",
  "powerhouse_prospect_intent_score_v1",
  "powerhouse_next_best_action_contract_v1",
  "powerhouse_human_sales_message_health_v1",
  "powerhouse_sales_method_performance_v1",
  "powerhouse_message_strategy_performance_v2",
  "powerhouse_sales_technique_performance_v1",
  "powerhouse_persuasion_sales_performance_v1",
  "powerhouse_human_commercial_end_to_end_health_v1",
  "powerhouse_sales_play_performance_v1",
  "powerhouse_sales_play_performance_v2"
 ],
 "triggers": [
  [
   "powerhouse_sales_actions",
   "powerhouse_outbound_message_quality_gate_v1"
  ],
  [
   "powerhouse_sales_actions",
   "trg_powerhouse_sales_message_execution_guard_v1"
  ],
  [
   "powerhouse_sales_actions",
   "trg_powerhouse_sales_message_plan_after_insert_v1"
  ],
  [
   "powerhouse_sales_outcomes",
   "powerhouse_sales_outcome_message_lineage_v1"
  ],
  [
   "powerhouse_sales_outcomes",
   "trg_powerhouse_sales_outcome_message_learning_v1"
  ],
  [
   "ai_model_supplier_verification_v1",
   "bg_supplier_receipts_keep_in_sync_20261014"
  ]
 ]
};
const blocks=[...sql.matchAll(/do \$rebuild\$ begin\nif ([\s\S]*?) then\n([\s\S]*?)\nend if;\nend \$rebuild\$;/g)].map(m=>({guard:m[1],body:m[2]}));

test('every object that only existed in production has exactly one guarded block',()=>{
  const total=Object.values(inventory).reduce((n,list)=>n+list.length,0);
  assert.equal(blocks.length,total);
  for(const name of [...inventory.tables,...inventory.views])assert.equal(blocks.filter(b=>b.guard===`to_regclass('public.${name}') is null`).length,1,name);
  for(const name of inventory.functions)assert.equal(blocks.filter(b=>b.guard.startsWith(`to_regprocedure('${name}(`)&&b.guard.endsWith(' is null')).length,1,name);
  for(const [table,name] of inventory.triggers)assert.equal(blocks.filter(b=>b.guard.startsWith('not exists')&&b.guard.includes(`'public.${table}'::regclass`)&&b.guard.includes(`tgname='${name}'`)).length,1,name);
});

test('production stays untouched: nothing but guards and session settings runs unconditionally',()=>{
  const outside=sql.replace(/do \$rebuild\$[\s\S]*?end \$rebuild\$;/g,'').replace(/^--.*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean);
  assert.deepEqual(outside,['set local check_function_bodies = off','create schema if not exists private']);
  const direct=blocks.map(b=>b.body.replace(/\$ddl\$[\s\S]*?\$ddl\$/g,'')).join('\n');
  assert.doesNotMatch(direct,/\b(insert into|update public|delete from|truncate|drop )/i);
});

test('rebuilt objects are closed to browser roles',()=>{
  for(const name of [...inventory.tables,...inventory.views]){
    const {body}=blocks.find(b=>b.guard===`to_regclass('public.${name}') is null`);
    assert.ok(body.includes(`revoke all on public.${name} from public,anon,authenticated;`),name);
  }
  for(const name of inventory.tables)assert.ok(sql.includes(`alter table public.${name} enable row level security;`),name);
  for(const name of inventory.functions){
    const {body}=blocks.find(b=>b.guard.startsWith(`to_regprocedure('${name}(`));
    assert.match(body,/revoke all on function [^;]+ from public,anon,authenticated/,name);
  }
  assert.doesNotMatch(sql.replace(/\$ddl\$[\s\S]*?\$ddl\$/g,''),/grant [^;]* to [^;]*(anon|authenticated|public)\b/i);
});

test('both outbound message safety gates come back on a rebuild',()=>{
  for(const gate of ['powerhouse_outbound_message_quality_gate_v1','trg_powerhouse_sales_message_execution_guard_v1'])
    assert.match(sql,new RegExp(`CREATE TRIGGER ${gate} BEFORE UPDATE OF status ON public\\.powerhouse_sales_actions`));
});
