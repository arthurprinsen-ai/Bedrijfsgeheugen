import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pagePresentation } from '../portal-v2/page-shell.js';
import { listPortalGroups } from '../portal-v2/page-registry.js';
import { emptyStateCopy } from '../portal-v2/page-metrics.js';
import { PAGE_NAVIGATION } from '../portal-v2/native-pages.js';

const pages = listPortalGroups().flatMap(group => group.pages);
const JARGON = /runtime-evidence|tenant-scoped|recovery obligation|root cause|Native Portal|\boutcomes?\b|containment/i;

test('every portal page introduces itself in plain language', () => {
  for (const { id } of pages) {
    const view = pagePresentation(id, {});
    if (!view) continue;
    for (const text of [view.title, view.description, view.evidenceLabel, emptyStateCopy(id)]) assert.doesNotMatch(String(text), JARGON, `${id}: ${text}`);
  }
});

test('next steps name a destination that exists and contain no jargon', () => {
  const known = new Set(pages.map(page => page.id));
  for (const [id, [, steps]] of Object.entries(PAGE_NAVIGATION)) {
    for (const [label, target] of steps) {
      assert.ok(known.has(target), `${id} verwijst naar onbekende pagina ${target}`);
      assert.doesNotMatch(label, JARGON, `${id}: ${label}`);
    }
  }
});

test('the portal offers no control without a consumer', () => {
  const index = readFileSync('portal-v2/index.html', 'utf8');
  assert.doesNotMatch(index, /id="portalPeriod"/);
});

test('detail columns can never grow wider than the screen', () => {
  const css = readFileSync('portal-v2/rituals-belevenis.css', 'utf8');
  for (const grid of ['pvnative', 'v2workspacecontent']) {
    const rule = css.match(new RegExp(`\\.${grid}\\{([^}]*)\\}`));
    assert.match(rule?.[1] || '', /minmax\(0,\s*1fr\)/, grid);
  }
});

test('input lists are styled and never show an internal field id', async () => {
  const index = readFileSync('portal-v2/index.html', 'utf8');
  for (const file of ['functional-suite.css', 'semantic-parity.css']) assert.ok(index.includes(`./${file}`), `${file} wordt niet geladen`);
  for (const file of ['functional-suite', 'full-company-input', 'company-input']) {
    assert.doesNotMatch(readFileSync(`portal-v2/modules/${file}.js`, 'utf8'), /<small>[^<]*legacyFieldId[^<]*<\/small>/, file);
  }
});

test('every canvas field has an accessible name', () => {
  const source = readFileSync('portal-v2/modules/canvas-workspace.js', 'utf8');
  assert.match(source, /data-canvas-cell=[^>]*aria-label=/);
});
