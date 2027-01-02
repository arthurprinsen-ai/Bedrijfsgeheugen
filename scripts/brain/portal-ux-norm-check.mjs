#!/usr/bin/env node
// Website UX agent: applies docs/brain/portaal-ux-norm.md to every portal page.
// Runs inside the existing daily self evolution. Read-only; a violation fails the step.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { pagePresentation } from '../../portal-v2/page-shell.js';
import { listPortalGroups } from '../../portal-v2/page-registry.js';
import { emptyStateCopy } from '../../portal-v2/page-metrics.js';
import { PAGE_NAVIGATION } from '../../portal-v2/native-pages.js';
import { attentionItems, pushMessage } from '../../portal-v2/attention.mjs';
import { pickDutchVoice } from '../../portal-v2/read-aloud.js';
import { DEFAULT_AGENT_TEAM } from '../../platform/agents/agent-team.mjs';

export const JARGON = /runtime-evidence|tenant-scoped|recovery obligation|root cause|Native Portal|\boutcomes?\b|containment/i;
const OWNER = 'agent-website-ux';

export function checkPortalUxNorm({
  pages = listPortalGroups().flatMap(group => group.pages),
  navigation = PAGE_NAVIGATION,
  present = id => pagePresentation(id, {}),
  html = readFileSync('portal-v2/index.html', 'utf8'),
  css = readFileSync('portal-v2/rituals-belevenis.css', 'utf8'),
  heartbeat = readFileSync('netlify/functions/powerhouse-commercial-heartbeat-background.mjs', 'utf8'),
  message = pushMessage, pickVoice = pickDutchVoice
} = {}) {
  const violations = [];
  const known = new Set(pages.map(page => page.id));
  for (const { id } of pages) {
    const view = present(id);
    if (!view) continue;
    if (!String(view.description || '').trim()) violations.push({ rule: 'page-explains-itself', page: id, text: view.title });
    for (const text of [view.title, view.description, view.evidenceLabel, emptyStateCopy(id)])
      if (JARGON.test(String(text))) violations.push({ rule: 'plain-language', page: id, text: String(text) });
  }
  for (const [id, [, steps]] of Object.entries(navigation)) for (const [label, target] of steps) {
    if (!known.has(target)) violations.push({ rule: 'known-destination', page: id, text: target });
    if (JARGON.test(label)) violations.push({ rule: 'plain-language', page: id, text: label });
  }
  if (/id="portalPeriod"/.test(html)) violations.push({ rule: 'no-idle-control', page: 'overzicht', text: 'portalPeriod' });
  for (const file of ['functional-suite.css', 'semantic-parity.css'])
    if (!html.includes(`./${file}`)) violations.push({ rule: 'styles-linked', page: '*', text: file });
  for (const grid of ['pvnative', 'v2workspacecontent'])
    if (!new RegExp(`\\.${grid}\\{[^}]*minmax\\(0,\\s*1fr\\)`).test(css)) violations.push({ rule: 'fits-phone', page: '*', text: grid });
  // Signals and voice: run the real functions with a marked customer and see whether the mark leaks.
  const mark = 'Klant Proefnaam';
  const waiting = attentionItems({ portal: { tasks: { items: [{ id: '1', title: mark, due: '2027-01-01' }] } } }, { today: '2027-01-02' });
  const lockScreen = message(waiting);
  if (waiting.length !== 1 || lockScreen?.count !== 1) violations.push({ rule: 'signal-counts-what-waits', page: '*', text: String(lockScreen?.count) });
  if (JSON.stringify(lockScreen || {}).includes(mark)) violations.push({ rule: 'lock-screen-shows-no-customer-detail', page: '*', text: 'pushMessage' });
  if (message([])) violations.push({ rule: 'nothing-waiting-is-no-message', page: '*', text: 'pushMessage' });
  if (!/await sendPhoneSignals\(\)/.test(heartbeat)) violations.push({ rule: 'signals-use-existing-heartbeat', page: '*', text: 'powerhouse-commercial-heartbeat-background' });
  if (pickVoice([{ lang: 'nl-NL', localService: false }])) violations.push({ rule: 'voice-stays-on-device', page: '*', text: 'pickDutchVoice' });
  return { pagesChecked: pages.length, violations };
}

export function buildReceipt(result, { now = new Date().toISOString(), env = process.env } = {}) {
  const bound = DEFAULT_AGENT_TEAM.find(agent => agent.id === OWNER)?.playbooks.includes('portal-page-ux-norm-check') === true;
  return {
    contract: 'portal-ux-norm-check-v1', owner: OWNER, ownerBound: bound, norm: 'docs/brain/portaal-ux-norm.md',
    appliedAt: now, runId: env.GITHUB_RUN_ID || null, event: env.GITHUB_EVENT_NAME || null, sha: env.GITHUB_SHA || null,
    status: bound && result.violations.length === 0 ? 'APPLIED_NO_VIOLATION' : 'VIOLATION',
    ...result,
    notMeasuredHere: ['phone layout in a browser', 'screen reader use', 'entrepreneur task success']
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const receipt = buildReceipt(checkPortalUxNorm());
  const file = 'artifacts/quality/portal-ux-norm.json';
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(receipt, null, 2)}\n`);
  console.log(JSON.stringify(receipt));
  if (receipt.status !== 'APPLIED_NO_VIOLATION') process.exitCode = 1;
}
