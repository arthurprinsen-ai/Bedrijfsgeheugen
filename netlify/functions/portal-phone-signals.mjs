import { getUser } from '@netlify/identity';
import { getStore } from '@netlify/blobs';
import { createPhoneSignalsHandler } from '../../platform/notifications/phone-signals.mjs';

// Settings for the signed-in user only. Sending happens from the existing heartbeat.
export const config = { path: '/api/portal-phone-signals' };
export default request => createPhoneSignalsHandler({ getUser, store: getStore({ name: 'portal-phone-signals', consistency: 'strong' }) })(request);
