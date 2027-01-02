import test from 'node:test';
import assert from 'node:assert/strict';
import { createPublicKey, verify } from 'node:crypto';
import { attentionItems, localDay, pushMessage } from '../portal-v2/attention.mjs';
import { finishTask, phoneSupport } from '../portal-v2/phone-signals.js';
import { encryptPayload, generateVapidKeys, normalizeSubscription, sendPush, vapidHeader } from '../platform/notifications/web-push.mjs';
import { createPhoneSignalsHandler, sendDailySignals, serverKeys } from '../platform/notifications/phone-signals.mjs';

const today = '2027-01-04';
const state = { portal: {
  tasks: { items: [
    { id: 'a', title: 'Offerte Jansen', due: '2027-01-04', status: 'Open' },
    { id: 'b', title: 'Te laat', due: '2027-01-02', status: 'Bezig' },
    { id: 'c', title: 'Af', due: '2027-01-01', status: 'Afgerond' },
    { id: 'd', title: 'Later', due: '2027-02-01' }, { id: 'e', title: 'Zonder datum' }
  ] },
  changes: { items: [{ change: 'Finance naar 3', status: 'Open' }, { change: 'x', status: 'Geborgd' }] },
  metrics: { dso: 52 },
  signalering: { rules: [{ id: 'r', metricId: 'dso', operator: 'above', threshold: 45 }, { id: 's', metricId: 'cash', operator: 'below', threshold: 10 }] }
} };
// RFC 8291, appendix A.
const rfc = { endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/x', keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' } };

function memoryStore() {
  const data = new Map(); let version = 0;
  return { data,
    async get(key) { return structuredClone(data.get(key)?.value ?? null); },
    async getWithMetadata(key) { const row = data.get(key); return row ? { data: structuredClone(row.value), etag: row.etag } : null; },
    async setJSON(key, value, { onlyIfNew, onlyIfMatch } = {}) {
      if (onlyIfNew && data.has(key) || onlyIfMatch && data.get(key)?.etag !== onlyIfMatch) return { modified: false };
      data.set(key, { value: structuredClone(value), etag: `e${version += 1}` }); return { modified: true };
    },
    async list({ prefix }) { return { blobs: [...data.keys()].filter(key => key.startsWith(prefix)).map(key => ({ key })) }; } };
}
const request = (method, body, type = 'application/json') => new Request('https://x.test/api/portal-phone-signals', { method, headers: body ? { 'content-type': type } : {}, body: body ? JSON.stringify(body) : undefined });

test('only what the customer recorded and is due asks for attention, late first', () => {
  const items = attentionItems(state, { today });
  assert.deepEqual(items.map(item => item.id), ['taak:b', 'taak:a', 'wijziging::0', 'signaal:r']);
  assert.deepEqual(attentionItems({}, { today }), []);
  assert.equal(localDay(new Date('2027-01-03T23:30:00Z')), '2027-01-04');
});

test('the lock screen shows a count and never a customer detail', () => {
  const message = pushMessage(attentionItems(state, { today }));
  assert.equal(message.count, 4);
  assert.doesNotMatch(JSON.stringify(message), /Jansen|Finance|52|45/);
  assert.match(pushMessage([{ late: true }]).body, /^Het is over de datum/);
  assert.equal(pushMessage([]), null);
});

test('payload encryption matches the published RFC 8291 example', () => {
  const out = encryptPayload('When I grow up, I want to be a watermelon', rfc, { salt: Buffer.from('DGv6ra1nlYgDCS1FRnbzlw', 'base64url'), localPrivateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' });
  assert.equal(out.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

test('the sender signature verifies and names the push service', () => {
  const keys = generateVapidKeys();
  const token = vapidHeader(rfc.endpoint, keys, { subject: 'https://x.test' }).match(/t=([^,]+)/)[1].split('.');
  const { d, ...publicJwk } = keys.jwk;
  assert.ok(d);
  assert.equal(verify('sha256', Buffer.from(`${token[0]}.${token[1]}`), { key: createPublicKey({ key: publicJwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(token[2], 'base64url')), true);
  assert.equal(JSON.parse(Buffer.from(token[1], 'base64url')).aud, 'https://updates.push.services.mozilla.com');
});

test('only browser push services are accepted as a destination', async () => {
  assert.ok(normalizeSubscription(rfc));
  for (const endpoint of ['http://fcm.googleapis.com/x', 'https://evil.test/x', 'https://fcm.googleapis.com.evil.test/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com:8443/x', 'https://u:p@fcm.googleapis.com/x'])
    assert.equal(normalizeSubscription({ ...rfc, endpoint }), null, endpoint);
  assert.equal(normalizeSubscription({ endpoint: rfc.endpoint, keys: {} }), null);
  const answer = status => sendPush(rfc, {}, { keys: generateVapidKeys(), subject: 'https://x.test', fetchFn: async () => ({ status, ok: status < 300 }) });
  assert.deepEqual([await answer(201), await answer(410), await answer(500)], ['SENT', 'GONE', 'FAILED']);
});

test('settings belong to the signed-in user and the private key never leaves the server', async () => {
  const store = memoryStore(), sent = [];
  let user = null;
  const handle = createPhoneSignalsHandler({ getUser: () => user, store, send: async device => { sent.push(device.endpoint); return 'SENT'; } });
  assert.equal((await handle(request('GET'))).status, 401);
  user = { id: 'u1' };
  const settings = await (await handle(request('GET'))).json();
  assert.deepEqual(Object.keys(settings).sort(), ['devices', 'hour', 'publicKey']);
  assert.equal((await serverKeys(store)).publicKey, settings.publicKey);
  assert.equal((await handle(request('POST', { subscription: rfc }, 'text/plain'))).status, 415);
  assert.equal((await handle(request('POST', { subscription: { ...rfc, endpoint: 'https://evil.test' } }))).status, 400);
  assert.equal((await handle(request('POST', { subscription: rfc }))).status, 201);
  assert.equal((await (await handle(request('POST', { subscription: rfc }))).json()).devices, 1);
  user = { id: 'u2' };
  assert.equal((await (await handle(request('GET'))).json()).devices, 0);
  await handle(request('DELETE', { endpoint: rfc.endpoint }));
  user = { id: 'u1' };
  assert.equal((await (await handle(request('GET'))).json()).devices, 1);
});

test('at eight, once a day, only when something waits, and dead devices are removed', async () => {
  const store = memoryStore(), sent = [];
  const device = normalizeSubscription(rfc), gone = { ...device, endpoint: 'https://fcm.googleapis.com/gone' };
  await store.setJSON('users/a', { tenantId: 'busy', devices: [device, gone] });
  await store.setJSON('users/b', { tenantId: 'quiet', devices: [device] });
  const run = now => sendDailySignals({ store, now: new Date(now), readState: async tenant => ({ data: tenant === 'busy' ? state : {} }), send: async (to, message) => { sent.push(message.count); return to.endpoint.endsWith('gone') ? 'GONE' : 'SENT'; } });
  assert.equal((await run('2027-01-04T05:02:00Z')).state, 'NOT_DUE');
  assert.deepEqual(await run('2027-01-04T07:02:00Z'), { state: 'RUN', users: 2, sent: 1, failed: 0, removed: 1, nothingToDo: 1 });
  assert.equal((await run('2027-01-04T07:07:00Z')).users, 0);
  assert.deepEqual(sent, [4, 4]);
  assert.equal((await store.get('users/a')).devices.length, 1);
  // Zomertijd: 8 uur in Nederland is dan 6 uur UTC.
  assert.equal((await run('2027-07-05T06:02:00Z')).state, 'RUN');
});

test('a failed readback is counted and does not stop the next customer', async () => {
  const store = memoryStore(), device = normalizeSubscription(rfc);
  await store.setJSON('users/a', { tenantId: 'broken', devices: [device] });
  await store.setJSON('users/b', { tenantId: 'busy', devices: [device] });
  const counts = await sendDailySignals({ store, now: new Date('2027-01-04T07:02:00Z'), send: async () => 'SENT', readState: async tenant => { if (tenant === 'broken') throw new Error('down'); return { data: state }; } });
  assert.deepEqual([counts.failed, counts.sent], [1, 1]);
  assert.equal((await store.get('users/a')).lastDay, undefined);
});

test('iPhone needs the home screen first and finishing one task leaves the rest alone', () => {
  const win = (ua, standalone, permission = 'default') => ({ navigator: { userAgent: ua, standalone, serviceWorker: {} }, PushManager: {}, Notification: { permission }, matchMedia: () => ({ matches: false }) });
  assert.equal(phoneSupport(win('iPhone', false)), 'install');
  assert.equal(phoneSupport(win('iPhone', true)), 'ready');
  assert.equal(phoneSupport(win('Android')), 'ready');
  assert.equal(phoneSupport(win('Android', false, 'denied')), 'denied');
  const next = finishTask(state.portal.tasks.items, 'taak:a');
  assert.equal(next[0].done, true);
  assert.deepEqual(next.slice(1), state.portal.tasks.items.slice(1));
});
