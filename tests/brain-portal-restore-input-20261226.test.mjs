import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const portals=['klantportaal.html','portal-v2/legacy/ijsselmonde/klantportaal.html'];
class Node{constructor(tag){this.tag=tag;this.children=[];this.style={};this.className='';}appendChild(c){if(c.tag==='#fragment')this.children.push(...c.children);else this.children.push(c);return c;}
 get text(){return this.tag==='#text'?this.value:this.children.map(c=>c.text).join('');}
 get tags(){return this.children.flatMap(c=>c.tag==='#text'?[]:[c.tag,...c.tags]);}}
function load(file){
 const page=readFileSync(file,'utf8');
 const code=page.slice(page.indexOf('/* BG_INVOER_START'),page.indexOf('/* BG_INVOER_EINDE */'));
 const document={createDocumentFragment:()=>new Node('#fragment'),createElement:t=>new Node(t),createTextNode:v=>Object.assign(new Node('#text'),{value:v})};
 const ctx={document,DIM:[{k:'tech'},{k:'mensen'}],BRANCHE:{Bouw:{}}};
 vm.runInNewContext(code+';this.api={schoonPakket,zetUitleg}',ctx);
 return {...ctx.api,page};
}
const PAY='"><img src=x onerror=alert(1)>';
for(const file of portals){
 test('restored data cannot carry markup: '+file,()=>{
  const {schoonPakket}=load(file);
  const out=schoonPakket(JSON.parse(JSON.stringify({branche:'Bouw'+PAY,niveaus:{tech:'4'+PAY,mensen:99,x:1},taken:[{t:'Taak'+PAY}],docs:[{naam:'&lt;img src=x&gt;'}],['k'+PAY]:1})));
  const flat=JSON.stringify(out);
  assert.doesNotMatch(flat,/[<>]|\\"|&lt;|&gt;/);
  assert.equal(out.branche,undefined);
  assert.deepEqual({...out.niveaus},{tech:4,mensen:5});
 });
 test('ordinary answers survive a restore: '+file,()=>{
  const {schoonPakket}=load(file);
  const p={branche:'Bouw',omzet:900,taken:[{t:"Data & AI: foto's borgen",klaar:false,duur:2}]};
  assert.deepEqual(JSON.parse(JSON.stringify(schoonPakket(p))),p);
  for(const wrong of [null,[],'tekst',7])assert.deepEqual({...schoonPakket(wrong)},{});
 });
 test('explanations keep their layout and nothing else: '+file,()=>{
  const {zetUitleg}=load(file);
  const box=new Node('div');zetUitleg(box,'<h4>Kop</h4><p>Een <b>twee</b><br>drie &amp; vier</p>'+PAY);
  assert.deepEqual(box.tags,['h4','p','b','br']);
  assert.equal(box.text,'KopEen tweedrie & vier'+PAY);
 });
 test('stored and restored data both pass the cleaning step: '+file,()=>{
  const {page}=load(file);
  assert.match(page,/schoonPakket\(JSON\.parse\(r\)\)/);assert.match(page,/schoonPakket\(JSON\.parse\(r\.result\)\)/);
  assert.doesNotMatch(page,/tip\.innerHTML=/);
 });
}
test('the language links never carry quotes or brackets from the address',()=>{
 const code=readFileSync('assets/js/i18n.js','utf8');
 const from=code.indexOf('const encodeMarkup'),to=code.indexOf('// Keep the chosen public-site language');
 const link=(search,target)=>vm.runInNewContext(`const NL_ONLY_AI_MODEL_ROUTES=new Set(),NL_ONLY_UTILITY_ROUTES=new Set(['/behoeftecheck']),normalizeLocale=x=>x,normalizeRouteKey=r=>r;${code.slice(from,to)};localizedHref(target)`,{location:{pathname:'/prijzen',search,hash:''},target,encodeURIComponent});
 assert.equal(link('?a=1&b=2','en'),'/en/prijzen?a=1&b=2');
 assert.equal(link('?a="><img>','nl'),'/prijzen?a=%22%3E%3Cimg%3E');
});
