import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const page=readFileSync('brochure.html','utf8');
const at=page.indexOf("var knop=document.getElementById('brKnop')");
const script=page.slice(page.lastIndexOf('(function(){',at),page.indexOf('})();',at)+5);
async function submit(responses){
 const values={brNaam:'Test Persoon',brMail:'test@example.com',brBedrijf:'Voorbeeld BV'},els={},calls=[],events=[];
 let click;
 const el=id=>els[id]??={value:values[id]||'',hidden:id!=='brForm',addEventListener:(_n,fn)=>{click=fn;},scrollIntoView(){}};
 const gtag=(_e,name)=>events.push(name);
 const fetch=async(url,options)=>{calls.push({url,options});const r=responses[calls.length-1];if(!r)throw Error('NETWORK');return {ok:r.ok,json:async()=>r.body};};
 vm.runInNewContext(script,{document:{getElementById:el},window:{gtag},gtag,fetch});
 click();
 const shownAtOnce=els.brKlaar.hidden===false&&els.brForm.hidden===true;
 await new Promise(r=>setTimeout(r,20));
 return {calls,events,shownAtOnce};
}
test('request reaches the disclosed form service and counts after confirmation',async()=>{
 const r=await submit([{ok:true,body:{success:true}}]);
 assert.equal(r.calls.length,1);
 assert.equal(new URL(r.calls[0].url).hostname,'api.web3forms.com');
 assert.equal(r.calls[0].options.mode,undefined);
 const body=JSON.parse(r.calls[0].options.body);
 assert.deepEqual([body.naam,body.email,body.bedrijf,body.bron],['Test Persoon','test@example.com','Voorbeeld BV','brochure']);
 assert.ok(r.events.includes('generate_lead'));assert.ok(r.shownAtOnce);
});
test('one retry, no false lead, and the visitor always gets the pdf',async()=>{
 const failed=await submit([null,{ok:true,body:{success:false}}]);
 assert.equal(failed.calls.length,2);assert.ok(!failed.events.includes('generate_lead'));assert.ok(failed.shownAtOnce);
 const recovered=await submit([null,{ok:true,body:{success:true}}]);
 assert.ok(recovered.events.includes('generate_lead'));
});
test('the public brochure page no longer depends on the retired provider',()=>{
 const hosts=[...page.matchAll(/fetch\('([^']+)'/g)].map(m=>new URL(m[1],'https://www.bedrijfsgeheugen.nl').hostname);
 assert.deepEqual(hosts.filter(h=>h==='make.com'||h.endsWith('.make.com')),[]);
 assert.ok(hosts.includes('api.web3forms.com'));
});
