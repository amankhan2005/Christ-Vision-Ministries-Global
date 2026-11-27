import { test, expect } from '@playwright/test';
import { SITE_PATHS as P } from '../src/content/paths.js';

/** Client-requested corrections (Nov 2026): contacts, Liberia office, Education → VEM → Contact journey, logo. */

test.describe('contact details', () => {
  test('footer: "Call us anytime" main number, Liberia office and WhatsApp; old numbers gone', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer');
    const call = footer.locator('a.footer-call');
    await expect(call).toContainText('Call us anytime');
    await expect(call).toContainText('508-455-5352');
    await expect(call).toHaveAttribute('href', 'tel:+15084555352');
    await expect(footer).toContainText('Zuo Town, Lower Margibi County, Liberia, West Africa.');
    await expect(footer.locator('a', { hasText: 'WhatsApp · +231 555 608 623' })).toHaveAttribute('href', 'https://wa.me/231555608623');
    // US address unchanged.
    await expect(footer.locator('address').first()).toContainText('231 Main Street');
    const html = await page.content();
    expect(html).not.toMatch(/774-?420-?7610|508-?873-?5711/);
    await expect(footer.locator('a', { hasText: 'Phone · 508-455-5352' })).toHaveAttribute('href', 'tel:+15084555352');
    await expect(footer.locator('a', { hasText: 'Cell · 508-873-571' })).toHaveAttribute('href', 'tel:+1508873571');
    await expect(footer).not.toContainText(/Main phone|Main ·/i);
  });

  test('contact rows on Contact page: Phone and Cell (tel:), Liberia office (maps), WhatsApp', async ({ page }) => {
    await page.goto(P.contact);
    const rows = page.locator('.contact-list');
    await expect(rows.locator('a', { hasText: /^Phone/ })).toHaveAttribute('href', 'tel:+15084555352');
    await expect(rows).not.toContainText(/Main phone/i);
    await expect(rows.locator('a', { hasText: 'Liberia office' })).toContainText('Zuo Town, Lower Margibi County, Liberia, West Africa.');
    await expect(rows.locator('a', { hasText: 'Liberia office' })).toHaveAttribute('href', /google\.com\/maps\/search\/.*Zuo%20Town/);
    await expect(rows.locator('a', { hasText: 'Liberia · WhatsApp' })).toHaveAttribute('href', 'https://wa.me/231555608623');
    await expect(rows.locator('a', { hasText: 'Cell' })).toHaveAttribute('href', 'tel:+1508873571');
    await expect(rows.locator('a', { hasText: 'Cell' })).toContainText('508-873-571');
    await expect(rows).toContainText('231 Main Street, Cherry Valley, MA 01611');
  });

  test('Liberia Branch page shows the office address with call and WhatsApp links, and links to VEM', async ({ page }) => {
    await page.goto(P.liberiaBranch);
    const office = page.locator('.office');
    await expect(office.locator('address')).toHaveText('Zuo Town, Lower Margibi County, Liberia, West Africa.');
    await expect(office.locator('a', { hasText: 'Call' })).toHaveAttribute('href', 'tel:+231555608623');
    await expect(office.locator('a', { hasText: 'WhatsApp' })).toHaveAttribute('href', 'https://wa.me/231555608623');
    await page.locator('a', { hasText: 'Vision Education Mission' }).first().click();
    await expect(page).toHaveURL(new RegExp(`${P.visionEducationMission}$`));
  });
});

test.describe('education journey', () => {
  test('homepage VEM section: prominent title under "Education That Changes Lives"; children-studying photo and strip kept', async ({ page }) => {
    await page.goto('/');
    const vem = page.locator('#vem');
    await expect(vem.locator('.eyebrow')).toHaveText(/Education That Changes Lives/i);
    await expect(vem.locator('h2.vem-title')).toHaveText('Vision Education Mission');
    await expect(vem.locator('.vem-hero [data-photo="vem-hero"] img')).toHaveAttribute('alt', /learn to read/);
    await expect(vem.locator('.vem-strip figure')).toHaveCount(3);
    await vem.locator('a', { hasText: 'Learn more' }).click();
    await expect(page).toHaveURL(new RegExp(`${P.visionEducationMission}$`));
  });

  test('Education tab → VEM page → contact form pre-set for a VEM inquiry', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.goto('/');
    await page.locator('.nav-links a', { hasText: /^Education$/ }).click();
    await expect(page).toHaveURL(new RegExp(`${P.visionEducationMission}$`));
    await expect(page.locator('h1')).toContainText('Vision Education');
    await page.locator('a', { hasText: 'Ask about VEM' }).first().click();
    await expect(page).toHaveURL(/\/contact\/\?about=vem$/);
    await expect(page.locator('.pc-h2')).toContainText('Vision Education Mission');
    await expect(page.locator('input[name="subject"]')).toHaveValue('Vision Education Mission (VEM)');
  });

  test('mobile menu also lists Education', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('.menu-btn').click();
    await page.locator('#site-menu a', { hasText: 'Education' }).click();
    await expect(page).toHaveURL(new RegExp(`${P.visionEducationMission}$`));
  });
});

test.describe('brand and photos', () => {
  test('official logo in header and footer with alt text', async ({ page }) => {
    await page.goto('/');
    for (const img of [page.locator('.brand img'), page.locator('.footer-top img')]) {
      await expect(img).toHaveAttribute('alt', 'Christ Vision Ministries Global logo');
      await img.scrollIntoViewIfNeeded(); // the footer logo is lazy-loaded
      await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
    }
  });

  test('gallery shows the church-supplied photos with alt text and captions', async ({ page }) => {
    await page.goto(P.media);
    const figs = page.locator('.masonry figure');
    await expect(figs).toHaveCount(7);
    for (const img of await figs.locator('img').all()) expect((await img.getAttribute('alt')).length).toBeGreaterThan(15);
    await expect(page.locator('.masonry figcaption', { hasText: 'Praise Dance Ministry' }).first()).toBeVisible();
  });
});

test.describe('Nov 2026 refinement', () => {
  test('"Trusted by Organizations" section shows the CVM, Microsoft and Google for Nonprofits logos, undistorted', async ({ page }) => {
    await page.goto('/');
    const sec = page.locator('#supporters');
    await expect(sec.locator('h2')).toHaveText('Trusted by Organizations Committed to Impact and Change');
    await sec.scrollIntoViewIfNeeded();
    for (const [alt, ratio] of [['Christ Vision Ministries Global logo', 1], ['Microsoft logo', 337.6 / 72], ['Google for Nonprofits logo', 1713 / 192]]) {
      const img = sec.locator(`img[alt="${alt}"]`);
      await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
      const box = await img.boundingBox();
      expect(Math.abs(box.width / box.height - ratio) / ratio, alt).toBeLessThan(0.03);
    }
  });

  test('footer: WebieApp credit linked; old photo-credits line gone', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer');
    await expect(footer.locator('.footer-credit')).toHaveText('Designed and Developed by WebieApp Solutions LLC');
    const link = footer.locator('a', { hasText: 'WebieApp Solutions LLC' });
    await expect(link).toHaveAttribute('href', 'https://www.webieapp.com/');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(footer).not.toContainText('Photo credits');
    await expect(footer).not.toContainText('· christvisionministries.org');
  });

  test('navbar logo is larger and crisp (≥ 2× source pixels), without overlapping the links', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 800 });
    await page.goto('/');
    const logo = page.locator('.brand img');
    const m = await logo.evaluate((el) => ({ w: el.getBoundingClientRect().width, nw: el.naturalWidth }));
    expect(m.w).toBeGreaterThanOrEqual(58);
    expect(m.nw / m.w).toBeGreaterThanOrEqual(3);
    const brand = await page.locator('.brand').boundingBox();
    const links = await page.locator('.nav-links').boundingBox();
    expect(brand.x + brand.width).toBeLessThan(links.x);
    await page.setViewportSize({ width: 390, height: 844 });
    expect((await logo.boundingBox()).width).toBeGreaterThanOrEqual(48);
  });

  test('white is the dominant ground: no purple section backgrounds on key pages', async ({ page }) => {
    for (const path of ['/', P.about, P.contact, P.visionEducationMission, P.liberiaBranch, P.media]) {
      await page.goto(path);
      const grounds = await page.evaluate(() => [...document.querySelectorAll('main section, footer, .page-hero:not(.has-media)')]
        .filter((el) => !el.matches('.hero, .page-hero.has-media'))
        .map((el) => getComputedStyle(el).backgroundColor));
      const rgb = (c) => (c.match(/\d+/g) || []).slice(0, 3).map(Number);
      // Purple grounds have blue clearly above green; light/neutral grounds are bright.
      for (const c of grounds) {
        const [r, g, b] = rgb(c);
        if (c === 'rgba(0, 0, 0, 0)') continue;
        expect(r + g + b, `${path}: ${c}`).toBeGreaterThan(690);
      }
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
    }
  });
});

test.describe('pastoral staff portraits', () => {
  for (const [path, min] of [['/', 2], [P.liberiaBranch, 2], [P.leadership, 2]]) {
    test(`${path}: every staff row shows a photo or a silhouette avatar, never an empty box`, async ({ page }) => {
      for (const [w, h] of [[1440, 900], [820, 1180], [390, 844]]) {
        await page.setViewportSize({ width: w, height: h });
        await page.goto(path);
        const rows = page.locator('.staff-row');
        await expect(rows.first()).toBeVisible(); // pages are lazy-loaded routes
        expect(await rows.count()).toBeGreaterThanOrEqual(min);
        for (const row of await rows.all()) {
          const name = (await row.locator('.staff-name').textContent()).trim();
          const portrait = row.locator('.staff-photo');
          await expect(portrait.locator('[data-portrait], [data-photo]'), name).toHaveCount(1);
          await expect(portrait.locator('.slot-empty')).toHaveCount(0);
          const avatar = portrait.locator('[data-portrait="avatar"]');
          if (await avatar.count()) await expect(avatar).toHaveAttribute('aria-label', new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
          const box = await portrait.boundingBox();
          expect(box.width, name).toBeGreaterThanOrEqual(60);
          expect(Math.abs(box.height / box.width - 4 / 3), name).toBeLessThan(0.02);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
      }
    });
  }
});
