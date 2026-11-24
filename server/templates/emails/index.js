import { layout, p, quote, detailsTable } from './layout.js';
import { formatDateTime, formatMoney, formatDate } from '../../utils/format.js';
import { eventPath } from '../../config/sitePaths.js';

/**
 * Every template returns { subject, html, text }. `ctx` carries:
 *   org      — SiteSettings (brand name, contact)
 *   urls     — { client, admin }
 *   logoUrl  — absolute logo URL, optional
 */
const brandName = (ctx) => ctx.org?.brandName || 'Christ Vision Ministries Global';
const firstName = (name) => (name || '').trim().split(/\s+/)[0] || 'friend';

const plain = (lines) => lines.filter((l) => l !== null && l !== undefined).join('\n');

export function prayerConfirmation(ctx, { name }) {
  const subject = 'We received your prayer request';
  const heading = `We're praying with you, ${firstName(name)}`;
  const body = [
    p('Thank you for trusting us with your prayer request. It has been received and shared privately with our prayer team.'),
    p('"Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God." — Philippians 4:6'),
    p('If you would like to speak with someone, simply reply to this email or call us.'),
  ].join('');
  return {
    subject,
    html: layout({ preheader: 'Your prayer request has been received.', heading, bodyHtml: body, org: ctx.org, logoUrl: ctx.logoUrl }),
    text: plain([heading, '', 'Thank you for trusting us with your prayer request. It has been received and shared privately with our prayer team.', '', '— ' + brandName(ctx)]),
  };
}

export function contactConfirmation(ctx, { name, subject: topic, message }) {
  const subject = 'Thank you for contacting us';
  const heading = `Thank you, ${firstName(name)}`;
  const body = [
    p('We have received your message and someone from our church family will get back to you soon.'),
    detailsTable([['Subject', topic]]),
    quote(message),
  ].join('');
  return {
    subject,
    html: layout({ preheader: 'We received your message.', heading, bodyHtml: body, org: ctx.org, logoUrl: ctx.logoUrl, cta: { label: 'Visit our website', href: ctx.urls.client } }),
    text: plain([heading, '', 'We have received your message and will get back to you soon.', '', `Subject: ${topic}`, '', message, '', '— ' + brandName(ctx)]),
  };
}

/** Admin alert. Deliberately does NOT include prayer content — it stays in the dashboard. */
export function adminNewPrayer(ctx, { id, isAnonymous, createdAt }) {
  const subject = 'New prayer request received';
  const href = `${ctx.urls.admin}/prayer-requests/${id}`;
  const body = [
    p('A new prayer request has been submitted. For privacy, the request is not included in this email.'),
    detailsTable([['Submitted', formatDateTime(createdAt)], ['Anonymous', isAnonymous ? 'Yes' : 'No']]),
  ].join('');
  return {
    subject,
    html: layout({ preheader: 'Sign in to the dashboard to view it.', heading: subject, bodyHtml: body, org: ctx.org, cta: { label: 'Open in dashboard', href } }),
    text: plain([subject, '', 'Sign in to the dashboard to view it:', href]),
  };
}

export function adminNewContact(ctx, { id, name, email, phone, subject: topic, reason, message, createdAt }) {
  const subject = `New contact message: ${topic}`;
  const href = `${ctx.urls.admin}/contacts/${id}`;
  const body = [
    detailsTable([['From', name], ['Email', email], ['Phone', phone], ['Reason', reason], ['Received', formatDateTime(createdAt)]]),
    quote(message),
  ].join('');
  return {
    subject,
    html: layout({ preheader: `From ${name}`, heading: 'New contact message', bodyHtml: body, org: ctx.org, cta: { label: 'Open in dashboard', href } }),
    text: plain([subject, `From: ${name} <${email}>`, phone ? `Phone: ${phone}` : null, '', message, '', href]),
  };
}

export function donationReceipt(ctx, { donorName, amountCents, currency, frequency, fund, paidAt, reference }) {
  const amount = formatMoney(amountCents, currency);
  const subject = `Thank you for your gift of ${amount}`;
  const heading = `Thank you, ${firstName(donorName)}`;
  const body = [
    p(`Your generous ${frequency === 'monthly' ? 'first monthly ' : ''}gift to ${brandName(ctx)} has been received. Thank you for partnering with us in winning the lost, teaching the Word and serving the needy.`),
    detailsTable([
      ['Amount', amount],
      ['Type', frequency === 'monthly' ? 'Monthly (recurring)' : 'One-time'],
      ['Fund', fund],
      ['Date', formatDate(paidAt)],
      ['Reference', reference],
    ]),
    frequency === 'monthly' ? p('Your gift will repeat each month. To change or cancel it at any time, reply to this email or contact the church office.') : '',
    p('Please keep this email as your donation receipt.'),
  ].join('');
  return {
    subject,
    html: layout({ preheader: `Your ${amount} gift has been received.`, heading, bodyHtml: body, org: ctx.org, logoUrl: ctx.logoUrl }),
    text: plain([heading, '', `Amount: ${amount}`, `Type: ${frequency}`, `Fund: ${fund}`, `Date: ${formatDate(paidAt)}`, `Reference: ${reference}`, '', 'Please keep this email as your donation receipt.', '— ' + brandName(ctx)]),
  };
}

export function monthlyDonationConfirmation(ctx, { donorName, amountCents, currency, paidAt, reference, paymentNumber }) {
  const amount = formatMoney(amountCents, currency);
  const subject = `Your monthly gift of ${amount} — thank you`;
  const heading = `Thank you for your faithful giving, ${firstName(donorName)}`;
  const body = [
    p(`Your monthly gift to ${brandName(ctx)} was processed successfully.`),
    detailsTable([['Amount', amount], ['Date', formatDate(paidAt)], ['Payment', paymentNumber ? `#${paymentNumber}` : ''], ['Reference', reference]]),
    p('To change or cancel your monthly gift, reply to this email or contact the church office.'),
    p('Please keep this email as your donation receipt.'),
  ].join('');
  return {
    subject,
    html: layout({ preheader: `Monthly gift of ${amount} received.`, heading, bodyHtml: body, org: ctx.org, logoUrl: ctx.logoUrl }),
    text: plain([heading, '', `Amount: ${amount}`, `Date: ${formatDate(paidAt)}`, `Reference: ${reference}`, '— ' + brandName(ctx)]),
  };
}

export function donationFailed(ctx, { donorName, amountCents, currency }) {
  const amount = formatMoney(amountCents, currency);
  const subject = 'Your monthly gift could not be processed';
  const heading = `Hi ${firstName(donorName)}`;
  const body = [
    p(`We were unable to process your monthly gift of ${amount}. Stripe will retry automatically. You may want to check that your card details are up to date.`),
    p('If you have any questions, reply to this email or contact the church office.'),
  ].join('');
  return {
    subject,
    html: layout({ preheader: subject, heading, bodyHtml: body, org: ctx.org }),
    text: plain([heading, '', `We were unable to process your monthly gift of ${amount}. Stripe will retry automatically.`]),
  };
}

export function adminNewDonation(ctx, { id, amountCents, currency, frequency, isAnonymous, donorName }) {
  const amount = formatMoney(amountCents, currency);
  const subject = `New ${frequency === 'monthly' ? 'monthly ' : ''}donation: ${amount}`;
  const body = detailsTable([['Amount', amount], ['Type', frequency], ['Donor', isAnonymous ? 'Anonymous (requested)' : donorName]]);
  return {
    subject,
    html: layout({ heading: subject, bodyHtml: body, org: ctx.org, cta: { label: 'View donations', href: `${ctx.urls.admin}/donations/${id}` } }),
    text: plain([subject, `${ctx.urls.admin}/donations/${id}`]),
  };
}

export function eventRegistrationConfirmation(ctx, { name, event, guests }) {
  const subject = `You're registered: ${event.title}`;
  const heading = `See you there, ${firstName(name)}!`;
  const loc = event.location?.online ? 'Online' : [event.location?.name, event.location?.address].filter(Boolean).join(', ');
  const body = [
    p(`Your registration for ${event.title} is confirmed.`),
    detailsTable([
      ['Event', event.title],
      ['When', formatDateTime(event.startsAt, event.timezone)],
      ['Where', loc],
      ['Additional guests', guests ? String(guests) : ''],
    ]),
  ].join('');
  return {
    subject,
    html: layout({ preheader: subject, heading, bodyHtml: body, org: ctx.org, logoUrl: ctx.logoUrl, cta: { label: 'Event details', href: `${ctx.urls.client}${eventPath(event.slug)}` } }),
    text: plain([heading, '', `Event: ${event.title}`, `When: ${formatDateTime(event.startsAt, event.timezone)}`, `Where: ${loc}`]),
  };
}

export const templates = {
  prayerConfirmation,
  contactConfirmation,
  adminNewPrayer,
  adminNewContact,
  donationReceipt,
  monthlyDonationConfirmation,
  donationFailed,
  adminNewDonation,
  eventRegistrationConfirmation,
};
