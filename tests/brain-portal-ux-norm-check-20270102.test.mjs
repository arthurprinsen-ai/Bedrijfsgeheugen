import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReceipt, checkPortalUxNorm } from '../scripts/brain/portal-ux-norm-check.mjs';

test('the current portal passes the daily norm check and the receipt names its run', () => {
  const result = checkPortalUxNorm();
  assert.deepEqual(result.violations, []);
  assert.ok(result.pagesChecked > 50);
  const receipt = buildReceipt(result, { env: { GITHUB_RUN_ID: '42', GITHUB_EVENT_NAME: 'schedule', GITHUB_SHA: 'abc' } });
  assert.equal(receipt.status, 'APPLIED_NO_VIOLATION');
  assert.equal(receipt.owner, 'agent-website-ux');
  assert.deepEqual([receipt.runId, receipt.event, receipt.sha], ['42', 'schedule', 'abc']);
  assert.ok(receipt.notMeasuredHere.length >= 3, 'the receipt says what it does not prove');
});

test('a page that breaks the norm fails the check', () => {
  const result = checkPortalUxNorm({
    pages: [{ id: 'proef' }],
    present: () => ({ title: 'Outcomes', description: 'Status met runtime-evidence', evidenceLabel: '' }),
    navigation: { proef: ['x', [['Open taken', 'bestaat-niet']]] },
    html: '<select id="portalPeriod"></select>', css: ''
  });
  assert.deepEqual([...new Set(result.violations.map(item => item.rule))].sort(),
    ['fits-phone', 'known-destination', 'no-idle-control', 'plain-language', 'styles-linked']);
  assert.equal(buildReceipt(result).status, 'VIOLATION');
});
