import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { HISTORICAL, partitionBackendTests } from '../tools/ci/brain-backend-migration-aware-tests.mjs';

const workflow = await readFile('.github/workflows/unified-brain-delivery.yml', 'utf8');

test('backend lane executes tests/supabase-* because they are classified as backend', async () => {
  assert.match(
    workflow,
    /node tools\/ci\/brain-backend-migration-aware-tests\.mjs[^\n]*tests\/supabase-\*\.test\.mjs/,
    'backend lane must pass every tests/supabase-* test it classifies to the migration-aware runner',
  );
  const files = (await readdir('tests')).filter(f => /^(canonical-|agent-fabric|brain-|supabase-|cost-).*\.test\.mjs$/.test(f) || f === 'powerhouse-runtime-action-learning-api.test.mjs').map(f => 'tests/'+f);
  const {history,candidate} = partitionBackendTests(files);
  const supplied = files.filter(f => f.startsWith('tests/supabase-'));
  assert.ok(supplied.length > 0, 'Supabase test inventory must not be empty');
  assert.deepEqual([...history,...candidate].filter(f=>f.startsWith('tests/supabase-')).sort(), supplied.sort());
  for (const f of supplied) {
    assert.equal(Number(history.includes(f))+Number(candidate.includes(f)),1,'Every Supabase test must be scheduled exactly once: '+f);
    assert.equal(history.includes(f),HISTORICAL.includes(f));
  }
});
