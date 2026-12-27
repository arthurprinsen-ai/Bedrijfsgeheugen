// A report-only Content Security Policy blocks nothing: the browser only announces what a
// stricter policy would refuse. tests/brain-security-csp-web-boundary-20261120.test.mjs
// requires that header, so its announcements are inventory, not runtime failures.
// Every other console error, including a violation of an enforced policy, stays a failure.
const REPORT_ONLY = [
  /^\[Report Only\] Refused to /,
  /^\[JavaScript Error: "Content-Security-Policy: \(Report-Only policy\) /,
  /^The Content Security Policy '[^\n]*' was delivered in report-only mode, but does not specify a 'report-to'/
];

export function isReportOnlyPolicyMessage(text) {
  return typeof text === 'string' && REPORT_ONLY.some(pattern => pattern.test(text));
}
