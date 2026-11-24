/**
 * Concurrency, idempotency and integrity of the donation system — real MongoDB, real
 * Express app, real Stripe webhook signature verification (outbound Stripe API faked).
 */
import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import request from 'supertest';
import { setup, teardown, resetDb, login, sentEmails, stripeCalls, fakeStripe, signedWebhook, stripeEvent, restoreEmailTransport } from './helpers.js';
import { Donation, RecurringDonation, ProcessedWebhookEvent } from '../models/index.js';
import { whenIdle } from '../utils/background.js';
import { recomputeRecurring, sweepDonationEmails } from '../services/donation.service.js';
import { setEmailTransport } from '../services/email.service.js';

let app;
before(async () => ({ app } = await setup()));
after(teardown);
beforeEach(async () => { await resetDb(); await restoreEmailTransport(); });

const donate = (i, extra = {}) => request(app).post('/api/donations/checkout').send({
  frequency: 'one-time', amountCents: 1000 + i * 100, donor: { name: `Donor ${i}`, email: `donor${i}@example.com` }, ...extra,
});
/** Build the checkout.session.completed payload Stripe would send for a session we created. */
const completedFor = (sessionId, over = {}) => {
  const s = fakeStripe.sessions.get(sessionId);
  return {
    id: s.id, object: 'checkout.session', mode: s.mode, status: 'complete', payment_status: 'paid', livemode: false,
    amount_total: s.amount_total, currency: s.currency, customer: `cus_${s.id.slice(-6)}`, payment_intent: `pi_${s.id.slice(-12)}`,
    client_reference_id: s.metadata.donationId, customer_details: { email: s.customer_email, name: null }, metadata: s.metadata, ...over,
  };
};
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(([, v]) => v);

describe('concurrent donors', () => {
  test('25 simultaneous checkouts: 25 records, 25 sessions, nothing mixed between donors', async () => {
    const N = 25;
    fakeStripe.createDelayMs = 30;
    const res = await Promise.all(Array.from({ length: N }, (_, i) => donate(i)));
    assert.ok(res.every((r) => r.status === 201), JSON.stringify(res.map((r) => [r.status, r.body?.error?.message])));
    assert.equal(new Set(res.map((r) => r.body.sessionId)).size, N);
    const docs = await Donation.find().lean();
    assert.equal(docs.length, N);
    for (const d of docs) {
      const s = fakeStripe.sessions.get(d.stripe.checkoutSessionId);
      assert.equal(s.metadata.donationId, String(d._id), 'session points at its own record');
      assert.equal(s.customer_email, d.donor.email, 'session carries its own donor');
      assert.equal(s.amount_total, d.amountCents, 'session charges its own amount');
      const i = Number(d.donor.email.match(/donor(\d+)@/)[1]);
      assert.equal(d.amountCents, 1000 + i * 100);
    }
  });

  test('25 donors paid concurrently, every webhook delivered 2–3 times out of order: each paid exactly once with its own receipt', async () => {
    const N = 25;
    const res = await Promise.all(Array.from({ length: N }, (_, i) => donate(i)));
    const deliveries = [];
    for (const r of res) {
      const payload = completedFor(r.body.sessionId);
      const evt = stripeEvent('checkout.session.completed', payload);
      deliveries.push(evt, evt); // the same event redelivered
      deliveries.push(stripeEvent('checkout.session.completed', payload)); // a different event id for the same session
    }
    const responses = await Promise.all(shuffle(deliveries).map((e) => signedWebhook(app, e)));
    assert.ok(responses.every((r) => [200, 409].includes(r.status)), 'only 200 (processed/duplicate) or 409 (in flight, Stripe retries)');
    // Stripe retries anything that got 409 — simulate those retries.
    const retried = shuffle(deliveries).filter((_, idx) => responses[idx]?.status === 409);
    for (const e of retried) assert.equal((await signedWebhook(app, e)).status, 200);
    await whenIdle();

    const docs = await Donation.find().lean();
    assert.equal(docs.length, N, 'no duplicate donation records');
    assert.ok(docs.every((d) => d.status === 'paid'));
    for (const d of docs) {
      const mine = sentEmails.filter((e) => e.to.includes(d.donor.email));
      assert.equal(mine.length, 1, `exactly one receipt for ${d.donor.email}`);
      assert.match(mine[0].subject, new RegExp(`\\$${(d.amountCents / 100).toFixed(2).replace('.', '\\.')}`), 'receipt shows the donor’s own amount');
      assert.equal(d.stripe.paymentIntentId, `pi_${d.stripe.checkoutSessionId.slice(-12)}`, 'payment reference belongs to this donor’s session');
    }
    assert.equal(sentEmails.filter((e) => e.to.includes('office@cvm.example')).length, N, 'one admin notice per gift');
    assert.equal(await ProcessedWebhookEvent.countDocuments(), N * 2);
  });

  test('the same event delivered 4 times at the same instant is processed once', async () => {
    const r = await donate(1);
    const evt = stripeEvent('checkout.session.completed', completedFor(r.body.sessionId));
    const out = await Promise.all([1, 2, 3, 4].map(() => signedWebhook(app, evt)));
    assert.equal(out.filter((x) => x.body.outcome === 'paid').length, 1);
    await whenIdle();
    assert.equal(sentEmails.filter((e) => e.to.includes('donor1@example.com')).length, 1);
  });
});

describe('duplicate checkout attempts', () => {
  test('double-click / retry with the same requestId → one donation, one Stripe session, same URL', async () => {
    fakeStripe.createDelayMs = 150;
    const requestId = crypto.randomUUID();
    const res = await Promise.all(Array.from({ length: 6 }, () => donate(7, { requestId })));
    assert.ok(res.every((r) => [200, 201].includes(r.status)), JSON.stringify(res.map((r) => r.status)));
    assert.equal(new Set(res.map((r) => r.body.url)).size, 1);
    assert.equal(await Donation.countDocuments(), 1);
    assert.equal(stripeCalls.filter((c) => c.method === 'checkout.sessions.create').length, 1);
    const again = await donate(7, { requestId });
    assert.equal(again.status, 200);
    assert.equal(again.body.url, res[0].body.url);
  });

  test('a requestId cannot be reused for different details', async () => {
    const requestId = crypto.randomUUID();
    await donate(1, { requestId }).expect(201);
    const r = await donate(1, { requestId, amountCents: 99900 });
    assert.equal(r.status, 409);
    assert.equal(await Donation.countDocuments(), 1);
  });

  test('retry after a Stripe outage resumes the same donation with the same Stripe idempotency key', async () => {
    const requestId = crypto.randomUUID();
    fakeStripe.failNextCreate = true;
    assert.equal((await donate(2, { requestId })).status, 502);
    const retry = await donate(2, { requestId });
    assert.equal(retry.status, 201);
    assert.equal(await Donation.countDocuments(), 1);
    const d = await Donation.findOne();
    assert.equal(d.status, 'pending');
    const keys = stripeCalls.filter((c) => c.method === 'checkout.sessions.create').map((c) => c.opts.idempotencyKey);
    assert.deepEqual(keys, [`checkout-${d.id}`, `checkout-${d.id}`]);
  });

  test('client-supplied status, currency or amounts are ignored; amounts are validated', async () => {
    const r = await donate(3, { status: 'paid', currency: 'eur', amountCents: 2500 });
    assert.equal(r.status, 201);
    const d = await Donation.findOne();
    assert.equal(d.status, 'pending');
    assert.equal(d.currency, 'usd');
    for (const amountCents of ['25.5', 0, -500, 99, 5_000_001, 'abc']) assert.equal((await donate(4, { amountCents })).status, 400, String(amountCents));
  });
});

describe('cancel, failure and out-of-order events', () => {
  test('cancel link expires the checkout and marks it canceled; wrong token is rejected', async () => {
    const r = await donate(1);
    const d = await Donation.findOne().select('+cancelToken');
    assert.equal((await request(app).post(`/api/donations/${d.id}/cancel`).send({ token: 'x'.repeat(24) })).status, 404);
    const ok = await request(app).post(`/api/donations/${d.id}/cancel`).send({ token: d.cancelToken });
    assert.deepEqual(ok.body, { status: 'canceled' });
    assert.ok(stripeCalls.some((c) => c.method === 'checkout.sessions.expire' && c.id === r.body.sessionId));
    assert.equal((await Donation.findById(d._id)).status, 'canceled');
    // A late "expired" webhook leaves it canceled.
    await signedWebhook(app, stripeEvent('checkout.session.expired', { ...completedFor(r.body.sessionId), status: 'expired', payment_status: 'unpaid' })).expect(200);
    assert.equal((await Donation.findById(d._id)).status, 'canceled');
  });

  test('cancel cannot override a payment that already completed', async () => {
    const r = await donate(1);
    fakeStripe.sessions.get(r.body.sessionId).status = 'complete';
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedFor(r.body.sessionId))).expect(200);
    const d = await Donation.findOne().select('+cancelToken');
    const res = await request(app).post(`/api/donations/${d.id}/cancel`).send({ token: d.cancelToken });
    assert.equal(res.body.status, 'paid');
    assert.equal((await Donation.findById(d._id)).status, 'paid');
  });

  test('late failure/expiry events never downgrade a paid donation', async () => {
    const r = await donate(1);
    const p = completedFor(r.body.sessionId);
    await signedWebhook(app, stripeEvent('checkout.session.completed', p)).expect(200);
    await signedWebhook(app, stripeEvent('checkout.session.async_payment_failed', { ...p, payment_status: 'unpaid' })).expect(200);
    await signedWebhook(app, stripeEvent('checkout.session.expired', { ...p, status: 'expired' })).expect(200);
    assert.equal((await Donation.findOne()).status, 'paid');
  });

  test('amount or currency mismatch is flagged for review and never marked paid', async () => {
    const r = await donate(1);
    const res = await signedWebhook(app, stripeEvent('checkout.session.completed', completedFor(r.body.sessionId, { amount_total: 1 })));
    assert.equal(res.body.outcome, 'needs-review');
    await whenIdle();
    const d = await Donation.findOne();
    assert.equal(d.status, 'pending');
    assert.equal(d.needsReview, true);
    assert.match(d.reviewReason, /amount_mismatch/);
    assert.equal(sentEmails.length, 0);
    const admin = { Authorization: `Bearer ${await login(app, { role: 'admin' })}` };
    assert.equal((await request(app).get('/api/admin/system').set(admin)).body.donations.needsReview, 1);
  });

  test('a session can never update another donor’s record', async () => {
    const a = await donate(1);
    const b = await donate(2);
    const recA = await Donation.findOne({ 'stripe.checkoutSessionId': a.body.sessionId });
    // Session B's event claiming to be donation A (e.g. tampered metadata) is refused.
    const forged = completedFor(b.body.sessionId, { metadata: { ...fakeStripe.sessions.get(b.body.sessionId).metadata, donationId: recA.id }, client_reference_id: recA.id });
    const res = await signedWebhook(app, stripeEvent('checkout.session.completed', forged));
    assert.equal(res.body.outcome, 'ignored');
    assert.equal((await Donation.findById(recA._id)).status, 'pending');
  });

  test('a verified CVM payment with no matching record is recovered, not lost', async () => {
    const ghostId = '64b7f0c2a1b2c3d4e5f60718';
    const session = { id: 'cs_test_recovered_000000000001', object: 'checkout.session', mode: 'payment', status: 'complete', payment_status: 'paid', livemode: false, amount_total: 4200, currency: 'usd', payment_intent: 'pi_recovered1', customer_details: { email: 'Lost@Example.com', name: 'Lost Donor' }, metadata: { source: 'cvm-website', donationId: ghostId, fund: 'general' } };
    const res = await signedWebhook(app, stripeEvent('checkout.session.completed', session));
    assert.equal(res.body.outcome, 'paid');
    const d = await Donation.findOne({ 'stripe.checkoutSessionId': session.id });
    assert.equal(d.status, 'paid');
    assert.equal(d.recoveredFromStripe, true);
    assert.equal(d.amountCents, 4200);
    assert.equal(d.donor.email, 'lost@example.com');
  });
});

describe('emails never block or undo a payment', () => {
  test('email provider down: payment stays paid; the sweeper delivers later, exactly once', async () => {
    setEmailTransport(async () => ({ data: null, error: { message: 'provider unavailable' } }));
    const r = await donate(1);
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedFor(r.body.sessionId))).expect(200);
    await whenIdle();
    let d = await Donation.findOne();
    assert.equal(d.status, 'paid');
    assert.equal(d.receiptEmailSentAt, undefined);
    assert.match(d.emails.lastError, /provider unavailable/);
    await restoreEmailTransport();
    assert.equal(await sweepDonationEmails({ olderThanMs: 0 }), 1);
    await sweepDonationEmails({ olderThanMs: 0 });
    d = await Donation.findOne();
    assert.ok(d.receiptEmailSentAt);
    assert.equal(sentEmails.filter((e) => e.to.includes('donor1@example.com')).length, 1);
  });

  test('a slow email provider does not delay the webhook acknowledgement', async () => {
    setEmailTransport(async (payload) => { await new Promise((res) => setTimeout(res, 3000)); sentEmails.push(payload); return { data: { id: 'slow' }, error: null }; });
    const r = await donate(1);
    const t0 = Date.now();
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedFor(r.body.sessionId))).expect(200);
    assert.ok(Date.now() - t0 < 1500, `webhook answered in ${Date.now() - t0}ms`);
    assert.equal((await Donation.findOne()).status, 'paid');
    await whenIdle();
  });
});

describe('success page refresh & recurring', () => {
  test('refreshing the success page many times changes nothing', async () => {
    const r = await donate(1);
    await signedWebhook(app, stripeEvent('checkout.session.completed', completedFor(r.body.sessionId))).expect(200);
    await whenIdle();
    const before = sentEmails.length;
    const statuses = await Promise.all(Array.from({ length: 8 }, () => request(app).get(`/api/donations/session/${r.body.sessionId}`)));
    assert.ok(statuses.every((s) => s.body.status === 'paid'));
    await whenIdle();
    assert.equal(await Donation.countDocuments(), 1);
    assert.equal(sentEmails.length, before);
  });

  test('concurrent deliveries of the same renewal invoice create one record; totals recompute after a crash', async () => {
    const r = await request(app).post('/api/donations/checkout').send({ frequency: 'monthly', amountCents: 2500, donor: { email: 'monthly@example.com', name: 'M D' } });
    const s = fakeStripe.sessions.get(r.body.sessionId);
    await signedWebhook(app, stripeEvent('checkout.session.completed', { ...completedFor(r.body.sessionId), subscription: 'sub_conc', invoice: 'in_first', payment_intent: null })).expect(200);
    const renewal = {
      id: 'in_renew', object: 'invoice', billing_reason: 'subscription_cycle', amount_paid: 2500, amount_due: 2500, currency: 'usd', customer: 'cus_x', customer_email: 'monthly@example.com', livemode: false, status: 'paid',
      status_transitions: { paid_at: Math.floor(Date.now() / 1000) + 5 },
      parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_conc', metadata: s.metadata } },
    };
    const out = await Promise.all(Array.from({ length: 5 }, () => signedWebhook(app, stripeEvent('invoice.paid', renewal))));
    assert.ok(out.every((x) => x.status === 200));
    assert.equal(await Donation.countDocuments({ 'stripe.invoiceId': 'in_renew' }), 1);
    let rec = await RecurringDonation.findOne({ 'stripe.subscriptionId': 'sub_conc' });
    assert.equal(rec.paymentsCount, 2);
    assert.equal(rec.totalPaidCents, 5000);
    // Simulate counters corrupted by a crash, then recompute from the payment records.
    await RecurringDonation.updateOne({ _id: rec._id }, { $set: { paymentsCount: 99, totalPaidCents: 1 } });
    await recomputeRecurring(rec._id);
    rec = await RecurringDonation.findById(rec._id);
    assert.equal(rec.paymentsCount, 2);
    assert.equal(rec.totalPaidCents, 5000);
    assert.equal(await RecurringDonation.countDocuments(), 1, 'one subscription record');
  });
});

describe('health & system status', () => {
  test('admin system status requires authorization', async () => {
    assert.equal((await request(app).get('/api/admin/system')).status, 401);
    const editor = { Authorization: `Bearer ${await login(app, { role: 'editor' })}` };
    assert.equal((await request(app).get('/api/admin/system').set(editor)).status, 403);
  });
});
