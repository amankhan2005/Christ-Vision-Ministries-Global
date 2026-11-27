import { test, expect } from '@playwright/test';

/**
 * Homepage first-visit rendering with motion ENABLED — what a real visitor gets: the opening
 * loader, hero intro and scroll reveals. (The rest of the suite uses reduced motion, which
 * skips all of that and therefore could not see content stuck at opacity 0.)
 * Each scenario requires every section and every [data-reveal] block to end up visible.
 */
test.use({ reducedMotion: 'no-preference' });

const SECTIONS = ['01 Hero', '02 About', '03 Mission & Vision', '04 Ministries', '05 Global Presence', '06 Leadership', '07 Vision Education Mission', '08 Worship & Events', '09 Prayer & Contact', '10 Supporting organizations'];

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|ERR_ABORTED|maps\.google|favicon/.test(t)) errors.push(`console: ${t}`);
    if (m.type() === 'warning' && /React|Warning:/.test(t)) errors.push(`react warning: ${t}`);
  });
  return errors;
}

/** Wait out the loader, scroll the page like a visitor, then require everything visible. */
async function expectCompleteHomepage(page, { label }) {
  await expect(page.locator('h1')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.loader')).toHaveCount(0, { timeout: 15_000 });
  expect(await page.locator('main section[data-screen-label]').evaluateAll((els) => els.map((e) => e.dataset.screenLabel)), `${label}: sections`).toEqual(SECTIONS);
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += Math.round(window.innerHeight * 0.6)) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 140));
    }
  });
  await expect.poll(async () => page.evaluate(() => {
    const els = [...document.querySelectorAll('main [data-reveal]')];
    return els.filter((el) => !el.classList.contains('is-in') || parseFloat(getComputedStyle(el).opacity) < 0.99)
      .map((el) => `${el.closest('section')?.dataset.screenLabel || '?'} › ${el.tagName.toLowerCase()}.${el.className}`);
  }), { message: `${label}: blocks still hidden`, timeout: 10_000 }).toEqual([]);
  const count = await page.locator('main [data-reveal]').count();
  expect(count, `${label}: reveal blocks present`).toBeGreaterThan(30);
  await expect(page.locator('#home [data-line]').first()).toBeVisible();
}

test('first visit in a fresh browser (desktop): complete homepage, no errors', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto('/');
  await expectCompleteHomepage(page, { label: 'first visit' });
  expect(errors).toEqual([]);
  await ctx.close();
});

test('first visit on a phone (390×844, touch): complete homepage', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto('/');
  await expectCompleteHomepage(page, { label: 'mobile first visit' });
  expect(errors).toEqual([]);
  await ctx.close();
});

test('hard refresh and repeated refreshes keep the homepage complete', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); // hard refresh: bypass cache
  await page.goto('/');
  await expectCompleteHomepage(page, { label: 'initial' });
  for (let i = 1; i <= 3; i += 1) {
    await page.reload();
    await expectCompleteHomepage(page, { label: `refresh ${i}` });
  }
  expect(errors).toEqual([]);
});

test('backend unavailable (every /api request fails): static homepage still complete', async ({ page }) => {
  const errors = watchErrors(page);
  const apiCalls = [];
  await page.route('**/api/**', (route) => { apiCalls.push(new URL(route.request().url()).pathname); return route.abort('connectionrefused'); });
  await page.goto('/');
  await expectCompleteHomepage(page, { label: 'backend down' });
  expect(errors).toEqual([]);
  // Only the dynamic/background calls are attempted — no static content depends on the API.
  for (const p of apiCalls) expect(p).toMatch(/^\/api\/(health|events|announcements)\b/);
});

test('backend sleeping (Render cold start: API hangs): homepage renders without waiting', async ({ page }) => {
  await page.route('**/api/**', () => { /* never answer — like a cold start */ });
  const t0 = Date.now();
  await page.goto('/', { waitUntil: 'load' });
  await expectCompleteHomepage(page, { label: 'cold start' });
  expect(Date.now() - t0, 'not blocked by the pending API').toBeLessThan(30_000);
});

test('slow connection (≈1.6 Mbps, 560 ms latency): complete homepage', async ({ page }) => {
  test.setTimeout(120_000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 560, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await page.goto('/', { timeout: 90_000 });
  await expectCompleteHomepage(page, { label: 'slow network' });
});

test('navigate away and back, and open the homepage directly from another page', async ({ page }) => {
  await page.goto('/about/');
  await expect(page.locator('h1')).toBeVisible();
  await page.locator('header a[href="/"]').first().click();
  await expect(page).toHaveURL(/\/$/);
  await expectCompleteHomepage(page, { label: 'client-side navigation to home' });
  await page.goto('/contact/');
  await page.goBack();
  await expectCompleteHomepage(page, { label: 'browser back to home' });
});
