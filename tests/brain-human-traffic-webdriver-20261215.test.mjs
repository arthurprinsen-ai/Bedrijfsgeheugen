import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { METING_SRC } from '../tools/site-shell/analytics-sitebreed.mjs';

const src = readFileSync('assets/meting.js', 'utf8');

function run(navigatorOverrides) {
  const sent = [];
  const store = {};
  const noop = () => {};
  const win = { location: { pathname: '/', search: '', hostname: 'www.bedrijfsgeheugen.nl' } };
  const ctx = {
    window: win,
    navigator: { ...navigatorOverrides },
    document: { referrer: '', addEventListener: noop, querySelectorAll: () => [], documentElement: {}, body: {}, readyState: 'complete' },
    location: win.location,
    sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    localStorage: { getItem: () => null, setItem: noop },
    fetch: (...a) => { sent.push(a); return Promise.resolve({ ok: false }); },
    setTimeout: noop, clearTimeout: noop, setInterval: noop,
    addEventListener: noop, crypto: { randomUUID: () => 'x' }, console,
  };
  ctx.window.addEventListener = noop;
  vm.createContext(ctx);
  try { vm.runInContext(src, ctx); } catch { /* DOM stubs are minimal; only the guard matters */ }
  return { installed: Boolean(ctx.window.__bgMeting) };
}

test('automation (navigator.webdriver) is never measured', () => {
  assert.equal(run({ webdriver: true }).installed, false);
});

test('a normal browser still installs the measurement', () => {
  assert.equal(run({ webdriver: false }).installed, true);
});

test('script version was bumped so cached clients load the guard', () => {
  assert.match(METING_SRC, /meting\.js\?v=(?:[6-9]|\d{2,})$/);
});
