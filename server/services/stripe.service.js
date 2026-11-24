import Stripe from 'stripe';
import { getEnv } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

let client;

/** Test hook: inject a Stripe-compatible client. */
export function setStripeClient(c) {
  client = c;
}

export function getStripe() {
  if (client) return client;
  const env = getEnv();
  if (!env.STRIPE_SECRET_KEY) throw ApiError.unavailable('Online giving is not configured yet. Please try again later.');
  client = new Stripe(env.STRIPE_SECRET_KEY, {
    maxNetworkRetries: 2,
    timeout: 20000,
    appInfo: { name: 'cvm-donations', version: '1.0.0' },
  });
  return client;
}

/** Verifies the Stripe-Signature header against the raw request body. Throws on mismatch. */
export function constructWebhookEvent(rawBody, signature) {
  const env = getEnv();
  if (!env.STRIPE_WEBHOOK_SECRET) throw ApiError.unavailable('Stripe webhooks are not configured');
  if (!signature) throw ApiError.badRequest('Missing Stripe-Signature header');
  // Verification is local (HMAC, no API call), so it never depends on the injected client.
  try {
    return Stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    throw ApiError.badRequest(`Webhook signature verification failed: ${err.message}`);
  }
}

export const idOf = (v) => (v && typeof v === 'object' ? v.id : v) || undefined;
