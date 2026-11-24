import { test, expect } from '@playwright/test';
import { SITE_PATHS as P, ministryPath } from '../src/content/paths.js';
import { MINISTRIES } from '../src/content/ministries.js';

/**
 * Architecture guarantees: static content and images come from the frontend.
 * The only API calls a public page may make are functional/dynamic ones.
 */
const STATIC = [P.home, P.about, P.visionMission, P.leadership, P.ministries, P.worshipAndPraise, P.liberiaBranch, P.visionEducationMission, P.media, P.live, P.prayerRequests, P.contact, P.photoCredits, ...MINISTRIES.map((m) => ministryPath(m.slug))];
const ALLOWED = [/^\/api\/events\b/, /^\/api\/announcements\b/, /^\/api\/health$/]; // dynamic content + backend wake-up
const FORBIDDEN = /^\/api\/(settings|pages|ministries|ministry-groups|leaders|gallery|credits)\b/;

test('static pages make no content API calls', async ({ page }) => {
  test.setTimeout(120_000);
  const calls = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/')) calls.push(`${u.pathname}${u.search}`); });
  for (const path of STATIC) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  expect(calls.filter((c) => FORBIDDEN.test(c))).toEqual([]);
  expect(calls.filter((c) => !ALLOWED.some((re) => re.test(c)))).toEqual([]);
});

test('every photograph loads from the frontend (/images/photos/), AVIF/WebP, fully decoded', async ({ page }) => {
  test.setTimeout(120_000);
  const external = [];
  page.on('request', (r) => { if (r.resourceType() === 'image') { const u = new URL(r.url()); if (!['localhost', 'i.ytimg.com'].includes(u.hostname)) external.push(r.url()); } });
  for (const path of [P.home, P.about, P.liberiaBranch, P.visionEducationMission, P.live, P.photoCredits, ...MINISTRIES.map((m) => ministryPath(m.slug))]) {
    await page.goto(path);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
    const imgs = await page.locator('.slot img').evaluateAll((els) => els.map((i) => ({ src: i.currentSrc, ok: i.complete && i.naturalWidth > 0 })));
    for (const i of imgs) {
      expect(new URL(i.src).pathname, `${path}`).toMatch(/^\/images\/photos\/[a-z0-9-]+-\d+\.(avif|webp)$/);
      expect(i.ok, `${path} ${i.src}`).toBe(true);
    }
  }
  expect(external).toEqual([]);
});

test('static pages render fully with the backend switched off', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('.hero-h1')).toContainText('Raising Kingdom');
  await expect(page.locator('.min-item')).toHaveCount(8);
  await expect(page.locator('#leadership')).toContainText('Mother Evelyn Makor');
  await expect(page.locator('#worship .empty-note')).toBeVisible(); // events degrade gracefully
  await page.goto(ministryPath('praise-dance-ministry'));
  await expect(page.locator('.page-hero-rule')).toContainText('Sis. Beauty Konie-Zagabe');
  await page.goto(P.media);
  await expect(page.locator('.vtile')).toHaveCount(12);
});

test('no photograph is repeated within a page', async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of [P.home, P.about, P.visionMission, P.leadership, P.ministries, P.worshipAndPraise, P.liberiaBranch, P.visionEducationMission, P.media, P.live, P.contact, ...MINISTRIES.map((m) => ministryPath(m.slug))]) {
    await page.goto(path);
    const keys = await page.locator('[data-photo]').evaluateAll((els) => els.map((e) => e.dataset.photo));
    const dupes = keys.filter((k, i) => keys.indexOf(k) !== i);
    expect(dupes, path).toEqual([]);
  }
});

test('performance: hero loads eagerly with high priority, below-the-fold images are lazy, heavy media waits', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="preload"][as="image"]')).toHaveCount(1);
  const hero = page.locator('.hero .slot img');
  await expect(hero).toHaveAttribute('loading', 'eager');
  await expect(hero).toHaveAttribute('fetchpriority', 'high');
  for (const sel of ['#about .slot img', '#global .slot img', '#vem .slot img', '#worship .slot img']) {
    await expect(page.locator(sel).first(), sel).toHaveAttribute('loading', 'lazy');
  }
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.goto(P.contact);
  await expect(page.locator('.map iframe')).toHaveCount(0); // Google Maps loads only on request
  await page.getByRole('button', { name: /Show map/ }).click();
  await expect(page.locator('.map iframe')).toHaveAttribute('src', /google\.com\/maps/);
});

test('fonts and images are self-hosted (no Google Fonts requests)', async ({ page }) => {
  const thirdParty = [];
  page.on('request', (r) => { const h = new URL(r.url()).hostname; if (/fonts\.(googleapis|gstatic)\.com/.test(h)) thirdParty.push(r.url()); });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(thirdParty).toEqual([]);
  expect(await page.evaluate(() => document.fonts.check('400 20px "Cormorant Garamond"') && document.fonts.check('500 14px "Hanken Grotesk"'))).toBe(true);
});

test('hero copy never slides under the header on short phones', async ({ browser }) => {
  for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 640 }, { width: 375, height: 667 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    await page.goto('/');
    const { navBottom, eyebrowTop } = await page.evaluate(() => ({ navBottom: document.querySelector('.nav').getBoundingClientRect().bottom, eyebrowTop: document.querySelector('.hero-eyebrow').getBoundingClientRect().top }));
    expect(eyebrowTop, `${viewport.width}x${viewport.height}`).toBeGreaterThan(navBottom + 8);
    await page.close();
  }
});

test('homepage wakes the backend once in the background; cooldown prevents repeats', async ({ page }) => {
  const health = [];
  page.on('request', (r) => { if (new URL(r.url()).pathname === '/api/health') health.push({ method: r.method(), at: Date.now() }); });
  const t0 = Date.now();
  await page.goto('/');
  await expect(page.locator('.hero-h1')).toBeVisible(); // page renders without waiting for the API
  await expect.poll(() => health.length, { timeout: 10_000 }).toBe(1);
  expect(health[0].method).toBe('GET');
  // Navigation, reloads and other pages within the cooldown do not ping again.
  await page.goto('/about/');
  await page.goto('/donate/');
  await page.reload();
  await page.goto('/');
  await page.waitForTimeout(2500);
  expect(health.length).toBe(1);
  expect(await page.evaluate(() => Number(localStorage.getItem('cvm-api-wake-at')))).toBeGreaterThanOrEqual(t0);
});

test('the site stays fully usable when the wake-up request fails', async ({ page }) => {
  await page.route('**/api/health', (route) => route.abort());
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/');
  await expect(page.locator('.hero-h1')).toBeVisible();
  await page.waitForTimeout(2000);
  expect(errors).toEqual([]);
});
