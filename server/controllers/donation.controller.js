import { ProcessedWebhookEvent } from '../models/index.js';
import { cancelCheckout, createCheckoutSession, getSessionStatus, webhookHandlers } from '../services/donation.service.js';
import { logEvent } from '../utils/log.js';
import { constructWebhookEvent } from '../services/stripe.service.js';
import { getEnv } from '../config/env.js';

export async function checkout(req, res) {
  const result = await createCheckoutSession(req.body);
  res.status(result.reused ? 200 : 201).json({ url: result.url, sessionId: result.sessionId });
}

export async function cancel(req, res) {
  res.json(await cancelCheckout(req.params.id, req.body.token));
}

export async function sessionStatus(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await getSessionStatus(req.params.sessionId));
}

const STALE_MS = 2 * 60 * 1000;

/**
 * Stripe webhook endpoint. Mounted with express.raw() so the signature can be
 * verified against the exact bytes Stripe sent.
 */
export async function stripeWebhook(req, res) {
  const event = constructWebhookEvent(req.body, req.get('stripe-signature'));
  const handler = webhookHandlers[event.type];

  // Defense in depth: a live service never acts on test-mode events and vice versa
  // (e.g. a staging webhook secret pasted into production).
  const liveKey = getEnv().stripeMode === 'live';
  if (typeof event.livemode === 'boolean' && event.livemode !== liveKey) {
    logEvent('warn', 'webhook.mode_mismatch', { eventId: event.id, type: event.type, eventLivemode: event.livemode });
    return res.json({ received: true, ignored: true, reason: 'mode_mismatch' });
  }

  // Claim the event (idempotency).
  try {
    await ProcessedWebhookEvent.create({ eventId: event.id, type: event.type, livemode: event.livemode });
  } catch (err) {
    if (err.code !== 11000) throw err;
    const existing = await ProcessedWebhookEvent.findOne({ eventId: event.id });
    if (existing?.status !== 'processing') {
      logEvent('info', 'webhook.duplicate', { eventId: event.id, type: event.type });
      return res.json({ received: true, duplicate: true });
    }
    if (Date.now() - existing.updatedAt.getTime() < STALE_MS) {
      // Another delivery is mid-flight; ask Stripe to retry later instead of acknowledging.
      return res.status(409).json({ error: { message: 'Event is being processed' } });
    }
    await ProcessedWebhookEvent.updateOne({ _id: existing._id }, { $set: { updatedAt: new Date() } });
  }

  if (!handler) {
    await ProcessedWebhookEvent.updateOne({ eventId: event.id }, { status: 'ignored', processedAt: new Date() });
    return res.json({ received: true, ignored: true });
  }

  try {
    const outcome = await handler(event.data.object);
    logEvent('info', 'webhook.processed', { eventId: event.id, type: event.type, outcome });
    await ProcessedWebhookEvent.updateOne(
      { eventId: event.id },
      { status: outcome === 'ignored' ? 'ignored' : 'processed', processedAt: new Date() },
    );
    res.json({ received: true, outcome });
  } catch (err) {
    // Release the claim so Stripe's automatic retry can process it.
    await ProcessedWebhookEvent.deleteOne({ eventId: event.id });
    logEvent('error', 'webhook.failed', { eventId: event.id, type: event.type, error: err.message });
    throw err;
  }
}
