import test from 'node:test';
import assert from 'node:assert/strict';
import { pagePresentation } from '../portal-v2/page-shell.js';
import { listPortalGroups } from '../portal-v2/page-registry.js';
import { nativePageContent } from '../portal-v2/native-pages.js';
import { foldSections } from '../portal-v2/page-fold.js';
import { tap } from '../portal-v2/app-feel.js';

test('every page explains itself in plain words', () => {
  for (const { id } of listPortalGroups().flatMap(group => group.pages)) {
    const view = pagePresentation(id, {});
    if (!view) continue;
    assert.ok(view.description.length > 20, id);
    assert.doesNotMatch(view.description, /standaardonderdeel|Portal V2/, id);
  }
});

test('company situation shows no internal codes', () => {
  const text = JSON.stringify(nativePageContent('exit', {}).blocks.map(block => block.items));
  assert.doesNotMatch(text, /"unknown"|"cash"|"ansoff"|"os:/);
});

test('folding moves the original fields along instead of copying them', () => {
  // Kleine DOM: genoeg om te bewijzen dat dezelfde node verhuist.
  class Node { constructor(tag) { this.tagName = tag; this.childNodes = []; this.dataset = {}; this.listeners = {}; }
    append(...nodes) { for (const node of nodes) { node.parent?.childNodes.splice(node.parent.childNodes.indexOf(node), 1); node.parent = this; this.childNodes.push(node); } }
    get ownerDocument() { return { createElement: tag => new Node(tag) }; }
    addEventListener(type, fn) { this.listeners[type] = fn; } }
  const heading = new Node('h3'); heading.textContent = 'SWOT';
  const field = new Node('textarea'), section = new Node('section'), root = new Node('div');
  section.append(heading, field); section.querySelector = () => heading;
  root.append(section); root.querySelectorAll = () => [section];
  const open = new Map(), rules = [{ select: 'section', head: 'h3' }];
  assert.equal(foldSections(root, { pageId: 'p', open, rules }), 1);
  const details = section.childNodes[0];
  assert.equal(details.tagName, 'details');
  assert.equal(details.childNodes[1].childNodes.includes(field), true);
  assert.equal(details.open, false);
  details.open = true; details.listeners.toggle();
  assert.equal([...open.values()][0], true);
  assert.equal(foldSections(root, { pageId: 'p', open, rules }), 0);
});

test('a phone without vibration keeps working', () => {
  assert.equal(tap(10, {}), false);
  assert.equal(tap(10, { vibrate: () => { throw new Error('blocked'); } }), false);
  assert.equal(tap(10, { vibrate: () => true }), true);
});
