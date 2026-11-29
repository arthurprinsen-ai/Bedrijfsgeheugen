import test from 'node:test';
import assert from 'node:assert/strict';
import {createGitHubWriterAdapter} from '../tools/delivery/writer-real-adapters.mjs';
const ref='a'.repeat(40),root='b'.repeat(40),dir='c'.repeat(40);
const setup=(failure=0)=>{
 const requests=[];
 const adapter=createGitHubWriterAdapter({owner:'arthurprinsen-ai',repo:'Bedrijfsgeheugen',token:'fixture-only',fetchImpl:async(url,opts)=>{
  requests.push([url.pathname,opts.method]);
  if(url.pathname.endsWith('/commits/'+ref))return {ok:true,status:200,json:async()=>({sha:ref,tree:{sha:root},parents:[]})};
  if(url.pathname.endsWith('/trees/'+root))return {ok:true,status:200,json:async()=>({sha:root,truncated:false,tree:[{path:'tests',mode:'040000',type:'tree',sha:dir}]})};
  if(url.pathname.endsWith('/trees/'+dir))return failure?{ok:false,status:failure}:{ok:true,status:200,json:async()=>({sha:dir,truncated:false,tree:[]})};
  throw Error('unexpected route');
 }});
 return {adapter,requests};
};
test('adapter reads only exact immutable commit and trees',async()=>{const {adapter,requests}=setup();const p=await adapter.provePath('tests/new.test.mjs',ref);assert.equal(p.state,'ABSENT');assert.equal(p.mutationAuthority,false);assert.equal(requests.length,3);assert.ok(requests.every(x=>x[1]==='GET'));});
for(const status of [403,404,429,500])test('adapter propagates '+status,async()=>{const {adapter}=setup(status);await assert.rejects(adapter.provePath('tests/new.test.mjs',ref),new RegExp('GITHUB_API_'+status));});
test('invalid immutable ref denied before network',async()=>{const {adapter,requests}=setup();await assert.rejects(adapter.provePath('tests/new.test.mjs','main'),/INPUT_INVALID/);assert.equal(requests.length,0);});
