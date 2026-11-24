import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { SITE_PATHS as P, ministryPath } from '../src/content/paths.js';
import { MINISTRIES } from '../src/content/ministries.js';

/**
 * Enforces the EXACT Content-Security-Policy that postbuild writes to dist/_headers (what
 * Netlify will serve) on every page, then exercises the integrations that load third-party
 * content: YouTube thumbnails + player, Google Maps, forms → API, admin sign-in.
 * `vite preview` ignores _headers, so the policy is injected on document responses here.
 */
const headers = fs.readFileSync(path.resolve('dist/_headers'), 'utf8');
const POLICY = headers.match(/Content-Security-Policy: (.+)/)[1]
  // Local preview is plain http; on Netlify (https) this directive is a no-op for same-origin.
  .replace(/;\s*upgrade-insecure-requests/, '');

async function withCsp(page) {
  const violations = [];
  await page.route('**/*', async (route) => {
    const req = route.request();
    if (req.resourceType() !== 'document' || !req.url().startsWith('http://localhost:4173')) return route.continue();
    const res = await route.fetch();
    return route.fulfill({ response: res, headers: { ...res.headers(), 'content-security-policy': POLICY } });
  });
  await page.exposeFunction('__cspViolation', (v) => violations.push(v));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => window.__cspViolation(`${e.effectiveDirective} blocked ${e.blockedURI} on ${location.pathname}`));
  });
  page.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy/i.test(m.text())) violations.push(m.text()); });
  return violations;
}

test('the generated policy is strict', () => {
  expect(POLICY).toContain("script-src 'self'");
  expect(POLICY).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
  expect(POLICY).toContain("object-src 'none'");
  expect(POLICY).toContain("frame-ancestors 'none'");
  expect(headers).toContain('upgrade-insecure-requests');
});

test('every public page renders with the production CSP and no violations', async ({ page }) => {
  test.setTimeout(180_000);
  const violations = await withCsp(page);
  const routes = [...Object.entries(P).filter(([k]) => k !== 'donateSuccess').map(([, p]) => p), ...MINISTRIES.map((m) => ministryPath(m.slug))];
  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator('h1')).toBeVisible();
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
    await page.waitForLoadState('networkidle');
  }
  expect(violations).toEqual([]);
});

test('YouTube thumbnails and player, Google Maps, forms and the wake-up work under the CSP', async ({ page }) => {
  test.setTimeout(90_000);
  const violations = await withCsp(page);

  await page.goto('/gallery/');
  const thumb = page.locator('.vtile img').first();
  await thumb.scrollIntoViewIfNeeded(); // thumbnails are lazy-loaded
  await expect.poll(() => thumb.evaluate((img) => (img.complete ? img.naturalWidth : 0)), { timeout: 15_000 }).toBeGreaterThan(100);
  await page.locator('.vtile-media').first().click();
  await expect(page.frameLocator('.lightbox iframe').locator('#movie_player, .html5-video-player')).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press('Escape');

  await page.goto(P.contact);
  await page.getByRole('button', { name: /Show map/ }).click();
  await expect(page.locator('.map iframe')).toHaveAttribute('src', /google\.com\/maps/);

  await page.goto(P.prayerRequests);
  await page.getByLabel('Submit anonymously').check();
  await page.getByPlaceholder('How can we pray with you?').fill(`E2E CSP prayer ${Date.now()}`);
  await page.waitForTimeout(2100); // the server rejects forms submitted faster than a person can type
  await page.getByRole('button', { name: /send prayer request/i }).click();
  await expect(page.getByRole('status')).toContainText('kept private');

  await page.goto(P.donate);
  await expect(page.locator('h1')).toBeVisible();
  await page.waitForLoadState('networkidle');

  await page.goto('/admin/');
  await expect(page.getByLabel(/email/i)).toBeVisible();
  expect(violations).toEqual([]);
});
