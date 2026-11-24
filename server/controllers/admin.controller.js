import {
  AdminUser, Announcement, ContactMessage, Donation, Event, EventRegistration, GalleryItem, Leader, Media, Ministry, Page,
  PrayerRequest, RecurringDonation, SiteSettings,
} from '../models/index.js';
import { buildListQuery, stripProtected } from './crud.factory.js';
import { cancelRecurring } from '../services/donation.service.js';
import { lookupVideo, syncChannel } from '../services/youtube.service.js';
import { deleteStoredImage, processImage } from '../services/image.service.js';
import { ApiError } from '../utils/ApiError.js';
import { csvCell } from '../utils/escape.js';
import { toDottedPaths } from '../utils/merge.js';

/** Paid amount net of partial refunds (fully refunded gifts have status `refunded` and are excluded). */
const NET_CENTS = { $subtract: ['$amountCents', { $ifNull: ['$refundedCents', 0] }] };

// ---------------------------------------------------------------- dashboard
export async function dashboard(req, res) {
  const now = new Date();
  const since30 = new Date(now - 30 * 864e5);
  const since12m = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const showPrivate = ['admin', 'superadmin'].includes(req.user.role);

  const content = {
    ministries: await Ministry.countDocuments(),
    leaders: await Leader.countDocuments(),
    upcomingEvents: await Event.countDocuments({ status: 'published', startsAt: { $gte: now } }),
    galleryItems: await GalleryItem.countDocuments(),
    activeAnnouncements: await Announcement.countDocuments({ active: true }),
  };

  const settings = await SiteSettings.getSingleton();
  const unconfirmed = [];
  if (!settings.tagline?.confirmed) unconfirmed.push({ area: 'Settings', item: 'Tagline' });
  if (!settings.established?.confirmed) unconfirmed.push({ area: 'Settings', item: 'Year established' });
  for (const st of settings.serviceTimes || []) if (!st.confirmed) unconfirmed.push({ area: 'Service times', item: st.label });
  for (const m of await Ministry.find({ $or: [{ copyConfirmed: false }, { 'schedule.confirmed': false }, { 'coordinators.confirmed': false }, { coordinators: { $size: 0 } }, { 'homeBlurb.confirmed': false, 'homeBlurb.value': { $nin: [null, ''] } }] }).select('name copyConfirmed schedule coordinators homeBlurb').lean()) {
    const parts = [];
    if (!m.copyConfirmed) parts.push('page copy');
    if (m.homeBlurb?.value && !m.homeBlurb.confirmed) parts.push('homepage blurb (draft)');
    if (!m.schedule?.confirmed) parts.push('schedule');
    if (!m.coordinators?.length || m.coordinators.some((c) => !c.confirmed)) parts.push('coordinator');
    unconfirmed.push({ area: 'Ministry', item: `${m.name}: ${parts.join(', ')}`, id: m._id });
  }
  for (const l of await Leader.find({ $or: [{ confirmed: false }, { 'photo.url': { $in: [null, ''] } }, { 'photo.isPlaceholder': true }] }).select('name confirmed photo').lean()) {
    unconfirmed.push({ area: 'Leader', item: `${l.name}: ${!l.confirmed ? 'details' : 'photo needed'}`, id: l._id });
  }
  for (const p of await Page.find({ 'sections.confirmed': false }).select('title sections.key sections.confirmed').lean()) {
    for (const s of p.sections.filter((x) => !x.confirmed)) unconfirmed.push({ area: 'Page', item: `${p.title} › ${s.key}`, id: p._id });
  }

  const body = { content, unconfirmed };
  if (showPrivate) {
    const [newPrayers, newContacts, paid30, monthly, activeRecurring, byMonth] = await Promise.all([
      PrayerRequest.countDocuments({ status: 'new' }),
      ContactMessage.countDocuments({ status: 'new' }),
      Donation.aggregate([{ $match: { status: 'paid', paidAt: { $gte: since30 } } }, { $group: { _id: '$currency', total: { $sum: NET_CENTS }, count: { $sum: 1 } } }]),
      RecurringDonation.aggregate([{ $match: { status: 'active' } }, { $group: { _id: '$currency', total: { $sum: '$amountCents' }, count: { $sum: 1 } } }]),
      RecurringDonation.countDocuments({ status: 'active' }),
      Donation.aggregate([
        { $match: { status: 'paid', paidAt: { $gte: since12m } } },
        { $group: { _id: { y: { $year: '$paidAt' }, m: { $month: '$paidAt' }, c: '$currency' }, total: { $sum: NET_CENTS }, count: { $sum: 1 } } },
        { $sort: { '_id.y': 1, '_id.m': 1 } },
      ]),
    ]);
    body.inbox = { newPrayers, newContacts };
    body.donations = {
      last30Days: paid30.map((r) => ({ currency: r._id, totalCents: r.total, count: r.count })),
      activeMonthly: { count: activeRecurring, monthlyCents: monthly.map((r) => ({ currency: r._id, totalCents: r.total })) },
      byMonth: byMonth.map((r) => ({ year: r._id.y, month: r._id.m, currency: r._id.c, totalCents: r.total, count: r.count })),
    };
  }
  res.json(body);
}

// ---------------------------------------------------------------- settings
export async function getSettings(_req, res) {
  res.json(await SiteSettings.getSingleton());
}
export async function updateSettings(req, res) {
  const s = await SiteSettings.getSingleton();
  const { key, imageSlots, ...data } = stripProtected(req.body);
  s.set(toDottedPaths(data));
  // Image slots: an object replaces that slot's photo; null removes it (placeholder returns).
  if (imageSlots && typeof imageSlots === 'object') {
    for (const [slot, value] of Object.entries(imageSlots)) {
      if (!/^[a-z0-9-]{1,40}$/.test(slot)) throw ApiError.badRequest(`Invalid image slot id: ${slot}`);
      if (value === null) s.imageSlots.delete(slot);
      else s.imageSlots.set(slot, value);
    }
  }
  await s.save();
  res.json(s);
}

// ---------------------------------------------------------------- media uploads
export async function uploadImage(req, res) {
  if (!req.file) throw ApiError.badRequest('No image uploaded (field name: "image")');
  const processed = await processImage(req.file.buffer, req.file.originalname);
  const media = await Media.create({
    ...processed,
    originalName: req.file.originalname.slice(0, 200),
    alt: String(req.body.alt || '').slice(0, 300),
    uploadedBy: req.user._id,
  });
  res.status(201).json({
    media,
    image: { url: media.url, alt: media.alt, width: media.width, height: media.height, variants: media.variants, mediaId: media._id },
  });
}
export async function deleteMedia(req, res) {
  const media = await Media.findById(req.params.id);
  if (!media) throw ApiError.notFound();
  await deleteStoredImage(media.publicId); // remove from Cloudinary first; the record survives if that fails
  await media.deleteOne();
  res.status(204).end();
}

// ---------------------------------------------------------------- private inbox (prayer + contact)
const inbox = (Model, searchFields) => ({
  async list(req, res) {
    const { filter, sort, limit, page, skip } = buildListQuery(req.query, { searchFields, filterFields: ['status', 'reason', 'isAnonymous'], sortFields: ['status'] });
    const [items, total] = await Promise.all([Model.find(filter).sort(sort).skip(skip).limit(limit).lean(), Model.countDocuments(filter)]);
    res.json({ items, page, limit, total, pages: Math.ceil(total / limit) || 1 });
  },
  async get(req, res) {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw ApiError.notFound();
    res.json(doc);
  },
  async update(req, res) {
    const doc = await Model.findByIdAndUpdate(req.params.id, { $set: { ...req.body, ...(Model === PrayerRequest ? { handledBy: req.user._id } : {}) } }, { new: true, runValidators: true });
    if (!doc) throw ApiError.notFound();
    res.json(doc);
  },
  async remove(req, res) {
    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) throw ApiError.notFound();
    res.status(204).end();
  },
});
export const prayers = inbox(PrayerRequest, ['name', 'email', 'message']);
export const contacts = inbox(ContactMessage, ['name', 'email', 'subject', 'message']);

// ---------------------------------------------------------------- donations
const donationListOpts = {
  searchFields: ['donor.name', 'donor.email', 'stripe.checkoutSessionId', 'stripe.paymentIntentId', 'stripe.invoiceId'],
  filterFields: ['status', 'frequency', 'fund', 'currency'],
  sortFields: ['amountCents', 'paidAt', 'status'],
  defaultSort: '-createdAt',
};

export async function listDonations(req, res) {
  const { filter, sort, limit, page, skip } = buildListQuery(req.query, donationListOpts);
  const [items, total, totals] = await Promise.all([
    Donation.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Donation.countDocuments(filter),
    Donation.aggregate([{ $match: { ...filter, status: 'paid' } }, { $group: { _id: '$currency', totalCents: { $sum: NET_CENTS }, count: { $sum: 1 } } }]),
  ]);
  res.json({ items, page, limit, total, pages: Math.ceil(total / limit) || 1, paidTotals: totals.map((t) => ({ currency: t._id, totalCents: t.totalCents, count: t.count })) });
}

export async function getDonation(req, res) {
  const d = await Donation.findById(req.params.id).populate('recurring');
  if (!d) throw ApiError.notFound();
  res.json(d);
}

export async function exportDonations(req, res) {
  const { filter, sort } = buildListQuery(req.query, donationListOpts);
  const header = ['Date', 'Status', 'Type', 'Amount', 'Currency', 'Fund', 'Donor name', 'Donor email', 'Anonymous', 'Message', 'Paid at', 'Stripe reference', 'Stripe customer', 'Refunded'];
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="cvm-donations-${new Date().toISOString().slice(0, 10)}.csv"`,
    'Cache-Control': 'no-store',
  });
  res.write(`﻿${header.join(',')}\n`);
  for await (const d of Donation.find(filter).sort(sort).lean().cursor()) {
    res.write(
      [
        d.createdAt, d.status, d.frequency, (d.amountCents / 100).toFixed(2), d.currency.toUpperCase(), d.fund,
        d.donor?.name, d.donor?.email, d.donor?.isAnonymous ? 'Yes' : 'No', d.donor?.message, d.paidAt,
        d.stripe?.paymentIntentId || d.stripe?.invoiceId || d.stripe?.checkoutSessionId, d.stripe?.customerId,
        d.refundedCents ? (d.refundedCents / 100).toFixed(2) : '',
      ].map(csvCell).join(',') + '\n',
    );
  }
  res.end();
}

export async function listRecurring(req, res) {
  const { filter, sort, limit, page, skip } = buildListQuery(req.query, {
    searchFields: ['donor.name', 'donor.email', 'stripe.subscriptionId'],
    filterFields: ['status', 'fund'],
    sortFields: ['amountCents', 'lastPaymentAt', 'status'],
  });
  const [items, total] = await Promise.all([RecurringDonation.find(filter).sort(sort).skip(skip).limit(limit).lean(), RecurringDonation.countDocuments(filter)]);
  res.json({ items, page, limit, total, pages: Math.ceil(total / limit) || 1 });
}

export async function cancelRecurringDonation(req, res) {
  res.json(await cancelRecurring(req.params.id));
}

// ---------------------------------------------------------------- event registrations
export async function listRegistrations(req, res) {
  const event = await Event.findById(req.params.id).select('title').lean();
  if (!event) throw ApiError.notFound();
  const items = await EventRegistration.find({ event: event._id }).sort('createdAt').lean();
  if (req.query.format === 'csv') {
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="registrations-${event._id}.csv"` });
    const rows = [['Registered', 'Name', 'Email', 'Phone', 'Guests', 'Status', 'Notes'], ...items.map((r) => [r.createdAt, r.name, r.email, r.phone, r.guests, r.status, r.notes])];
    return res.send(`﻿${rows.map((r) => r.map(csvCell).join(',')).join('\n')}\n`);
  }
  res.json({ event, items, total: items.length, attendees: items.filter((r) => r.status !== 'cancelled').reduce((n, r) => n + 1 + r.guests, 0) });
}
export async function updateRegistration(req, res) {
  const r = await EventRegistration.findOneAndUpdate({ _id: req.params.regId, event: req.params.id }, { status: req.body.status }, { new: true });
  if (!r) throw ApiError.notFound();
  res.json(r);
}
export async function deleteRegistration(req, res) {
  const r = await EventRegistration.findOneAndDelete({ _id: req.params.regId, event: req.params.id });
  if (!r) throw ApiError.notFound();
  res.status(204).end();
}

// ---------------------------------------------------------------- system status (admin only)
export async function systemStatus(_req, res) {
  const { getEnv } = await import('../config/env.js');
  const env = getEnv();
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const mongoose = (await import('mongoose')).default;
  const [needsReview, unsentReceipts] = await Promise.all([
    Donation.countDocuments({ needsReview: true }),
    Donation.countDocuments({ status: 'paid', receiptEmailSentAt: null }),
  ]);
  res.json({
    environment: env.appEnv,
    database: states[mongoose.connection.readyState] || 'unknown',
    stripe: env.stripeMode,
    email: env.emailEnabled ? 'configured' : 'not-configured',
    images: env.cloudinaryEnabled ? 'configured' : 'not-configured',
    uptimeSeconds: Math.round(process.uptime()),
    donations: { needsReview, unsentReceipts },
  });
}

// ---------------------------------------------------------------- videos (YouTube)
export async function syncYouTube(_req, res) {
  res.json(await syncChannel());
}
export async function lookupYouTube(req, res) {
  const info = await lookupVideo(req.body.url);
  const existing = await GalleryItem.findOne({ 'video.youtubeId': info.youtubeId }).select('_id title').lean();
  res.json({ ...info, existingId: existing?._id || null });
}

// ---------------------------------------------------------------- admin users (superadmin)
async function assertAnotherSuperadmin(excludingId) {
  const n = await AdminUser.countDocuments({ role: 'superadmin', active: true, _id: { $ne: excludingId } });
  if (n === 0) throw ApiError.conflict('There must always be at least one active superadmin');
}

export async function listUsers(_req, res) {
  res.json(await AdminUser.find().sort('name'));
}
export async function createUser(req, res) {
  const user = new AdminUser({ name: req.body.name, email: req.body.email, role: req.body.role });
  await user.setPassword(req.body.password);
  await user.save();
  res.status(201).json(user);
}
export async function updateUser(req, res) {
  const user = await AdminUser.findById(req.params.id).select('+tokenVersion');
  if (!user) throw ApiError.notFound();
  const demoting = req.body.role && req.body.role !== 'superadmin' && user.role === 'superadmin';
  const deactivating = req.body.active === false && user.active;
  if ((demoting || deactivating) && user.role === 'superadmin') await assertAnotherSuperadmin(user._id);
  if (req.body.name) user.name = req.body.name;
  if (req.body.role && req.body.role !== user.role) {
    user.role = req.body.role;
    user.tokenVersion += 1; // force re-login with new permissions
  }
  if (req.body.active !== undefined) {
    user.active = req.body.active;
    if (!req.body.active) user.tokenVersion += 1;
  }
  if (req.body.password) await user.setPassword(req.body.password);
  await user.save();
  res.json(user);
}
export async function deleteUser(req, res) {
  if (String(req.params.id) === String(req.user._id)) throw ApiError.badRequest('You cannot delete your own account');
  const user = await AdminUser.findById(req.params.id);
  if (!user) throw ApiError.notFound();
  if (user.role === 'superadmin') await assertAnotherSuperadmin(user._id);
  await user.deleteOne();
  res.status(204).end();
}

