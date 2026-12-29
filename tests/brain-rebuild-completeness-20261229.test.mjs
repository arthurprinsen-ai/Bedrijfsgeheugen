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

const second=readFileSync(new URL('../supabase/migrations/20261229213500_rebuild_completeness_definitions_v1.sql',import.meta.url),'utf8');
const definitions={
 "missing_functions": [
  "public.powerhouse_linkedin_oauth_resume_reconcile_v1(timestamp with time zone)",
  "public.powerhouse_sync_identity_graph_v1()",
  "public.powerhouse_refresh_predictive_commercial_brief_cache_v1()",
  "public.powerhouse_normalize_sales_channel_v1(text)",
  "public.powerhouse_sales_machine_core_v1(date)",
  "public.powerhouse_linkedin_sales_machine_status_v1(date)",
  "public.powerhouse_refresh_message_plans_v1(integer)",
  "public.powerhouse_intelligence_fabric_assurance_v1()",
  "public.powerhouse_sales_intelligence_depth_assurance_v1()",
  "public.powerhouse_commercial_message_candidates_v1(integer,text[],uuid[])",
  "public.powerhouse_sales_provenance_assurance_v1()",
  "public.powerhouse_one_brain_completeness_assurance_v1()",
  "public.powerhouse_resolve_company_person_signals_v1(date)",
  "public.powerhouse_dispatch_human_sales_composer_v2(integer)"
 ],
 "missing_views": [
  "public.powerhouse_revenue_attribution_v2",
  "public.powerhouse_revenue_event_spine_health_v1",
  "public.powerhouse_predictive_commercial_brief_v1",
  "public.powerhouse_predictive_commercial_brief_cache_v1",
  "public.powerhouse_commercial_message_plan_v1",
  "public.powerhouse_commercial_memory_v1",
  "public.powerhouse_sales_machine_decision_context_v1",
  "public.powerhouse_intelligence_fabric_v1",
  "public.powerhouse_intelligence_fabric_health_v1",
  "public.powerhouse_revenue_learning_provenance_v1",
  "public.powerhouse_company_signal_people_v1"
 ],
 "missing_indexes": [
  "public.bg_connecties_linkedin_url_idx",
  "public.idx_growth_events_attribution_occurred_v1",
  "public.idx_growth_events_company_occurred_v1",
  "public.idx_growth_events_person_occurred_v1",
  "public.idx_sales_actions_company_executed_v1",
  "public.idx_sales_actions_message_plan_pending_v1",
  "public.idx_sales_actions_opp_executed_v1",
  "public.idx_sales_actions_person_executed_v1",
  "public.powerhouse_predictive_brief_cache_person_uq",
  "public.powerhouse_predictive_brief_cache_state_heat_idx"
 ],
 "outdated_functions": [
  "public.brain_run_due_value_evaluations(timestamp with time zone,integer)",
  "public.bg_content_lessen()",
  "intern.bg_experimenten_beoordelen()",
  "intern.bg_salescyclus_cijfers(integer)",
  "public.powerhouse_publication_proof_health(date)",
  "public.powerhouse_attach_treatment_action_v1(uuid,uuid)",
  "public.powerhouse_reconcile_daily_sales_action_set_v1(date)",
  "public.powerhouse_linkedin_company_daily_guard_v1(timestamp with time zone)",
  "public.powerhouse_supabase_migration_readback_v1(jsonb)",
  "public.powerhouse_reserve_unique_publication_v1(date,text,text,numeric,text)",
  "public.powerhouse_refresh_regression_stage_evidence_v1(timestamp with time zone)"
 ],
 "outdated_views": [
  "intern.bg_brein_status",
  "public.powerhouse_revenue_flywheel_v1",
  "public.powerhouse_calibration_actionability_v1",
  "public.powerhouse_relationship_revenue_intelligence_v1"
 ],
 "closed_functions": [
  "public.powerhouse_prepare_connection_activation_v1(date)"
 ]
};
const secondBlocks=[...second.matchAll(/do \$rebuild\$ begin\nif ([\s\S]*?) then\n([\s\S]*?)\nend if;\nend \$rebuild\$;/g)].map(m=>({guard:m[1],body:m[2]}));

test('missing objects are created only when absent and older definitions replaced only on an exact match',()=>{
  assert.equal(secondBlocks.length,Object.values(definitions).reduce((n,list)=>n+list.length,0));
  const once=(test,name)=>assert.equal(secondBlocks.filter(b=>test(b.guard)).length,1,name);
  for(const name of definitions.missing_functions)once(g=>g===`to_regprocedure('${name}') is null`,name);
  for(const name of [...definitions.missing_views,...definitions.missing_indexes])once(g=>g===`to_regclass('${name}') is null`,name);
  for(const name of definitions.outdated_functions)once(g=>g.startsWith(`md5(pg_get_functiondef(to_regprocedure('${name}'))) = '`)&&/= '[0-9a-f]{32}'$/.test(g),name);
  for(const name of definitions.outdated_views)once(g=>g.startsWith(`md5(pg_get_viewdef(to_regclass('${name}'))) = '`)&&/= '[0-9a-f]{32}'$/.test(g),name);
  const outside=second.replace(/do \$rebuild\$[\s\S]*?end \$rebuild\$;/g,'').replace(/^--.*$/gm,'').split(';').map(x=>x.trim()).filter(Boolean);
  assert.ok(outside.every(x=>x.startsWith('set local ')),outside.join('|'));
});

test('no access code hash or browser grant is published',()=>{
  for(const text of [sql,second]){
    assert.doesNotMatch(text,/[0-9a-f]{64}/);
    assert.doesNotMatch(text.replace(/\$ddl\$[\s\S]*?\$ddl\$/g,''),/grant [^;]* to [^;]*(anon|authenticated|public)\b/i);
  }
});
