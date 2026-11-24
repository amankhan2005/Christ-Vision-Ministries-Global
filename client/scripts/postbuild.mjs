/**
 * Post-build for Netlify (all data comes from the frontend's own src/content/):
 *  1. dist/<route>/index.html for every public route with that page's <title>,
 *     description, canonical and Open Graph tags (correct SEO without JavaScript).
 *  2. sitemap.xml (static routes + ministry pages).
 *  3. _redirects (legacy 301s + SPA fallback) and robots.txt.
 *  4. _headers with the Content-Security-Policy (API origin from VITE_API_URL).
 * On Netlify, non-production deploys (staging branch, previews) are noindexed, and a
 * production build that points at a missing/insecure/staging API fails.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { SITE_PATHS as P, LEGACY_REDIRECTS, ministryPath } from '../src/content/paths.js';
import { PAGES } from '../src/content/pages.js';
import { MINISTRIES } from '../src/content/ministries.js';
import { PHOTOS, photoUrl, widthsFor } from '../src/content/photos.js';
import { buildCsp, checkDeployContext } from './security-headers.mjs';

const DIST = path.resolve('dist');
const SITE = (process.env.VITE_SITE_URL || 'https://christvisionministries.org').replace(/\/$/, '');
const BRAND = 'Christ Vision Ministries Global';
const seo = (slug) => PAGES[slug]?.seo || {};

const deploy = checkDeployContext({ context: process.env.CONTEXT, apiUrl: process.env.VITE_API_URL, siteEnv: process.env.VITE_SITE_ENV });
if (deploy.errors.length) {
  console.error(`[postbuild] Refusing to finish the ${process.env.CONTEXT} build:\n  - ${deploy.errors.join('\n  - ')}`);
  process.exit(1);
}

const routes = [
  { path: P.home, ...seo('home') },
  { path: P.about, ...seo('about') },
  { path: P.visionMission, ...seo('vision-mission') },
  { path: P.leadership, ...seo('leadership') },
  { path: P.ministries, ...seo('ministries') },
  { path: P.worshipAndPraise, ...seo('worship-and-praise') },
  { path: P.liberiaBranch, ...seo('liberia-branch') },
  { path: P.visionEducationMission, ...seo('vision-education-mission') },
  { path: P.contact, ...seo('contact') },
  { path: P.prayerRequests, ...seo('prayer-requests') },
  { path: P.events, title: 'Events | Christ Vision Ministries', description: 'Upcoming services, gatherings and events at Christ Vision Ministries Global in Cherry Valley, MA and Liberia.' },
  { path: P.media, title: 'Media – Sermons, Worship & Live Stream | Christ Vision Ministries', description: 'Watch Sunday services, sermons and special services from Christ Vision Ministries Global, join our live broadcast on BoxCast, and browse photos.' },
  { path: P.live, title: 'Live Worship | Christ Vision Ministries', description: 'Watch Christ Vision Ministries Global services live on BoxCast, and catch up on sermons on YouTube.' },
  { path: P.donate, title: 'Donate | Christ Vision Ministries', description: 'Give securely to Christ Vision Ministries Global — one-time or monthly — and support worship, ministry and the Vision Education Mission.' },
  { path: P.photoCredits, title: 'Photo credits | Christ Vision Ministries', description: 'Credits and licenses for photographs used on the Christ Vision Ministries Global website.' },
  { path: P.donateSuccess, title: 'Thank you | Christ Vision Ministries', description: 'Thank you for your gift to Christ Vision Ministries Global.', noindex: true },
  ...MINISTRIES.map((m) => ({ path: ministryPath(m.slug), ...m.seo })),
];

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const template = await fs.readFile(path.join(DIST, 'index.html'), 'utf8');

function render(r) {
  const title = r.title?.includes('Christ Vision') ? r.title : `${r.title} | ${BRAND}`;
  const url = `${SITE}${r.path}`;
  let html = template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(r.description)}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(r.description)}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`);
  if (SITE !== 'https://christvisionministries.org') html = html.replaceAll('https://christvisionministries.org', SITE);
  if (r.noindex) html = html.replace('</head>', '    <meta name="robots" content="noindex, nofollow" />\n  </head>');
  if (r.path === P.home) {
    // LCP: start fetching the hero photograph before JavaScript runs (AVIF, responsive).
    const hero = PHOTOS['hero-cathedral'];
    const set = widthsFor(hero).map((w) => `${photoUrl('hero-cathedral', w, 'avif')} ${w}w`).join(', ');
    html = html.replace('</head>', `    <link rel="preload" as="image" type="image/avif" imagesrcset="${set}" imagesizes="100vw" fetchpriority="high" />\n  </head>`);
  }
  return html;
}

for (const r of routes) {
  if (!r.title || !r.description) throw new Error(`Missing SEO data for ${r.path}`);
  const file = r.path === '/' ? path.join(DIST, 'index.html') : path.join(DIST, r.path, 'index.html');
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, render(r));
}

const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
  .filter((r) => !r.noindex)
  .map((r) => `  <url><loc>${SITE}${r.path}</loc><lastmod>${today}</lastmod></url>`)
  .join('\n')}\n</urlset>\n`;
await fs.writeFile(path.join(DIST, 'sitemap.xml'), sitemap);

await fs.writeFile(path.join(DIST, '_redirects'), [
  '# Legacy URLs from the old site (SEO document) — permanent redirects',
  ...LEGACY_REDIRECTS.map((x) => `${x.from}  ${x.to}  301!`),
  '',
  '# Single-page app fallback (admin, event pages, 404s)',
  '/*  /index.html  200',
  '',
].join('\n'));
await fs.writeFile(path.join(DIST, 'robots.txt'), deploy.noindex
  ? 'User-agent: *\nDisallow: /\n' // staging / preview deploys must never be indexed
  : `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /donate/success/\n\nSitemap: ${SITE}/sitemap.xml\n`);

const csp = buildCsp({ apiUrl: process.env.VITE_API_URL });
await fs.writeFile(path.join(DIST, '_headers'), [
  '# Generated by scripts/postbuild.mjs — edit scripts/security-headers.mjs, not this file.',
  '/*',
  `  Content-Security-Policy: ${csp}`,
  ...(deploy.noindex ? ['  X-Robots-Tag: noindex, nofollow'] : []),
  '',
].join('\n'));
console.info(`[postbuild] ${routes.length} route HTML files, sitemap.xml (${routes.filter((r) => !r.noindex).length} URLs), _redirects, robots.txt, _headers${deploy.noindex ? ' (noindex: non-production context)' : ''}`);
