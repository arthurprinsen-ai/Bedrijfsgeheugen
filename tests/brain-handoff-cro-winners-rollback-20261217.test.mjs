import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('the unapplied CRO winner migration is not left on main', () => {
  const files = fs.readdirSync(new URL('../supabase/migrations/', import.meta.url));
  assert.ok(!files.some((name) => name.startsWith('20261217100000_')));
});
