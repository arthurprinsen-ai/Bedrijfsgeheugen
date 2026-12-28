import test from 'node:test';
import assert from 'node:assert/strict';
import {MIRA_IDENTITY_MIN_CONFIDENCE,miraFaceProofValid} from '../supabase/functions/_shared/mira-canonical-face.mjs';
import {MIRA_FACE_GATE_MIN} from '../supabase/functions/_shared/mira-preventive-quality-recovery.mjs';

test('owner decision 28 Dec 2026 replaces 0.90: Mira face floor is 0.80 and still requires an explicit same-person match',()=>{
 assert.equal(MIRA_IDENTITY_MIN_CONFIDENCE,0.80);
 assert.equal(MIRA_FACE_GATE_MIN,0.80);
 const base={face_identity_match:true,face_identity_confidence:0.79};
 assert.equal(miraFaceProofValid({...base},'image'),false);
 assert.equal(miraFaceProofValid({...base,face_identity_match:false,face_identity_confidence:0.99},'image'),false);
});
