import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';

const script=readFileSync(new URL('../assets/meting.js',import.meta.url),'utf8');
function page(granted=false, old=[], privacy=false){
  const events={}, calls=[], receipts=[], timers=[];
  let flush;
  const store=new Map([['bg_meting_niet_bevestigd_v2',JSON.stringify(old)]]);
  const ctx={
    navigator:{globalPrivacyControl:privacy}, location:{pathname:'/prijzen',search:''},
    document:{addEventListener(k,fn){events[k]=fn;},querySelector(){return {};},querySelectorAll(){return [];}},
    sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
    localStorage:{getItem:()=>granted?'granted':'denied'},crypto:{randomUUID},
    addEventListener:(k,fn)=>{events[k]=fn;},dispatchEvent:e=>receipts.push(e.detail),
    CustomEvent:class{constructor(type,{detail}){this.detail=detail;}},
    URL,URLSearchParams,setInterval:fn=>{flush=fn;},setTimeout:fn=>timers.push(fn),
    fetch:(_,opts)=>new Promise(resolve=>{
      const body=JSON.parse(opts.body);
      calls.push({body,ack:()=>resolve({ok:true,json:async()=>({ok:true,bevestigd:body.events.length})})});
    })
  };
  ctx.window=ctx;
  vm.runInNewContext(script,ctx);
  return {calls,receipts,flush:()=>flush?.(),grant:v=>{granted=v;},
    signal:()=>events['bg:cro-exposure']({detail:{experiment:'demo',arm:'control'}}),
    storage:()=>events.storage({key:"bg_consent",newValue:"denied"}),withdraw:()=>events['bg-pricing-withdraw']?.(),
    async ack(i){calls[i].ack();await new Promise(r=>setImmediate(r));timers.splice(0).forEach(f=>f());}};
}
test('late consent never upgrades a queued page or duplicates it',async()=>{
  const p=page();p.grant(true);p.signal();p.flush();
  assert.equal(p.calls[0].body.toestemming,false);
  assert.deepEqual(p.calls[0].body.events.map(e=>e.gebeurtenis),['pagina']);
  await p.ack(0);
  assert.equal(p.receipts.length,0);
  assert.equal(p.calls[1].body.toestemming,true);
  assert.deepEqual(p.calls[1].body.events.map(e=>e.gebeurtenis),['experiment_blootstelling']);
  assert.ok(p.calls.every(c=>c.body.events.every(e=>!('consentAtCollection' in e))));
});
test('grant during a pending anonymous POST cannot trigger pricing',async()=>{
  const p=page();p.flush();p.grant(true);await p.ack(0);assert.equal(p.receipts.length,0);
});
test('old queue entries have no positive consent evidence',async()=>{
  const p=page(true,[{event_uid:randomUUID(),pad:'/prijzen',gebeurtenis:'pagina'},
    {event_uid:randomUUID(),pad:'/prijzen',gebeurtenis:'experiment_blootstelling'}]);
  p.flush();assert.equal(p.calls[0].body.toestemming,false);
  assert.equal(p.calls[0].body.events.length,1);await p.ack(0);
  assert.equal(p.receipts.length,0);await p.ack(1);
  assert.equal(p.receipts.length,1);assert.equal(p.receipts[0].page,p.calls[1].body.events[0].event_uid);
});
test('withdrawal and regrant before ACK do not resurrect an exposure',async()=>{
  const p=page(true);p.flush();p.signal();p.grant(false);p.withdraw();p.grant(true);
  await p.ack(0);assert.equal(p.receipts.length,0);assert.equal(p.calls.length,1);
});
test('GPC remains silent',()=>{const p=page(true,[],true);p.flush();assert.equal(p.calls.length,0);});
test('revocation from another tab invalidates pending receipts',async()=>{
  const p=page(true);p.flush();p.signal();p.storage();await p.ack(0);
  assert.equal(p.receipts.length,0);assert.equal(p.calls.length,1);
});
test('revocation before flush preserves only basic events without consent',async()=>{
  const p=page(true);p.signal();p.grant(false);p.flush();
  assert.equal(p.calls[0].body.toestemming,false);
  assert.deepEqual(p.calls[0].body.events.map(e=>e.gebeurtenis),['pagina']);
  await p.ack(0);assert.equal(p.receipts.length,0);
});
test('immutable measurement asset gets a fresh version',()=>{
  const shell=readFileSync(new URL('../tools/site-shell/analytics-sitebreed.mjs',import.meta.url),'utf8');
  assert.match(shell,/METING_SRC = 'https:\/\/www\.bedrijfsgeheugen\.nl\/assets\/meting\.js\?v=(?:[7-9]|[1-9]\d+)'/);
});
