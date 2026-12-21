import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {declaredFunctions,resolveEdgeRuntimeFunctions} from '../tools/supabase/edge-runtime-scope.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const slug='bg-dagoverzicht';
const configText=read('supabase/config.toml');
const src=read('supabase/functions/bg-dagoverzicht/index.ts');
const section=/^\[functions\.bg-dagoverzicht\]\r?\n(?:[^\n[]*\n)*(?=^\[|(?![\s\S]))/m;
test('register exactly one day overview with deployed authentication mode',()=>{
 assert.equal(configText.match(/^\[functions\.bg-dagoverzicht\]$/gm)?.length,1);
 assert.ok(declaredFunctions(configText).includes(slug));
 assert.deepEqual(configText.match(section)[0].split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#')),['[functions.bg-dagoverzicht]','enabled = true','verify_jwt = false','entrypoint = "./functions/bg-dagoverzicht/index.ts"']);
});
test('reject invalid internal token before creating a service client',()=>{
 const guard=src.indexOf("if (await sha256(req.headers.get('x-bg-token') || '') !== TOKEN_HASH) return json({ error: 'GEEN_TOEGANG' }, 401);");
 assert.ok(guard>=0 && src.indexOf('createClient(')>guard);
 assert.doesNotMatch(src,/return json\([^;\n]*\bdetail\s*:/);
});
test('config-only registration selects exactly one function',()=>{
 const baseConfigText=configText.replace(section,'');
 assert.deepEqual(resolveEdgeRuntimeFunctions({changedPaths:['supabase/config.toml'],configText,baseConfigText}),[slug]);
});
