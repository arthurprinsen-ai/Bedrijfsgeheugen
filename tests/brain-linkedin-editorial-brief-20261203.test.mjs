import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { linkedinDailyTextStructure, linkedinTextEditorialBrief } from '../supabase/functions/_shared/linkedin-daily-text-structure.mjs';

test('daily text plans hand the editor eight actual post types with channel-specific objectives', () => {
  const personal = 'linkedin_personal';
  const company = 'linkedin_company';
  const dates = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];
  const briefs = [personal,company].flatMap(channel => dates.map(runDate => {
    const plan = linkedinDailyTextStructure({channel,runDate,experimentOwner:'NO_NEW_EXPERIMENT'});
    const brief = linkedinTextEditorialBrief(channel,plan);
    assert.equal(brief.delivery_format,'tekstpost');
    assert.match(brief.visual_layout,/witruimte/);
    assert.equal(brief.text_outline,plan.instruction);
    assert.equal(brief.measurement.includes('herleidbaar websitebezoek'),channel===company);
    return brief;
  }));
  assert.equal(new Set(briefs.map(brief => brief.content_type)).size,8);
});

test('the company copy experiment does not receive a competing outline', () => {
  const channel = 'linkedin_company';
  const plan = linkedinDailyTextStructure({channel,runDate:'2026-12-03',experimentOwner:'ORIGINAL_LINKEDIN_LOOP'});
  assert.equal(linkedinTextEditorialBrief(channel,plan).text_outline,null);
  assert.equal(linkedinTextEditorialBrief('blog',null),null);
});

test('the original writer receives the brief and records it as draft evidence', () => {
  const src = readFileSync(new URL('../supabase/functions/powerhouse-content-orchestrator/index.ts',import.meta.url),'utf8');
  assert.match(src,/linkedin_text_editorial_brief:textEditorialBrief/);
  assert.match(src,/linkedin_text_editorial_brief_draft:textEditorialBrief/);
  assert.match(src,/Bronregels en gecontroleerde tests hebben voorrang/);
});
