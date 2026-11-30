import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
const workflow=read('.github/workflows/approved-central-blog.yml');

test('central blog candidate ships the English cache the production build requires', ()=>{
  assert.match(read('netlify.toml'),/STATIC_I18N_REQUIRE_CACHE = "1"/);
  const commit=workflow.indexOf('git commit -m "blog: publish approved central article"');
  const identity=workflow.indexOf('createWriterCandidate({');
  const step=workflow.slice(commit,identity);
  assert.ok(commit>0 && identity>commit);
  assert.match(step,/--prepare-i18n-cache=/);
  assert.match(step,/--prepare-cache=/);
  assert.match(step,/--validate-cache/);
  assert.match(step,/changed\+=\("\$extra"\)/);
});
