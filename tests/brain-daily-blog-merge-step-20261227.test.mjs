import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
const root=path=>new URL('../'+path,import.meta.url);
const workflow=readFileSync(root('.github/workflows/powerhouse-daily-blog.yml'),'utf8');
test('the publisher leaves the merge to GitHub, which waits for a person to approve held checks',()=>{
  assert.match(workflow,/gh pr merge "\$pr" --auto --squash/);
  assert.doesNotMatch(workflow,/\/merge\b[^\n]*merge_method|merge-ready-daily-blog|--admin|actions\/runs\/[^\n]*\/approve/);
  assert.equal(existsSync(root('tools/content-growth/merge-ready-daily-blog.mjs')),false);
});
test('the rejected explanation stays on record and points to the proven one',()=>{
  const read=name=>JSON.parse(readFileSync(root(`brain/learning/2026-12-27-${name}-v1.json`),'utf8'));
  assert.equal(read('daily-blog-merge-step').superseded_by,read('daily-blog-person-approval').fingerprint);
});
