import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const agents=readFileSync(new URL('../AGENTS.md',import.meta.url),'utf8');

test('the mandatory playbook pointer stays at the very top of AGENTS.md',()=>{
  const at=agents.indexOf('docs/brain/groen-draaiboek.md');
  assert.ok(at>=0&&at<600,`pointer at ${at}`);
});
