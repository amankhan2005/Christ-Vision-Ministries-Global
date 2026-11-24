import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import request from 'supertest';
import { setup, teardown, resetDb, login } from './helpers.js';
import { GalleryItem, SiteSettings } from '../models/index.js';
import { seed } from '../scripts/seed.js';
import { cleanDescription, parseChannelFeed, parseYouTubeId, setFetch, suggestCategory } from '../services/youtube.service.js';

const FEED = fs.readFileSync(new URL('./fixtures/youtube-feed.xml', import.meta.url), 'utf8');
const calls = [];
function fakeYouTube(url) {
  calls.push(url);
  const ok = (body, json = false) => ({ ok: true, status: 200, text: async () => body, json: async () => (json ? body : JSON.parse(body)) });
  if (url.includes('/feeds/videos.xml')) return ok(FEED);
  if (url.includes('/oembed')) {
    if (url.includes('NOTAVIDEO00')) return { ok: false, status: 404 };
    return ok({ title: 'Easter Sunday Service @ CVM | April 5, 2026', author_name: 'CVMGLOBAL-TRANSFORMATION BY THE WORD.' }, true);
  }
  if (url.includes('googleapis.com/youtube/v3/playlistItems')) {
    const page2 = url.includes('pageToken=P2');
    return ok({
      nextPageToken: page2 ? undefined : 'P2',
      items: page2
        ? [{ snippet: { title: 'Revival Night', channelTitle: 'CVM', description: '' }, contentDetails: { videoId: 'AAAAAAAAAA2', videoPublishedAt: '2025-01-05T10:00:00Z' } }]
        : [{ snippet: { title: 'Private video' }, contentDetails: { videoId: 'PRIVATE0001' } }, { snippet: { title: 'Sunday Worship Service @ CVM', channelTitle: 'CVM', description: 'SCRIPTURE: John 3:16' }, contentDetails: { videoId: 'AAAAAAAAAA1', videoPublishedAt: '2025-01-12T10:00:00Z' } }],
    }, true);
  }
  return { ok: false, status: 500 };
}

let app;
let auth;
before(async () => { ({ app } = await setup()); setFetch(async (url) => fakeYouTube(String(url))); });
after(async () => { setFetch(undefined); await teardown(); });
beforeEach(async () => { await resetDb(); calls.length = 0; await seed({ log: () => {} }); auth = { Authorization: `Bearer ${await login(app)}` }; });

describe('YouTube parsing (real CVM channel feed fixture)', () => {
  test('parses all 15 entries with real ids, titles and dates', () => {
    const { videos, channelTitle } = parseChannelFeed(FEED);
    assert.equal(videos.length, 15);
    assert.match(channelTitle, /CVMGLOBAL/);
    assert.deepEqual(videos[0], { youtubeId: 'sX_0fu3cBEg', title: 'Sunday Worship Service | April 26, 2026', publishedAt: videos[0].publishedAt, description: videos[0].description });
    assert.match(videos[0].publishedAt, /^2026-04-26/);
  });
  test('empty template descriptions are cleaned to nothing; real content is kept', () => {
    const { videos } = parseChannelFeed(FEED);
    assert.equal(cleanDescription(videos[0].description), '');
    assert.equal(cleanDescription('SERVICE DATE: April 5\nSCRIPTURE: John 3:16\nSPEAKER:\nOUR ADDRESS: 231 MAIN STREET\nEMAIL: x@y.org'), 'SERVICE DATE: April 5\nSCRIPTURE: John 3:16');
  });
  test('ids from every common URL form; category suggestions', () => {
    for (const u of ['https://www.youtube.com/watch?v=ovyf-oOkt4g', 'https://youtu.be/ovyf-oOkt4g', 'https://www.youtube.com/live/ovyf-oOkt4g?si=x', 'https://www.youtube.com/shorts/ovyf-oOkt4g', 'ovyf-oOkt4g']) assert.equal(parseYouTubeId(u), 'ovyf-oOkt4g');
    assert.equal(parseYouTubeId('https://example.com'), null);
    assert.equal(suggestCategory('Easter Sunday Service @ CVM'), 'special-services');
    assert.equal(suggestCategory('Good Friday Service @ CVM'), 'special-services');
    assert.equal(suggestCategory('Sunday Worship Service @ CVM | March 15, 2026'), 'sunday-services');
    assert.equal(suggestCategory('Something else'), '');
  });
});

describe('channel sync', () => {
  test('imports the feed once, publishes, categorises; re-sync adds nothing and keeps admin edits', async () => {
    const r1 = await request(app).post('/api/admin/videos/sync-youtube').set(auth);
    assert.equal(r1.status, 200);
    assert.equal(r1.body.mode, 'feed');
    assert.equal(r1.body.added, 15);
    const easter = await GalleryItem.findOne({ 'video.youtubeId': 'ovyf-oOkt4g' });
    assert.equal(easter.title, 'Easter Sunday Service @ CVM | April 5, 2026');
    assert.equal(easter.category, 'special-services');
    assert.equal(easter.status, 'published');
    assert.equal(easter.video.url, 'https://www.youtube.com/watch?v=ovyf-oOkt4g');
    assert.equal(easter.source, 'youtube-sync');
    assert.equal(easter.description, '');

    await request(app).patch(`/api/admin/gallery/${easter.id}`).set(auth).send({ title: 'Easter Sunday 2026', featured: true, category: 'sermons' }).expect(200);
    const r2 = await request(app).post('/api/admin/videos/sync-youtube').set(auth);
    assert.equal(r2.body.added, 0);
    assert.equal(r2.body.existing, 15);
    const again = await GalleryItem.findById(easter.id);
    assert.equal(again.title, 'Easter Sunday 2026', 'admin edit preserved');
    assert.equal(again.featured, true);
    assert.equal(await GalleryItem.countDocuments({ type: 'video' }), 15);
    const s = await SiteSettings.getSingleton();
    assert.match(s.youtube.lastSyncResult, /15 found, 0 added/);
  });

  test('with an API key, imports the whole channel (paginated, private videos skipped)', async () => {
    const { syncChannel } = await import('../services/youtube.service.js');
    const r = await syncChannel({ apiKey: 'test-key' });
    assert.equal(r.mode, 'api');
    assert.equal(r.found, 2);
    assert.ok(calls.some((u) => u.includes('playlistId=UU6OaHTpnRcTDO1P36ujRUSQ')));
    assert.equal((await GalleryItem.findOne({ 'video.youtubeId': 'AAAAAAAAAA1' })).description, 'SCRIPTURE: John 3:16');
    assert.equal(await GalleryItem.countDocuments({ 'video.youtubeId': 'PRIVATE0001' }), 0);
  });

  test('public video list: newest first, category filter and counts, featured', async () => {
    await request(app).post('/api/admin/videos/sync-youtube').set(auth).expect(200);
    const all = (await request(app).get('/api/gallery?type=video&limit=60')).body;
    assert.equal(all.total, 15);
    assert.equal(all.items[0].video.youtubeId, 'sX_0fu3cBEg', 'newest first');
    assert.deepEqual(all.categories.map((c) => [c.key, c.count]), [['sunday-services', 12], ['special-services', 3]]);
    const special = (await request(app).get('/api/gallery?type=video&category=special-services')).body;
    assert.deepEqual(special.items.map((v) => v.video.youtubeId).sort(), ['H7umTHAkXoU', 'ZjWhGfvmKsM', 'ovyf-oOkt4g'].sort());
    await GalleryItem.updateOne({ 'video.youtubeId': 'ovyf-oOkt4g' }, { featured: true });
    assert.equal((await request(app).get('/api/gallery?type=video&featured=true')).body.items[0].video.youtubeId, 'ovyf-oOkt4g');
  });

  test('lookup by URL uses oEmbed; duplicates are detected; bad links rejected', async () => {
    const r = await request(app).post('/api/admin/videos/lookup').set(auth).send({ url: 'https://youtu.be/ovyf-oOkt4g' });
    assert.equal(r.status, 200);
    assert.equal(r.body.title, 'Easter Sunday Service @ CVM | April 5, 2026');
    assert.equal(r.body.thumbnail, 'https://i.ytimg.com/vi/ovyf-oOkt4g/hqdefault.jpg');
    assert.equal(r.body.existingId, null);
    await request(app).post('/api/admin/videos/sync-youtube').set(auth);
    assert.ok((await request(app).post('/api/admin/videos/lookup').set(auth).send({ url: 'ovyf-oOkt4g' })).body.existingId);
    assert.equal((await request(app).post('/api/admin/videos/lookup').set(auth).send({ url: 'https://example.com/x' })).status, 400);
    assert.equal((await request(app).post('/api/admin/videos/lookup').set(auth).send({ url: 'https://youtu.be/NOTAVIDEO00' })).status, 404);
    // The same YouTube video can't be added twice.
    const dup = await request(app).post('/api/admin/gallery').set(auth).send({ type: 'video', video: { provider: 'youtube', url: 'https://youtu.be/ovyf-oOkt4g', youtubeId: 'ovyf-oOkt4g' } });
    assert.equal(dup.status, 409);
  });

  test('editors can sync; the public cannot', async () => {
    const ed = { Authorization: `Bearer ${await login(app, { role: 'editor' })}` };
    assert.equal((await request(app).post('/api/admin/videos/sync-youtube').set(ed)).status, 200);
    assert.equal((await request(app).post('/api/admin/videos/sync-youtube')).status, 401);
  });
});

describe('photo credits', () => {
  test('credited photos in use are listed for attribution', async () => {
    const img = { url: 'https://res.cloudinary.com/x/hero', alt: 'Choir in worship', credit: { source: 'stock', author: 'Jane Doe', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:X.jpg' }, focus: '50% 30%' };
    await request(app).put('/api/admin/settings').set(auth).send({ imageSlots: { 'hero-cathedral': img } }).expect(200);
    const rows = (await request(app).get('/api/credits')).body;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].author, 'Jane Doe');
    assert.equal(rows[0].license, 'CC BY-SA 4.0');
    assert.equal(rows[0].where, 'Site · hero-cathedral');
    assert.equal((await request(app).put('/api/admin/settings').set(auth).send({ imageSlots: { 'about-main': { ...img, focus: 'bad' } } })).status, 400);
  });
});
