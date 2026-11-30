import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const names=['db-pooler-repair-v1','db-recovery-inspect','netlify-live-repair-inspector','powerhouse-composio-instagram-auth-repair'];

for(const name of names){
  test(`${name} has no jsr import and keeps its server authorization`,()=>{
    const source=fs.readFileSync(`supabase/functions/${name}/index.ts`,'utf8');
    assert.doesNotMatch(source,/["']jsr:/);
    assert.match(source,/await isAuthorized[A-Za-z]*Request\(/);
  });
}
