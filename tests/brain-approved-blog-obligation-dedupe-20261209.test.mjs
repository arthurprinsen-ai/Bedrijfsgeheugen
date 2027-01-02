import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesOpenObligation, describeBlockingCandidates} from '../scripts/ci/approved-blog-obligation-dedupe.mjs';
const id='approved-central-blog|native-brain-blog:2026-11-30:sample|428da36a-ac8a-819f-98f4-eb659182f85c';
const p=(number, ref, oid=id)=>({number,head:{ref},body:'Obligation-ID: '+oid});
test('new obligation passes',()=>assert.deepEqual(matchesOpenObligation([[]],id,'new'),[]));
test('exact source identity blocks other open branch',()=>assert.throws(()=>matchesOpenObligation([[p(6293,'original')]],id,'new'),/BLOCKED_DUPLICATE_OBLIGATION/));
test('same branch retry idempotent',()=>assert.equal(matchesOpenObligation([[p(6293,'original')]],id,'original').length,1));
test('later page checked',()=>assert.throws(()=>matchesOpenObligation([[p(1,'x','other')],[p(6293,'original')]],id,'new'),/BLOCKED_DUPLICATE_OBLIGATION/));
test('multiple candidates blocked',()=>assert.throws(()=>matchesOpenObligation([[p(6293,'original'),p(6396,'new')]],id,'new'),/BLOCKED_DUPLICATE_OBLIGATION/));
test('malformed provider response blocked',()=>assert.throws(()=>matchesOpenObligation([{}],id,'new'),/PAGE_INVALID/));
test('blocked message names the stuck candidate age and lease',()=>{
  const pr={...p(6549,'original'),created_at:'2026-12-18T14:02:48Z',body:'Obligation-ID: '+id+'\nWriter-Lease-State: TERMINAL_DELIVERY'};
  assert.throws(()=>matchesOpenObligation([[pr]],id,'new',Date.parse('2027-01-02T06:00:00Z')),/BLOCKED_DUPLICATE_OBLIGATION:6549 existing_candidate #6549 age_days=14 lease=TERMINAL_DELIVERY; recover that PR/);
});
test('missing creation time is reported as unknown, never as zero',()=>assert.match(describeBlockingCandidates([p(1,'x')],0),/age_days=unknown lease=none/));
