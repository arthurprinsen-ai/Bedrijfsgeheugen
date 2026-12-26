import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';

const portals=['klantportaal.html','portal-v2/legacy/ijsselmonde/klantportaal.html'];
function helper(file,{search='?klant=ijsselmonde',responses=[]}={}){
 const page=readFileSync(file,'utf8');
 const code=page.slice(page.indexOf('/* BG_VERSTUUR_START'),page.indexOf('/* BG_VERSTUUR_EINDE */'));
 const calls=[],window={};
 const fetch=async(url,options)=>{calls.push({url,body:JSON.parse(options.body)});const r=responses[calls.length-1];if(!r)throw Error('NETWORK');return {ok:r.ok,json:async()=>r.body};};
 vm.runInNewContext(code,{window,location:{search,hash:''},fetch,Promise,Object,JSON,Error});
 return {send:window.__BG_VERSTUUR__,calls};
}
for(const file of portals){
 test('a message counts as received only after confirmation: '+file,async()=>{
  const ok=helper(file,{responses:[{ok:true,body:{success:true}}]});
  await ok.send('PORTAAL: feedback',{feedback:'Test',email:'',cijfer:null});
  assert.equal(new URL(ok.calls[0].url).hostname,'api.web3forms.com');
  assert.equal(ok.calls[0].body.feedback,'Test');
  assert.ok(!('email' in ok.calls[0].body)&&!('cijfer' in ok.calls[0].body));
  const refused=helper(file,{responses:[{ok:true,body:{success:false}}]});
  await assert.rejects(refused.send('x',{a:1}));
  assert.equal(refused.calls.length,1);
 });
 test('one retry after a lost connection, then an honest failure: '+file,async()=>{
  const back=helper(file,{responses:[null,{ok:true,body:{success:true}}]});
  await back.send('x',{a:1});assert.equal(back.calls.length,2);
  const down=helper(file);await assert.rejects(down.send('x',{a:1}));assert.equal(down.calls.length,2);
 });
 test('the demo sends nothing: '+file,async()=>{
  for(const search of ['?klant=demo','?klant=demo1']){
   const demo=helper(file,{search});await assert.rejects(demo.send('x',{a:1}),e=>/voorbeeld/.test(e.uitleg));assert.equal(demo.calls.length,0);
  }
 });
}
// Internal page, outside the classified delivery paths; open item in docs/changes.
const open=['intern/koppelingen-klant.html'];
test('no customer page posts to the retired webhook provider',()=>{
 const pages=execFileSync('git',['ls-files','*.html','*.js'],{encoding:'utf8',maxBuffer:1<<26}).split('\n').filter(f=>f&&!f.startsWith('tests/')&&!open.includes(f));
 const hits=pages.filter(f=>{try{return [...readFileSync(f,'utf8').matchAll(/https:\/\/([a-z0-9.-]+)/g)].some(m=>m[1]==='hook.eu1.make.com');}catch{return false;}});
 assert.deepEqual(hits,[]);
});
test('signing has one route: the database',()=>{
 const page=readFileSync('klantportaal.html','utf8');
 assert.equal((page.match(/window\.__BG_TEKEN__\(/g)||[]).length,1);
 assert.equal((page.match(/id="htkKnop"/g)||[]).length,1);
 assert.match(page,/rpc\/offerte_akkoord/);
});
