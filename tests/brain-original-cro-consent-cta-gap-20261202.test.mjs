import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const candidate = read('supabase/migrations/20261202184500_original_cro_consent_cta_gap_v1.sql');
const original = read('supabase/migrations/20261117162500_powerhouse_cro_site_social_diagnostics_v1.sql');
const originalView = original.slice(original.indexOf('CREATE OR REPLACE VIEW'), original.indexOf('REVOKE ALL')).trim();

test('the existing diagnostic only uses consented clicks for CTA-gap decisions', () => {
  const predicate = 'r.consented_click_events_7d>0 AND coalesce(g.cta_events_7d,0)=0';
  assert.equal(candidate.split(predicate).length - 1, 3);
  assert.match(candidate, /is_robot IS FALSE AND toestemming IS TRUE AND gebeurtenis='klik'/);
  assert.doesNotMatch(candidate, /r\.nonrobot_click_events_7d\s*>\s*0/);
});

test('the original view identity, columns, privacy guard and low-sample threshold are preserved', () => {
  const candidateView = candidate.slice(candidate.indexOf('CREATE OR REPLACE VIEW'), candidate.indexOf('REVOKE ALL')).trim();
  const normalized = candidateView.replaceAll('r.consented_click_events_7d>0', 'r.nonrobot_click_events_7d>0');
  assert.equal(normalized, originalView);
  const acl = candidate.slice(candidate.indexOf('REVOKE ALL')).trim();
  const originalAcl = original.slice(original.indexOf('REVOKE ALL'), original.indexOf('COMMENT ON VIEW')).trim();
  assert.equal(acl, originalAcl);
  assert.doesNotMatch(candidate, /cron\.|CREATE\s+(TABLE|FUNCTION|TRIGGER)/i);
});
