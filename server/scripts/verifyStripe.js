/**
 * Stripe TEST-mode configuration check (read-only — creates nothing, charges nothing).
 *
 *   npm run verify:stripe
 *
 * - Refuses to run with a live key (sk_live_/rk_live_): this tool is for test mode only.
 * - Confirms the key works and is in test mode.
 * - Finds the webhook endpoint for `${API_PUBLIC_URL}/api/webhooks/stripe` and checks it is
 *   enabled, subscribes to every event the server handles, and uses the API version the
 *   code is written for.
 * Keys and webhook secrets are never printed.
 * (Local testing with the Stripe CLI uses `stripe listen` instead of a dashboard endpoint;
 * run with --local to skip the endpoint check.)
 */
import Stripe from 'stripe';
import { webhookHandlers } from '../services/donation.service.js';

// Reads only what it needs, so it can run with just the Stripe variables + API_PUBLIC_URL.
const env = { STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET, API_PUBLIC_URL: process.env.API_PUBLIC_URL || 'http://localhost:5050' };
const key = env.STRIPE_SECRET_KEY;
if (!key) { console.error('STRIPE_SECRET_KEY is not set.'); process.exit(1); }
if (/^(sk|rk)_live_/.test(key)) {
  console.error('✗ This is a LIVE Stripe key. verify:stripe only runs in TEST mode — use sk_test_… / rk_test_….');
  process.exit(1);
}
if (!env.STRIPE_WEBHOOK_SECRET) console.warn('! STRIPE_WEBHOOK_SECRET is not set — webhooks will be rejected until it is.');

const stripe = new Stripe(key);
const expectedVersion = stripe.getConstant('DEFAULT_API_VERSION');
const required = Object.keys(webhookHandlers).sort();
let failures = 0;
const fail = (m) => { failures += 1; console.error(`✗ ${m}`); };

try {
  const balance = await stripe.balance.retrieve();
  console.info(`✓ Key accepted (test mode: ${balance.livemode === false ? 'yes' : 'NO'})`);
  if (balance.livemode !== false) fail('Stripe reports this key as live mode.');
} catch (err) {
  if (err.type === 'StripePermissionError') console.info('✓ Key accepted (restricted key without balance access — fine)');
  else { fail(`Key rejected by Stripe: ${err.message}`); process.exit(1); }
}

if (process.argv.includes('--local')) {
  console.info('· Skipping endpoint check (--local): use `stripe listen --forward-to localhost:5050/api/webhooks/stripe`.');
} else {
  const url = `${env.API_PUBLIC_URL.replace(/\/$/, '')}/api/webhooks/stripe`;
  try {
    const endpoints = await stripe.webhookEndpoints.list({ limit: 100 });
    const ep = endpoints.data.find((e) => e.url === url);
    if (!ep) {
      fail(`No test-mode webhook endpoint for ${url}. Create it in Stripe → Developers → Webhooks (test mode).`);
    } else {
      console.info(`✓ Endpoint ${ep.id} → ${url}`);
      if (ep.status !== 'enabled') fail(`Endpoint is ${ep.status}; enable it.`);
      const all = ep.enabled_events.includes('*');
      const missing = all ? [] : required.filter((t) => !ep.enabled_events.includes(t));
      if (missing.length) fail(`Endpoint is missing events: ${missing.join(', ')}`);
      else console.info(`✓ Subscribed to all ${required.length} handled events${all ? ' (via *)' : ''}`);
      if (ep.api_version && ep.api_version !== expectedVersion) fail(`Endpoint API version is ${ep.api_version}; the code expects ${expectedVersion}. Create a new endpoint with that version.`);
      else console.info(`✓ API version ${ep.api_version || '(account default)'}${ep.api_version ? '' : ` — make sure it is ${expectedVersion}`}`);
    }
  } catch (err) {
    if (err.type === 'StripePermissionError') console.warn('! This restricted key cannot read webhook endpoints — check them in the Stripe Dashboard.');
    else fail(`Could not list webhook endpoints: ${err.message}`);
  }
}

console.info(failures ? `\n${failures} problem(s) found.` : '\nStripe test-mode configuration looks correct. Next: run the hosted-checkout check (README §6).');
process.exit(failures ? 1 : 0);
