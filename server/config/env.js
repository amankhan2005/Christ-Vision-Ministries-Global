import { z } from 'zod';

/**
 * Validates process.env once at startup.
 *
 * Deployed environments run with NODE_ENV=production and must declare APP_ENV:
 *   - APP_ENV=staging     → Stripe TEST keys only (a live key refuses to boot), `staging` database
 *   - APP_ENV=production  → Stripe LIVE keys only (a test key refuses to boot), production database
 * In both, every integration secret is mandatory, URLs must be https, and the MongoDB URI must
 * name its database explicitly. In development/test, Stripe and Resend may be absent: those
 * features respond with 503 "not configured" instead of pretending to succeed.
 * Cloudinary is optional everywhere: it only stores photos admins attach to events. Without it,
 * event-image upload returns a clear 503 and the rest of the site is unaffected.
 */
const csv = (v) =>
  (v || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const base = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_ENV: z.enum(['development', 'test', 'staging', 'production']).optional(),
  PORT: z.coerce.number().int().positive().default(5050),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  CORS_ORIGINS: z.string().optional(),
  API_PUBLIC_URL: z.string().url().default('http://localhost:5050'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),

  // Secret (sk_) or restricted (rk_) key, test or live. Publishable keys (pk_) are rejected.
  STRIPE_SECRET_KEY: z.string().regex(/^(sk|rk)_(test|live)_/, 'must be a secret (sk_…) or restricted (rk_…) key').optional().or(z.literal('')),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_').optional().or(z.literal('')),
  DONATION_CURRENCY: z.string().length(3).default('usd'),
  DONATION_MIN_CENTS: z.coerce.number().int().min(50).default(100),
  DONATION_MAX_CENTS: z.coerce.number().int().positive().default(5_000_000),

  RESEND_API_KEY: z.string().startsWith('re_').optional().or(z.literal('')),
  EMAIL_FROM: z.string().optional(),
  EMAIL_REPLY_TO: z.string().email().optional().or(z.literal('')),
  ADMIN_NOTIFY_EMAILS: z.string().optional(),

  CLOUDINARY_CLOUD_NAME: z.string().optional().or(z.literal('')),
  CLOUDINARY_API_KEY: z.string().optional().or(z.literal('')),
  CLOUDINARY_API_SECRET: z.string().optional().or(z.literal('')),
  CLOUDINARY_FOLDER: z.string().regex(/^[A-Za-z0-9_\-/]+$/, 'Letters, numbers, - _ / only').default('cvm'),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(8),
  LOG_REQUESTS: z.enum(['true', 'false']).default('true'),
});

export function parseEnv(source = process.env) {
  const parsed = base.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  const e = parsed.data;

  const deployed = e.NODE_ENV === 'production';
  const appEnv = e.APP_ENV || (deployed ? undefined : e.NODE_ENV);
  if (deployed) checkDeployed(e, appEnv);
  const cloudinaryVars = [e.CLOUDINARY_CLOUD_NAME, e.CLOUDINARY_API_KEY, e.CLOUDINARY_API_SECRET].filter(Boolean).length;
  if (cloudinaryVars && cloudinaryVars < 3) throw new Error('Set all three CLOUDINARY_* variables, or none (event-image uploads are then disabled).');
  if (e.DONATION_MAX_CENTS <= e.DONATION_MIN_CENTS) throw new Error('DONATION_MAX_CENTS must exceed DONATION_MIN_CENTS');

  return Object.freeze({
    ...e,
    appEnv,
    isProd: deployed,
    isLiveProduction: appEnv === 'production',
    isTest: e.NODE_ENV === 'test',
    corsOrigins: [...new Set([e.CLIENT_URL, ...csv(e.CORS_ORIGINS)])],
    adminNotifyEmails: csv(e.ADMIN_NOTIFY_EMAILS),
    stripeEnabled: Boolean(e.STRIPE_SECRET_KEY && e.STRIPE_WEBHOOK_SECRET),
    emailEnabled: Boolean(e.RESEND_API_KEY && e.EMAIL_FROM),
    cloudinaryEnabled: Boolean(e.CLOUDINARY_CLOUD_NAME && e.CLOUDINARY_API_KEY && e.CLOUDINARY_API_SECRET),
    stripeMode: stripeKeyMode(e.STRIPE_SECRET_KEY),
  });
}

function stripeKeyMode(key) {
  if (!key) return 'disabled';
  return /^(sk|rk)_live_/.test(key) ? 'live' : 'test';
}

/** Database name from a mongodb:// or mongodb+srv:// URI ('' when none is given). */
export function mongoDbName(uri) {
  const m = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/.exec(uri || '');
  return m ? decodeURIComponent(m[1]) : '';
}

const isLocal = (u) => /^https?:\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/i.test(u);

/** Safety rules for deployed (NODE_ENV=production) services. */
function checkDeployed(e, appEnv) {
  if (!['staging', 'production'].includes(appEnv)) {
    throw new Error('APP_ENV must be "staging" or "production" when NODE_ENV=production.');
  }
  const required = ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'RESEND_API_KEY', 'EMAIL_FROM', 'ADMIN_NOTIFY_EMAILS', 'CORS_ORIGINS'];
  const missing = required.filter((k) => !e[k]);
  if (missing.length) throw new Error(`Missing required ${appEnv} environment variables: ${missing.join(', ')}`);

  const problems = [];
  const mode = stripeKeyMode(e.STRIPE_SECRET_KEY);
  if (appEnv === 'production' && mode !== 'live') {
    problems.push('APP_ENV=production requires a LIVE Stripe key (sk_live_/rk_live_). Test keys belong on staging.');
  }
  if (appEnv === 'staging' && mode === 'live') {
    problems.push('APP_ENV=staging must use a Stripe TEST key (sk_test_/rk_test_) — never live credentials.');
  }

  const db = mongoDbName(e.MONGODB_URI);
  if (!db) problems.push('MONGODB_URI must name its database (…mongodb.net/<database>?…), otherwise MongoDB uses "test".');
  else if (appEnv === 'staging' && !/staging/i.test(db)) problems.push(`Staging database name must contain "staging" (got "${db}") so it can never be the production database.`);
  else if (appEnv === 'production' && /staging|test|e2e|dev/i.test(db)) problems.push(`Production database name looks like a non-production one ("${db}").`);

  const urls = { CLIENT_URL: e.CLIENT_URL, API_PUBLIC_URL: e.API_PUBLIC_URL };
  csv(e.CORS_ORIGINS).forEach((o, i) => { urls[`CORS_ORIGINS[${i}]`] = o; });
  for (const [k, v] of Object.entries(urls)) {
    if (!/^https:\/\//.test(v) || isLocal(v)) problems.push(`${k} must be a public https URL (got "${v}").`);
  }

  if (appEnv === 'production' && /@resend\.dev\b/i.test(e.EMAIL_FROM)) {
    problems.push('EMAIL_FROM uses Resend\'s test domain (resend.dev), which only delivers to the Resend account owner. Use the verified church domain.');
  }
  if (problems.length) throw new Error(`Unsafe ${appEnv} configuration:\n  - ${problems.join('\n  - ')}`);
}

let cached;
export function getEnv() {
  if (!cached) cached = parseEnv();
  return cached;
}
/** Test helper: re-read process.env. */
export function resetEnv() {
  cached = undefined;
}
