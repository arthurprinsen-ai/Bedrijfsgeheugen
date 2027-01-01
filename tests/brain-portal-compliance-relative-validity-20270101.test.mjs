import test from 'node:test';
import assert from 'node:assert/strict';
import {beoordeelPortefeuille} from '../portal-v2/compliance-engine.js';

const control=(id,validUntil)=>({id,framework:'AVG',requirement:id,applicability:'applicable',control:{implemented:true},
  verifiedAt:'2026-01-01',severity:'high',evidence:[{id:'e-'+id,verified:true,validUntil}]});
const day=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);

test('coverage on the real clock counts valid evidence and drops expired evidence',()=>{
  assert.equal(beoordeelPortefeuille([control('geldig',day(365)),control('verlopen',day(-1))]).dekking,50);
});
test('the same evidence expires with the clock, not with the calendar year of the test',()=>{
  const item=control('grens','2027-01-01');
  assert.equal(beoordeelPortefeuille([item],{nu:new Date('2026-12-30')}).dekking,100);
  assert.equal(beoordeelPortefeuille([item],{nu:new Date('2027-01-03')}).dekking,0);
});
