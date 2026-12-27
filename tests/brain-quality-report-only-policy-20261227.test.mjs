import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isReportOnlyPolicyMessage } from '../scripts/brain/quality/report-only-policy.mjs';

// Literal messages from quality run 52094554735 (WebKit and Firefox).
const reportOnly = [
  "[Report Only] Refused to execute a script because its hash, its nonce, or 'unsafe-inline' does not appear in the script-src directive of the Content Security Policy.",
  '[JavaScript Error: "Content-Security-Policy: (Report-Only policy) The page’s settings would block an inline script (script-src-elem) from being executed because it violates the following directive: “script-src \'self\' https:”."]',
  "The Content Security Policy 'script-src 'self' https:; object-src 'none'; base-uri 'self'' was delivered in report-only mode, but does not specify a 'report-to'; the policy will have no effect."
];
const failures = [
  "Refused to execute a script because its hash, its nonce, or 'unsafe-inline' does not appear in the script-src directive of the Content Security Policy.",
  '[JavaScript Error: "Content-Security-Policy: The page’s settings blocked an inline script (script-src-elem) from being executed."]',
  "Refused to frame 'https://example.com/' because an ancestor violates the following Content Security Policy directive: \"frame-ancestors 'self'\".",
  'TypeError: report-only is not a function',
  'Uncaught Error: [Report Only] Refused to load',
  '',
  undefined
];

test('announcements of a policy that blocks nothing are recognised', () => {
  for (const text of reportOnly) assert.equal(isReportOnlyPolicyMessage(text), true, text);
});

test('enforced policy violations and ordinary errors stay failures', () => {
  for (const text of failures) assert.equal(isReportOnlyPolicyMessage(text), false, String(text));
});

test('the audit keeps the count visible and still fails on every other finding', () => {
  const audit = readFileSync('scripts/brain/quality/frontend-deep-audit.mjs', 'utf8');
  assert.match(audit, /report_only_policy_messages: evidence\.reduce/);
  assert.match(audit, /else localFailures\.push\(\{ type: 'console_error'/);
  assert.match(audit, /if \(failures\.length\) process\.exitCode = 1/);
  for (const type of ['page_error', 'request_failed', 'critical_http_error', 'horizontal_overflow']) assert.ok(audit.includes(type), type);
});

test('the policy header itself stays in place', () => {
  assert.match(readFileSync('_headers', 'utf8'), /Content-Security-Policy-Report-Only: script-src/);
});
