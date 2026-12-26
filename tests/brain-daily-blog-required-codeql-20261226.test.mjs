import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const workflow=readFileSync(new URL('../.github/workflows/powerhouse-daily-blog.yml',import.meta.url),'utf8');
const codeqlWorkflow=readFileSync(new URL('../.github/workflows/codeql.yml',import.meta.url),'utf8');
const heal=workflow.slice(workflow.indexOf('- name: Self-heal required checks'),workflow.indexOf('- name: Reconcile merged daily blog'));
test('the publisher syncs its branch, then dispatches every required check on that head',()=>{
  const sync=heal.indexOf('/update-branch'),required=heal.indexOf('gh workflow run required-test.yml'),codeql=heal.indexOf('gh workflow run codeql.yml --ref "$branch"');
  assert.ok(sync>0&&sync<required&&required<codeql&&codeql<heal.lastIndexOf('gh pr merge "$pr" --auto --squash'));
  assert.ok(heal.includes('expected_head_sha="$head_sha"'));
  assert.match(codeqlWorkflow,/workflow_dispatch:/);
  for(const language of ['javascript-typescript','python'])assert.ok(heal.includes('CodeQL '+language));
});
test('a conflict stops visibly and protection is never bypassed',()=>{
  assert.match(heal,/DAILY_BLOG_CONFLICTS_WITH_MAIN[\s\S]{0,60}exit 1/);
  assert.doesNotMatch(heal,/--admin|--force(?!-)/);
});
