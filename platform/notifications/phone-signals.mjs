// Devices per customer user, the settings endpoint and the daily send. No second scheduler: the existing heartbeat calls sendDailySignals.
import { createHash } from 'node:crypto';
import { attentionItems, localDay, pushMessage } from '../../portal-v2/attention.mjs';
import { resolveIdentityTenant } from '../read-models/portal-server-state.mjs';
import { generateVapidKeys, normalizeSubscription, sendPush } from './web-push.mjs';

export const SEND_HOUR = 8;
const MAX_DEVICES = 5;
const SUBJECT = 'https://www.bedrijfsgeheugen.nl/contact';
const KEY = 'server/vapid';
const userKey = (tenantId, userId) => `users/${createHash('sha256').update(`${tenantId}\u001f${userId}`).digest('hex')}`;
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'private, no-store', vary: 'authorization, cookie' } });

export async function serverKeys(store) {
  const read = () => store.get(KEY, { type: 'json', consistency: 'strong' });
  const current = await read();
  if (current?.publicKey) return current;
  await store.setJSON(KEY, generateVapidKeys(), { onlyIfNew: true });
  const saved = await read();
  if (!saved?.publicKey) throw new Error('PUSH_KEYS_UNAVAILABLE');
  return saved;
}

export function createPhoneSignalsHandler({ getUser, store, send = sendPush, now = () => new Date() } = {}) {
  return async function handle(request) {
    if (!['GET', 'POST', 'DELETE'].includes(request.method)) return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
    const user = await Promise.resolve(getUser()).catch(() => null);
    const tenantId = resolveIdentityTenant(user);
    if (!tenantId) return json({ error: 'UNAUTHORIZED' }, 401);
    try {
      const key = userKey(tenantId, user.id);
      const record = await store.get(key, { type: 'json', consistency: 'strong' }) || { tenantId, userId: user.id, devices: [] };
      if (request.method === 'GET') return json({ publicKey: (await serverKeys(store)).publicKey, devices: record.devices.length, hour: SEND_HOUR });
      if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return json({ error: 'JSON_REQUIRED' }, 415);
      const body = await request.json().catch(() => null);
      if (request.method === 'DELETE') {
        const devices = record.devices.filter(device => device.endpoint !== String(body?.endpoint || ''));
        await store.setJSON(key, { ...record, devices });
        return json({ devices: devices.length });
      }
      const device = normalizeSubscription(body?.subscription);
      if (!device) return json({ error: 'SUBSCRIPTION_INVALID' }, 400);
      const devices = [...record.devices.filter(item => item.endpoint !== device.endpoint), { ...device, addedAt: now().toISOString() }].slice(-MAX_DEVICES);
      await store.setJSON(key, { ...record, devices });
      // Direct een bevestiging op het toestel: zo ziet de klant meteen of het werkt.
      const result = await send(device, { title: 'Meldingen staan aan', body: 'Je hoort het als er iets van je gevraagd wordt.', url: '/portal-v2/?vandaag=1' }, { keys: await serverKeys(store), subject: SUBJECT });
      return json({ devices: devices.length, confirmation: result }, 201);
    } catch {
      return json({ error: 'PHONE_SIGNALS_UNAVAILABLE' }, 503);
    }
  };
}

const localHour = date => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', hourCycle: 'h23' }).format(date));

/** At most one message a day per user, at eight, and only when something is really waiting. */
export async function sendDailySignals({ store, readState, send = sendPush, now = new Date() }) {
  const counts = { state: 'NOT_DUE', users: 0, sent: 0, failed: 0, removed: 0, nothingToDo: 0 };
  if (localHour(now) !== SEND_HOUR) return counts;
  counts.state = 'RUN';
  const today = localDay(now);
  const { blobs } = await store.list({ prefix: 'users/' });
  for (const { key } of blobs) {
    const meta = await store.getWithMetadata(key, { type: 'json', consistency: 'strong' });
    const record = meta?.data;
    if (!record?.devices?.length || record.lastDay === today) continue;
    counts.users += 1;
    try {
      const message = pushMessage(attentionItems((await readState(record.tenantId))?.data || {}, { today }));
      // Claim the day first: a second run in the same hour must not send twice.
      const claim = await store.setJSON(key, { ...record, lastDay: today }, { onlyIfMatch: meta.etag });
      if (claim?.modified === false) continue;
      if (!message) { counts.nothingToDo += 1; continue; }
      const keys = await serverKeys(store), keep = [];
      for (const device of record.devices) {
        const result = await send(device, message, { keys, subject: SUBJECT });
        if (result === 'GONE') { counts.removed += 1; continue; }
        counts[result === 'SENT' ? 'sent' : 'failed'] += 1; keep.push(device);
      }
      if (keep.length !== record.devices.length) await store.setJSON(key, { ...record, devices: keep, lastDay: today });
    } catch { counts.failed += 1; }
  }
  return counts;
}
