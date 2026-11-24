import { getEnv } from '../config/env.js';
import { MINISTRY_GROUPS, SITE_PATHS, eventPath, ministryPath } from '../config/sitePaths.js';
import {
  Announcement, ContactMessage, Event, EventRegistration, GalleryItem, Leader, Ministry, Page, PrayerRequest, SiteSettings,
} from '../models/index.js';
import { notifyAdmins, sendTemplate } from '../services/email.service.js';
import { ApiError } from '../utils/ApiError.js';

const pageOf = (q, def = 12, max = 48) => {
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || def, 1), max);
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  return { limit, page, skip: (page - 1) * limit };
};

/**
 * Unconfirmed facts are never published: their values are blanked in public
 * responses (the `confirmed:false` flag stays so the site can say "to be
 * confirmed"). Admin endpoints still return the full values for editing.
 */
const hideUnconfirmed = (c) => (c && !c.confirmed ? { ...c, value: '' } : c);

export async function getSettings(_req, res) {
  const s = await SiteSettings.getSingleton();
  const { _id, __v, key, ...rest } = s.toObject({ flattenMaps: true });
  if (rest.youtube) rest.youtube = { channelId: rest.youtube.channelId };
  rest.tagline = hideUnconfirmed(rest.tagline);
  rest.established = hideUnconfirmed(rest.established);
  rest.serviceTimes = (rest.serviceTimes || [])
    .sort((a, b) => a.order - b.order)
    .map(({ note, ...t }) => (t.confirmed ? t : { ...t, time: '' }));
  res.set('Cache-Control', 'public, max-age=60');
  res.json(rest);
}

export async function getPage(req, res) {
  const page = await Page.findOne({ slug: req.params.slug, status: 'published' }).lean();
  if (!page) throw ApiError.notFound('Page not found');
  page.sections = (page.sections || []).filter((s) => s.visible).sort((a, b) => a.order - b.order);
  res.json(page);
}

/** Public shape: unconfirmed schedule/coordinators hidden; draft page copy withheld. */
const withMinistryPath = (m) => {
  const out = { ...m, path: ministryPath(m.slug) };
  if (out.schedule) out.schedule = hideUnconfirmed(out.schedule);
  if (out.coordinators) out.coordinators = out.coordinators.filter((c) => c.confirmed !== false);
  if (out.homeBlurb) out.homeBlurb = { value: out.homeBlurb.value || '', draft: !out.homeBlurb.confirmed };
  if ('body' in out && !m.copyConfirmed) {
    out.body = '';
    out.copyPending = true;
  }
  return out;
};
const withEventPath = (e) => ({ ...e, path: eventPath(e.slug) });

export async function listMinistries(req, res) {
  const filter = { status: 'published' };
  if (req.query.group) filter.group = String(req.query.group);
  const items = await Ministry.find(filter).sort('order name').select('-gallery -body').lean();
  res.json(items.map(withMinistryPath));
}

/** Hub page for grouped ministries (e.g. Worship & Praise → Music + Praise Dance). */
export async function getMinistryGroup(req, res) {
  const group = MINISTRY_GROUPS[req.params.slug];
  if (!group) throw ApiError.notFound('Ministry group not found');
  const [page, ministries] = await Promise.all([
    Page.findOne({ slug: req.params.slug, status: 'published' }).lean(),
    Ministry.find({ group: req.params.slug, status: 'published' }).sort('order name').select('-gallery -body').lean(),
  ]);
  if (page) page.sections = (page.sections || []).filter((s) => s.visible).sort((a, b) => a.order - b.order);
  res.json({ key: req.params.slug, ...group, page, ministries: ministries.map(withMinistryPath) });
}

export async function getMinistry(req, res) {
  const m = await Ministry.findOne({ slug: req.params.slug, status: 'published' }).lean();
  if (!m) throw ApiError.notFound('Ministry not found');
  const [leaders, events] = await Promise.all([
    Leader.find({ ministry: m._id, status: 'published', confirmed: { $ne: false } }).sort('order').lean(),
    Event.find({ ministry: m._id, status: 'published', startsAt: { $gte: new Date() } }).sort('startsAt').limit(5).lean(),
  ]);
  const group = m.group ? { key: m.group, ...MINISTRY_GROUPS[m.group] } : null;
  res.json({ ...withMinistryPath(m), group, leaders, upcomingEvents: events.map(withEventPath) });
}

export async function listLeaders(req, res) {
  const filter = { status: 'published', confirmed: { $ne: false } };
  if (req.query.group) filter.group = String(req.query.group);
  res.json(await Leader.find(filter).sort('order name').populate('ministry', 'name slug').lean());
}

export async function listEvents(req, res) {
  const { limit, page, skip } = pageOf(req.query);
  const now = new Date();
  const filter = { status: 'published' };
  const past = req.query.when === 'past';
  if (req.query.when === 'upcoming' || !req.query.when) filter.$or = [{ endsAt: { $gte: now } }, { endsAt: null, startsAt: { $gte: now } }];
  if (past) filter.startsAt = { $lt: now };
  if (req.query.featured === 'true') filter.featured = true;
  const [items, total] = await Promise.all([
    Event.find(filter).sort(past ? '-startsAt' : 'startsAt').skip(skip).limit(limit).select('-description').lean(),
    Event.countDocuments(filter),
  ]);
  res.json({ items: items.map(withEventPath), page, limit, total, pages: Math.ceil(total / limit) || 1 });
}

async function registrationState(event) {
  const reg = event.registration || {};
  if (reg.mode !== 'form') return { open: false };
  const now = new Date();
  if ((reg.closesAt && reg.closesAt < now) || event.startsAt < now) return { open: false, reason: 'closed' };
  if (reg.capacity) {
    const taken = await EventRegistration.aggregate([
      { $match: { event: event._id, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, n: { $sum: { $add: [1, '$guests'] } } } },
    ]);
    const spotsLeft = Math.max(reg.capacity - (taken[0]?.n || 0), 0);
    return { open: spotsLeft > 0, spotsLeft, reason: spotsLeft > 0 ? undefined : 'full' };
  }
  return { open: true };
}

export async function getEvent(req, res) {
  const event = await Event.findOne({ slug: req.params.slug, status: 'published' }).populate('ministry', 'name slug').lean();
  if (!event) throw ApiError.notFound('Event not found');
  res.json({ ...withEventPath(event), registrationState: await registrationState(event) });
}

export async function registerForEvent(req, res) {
  const event = await Event.findOne({ slug: req.params.slug, status: 'published' }).lean();
  if (!event) throw ApiError.notFound('Event not found');
  const state = await registrationState(event);
  if (!state.open) throw ApiError.conflict(state.reason === 'full' ? 'This event is full' : 'Registration is not open for this event');
  if (state.spotsLeft !== undefined && 1 + req.body.guests > state.spotsLeft) throw ApiError.conflict(`Only ${state.spotsLeft} spot(s) left`);

  let reg;
  try {
    reg = await EventRegistration.create({ ...req.body, event: event._id });
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('This email is already registered for this event');
    throw err;
  }
  await sendTemplate('eventRegistrationConfirmation', reg.email, { name: reg.name, event, guests: reg.guests });
  res.status(201).json({ ok: true, message: 'You are registered. A confirmation email is on its way.' });
}

export async function listGallery(req, res) {
  const { limit, page, skip } = pageOf(req.query, 24, 60);
  const filter = { status: 'published' };
  const videos = req.query.type === 'video';
  if (['photo', 'video'].includes(req.query.type)) filter.type = req.query.type;
  if (req.query.album) filter.album = String(req.query.album).toLowerCase();
  if (req.query.category) filter.category = String(req.query.category).toLowerCase();
  if (req.query.featured === 'true') filter.featured = true;
  const sort = videos ? '-publishedAt -createdAt' : 'order -takenAt -createdAt';
  const [items, total, albums] = await Promise.all([
    GalleryItem.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    GalleryItem.countDocuments(filter),
    GalleryItem.distinct('album', { status: 'published', type: 'photo' }),
  ]);
  const body = { items, albums, page, limit, total, pages: Math.ceil(total / limit) || 1 };
  if (videos) {
    // Categories that actually have published videos, with counts, in the admin-defined order.
    const [settings, counts] = await Promise.all([
      SiteSettings.getSingleton(),
      GalleryItem.aggregate([{ $match: { status: 'published', type: 'video' } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
    ]);
    const byKey = Object.fromEntries(counts.map((c) => [c._id || '', c.n]));
    body.categories = (settings.videoCategories || []).filter((c) => byKey[c.key]).map((c) => ({ key: c.key, label: c.label, count: byKey[c.key] }));
    body.totalVideos = counts.reduce((n, c) => n + c.n, 0);
  }
  res.json(body);
}

/** Attribution for every credited photograph in use (required by CC BY / BY-SA licenses). */
export async function photoCredits(_req, res) {
  const [settings, ministries, leaders, gallery, events] = await Promise.all([
    SiteSettings.getSingleton(),
    Ministry.find({ status: 'published', 'heroImage.credit.source': { $in: ['stock', 'other', 'church', 'youtube'] } }).select('name heroImage slug').lean(),
    Leader.find({ status: 'published', confirmed: { $ne: false }, 'photo.credit.source': { $in: ['stock', 'other', 'church'] } }).select('name photo').lean(),
    GalleryItem.find({ status: 'published', 'image.credit.source': { $in: ['stock', 'other', 'church'] } }).select('title image').lean(),
    Event.find({ status: 'published', 'image.credit.source': { $in: ['stock', 'other', 'church'] } }).select('title image').lean(),
  ]);
  const rows = [];
  const add = (where, img) => img?.url && img.credit?.source && rows.push({ where, url: img.variants?.[0]?.url || img.url, alt: img.alt, ...img.credit });
  for (const [slot, img] of (settings.imageSlots || new Map()).entries()) add(`Site · ${slot}`, img.toObject ? img.toObject() : img);
  ministries.forEach((m) => add(m.name, m.heroImage));
  leaders.forEach((l) => add(l.name, l.photo));
  gallery.forEach((g) => add(g.title || 'Gallery', g.image));
  events.forEach((e) => add(e.title, e.image));
  res.set('Cache-Control', 'public, max-age=300');
  res.json(rows);
}

export async function activeAnnouncements(_req, res) {
  const now = new Date();
  const items = await Announcement.find({
    active: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
    ],
  })
    .sort('-priority -createdAt')
    .lean();
  res.json(items);
}

export async function submitPrayer(req, res) {
  const prayer = await PrayerRequest.create(req.body);
  if (prayer.email) {
    const r = await sendTemplate('prayerConfirmation', prayer.email, { name: prayer.name }, { idempotencyKey: `prayer-confirm-${prayer.id}` });
    if (r.ok) await PrayerRequest.updateOne({ _id: prayer._id }, { confirmationEmailSent: true });
  }
  await notifyAdmins('adminNewPrayer', { id: prayer.id, isAnonymous: prayer.isAnonymous, createdAt: prayer.createdAt }, { idempotencyKey: `prayer-admin-${prayer.id}` });
  res.status(201).json({ ok: true, message: 'Thank you. Your prayer request has been received and will be kept private.' });
}

export async function submitContact(req, res) {
  const msg = await ContactMessage.create(req.body);
  const r = await sendTemplate('contactConfirmation', msg.email, msg.toObject(), { idempotencyKey: `contact-confirm-${msg.id}` });
  if (r.ok) await ContactMessage.updateOne({ _id: msg._id }, { confirmationEmailSent: true });
  await notifyAdmins('adminNewContact', { ...msg.toObject(), id: msg.id }, { replyTo: msg.email, idempotencyKey: `contact-admin-${msg.id}` });
  res.status(201).json({ ok: true, message: 'Thank you. Your message has been received and we will be in touch soon.' });
}

export async function donationConfig(_req, res) {
  const env = getEnv();
  const s = await SiteSettings.getSingleton();
  res.json({
    enabled: env.stripeEnabled,
    mode: env.stripeMode,
    currency: env.DONATION_CURRENCY,
    minCents: env.DONATION_MIN_CENTS,
    maxCents: env.DONATION_MAX_CENTS,
    presetAmountsCents: s.donation?.presetAmountsCents || [],
    funds: s.donation?.funds || [],
    frequencies: ['one-time', 'monthly'],
  });
}

export async function sitemap(_req, res) {
  const base = getEnv().CLIENT_URL.replace(/\/$/, '');
  const [ministries, events] = await Promise.all([
    Ministry.find({ status: 'published' }).select('slug updatedAt').lean(),
    Event.find({ status: 'published' }).select('slug updatedAt').lean(),
  ]);
  const urls = [
    ...Object.entries(SITE_PATHS).filter(([k]) => k !== 'donateSuccess').map(([, p]) => ({ loc: `${base}${p}` })),
    ...ministries.map((m) => ({ loc: `${base}${ministryPath(m.slug)}`, lastmod: m.updatedAt })),
    ...events.map((e) => ({ loc: `${base}${eventPath(e.slug)}`, lastmod: e.updatedAt })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`;
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml);
}
