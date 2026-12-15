import test from 'node:test';
import assert from 'node:assert/strict';
import { metaContent } from '../tools/content-growth/seo-meta-parse.mjs';

test('an apostrophe inside a double-quoted description does not cut it short', () => {
  assert.equal(metaContent(`<meta name="description" content="Here's how it works, doesn't it?">`), "Here's how it works, doesn't it?");
});

test('single-quoted values and entities are read once', () => {
  assert.equal(metaContent(`<meta name='description' content='Say "hi" &amp; go'>`), 'Say "hi" & go');
  assert.equal(metaContent('<meta name="description" content="A &amp;amp; B">'), 'A &amp; B');
});

test('a tag without content gives an empty string', () => {
  assert.equal(metaContent('<meta name="description">'), '');
});
