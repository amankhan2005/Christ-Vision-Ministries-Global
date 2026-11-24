import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { getEnv } from '../config/env.js';
import { SITE_PATHS } from '../config/sitePaths.js';
import { Donation, RecurringDonation, SiteSettings } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { runInBackground } from '../utils/background.js';
import { logEvent } from '../utils/log.js';
import { getStripe, idOf } from './stripe.service.js';
import { notifyAdmins, sendTemplate } from './email.service.js';

/** Marks objects we created so unrelated Stripe activity on the account is ignored. */
export const METADATA_SOURCE = 'cvm-website';

/*
 * Donation integrity model
 * ------------------------
 * - One Donation document per payment. Its status only changes through single-document
 *   atomic, conditional updates (e.g. pending → paid happens exactly once), so concurrent
 *   or repeated Stripe events can never double-count or cross-update another donor.
 * - Payment success comes only from verified Stripe webhooks (or a server-to-Stripe
 *   lookup that runs the same handler) — never from the browser redirect.
 * - Monthly-gift totals are recomputed from the paid Donation records (idempotent and
 *   self-healing after restarts) instead of incremented, so no multi-document
 *   transaction is required.
 * - Emails are sent after the payment is committed (background + DB "outbox" fields),
 *   so a slow or failing email provider can never delay or undo a payment.
 */

const EMAIL_MAX_ATTEMPTS = 5;
const CLAIM_STALE_MS = 5 * 60 * 1000;

async function retryOnDuplicate(fn) {
  try {
    return await fn();
  } catch (err) {
    if (err?.code === 11000) return fn(); // a concurrent upsert won the race; the retry finds its document
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Checkout
// ---------------------------------------------------------------------------

async function loadFunds() {
  const settings = await SiteSettings.getSingleton();
  const funds = settings.donation?.funds?.length ? settings.donation.funds : [{ key: 'general', label: 'General Giving' }];
  return { settings, funds };
}

function validateAmount(amountCents) {
  const env = getEnv();
  if (!Number.isInteger(amountCents) || amountCents < env.DONATION_MIN_CENTS || amountCents > env.DONATION_MAX_CENTS) {
    throw ApiError.badRequest(
      `Donation amount must be between $${(env.DONATION_MIN_CENTS / 100).toFixed(2)} and $${(env.DONATION_MAX_CENTS / 100).toLocaleString('en-US')}`,
    );
  }
}

const samePayload = (d, p) =>
  d.amountCents === p.amountCents && d.frequency === p.frequency && d.fund === p.fund && d.donor.email === p.email;

async function startStripeSession(donation, { fundEntry, settings }) {
  const env = getEnv();
  const metadata = { source: METADATA_SOURCE, donationId: donation.id, frequency: donation.frequency, fund: fundEntry.key };
  const brandName = settings.brandName || 'Christ Vision Ministries Global';
  const productName = donation.frequency === 'monthly' ? `Monthly gift to ${brandName}` : `Gift to ${brandName}`;
  const client = env.CLIENT_URL.replace(/\/$/, '');
  const params = {
    mode: donation.frequency === 'monthly' ? 'subscription' : 'payment',
    customer_email: donation.donor.email,
    client_reference_id: donation.id,
    metadata,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: donation.currency,
        unit_amount: donation.amountCents,
        product_data: { name: productName, description: fundEntry.label },
        ...(donation.frequency === 'monthly' ? { recurring: { interval: 'month' } } : {}),
      },
    }],
    success_url: `${client}${SITE_PATHS.donateSuccess}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${client}${SITE_PATHS.donate}?cancelled=1&donation=${donation.id}&token=${donation.cancelToken}`,
  };
  if (donation.frequency === 'monthly') {
    params.subscription_data = { metadata, description: `${productName} — ${fundEntry.label}` };
  } else {
    params.submit_type = 'donate';
    params.customer_creation = 'always';
    params.payment_intent_data = { metadata, description: `${productName} — ${fundEntry.label}` };
  }

  let session;
  try {
    // Same idempotency key for the same donation: if a previous attempt reached Stripe but the
    // response was lost, Stripe returns that same session instead of creating a second one.
    session = await getStripe().checkout.sessions.create(params, { idempotencyKey: `checkout-${donation.id}` });
  } catch (err) {
    // Keep the record (never delete): if Stripe did create the session, a later payment
    // must still find its donation. Marked failed until a retry succeeds.
    await Donation.updateOne({ _id: donation._id, status: 'pending' }, { $set: { status: 'failed', failureReason: 'checkout_create_failed' } });
    if (err instanceof ApiError) throw err;
    logEvent('error', 'checkout.create_failed', { donationId: donation.id, stripeError: err.type || err.code || err.message });
    throw new ApiError(502, 'We could not start the secure checkout. Please try again.');
  }

  await Donation.updateOne(
    { _id: donation._id, $or: [{ status: 'pending' }, { status: 'failed', failureReason: 'checkout_create_failed' }] },
    {
      $set: {
        status: 'pending',
        failureReason: '',
        'stripe.checkoutSessionId': session.id,
        'stripe.checkoutUrl': session.url,
        'stripe.checkoutExpiresAt': session.expires_at ? new Date(session.expires_at * 1000) : new Date(Date.now() + 24 * 3600e3),
        'stripe.livemode': session.livemode,
      },
    },
  );
  logEvent('info', 'checkout.created', { donationId: donation.id, sessionId: session.id, frequency: donation.frequency, amountCents: donation.amountCents });
  return { url: session.url, sessionId: session.id, donationId: donation.id };
}

/** A duplicate of an in-flight request: wait briefly for the first one's Stripe session. */
async function waitForCheckout(requestId) {
  for (let i = 0; i < 40; i += 1) {
    const d = await Donation.findOne({ requestId });
    if (d && (d.stripe?.checkoutUrl || d.status !== 'pending')) return d;
    await new Promise((r) => setTimeout(r, 150));
  }
  return null;
}

async function resumeExisting(existing, payload, ctx) {
  if (existing.status === 'pending' && !existing.stripe?.checkoutUrl && existing.requestId) {
    // The original request is still creating its Stripe session.
    const ready = await waitForCheckout(existing.requestId);
    if (!ready) throw ApiError.conflict('Your donation is already being prepared. Please wait a moment.');
    existing = ready; // eslint-disable-line no-param-reassign
  }
  if (!samePayload(existing, payload)) {
    throw ApiError.conflict('This donation request was already used with different details. Please reload the page and try again.');
  }
  if (existing.status === 'paid') throw ApiError.conflict('This donation has already been completed. Thank you!');
  const open = existing.status === 'pending' && existing.stripe?.checkoutUrl && (!existing.stripe.checkoutExpiresAt || existing.stripe.checkoutExpiresAt > new Date());
  if (open) return { url: existing.stripe.checkoutUrl, sessionId: existing.stripe.checkoutSessionId, donationId: existing.id, reused: true };
  if (existing.status === 'failed' && existing.failureReason === 'checkout_create_failed') {
    const withToken = await Donation.findById(existing._id).select('+cancelToken');
    return startStripeSession(withToken, ctx);
  }
  throw ApiError.conflict('This checkout has ended. Please start a new donation.');
}

export async function createCheckoutSession({ amountCents, frequency, fund, donor, requestId }) {
  const env = getEnv();
  if (!env.stripeEnabled) throw ApiError.unavailable('Online giving is not configured yet. Please try again later.');
  validateAmount(amountCents);
  const { settings, funds } = await loadFunds();
  const fundEntry = funds.find((f) => f.key === (fund || 'general'));
  if (!fundEntry) throw ApiError.badRequest('Unknown donation fund');
  const ctx = { fundEntry, settings };
  const payload = { amountCents, frequency, fund: fundEntry.key, email: donor.email };

  if (requestId) {
    const existing = await Donation.findOne({ requestId });
    if (existing) return resumeExisting(existing, payload, ctx);
  }

  let donation;
  try {
    donation = await Donation.create({
      frequency,
      amountCents,
      currency: env.DONATION_CURRENCY.toLowerCase(),
      fund: fundEntry.key,
      donor: { name: donor.name || '', email: donor.email, message: donor.message || '', isAnonymous: Boolean(donor.isAnonymous) },
      ...(requestId ? { requestId } : {}),
      cancelToken: crypto.randomBytes(18).toString('base64url'),
    });
  } catch (err) {
    if (err?.code !== 11000 || !requestId) throw err;
    // A concurrent duplicate of this exact request won the insert: resume it.
    const other = await Donation.findOne({ requestId });
    if (!other) throw err;
    return resumeExisting(other, payload, ctx);
  }
  return startStripeSession(donation, ctx);
}

/** Donor pressed "back"/cancel on Stripe Checkout: expire the session so it can't be paid later. */
export async function cancelCheckout(donationId, token) {
  if (!mongoose.isValidObjectId(donationId)) throw ApiError.notFound('Donation not found');
  const d = await Donation.findById(donationId).select('+cancelToken');
  const a = Buffer.from(String(d?.cancelToken || ''));
  const b = Buffer.from(String(token || ''));
  if (!d || !a.length || a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw ApiError.notFound('Donation not found');
  if (d.status !== 'pending') return { status: d.status };
  if (d.stripe?.checkoutSessionId && getEnv().stripeEnabled) {
    try {
      await getStripe().checkout.sessions.expire(d.stripe.checkoutSessionId);
    } catch (err) {
      // Expiring fails if the session already completed: then the payment wins (webhook marks it paid).
      const s = await getStripe().checkout.sessions.retrieve(d.stripe.checkoutSessionId).catch(() => null);
      if (s?.status === 'complete') return { status: 'pending' };
      logEvent('warn', 'checkout.expire_failed', { donationId: d.id, sessionId: d.stripe.checkoutSessionId, stripeError: err.code || err.message });
    }
  }
  await Donation.updateOne({ _id: d._id, status: 'pending' }, { $set: { status: 'canceled', failureReason: 'checkout_canceled' } });
  logEvent('info', 'checkout.canceled', { donationId: d.id });
  return { status: 'canceled' };
}

/**
 * Status lookup for the "thank you" page. Never trusts the redirect: the answer comes
 * from our database (updated by verified webhooks) and, while still pending, from a
 * server-to-Stripe lookup that runs the same idempotent handler. Safe to refresh.
 */
export async function getSessionStatus(sessionId) {
  let donation = await Donation.findOne({ 'stripe.checkoutSessionId': sessionId });
  if (!donation) throw ApiError.notFound('Donation not found');

  if (donation.status === 'pending' && getEnv().stripeEnabled) {
    try {
      const session = await getStripe().checkout.sessions.retrieve(sessionId);
      if (session?.metadata?.source === METADATA_SOURCE && session.status === 'complete') {
        await handleCheckoutCompleted(session);
        donation = await Donation.findById(donation._id);
      }
    } catch (err) {
      logEvent('warn', 'checkout.reconcile_failed', { donationId: donation.id, sessionId, error: err.message });
    }
  }
  return {
    status: donation.status,
    amountCents: donation.amountCents,
    currency: donation.currency,
    frequency: donation.frequency,
    fund: donation.fund,
    donorFirstName: donation.donor.isAnonymous ? '' : (donation.donor.name || '').split(/\s+/)[0],
  };
}

// ---------------------------------------------------------------------------
// Recurring gifts
// ---------------------------------------------------------------------------

async function ensureRecurring({ subscriptionId, customerId, livemode, base }) {
  return retryOnDuplicate(() => RecurringDonation.findOneAndUpdate(
    { 'stripe.subscriptionId': subscriptionId },
    {
      $setOnInsert: {
        amountCents: base.amountCents,
        currency: base.currency,
        fund: base.fund,
        donor: { name: base.donor?.name || '', email: base.donor?.email, isAnonymous: Boolean(base.donor?.isAnonymous) },
        'stripe.subscriptionId': subscriptionId,
        startedAt: new Date(),
        status: 'active',
      },
      $set: { ...(customerId ? { 'stripe.customerId': customerId } : {}), 'stripe.livemode': livemode },
    },
    { upsert: true, new: true },
  ));
}

/** Recompute a monthly gift's totals from its paid payments (idempotent, restart-safe). */
export async function recomputeRecurring(recurringId, { reactivate = true } = {}) {
  const [agg] = await Donation.aggregate([
    { $match: { recurring: new mongoose.Types.ObjectId(String(recurringId)), status: 'paid' } },
    { $group: { _id: null, n: { $sum: 1 }, total: { $sum: { $subtract: ['$amountCents', { $ifNull: ['$refundedCents', 0] }] } }, last: { $max: '$paidAt' } } },
  ]);
  await RecurringDonation.updateOne({ _id: recurringId }, { $set: { paymentsCount: agg?.n || 0, totalPaidCents: agg?.total || 0, lastPaymentAt: agg?.last || null } });
  // A new successful payment brings a lapsed subscription back to active; a refund must not.
  if (reactivate) await RecurringDonation.updateOne({ _id: recurringId, status: { $in: ['incomplete', 'past_due', 'unpaid'] } }, { $set: { status: 'active' } });
}

// ---------------------------------------------------------------------------
// State transitions (all idempotent)
// ---------------------------------------------------------------------------

/**
 * Transition a donation to `paid` exactly once (atomic conditional update). Emails are
 * queued only by the call that performs the transition and are sent in the background.
 */
async function markPaid(filter, setFields = {}, { paidAt = new Date() } = {}) {
  const updated = await Donation.findOneAndUpdate(
    { ...filter, status: { $nin: ['paid', 'refunded'] }, needsReview: { $ne: true } },
    { $set: { status: 'paid', paidAt, failureReason: '', ...setFields } },
    { new: true },
  );
  if (!updated) {
    if (Object.keys(setFields).length) await Donation.updateOne(filter, { $set: setFields });
    return null;
  }
  if (updated.recurring) await recomputeRecurring(updated.recurring);
  logEvent('info', 'donation.paid', { donationId: updated.id, sessionId: updated.stripe?.checkoutSessionId, invoiceId: updated.stripe?.invoiceId, amountCents: updated.amountCents, frequency: updated.frequency });
  runInBackground(`emails:${updated.id}`, () => deliverDonationEmails(updated._id));
  return updated;
}

async function flagForReview(donation, reason, refs) {
  await Donation.updateOne({ _id: donation._id, status: { $ne: 'paid' } }, { $set: { needsReview: true, reviewReason: reason } });
  logEvent('error', 'donation.needs_review', { donationId: donation.id, reason, ...refs });
}

/**
 * Find the donation a Checkout Session belongs to. Defends against a session updating
 * someone else's record, and recovers a record if a verified CVM session has none.
 */
async function resolveDonation(session) {
  const metaId = session.metadata?.donationId || session.client_reference_id;
  let donation = mongoose.isValidObjectId(metaId) ? await Donation.findById(metaId) : null;
  if (!donation) donation = await Donation.findOne({ 'stripe.checkoutSessionId': session.id });

  if (donation?.stripe?.checkoutSessionId && donation.stripe.checkoutSessionId !== session.id) {
    logEvent('error', 'donation.session_mismatch', { donationId: donation.id, expected: donation.stripe.checkoutSessionId, got: session.id });
    return null; // never let one session update another donor's record
  }
  if (donation) return donation;

  // Recovery: a verified, CVM-created session with no matching record — record it rather than lose a gift.
  const email = session.customer_details?.email || session.customer_email;
  if (!email || !Number.isInteger(session.amount_total)) return null;
  donation = await retryOnDuplicate(() => Donation.findOneAndUpdate(
    { 'stripe.checkoutSessionId': session.id },
    {
      $setOnInsert: {
        frequency: session.mode === 'subscription' ? 'monthly' : 'one-time',
        amountCents: session.amount_total,
        currency: session.currency,
        fund: session.metadata?.fund || 'general',
        donor: { name: session.customer_details?.name || '', email: String(email).toLowerCase(), isAnonymous: false },
        'stripe.checkoutSessionId': session.id,
        recoveredFromStripe: true,
        status: 'pending',
      },
    },
    { upsert: true, new: true },
  ));
  logEvent('warn', 'donation.recovered_from_stripe', { donationId: donation.id, sessionId: session.id });
  return donation;
}

export async function handleCheckoutCompleted(session) {
  if (session.metadata?.source !== METADATA_SOURCE) return 'ignored';
  const donation = await resolveDonation(session);
  if (!donation) return 'ignored';

  // Stripe is the source of truth for what was charged: it must match our record.
  if (Number.isInteger(session.amount_total) && (session.amount_total !== donation.amountCents || (session.currency && session.currency !== donation.currency))) {
    await flagForReview(donation, `amount_mismatch: stripe ${session.amount_total} ${session.currency} vs record ${donation.amountCents} ${donation.currency}`, { sessionId: session.id });
    return 'needs-review';
  }

  const set = { 'stripe.checkoutSessionId': session.id, 'stripe.livemode': session.livemode };
  const customerId = idOf(session.customer);
  if (customerId) set['stripe.customerId'] = customerId;
  // Stripe collects the payer's name; use it if the donor left it blank.
  if (!donation.donor.name && session.customer_details?.name) set['donor.name'] = session.customer_details.name;

  if (session.mode === 'subscription') {
    const subscriptionId = idOf(session.subscription);
    if (subscriptionId) {
      set['stripe.subscriptionId'] = subscriptionId;
      const rec = await ensureRecurring({ subscriptionId, customerId, livemode: session.livemode, base: donation });
      set.recurring = rec._id;
    }
    const invoiceId = idOf(session.invoice);
    if (invoiceId) set['stripe.invoiceId'] = invoiceId;
  } else {
    const pi = idOf(session.payment_intent);
    if (pi) set['stripe.paymentIntentId'] = pi;
  }

  if (session.payment_status === 'paid' || session.payment_status === 'no_payment_required') {
    await markPaid({ _id: donation._id }, set);
    return 'paid';
  }
  // Delayed payment methods (e.g. bank debit) finish via async_payment_succeeded/failed.
  await Donation.updateOne({ _id: donation._id }, { $set: set });
  return 'awaiting-payment';
}

export async function handleAsyncPaymentFailed(session) {
  if (session.metadata?.source !== METADATA_SOURCE) return 'ignored';
  const donation = await resolveDonation(session);
  if (!donation) return 'ignored';
  await Donation.updateOne({ _id: donation._id, status: 'pending' }, { $set: { status: 'failed', failureReason: 'async_payment_failed' } });
  return 'failed';
}

export async function handleCheckoutExpired(session) {
  if (session.metadata?.source !== METADATA_SOURCE) return 'ignored';
  const metaId = session.metadata?.donationId;
  const filter = mongoose.isValidObjectId(metaId) ? { _id: metaId } : { 'stripe.checkoutSessionId': session.id };
  // Only pending records expire; paid/canceled/failed ones keep their state (out-of-order safe).
  await Donation.updateOne({ ...filter, status: 'pending' }, { $set: { status: 'expired' } });
  return 'expired';
}

const invoiceSubscription = (invoice) => {
  const d = invoice.parent?.subscription_details;
  return { subscriptionId: idOf(d?.subscription), metadata: d?.metadata || {} };
};

export async function handleInvoicePaid(invoice) {
  const { subscriptionId, metadata } = invoiceSubscription(invoice);
  if (!subscriptionId || metadata.source !== METADATA_SOURCE) return 'ignored';
  if (!invoice.amount_paid) return 'ignored'; // zero-amount invoices are not gifts
  const paidAt = invoice.status_transitions?.paid_at ? new Date(invoice.status_transitions.paid_at * 1000) : new Date();
  const customerId = idOf(invoice.customer);

  const origin = mongoose.isValidObjectId(metadata.donationId) ? await Donation.findById(metadata.donationId) : null;
  const rec = await ensureRecurring({
    subscriptionId,
    customerId,
    livemode: invoice.livemode,
    base: origin || { amountCents: invoice.amount_paid, currency: invoice.currency, fund: metadata.fund || 'general', donor: { email: invoice.customer_email } },
  });

  if (invoice.billing_reason === 'subscription_create' && origin) {
    if (invoice.amount_paid !== origin.amountCents || invoice.currency !== origin.currency) {
      await flagForReview(origin, `amount_mismatch: invoice ${invoice.amount_paid} ${invoice.currency} vs record ${origin.amountCents} ${origin.currency}`, { invoiceId: invoice.id });
      return 'needs-review';
    }
    // First payment: it is the checkout donation itself (may arrive before checkout.session.completed).
    await markPaid(
      { _id: origin._id },
      { 'stripe.invoiceId': invoice.id, 'stripe.subscriptionId': subscriptionId, 'stripe.livemode': invoice.livemode, recurring: rec._id, ...(customerId ? { 'stripe.customerId': customerId } : {}) },
      { paidAt },
    );
    return 'paid-first';
  }

  // Renewal: one record per invoice (unique invoiceId → duplicate/concurrent deliveries collapse).
  await retryOnDuplicate(() => Donation.findOneAndUpdate(
    { 'stripe.invoiceId': invoice.id },
    {
      $setOnInsert: {
        frequency: 'monthly',
        amountCents: invoice.amount_paid,
        currency: invoice.currency,
        fund: rec.fund,
        donor: { name: rec.donor.name, email: rec.donor.email || invoice.customer_email, isAnonymous: rec.donor.isAnonymous },
        'stripe.invoiceId': invoice.id,
        'stripe.subscriptionId': subscriptionId,
        'stripe.customerId': customerId,
        'stripe.livemode': invoice.livemode,
        recurring: rec._id,
        status: 'pending',
      },
    },
    { upsert: true, new: true },
  ));
  await markPaid({ 'stripe.invoiceId': invoice.id }, {}, { paidAt });
  return 'paid-renewal';
}

export async function handleInvoicePaymentFailed(invoice) {
  const { subscriptionId, metadata } = invoiceSubscription(invoice);
  if (!subscriptionId || metadata.source !== METADATA_SOURCE) return 'ignored';
  const rec = await RecurringDonation.findOneAndUpdate({ 'stripe.subscriptionId': subscriptionId, status: { $ne: 'canceled' } }, { $set: { status: 'past_due' } }, { new: true });
  if (!rec || invoice.billing_reason === 'subscription_create') return 'ignored';

  const result = await retryOnDuplicate(() => Donation.findOneAndUpdate(
    { 'stripe.invoiceId': invoice.id },
    {
      $setOnInsert: {
        frequency: 'monthly',
        amountCents: invoice.amount_due,
        currency: invoice.currency,
        fund: rec.fund,
        donor: { name: rec.donor.name, email: rec.donor.email, isAnonymous: rec.donor.isAnonymous },
        'stripe.invoiceId': invoice.id,
        'stripe.subscriptionId': subscriptionId,
        recurring: rec._id,
        status: 'failed',
        failureReason: 'invoice_payment_failed',
      },
    },
    { upsert: true, new: true, includeResultMetadata: true },
  ));
  if (!result.lastErrorObject?.updatedExisting) {
    runInBackground(`failed-email:${invoice.id}`, () => sendTemplate('donationFailed', rec.donor.email, { donorName: rec.donor.name, amountCents: invoice.amount_due, currency: invoice.currency }, { idempotencyKey: `failed-${invoice.id}` }));
  }
  return 'failed';
}

export async function handleSubscriptionUpdated(subscription) {
  if (subscription.metadata?.source !== METADATA_SOURCE) return 'ignored';
  const status = ['active', 'past_due', 'canceled', 'unpaid', 'paused', 'incomplete'].includes(subscription.status) ? subscription.status : 'incomplete';
  const set = { status };
  if (status === 'canceled') set.canceledAt = subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : new Date();
  // A canceled subscription never comes back to life from a late "updated" event.
  await RecurringDonation.updateOne({ 'stripe.subscriptionId': subscription.id, ...(status === 'canceled' ? {} : { status: { $ne: 'canceled' } }) }, { $set: set });
  return status;
}

/**
 * The invoice a PaymentIntent paid, or null. Monthly gifts are paid through invoices, and since
 * Stripe API 2025-03-31 a Charge no longer carries `invoice` — the link is the InvoicePayment.
 */
async function invoiceForPaymentIntent(paymentIntentId) {
  const list = await getStripe().invoicePayments.list({ payment: { type: 'payment_intent', payment_intent: paymentIntentId }, limit: 1, expand: ['data.invoice'] });
  const inv = list?.data?.[0]?.invoice;
  if (!inv) return null;
  return typeof inv === 'string' ? getStripe().invoices.retrieve(inv) : inv;
}

/**
 * `charge.refunded` — full or partial refund of a one-time gift or of any monthly payment.
 * `amount_refunded` is cumulative, so replays and out-of-order deliveries converge ($max).
 */
export async function handleChargeRefunded(charge) {
  const pi = idOf(charge.payment_intent);
  if (!pi) return 'ignored';

  let d = await Donation.findOne({ 'stripe.paymentIntentId': pi });
  if (!d) {
    // Not a one-time gift: resolve PaymentIntent → invoice → the monthly payment's record.
    const invoice = await invoiceForPaymentIntent(pi);
    if (!invoice) return 'ignored';
    const { subscriptionId, metadata } = invoiceSubscription(invoice);
    if (!subscriptionId || metadata.source !== METADATA_SOURCE) return 'ignored';
    d = await Donation.findOneAndUpdate({ 'stripe.invoiceId': invoice.id }, { $set: { 'stripe.paymentIntentId': pi } }, { new: true });
    if (!d) {
      // Our invoice, but invoice.paid hasn't been processed yet: fail so Stripe retries later.
      logEvent('warn', 'refund.unmatched', { chargeId: charge.id, invoiceId: invoice.id });
      throw new Error(`Refund for invoice ${invoice.id} arrived before its payment was recorded`);
    }
  }

  const refunded = Number.isInteger(charge.amount_refunded) ? charge.amount_refunded : (charge.refunded ? d.amountCents : 0);
  if (!refunded) return 'ignored';
  const full = charge.refunded === true || refunded >= d.amountCents;
  const refundedAt = charge.refunds?.data?.[0]?.created ? new Date(charge.refunds.data[0].created * 1000) : new Date();

  const updated = await Donation.findOneAndUpdate(
    { _id: d._id, status: { $ne: 'refunded' } },
    {
      $max: { refundedCents: Math.min(refunded, d.amountCents) },
      $set: { refundedAt, ...(full ? { status: 'refunded' } : {}) },
    },
    { new: true },
  );
  if (!updated) return 'already-refunded';
  if (updated.recurring) await recomputeRecurring(updated.recurring, { reactivate: false });
  logEvent('info', 'donation.refunded', { donationId: updated.id, full, refundedCents: updated.refundedCents });
  return full ? 'refunded' : 'partially-refunded';
}

export const webhookHandlers = {
  'checkout.session.completed': handleCheckoutCompleted,
  'checkout.session.async_payment_succeeded': handleCheckoutCompleted,
  'checkout.session.async_payment_failed': handleAsyncPaymentFailed,
  'checkout.session.expired': handleCheckoutExpired,
  'invoice.paid': handleInvoicePaid,
  'invoice.payment_failed': handleInvoicePaymentFailed,
  'customer.subscription.updated': handleSubscriptionUpdated,
  'customer.subscription.deleted': handleSubscriptionUpdated,
  'charge.refunded': handleChargeRefunded,
};

// ---------------------------------------------------------------------------
// Emails (outbox): receipt to the donor, alert to admins — each sent at most once
// ---------------------------------------------------------------------------

async function claim(id, sentField, attemptsField, claimField) {
  const stale = new Date(Date.now() - CLAIM_STALE_MS);
  return Donation.findOneAndUpdate(
    { _id: id, status: 'paid', [sentField]: null, [attemptsField]: { $not: { $gte: EMAIL_MAX_ATTEMPTS } }, $or: [{ [claimField]: null }, { [claimField]: { $lt: stale } }] },
    { $set: { [claimField]: new Date() }, $inc: { [attemptsField]: 1 } },
    { new: true },
  );
}

export async function deliverDonationEmails(id) {
  // Donor receipt
  const d = await claim(id, 'receiptEmailSentAt', 'emails.receiptAttempts', 'emails.receiptClaimedAt');
  if (d) {
    let paymentNumber;
    // Payment number by creation time (a renewal's record is always created after the first payment's).
    // Not by _id: upserted records may get server-generated ObjectIds whose order within a second is arbitrary.
    if (d.recurring) paymentNumber = await Donation.countDocuments({ recurring: d.recurring, status: 'paid', createdAt: { $lte: d.createdAt } });
    const isFirst = d.frequency === 'one-time' || !paymentNumber || paymentNumber === 1;
    const res = await sendTemplate(isFirst ? 'donationReceipt' : 'monthlyDonationConfirmation', d.donor.email, {
      donorName: d.donor.name, amountCents: d.amountCents, currency: d.currency, frequency: d.frequency, fund: d.fund, paidAt: d.paidAt,
      reference: d.stripe.invoiceId || d.stripe.paymentIntentId || d.stripe.checkoutSessionId || d.id, paymentNumber,
    }, { idempotencyKey: `receipt-${d.id}` });
    await Donation.updateOne({ _id: d._id }, res.ok
      ? { $set: { receiptEmailSentAt: new Date(), 'emails.receiptClaimedAt': null } }
      : { $set: { 'emails.receiptClaimedAt': null, 'emails.lastError': res.skipped ? `skipped: ${res.reason}` : String(res.error?.message || res.error || 'send failed').slice(0, 200) } });
  }
  // Admin notification
  const a = await claim(id, 'emails.adminNotifiedAt', 'emails.adminAttempts', 'emails.adminClaimedAt');
  if (a) {
    const res = await notifyAdmins('adminNewDonation', { id: a.id, amountCents: a.amountCents, currency: a.currency, frequency: a.frequency, isAnonymous: a.donor.isAnonymous, donorName: a.donor.name }, { idempotencyKey: `admin-donation-${a.id}` });
    await Donation.updateOne({ _id: a._id }, res.ok
      ? { $set: { 'emails.adminNotifiedAt': new Date(), 'emails.adminClaimedAt': null } }
      : { $set: { 'emails.adminClaimedAt': null } });
  }
}

/** Retry emails that didn't go out (provider down, process restarted mid-send). */
export async function sweepDonationEmails({ olderThanMs = 60_000, limit = 25 } = {}) {
  const before = new Date(Date.now() - olderThanMs);
  const pending = await Donation.find({
    status: 'paid',
    paidAt: { $lt: before },
    $or: [
      { receiptEmailSentAt: null, 'emails.receiptAttempts': { $not: { $gte: EMAIL_MAX_ATTEMPTS } } },
      { 'emails.adminNotifiedAt': null, 'emails.adminAttempts': { $not: { $gte: EMAIL_MAX_ATTEMPTS } } },
    ],
  }).select('_id').limit(limit).lean();
  for (const { _id } of pending) await deliverDonationEmails(_id).catch((e) => logEvent('error', 'email.sweep_failed', { donationId: String(_id), error: e.message }));
  return pending.length;
}

/** Admin: cancel a monthly gift at Stripe. Local status follows from the response (and the webhook). */
export async function cancelRecurring(id) {
  const rec = await RecurringDonation.findById(id);
  if (!rec) throw ApiError.notFound('Recurring donation not found');
  if (rec.status === 'canceled') return rec;
  const sub = await getStripe().subscriptions.cancel(rec.stripe.subscriptionId);
  rec.status = sub.status === 'canceled' ? 'canceled' : rec.status;
  rec.canceledAt = new Date();
  await rec.save();
  return rec;
}
