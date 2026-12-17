import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('public i18n behavior changes rotate the runtime asset identity',()=>{
  const apply=readFileSync('tools/site-shell/apply-i18n.mjs','utf8');
  const runtime=readFileSync('assets/js/i18n.js','utf8');
  const skill=readFileSync('.agents/skills/powerhouse-green-assurance/SKILL.md','utf8');
  assert.match(apply,/const I18N_ASSET_VERSION = 'cms-i18n-20261216-\d+';/);
  assert.doesNotMatch(apply,/cms-i18n-20260929-5/);
  assert.match(runtime,/location\.assign\(/);
  assert.match(runtime,/event\.preventDefault\(\)/);
  assert.match(skill,/i18n-runtime-cache-bust-v1/);
});

const runtimeSource = readFileSync('assets/js/i18n.js', 'utf8');
const start = runtimeSource.indexOf('  const NON_PAGE_PREFIXES');
const end = runtimeSource.indexOf('  function syncInternalLinks');
const localize = vm.runInNewContext(`(() => {
  const NL_ONLY_UTILITY_ROUTES = new Set();
  const NL_ONLY_AI_MODEL_ROUTES = new Set();
  const normalizeRouteKey = route => route.replace(/\\/+$/, '') || '/';
  const normalizeLocale = value => value;
${runtimeSource.slice(start, end)}
  return localizedInternalHref;
})()`, { URL, location: new URL('https://www.bedrijfsgeheugen.nl/en/ai-governance') });

test('English pages keep links into the signed-in portal app unprefixed', () => {
  assert.equal(localize('https://www.bedrijfsgeheugen.nl/portaal/demo?klant=demo', 'en'), 'https://www.bedrijfsgeheugen.nl/portaal/demo?klant=demo');
  assert.equal(localize('/portaal', 'en'), '/portaal');
});

test('the public portal demo page still has its English twin', () => {
  assert.equal(localize('/portaal-demo', 'en'), '/en/portaal-demo');
});
