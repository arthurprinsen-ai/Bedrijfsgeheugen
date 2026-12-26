import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=p=>readFileSync(p,'utf8');
const cut=(source,from,to)=>{const a=source.indexOf(from);assert.ok(a>-1,from);const b=source.indexOf(to,a);assert.ok(b>a,to);return source.slice(a,b);};
const EVIL='"><img src=x onerror=alert(1)><script>alert(1)</script>';
const noMarkup=html=>assert.doesNotMatch(html,/<img|<script|onerror=[^&]*>/i);

for(const file of ['klantportaal.html','portal-v2/legacy/ijsselmonde/klantportaal.html'])test('scan answers render as text in '+file,()=>{
 const box={innerHTML:''};
 const context={DIM:[],document:{getElementById:()=>box},localStorage:{getItem:()=>JSON.stringify({datum:EVIL,antwoorden:[{ctx:true,vraag:EVIL,antwoord:EVIL}]})}};
 vm.runInNewContext(cut(read(file),'function scanTekst(','/* ---------- toegang tot downloaden')+';tekenAntwoorden();',context);
 assert.match(box.innerHTML,/1 vragen beantwoord/);
 noMarkup(box.innerHTML);
});
test('a report link can only carry text, figures and known colours',()=>{
 const source=read('frisse-blik.html');
 const level={name:'n',seg:'s',d:'d'};
 const context={LEVELS:[level,level,level,level,level],ROADMAPS:{2:[]},USECASES:{2:[],afas:[]},SECTORS:[{name:'x',lvl:2}],APP_VERSION:'1',CONTACT:{naam:'',email:'',tel:''},out:''};
 const code=cut(source,'function esc(s)','\n')+'\n'+cut(source,'function veiligeSnapshot(',"if(location.hash.indexOf('#rpt=')===0)");
 const render=snap=>vm.runInNewContext(code+';renderRapportFromSnapshot(veiligeSnapshot('+JSON.stringify(snap)+'))',{...context});
 const base={lvl:2,sec:0,lead:{bedrijf:'Voorbeeld BV',naam:'Test'},score:'55',verdict:'ok',kNet:'€ 10.000',iOmz:'1000',dims:[{n:'Data',p:'40%',c:'rgb(1, 2, 3)'}]};
 const good=render(base);
 assert.match(good,/€ 10\.000/);assert.match(good,/width:40%;background:rgb\(1, 2, 3\)/);
 const bad=Object.fromEntries(['score','ahead','slLvl','kNet','kBreak','kInv','kWait','slDel','iFte','iOmz','iUur','verdict'].map(k=>[k,EVIL]));
 noMarkup(render({...base,...bad,lead:{bedrijf:EVIL,naam:EVIL,relatieId:EVIL},dims:[{n:EVIL,p:EVIL,c:'red;}</style>'+EVIL}]}));
 assert.throws(()=>render({...base,lvl:EVIL}),/ONGELDIG_RAPPORT/);
 assert.match(source,/renderRapportFromSnapshot\(veiligeSnapshot\(snap\)\)/);
});
test('sign-in fragments are read by known field name only',()=>{
 for(const file of ['klant-login.html','assets/js/portaalslot.js','klantportaal.html']){
  const source=read(file);
  assert.match(source,/new URLSearchParams\(h\.replace\(\/\^#\//,file);
  assert.doesNotMatch(source,/p\[deel\.slice/,file);
 }
 const login=cut(read('klant-login.html'),'function uitHash(){','var hashSessie');
 const parse=hash=>vm.runInNewContext(login+';uitHash()',{location:{hash},URLSearchParams});
 const session=parse('#access_token=a.b-c_d%2Be&refresh_token=r+1&expires_in=60&token_type=bearer&__proto__=x');
 assert.deepEqual([session.access_token,session.refresh_token,session.expires_in,session.token_type],['a.b-c_d+e','r+1',60,'bearer']);
 assert.equal(parse('#anders=1'),null);
});
