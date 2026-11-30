import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGuardKnowledge, matchPlannedAction } from '../scripts/brain/planned-action-guard.mjs';

// root ffmpeg-static runs `node install.js` as a postinstall and downloads a binary from GitHub
// releases. A transient HTTP 504 there failed `npm install` and with it the required `test`
// check on every PR, although none of these lanes execute that binary.
const required = readFileSync('.github/workflows/required-test.yml', 'utf8');
const backend = readFileSync('.github/workflows/lane-backend.yml', 'utf8');
const website = readFileSync('.github/workflows/lane-website.yml', 'utf8');
const dailyBlog = readFileSync('.github/workflows/powerhouse-daily-blog.yml', 'utf8');

function stepBody(workflow, name) {
  const start = workflow.indexOf(`- name: ${name}`);
  assert.ok(start >= 0, `step not found: ${name}`);
  const next = workflow.indexOf('\n      - name: ', start + 1);
  return workflow.slice(start, next === -1 ? workflow.length : next);
}

test('preflight installs dependencies without lifecycle scripts', () => {
  const body = stepBody(required, 'Install runtime dependencies for the unwired contracts');
  assert.match(body, /npm install --ignore-scripts /);
});

test('preflight dependency installation precedes learning and changed-file replay for every admitted candidate', () => {
  const install = required.indexOf('- name: Install runtime dependencies for the unwired contracts');
  const learning = required.indexOf('- name: Evaluate changed Brain learning before protected merge');
  const changed = required.indexOf('- name: Run tests that read changed files before merge');
  assert.ok(install >= 0 && install < learning && learning < changed);
  const body = stepBody(required, 'Install runtime dependencies for the unwired contracts');
  assert.doesNotMatch(body, /^\s*if: steps\.integration\.outputs\.full_shared_suite/m);
  assert.match(body, /NPM_INSTALL_ETARGET_REVALIDATE_ONCE/);
});

test('the backend lane keeps installing without lifecycle scripts', () => {
  const body = stepBody(backend, 'Install runtime dependencies for backend contracts');
  assert.match(body, /npm install --ignore-scripts /);
});

test('the Netlify build parity install also skips lifecycle scripts', () => {
  const body = stepBody(required, 'Install exact Netlify build dependencies');
  assert.match(body, /run: npm install --ignore-scripts --prefer-offline/);
});

test('the website lane local candidate build installs without lifecycle scripts', () => {
  const body = stepBody(website, 'Build and serve exact local candidate only when Netlify preview is unavailable');
  assert.match(body, /npm install --ignore-scripts --prefer-offline/);
});

test('every npm install of the daily blog workflow skips lifecycle scripts', () => {
  const installs = dailyBlog.split('\n').filter(line => /^\s*npm install\b/.test(line));
  assert.ok(installs.length >= 2, 'expected the install in both candidate steps');
  for (const line of installs) assert.match(line, /npm install --ignore-scripts /, line.trim());
});

const RULE = 'REQUIRED_TEST_NPM_INSTALL_MUST_SURVIVE_FFMPEG_DOWNLOAD';

test('the planned-action guard blocks removing the install safeguards until acknowledged', async () => {
  const knowledge = await loadGuardKnowledge();
  const action = 'Remove ignore-scripts from the required-test npm install preflight';
  const result = matchPlannedAction({ action, ...knowledge });
  assert.ok(result.matches.some(match => match.ruleId === RULE), 'trigger did not fire');
  assert.equal(result.ok, false);
  const passed = matchPlannedAction({ action, ...knowledge, acknowledged: result.unacknowledged.map(match => match.ruleId) });
  assert.equal(passed.ok, true);
});

test('everyday dependency and workflow wording does not fire the install rule', async () => {
  const knowledge = await loadGuardKnowledge();
  for (const action of [
    'Fix a typo in a blog title',
    'Update the readme with the new build steps',
    'Draft a LinkedIn post about the AI report',
    'Add a new customer page to the portal',
    'Improve the process documentation for onboarding'
  ]) {
    const fired = matchPlannedAction({ action, ...knowledge }).matches.filter(match => match.ruleId === RULE);
    assert.deepEqual(fired, [], `false positive on: ${action}`);
  }
});

test('website static job installs dependencies without lifecycle scripts before SEO parser contracts',()=>{
  const staticJob=website.slice(website.indexOf('\n  static:'));
  const install=staticJob.indexOf('- name: Install declared dependencies for website static contracts');
  const contracts=staticJob.indexOf('- name: Verify normal and high-risk website static contracts');
  assert.ok(install>=0 && install<contracts);
  const body=stepBody(staticJob,'Install declared dependencies for website static contracts');
  assert.match(body,/npm install --ignore-scripts --prefer-offline/);
  assert.match(body,/timeout-minutes: 8/);
  assert.doesNotMatch(body,/continue-on-error|^\s*if:/m);
});
