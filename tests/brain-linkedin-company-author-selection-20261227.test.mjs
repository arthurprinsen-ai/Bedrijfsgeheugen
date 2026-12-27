import test from 'node:test';
import assert from 'node:assert/strict';
import {selectCompanyAuthor} from '../supabase/functions/_shared/linkedin-organization-acl.mjs';

const ours='urn:li:organization:18234216',other='urn:li:organization:144320152';
const verified={company_ready:true,company_author_source:'live_org_acl',company_author_urn:ours,company_author_urns:[ours,other]};

test('a second administered page does not block our own verified page, in any order',()=>{
  assert.equal(selectCompanyAuthor(verified).author,ours);
  assert.equal(selectCompanyAuthor({...verified,company_author_urns:[other,ours]}).author,ours);
});

test('without a live administrator check two pages stay ambiguous',()=>{
  for(const change of [{company_ready:false},{company_author_source:'unverified'},{company_author_urn:null},{company_author_urn:'urn:li:organization:999'}])
    assert.deepEqual(selectCompanyAuthor({...verified,...change}),{author:null,error:'COMPOSIO_LINKEDIN_COMPANY_AUTHOR_AMBIGUOUS'});
  assert.equal(selectCompanyAuthor({company_author_urns:[ours]}).author,ours);
  for(const empty of [null,{},{company_author_urns:['person',7]}])
    assert.equal(selectCompanyAuthor(empty).error,'COMPOSIO_LINKEDIN_COMPANY_AUTHOR_UNVERIFIED');
});
