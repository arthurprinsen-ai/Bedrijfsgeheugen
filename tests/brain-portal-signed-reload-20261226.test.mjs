import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const slot=readFileSync('assets/js/portaalslot.js','utf8');
const page=readFileSync('klantportaal.html','utf8');
const from=page.indexOf('/* portaalslot.js \u2014 de offerte komt');
const inline=page.slice(from,page.indexOf('</script>',from));
const signed={inhoud:{onderdelen:[]},nummer:'T1',status:'geaccepteerd',akkoord_op:'2026-12-01T10:00:00Z',akkoord_naam:'Jan',akkoord_functie:null};

// Opens the page the way a browser does, and again after every reload it asks for.
async function open(scripts,offer){
 const session=new Map([['bg_token','tok'],['bg_klant_test','{"oud":1}']]),local=new Map();
 const store=m=>new Proxy({getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)},{ownKeys:()=>[...m.keys()],getOwnPropertyDescriptor:()=>({enumerable:true,configurable:true})});
 let reloads=0;
 for(;reloads<6;){
  let again=false;
  const window={};
  const location={search:'?klant=test',hash:'',pathname:'/klantportaal.html',origin:'https://example.test',reload:()=>{again=true;},replace:()=>{}};
  const document={readyState:'complete',addEventListener(){},getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],head:{insertAdjacentHTML(){}}};
  const fetch=async url=>{const body=url.includes('/organisaties')?[{id:'o1',naam:'Test'}]:url.includes('/offertes')?[structuredClone(offer)]:{access_token:'tok',refresh_token:'r',user:{email:'a@example.com'}};
   const pick=url.match(/select=([a-z_,]+)/);const rows=Array.isArray(body)&&pick?body.map(r=>Object.fromEntries(pick[1].split(',').filter(k=>k in r).map(k=>[k,r[k]]))):body;
   return {ok:true,status:200,json:async()=>rows,text:async()=>JSON.stringify(rows)};};
  const ctx={window,document,location,history:{replaceState(){}},sessionStorage:store(session),localStorage:store(local),fetch,URLSearchParams,setTimeout,clearTimeout,setInterval:()=>0,console};
  Object.assign(window,{location,document,sessionStorage:ctx.sessionStorage,localStorage:ctx.localStorage,addEventListener(){}});
  vm.createContext(ctx);
  for(const code of scripts)vm.runInContext(code,ctx);
  await new Promise(r=>setTimeout(r,25));
  if(!again)break;
  reloads++;
 }
 return {reloads,stored:JSON.parse(session.get('bg_klant_test')||'null')};
}
for(const [name,scripts] of [['page and shared script together',[inline,slot]],['shared script alone',[slot]]])
 for(const [state,offer] of [['signed',signed],['unsigned',{...signed,akkoord_op:null,akkoord_naam:null,status:'verstuurd'}]])
  test(`a changed offer reloads once and then rests: ${name}, ${state}`,async()=>{
   const r=await open(scripts,offer);
   assert.equal(r.reloads,1);
   assert.equal(r.stored.getekend?.naam??null,offer.akkoord_naam);
  });
