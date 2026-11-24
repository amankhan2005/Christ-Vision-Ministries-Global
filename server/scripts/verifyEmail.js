/**
 * Real Resend delivery check — sends every CVM email template to ONE address you choose.
 *
 *   npm run verify:email -- --to you@example.com
 *
 * 1. Checks the sending domain of EMAIL_FROM is verified in Resend (needs a "full access" key;
 *    a "sending access" key skips this step and says so).
 * 2. Sends each template through the app's own email service (same code path as production),
 *    with "[TEST]" in the subject, to --to only. Admin alerts also go to --to, never to the
 *    real ADMIN_NOTIFY_EMAILS list.
 * 3. Polls Resend for each message's delivery status (delivered / bounced / …) for up to 90 s.
 * Nothing is written to the database. API keys are never printed.
 */
import { Resend } from 'resend';
import mongoose from 'mongoose';
import { getEnv } from '../config/env.js';
import { sendTemplate, setEmailTransport } from '../services/email.service.js';
import { templates } from '../templates/emails/index.js';
import { sampleEmailData } from './emailSamples.js';

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : undefined; };
const to = arg('to');
if (!to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) {
  console.error('Usage: npm run verify:email -- --to you@example.com   (the only address that will receive test emails)');
  process.exit(1);
}

const env = getEnv();
if (!env.emailEnabled) {
  console.error('RESEND_API_KEY and EMAIL_FROM must be set (in server/.env or the environment).');
  process.exit(1);
}
const resend = new Resend(env.RESEND_API_KEY);
const fromDomain = (/@([^>\s]+)>?\s*$/.exec(env.EMAIL_FROM) || [])[1]?.toLowerCase();
console.info(`From: ${env.EMAIL_FROM}\nTo:   ${to}\n`);

// 1. Sender domain
if (fromDomain === 'resend.dev') {
  console.warn('! EMAIL_FROM uses resend.dev (Resend\'s test sender): it only delivers to the Resend account owner\'s address,\n  and production refuses it. Verify christvisionministries.org in Resend before going live.\n');
} else {
  const { data, error } = await resend.domains.list();
  if (error) {
    console.warn(`! Could not list domains (${error.name || error.message}). A "sending access" key can't — check Resend → Domains manually.\n`);
  } else {
    const d = data?.data?.find((x) => x.name.toLowerCase() === fromDomain);
    if (!d) { console.error(`✗ ${fromDomain} is not added in Resend → Domains. Add it and publish its DNS records (SPF, DKIM).`); process.exit(1); }
    console.info(`${d.status === 'verified' ? '✓' : '✗'} Domain ${d.name}: ${d.status}${d.region ? ` (region ${d.region})` : ''}`);
    if (d.status !== 'verified') { console.error('  Publish the DNS records shown in Resend → Domains, then press Verify. Emails will be rejected until then.'); process.exit(1); }
  }
}

// 2. Send every template via the app's email service (DB not needed: settings fall back to defaults)
mongoose.set('bufferCommands', false);
if (env.MONGODB_URI && process.argv.includes('--with-settings')) await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 }).catch(() => {});
const client = new Resend(env.RESEND_API_KEY);
setEmailTransport((payload, options) => client.emails.send({ ...payload, subject: `[TEST] ${payload.subject}` }, options));

const order = ['donationReceipt', 'monthlyDonationConfirmation', 'adminNewDonation', 'donationFailed', 'adminNewContact', 'contactConfirmation', 'adminNewPrayer', 'prayerConfirmation', 'eventRegistrationConfirmation'];
const sent = [];
for (const name of order.filter((n) => templates[n])) {
  const r = await sendTemplate(name, to, sampleEmailData[name]);
  if (r.ok) { sent.push({ name, id: r.id }); console.info(`  sent    ${name.padEnd(30)} ${r.id}`); }
  else console.error(`✗ failed  ${name.padEnd(30)} ${r.error?.message || r.reason || 'unknown error'}`);
}
if (mongoose.connection.readyState) await mongoose.disconnect();

// 3. Delivery status from Resend
console.info('\nWaiting for delivery events (up to 90 s)…');
const final = new Map();
const deadline = Date.now() + 90_000;
while (Date.now() < deadline && final.size < sent.length) {
  await new Promise((r) => setTimeout(r, 5000));
  for (const s of sent.filter((x) => !final.has(x.id))) {
    const { data } = await resend.emails.get(s.id);
    if (data?.last_event && !['queued', 'scheduled', 'sent'].includes(data.last_event)) final.set(s.id, data.last_event);
  }
}
let ok = true;
for (const s of sent) {
  const status = final.get(s.id) || 'sent (no delivery event yet)';
  if (status !== 'delivered' && !['opened', 'clicked'].includes(status)) ok = false;
  console.info(`  ${status === 'delivered' || status === 'opened' || status === 'clicked' ? '✓' : '…'} ${s.name.padEnd(30)} ${status}`);
}
console.info(ok && sent.length === order.length
  ? `\nAll ${sent.length} emails delivered to ${to}. Now open them and check rendering (Gmail, Outlook, Apple Mail).`
  : '\nNot every email is confirmed delivered yet — check Resend → Emails for details before relying on email.');
process.exit(ok ? 0 : 2);
