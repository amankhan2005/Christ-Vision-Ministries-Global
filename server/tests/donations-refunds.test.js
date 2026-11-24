import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, resetDb, login, stripeCalls, fakeStripe, signedWebhook, stripeEvent } from './helpers.js';
import { Donation, RecurringDonation, ProcessedWebhookEvent } from '../models/index.js';

/**
 * Refund reconciliation (one-time and monthly), using real signed webhooks, a real
 * MongoDB and the Stripe double for the InvoicePayment lookup.
 */
let app;
before(async () => ({ app } = await setup()));
after(teardown);
beforeEach(resetDb);

const donor = { name: 'Grace Doe', email: 'grace@example.com', isAnonymous: false };
const checkout = (body) => request(app).post('/api/donations/checkout').send({ frequency: 'one-time', amountCents: 5000, donor, ...body });

const completedSession = (d) => ({
  id: d.stripe.checkoutSessionId, object: 'checkout.session', mode: d.frequency === 'monthly' ? 'subscription' : 'payment',
  status: 'complete', payment_status: 'paid', livemode: false, customer: 'cus_123', client_reference_id: d.id,
  amount_total: d.amountCents, currency: 'usd',
  payment_intent: d.frequency === 'monthly' ? null : 'pi_once', subscription: d.frequency === 'monthly' ? 'sub_123' : null,
  invoice: d.frequency === 'monthly' ? 'in_first' : null, customer_details: { name: 'Grace Doe', email: 'grace@example.com' },
  metadata: { source: 'cvm-website', donationId: d.id, frequency: d.frequency, fund: 'general' },
});
const invoice = (d, extra = {}) => ({
  id: 'in_first', object: 'invoice', billing_reason: 'subscription_create', amount_paid: d.amountCents, currency: 'usd',
  customer: 'cus_123', customer_email: 'grace@example.com', livemode: false, status: 'paid',
  status_transitions: { paid_at: Math.floor(Date.now() / 1000) },
  parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_123', metadata: { source: 'cvm-website', donationId: d.id, fund: 'general' } } },
  ...extra,
});
const charge = (pi, amount, refundedCents, extra = {}) => ({
  id: `ch_${pi}`, object: 'charge', payment_intent: pi, amount, amount_refunded: refundedCents, refunded: refundedCents >= amount,
  refunds: { data: [{ id: `re_${pi}`, created: Math.floor(Date.now() / 1000) }] }, ...extra,
});

async function monthlyWithRenewal() {
  await checkout({ frequency: 'monthly', amountCents: 2500 });
  const d = await Donation.findOne();
  await signedWebhook(app, stripeEvent('checkout.session.completed', completedSession(d))).expect(200);
  await signedWebhook(app, stripeEvent('invoice.paid', invoice(d))).expect(200);
  const renewal = invoice(d, { id: 'in_second', billing_reason: 'subscription_cycle' });
  await signedWebhook(app, stripeEvent('invoice.paid', renewal)).expect(200);
  fakeStripe.invoicesByPaymentIntent.set('pi_first', invoice(d));
  fakeStripe.invoicesByPaymentIntent.set('pi_second', renewal);
  return { first: d, renewal };
}

describe('refund reconciliation', () => {
  test('a refunded monthly RENEWAL is matched via its invoice and totals are recomputed', async () => {
    await monthlyWithRenewal();
    assert.equal((await RecurringDonation.findOne()).totalPaidCents, 5000);

    const res = await signedWebhook(app, stripeEvent('charge.refunded', charge('pi_second', 2500, 2500))).expect(200);
    assert.equal(res.body.outcome, 'refunded');
    const renewal = await Donation.findOne({ 'stripe.invoiceId': 'in_second' });
    assert.equal(renewal.status, 'refunded');
    assert.equal(renewal.refundedCents, 2500);
    assert.ok(renewal.refundedAt);
    assert.equal(renewal.stripe.paymentIntentId, 'pi_second', 'PaymentIntent remembered for later events');
    const call = stripeCalls.find((c) => c.method === 'invoicePayments.list');
    assert.deepEqual(call.params.payment, { type: 'payment_intent', payment_intent: 'pi_second' });

    const rec = await RecurringDonation.findOne();
    assert.equal(rec.paymentsCount, 1);
    assert.equal(rec.totalPaidCents, 2500);
    assert.equal(rec.status, 'active', 'refunding one payment does not cancel the subscription');
    assert.equal((await Donation.findOne({ 'stripe.invoiceId': 'in_first' })).status, 'paid', 'other payments untouched');

    // Replay (new event id, same charge): no change, no second lookup needed.
    const before = stripeCalls.length;
    const again = await signedWebhook(app, stripeEvent('charge.refunded', charge('pi_second', 2500, 2500))).expect(200);
    assert.equal(again.body.outcome, 'already-refunded');
    assert.equal(stripeCalls.slice(before).filter((c) => c.method === 'invoicePayments.list').length, 0);
  });

  test('the FIRST monthly payment (no PaymentIntent on the record) can be refunded', async () => {
    const { first } = await monthlyWithRenewal();
    const res = await signedWebhook(app, stripeEvent('charge.refunded', charge('pi_first', 2500, 2500))).expect(200);
    assert.equal(res.body.outcome, 'refunded');
    assert.equal((await Donation.findById(first._id)).status, 'refunded');
    assert.equal((await RecurringDonation.findOne()).totalPaidCents, 2500);
  });

  test('a refund never reactivates a lapsed subscription', async () => {
    await monthlyWithRenewal();
    await RecurringDonation.updateOne({}, { $set: { status: 'past_due' } });
    await signedWebhook(app, stripeEvent('charge.refunded', charge('pi_second', 2500, 2500))).expect(200);
    assert.equal((await RecurringDonation.findOne()).status, 'past_due');
  });

  test('partial refunds keep the gift paid, record the amount, and net it out of totals', async () => {
    await checkout();
    const d = await Donation.findOne();
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedSession(d))).expect(200);

    const part = await signedWebhook(app, stripeEvent('charge.refunded', charge('pi_once', 5000, 2000))).expect(200);
    assert.equal(part.body.outcome, 'partially-refunded');
    let row = await Donation.findById(d._id);
    assert.equal(row.status, 'paid');
    assert.equal(row.refundedCents, 2000);

    // An older, smaller event arriving late never lowers the refunded amount.
    await signedWebhook(app, stripeEvent('charge.refunded', charge('pi_once', 5000, 1000))).expect(200);
    assert.equal((await Donation.findById(d._id)).refundedCents, 2000);

    const token = await login(app, { role: 'admin' });
    const list = await request(app).get('/api/admin/donations').set('Authorization', `Bearer ${token}`).expect(200);
    assert.equal(list.body.paidTotals[0].totalCents, 3000, 'admin totals are net of refunds');
    const csv = await request(app).get('/api/admin/donations/export.csv').set('Authorization', `Bearer ${token}`).expect(200);
    assert.match(csv.text.split('\n')[0], /Refunded/);
    assert.match(csv.text, /,20\.00/);

    const full = await signedWebhook(app, stripeEvent('charge.refunded', charge('pi_once', 5000, 5000))).expect(200);
    assert.equal(full.body.outcome, 'refunded');
    row = await Donation.findById(d._id);
    assert.equal(row.status, 'refunded');
    assert.equal(row.refundedCents, 5000);
  });

  test('a refund that arrives before its invoice was recorded is retried, not lost', async () => {
    await checkout({ frequency: 'monthly', amountCents: 2500 });
    const d = await Donation.findOne();
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedSession(d))).expect(200);
    await signedWebhook(app, stripeEvent('invoice.paid', invoice(d))).expect(200);
    const renewal = invoice(d, { id: 'in_late', billing_reason: 'subscription_cycle' });
    fakeStripe.invoicesByPaymentIntent.set('pi_late', renewal);

    const event = stripeEvent('charge.refunded', charge('pi_late', 2500, 2500));
    await signedWebhook(app, event).expect(500); // Stripe will retry
    assert.equal(await ProcessedWebhookEvent.countDocuments({ eventId: event.id }), 0, 'claim released for the retry');

    await signedWebhook(app, stripeEvent('invoice.paid', renewal)).expect(200);
    const retry = await signedWebhook(app, event).expect(200);
    assert.equal(retry.body.outcome, 'refunded');
    assert.equal((await Donation.findOne({ 'stripe.invoiceId': 'in_late' })).status, 'refunded');
  });

  test('refunds of charges this website did not create are ignored', async () => {
    fakeStripe.invoicesByPaymentIntent.set('pi_other', { id: 'in_other', parent: { subscription_details: { subscription: 'sub_x', metadata: {} } } });
    const a = await signedWebhook(app, stripeEvent('charge.refunded', charge('pi_other', 900, 900))).expect(200);
    assert.equal(a.body.outcome, 'ignored');
    const b = await signedWebhook(app, stripeEvent('charge.refunded', charge('pi_unknown', 900, 900))).expect(200);
    assert.equal(b.body.outcome, 'ignored');
    assert.equal(await Donation.countDocuments(), 0);
  });
});
