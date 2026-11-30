import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyGitHubAdmissionReadError as classify} from '../tools/delivery/github-admission-rate-limit.mjs';
test('exact provider entitlement denies immediate retry',()=>{
 for(const message of ['gh: Upgrade to GitHub Pro or make this repository public to enable this feature. (HTTP 403)','403 Client Error: Upgrade to GitHub Pro or make this repository public']){
  const r=classify({message});assert.equal(r.state,'CONTROL_PLANE_PROVIDER_ENTITLEMENT_REQUIRED');assert.equal(r.retry_immediately,false);assert.equal(r.next_action,'RESTORE_PRIVATE_REPOSITORY_PROTECTION_ENTITLEMENT');
 }
});
test('ordinary permission 403 remains distinct',()=>assert.equal(classify({message:'HTTP 403: Resource not accessible by integration'}).state,'CONTROL_PLANE_ADMISSION_ERROR'));
test('installation rate exhaustion remains distinct',()=>assert.equal(classify({message:'API rate limit exceeded for installation (HTTP 403)'}).state,'CONTROL_PLANE_RATE_LIMITED'));
test('transient outage keeps bounded recovery',()=>assert.equal(classify({message:'HTTP 503'}).state,'CONTROL_PLANE_API_UNAVAILABLE'));
test('unqualified suggestion grants no entitlement classification',()=>assert.equal(classify({message:'Upgrade to GitHub Pro or make this repository public'}).state,'CONTROL_PLANE_ADMISSION_ERROR'));
