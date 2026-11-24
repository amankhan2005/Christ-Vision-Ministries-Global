import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, resetDb, login, sentEmails, stripeCalls, fakeStripe, signedWebhook, stripeEvent } from './helpers.js';
import { whenIdle } from '../utils/background.js';
import { Donation, RecurringDonation, ProcessedWebhookEvent } from '../models/index.js';

let app;
before(async () => ({ app } = await setup()));
after(teardown);
beforeEach(resetDb);

const donor = { name: 'Grace Doe', email: 'Grace@Example.com', message: 'For the children', isAnonymous: false };
const checkout = (body) => request(app).post('/api/donations/checkout').send({ frequency: 'one-time', amountCents: 5000, donor, ...body });

const completedSession = (d, extra = {}) => ({
  id: d.stripe.checkoutSessionId, object: 'checkout.session', mode: d.frequency === 'monthly' ? 'subscription' : 'payment',
  status: 'complete', payment_status: 'paid', livemode: false, customer: 'cus_123', client_reference_id: d.id,
  payment_intent: d.frequency === 'monthly' ? null : 'pi_123', subscription: d.frequency === 'monthly' ? 'sub_123' : null,
  invoice: d.frequency === 'monthly' ? 'in_first' : null, customer_details: { name: 'Grace Doe', email: 'grace@example.com' },
  metadata: { source: 'cvm-website', donationId: d.id, frequency: d.frequency, fund: 'general' }, ...extra,
});

const invoice = (d, extra = {}) => ({
  id: 'in_first', object: 'invoice', billing_reason: 'subscription_create', amount_paid: d.amountCents, amount_due: d.amountCents,
  currency: 'usd', customer: 'cus_123', customer_email: 'grace@example.com', livemode: false, status: 'paid',
  status_transitions: { paid_at: Math.floor(Date.now() / 1000) },
  parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_123', metadata: { source: 'cvm-website', donationId: d.id, fund: 'general' } } },
  ...extra,
});

describe('checkout session creation', () => {
  test('one-time: validates server-side and creates a pending donation + Stripe session', async () => {
    const res = await checkout();
    assert.equal(res.status, 201);
    assert.match(res.body.url, /^https:\/\/checkout\.stripe\.com\//);
    const call = stripeCalls.find((c) => c.method === 'checkout.sessions.create');
    assert.equal(call.params.mode, 'payment');
    assert.equal(call.params.line_items[0].price_data.unit_amount, 5000);
    assert.equal(call.params.customer_email, 'grace@example.com');
    assert.equal(call.params.metadata.source, 'cvm-website');
    assert.match(call.params.success_url, /^https:\/\/cvm\.example\/donate\/success\/\?session_id=\{CHECKOUT_SESSION_ID\}$/);
    assert.match(call.params.cancel_url, /^https:\/\/cvm\.example\/donate\/\?cancelled=1&donation=[a-f0-9]{24}&token=[A-Za-z0-9_-]{24}$/);
    assert.ok(call.opts.idempotencyKey.startsWith('checkout-'));
    const d = await Donation.findOne();
    assert.equal(d.status, 'pending');
    assert.equal(d.stripe.checkoutSessionId, res.body.sessionId);
    assert.equal(sentEmails.length, 0, 'no receipt before payment is verified');
  });

  test('monthly: creates a subscription-mode session with recurring price', async () => {
    await checkout({ frequency: 'monthly', amountCents: 2500 }).expect(201);
    const { params } = stripeCalls[0];
    assert.equal(params.mode, 'subscription');
    assert.deepEqual(params.line_items[0].price_data.recurring, { interval: 'month' });
    assert.equal(params.subscription_data.metadata.source, 'cvm-website');
  });

  test('rejects bad amounts, frequencies, funds and emails', async () => {
    for (const body of [{ amountCents: 50 }, { amountCents: 6_000_000 }, { amountCents: 10.5 }, { amountCents: -100 }, { frequency: 'weekly' }, { fund: 'nope' }, { donor: { email: 'not-an-email' } }]) {
      const res = await checkout(body);
      assert.equal(res.status, 400, JSON.stringify(body));
    }
    assert.equal(await Donation.countDocuments(), 0);
  });

  test('a Stripe API failure returns 502; the record is kept as failed (never deleted) and is not shown as pending', async () => {
    fakeStripe.failNextCreate = true;
    assert.equal((await checkout()).status, 502);
    const d = await Donation.findOne();
    assert.equal(d.status, 'failed');
    assert.equal(d.failureReason, 'checkout_create_failed');
  });
});

describe('webhooks: security & idempotency', () => {
  test('rejects missing and invalid signatures', async () => {
    assert.equal((await request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').send('{}')).status, 400);
    const res = await signedWebhook(app, stripeEvent('checkout.session.completed', {}), 'whsec_wrong');
    assert.equal(res.status, 400);
    assert.match(res.body.error.message, /signature/i);
  });

  test('the success redirect alone never marks a donation paid', async () => {
    const { sessionId } = (await checkout()).body;
    const status = await request(app).get(`/api/donations/session/${sessionId}`);
    assert.equal(status.body.status, 'pending');
    assert.equal((await Donation.findOne()).status, 'pending');
  });

  test('checkout.session.completed marks paid once; duplicate deliveries do not re-send receipts', async () => {
    await checkout();
    const d = await Donation.findOne();
    const event = stripeEvent('checkout.session.completed', completedSession(d));
    const r1 = await signedWebhook(app, event);
    assert.equal(r1.status, 200);
    assert.equal(r1.body.outcome, 'paid');
    await whenIdle();
    const after1 = await Donation.findById(d._id);
    assert.equal(after1.status, 'paid');
    assert.equal(after1.stripe.paymentIntentId, 'pi_123');
    assert.equal(after1.stripe.customerId, 'cus_123');
    assert.ok(after1.receiptEmailSentAt);

    const receipts = () => sentEmails.filter((e) => e.to.includes('grace@example.com'));
    assert.equal(receipts().length, 1);
    assert.match(receipts()[0].subject, /\$50\.00/);
    assert.equal(sentEmails.filter((e) => e.to.includes('office@cvm.example')).length, 1, 'admin notified');

    // Same event re-delivered.
    const r2 = await signedWebhook(app, event);
    assert.equal(r2.body.duplicate, true);
    // Different event id, same session (e.g. async_payment_succeeded) — still no second receipt.
    await signedWebhook(app, stripeEvent('checkout.session.async_payment_succeeded', completedSession(d))).expect(200);
    await whenIdle();
    assert.equal(receipts().length, 1);
    assert.equal(await ProcessedWebhookEvent.countDocuments(), 2);

    const status = await request(app).get(`/api/donations/session/${d.stripe.checkoutSessionId}`);
    assert.deepEqual(status.body, { status: 'paid', amountCents: 5000, currency: 'usd', frequency: 'one-time', fund: 'general', donorFirstName: 'Grace' });
  });

  test('delayed payment methods stay pending, then fail cleanly', async () => {
    await checkout();
    const d = await Donation.findOne();
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedSession(d, { payment_status: 'unpaid' }))).expect(200);
    assert.equal((await Donation.findById(d._id)).status, 'pending');
    await signedWebhook(app, stripeEvent('checkout.session.async_payment_failed', completedSession(d, { payment_status: 'unpaid' }))).expect(200);
    assert.equal((await Donation.findById(d._id)).status, 'failed');
    await whenIdle();
    assert.equal(sentEmails.length, 0);
  });

  test('expired sessions are recorded; refunds update the record', async () => {
    await checkout();
    await checkout({ amountCents: 1000 });
    const [a, b] = await Donation.find().sort('createdAt');
    await signedWebhook(app, stripeEvent('checkout.session.expired', completedSession(b, { status: 'expired', payment_status: 'unpaid' }))).expect(200);
    assert.equal((await Donation.findById(b._id)).status, 'expired');
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedSession(a))).expect(200);
    await signedWebhook(app, stripeEvent('charge.refunded', { id: 'ch_1', payment_intent: 'pi_123', refunded: true })).expect(200);
    assert.equal((await Donation.findById(a._id)).status, 'refunded');
  });

  test('a test-mode service ignores live-mode events (and vice versa)', async () => {
    await checkout();
    const d = await Donation.findOne();
    const live = { ...stripeEvent('checkout.session.completed', completedSession(d)), livemode: true };
    const res = await signedWebhook(app, live).expect(200);
    assert.equal(res.body.reason, 'mode_mismatch');
    assert.equal((await Donation.findById(d._id)).status, 'pending');
    assert.equal(await ProcessedWebhookEvent.countDocuments(), 0);
  });

  test('events not created by this website are ignored', async () => {
    const res = await signedWebhook(app, stripeEvent('checkout.session.completed', { id: 'cs_test_other', mode: 'payment', payment_status: 'paid', metadata: {} }));
    assert.equal(res.body.outcome, 'ignored');
    const unknown = await signedWebhook(app, stripeEvent('payout.paid', { id: 'po_1' }));
    assert.equal(unknown.body.ignored, true);
  });

  test('a handler failure (e.g. database error) releases the claim so Stripe can retry, and the retry succeeds', async () => {
    await checkout();
    const d = await Donation.findOne();
    const event = stripeEvent('checkout.session.completed', completedSession(d));
    const original = Donation.findOneAndUpdate;
    Donation.findOneAndUpdate = () => { throw new Error('simulated database outage'); };
    try {
      const res = await signedWebhook(app, event);
      assert.equal(res.status, 500);
      assert.equal(await ProcessedWebhookEvent.countDocuments({ eventId: event.id }), 0);
    } finally { Donation.findOneAndUpdate = original; }
    const retry = await signedWebhook(app, event); // Stripe redelivers the same event
    assert.equal(retry.body.outcome, 'paid');
    assert.equal((await Donation.findById(d._id)).status, 'paid');
  });

  test('a malformed donation id in metadata is matched by session id (no 4xx retry storm)', async () => {
    await checkout();
    const d = await Donation.findOne();
    const res = await signedWebhook(app, stripeEvent('checkout.session.completed', completedSession(d, { metadata: { source: 'cvm-website', donationId: 'not-an-object-id' } })));
    assert.equal(res.status, 200);
    assert.equal((await Donation.findById(d._id)).status, 'paid');
  });

  test('status page reconciles a pending donation directly with Stripe (server-to-server)', async () => {
    const { sessionId } = (await checkout()).body;
    const d = await Donation.findOne();
    fakeStripe.sessions.set(sessionId, completedSession(d));
    const res = await request(app).get(`/api/donations/session/${sessionId}`);
    assert.equal(res.body.status, 'paid');
    assert.ok(stripeCalls.some((c) => c.method === 'checkout.sessions.retrieve'));
  });
});

describe('monthly (recurring) donations', () => {
  async function startMonthly() {
    await checkout({ frequency: 'monthly', amountCents: 2500 });
    return Donation.findOne();
  }

  test('first invoice + checkout completion (either order) record exactly one payment', async () => {
    const d = await startMonthly();
    // invoice.paid can arrive before checkout.session.completed
    await signedWebhook(app, stripeEvent('invoice.paid', invoice(d))).expect(200);
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedSession(d))).expect(200);
    const rec = await RecurringDonation.findOne();
    assert.equal(rec.status, 'active');
    assert.equal(rec.paymentsCount, 1);
    assert.equal(rec.totalPaidCents, 2500);
    const paid = await Donation.find({ status: 'paid' });
    assert.equal(paid.length, 1);
    assert.equal(paid[0].stripe.subscriptionId, 'sub_123');
    assert.equal(String(paid[0].recurring), String(rec._id));
    await whenIdle();
    const donorEmails = sentEmails.filter((e) => e.to.includes('grace@example.com'));
    assert.equal(donorEmails.length, 1);
    assert.match(donorEmails[0].subject, /Thank you for your gift/);
  });

  test('renewals create one record per invoice and send a monthly confirmation', async () => {
    const d = await startMonthly();
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedSession(d))).expect(200);
    const renewal = invoice(d, { id: 'in_second', billing_reason: 'subscription_cycle' });
    await signedWebhook(app, stripeEvent('invoice.paid', renewal)).expect(200);
    await signedWebhook(app, stripeEvent('invoice.paid', renewal)).expect(200); // different event id, same invoice
    const paid = await Donation.find({ status: 'paid' }).sort('createdAt');
    assert.equal(paid.length, 2);
    assert.equal(paid[1].stripe.invoiceId, 'in_second');
    assert.equal(paid[1].frequency, 'monthly');
    assert.equal(paid[1].donor.name, 'Grace Doe');
    const rec = await RecurringDonation.findOne();
    assert.equal(rec.paymentsCount, 2);
    assert.equal(rec.totalPaidCents, 5000);
    await whenIdle();
    const monthly = sentEmails.filter((e) => /monthly gift/i.test(e.subject) && e.to.includes('grace@example.com'));
    assert.equal(monthly.length, 1);
  });

  test('failed renewal marks past_due and notifies donor once; cancellation is tracked', async () => {
    const d = await startMonthly();
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedSession(d))).expect(200);
    const failed = invoice(d, { id: 'in_fail', billing_reason: 'subscription_cycle', amount_paid: 0, status: 'open' });
    await signedWebhook(app, stripeEvent('invoice.payment_failed', failed)).expect(200);
    await signedWebhook(app, stripeEvent('invoice.payment_failed', failed)).expect(200);
    assert.equal((await RecurringDonation.findOne()).status, 'past_due');
    assert.equal((await Donation.findOne({ 'stripe.invoiceId': 'in_fail' })).status, 'failed');
    await whenIdle();
    assert.equal(sentEmails.filter((e) => /could not be processed/.test(e.subject)).length, 1);

    await signedWebhook(app, stripeEvent('customer.subscription.deleted', { id: 'sub_123', status: 'canceled', canceled_at: 1_800_000_000, metadata: { source: 'cvm-website' } })).expect(200);
    const rec = await RecurringDonation.findOne();
    assert.equal(rec.status, 'canceled');
    assert.ok(rec.canceledAt);
  });

  test('admin can cancel a monthly gift (calls Stripe)', async () => {
    const d = await startMonthly();
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedSession(d))).expect(200);
    const rec = await RecurringDonation.findOne();
    const a = { Authorization: `Bearer ${await login(app, { role: 'admin' })}` };
    const res = await request(app).post(`/api/admin/donations/recurring/${rec.id}/cancel`).set(a);
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'canceled');
    assert.ok(stripeCalls.some((c) => c.method === 'subscriptions.cancel' && c.id === 'sub_123'));
  });
});

describe('admin donation records', () => {
  test('list, filter, totals and CSV export (formula-injection safe)', async () => {
    await checkout({ donor: { ...donor, name: '=HYPERLINK("http://evil")' } });
    await checkout({ amountCents: 1000 });
    const [d] = await Donation.find().sort('createdAt');
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedSession(d))).expect(200);

    const a = { Authorization: `Bearer ${await login(app, { role: 'admin' })}` };
    const list = await request(app).get('/api/admin/donations?status=paid').set(a);
    assert.equal(list.body.total, 1);
    assert.deepEqual(list.body.paidTotals, [{ currency: 'usd', totalCents: 5000, count: 1 }]);
    const search = await request(app).get('/api/admin/donations?q=grace@example').set(a);
    assert.equal(search.body.total, 2);

    const csv = await request(app).get('/api/admin/donations/export.csv').set(a);
    assert.equal(csv.status, 200);
    assert.match(csv.headers['content-type'], /text\/csv/);
    assert.match(csv.headers['content-disposition'], /attachment; filename="cvm-donations-/);
    assert.ok(csv.text.includes(`"'=HYPERLINK(""http://evil"")"`), 'formula neutralised');
    assert.equal(csv.text.trim().split('\n').length, 3);

    const dash = await request(app).get('/api/admin/dashboard').set(a);
    assert.equal(dash.body.donations.last30Days[0].totalCents, 5000);
  });
});
