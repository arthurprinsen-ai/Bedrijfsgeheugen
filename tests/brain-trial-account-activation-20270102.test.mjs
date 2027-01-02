import test from 'node:test';
import assert from 'node:assert/strict';
import {createPortalProjectStore} from '../netlify/functions/_portal-project-store.mjs';
import {createAccountActivationHandler} from '../platform/saas/account-activation.mjs';

const ORG='91c9cdf0-f1d6-46ad-aabe-5080eb70d02a';
const EMAIL='owner@example.test';

// Minimal PostgREST stand-in that really applies eq. and in.() filters, so the test follows the query and not its text.
function database(tables){
  return async url=>{
    const parsed=new URL(url),table=parsed.pathname.split('/').pop();
    const rows=(tables[table]||[]).filter(row=>[...parsed.searchParams].every(([column,filter])=>{
      if(filter.startsWith('eq.'))return String(row[column])===filter.slice(3);
      if(filter.startsWith('in.('))return filter.slice(4,-1).split(',').includes(String(row[column]));
      return true;
    }));
    return new Response(JSON.stringify(rows),{status:200});
  };
}
async function activate({subscription,confirmedAt='2027-01-02T10:00:00Z'}){
  const updates=[];
  const fetchFn=database({uitnodigingen:[{email:EMAIL,organisatie_id:ORG}],saas_subscriptions:subscription?[{id:'sub',organisation_id:ORG,...subscription}]:[]});
  const handler=createAccountActivationHandler({
    getUserFn:async()=>({id:'user-1',email:EMAIL,confirmedAt}),
    verifyOrigin:()=>{},
    updateUser:async(id,change)=>{updates.push(change);return {appMetadata:change.app_metadata}},
    storeFactory:()=>createPortalProjectStore({fetchFn,baseUrl:'https://db.example.test',serviceToken:'test'})
  });
  const response=await handler(new Request('https://www.bedrijfsgeheugen.nl/api/checkout/activate',{method:'POST'}));
  return {status:response.status,body:await response.json(),updates};
}

test('a customer who started the free trial is linked to the organisation of that trial',async()=>{
  const result=await activate({subscription:{provider:'trial',status:'trialing'}});
  assert.equal(result.status,200);
  assert.equal(result.updates[0].app_metadata.tenantId,ORG);
});

test('a paying Mollie customer is still linked',async()=>{
  assert.equal((await activate({subscription:{provider:'mollie',status:'active'}})).status,200);
});

test('an ended trial, an unknown provider, no subscription or an unconfirmed address gives no access',async()=>{
  for(const subscription of [{provider:'trial',status:'canceled'},{provider:'manual',status:'active'},null]){
    const result=await activate({subscription});
    assert.equal(result.status,409);
    assert.equal(result.updates.length,0);
  }
  const unconfirmed=await activate({subscription:{provider:'trial',status:'trialing'},confirmedAt:null});
  assert.equal(unconfirmed.status,403);
  assert.equal(unconfirmed.updates.length,0);
});
