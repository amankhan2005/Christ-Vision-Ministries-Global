import { test, expect } from '@playwright/test';
import { SITE_PATHS as P, ministryPath } from '../src/content/paths.js';

const MINISTRY_SLUGS = ['evangelism', 'music-ministry', 'praise-dance-ministry', 'childrens-ministry', 'women-ministry', 'men-ministry', 'media-ministry', 'usher-ministry'];
const ROUTES = [...Object.entries(P).filter(([k]) => k !== 'donateSuccess').map(([, p]) => p), ...MINISTRY_SLUGS.map(ministryPath)];

function trackErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/maps\.google|google\.com\/maps|favicon/.test(m.text())) errors.push(m.text()); });
  return errors;
}

test.describe('every public route', () => {
  for (const path of ROUTES) {
    test(`${path} renders with one H1, canonical URL and no errors`, async ({ page }) => {
      const errors = trackErrors(page);
      const res = await page.goto(path);
      expect(res.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://christvisionministries.org${path}`);
      expect(await page.title()).toMatch(/Christ Vision/);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{40,}/);
      await page.waitForLoadState('networkidle');
      expect(errors).toEqual([]);
    });
  }

  test('no horizontal scrolling on a phone, tablet or desktop', async ({ browser }) => {
    test.setTimeout(600_000);
    for (const viewport of [{ width: 320, height: 640 }, { width: 375, height: 812 }, { width: 414, height: 896 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 1280, height: 800 }, { width: 1920, height: 1080 }]) {
      const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
      for (const path of ROUTES) {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${path} @ ${viewport.width}px`).toBeLessThanOrEqual(0);
      }
      await page.close();
    }
  });

  test('unknown URLs show the 404 page', async ({ page }) => {
    await page.goto('/this-page-does-not-exist/');
    await expect(page.locator('h1')).toContainText('could not be found');
  });
});

test.describe('homepage content follows the church decisions', () => {
  test('hero, unconfirmed times, mission, ministries, leadership, events', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.hero-h1')).toHaveText(/Raising Kingdom\s*Leaders,\s*Transforming Nations/);
    await expect(page.locator('.hero-times')).toContainText('Massachusetts');
    await expect(page.locator('.hero-times')).toContainText('Time TBA');
    await expect(page.locator('body')).not.toContainText('9:30 AM');
    await expect(page.locator('body')).not.toContainText('10:00 AM');
    await expect(page.locator('.mv')).toContainText('Matthew 25:34–40');
    await expect(page.locator('.mv')).not.toContainText('25:34–37');
    await expect(page.locator('.min-item .min-name')).toHaveText(['Evangelism', 'Music Ministry', 'Praise Dance', 'VisionKids', 'Women Ministry', 'Men Ministry', 'Media Ministry', 'Usher Ministry']);
    await expect(page.locator('#leadership')).toContainText('Mother Evelyn Makor');
    await expect(page.locator('#leadership')).toContainText('Mother of the Church');
    await expect(page.locator('body')).not.toContainText('Kandakai');
    await expect(page.locator('body')).not.toContainText('88 Webster');
    await expect(page.locator('.staff-row').filter({ hasText: 'Waplo' })).toContainText('Pastor');
    await expect(page.locator('.staff-row').filter({ hasText: 'Waplo' })).not.toContainText('Senior');
    await expect(page.locator('#worship')).not.toContainText('Anniversary Celebration');
    await expect(page.locator('#worship')).not.toContainText('Revival Services');
    await expect(page.locator('footer')).toContainText('231 Main Street');
    await expect(page.locator('footer a', { hasText: 'Facebook' })).toHaveCount(0);
    await expect(page.locator('footer a', { hasText: 'Instagram' })).toHaveCount(0);
    await expect(page.locator('footer a', { hasText: 'YouTube' })).toHaveAttribute('href', /youtube\.com\/channel\/UC6OaHTpnRcTDO1P36ujRUSQ/);
    await expect(page.locator('footer a', { hasText: 'BoxCast' })).toHaveAttribute('href', /boxcast\.tv/);
    // Photos come from the frontend; only leader portraits remain placeholders.
    expect(await page.locator('.slot img').count()).toBeGreaterThanOrEqual(18);
    await expect(page.locator('.lead-portrait img')).toHaveAttribute('alt', /Pastor Moses Z\. Makor/);
    // No empty photo boxes: Apostle Waplo + Pst. Hallie show silhouette avatars until genuine portraits arrive.
    await expect(page.locator('.slot-empty')).toHaveCount(0);
    await expect(page.locator('.staff-row [data-portrait="avatar"]')).toHaveCount(2);
  });

  test('ministries index: hover swaps the arched stage; link goes to the SEO URL', async ({ page }) => {
    await page.goto('/');
    await page.locator('.min-item').filter({ has: page.locator('.min-name', { hasText: /^Men Ministry$/ }) }).hover();
    await expect(page.locator('.min-caption .min-count')).toHaveText('06 / 08');
    await expect(page.locator('.min-caption .min-title')).toHaveText('Men Ministry');
    await page.locator('.min-caption a', { hasText: 'Explore ministry' }).click();
    await expect(page).toHaveURL(/\/men-ministry\/$/);
    await expect(page.locator('h1')).toHaveText(/Men\s*Ministry/);
    await expect(page.locator('.page-hero-rule')).toContainText('Bro. Prince Gweh');
  });

  test('JSON-LD Church schema is present', async ({ page }) => {
    await page.goto('/');
    const ld = JSON.parse(await page.locator('#page-jsonld').textContent());
    expect(ld['@type']).toBe('Church');
    expect(ld.address.streetAddress).toBe('231 Main Street');
  });
});

test.describe('navigation', () => {
  test('desktop header links use sitePaths URLs', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.goto('/');
    const expected = { About: P.about, 'Our Ministries': P.ministries, Leadership: P.leadership, 'Global Presence': P.liberiaBranch, Education: P.visionEducationMission, Media: P.media, Contact: P.contact };
    for (const [label, path] of Object.entries(expected)) {
      await page.locator('.nav-links a', { hasText: new RegExp(`^${label}$`) }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.locator('h1')).toBeVisible();
    }
    await page.locator('.nav-donate').click();
    await expect(page).toHaveURL(/\/donate\/$/);
  });

  test('mobile menu opens full-screen, navigates and closes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('.nav-links')).toBeHidden();
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(page.getByRole('dialog', { name: 'Site menu' })).toBeVisible();
    await expect(page.locator('.menu-foot')).toContainText('Sunday · Massachusetts');
    await page.getByRole('dialog').getByRole('link', { name: /Leadership/ }).click();
    await expect(page).toHaveURL(/\/leadership\/$/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('every footer link resolves to a working page', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator('footer a[href^="/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
    expect(hrefs.length).toBeGreaterThan(18);
    for (const href of hrefs) {
      await page.goto(href);
      await expect(page.locator('h1'), href).not.toContainText('could not be found');
    }
  });
});

test.describe('ministry pages', () => {
  test('Worship & Praise hub groups Music and Praise Dance; breadcrumbs link back', async ({ page }) => {
    await page.goto(P.worshipAndPraise);
    await expect(page.locator('.card-title')).toHaveText(['Music Ministry', 'Praise Dance Ministry']);
    await page.locator('.card', { hasText: 'Praise Dance' }).click();
    await expect(page).toHaveURL(/\/praise-dance-ministry\/$/);
    await expect(page.locator('.crumbs')).toContainText('Worship & Praise');
    await expect(page.locator('.page-hero-rule')).toContainText('Saturdays, 11:00 am – 2:00 pm');
    await expect(page.locator('.page-hero-rule')).toContainText('Sis. Beauty Konie-Zagabe');
  });

  test('Women, Music and Media pages are complete; Media and Usher have their own pages', async ({ page }) => {
    for (const slug of ['women-ministry', 'music-ministry', 'media-ministry']) {
      await page.goto(ministryPath(slug));
      await expect(page.locator('.notice')).toHaveCount(0);
      await expect(page.locator('.prose .prose-h')).toContainText(['Our purpose', 'Our mission', 'Our vision']);
      expect(await page.locator('.prose li').count()).toBeGreaterThanOrEqual(6);
    }
    await page.goto(ministryPath('media-ministry'));
    await expect(page.locator('.prose blockquote')).toContainText('Mark 16:15');
    await page.goto(ministryPath('usher-ministry'));
    await expect(page.locator('.prose')).toContainText('first face of the church');
    await page.goto(ministryPath('childrens-ministry'));
    await expect(page.locator('h1')).toContainText('VisionKids');
    await expect(page.locator('body')).not.toContainText('252');
  });

  test('"Join this ministry" pre-fills the contact form', async ({ page }) => {
    await page.goto(ministryPath('men-ministry'));
    await page.getByRole('link', { name: /Join this ministry/ }).click();
    await expect(page).toHaveURL(/\/contact\/\?ministry=men-ministry$/);
    await expect(page.locator('.pc-h2')).toContainText('Join the Men Ministry');
    await expect(page.getByPlaceholder('How can we help?').first()).toHaveValue('Joining the Men Ministry');
  });
});

test.describe('forms against the real API', () => {
  test('anonymous prayer request is accepted', async ({ page }) => {
    await page.goto(P.prayerRequests);
    await page.getByLabel('Submit anonymously').check();
    await page.getByPlaceholder('How can we pray with you?').fill(`E2E anonymous prayer ${Date.now()}`);
    await page.waitForTimeout(2100); // the server rejects forms submitted faster than a person can type
    await page.getByRole('button', { name: /send prayer request/i }).click();
    await expect(page.getByRole('status')).toContainText('kept private');
  });

  test('contact form: browser validation, then success', async ({ page }) => {
    await page.goto(P.contact);
    await page.getByRole('button', { name: /send message/i }).click();
    await expect(page.locator('.sent')).toHaveCount(0); // required fields block submission
    await page.getByPlaceholder('Your name').fill('E2E Visitor');
    await page.getByPlaceholder('you@example.com').fill('visitor@example.com');
    await page.getByPlaceholder('How can we help?').first().fill('Planning a first visit');
    await page.getByPlaceholder('How can we help?').last().fill('What should I expect on Sunday?');
    await page.waitForTimeout(2100);
    await page.getByRole('button', { name: /send message/i }).click();
    await expect(page.getByRole('status')).toContainText('received');
  });

  test('donate: with Stripe not configured, giving is clearly unavailable (no fake checkout)', async ({ page }) => {
    await page.goto(P.donate);
    await expect(page.locator('.notice')).toContainText('not available just yet');
    await expect(page.getByRole('button', { name: /give/i })).toBeDisabled();
  });

  test('donation status page never trusts the redirect', async ({ page }) => {
    await page.goto(`${P.donateSuccess}?session_id=cs_test_${'x'.repeat(24)}`);
    await expect(page.locator('h1')).toContainText('couldn’t');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await page.goto(P.donateSuccess);
    await expect(page.locator('h1')).toContainText('Nothing');
  });

  test('events page shows the empty message when nothing is published', async ({ page }) => {
    await page.goto(P.events);
    await expect(page.locator('.empty-note').first()).toBeVisible();
  });
});

test.describe('motion', () => {
  test('loader plays once on the homepage, then the hero is revealed', async ({ browser }) => {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await expect(page.locator('.loader')).toBeVisible();
    await expect(page.locator('.loader')).toHaveCount(0, { timeout: 5000 });
    await expect(page.locator('.hero-h1 [data-line]').first()).toBeInViewport();
    await page.locator('.nav-links a', { hasText: 'About' }).click().catch(() => {});
    await page.goto(P.about);
    await expect(page.locator('.loader')).toHaveCount(0);
    await page.close();
  });

  test('scroll reveals animate in and everything is visible with reduced motion', async ({ browser }) => {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    await page.goto(P.about);
    await page.locator('.values').scrollIntoViewIfNeeded();
    await expect(page.locator('.value').first()).toHaveClass(/is-in/);
    await page.close();
    const reduced = await browser.newPage({ reducedMotion: 'reduce' });
    await reduced.goto('/');
    await expect(reduced.locator('.loader')).toHaveCount(0);
    expect(await reduced.evaluate(() => document.documentElement.classList.contains('motion-ok'))).toBe(false);
    await reduced.close();
  });
});
