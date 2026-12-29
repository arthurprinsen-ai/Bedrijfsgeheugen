import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const edge=read('supabase/functions/bg-dagoverzicht/index.ts');
const sql=read('supabase/migrations/20261229225500_dagoverzicht_access_in_vault_v1.sql');

function loadCheck({env,fetchImpl}){
  const start=edge.indexOf('async function toegang('),end=edge.indexOf('Deno.serve(');
  const body=edge.slice(start,end).replace('(token: string)','(token)');
  return new Function('Deno','fetch',body+';return toegang;')({env:{get:k=>env[k]}},fetchImpl);
}
const env={SUPABASE_URL:'https://db.example',SUPABASE_SERVICE_ROLE_KEY:'service'};
const answer=(value,ok=true)=>async()=>({ok,json:async()=>value});

test('only an explicit true from the database opens the day overview',async()=>{
  assert.equal(await loadCheck({env,fetchImpl:answer(true)})('code'),true);
  for(const value of [false,null,'true',1,{}])assert.equal(await loadCheck({env,fetchImpl:answer(value)})('code'),false);
  assert.equal(await loadCheck({env,fetchImpl:answer(true,false)})('code'),false);
});

test('missing token, missing configuration and a failing database all mean no access',async()=>{
  let calls=0;const counting=async()=>{calls++;return {ok:true,json:async()=>true};};
  assert.equal(await loadCheck({env,fetchImpl:counting})(''),false);
  assert.equal(await loadCheck({env,fetchImpl:counting})('x'.repeat(201)),false);
  assert.equal(await loadCheck({env:{},fetchImpl:counting})('code'),false);
  assert.equal(calls,0);
  assert.equal(await loadCheck({env,fetchImpl:async()=>{throw Error('down');}})('code'),false);
});

test('neither the function nor the migration publishes a hash, and changing the code is owner-only',()=>{
  for(const text of [edge,sql])assert.doesNotMatch(text,/[0-9a-f]{64}/);
  assert.match(sql,/revoke all on function public\.bg_dagoverzicht_nieuwe_code\(\) from public, anon, authenticated, service_role;/);
  assert.doesNotMatch(sql,/grant [^;]*bg_dagoverzicht_nieuwe_code/);
  assert.equal((sql.match(/if not public\.bg_dagoverzicht_toegang\(p_token\) then|v_ok := public\.bg_dagoverzicht_toegang\(p_token\);/g)||[]).length,3);
});
