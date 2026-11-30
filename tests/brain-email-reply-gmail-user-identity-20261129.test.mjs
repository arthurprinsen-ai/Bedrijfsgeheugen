import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gmailAccountIdentity,gmailErrorCode,gmailExecuteBody} from '../supabase/functions/_shared/composio-gmail-request.mjs';

test('execute body carries the owning Composio user next to the connection id',()=>{
  const identity=gmailAccountIdentity({id:'ca_1',user_id:'owner-1'});
  assert.deepEqual(gmailExecuteBody(identity,{user_id:'me',query:'q'}),
    {connected_account_id:'ca_1',user_id:'owner-1',version:'latest',arguments:{user_id:'me',query:'q'}});
});

test('an account without id or owner fails closed before any provider call',()=>{
  for(const account of [{},{id:'ca_1'},{user_id:'owner-1'},null])
    assert.throws(()=>gmailAccountIdentity(account),/GMAIL_ACCOUNT_IDENTITY_INCOMPLETE/);
});

test('the reply loop builds its Gmail fetch through the shared contract',()=>{
  const source=readFileSync('supabase/functions/powerhouse-email-reply-loop/index.ts','utf8');
  assert.match(source,/JSON\.stringify\(gmailExecuteBody\(account,/);
  assert.match(source,/return gmailAccountIdentity\(pinnedActive\)/);
  assert.match(source,/return gmailAccountIdentity\(active\[0\]\)/);
  assert.doesNotMatch(source,/connected_account_id:accountId/);
});

test('only a bare provider error code reaches the log',()=>{
  assert.equal(gmailErrorCode({error:{slug:'ActionExecute_BadRequest'}}),'ActionExecute_BadRequest');
  assert.equal(gmailErrorCode({error:{code:1810}}),'1810');
  assert.equal(gmailErrorCode({error:{code:'from:person@example.com'}}),'');
  assert.equal(gmailErrorCode({error:'free text'}),'');
});
