import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { SITE, telHref, whatsappHref } from '../src/content/site.js';
import { MINISTRIES } from '../src/content/ministries.js';
import { LEADERS } from '../src/content/leaders.js';
import { PAGES } from '../src/content/pages.js';
import { PHOTOS, widthsFor, CAPTIONS } from '../src/content/photos.js';
import { GALLERY_PHOTOS } from '../src/content/gallery.js';
import { NAV_LINKS } from '../src/components/nav.js';
import { FEATURED_VIDEOS, VIDEOS, VIDEO_CATEGORIES } from '../src/content/videos.js';
import * as clientPaths from '../src/content/paths.js';
import * as serverPaths from '../../server/config/sitePaths.js';

const CONTENT_DIR = path.resolve(__dirname, '../src/content');
const allContentText = fs.readdirSync(CONTENT_DIR).map((f) => fs.readFileSync(path.join(CONTENT_DIR, f), 'utf8')).join('\n');

describe('static content follows the church decisions', () => {
  test('unconfirmed Sunday times are not shipped in the frontend', () => {
    expect(SITE.serviceTimes.find((t) => t.region === 'massachusetts').time).toBe('');
    expect(SITE.serviceTimes.find((t) => t.region === 'liberia').time).toBe('');
    // Not even present in the source (comments mention them only in words).
    expect(allContentText).not.toMatch(/time:\s*'9:30|time:\s*'10:00/);
  });
  test('no invented social links; BoxCast for live, YouTube for recordings', () => {
    expect(SITE.social.facebook).toBe('');
    expect(SITE.social.instagram).toBe('');
    expect(SITE.liveStream.url).toBe('https://boxcast.tv/channel/ucik9qfqbnbeetqr2rwy');
    expect(SITE.social.youtube).toMatch(/UC6OaHTpnRcTDO1P36ujRUSQ$/);
  });
  test('ministries: design order, complete pages, VisionKids without 252 Kids', () => {
    expect(MINISTRIES.map((m) => m.slug)).toEqual(['evangelism', 'music-ministry', 'praise-dance-ministry', 'childrens-ministry', 'women-ministry', 'men-ministry', 'media-ministry', 'usher-ministry']);
    // Women, Music and Media now have complete pages: intro, purpose, mission, vision, focus areas/activities.
    for (const slug of ['women-ministry', 'music-ministry', 'media-ministry']) {
      const body = MINISTRIES.find((m) => m.slug === slug).body;
      expect(body.length, slug).toBeGreaterThan(1800);
      for (const h of ['## Our purpose', '## Our mission', '## Our vision']) expect(body, `${slug} ${h}`).toContain(h);
      expect(body).toMatch(/## Key (focus areas|ministry activities)/);
    }
    for (const m of MINISTRIES) expect(m.body.length, m.slug).toBeGreaterThan(0);
    const kids = MINISTRIES.find((m) => m.slug === 'childrens-ministry');
    expect(kids.name).toBe('VisionKids');
    expect(JSON.stringify(kids)).not.toMatch(/252/);
    expect(MINISTRIES.every((m) => m.homeBlurbIsDraft)).toBe(true);
  });
  test('leadership per decisions; no stand-in portraits', () => {
    const l = LEADERS.map((x) => `${x.honorific} ${x.name}: ${x.role}`);
    expect(l).toContain('Mother Evelyn Makor: Mother of the Church');
    expect(l).toContain('Apostle S. Melvin Waplo: Pastor, Liberia');
    expect(l.join()).not.toMatch(/Kandakai/);
    expect(LEADERS.every((x) => x.photo === null)).toBe(true);
  });
  test('mission scripture is Matthew 25:34–40', () => {
    expect(JSON.stringify(PAGES.home)).toContain('Matthew 25:34–40');
    expect(JSON.stringify(PAGES)).not.toContain('25:34–37');
  });
  test('official mission and vision statements are used verbatim everywhere', () => {
    const MISSION = 'To serve humanity with Christ-like compassion by providing support to the marginalized, while empowering communities through faith-based outreach, education, and spiritual discipleship rooted in the Word of God.';
    const VISION = 'To build a world transformed by spiritual integrity and empowered by the global spread of the Gospel — where every life touched becomes a vessel for change.';
    const plain = (t) => t.replace(/\*/g, '');
    const mv = PAGES.home.sections.find((s) => s.key === 'mission-vision').items;
    expect(plain(mv.find((i) => i.title === 'Our Mission').body)).toBe(MISSION);
    expect(plain(mv.find((i) => i.title === 'Our Vision').body)).toBe(VISION);
    const vm = PAGES['vision-mission'].sections;
    expect(vm.find((s) => s.key === 'mission').body).toBe(MISSION);
    expect(vm.find((s) => s.key === 'vision').body).toBe(VISION);
    const all = JSON.stringify(PAGES);
    expect(all).not.toMatch(/love of mankind|under-privileged|as Christ has commanded us/);
  });
});

describe('photos are local files with credits', () => {
  test('every photo has alt text, a focal point, a credit and all generated files on disk', () => {
    const dir = path.resolve(__dirname, '../public/images/photos');
    expect(Object.keys(PHOTOS)).toHaveLength(19);
    for (const [key, p] of Object.entries(PHOTOS)) {
      expect(p.alt.length, key).toBeGreaterThan(15);
      expect(p.focus).toMatch(/^\d+% \d+%$/);
      expect(['stock', 'church']).toContain(p.credit.source);
      if (key === 'lead-makor') expect(p.credit.source).toBe('church'); // genuine, church-supplied portrait only
      // Client-supplied genuine photos replaced stock in these slots (Nov 2026).
      if (['place-ma', 'about-detail', 'ministry-praise-dance', 'ministry-men'].includes(key)) expect(p.credit.source, key).toBe('church');
      if (p.credit.source === 'stock') expect(p.credit.license).toMatch(/^CC/);
      for (const w of widthsFor(p)) for (const ext of ['avif', 'webp']) expect(fs.existsSync(path.join(dir, `${key}-${w}.${ext}`)), `${key}-${w}.${ext}`).toBe(true);
    }
  });
  test('every ministry points at an existing photo', () => {
    for (const m of MINISTRIES) expect(PHOTOS[m.photo], m.slug).toBeTruthy();
  });
});

describe('videos', () => {
  test('the six requested videos, by exact YouTube ID, first and unique', () => {
    expect(FEATURED_VIDEOS.map((v) => v.id)).toEqual(['E2INfjQpjn0', 'le1kixcFv4A', 'WCX9Xtrs_Xw', 'hNixLXm9EH0', '-1126JHhzLA', '7-705NdkbzE']);
    expect(VIDEOS.slice(0, 6).map((v) => v.id)).toEqual(FEATURED_VIDEOS.map((v) => v.id));
    expect(new Set(VIDEOS.map((v) => v.id)).size).toBe(VIDEOS.length);
    expect(FEATURED_VIDEOS.every((v) => v.publishedAt === null)).toBe(true); // dates not verifiable → none shown
    expect(FEATURED_VIDEOS[3].title).toBe('Watch Video 4');
  });
  test('categories referenced by videos exist', () => {
    const keys = new Set(VIDEO_CATEGORIES.map((c) => c.key));
    for (const v of VIDEOS) if (v.category) expect(keys.has(v.category), v.id).toBe(true);
  });
});

test('frontend and API URL maps stay identical', () => {
  expect(clientPaths.SITE_PATHS).toEqual(serverPaths.SITE_PATHS);
  expect(clientPaths.LEGACY_REDIRECTS).toEqual(serverPaths.LEGACY_REDIRECTS);
  expect(clientPaths.ministryPath('x')).toBe(serverPaths.ministryPath('x'));
});

test('US English: no British spellings in website text', () => {
  const files = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(jsx?|css)$/.test(e.name) && files.push(path.join(d, e.name))));
  walk(path.resolve(__dirname, '../src'));
  const british = /\b(organis(e|ed|ing|ation)s?|colour(s|ed|-graded)?|programmes?|centre[sd]?|favourite|honour(ed|s)?|behaviour|licences?|catalogue|travelled|recognis(e|ed)|realis(e|ed)|optimis(e|ed|ing)|authoris(e|ed)|whilst|enquir(y|ies)|neighbour|judgement|in hospital)\b/i;
  const hits = [];
  for (const f of files) fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const m = line.match(british);
    if (m) hits.push(`${path.relative(process.cwd(), f)}:${i + 1}: ${m[0]}`);
  });
  expect(hits).toEqual([]);
});

describe('client corrections (Nov 2026)', () => {
  test('contact numbers exactly as supplied: phone, cell, Liberia WhatsApp', () => {
    expect(SITE.contact.phone).toBe('508-455-5352');
    expect(telHref(SITE.contact.phone)).toBe('tel:+15084555352');
    // Shown exactly as supplied (client instruction); 9 digits, so it stays flagged and is never "completed".
    expect(SITE.contact.mobile).toBe('508-873-571');
    expect(SITE.unconfirmed.mobile.supplied).toBe(SITE.contact.mobile);
    expect(SITE.liberia.whatsapp).toBe('+231 555 608 623');
    expect(whatsappHref(SITE.liberia.whatsapp)).toBe('https://wa.me/231555608623');
    expect(telHref(SITE.liberia.phone)).toBe('tel:+231555608623');
    const everything = allContentText + JSON.stringify(PAGES);
    expect(everything).not.toMatch(/774-?420-?7610|508-?873-?5711/);
  });
  test('Liberia office address is exact and separate from the US address', () => {
    expect(SITE.liberia.address).toBe('Zuo Town, Lower Margibi County, Liberia, West Africa.');
    expect(SITE.contact.addressLine).toBe('231 Main Street');
    expect(SITE.contact.city).toBe('Cherry Valley');
  });
  test('Education nav tab and homepage VEM section lead to the Vision Education Mission page', () => {
    expect(NAV_LINKS.find((l) => l.label === 'Education').href).toBe(clientPaths.SITE_PATHS.visionEducationMission);
    const vem = PAGES.home.sections.find((s) => s.key === 'vem');
    expect(vem.eyebrow).toBe('Education That Changes Lives');
    expect(vem.title).toBe('Vision Education Mission');
    expect(vem.ctas.map((c) => c.href)).toContain(clientPaths.SITE_PATHS.visionEducationMission);
  });
  test('the children-studying photo and the educational strip photos are kept', () => {
    expect(PHOTOS['vem-hero'].alt).toMatch(/learn to read/);
    for (const k of ['vem-1', 'vem-2', 'vem-3']) expect(PHOTOS[k], k).toBeTruthy();
  });
  test('no "Main phone" label and no old footer photo-credits line in the source', () => {
    const src = (d) => fs.readdirSync(d, { recursive: true }).filter((f) => /\.(jsx?|css)$/.test(f)).map((f) => fs.readFileSync(path.join(d, f), 'utf8')).join('\n');
    const all = src(path.resolve(__dirname, '../src'));
    expect(all).not.toMatch(/Main phone|Main ·/i);
    expect(all).not.toContain('Photo credits</Link> · christvisionministries.org');
    expect(all).toContain('https://www.webieapp.com/');
  });
  test('founder caption is exact and only attached where explicitly assigned', () => {
    expect(CAPTIONS.founderWithChildren2018).toBe('Founder Moses with City of Vision Sponsored Children in 2018, Logan Town, Liberia.');
    const captioned = Object.values(PHOTOS).filter((p) => p.caption === CAPTIONS.founderWithChildren2018);
    for (const p of captioned) expect(p.credit.source).toBe('church');
  });
  test('gallery shows genuine church photos with alt text, and the files exist', () => {
    expect(GALLERY_PHOTOS.length).toBeGreaterThan(0);
    for (const g of GALLERY_PHOTOS) {
      expect(g.alt.length).toBeGreaterThan(15);
      expect(fs.existsSync(path.resolve(__dirname, '../public', `.${g.src}`))).toBe(true);
    }
  });
});
