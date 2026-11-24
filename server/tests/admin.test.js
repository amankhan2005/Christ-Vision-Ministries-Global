import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import sharp from 'sharp';
import { setup, teardown, resetDb, login, cloudinaryCalls, fakeCloudinary } from './helpers.js';
import { EventRegistration, Media } from '../models/index.js';
import { seed } from '../scripts/seed.js';

let app;
let auth;
before(async () => ({ app } = await setup()));
after(teardown);
beforeEach(async () => {
  await resetDb();
  auth = { Authorization: `Bearer ${await login(app)}` };
});

describe('content CRUD', () => {
  test('ministries: create (auto slug), search, filter, update, delete; protected fields ignored', async () => {
    const created = await request(app).post('/api/admin/ministries').set(auth).send({ name: 'Youth & Young Adults', summary: 'For ages 13–30', status: 'published', _id: '000000000000000000000000', createdAt: '2000-01-01' });
    assert.equal(created.status, 201);
    assert.equal(created.body.slug, 'youth-and-young-adults');
    assert.notEqual(created.body._id, '000000000000000000000000');
    assert.notEqual(new Date(created.body.createdAt).getFullYear(), 2000);

    const dup = await request(app).post('/api/admin/ministries').set(auth).send({ name: 'Youth & Young Adults' });
    assert.equal(dup.body.slug, 'youth-and-young-adults-2');

    assert.equal((await request(app).get('/api/admin/ministries?q=young').set(auth)).body.total, 2);
    assert.equal((await request(app).get('/api/admin/ministries?status=published').set(auth)).body.total, 1);
    assert.equal((await request(app).get('/api/admin/ministries?q=(.*)').set(auth)).status, 200, 'regex input escaped');

    const upd = await request(app).patch(`/api/admin/ministries/${created.body._id}`).set(auth).send({ schedule: { value: 'Fridays 7pm', confirmed: true } });
    assert.equal(upd.body.schedule.value, 'Fridays 7pm');
    assert.equal((await request(app).get('/api/ministries/youth-and-young-adults')).body.schedule.confirmed, true);

    assert.equal((await request(app).delete(`/api/admin/ministries/${created.body._id}`).set(auth)).status, 204);
    assert.equal((await request(app).get(`/api/admin/ministries/${created.body._id}`).set(auth)).status, 404);
    assert.equal((await request(app).get('/api/admin/ministries/not-an-id').set(auth)).status, 400);
  });

  test('events: validation, and deleting an event removes its registrations', async () => {
    const bad = await request(app).post('/api/admin/events').set(auth).send({ title: 'No date' });
    assert.equal(bad.status, 400);
    const backwards = await request(app).post('/api/admin/events').set(auth).send({ title: 'Backwards', startsAt: '2027-01-02T10:00:00Z', endsAt: '2027-01-01T10:00:00Z' });
    assert.equal(backwards.status, 400);
    const ev = await request(app).post('/api/admin/events').set(auth).send({ title: 'Brunch 4 Brothers', startsAt: new Date(Date.now() + 864e5).toISOString(), status: 'published', registration: { mode: 'form' } });
    assert.equal(ev.status, 201);
    await request(app).post(`/api/events/${ev.body.slug}/register`).send({ name: 'Sam Weah', email: 'sam@example.com' }).expect(201);
    const regs = await request(app).get(`/api/admin/events/${ev.body._id}/registrations`).set(auth);
    assert.equal(regs.body.attendees, 1);
    const csv = await request(app).get(`/api/admin/events/${ev.body._id}/registrations?format=csv`).set(auth);
    assert.match(csv.text, /sam@example\.com/);
    await request(app).delete(`/api/admin/events/${ev.body._id}`).set(auth).expect(204);
    assert.equal(await EventRegistration.countDocuments(), 0);
  });

  test('leaders, gallery, announcements and pages CRUD', async () => {
    const l = await request(app).post('/api/admin/leaders').set(auth).send({ name: 'Test Leader', role: 'Coordinator', photo: { url: '', isPlaceholder: true } });
    assert.equal(l.status, 201);
    const g = await request(app).post('/api/admin/gallery').set(auth).send({ type: 'video', video: { provider: 'youtube', url: 'https://youtu.be/abcdefghijk', youtubeId: 'abcdefghijk' }, status: 'published' });
    assert.equal(g.status, 201);
    assert.equal((await request(app).post('/api/admin/gallery').set(auth).send({ type: 'video' })).status, 400);
    const an = await request(app).post('/api/admin/announcements').set(auth).send({ title: 'Office closed Monday' });
    assert.equal(an.status, 201);
    const p = await request(app).post('/api/admin/pages').set(auth).send({ title: 'Live Worship', sections: [{ key: 'hero', heading: 'Watch live' }], status: 'published' });
    assert.equal(p.body.slug, 'live-worship');
    assert.equal((await request(app).get('/api/pages/live-worship')).body.sections[0].heading, 'Watch live');
  });

  test('settings update (social links, service times) keeps the singleton key', async () => {
    await seed({ log: () => {} });
    const s = await request(app).get('/api/admin/settings').set(auth);
    const ma = s.body.serviceTimes.find((t) => t.region === 'massachusetts');
    assert.equal(ma.time, '9:30 AM', 'admins see the stored (unconfirmed) value');
    assert.equal(ma.confirmed, false);
    const times = s.body.serviceTimes.map((t) => (t.region === 'massachusetts' ? { ...t, time: '10:00 am', confirmed: true } : t));
    const upd = await request(app).put('/api/admin/settings').set(auth).send({ key: 'hijack', social: { facebook: 'https://facebook.com/cvm' }, serviceTimes: times });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.key, 'site');
    assert.equal(upd.body.social.facebook, 'https://facebook.com/cvm');
    assert.equal(upd.body.social.boxcast, 'https://boxcast.tv/channel/ucik9qfqbnbeetqr2rwy', 'other social links preserved');
    assert.equal((await request(app).get('/api/settings')).body.serviceTimes.find((t) => t.region === 'massachusetts').time, '10:00 am', 'published once confirmed');
    assert.equal((await request(app).get('/api/settings')).body.serviceTimes.find((t) => t.region === 'liberia').time, '', 'Liberia still withheld');
  });

  test('ministry slugs cannot shadow site pages; auto-slugs step around reserved words', async () => {
    for (const slug of ['about', 'events', 'donate', 'admin', 'worship-and-praise', 'gallery']) {
      const res = await request(app).post('/api/admin/ministries').set(auth).send({ name: 'Clash', slug });
      assert.equal(res.status, 400, slug);
      assert.match(res.body.error.details[0].message, /reserved/);
    }
    const auto = await request(app).post('/api/admin/ministries').set(auth).send({ name: 'Events' });
    assert.equal(auto.status, 201);
    assert.equal(auto.body.slug, 'events-2');
    const grouped = await request(app).post('/api/admin/ministries').set(auth).send({ name: 'Choir', group: 'worship-and-praise' });
    assert.equal(grouped.status, 201);
    assert.equal((await request(app).post('/api/admin/ministries').set(auth).send({ name: 'Bad group', group: 'nope' })).status, 400);
    assert.equal((await request(app).get('/api/admin/ministries?group=worship-and-praise').set(auth)).body.total, 1);
  });

  test('image slots: admin fills a design image space; removing it restores the placeholder', async () => {
    await seed({ log: () => {} });
    const img = { url: 'https://res.cloudinary.com/x/image/upload/v1/cvm/hero', alt: 'Congregation worshipping at Christ Vision Ministries', width: 2400, height: 1350, variants: [{ width: 480, url: 'https://res.cloudinary.com/x/w_480/hero' }] };
    await request(app).put('/api/admin/settings').set(auth).send({ imageSlots: { 'hero-cathedral': img } }).expect(200);
    await request(app).put('/api/admin/settings').set(auth).send({ imageSlots: { 'about-main': { ...img, alt: 'Sunday prayer' } } }).expect(200);
    let pub = (await request(app).get('/api/settings')).body;
    assert.equal(pub.imageSlots['hero-cathedral'].alt, 'Congregation worshipping at Christ Vision Ministries');
    assert.equal(pub.imageSlots['about-main'].alt, 'Sunday prayer', 'slots merge, not replace');
    await request(app).put('/api/admin/settings').set(auth).send({ imageSlots: { 'hero-cathedral': null } }).expect(200);
    pub = (await request(app).get('/api/settings')).body;
    assert.equal(pub.imageSlots['hero-cathedral'], undefined);
    assert.ok(pub.imageSlots['about-main']);
  });

  test('dashboard lists every unconfirmed item from the seed', async () => {
    await seed({ log: () => {} });
    const d = (await request(app).get('/api/admin/dashboard').set(auth)).body;
    const items = d.unconfirmed.map((u) => `${u.area}: ${u.item}`);
    assert.ok(items.includes('Service times: Sunday Worship · Massachusetts'));
    assert.ok(items.includes('Service times: Sunday Worship · Liberia'));
    assert.ok(items.some((i) => i.startsWith('Ministry: Praise Dance Ministry') && i.includes('homepage blurb (draft)')));
    assert.ok(items.includes('Service times: Bible Study'));
    assert.ok(items.some((i) => i.startsWith('Ministry: Music Ministry') && i.includes('coordinator') && i.includes('page copy')));
    assert.ok(items.some((i) => i.startsWith('Ministry: Women Ministry') && i.includes('schedule')));
    assert.ok(items.some((i) => i === 'Leader: Moses Z. Makor: photo needed'));
    assert.ok(items.some((i) => i.startsWith('Page: Liberia Branch › address')));
    assert.ok(items.includes('Page: Worship & Praise › intro'));
    assert.equal(d.unconfirmed.length, 24);
    assert.ok(!items.some((i) => i.startsWith('Service times: Praise Dance')), 'confirmed facts are not listed');
    assert.equal(d.content.ministries, 8);
  });
});

describe('image uploads (Cloudinary)', () => {
  const png = (width = 3000, height = 1500) =>
    sharp({ create: { width, height, channels: 3, background: '#5B2C83' } })
      .withMetadata({ exif: { IFD0: { Copyright: 'secret', Artist: 'gps-test' } } })
      .jpeg()
      .toBuffer();

  test('normalises with sharp, uploads to Cloudinary and returns responsive f_auto URLs', async () => {
    const res = await request(app).post('/api/admin/media').set(auth).field('alt', 'Choir singing during Sunday worship').attach('image', await png(), { filename: 'Choir Photo.jpg', contentType: 'image/jpeg' });
    assert.equal(res.status, 201);

    const up = cloudinaryCalls.find((c) => c.method === 'upload');
    assert.equal(up.options.folder, 'cvm');
    assert.match(up.options.public_id, /^\d{4}\/\d{2}\/choir-photo-[a-f0-9]{12}$/);
    assert.equal(up.options.overwrite, false);
    const sent = await sharp(up.buffer).metadata();
    assert.equal(sent.format, 'webp', 're-encoded before upload');
    assert.equal(sent.width, 2400, 'capped at 2400px');
    assert.equal(sent.exif, undefined, 'EXIF stripped before upload');

    const { image, media } = res.body;
    assert.equal(media.provider, 'cloudinary');
    assert.match(media.publicId, /^cvm\/\d{4}\/\d{2}\/choir-photo-/);
    assert.equal(image.alt, 'Choir singing during Sunday worship');
    assert.equal(image.width, 2400);
    assert.equal(image.height, 1200);
    assert.deepEqual(image.variants.map((v) => v.width), [480, 960, 1600, 2400]);
    assert.match(image.variants[0].url, /^https:\/\/res\.cloudinary\.com\/cvm-test-cloud\/image\/upload\/c_limit,f_auto,q_auto,w_480\/v1764000000\/cvm\/\d{4}\/\d{2}\/choir-photo-[a-f0-9]{12}$/);
    assert.match(image.url, /\/c_limit,f_auto,q_auto\/v1764000000\//);
    assert.ok(!image.url.includes('_a='), 'no analytics query string');

    const listed = await request(app).get('/api/admin/media').set(auth);
    assert.equal(listed.body.total, 1);
    const alt = await request(app).patch(`/api/admin/media/${media._id}`).set(auth).send({ alt: 'Updated alt text' });
    assert.equal(alt.body.alt, 'Updated alt text');

    await request(app).delete(`/api/admin/media/${media._id}`).set(auth).expect(204);
    assert.ok(cloudinaryCalls.some((c) => c.method === 'destroy' && c.publicId === media.publicId));
    assert.equal(await Media.countDocuments(), 0);
  });

  test('uploaded images plug into content (e.g. a leader photo)', async () => {
    const up = await request(app).post('/api/admin/media').set(auth).field('alt', 'Portrait').attach('image', await png(800, 1000), { filename: 'p.jpg', contentType: 'image/jpeg' });
    assert.deepEqual(up.body.image.variants.map((v) => v.width), [480, 800], 'no upscaled variants');
    const leader = await request(app).post('/api/admin/leaders').set(auth).send({ name: 'Photo Test', role: 'Coordinator', photo: up.body.image, status: 'published' });
    assert.equal(leader.status, 201);
    const pub = (await request(app).get('/api/leaders')).body[0];
    assert.equal(pub.photo.url, up.body.image.url);
    assert.equal(pub.photo.variants.length, 2);
  });

  test('rejects non-images, SVG, oversize and missing files without uploading anything', async () => {
    const fake = await request(app).post('/api/admin/media').set(auth).attach('image', Buffer.from('<?php echo 1; ?>'), { filename: 'evil.png', contentType: 'image/png' });
    assert.equal(fake.status, 400);
    const svg = await request(app).post('/api/admin/media').set(auth).attach('image', Buffer.from('<svg onload="alert(1)"/>'), { filename: 'x.svg', contentType: 'image/svg+xml' });
    assert.equal(svg.status, 400);
    const big = await request(app).post('/api/admin/media').set(auth).attach('image', Buffer.alloc(9 * 1024 * 1024, 1), { filename: 'big.jpg', contentType: 'image/jpeg' });
    assert.equal(big.status, 400);
    assert.match(big.body.error.message, /too large/);
    assert.equal((await request(app).post('/api/admin/media').set(auth)).status, 400);
    assert.equal(cloudinaryCalls.length, 0);
    assert.equal(await Media.countDocuments(), 0);
  });

  test('a Cloudinary outage returns 502 and stores no record; a failed delete keeps the record', async () => {
    fakeCloudinary.failNext = true;
    const res = await request(app).post('/api/admin/media').set(auth).attach('image', await png(), { filename: 'a.jpg', contentType: 'image/jpeg' });
    assert.equal(res.status, 502);
    assert.equal(await Media.countDocuments(), 0);

    const ok = await request(app).post('/api/admin/media').set(auth).attach('image', await png(), { filename: 'b.jpg', contentType: 'image/jpeg' });
    const original = fakeCloudinary.destroy;
    fakeCloudinary.destroy = async () => { throw new Error('down'); };
    try {
      assert.equal((await request(app).delete(`/api/admin/media/${ok.body.media._id}`).set(auth)).status, 502);
      assert.equal(await Media.countDocuments(), 1);
    } finally {
      fakeCloudinary.destroy = original;
    }
  });

  test('uploads require authentication', async () => {
    const res = await request(app).post('/api/admin/media').attach('image', await png(), { filename: 'a.jpg', contentType: 'image/jpeg' });
    assert.equal(res.status, 401);
    assert.equal(cloudinaryCalls.length, 0);
  });

  test('local /uploads route no longer exists', async () => {
    assert.equal((await request(app).get('/uploads/2026/11/x.webp')).status, 404);
  });
});
