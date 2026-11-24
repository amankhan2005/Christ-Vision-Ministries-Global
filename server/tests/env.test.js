import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEnv } from '../config/env.js';

const base = { MONGODB_URI: 'mongodb://localhost/x', JWT_SECRET: 'x'.repeat(40) };

test('development boots without Stripe/Resend and reports them disabled', () => {
  const env = parseEnv({ ...base, NODE_ENV: 'development' });
  assert.equal(env.stripeEnabled, false);
  assert.equal(env.emailEnabled, false);
  assert.equal(env.stripeMode, 'disabled');
});

test('rejects a short JWT secret and a missing database URI', () => {
  assert.throws(() => parseEnv({ JWT_SECRET: 'short' }), /MONGODB_URI|JWT_SECRET/);
});

const deployed = {
  ...base, NODE_ENV: 'production', STRIPE_WEBHOOK_SECRET: 'whsec_abc', RESEND_API_KEY: 're_abc',
  EMAIL_FROM: 'CVM <noreply@christvisionministries.org>', ADMIN_NOTIFY_EMAILS: 'a@b.org, c@d.org',
  CORS_ORIGINS: 'https://www.example.org', CLIENT_URL: 'https://example.org', API_PUBLIC_URL: 'https://api.example.org',
};
const prod = { ...deployed, APP_ENV: 'production', STRIPE_SECRET_KEY: 'sk_live_abc', MONGODB_URI: 'mongodb+srv://u:p@c.mongodb.net/cvm?retryWrites=true' };
const staging = { ...deployed, APP_ENV: 'staging', STRIPE_SECRET_KEY: 'sk_test_abc', MONGODB_URI: 'mongodb+srv://u:p@c.mongodb.net/cvm-staging?retryWrites=true' };

test('a deployed service must declare APP_ENV', () => {
  const { APP_ENV, ...noAppEnv } = prod;
  assert.throws(() => parseEnv(noAppEnv), /APP_ENV must be "staging" or "production"/);
});

test('deployed services refuse to boot without integration secrets', () => {
  assert.throws(() => parseEnv({ ...base, NODE_ENV: 'production', APP_ENV: 'production' }), /STRIPE_SECRET_KEY.*STRIPE_WEBHOOK_SECRET.*RESEND_API_KEY/);
});

test('production boots with live keys; Cloudinary is optional', () => {
  const env = parseEnv(prod);
  assert.equal(env.appEnv, 'production');
  assert.equal(env.isLiveProduction, true);
  assert.equal(env.stripeMode, 'live');
  assert.equal(env.cloudinaryEnabled, false);
  assert.deepEqual(env.adminNotifyEmails, ['a@b.org', 'c@d.org']);
  assert.deepEqual(env.corsOrigins, ['https://example.org', 'https://www.example.org']);
  assert.equal(parseEnv({ ...prod, CLOUDINARY_CLOUD_NAME: 'cvm', CLOUDINARY_API_KEY: '1', CLOUDINARY_API_SECRET: 's' }).cloudinaryEnabled, true);
  assert.equal(parseEnv({ ...prod, STRIPE_SECRET_KEY: 'rk_live_restricted' }).stripeMode, 'live', 'restricted keys accepted');
});

test('production REFUSES Stripe test keys; staging REFUSES live keys', () => {
  assert.throws(() => parseEnv({ ...prod, STRIPE_SECRET_KEY: 'sk_test_abc' }), /requires a LIVE Stripe key/);
  assert.throws(() => parseEnv({ ...prod, STRIPE_SECRET_KEY: 'rk_test_abc' }), /requires a LIVE Stripe key/);
  assert.throws(() => parseEnv({ ...staging, STRIPE_SECRET_KEY: 'sk_live_abc' }), /must use a Stripe TEST key/);
  assert.throws(() => parseEnv({ ...staging, STRIPE_SECRET_KEY: 'rk_live_abc' }), /must use a Stripe TEST key/);
  const env = parseEnv(staging);
  assert.equal(env.stripeMode, 'test');
  assert.equal(env.isLiveProduction, false);
});

test('database names keep staging and production apart', () => {
  assert.throws(() => parseEnv({ ...staging, MONGODB_URI: 'mongodb+srv://u:p@c.mongodb.net/cvm?x=1' }), /must contain "staging"/);
  assert.throws(() => parseEnv({ ...prod, MONGODB_URI: 'mongodb+srv://u:p@c.mongodb.net/cvm-staging' }), /looks like a non-production/);
  assert.throws(() => parseEnv({ ...prod, MONGODB_URI: 'mongodb+srv://u:p@c.mongodb.net/?retryWrites=true' }), /must name its database/);
});

test('deployed URLs must be public https; production cannot send from resend.dev', () => {
  assert.throws(() => parseEnv({ ...prod, CLIENT_URL: 'http://example.org' }), /CLIENT_URL must be a public https URL/);
  assert.throws(() => parseEnv({ ...staging, CORS_ORIGINS: 'https://ok.org,http://localhost:5173' }), /CORS_ORIGINS\[1\]/);
  assert.throws(() => parseEnv({ ...prod, API_PUBLIC_URL: 'https://localhost' }), /API_PUBLIC_URL/);
  assert.throws(() => parseEnv({ ...prod, EMAIL_FROM: 'CVM <onboarding@resend.dev>' }), /resend\.dev/);
  assert.doesNotThrow(() => parseEnv({ ...staging, EMAIL_FROM: 'CVM <onboarding@resend.dev>' }), 'allowed on staging');
});

test('Cloudinary is all-or-nothing', () => {
  assert.throws(() => parseEnv({ ...base, CLOUDINARY_CLOUD_NAME: 'cvm' }), /all three CLOUDINARY_/);
});

test('rejects keys with the wrong prefix', () => {
  assert.throws(() => parseEnv({ ...base, STRIPE_SECRET_KEY: 'pk_test_publishable' }), /STRIPE_SECRET_KEY/);
});
