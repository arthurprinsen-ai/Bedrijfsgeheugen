import test from 'node:test';
import assert from 'node:assert/strict';
import { pickDutchVoice, spokenText, chunkText, createReader } from '../portal-v2/read-aloud.js';
import { pageTitle, shouldMoveFocus } from '../portal-v2/screen-reader-support.js';

const local = { name: 'Ellen', lang: 'nl_BE', localService: true };
const home = { name: 'Xander', lang: 'nl_NL', localService: true };
const remote = { name: 'Extern', lang: 'nl-NL', localService: false };

function fakeSpeech() {
  const said = []; let current = null;
  class Utterance { constructor(text) { this.text = text; } }
  const synth = { speak(item) { current = item; said.push(item.text); }, cancel() { const old = current; current = null; old?.onerror?.({ error: 'canceled' }); } };
  return { said, synth, Utterance, finish() { const old = current; current = null; old?.onend?.(); } };
}

test('customer text is only ever spoken by a Dutch voice on the device itself', () => {
  assert.equal(pickDutchVoice([remote]), null);
  assert.equal(pickDutchVoice([{ lang: 'en-US', localService: true }, { lang: 'nl-NL' }]), null);
  assert.equal(pickDutchVoice([remote, local]), local);
  assert.equal(pickDutchVoice([remote, local, home]), home);
});

test('symbols are dropped and an unknown value is spoken as unknown', () => {
  assert.equal(spokenText('—'), 'nog niet bekend');
  assert.equal(spokenText('🎙 Open taken →'), 'Open taken');
  assert.equal(spokenText('Omzet 4.200.000'), 'Omzet 4.200.000');
});

test('long text is cut into short parts without losing a word', () => {
  const text = `${'Een zin over je bedrijf. '.repeat(30)}${'woord '.repeat(120)}`.trim();
  const parts = chunkText(text, 220);
  assert.ok(parts.every(part => part.length <= 220));
  assert.equal(parts.join(' ').replace(/\s+/g, ' '), text.replace(/\s+/g, ' '));
});

test('pause repeats the current part, stop ends everything and never restarts', () => {
  const speech = fakeSpeech(), states = [], marks = [];
  const reader = createReader({ ...speech, onState: state => states.push(state), onBlock: element => marks.push(element) });
  const blocks = [{ element: 'a', text: 'Eerste.' }, { element: 'b', text: 'Tweede.' }, { element: 'c', text: 'Derde.' }];
  assert.equal(reader.start(blocks, home), true);
  speech.finish();
  reader.pause(); speech.finish();
  assert.deepEqual(speech.said, ['Eerste.', 'Tweede.']);
  reader.resume();
  assert.deepEqual(speech.said, ['Eerste.', 'Tweede.', 'Tweede.']);
  reader.stop(); speech.finish();
  assert.equal(speech.said.length, 3);
  assert.equal(reader.state(), 'stil');
  assert.equal(marks.at(-1), null);
  assert.equal(reader.start(blocks, null), false);
});

test('a page change gets its own title and moves focus, first load and menus do not', () => {
  assert.equal(pageTitle('Actieve acties'), 'Actieve acties · Bedrijfsgeheugen');
  assert.equal(shouldMoveFocus({ previous: 'overzicht', target: 'actieve-acties' }), true);
  assert.equal(shouldMoveFocus({ previous: 'overzicht', target: 'overzicht' }), false);
  assert.equal(shouldMoveFocus({ previous: 'overzicht', target: 'hub:besturen' }), false);
  assert.equal(shouldMoveFocus({ target: 'roadmap' }), false);
});
