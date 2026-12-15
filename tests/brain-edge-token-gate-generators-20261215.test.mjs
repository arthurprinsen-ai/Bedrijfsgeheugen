import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fns = ['bg-bedrijfsnieuws', 'bg-native-content-generate'];

test('both generators validate the scheduler token before any paid work', () => {
  for (const f of fns) {
    const s = readFileSync(`supabase/functions/${f}/index.ts`, 'utf8');
    const gateAt = s.indexOf("req.headers.get('x-powerhouse-token') !== expectedToken");
    assert.ok(gateAt > -1, `${f} has a token gate`);
    assert.match(s, /powerhouse_daily_scheduler_token/);
    assert.match(s, /error: 'UNAUTHORIZED' \}, 401/);
    for (const paid of ["brain_ai_governance_registry", "api.tavily.com", "api.notion.com", "api.openai.com"]) {
      const at = s.indexOf(paid);
      if (at > -1) assert.ok(gateAt < at, `${f}: gate comes before ${paid}`);
    }
  }
});

test('config.toml declares both functions with the deployed verify_jwt=false', () => {
  const c = readFileSync('supabase/config.toml', 'utf8');
  for (const f of fns) {
    const block = c.slice(c.indexOf(`[functions.${f}]`));
    assert.ok(c.includes(`[functions.${f}]`), `${f} declared`);
    assert.match(block.slice(0, 200), /verify_jwt = false/);
    assert.match(block.slice(0, 220), new RegExp(`entrypoint = "./functions/${f}/index.ts"`));
  }
});

test('migration re-points only the two raw cron jobs to bg_roep_functie and keeps schedules', () => {
  const m = readFileSync('supabase/migrations/20261215150000_bg_token_gated_generator_crons_v1.sql', 'utf8');
  assert.match(m, /bg-inhaakpost-genereren/);
  assert.match(m, /bg-bedrijfsnieuws-werkdagen/);
  assert.match(m, /bg_roep_functie\('bg-native-content-generate'\)/);
  assert.match(m, /bg_roep_functie\('bg-bedrijfsnieuws'\)/);
  assert.ok(!/schedule\s*:=/.test(m), 'schedules untouched');
  assert.ok(!/migration-history/.test(m));
});

test('migration lock row is recorded after provider readback', () => {
  const lock = readFileSync('supabase/migration-history.lock.json', 'utf8');
  assert.equal(lock.includes('"version": "20261215150000"'), true);
  assert.equal(lock.includes('bg_token_gated_generator_crons_v1'), true);
});
