import { Resend } from 'resend';
import { getEnv } from '../config/env.js';
import { SiteSettings } from '../models/index.js';
import { templates } from '../templates/emails/index.js';

/**
 * Reusable transactional email service backed by Resend.
 *
 * Email failures never break the user-facing request: callers get
 * { ok:false } and the failure is logged. When Resend is not configured
 * (development only — production refuses to boot) emails are skipped and
 * logged, never reported as sent.
 */
let transport; // (payload, options) => Promise<{ data, error }>

export function setEmailTransport(fn) {
  transport = fn;
}

function getTransport() {
  if (transport) return transport;
  const env = getEnv();
  if (!env.emailEnabled) return null;
  const client = new Resend(env.RESEND_API_KEY);
  transport = (payload, options) => client.emails.send(payload, options);
  return transport;
}

async function context() {
  const env = getEnv();
  let org = {};
  try {
    org = (await SiteSettings.findOne({ key: 'site' }).lean()) || {};
  } catch {
    /* settings unavailable — fall back to defaults */
  }
  return {
    org,
    logoUrl: org.logo?.url || '',
    urls: { client: env.CLIENT_URL.replace(/\/$/, ''), admin: `${env.CLIENT_URL.replace(/\/$/, '')}/admin` },
  };
}

export async function sendEmail({ to, subject, html, text, replyTo, idempotencyKey, tags }) {
  const env = getEnv();
  const recipients = [].concat(to).filter(Boolean);
  if (!recipients.length) return { ok: false, skipped: true, reason: 'no-recipient' };

  const send = getTransport();
  if (!send) {
    console.warn(`[email] Resend not configured — skipped "${subject}" to ${recipients.length} recipient(s)`);
    return { ok: false, skipped: true, reason: 'not-configured' };
  }
  try {
    // Never let a slow email provider hold up the caller (e.g. a Stripe webhook).
    const timeoutMs = Number(process.env.EMAIL_TIMEOUT_MS || 10000);
    let timer;
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`email timed out after ${timeoutMs}ms`)), timeoutMs); });
    const { data, error } = await Promise.race([send(
      {
        from: env.EMAIL_FROM,
        to: recipients,
        subject,
        html,
        text,
        replyTo: replyTo || env.EMAIL_REPLY_TO || undefined,
        tags,
      },
      idempotencyKey ? { idempotencyKey } : undefined,
    ), timeout]).finally(() => clearTimeout(timer));
    if (error) {
      console.error(`[email] Resend rejected "${subject}":`, error.message || error);
      return { ok: false, error };
    }
    return { ok: true, id: data?.id };
  } catch (err) {
    console.error(`[email] send failed "${subject}":`, err.message);
    return { ok: false, error: err };
  }
}

/** Render a named template and send it. */
export async function sendTemplate(name, to, data, opts = {}) {
  const tpl = templates[name];
  if (!tpl) throw new Error(`Unknown email template: ${name}`);
  const ctx = await context();
  const { subject, html, text } = tpl(ctx, data);
  return sendEmail({ to, subject, html, text, ...opts, tags: [{ name: 'template', value: name }] });
}

export async function notifyAdmins(name, data, opts = {}) {
  const recipients = getEnv().adminNotifyEmails;
  if (!recipients.length) return { ok: false, skipped: true, reason: 'no-admin-recipients' };
  return sendTemplate(name, recipients, data, opts);
}
