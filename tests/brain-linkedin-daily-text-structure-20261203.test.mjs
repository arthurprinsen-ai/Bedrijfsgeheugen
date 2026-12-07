import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { linkedinDailyTextStructure } from '../supabase/functions/_shared/linkedin-daily-text-structure.mjs';

test('daily text plans vary by Amsterdam date and keep each channel its own voice', () => {
  const dates = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];
  const keys = channel => dates.map(runDate => linkedinDailyTextStructure({channel,runDate,experimentOwner:'NO_NEW_EXPERIMENT'}).key);
  assert.equal(new Set(keys('linkedin_personal')).size, 4);
  assert.equal(new Set(keys('linkedin_company')).size, 4);
  assert.equal(keys('linkedin_company').filter(key => keys('linkedin_personal').includes(key)).length, 0);
});

test('invalid inputs and active company copy experiments do not get a competing text treatment', () => {
  const opts = {channel:'linkedin_company',runDate:'2026-12-03'};
  for (const experimentOwner of ['ORIGINAL_LINKEDIN_LOOP', 'EXISTING_MEASURED_CHALLENGER', 'EXISTING_DAILY_EXPLORATION']) {
    assert.equal(linkedinDailyTextStructure({...opts,experimentOwner}), null);
  }
  assert.equal(linkedinDailyTextStructure({...opts,channel:'blog'}),null);
  assert.equal(linkedinDailyTextStructure({...opts,channel:'linkedin_personal',runDate:'2026-02-31'}),null);
});

test('the original generator uses the draft structure before final review and records only draft metadata', () => {
  const source = readFileSync(new URL('../supabase/functions/powerhouse-content-orchestrator/index.ts',import.meta.url),'utf8');
  assert.match(source, /dailyTextStructure\.instruction/);
  assert.match(source, /daily_text_structure_draft:dailyTextStructure\?\.key\|\|null/);
  assert.doesNotMatch(source, /Vaste verhaallijn: wat wilde ik bereiken/);
});
