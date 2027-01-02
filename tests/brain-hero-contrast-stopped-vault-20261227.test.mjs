import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(p,'utf8');
const css=read('assets/rituals-belevenis.css');
const luminance=([r,g,b])=>[r,g,b].map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;})
  .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const [x,y]=[luminance(a),luminance(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
const paper=[251,250,247],ink=[20,23,26];

test('muted hero text passes AA at full opacity and failed at the inherited opacity',()=>{
  const alpha=Number(css.match(/--rit-zacht:rgba\(20,23,26,(\.\d+)\)/)[1]);
  const mix=a=>ink.map((v,i)=>v*a+paper[i]*(1-a));
  assert.ok(contrast(mix(alpha),paper)>=4.5);
  assert.ok(contrast(mix(alpha*.78),paper)<4.5);
  assert.match(css,/\.handline,[^{]*\.rb-adem-knop\{opacity:1!important\}/);
});

test('the light hero replaces the dark translucent metrics card',()=>{
  assert.match(css,/\.hero-inspiration \.hero-economics\{background:#fff!important/);
});

test('the link on the dark card is readable for a relative and an absolute href',()=>{
  assert.match(read('due-diligence.html'),/a\[href\$="\/bedrijf-overdraagbaar-maken"\]\{color:#AAB4FF/i);
});

test('every agent reads that the paid Vault route is stopped, without opening its gate',()=>{
  const agents=read('docs/brain/agent-rules-archive-2026.md');
  assert.ok(agents.indexOf('Vault-route stilgezet')>600);
  assert.match(agents,/STOPGEZET: niet groen/);
  assert.match(read('.agents/skills/powerhouse-delivery-concurrency/SKILL.md'),/Stopped \(Arthur, 2026-12-27\)/);
  assert.deepEqual(JSON.parse(read('config/brain-writer-approved-paths.json')).paths,[]);
});
