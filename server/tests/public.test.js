import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, resetDb, login, sentEmails } from './helpers.js';
import { Announcement, ContactMessage, Event, EventRegistration, GalleryItem, Ministry, Page, PrayerRequest } from '../models/index.js';
import { seed } from '../scripts/seed.js';

let app;
before(async () => ({ app } = await setup()));
after(teardown);
beforeEach(resetDb);

describe('prayer requests', () => {
  test('stores the request, confirms to the requester, alerts admins WITHOUT the prayer content', async () => {
    const res = await request(app).post('/api/prayer-requests').send({ name: 'John Kollie', email: 'john@example.com', message: 'Please pray for my mother’s healing.' });
    assert.equal(res.status, 201);
    const p = await PrayerRequest.findOne();
    assert.equal(p.status, 'new');
    assert.equal(p.confirmationEmailSent, true);
    const toRequester = sentEmails.find((e) => e.to.includes('john@example.com'));
    const toAdmin = sentEmails.find((e) => e.to.includes('office@cvm.example'));
    assert.ok(toRequester && toAdmin);
    assert.ok(!toAdmin.html.includes('healing') && !toAdmin.text.includes('healing'), 'admin alert must not contain the prayer');
    assert.match(toAdmin.html, /\/admin\/prayer-requests\//);
  });

  test('anonymous requests discard name and phone; email optional', async () => {
    await request(app).post('/api/prayer-requests').send({ isAnonymous: true, name: 'Should Vanish', phone: '555-1234', message: 'Pray for my family please.' }).expect(201);
    const p = await PrayerRequest.findOne();
    assert.equal(p.name, '');
    assert.equal(p.phone, '');
    assert.equal(p.isAnonymous, true);
    assert.equal(sentEmails.filter((e) => !e.to.includes('office@cvm.example')).length, 0);
  });

  test('validation: name required unless anonymous; message length; email format', async () => {
    const r1 = await request(app).post('/api/prayer-requests').send({ message: 'Pray for me please' });
    assert.equal(r1.status, 400);
    assert.equal(r1.body.error.details[0].field, 'name');
    assert.equal((await request(app).post('/api/prayer-requests').send({ name: 'A', message: 'hi' })).status, 400);
    assert.equal((await request(app).post('/api/prayer-requests').send({ name: 'A', email: 'bad', message: 'Pray for me please' })).status, 400);
    assert.equal(await PrayerRequest.countDocuments(), 0);
  });

  test('honeypot submissions look accepted but nothing is stored or sent', async () => {
    const res = await request(app).post('/api/prayer-requests').send({ name: 'Bot', message: 'buy cheap stuff now', website: 'http://spam' });
    assert.equal(res.status, 202);
    assert.equal(await PrayerRequest.countDocuments(), 0);
    assert.equal(sentEmails.length, 0);
    const fast = await request(app).post('/api/contact').send({ name: 'Bot', email: 'b@b.co', subject: 'Hi', message: 'Hello there', formStartedAt: Date.now() });
    assert.equal(fast.status, 202);
    assert.equal(await ContactMessage.countDocuments(), 0);
  });

  test('prayer requests are never exposed publicly', async () => {
    await request(app).post('/api/prayer-requests').send({ name: 'Jane', message: 'A private request' }).expect(201);
    assert.equal((await request(app).get('/api/prayer-requests')).status, 404);
    assert.equal((await request(app).get('/api/admin/prayer-requests')).status, 401);
  });

  test('admins can triage prayer requests (status, notes) but not rewrite them', async () => {
    await request(app).post('/api/prayer-requests').send({ name: 'Jane', message: 'A private request' }).expect(201);
    const a = { Authorization: `Bearer ${await login(app, { role: 'admin' })}` };
    const list = await request(app).get('/api/admin/prayer-requests?status=new').set(a);
    assert.equal(list.body.total, 1);
    const id = list.body.items[0]._id;
    const upd = await request(app).patch(`/api/admin/prayer-requests/${id}`).set(a).send({ status: 'praying', adminNotes: 'Called Jane', message: 'tampered' });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.status, 'praying');
    assert.equal(upd.body.message, 'A private request');
    assert.ok(upd.body.handledBy);
    assert.equal((await request(app).patch(`/api/admin/prayer-requests/${id}`).set(a).send({ status: 'bogus' })).status, 400);
    assert.equal((await request(app).delete(`/api/admin/prayer-requests/${id}`).set(a)).status, 204);
  });
});

describe('contact form', () => {
  test('stores, confirms and notifies admins with reply-to set to the sender', async () => {
    const res = await request(app).post('/api/contact').send({ name: 'Mary Toe', email: 'mary@example.com', phone: '(508) 555-0100', subject: 'First visit', reason: 'visit', message: 'What time is service?' });
    assert.equal(res.status, 201);
    const m = await ContactMessage.findOne();
    assert.equal(m.confirmationEmailSent, true);
    const adminMail = sentEmails.find((e) => e.to.includes('office@cvm.example'));
    assert.equal(adminMail.replyTo, 'mary@example.com');
    assert.match(adminMail.subject, /First visit/);
  });

  test('user input is HTML-escaped in emails', async () => {
    await request(app).post('/api/contact').send({ name: '<script>x</script>', email: 'x@example.com', subject: '<b>hi</b>', message: '<img src=x onerror=alert(1)>' }).expect(201);
    for (const e of sentEmails) {
      assert.ok(!e.html.includes('<script>x</script>'));
      assert.ok(!e.html.includes('<img src=x'));
    }
  });

  test('an email outage does not lose the submission', async () => {
    const { setEmailTransport } = await import('../services/email.service.js');
    setEmailTransport(async () => ({ data: null, error: { message: 'Resend down' } }));
    try {
      const res = await request(app).post('/api/contact').send({ name: 'Mary', email: 'mary@example.com', subject: 'Hi', message: 'Hello there' });
      assert.equal(res.status, 201);
      const m = await ContactMessage.findOne();
      assert.equal(m.confirmationEmailSent, false);
    } finally {
      setEmailTransport(async (payload, options) => { sentEmails.push({ ...payload, options }); return { data: { id: 'x' }, error: null }; });
    }
  });
});

describe('public content', () => {
  test('seeded content is served; only published items appear; settings expose unconfirmed flags', async () => {
    await seed({ log: () => {} });
    const settings = (await request(app).get('/api/settings')).body;
    assert.equal(settings.brandName, 'Christ Vision Ministries Global');
    assert.equal(settings.contact.phone, '774-420-7610');
    const sunday = settings.serviceTimes.find((s) => s.region === 'massachusetts');
    assert.equal(sunday.confirmed, false);
    assert.equal(sunday.time, '', 'unconfirmed Sunday time is not published');
    assert.equal(settings.serviceTimes.find((s) => s.region === 'liberia').time, '');
    assert.equal(sunday.note, undefined, 'internal notes stay private');
    assert.equal(settings.serviceTimes.find((s) => s.label === 'Praise Dance practice').time, '11:00 am – 2:00 pm', 'confirmed times are published');
    assert.equal(settings.social.facebook, '', 'no invented social links');
    assert.equal(settings.social.instagram, '');
    assert.match(settings.social.youtube, /^https:\/\/www\.youtube\.com\/channel\//);

    const ministries = (await request(app).get('/api/ministries')).body;
    assert.equal(ministries.length, 8);
    await Ministry.updateOne({ slug: 'usher-ministry' }, { status: 'draft' });
    assert.equal((await request(app).get('/api/ministries')).body.length, 7);
    assert.equal((await request(app).get('/api/ministries/usher-ministry')).status, 404);

    const men = (await request(app).get('/api/ministries/men-ministry')).body;
    assert.equal(men.coordinators[0].name, 'Bro. Prince Gweh');
    assert.equal(men.leaders[0].name, 'Prince Gweh');

    const home = (await request(app).get('/api/pages/home')).body;
    assert.deepEqual(home.sections.map((x) => x.key), ['hero', 'about', 'mission-vision', 'ministries', 'global', 'leadership', 'vem', 'worship', 'contact']);
    assert.equal(home.sections[2].items[1].subtitle, 'Matthew 25:34–40');
    await Page.updateOne({ slug: 'home' }, { 'sections.0.visible': false });
    assert.equal((await request(app).get('/api/pages/home')).body.sections[0].key, 'about');
    assert.equal((await request(app).get('/api/pages/does-not-exist')).status, 404);
    assert.equal((await request(app).get('/api/pages/..%2Fadmin')).status, 400);

    const leaders = (await request(app).get('/api/leaders?group=pastor')).body;
    assert.equal(leaders.length, 2);
    assert.ok(leaders.every((l) => !l.photo?.url), 'no fabricated leader photos');
  });

  test('unconfirmed content is withheld from the public API', async () => {
    await seed({ log: () => {} });
    const women = (await request(app).get('/api/ministries/women-ministry')).body;
    assert.equal(women.body, '', 'draft page copy withheld');
    assert.equal(women.copyPending, true);
    assert.equal(women.schedule.value, '');
    const kids = (await request(app).get('/api/ministries/childrens-ministry')).body;
    assert.equal(kids.name, 'VisionKids');
    assert.ok(kids.body.length > 0);
    assert.ok(!JSON.stringify(kids).includes('252'), 'unconfirmed curriculum not mentioned');
    const list = (await request(app).get('/api/ministries')).body;
    assert.deepEqual(list.map((m) => m.slug), ['evangelism', 'music-ministry', 'praise-dance-ministry', 'childrens-ministry', 'women-ministry', 'men-ministry', 'media-ministry', 'usher-ministry'], 'design order');
    assert.deepEqual(list[0].homeBlurb, { value: 'Carrying the Gospel beyond our walls — winning the lost unto the salvation of Christ.', draft: true });

    await Ministry.updateOne({ slug: 'men-ministry' }, { $push: { coordinators: { name: 'Unconfirmed Person', confirmed: false } } });
    const men = (await request(app).get('/api/ministries/men-ministry')).body;
    assert.deepEqual(men.coordinators.map((c) => c.name), ['Bro. Prince Gweh']);

    const { Leader } = await import('../models/index.js');
    await Leader.create({ name: 'Unconfirmed Pastor', role: 'Staff Pastor', group: 'pastor', status: 'published', confirmed: false });
    const leaders = (await request(app).get('/api/leaders')).body;
    assert.ok(!leaders.some((l) => l.name === 'Unconfirmed Pastor'));
    assert.ok(!leaders.some((l) => /Kandakai/.test(l.name)), 'unconfirmed staff never seeded');
    const evelyn = leaders.find((l) => l.name === 'Evelyn Makor');
    assert.equal(evelyn.honorific, 'Mother');
    assert.equal(evelyn.role, 'Mother of the Church');
    assert.equal(leaders.find((l) => /Waplo/.test(l.name)).role, 'Pastor, Liberia');
  });

  test('seed is idempotent and does not overwrite admin edits', async () => {
    await seed({ log: () => {} });
    await Ministry.updateOne({ slug: 'evangelism' }, { summary: 'Edited by admin' });
    const counts = await seed({ log: () => {} });
    assert.equal(counts.ministries, 0);
    assert.equal((await Ministry.findOne({ slug: 'evangelism' })).summary, 'Edited by admin');
  });

  test('events: upcoming vs past, registration with capacity, duplicates and confirmation email', async () => {
    const future = new Date(Date.now() + 7 * 864e5);
    await Event.create([
      { title: 'Future Event', slug: 'future-event', startsAt: future, status: 'published', registration: { mode: 'form', capacity: 3 }, location: { name: 'Main hall' } },
      { title: 'Past Event', slug: 'past-event', startsAt: new Date(Date.now() - 864e5), status: 'published' },
      { title: 'Draft Event', slug: 'draft-event', startsAt: future, status: 'draft' },
    ]);
    const upcoming = (await request(app).get('/api/events')).body;
    assert.deepEqual(upcoming.items.map((e) => e.slug), ['future-event']);
    assert.deepEqual((await request(app).get('/api/events?when=past')).body.items.map((e) => e.slug), ['past-event']);

    const reg = (body) => request(app).post('/api/events/future-event/register').send({ name: 'Ann Togba', email: 'ann@example.com', ...body });
    assert.equal((await reg({ guests: 1 })).status, 201);
    assert.ok(sentEmails.some((e) => /You're registered: Future Event/.test(e.subject)));
    assert.equal((await reg({})).status, 409, 'duplicate email');
    assert.equal((await reg({ email: 'b@example.com', guests: 1 })).status, 409, 'only 1 spot left');
    assert.equal((await reg({ email: 'b@example.com' })).status, 201);
    const full = await request(app).get('/api/events/future-event');
    assert.equal(full.body.registrationState.open, false);
    assert.equal(full.body.registrationState.reason, 'full');
    assert.equal((await request(app).post('/api/events/past-event/register').send({ name: 'X Y', email: 'x@example.com' })).status, 409);
    assert.equal(await EventRegistration.countDocuments(), 2);
  });

  test('gallery and announcements respect publish state and date windows', async () => {
    await GalleryItem.create([
      { type: 'photo', status: 'published', album: 'worship', image: { url: 'https://x/y.webp', alt: 'Congregation worshipping' } },
      { type: 'video', status: 'published', video: { provider: 'youtube', url: 'https://youtu.be/dQw4w9WgXcQ', youtubeId: 'dQw4w9WgXcQ' } },
      { type: 'photo', status: 'draft', image: { url: 'https://x/z.webp', alt: 'Draft' } },
    ]);
    const g = (await request(app).get('/api/gallery?type=photo')).body;
    assert.equal(g.total, 1);
    assert.deepEqual(g.albums.sort(), ['worship'], 'photo albums only');
    await assert.rejects(GalleryItem.create({ type: 'photo', status: 'published', image: { url: 'https://x/a.webp' } }), /alt text/);

    const now = Date.now();
    await Announcement.create([
      { title: 'Live now', active: true },
      { title: 'Expired', active: true, endsAt: new Date(now - 1000) },
      { title: 'Future', active: true, startsAt: new Date(now + 864e5) },
      { title: 'Off', active: false },
    ]);
    assert.deepEqual((await request(app).get('/api/announcements')).body.map((a) => a.title), ['Live now']);
  });

  test('sitemap.xml lists static pages and published ministries/events', async () => {
    await seed({ log: () => {} });
    const res = await request(app).get('/sitemap.xml');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /xml/);
    for (const p of ['/', '/about/', '/ministries/', '/worship-and-praise/', '/leadership/', '/liberia-branch/', '/contact/', '/donate/', '/gallery/',
      '/evangelism/', '/men-ministry/', '/women-ministry/', '/childrens-ministry/', '/music-ministry/', '/praise-dance-ministry/', '/media-ministry/', '/usher-ministry/']) {
      assert.ok(res.text.includes(`<loc>https://cvm.example${p}</loc>`), `sitemap has ${p}`);
    }
    assert.ok(!res.text.includes('/donate/success/'), 'transactional pages excluded');
    assert.ok(!res.text.includes('/ministries/praise-dance-ministry'), 'old nested ministry URLs gone');
  });

  test('ministries use the SEO document URLs; Worship & Praise groups Music and Praise Dance', async () => {
    await seed({ log: () => {} });
    const all = (await request(app).get('/api/ministries')).body;
    const paths = Object.fromEntries(all.map((m) => [m.slug, m.path]));
    assert.deepEqual(paths, {
      evangelism: '/evangelism/', 'men-ministry': '/men-ministry/', 'women-ministry': '/women-ministry/', 'childrens-ministry': '/childrens-ministry/',
      'music-ministry': '/music-ministry/', 'praise-dance-ministry': '/praise-dance-ministry/', 'media-ministry': '/media-ministry/', 'usher-ministry': '/usher-ministry/',
    });
    for (const m of all) assert.equal(m.seo.canonicalPath, m.path);

    const grouped = (await request(app).get('/api/ministries?group=worship-and-praise')).body.map((m) => m.slug);
    assert.deepEqual(grouped, ['music-ministry', 'praise-dance-ministry']);

    const hub = (await request(app).get('/api/ministry-groups/worship-and-praise')).body;
    assert.equal(hub.label, 'Worship & Praise');
    assert.equal(hub.path, '/worship-and-praise/');
    assert.equal(hub.page.h1, 'Worship & Praise');
    assert.deepEqual(hub.ministries.map((m) => m.path), ['/music-ministry/', '/praise-dance-ministry/']);
    assert.equal((await request(app).get('/api/ministry-groups/nope')).status, 404);

    const music = (await request(app).get('/api/ministries/music-ministry')).body;
    assert.deepEqual(music.group, { key: 'worship-and-praise', label: 'Worship & Praise', path: '/worship-and-praise/' });
    for (const slug of ['media-ministry', 'usher-ministry']) {
      const m = await request(app).get(`/api/ministries/${slug}`);
      assert.equal(m.status, 200, `${slug} has a dedicated page`);
      assert.equal(m.body.group, null);
    }

    const home = (await request(app).get('/api/pages/home')).body;
    const hrefs = home.sections.flatMap((s) => s.ctas.map((c) => c.href));
    assert.ok(hrefs.includes('/ministries/') && hrefs.includes('/donate/') && hrefs.includes('/vision-education-mission/'));
    assert.ok(hrefs.every((h) => h.endsWith('/')), 'all internal CTA links use trailing-slash URLs');
  });

  test('event URLs follow the same style and appear in API responses and emails', async () => {
    await Event.create({ title: 'Brunch 4 Brothers', slug: 'brunch-4-brothers', startsAt: new Date(Date.now() + 864e5), status: 'published', registration: { mode: 'form' } });
    const list = (await request(app).get('/api/events')).body;
    assert.equal(list.items[0].path, '/events/brunch-4-brothers/');
    await request(app).post('/api/events/brunch-4-brothers/register').send({ name: 'Sam Weah', email: 'sam@example.com' }).expect(201);
    assert.ok(sentEmails[0].html.includes('https://cvm.example/events/brunch-4-brothers/'));
  });

  test('health endpoint and 404 handling', async () => {
    for (const path of ['/health', '/api/health']) {
      const h = await request(app).get(path);
      assert.equal(h.status, 200);
      assert.deepEqual(Object.keys(h.body).sort(), ['service', 'status', 'time', 'uptimeSeconds']);
      assert.equal(h.body.status, 'ok');
      assert.equal(h.headers['cache-control'], 'no-store');
    }
    const nf = await request(app).get('/api/nope');
    assert.equal(nf.status, 404);
    assert.ok(nf.body.error.message);
    const bad = await request(app).post('/api/contact').set('Content-Type', 'application/json').send('{bad json');
    assert.equal(bad.status, 400);
  });

  test('security headers and CORS allowlist', async () => {
    const ok = await request(app).get('/api/settings').set('Origin', 'https://cvm.example');
    assert.equal(ok.headers['access-control-allow-origin'], 'https://cvm.example');
    assert.equal(ok.headers['x-powered-by'], undefined);
    assert.ok(ok.headers['strict-transport-security']);
    assert.equal(ok.headers['x-content-type-options'], 'nosniff');
    const evil = await request(app).get('/api/settings').set('Origin', 'https://evil.example');
    assert.equal(evil.headers['access-control-allow-origin'], undefined);
  });
});
