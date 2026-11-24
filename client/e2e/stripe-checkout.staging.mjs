/**
 * Hosted Stripe Checkout verification against STAGING (test mode only — never real money).
 *
 *   node e2e/stripe-checkout.staging.mjs \
 *     --site https://staging--<netlify-site>.netlify.app \
 *     --api  https://cvm-api-staging.onrender.com \
 *     --email you@yourdomain.org            # receipts go here
 *     [--admin-email … --admin-password …]  # or env CVM_ADMIN_EMAIL / CVM_ADMIN_PASSWORD
 *     [--headed]
 *
 * Drives the real donate page in Chrome → Stripe's hosted Checkout → back to the site, then
 * confirms each outcome through the API (and the admin API when credentials are given):
 *   1. one-time gift, card 4242…            → paid, success page, refresh-safe
 *   2. declined card 4000 0000 0000 0002    → decline shown, nothing marked paid
 *   3. donor clicks "back" on Checkout      → record canceled
 *   4. monthly gift, card 4242…             → paid + active recurring gift
 * SAFETY: before typing anything into Checkout it requires a `cs_test_` session ID and aborts
 * otherwise. Stripe's own test cards cannot move real money.
 * Stripe's Checkout markup is Stripe's, not ours; if a selector below stops matching, the script
 * stops with a clear message and a screenshot rather than guessing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; };
const SITE = arg('site')?.replace(/\/$/, '');
const API = arg('api')?.replace(/\/$/, '');
const EMAIL = arg('email');
const ADMIN_EMAIL = arg('admin-email') || process.env.CVM_ADMIN_EMAIL;
const ADMIN_PASSWORD = arg('admin-password') || process.env.CVM_ADMIN_PASSWORD;
if (!SITE || !API || !EMAIL) {
  console.error('Usage: node e2e/stripe-checkout.staging.mjs --site <staging site> --api <staging API> --email <your inbox>');
  process.exit(1);
}
if (/^https:\/\/(www\.)?christvisionministries\.org/.test(SITE)) {
  console.error('✗ Refusing to run against the production website. Use the staging deploy.');
  process.exit(1);
}
const OUT = path.resolve('test-results/stripe-staging');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const record = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.info(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); };

async function json(url, opts) {
  const r = await fetch(url, opts);
  const body = await r.json().catch(() => ({}));
  return { status: r.status, body };
}

async function adminToken() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return null;
  const { status, body } = await json(`${API}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }) });
  if (status !== 200) throw new Error(`Admin login failed (${status})`);
  return body.token;
}

async function startGift(page, { frequency, dollars, label }) {
  await page.goto(`${SITE}/donate/`);
  if (frequency === 'monthly') await page.getByRole('radio', { name: /monthly/i }).click();
  await page.getByPlaceholder('Other amount').fill(String(dollars));
  await page.locator('input[autocomplete="name"]').fill(`CVM Staging ${label}`);
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.getByRole('button', { name: /give/i }).click();
  await page.waitForURL(/checkout\.stripe\.com/, { timeout: 60_000 }); // staging API may be waking up
  const url = page.url();
  const session = /(cs_(test|live)_[A-Za-z0-9]+)/.exec(url)?.[1];
  if (!session || !session.startsWith('cs_test_')) {
    console.error(`✗ ABORT: Checkout session is not a TEST session (${session || 'unknown'}). Nothing was entered.`);
    process.exit(3);
  }
  return session;
}

async function payWithCard(page, card) {
  const accordion = page.locator('[data-testid="card-accordion-item-button"]');
  if (await accordion.isVisible().catch(() => false)) await accordion.click();
  await page.locator('#cardNumber').fill(card);
  await page.locator('#cardExpiry').fill('12 / 34');
  await page.locator('#cardCvc').fill('123');
  const name = page.locator('#billingName');
  if (await name.isVisible().catch(() => false)) await name.fill('CVM Staging Test');
  const zip = page.locator('#billingPostalCode');
  if (await zip.isVisible().catch(() => false)) await zip.fill('01611');
  await page.locator('button[type="submit"], .SubmitButton').first().click();
}

async function sessionStatus(session, want, timeoutMs = 60_000) {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) {
    last = await json(`${API}/api/donations/session/${session}`);
    if (last.body?.status === want) return last.body;
    await new Promise((r) => setTimeout(r, 3000));
  }
  return last?.body;
}

const browser = await chromium.launch({ channel: 'chrome', headless: !process.argv.includes('--headed') });
const page = await browser.newPage();
const sessions = {};
try {
  const health = await json(`${API}/health`);
  record('API reachable', health.status === 200, `HTTP ${health.status}`);

  // 1. One-time success
  sessions.success = await startGift(page, { frequency: 'one-time', dollars: 5, label: 'one-time' });
  await payWithCard(page, '4242424242424242');
  await page.waitForURL(/\/donate\/success\//, { timeout: 90_000 });
  await page.getByRole('status').filter({ hasText: 'Status: paid' }).waitFor({ timeout: 60_000 });
  const paid = await sessionStatus(sessions.success, 'paid');
  record('One-time 4242 → paid (webhook processed)', paid?.status === 'paid', `${paid?.amountCents} ${paid?.currency}`);
  for (let i = 0; i < 3; i += 1) await page.reload();
  await page.getByRole('status').filter({ hasText: 'Status: paid' }).waitFor({ timeout: 30_000 });
  record('Success page refreshed 3× — still paid', true);
  await page.screenshot({ path: path.join(OUT, '1-success.png') });

  // 2. Declined card
  sessions.declined = await startGift(page, { frequency: 'one-time', dollars: 6, label: 'declined' });
  await payWithCard(page, '4000000000000002');
  const declined = await page.getByText(/declined/i).first().waitFor({ timeout: 30_000 }).then(() => true).catch(() => false);
  await page.screenshot({ path: path.join(OUT, '2-declined.png') });
  record('Declined card shows Stripe’s decline message', declined);
  const stillPending = await json(`${API}/api/donations/session/${sessions.declined}`);
  record('Declined gift is NOT marked paid', stillPending.body?.status !== 'paid', `status ${stillPending.body?.status}`);

  // 3. Cancel from Checkout (Stripe's back link returns to /donate/?cancelled=1…)
  const back = page.locator('a[href*="cancelled=1"], [data-testid="business-link"]').first();
  if (!(await back.isVisible().catch(() => false))) throw new Error('Could not find Stripe Checkout’s "back" link (Stripe markup changed?)');
  await back.click();
  await page.waitForURL(/\/donate\/\?cancelled=1/, { timeout: 30_000 });
  const canceled = await sessionStatus(sessions.declined, 'canceled', 30_000);
  record('Leaving Checkout cancels the pending gift', canceled?.status === 'canceled', `status ${canceled?.status}`);

  // 4. Monthly
  sessions.monthly = await startGift(page, { frequency: 'monthly', dollars: 5, label: 'monthly' });
  await payWithCard(page, '4242424242424242');
  await page.waitForURL(/\/donate\/success\//, { timeout: 90_000 });
  const monthly = await sessionStatus(sessions.monthly, 'paid');
  record('Monthly 4242 → first payment paid', monthly?.status === 'paid' && monthly?.frequency === 'monthly');
  await page.screenshot({ path: path.join(OUT, '4-monthly.png') });

  // Admin view (optional)
  const token = await adminToken();
  if (token) {
    const auth = { headers: { Authorization: `Bearer ${token}` } };
    const list = await json(`${API}/api/admin/donations?q=${encodeURIComponent(EMAIL)}&limit=20`, auth);
    const mine = list.body.items || [];
    const bySession = (s) => mine.find((d) => d.stripe?.checkoutSessionId === s);
    record('Admin: one-time record paid, test mode', bySession(sessions.success)?.status === 'paid' && bySession(sessions.success)?.stripe?.livemode === false);
    record('Admin: declined/cancelled record canceled', bySession(sessions.declined)?.status === 'canceled');
    record('Admin: monthly record paid and linked to a recurring gift', bySession(sessions.monthly)?.status === 'paid' && Boolean(bySession(sessions.monthly)?.recurring));
    record('Admin: exactly one record per checkout', new Set(mine.map((d) => d.stripe?.checkoutSessionId)).size === mine.length);
    await new Promise((r) => setTimeout(r, 15_000)); // let receipts go out
    const sys = await json(`${API}/api/admin/system`, auth);
    record('Admin system: environment staging, Stripe test', sys.body.environment === 'staging' && sys.body.stripe === 'test', `${sys.body.environment}/${sys.body.stripe}`);
    record('Admin system: nothing needs review', sys.body.donations?.needsReview === 0, `${sys.body.donations?.needsReview}`);
    record('Admin system: no unsent receipts', sys.body.donations?.unsentReceipts === 0, `${sys.body.donations?.unsentReceipts}`);
    const receiptSent = bySession(sessions.success)?.receiptEmailSentAt
      || (await json(`${API}/api/admin/donations/${bySession(sessions.success)?._id}`, auth)).body?.receiptEmailSentAt;
    record('Receipt handed to Resend for the one-time gift', Boolean(receiptSent), receiptSent ? `at ${receiptSent}` : 'not yet');
  } else {
    console.info('· Admin checks skipped (no admin credentials given).');
  }
} catch (err) {
  await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
  record('Run completed', false, `${err.message.split('\n')[0]} (screenshot in ${OUT})`);
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.info(`\n${results.length - failed.length}/${results.length} checks passed. Checkout sessions: ${Object.values(sessions).join(', ')}`);
console.info(`Now confirm in your inbox (${EMAIL}) that the receipt and monthly confirmation arrived, and in Stripe (test mode) → Webhooks that every delivery returned 2xx.`);
process.exit(failed.length ? 1 : 0);
