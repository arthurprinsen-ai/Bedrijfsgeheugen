import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { metAnalytics, TOESTEMMING_SRC } from '../tools/site-shell/analytics-sitebreed.mjs';

const measurementId = 'G-912L0PB68G';
const googleUrl = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
const disableKey = 'ga-disable-' + measurementId;
const source = readFileSync(new URL('../assets/stijl.js', import.meta.url), 'utf8');
// The sitewide builder uses this same first IIFE on generated routes.
const script = source.slice(source.indexOf('(function(){'), source.indexOf('})();') + 5);

function landing({ savedChoice, bootstrap = true, legacyTag = false } = {}) {
  const requests = [];
  const commands = [];
  const handlers = new Map();
  const storage = new Map([['bg_consent', savedChoice]]);
  const consentButton = id => ({ addEventListener(event, callback) { handlers.set(id + event, callback); } });
  const window = {
    location: new URL('https://www.bedrijfsgeheugen.nl/frisse-blik?utm_source=linkedin&utm_medium=organic_social&utm_campaign=powerhouse-test-linkedin-company'),
    localStorage: {
      getItem(key) {
        if (savedChoice instanceof Error) throw savedChoice;
        return storage.get(key);
      },
      setItem(key, value) { storage.set(key, value); }
    }
  };
  if (bootstrap) window.gtag = (...args) => commands.push(args);
  const document = {
    getElementById(id) { return id === 'bgCookie' ? null : consentButton(id); },
    addEventListener(event, callback) { handlers.set(event, callback); },
    querySelector(selector) {
      if (selector === 'meta[name="bg-ga4"]') return { getAttribute: () => measurementId };
      if (selector === 'script[src="' + googleUrl + '"]') return legacyTag ? {} : null;
      assert.fail('Unexpected selector ' + selector);
    },
    createElement(tag) { assert.equal(tag, 'script'); return {}; },
    head: { appendChild(tag) { requests.push(tag.src); } }
  };
  runInNewContext(script, { document, localStorage: window.localStorage, window });
  handlers.get('DOMContentLoaded')();
  return {
    window,
    requests,
    click: id => handlers.get(id + 'click')(),
    commands: () => Array.from(window.dataLayer ?? commands, entry => Array.from(entry))
  };
}

test('absent, denied, or unavailable consent never loads the Google tag', () => {
  for (const savedChoice of [null, 'denied', new Error('Storage unavailable')]) {
    const { window, requests, commands, click } = landing({ savedChoice });
    assert.deepEqual(requests, []);
    click('bgCookieDeny');
    assert.equal(window[disableKey], true);
    assert.deepEqual(requests, []);
    assert.equal(commands().some(command => command[0] === 'config'), false);
  }
});

test('first opt-in emits one config in the original campaign page after grant', () => {
  for (const bootstrap of [true, false]) {
    const { window, requests, commands, click } = landing({ bootstrap });
    const campaignUrl = window.location.href;
    click('bgCookieAccept');
    click('bgCookieAccept');
    assert.equal(window.location.href, campaignUrl);
    assert.deepEqual(requests, [googleUrl]);
    const consent = commands().findIndex(entry => entry[0] === 'consent' && entry[1] === 'update');
    const config = commands().findIndex(entry => entry[0] === 'config');
    assert.ok(consent >= 0 && config > consent);
    assert.equal(commands()[consent][2].analytics_storage, 'granted');
    assert.equal(commands()[consent][2].ad_storage, 'denied');
    assert.equal(commands()[config][1], measurementId);
    assert.equal(commands().filter(entry => entry[0] === 'config').length, 1);
  }
});

test('a stored grant starts the tag and revocation immediately disables collection', () => {
  const { window, requests, commands, click } = landing({ savedChoice: 'granted' });
  assert.deepEqual(requests, [googleUrl]);
  assert.equal(window[disableKey], false);
  click('bgCookieDeny');
  assert.equal(window[disableKey], true);
  assert.equal(commands().at(-1)[2].analytics_storage, 'denied');
  click('bgCookieAccept');
  assert.equal(window[disableKey], false);
  assert.equal(commands().filter(command => command[0] === 'config').length, 1);
  assert.deepEqual(requests, [googleUrl]);
});

test('an existing Google tag elsewhere is not initialized twice', () => {
  const { requests, commands, click } = landing({ legacyTag: true });
  click('bgCookieAccept');
  assert.deepEqual(requests, []);
  assert.equal(commands().filter(command => command[0] === 'config').length, 0);
});

test('both campaign source pages use the shared consent script without their legacy copies', () => {
  for (const path of ['frisse-blik.html', 'zelfscan.html']) {
    const html = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
    assert.ok(html.includes('<script src="/assets/stijl.js" defer></script>'), path);
    const built = metAnalytics(html, path);
    assert.ok(built.includes('/assets/stijl.js?v=20261205-consent"'), path);
    assert.equal(metAnalytics(built, path), built);
    assert.ok(html.includes('<meta name="bg-ga4" content="' + measurementId + '">'), path);
    assert.ok(!html.includes(googleUrl), path);
    assert.ok(!html.includes('function applyConsent('), path);
  }
});

test('the generated shell refreshes previously embedded consent assets exactly once', () => {
  const old = '<html><head><script src="https://www.bedrijfsgeheugen.nl/assets/toestemming.js?v=1" defer data-bg-toestemming></script></head><body></body></html>';
  const built = metAnalytics(old, 'frisse-blik.html');
  assert.ok(built.includes('src="' + TOESTEMMING_SRC + '"'));
  assert.ok(!built.includes('toestemming.js?v=1'));
  assert.equal(metAnalytics(built, 'frisse-blik.html'), built);
});
