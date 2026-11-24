import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown } from './helpers.js';
import { setStripeClient } from '../services/stripe.service.js';

let app;
before(async () => {
  ({ app } = await setup({ STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '' }));
  setStripeClient(undefined);
});
after(teardown);

test('without Stripe keys, giving reports "not configured" (503) instead of faking success', async () => {
  const cfg = await request(app).get('/api/donations/config');
  assert.equal(cfg.body.enabled, false);
  assert.equal(cfg.body.mode, 'disabled');
  const res = await request(app).post('/api/donations/checkout').send({ frequency: 'one-time', amountCents: 5000, donor: { email: 'a@b.org' } });
  assert.equal(res.status, 503);
  const hook = await request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').send('{}');
  assert.equal(hook.status, 503);
});
