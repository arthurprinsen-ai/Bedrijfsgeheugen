import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {noPublishDecisionHeld} from '../supabase/functions/powerhouse-instagram-media-router/preflight-write.mjs';

const decided=(extra={},evidence={})=>({status:'SKIPPED',...extra,
  evidence:{decision:'NO_PUBLISH',decision_code:'REPEATED_SCENE_HOLD_NO_DISTINCT_START_IMAGE',veto:{active:true},...evidence}});

test('a complete no-publish decision is left alone by the heartbeat',()=>{
  assert.equal(noPublishDecisionHeld(decided()),true);
});
test('an open, blocked or incomplete item is still reported as blocked',()=>{
  assert.equal(noPublishDecisionHeld(decided({status:'BLOCKED'})),false);
  assert.equal(noPublishDecisionHeld(decided({status:'PLANNED'})),false);
  assert.equal(noPublishDecisionHeld(decided({},{decision_code:' '})),false);
  assert.equal(noPublishDecisionHeld(decided({},{veto:{active:false}})),false);
  assert.equal(noPublishDecisionHeld(decided({},{decision:null})),false);
  assert.equal(noPublishDecisionHeld(null),false);
});
test('the heartbeat returns on a recorded decision before it can set BLOCKED',()=>{
  const source=fs.readFileSync(new URL('../supabase/functions/powerhouse-instagram-media-router/index.ts',import.meta.url),'utf8');
  const guard=source.indexOf('if(!verifiedMedia&&noPublishDecisionHeld(ob))return json(');
  const blockedWrites=[...source.matchAll(/from\('content_publication_obligations'\)\.update\(\{status:'BLOCKED'/g)];
  assert.ok(guard>0);
  assert.equal(blockedWrites.length,1);
  assert.ok(guard<blockedWrites[0].index);
});
