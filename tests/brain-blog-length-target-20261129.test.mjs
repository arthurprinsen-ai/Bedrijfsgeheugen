import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source=fs.readFileSync(new URL('../tools/content-growth/openai-approved-blog.mjs',import.meta.url),'utf8');

// The author model delivers well under the requested length (836 and 879 words
// when asked for 1100-1250), so the requested target keeps a margin above the gate.
test('requested length keeps a margin above the unchanged 900 word gate', ()=>{
  const target=Number(source.match(/Maak (\d{4})-\d{4} woorden \(toegestaan: 900-1500\)/)[1]);
  assert.ok(target>=1250);
  assert.match(source,/words < 900 \|\| words > 1500/);
});
