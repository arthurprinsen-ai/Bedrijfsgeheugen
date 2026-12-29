import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync('supabase/functions/powerhouse-social-publisher/index.ts','utf8');
const none=new Function(source.match(/const NO_LINKEDIN_ATTACHMENT=[^\n]+/)[0]+'return NO_LINKEDIN_ATTACHMENT;')();
test('a text post after a refused PDF draft expects no attachment, also after the evidence merge',()=>{
 const obligation={linkedin_expected_document_urn:'urn:li:document:Old',linkedin_document_editorial_format:'carrousel'};
 const merged={...obligation,...none};
 assert.equal(merged.linkedin_expected_document_urn||'','');
 assert.equal(merged.linkedin_document_editorial_format,null);
});
test('the reset comes before the approved image and document, so those still count',()=>{
 const block=source.slice(source.indexOf('const gatePassedEvidence={'));
 const at=x=>{const i=block.indexOf(x);assert.ok(i>0,x);return i;};
 assert.ok(at('NO_LINKEDIN_ATTACHMENT')<at('linkedin_expected_image_urn:linkedinImage.provider_image_urn'));
 assert.ok(at('NO_LINKEDIN_ATTACHMENT')<at('linkedin_expected_document_urn:linkedinDocument.provider_document_urn'));
});
