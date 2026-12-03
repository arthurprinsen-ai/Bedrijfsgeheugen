import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spaceDenseLinkedInParagraphs } from '../supabase/functions/_shared/linkedin-readable-commentary.mjs';

const dense = [
  'Bij een dashboard bepaal ik eerst welke beslissing de lezer met dat dashboard moet kunnen nemen.',
  'Daarna kies ik samen met de analist twee invoersituaties die sterk van elkaar verschillen.',
  'Voor de data-engineer is het belangrijk om de beschikbaarheid, herkomst en actualiteit van de cijfers helder te krijgen.',
  'Ik zou beide rollen een aparte checklist geven en aan het eind samen één echte overgang bespreken.',
  'Zo kan iedereen vooraf zien welk bewijs voor een volgende stap nodig is en waar nog onzekerheid zit.'
].join(' ');
const whitespace = value => value.replace(/\s+/g, ' ');

test('dense copy gains paragraph breaks while preserving its words and punctuation', () => {
  const spaced = spaceDenseLinkedInParagraphs(dense);
  assert.match(spaced, /\n\n/);
  assert.equal(whitespace(spaced), dense);
  assert.equal(spaceDenseLinkedInParagraphs(spaced), spaced);
});

test('short intentionally spaced text and URL retain exact bytes', () => {
  const original = 'Regel een.\r\n\r\nEen link volgt.\r\nhttps://www.bedrijfsgeheugen.nl/';
  assert.equal(spaceDenseLinkedInParagraphs(original), original);
});

test('normal LinkedIn generation and revisions format before review and hashing', () => {
  const source = readFileSync(new URL('../supabase/functions/powerhouse-content-orchestrator/index.ts', import.meta.url), 'utf8');
  assert.ok(source.includes('const spaced=spaceDenseLinkedInParagraphs(original)'));
  assert.ok(source.indexOf('bodyText = compactLinkedInCommentary(bodyText)') < source.indexOf('const finalTextHash = await digest(bodyText)'));
  assert.equal(source.match(/compactLinkedInCommentary\(clean\(revision\?\.body\)\)/g)?.length, 2);
  assert.match(source, /personalObservational\?linkedinLoop\?\.personal_observational_analysis:null/);
});
