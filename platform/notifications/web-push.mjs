// Web Push without a dependency: VAPID (RFC 8292) and aes128gcm payload encryption (RFC 8291).
import { createCipheriv, createECDH, createHmac, createPrivateKey, generateKeyPairSync, randomBytes, sign } from 'node:crypto';

const b64u = value => Buffer.from(value).toString('base64url');
const bytes = value => Buffer.from(String(value || ''), 'base64url');
const hkdf = (salt, ikm, info, length) => {
  const prk = createHmac('sha256', salt).update(ikm).digest();
  return createHmac('sha256', prk).update(Buffer.concat([info, Buffer.from([1])])).digest().subarray(0, length);
};

// Only the push services of browser vendors. Anything else could turn the sender into a proxy.
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com$/, /^(?:[a-z0-9-]+\.)*push\.apple\.com$/, /^(?:[a-z0-9-]+\.)*notify\.windows\.com$/];

export function normalizeSubscription(value) {
  let url;
  try { url = new URL(String(value?.endpoint || '')); } catch { return null; }
  if (url.protocol !== 'https:' || url.port || url.username || url.href.length > 1024 || !PUSH_HOSTS.some(host => host.test(url.hostname))) return null;
  const p256dh = bytes(value?.keys?.p256dh), auth = bytes(value?.keys?.auth);
  if (p256dh.length !== 65 || p256dh[0] !== 4 || auth.length !== 16) return null;
  return Object.freeze({ endpoint: url.href, keys: Object.freeze({ p256dh: b64u(p256dh), auth: b64u(auth) }) });
}

export function generateVapidKeys() {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = privateKey.export({ format: 'jwk' });
  return { publicKey: b64u(Buffer.concat([Buffer.from([4]), bytes(jwk.x), bytes(jwk.y)])), jwk };
}

export function encryptPayload(text, subscription, { salt = randomBytes(16), localPrivateKey } = {}) {
  const local = createECDH('prime256v1');
  if (localPrivateKey) local.setPrivateKey(bytes(localPrivateKey)); else local.generateKeys();
  const receiver = bytes(subscription.keys.p256dh), sender = local.getPublicKey();
  const secret = local.computeSecret(receiver);
  const ikm = hkdf(bytes(subscription.keys.auth), secret, Buffer.concat([Buffer.from('WebPush: info\0'), receiver, sender]), 32);
  const key = hkdf(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16);
  const nonce = hkdf(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12);
  const cipher = createCipheriv('aes-128-gcm', key, nonce);
  const body = Buffer.concat([cipher.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
  const size = Buffer.alloc(4); size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([sender.length]), sender, body]);
}

export function vapidHeader(endpoint, keys, { subject, now = Date.now() }) {
  const head = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const claims = b64u(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject }));
  const signature = sign('sha256', Buffer.from(`${head}.${claims}`), { key: createPrivateKey({ key: keys.jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' });
  return `vapid t=${head}.${claims}.${b64u(signature)}, k=${keys.publicKey}`;
}

/** SENT, GONE (remove the device) or FAILED. Accepted by the push service is not proof that somebody saw it. */
export async function sendPush(subscription, message, { keys, subject, fetchFn = globalThis.fetch, ttl = 43200 }) {
  const response = await fetchFn(subscription.endpoint, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
    headers: { authorization: vapidHeader(subscription.endpoint, keys, { subject }), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: String(ttl), urgency: 'normal', topic: 'vandaag' },
    body: encryptPayload(JSON.stringify(message), subscription)
  }).catch(() => null);
  if (response?.status === 404 || response?.status === 410) return 'GONE';
  return response?.ok ? 'SENT' : 'FAILED';
}
