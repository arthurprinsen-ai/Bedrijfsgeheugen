import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sql = fs.readFileSync(new URL('../supabase/migrations/20261217110000_powerhouse_handoff_watch_v1.sql', import.meta.url), 'utf8')
  .replace(/--.*$/gm, '');

test('a handoff that stops producing is reported as a failure', () => {
  assert.match(sql, /jsonb_array_length\(v_lost\) > 0 then 'fout'/);
  assert.match(sql, /interval '14 days'/);
});

test('the watch runs hourly and is not callable by public roles', () => {
  assert.match(sql, /cron\.schedule\('powerhouse-handoff-watch-hourly-v1', '23 \* \* \* \*'/);
  assert.match(sql, /revoke all on function public\.powerhouse_handoff_watch_v1\(\) from public, anon, authenticated/);
});

test('the watch only observes and writes nothing but its health row', () => {
  const writes = [...sql.matchAll(/\b(insert into|update|delete from)\s+public\.(\w+)/g)].map((m) => m[2]);
  assert.deepEqual(writes, ['bg_gezondheid']);
});

test('migration is recorded in the lock after production readback', () => {
  const lock = JSON.parse(fs.readFileSync(new URL('../supabase/migration-history.lock.json', import.meta.url), 'utf8'));
  assert.ok(JSON.stringify(lock).includes('"name":"powerhouse_handoff_watch_v1","version":"20261217110000"'));
});
