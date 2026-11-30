import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sweep = fs.readFileSync('tools/site-shell/website-cross-browser-assurance.mjs', 'utf8');
const drawer = sweep.slice(sweep.indexOf("interaction.assert==='mobile_drawer_visible'"), sweep.indexOf("interaction.assert==='knowledge_slider_native'"));

test('sweep closes the mobile menu with the same toggle that opens it', () => {
  assert.equal(drawer.match(/trigger\.click\(\)/g).length, 2);
  assert.doesNotMatch(drawer, /no independent close control/);
  assert.match(drawer, /mobile menu has a duplicate close control/);
});

test('sweep still proves the menu closed and measures the header after a settled scroll', () => {
  assert.match(drawer, /mobile menu remained expanded after close/);
  assert.match(drawer, /mobile menu remained visible after close/);
  assert.match(drawer, /behavior:'instant'[\s\S]*requestAnimationFrame[\s\S]*getBoundingClientRect/);
});
