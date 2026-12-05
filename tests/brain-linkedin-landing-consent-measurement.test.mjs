import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const scriptUrl = '/assets/js/bg-landing-analytics.js';
const googleUrl = 'https://www.googletagmanager.com/gtag/js?id=G-912L0PB68G';
const disableKey = 'ga-disable-G-912L0PB68G';
const script = readFileSync(new URL('../assets/js/bg-landing-analytics.js', import.meta.url), 'utf8');

function landing(savedChoice) {
  const requests = [];
  const window = {
    location: new URL('https://www.bedrijfsgeheugen.nl/frisse-blik?utm_source=linkedin&utm_medium=organic_social&utm_campaign=powerhouse-test-linkedin-company'),
    localStorage: {
      getItem() {
        if (savedChoice instanceof Error) throw savedChoice;
        return savedChoice;
      }
    }
  };
  const document = {
    createElement(tag) { assert.equal(tag, 'script'); return {}; },
    head: { appendChild(tag) { requests.push(tag.src); } }
  };
  runInNewContext(script, { document, window });
  const commands = () => Array.from(window.dataLayer ?? [], entry => Array.from(entry));
  return { window, requests, commands };
}

test('absent, denied, or unavailable consent never loads the Google tag', () => {
  for (const savedChoice of [null, 'denied', new Error('Storage unavailable')]) {
    const { window, requests, commands } = landing(savedChoice);
    assert.equal(window[disableKey], true);
    assert.equal(window.gtag, undefined);
    assert.deepEqual(requests, []);
    window.bgSetLandingAnalyticsConsent('denied');
    assert.deepEqual(commands(), []);
    assert.deepEqual(requests, []);
  }
});

test('a late first opt-in starts one default page view on the original campaign page', () => {
  const { window, requests, commands } = landing(null);
  const campaignUrl = window.location.href;
  window.bgSetLandingAnalyticsConsent('granted');
  window.bgSetLandingAnalyticsConsent('granted');
  assert.equal(window.location.href, campaignUrl);
  assert.deepEqual(requests, [googleUrl]);
  assert.deepEqual(commands().map(command => command[0]), ['consent', 'consent', 'js', 'config', 'consent']);
  assert.equal(commands()[1][2].analytics_storage, 'granted');
  assert.equal(commands()[1][2].ad_storage, 'denied');
  assert.deepEqual(commands()[3], ['config', 'G-912L0PB68G']);
});

test('a stored grant starts the tag and revocation immediately disables collection', () => {
  const { window, requests, commands } = landing('granted');
  assert.deepEqual(requests, [googleUrl]);
  assert.equal(window[disableKey], false);
  window.bgSetLandingAnalyticsConsent('denied');
  window.gtag('event', 'scan_started');
  assert.equal(window[disableKey], true);
  assert.equal(commands().at(-1)[2].analytics_storage, 'denied');
  assert.equal(commands().some(command => command[0] === 'event'), false);
  window.bgSetLandingAnalyticsConsent('granted');
  assert.equal(window[disableKey], false);
  assert.equal(commands().filter(command => command[0] === 'config').length, 1);
  assert.deepEqual(requests, [googleUrl]);
});

test('both campaign pages use the same consent gate and have no eager Google tag', () => {
  for (const path of ['frisse-blik.html', 'zelfscan.html']) {
    const html = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
    assert.ok(html.includes(`<script src="${scriptUrl}"></script>`), path);
    assert.ok(html.includes('window.bgSetLandingAnalyticsConsent(state)'), path);
    assert.ok(!html.includes(googleUrl), path);
  }
});
