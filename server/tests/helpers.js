/**
 * Test harness: real MongoDB (mongodb-memory-server), real Express app, real
 * Stripe signature verification, real sharp processing and real Cloudinary URL
 * generation. Only the outbound network calls are substituted:
 *   - the Resend transport (captures emails instead of sending)
 *   - the Stripe API client (records requests)
 *   - the Cloudinary upload/destroy calls (records uploads)
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import Stripe from 'stripe';
import request from 'supertest';

export const WEBHOOK_SECRET = 'whsec_test_secret_for_unit_tests_only';

let mongod;
export const sentEmails = [];
export const stripeCalls = [];
export const cloudinaryCalls = [];

export const fakeCloudinary = {
  failNext: false,
  async upload(buffer, options) {
    cloudinaryCalls.push({ method: 'upload', buffer, options });
    if (fakeCloudinary.failNext) {
      fakeCloudinary.failNext = false;
      throw new Error('Cloudinary unavailable');
    }
    const sharp = (await import('sharp')).default;
    const meta = await sharp(buffer).metadata();
    return { public_id: `${options.folder}/${options.public_id}`, version: 1764000000, width: meta.width, height: meta.height, bytes: buffer.length, format: meta.format, resource_type: 'image' };
  },
  async destroy(publicId) {
    cloudinaryCalls.push({ method: 'destroy', publicId });
    return { result: 'ok' };
  },
};

export async function setup(envOverrides = {}) {
  mongod = await MongoMemoryServer.create();
  Object.assign(process.env, {
    NODE_ENV: 'test',
    MONGODB_URI: mongod.getUri('cvm-test'),
    JWT_SECRET: 'test-secret-that-is-definitely-longer-than-32-chars',
    CLIENT_URL: 'https://cvm.example',
    API_PUBLIC_URL: 'https://api.cvm.example',
    STRIPE_SECRET_KEY: 'sk_test_unit',
    STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
    RESEND_API_KEY: 're_unit_test',
    EMAIL_FROM: 'CVM <noreply@cvm.example>',
    ADMIN_NOTIFY_EMAILS: 'office@cvm.example',
    CLOUDINARY_CLOUD_NAME: 'cvm-test-cloud',
    CLOUDINARY_API_KEY: '123456789',
    CLOUDINARY_API_SECRET: 'cloudinary-test-secret',
    CLOUDINARY_FOLDER: 'cvm',
    ...envOverrides,
  });
  const { resetEnv } = await import('../config/env.js');
  resetEnv();
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));

  await restoreEmailTransport();
  const { setStripeClient } = await import('../services/stripe.service.js');
  setStripeClient(fakeStripe);
  const { setCloudinaryImpl } = await import('../services/cloudinary.service.js');
  setCloudinaryImpl(fakeCloudinary);

  const { createApp } = await import('../app.js');
  return { app: createApp() };
}

/** Default test transport: records every email instead of sending it. */
export async function restoreEmailTransport() {
  const { setEmailTransport } = await import('../services/email.service.js');
  setEmailTransport(async (payload, options) => {
    sentEmails.push({ ...payload, options });
    return { data: { id: `email_${sentEmails.length}` }, error: null };
  });
}

export async function teardown() {
  await mongoose.disconnect();
  await mongod?.stop();
}

export async function resetDb() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
  sentEmails.length = 0;
  stripeCalls.length = 0;
  cloudinaryCalls.length = 0;
  fakeCloudinary.failNext = false;
  fakeStripe.failNextCreate = false;
  fakeStripe.createDelayMs = 0;
  fakeStripe.sessions.clear();
  fakeStripe.idempotency.clear();
  fakeStripe.invoicesByPaymentIntent.clear();
  const { whenIdle } = await import('../utils/background.js');
  await whenIdle();
}

// ------------------------------------------------------------------ Stripe double
let seq = 0;
export const fakeStripe = {
  failNextCreate: false,
  createDelayMs: 0,
  sessions: new Map(),
  idempotency: new Map(),
  /** paymentIntentId → invoice object (what Stripe's InvoicePayment links). */
  invoicesByPaymentIntent: new Map(),
  invoicePayments: {
    async list(params) {
      stripeCalls.push({ method: 'invoicePayments.list', params });
      const inv = fakeStripe.invoicesByPaymentIntent.get(params?.payment?.payment_intent);
      const expanded = params?.expand?.includes('data.invoice');
      return { object: 'list', data: inv ? [{ object: 'invoice_payment', invoice: expanded ? inv : inv.id, payment: { type: 'payment_intent', payment_intent: params.payment.payment_intent } }] : [] };
    },
  },
  invoices: {
    async retrieve(id) {
      stripeCalls.push({ method: 'invoices.retrieve', id });
      const inv = [...fakeStripe.invoicesByPaymentIntent.values()].find((i) => i.id === id);
      if (!inv) throw new Error('No such invoice');
      return inv;
    },
  },
  checkout: {
    sessions: {
      async create(params, opts) {
        stripeCalls.push({ method: 'checkout.sessions.create', params, opts });
        if (fakeStripe.failNextCreate) {
          fakeStripe.failNextCreate = false;
          throw new Error('Stripe API unavailable');
        }
        seq += 1;
        const id = `cs_test_${'a'.repeat(20)}${seq}`;
        if (fakeStripe.createDelayMs) await new Promise((r) => setTimeout(r, fakeStripe.createDelayMs));
        const session = {
          id, url: `https://checkout.stripe.com/c/pay/${id}`, livemode: false, mode: params.mode, metadata: params.metadata, status: 'open', payment_status: 'unpaid',
          amount_total: params.line_items[0].price_data.unit_amount, currency: params.line_items[0].price_data.currency, customer_email: params.customer_email,
          expires_at: Math.floor(Date.now() / 1000) + 86400, params,
        };
        fakeStripe.idempotency.set(opts?.idempotencyKey, session);
        fakeStripe.sessions.set(id, session);
        return session;
      },
      async expire(id) {
        stripeCalls.push({ method: 'checkout.sessions.expire', id });
        const s = fakeStripe.sessions.get(id);
        if (!s) throw new Error('No such session');
        if (s.status === 'complete') { const e = new Error('Only Checkout Sessions with a status of open can be expired'); e.code = 'checkout_session_not_open'; throw e; }
        s.status = 'expired';
        return s;
      },
      async retrieve(id) {
        stripeCalls.push({ method: 'checkout.sessions.retrieve', id });
        const s = fakeStripe.sessions.get(id);
        if (!s) throw new Error('No such session');
        return s;
      },
    },
  },
  subscriptions: {
    async cancel(id) {
      stripeCalls.push({ method: 'subscriptions.cancel', id });
      return { id, status: 'canceled' };
    },
  },
};

// ------------------------------------------------------------------ helpers
export async function createAdmin({ role = 'superadmin', email = `${role}@cvm.example`, password = 'Str0ngPassword!', active = true } = {}) {
  const { AdminUser } = await import('../models/index.js');
  const user = new AdminUser({ name: `${role} user`, email, role, active });
  await user.setPassword(password);
  await user.save();
  return { user, email, password };
}

export async function login(app, opts = {}) {
  const { email, password } = await createAdmin(opts);
  const res = await request(app).post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.token;
}

export function signedWebhook(app, event, secret = WEBHOOK_SECRET) {
  const payload = JSON.stringify(event);
  const header = Stripe.webhooks.generateTestHeaderString({ payload, secret });
  return request(app).post('/api/webhooks/stripe').set('Stripe-Signature', header).set('Content-Type', 'application/json').send(payload);
}

let evt = 0;
export const stripeEvent = (type, object) => ({ id: `evt_test_${Date.now()}_${(evt += 1)}`, object: 'event', type, livemode: false, data: { object } });
