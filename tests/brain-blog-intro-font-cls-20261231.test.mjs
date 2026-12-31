import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../assets/rituals-belevenis.css', import.meta.url), 'utf8');
const build = readFileSync(new URL('../tools/bouw-v18-chrome-alles.mjs', import.meta.url), 'utf8');
test('standalone intro has stable system font, original width and font size', () => {
  const rule = css.match(/html body \.inhoud-kop \.intro\{([^}]+)\}/)?.[1];
  assert.ok(rule);
  assert.match(rule, /max-width:31\.625rem!important/);
  assert.match(rule, /font-size:1\.08rem!important/);
  assert.match(rule, /font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important/);
  assert.doesNotMatch(rule, /font-family:[^;]*Instrument Sans/);
});
test('native generated shell invalidates stylesheet cache without changing webfont swap', () => {
  assert.match(build, /rituals-belevenis\.css\?v=20261231a/);
  assert.match(css, /font-family:"Instrument Sans R"[^}]+font-display:swap/);
  assert.match(css, /font-family:"Fraunces R"[^}]+font-display:swap/);
});
