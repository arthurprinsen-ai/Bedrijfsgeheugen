import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// A pull request opened with the Actions token has its own checks held by GitHub.
// Candidate 6510 waited 17 days that way and stopped seven later weekblog runs.
test('the weekblog writer starts both required checks on its own head and never merges', () => {
  const workflow = readFileSync('.github/workflows/weekblog.yml', 'utf8');
  const opened = workflow.indexOf('pr_url=$(gh pr create');
  assert.ok(opened > 0);
  const after = workflow.slice(opened);
  const required = after.match(/gh workflow run required-test\.yml[^\n]+/)?.[0] || '';
  for (const part of ['--ref "$CANDIDATE_BRANCH"', 'pr_number="${pr_url##*/}"', 'base_sha="$BASE_SHA"', 'head_sha="$(git rev-parse HEAD)"', 'pr_body="$(cat "$CANDIDATE_BODY")"']) {
    assert.ok(required.includes(part), part);
  }
  assert.match(after, /gh workflow run codeql\.yml --ref "\$CANDIDATE_BRANCH"/);
  assert.match(workflow, /permissions:\n {2}actions: write/);
  assert.doesNotMatch(workflow, /gh pr merge/);
});
