import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync('supabase/migrations/20270102173000_social_site_visits_view_v1.sql', 'utf8').replace(/--.*$/gm, '');

test('an automatic link check after publication is never counted as a possible visitor', () => {
  assert.match(sql, /between o\.published_at and o\.published_at \+ interval '5 minutes'/);
  assert.match(sql, /x\.device = 'desktop' and x\.pages = 1 and x\.depth = 0 and x\.seconds <= 15/);
  assert.match(sql, /at_time - fourth_back <= interval '1500 milliseconds'/);
  assert.match(sql, /then 'automatic_link_check' else 'not_ruled_out'/);
});

test('only a session with a dated post link can be excluded, so profile visits stay visible', () => {
  assert.match(sql, /case when x\.post_date is not null and \(/);
});

test('company and personal post links use the same dated campaign key', () => {
  const key = /powerhouse-(\d{4}-\d{2}-\d{2})-linkedin-(?:company|personal)/;
  assert.ok(sql.includes(String.raw`powerhouse-(\d{4}-\d{2}-\d{2})-linkedin-(?:company|personal)`));
  assert.equal('linkedin / organic_social / powerhouse-2026-12-28-linkedin-company'.match(key)[1], '2026-12-28');
  assert.equal('bedrijfsgeheugen / campaign_link / powerhouse-2027-01-05-linkedin-personal'.match(key)[1], '2027-01-05');
});

test('the read model writes nothing and is closed to public roles', () => {
  assert.doesNotMatch(sql, /insert into|update public|delete from|create table/i);
  assert.match(sql, /security_invoker=true/);
  assert.match(sql, /revoke all on public\.powerhouse_social_site_visits_v1 from public, anon, authenticated/);
  assert.match(sql, /grant select on public\.powerhouse_social_site_visits_v1 to service_role/);
});
