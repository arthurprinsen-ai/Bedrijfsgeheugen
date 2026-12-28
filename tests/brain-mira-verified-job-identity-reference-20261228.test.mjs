import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MIRA_MASTER_REFERENCE_ID,MIRA_MASTER_REFERENCE_URL,validMiraGenerationReference} from '../supabase/functions/_shared/mira-canonical-face.mjs';

const manifest={openart_reference_id:MIRA_MASTER_REFERENCE_ID,openart_reference_url:MIRA_MASTER_REFERENCE_URL,generation_mode:'image2video',openart_history_id:'kfSmcoTLPTq7hVQYthzE'};
test('the verified job carries the field that the database guard demands',()=>{
 const guard=readFileSync('supabase/migrations/20260929152922_instagram_canonical_mira_identity_guard_v1.sql','utf8');
 assert.match(guard,/identity_reference_id/);
 const router=readFileSync('supabase/functions/powerhouse-instagram-media-router/index.ts','utf8');
 assert.match(router,/status:'PROOF_VERIFIED'[^\n]*asset_manifest:\{\.\.\.manifest,identity_reference_id:MIRA_MASTER_REFERENCE_ID\}/);
});
test('another identity in the manifest is refused, never overwritten',()=>{
 assert.equal(validMiraGenerationReference(manifest),true);
 assert.equal(validMiraGenerationReference({...manifest,identity_reference_id:MIRA_MASTER_REFERENCE_ID}),true);
 assert.equal(validMiraGenerationReference({...manifest,identity_reference_id:'Jt5SWKRgyK3heTqEXH4w'}),false);
});
