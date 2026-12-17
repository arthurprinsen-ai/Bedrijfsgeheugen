import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const publisher = fs.readFileSync('supabase/functions/powerhouse-social-publisher/index.ts', 'utf8');
const loop = fs.readFileSync('supabase/functions/powerhouse-content-loop/index.ts', 'utf8');

test('content loop calls lease repair before preparation', () => {
  const repair = loop.indexOf("mode:'recover_only'");
  assert.ok(repair > 0);
  assert.ok(repair < loop.indexOf("mode:'prepare_only'"));
});

test('recover_only returns before any review, provider read or create', () => {
  const branch = publisher.indexOf("if (mode === 'recover_only')");
  assert.ok(branch > 0);
  assert.ok(branch < publisher.indexOf("from('bg_integrations')", branch));
  const body = publisher.slice(branch, publisher.indexOf('\n  }', branch));
  assert.match(body, /recoverExpiredLinkedInPublicationAuthority\(db,runDate,channels\)/);
  assert.match(body, /return json/);
});
