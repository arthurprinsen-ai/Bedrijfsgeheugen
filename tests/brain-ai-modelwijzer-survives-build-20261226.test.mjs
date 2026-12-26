import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ruimLeegOp} from '../tools/bouw-v18-chrome.mjs';
const html=fs.readFileSync('ai-modelwijzer.html','utf8');
// The label and the code are located by position; no HTML is filtered here.
const start=html.lastIndexOf('<script',html.indexOf('function advise()'));
const open=html.indexOf('>',start);
const main={attributes:html.slice(start,open),code:html.slice(open+1,html.indexOf('</script>',open))};

test('the site build keeps the Modelwijzer script',()=>{
  // apply-shell drops every inline script without this label.
  assert.ok(start>0);
  assert.match(main.attributes,/data-bg-page-runtime="[^"]+"/);
  assert.match(fs.readFileSync('tools/site-shell/apply-shell.mjs','utf8'),/data-bg-page-runtime=/);
});
test('the build cleanup keeps every element the script writes to',()=>{
  const built=ruimLeegOp(html);
  const used=[...new Set([...main.code.matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1]))];
  assert.ok(used.length>20);
  for(const id of used)assert.ok(built.includes(`id="${id}"`),`${id} disappears in the build`);
});
test('the cleanup really removes empty elements, so the check above means something',()=>{
  assert.equal(ruimLeegOp('<div id="x"></div>'),'');
});
