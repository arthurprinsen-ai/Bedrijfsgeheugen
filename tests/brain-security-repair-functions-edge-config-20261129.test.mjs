import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const config=fs.readFileSync('supabase/config.toml','utf8');
const names=["db-pooler-repair-v1", "db-recovery-inspect", "netlify-live-repair-inspector", "powerhouse-composio-instagram-auth-repair"];

for(const name of names){
  test(`${name} is declared with in-function server authorization`,()=>{
    const block=config.split(`[functions.${name}]`)[1]?.split('\n[')[0];
    assert.ok(block,'declared in supabase/config.toml');
    assert.match(block,/verify_jwt = false/);
    const source=fs.readFileSync(`supabase/functions/${name}/index.ts`,'utf8');
    assert.match(source,/await isAuthorized[A-Za-z]*Request\(/);
  });
}
