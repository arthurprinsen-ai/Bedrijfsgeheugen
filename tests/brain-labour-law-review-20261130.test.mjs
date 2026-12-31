import test from 'node:test';
import assert from 'node:assert/strict';
import { REGELGEVING, STATUS, achterhaaldeStatus, verlopenHerzieningen } from '../portal-v2/regelgeving.js';

const byId = id => REGELGEVING.find(item => item.id === id);

test('the adopted flex work act is not presented as a proposal for 2027', () => {
  const flex = byId('flexwerkers');
  assert.notEqual(flex.status, STATUS.VOORSTEL);
  assert.deepEqual(flex.mijlpalen.map(m => m.datum), ['2026-12-31', '2027-01-01', '2028-01-01']);
  assert.match(flex.mijlpalen[2].wat, /bandbreedtecontract/);
  assert.match(flex.url, /stb-2026-206/);
});

test('pay transparency carries the postponed target date', () => {
  const pay = byId('loontransparantie');
  assert.equal(pay.status, STATUS.VOORSTEL);
  assert.deepEqual(pay.mijlpalen.map(m => m.datum), ['2027-07-01']);
});

test('statutes with a fixed commencement date do not turn the register red on 1 January', () => {
  const stale = achterhaaldeStatus('2027-01-01').map(item => item.id);
  assert.ok(!stale.includes('flexwerkers'));
  assert.ok(!stale.includes('wtta'));
});

test('the hourly-rate rule is reviewed at commencement and now in force', () => {
  const rule = byId('rechtsvermoeden-uurtarief');
  assert.equal(rule.status, STATUS.GELDT);
  assert.equal(rule.peildatum, '2026-12-31');
  assert.ok(!verlopenHerzieningen('2026-12-31').some(item => item.id === 'rechtsvermoeden-uurtarief'));
  assert.ok(verlopenHerzieningen('2027-04-01').some(item => item.id === 'rechtsvermoeden-uurtarief'));
});
