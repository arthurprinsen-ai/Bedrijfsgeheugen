import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const generator = readFileSync('tools/bouw-v18-chrome-alles.mjs', 'utf8');
const loader = generator.match(/<script id="bg-defer-hero-video">([\s\S]*?)<\/script>/)[1];

function run({ visible, saveData = false }) {
  const source = { src: '', getAttribute: () => '/assets/hero-shanghai-v2.mp4', removeAttribute() {} };
  const calls = [];
  const video = {
    getClientRects: () => (visible ? [{}] : []),
    querySelectorAll: () => [source],
    load: () => calls.push('load'),
    play: () => { calls.push('play'); return Promise.resolve(); }
  };
  vm.runInNewContext(loader, {
    navigator: { connection: { saveData } },
    document: { readyState: 'complete', querySelectorAll: () => [video] },
    window: { addEventListener() {} }
  });
  return { src: source.src, calls };
}

test('a visible hero video still loads and plays after the page', () => {
  assert.deepEqual(run({ visible: true }), { src: '/assets/hero-shanghai-v2.mp4', calls: ['load', 'play'] });
});

test('a hidden hero video is never downloaded', () => {
  assert.deepEqual(run({ visible: false }), { src: '', calls: [] });
});

test('data saver keeps the poster', () => {
  assert.deepEqual(run({ visible: true, saveData: true }), { src: '', calls: [] });
});
