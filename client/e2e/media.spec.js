import { test, expect } from '@playwright/test';
import { FEATURED_VIDEOS, VIDEOS } from '../src/content/videos.js';

/** Media page — static video library from src/content/videos.js (no backend). */
test.describe('media & videos (static)', () => {
  test('featured video, BoxCast live band, categories, load more, modal player', async ({ page }) => {
    await page.goto('/gallery/');
    await expect(page.locator('h1')).toContainText('Sermons, worship');
    await expect(page.locator('.featured-copy h3')).toHaveText('YEAR-END THANKSGIVING AT CVM-GLOBAL.');
    await expect(page.locator('.featured-copy time')).toHaveCount(0); // date not verifiable → not shown
    await expect(page.locator('.media-featured iframe')).toHaveCount(0); // nothing loads from YouTube until play

    const live = page.locator('.live-band a', { hasText: 'Watch live on BoxCast' });
    await expect(live).toHaveAttribute('href', 'https://boxcast.tv/channel/ucik9qfqbnbeetqr2rwy');

    await expect(page.locator('.vtile')).toHaveCount(12);
    await page.getByRole('button', { name: /Load more \(9 more\)/ }).click();
    await expect(page.locator('.vtile')).toHaveCount(VIDEOS.length);
    await expect(page.locator('.pills .pill').first()).toHaveText(`All (${VIDEOS.length})`);
    await page.locator('.pill', { hasText: 'Special Services' }).click();
    await expect(page.locator('.vtile-title').first()).toHaveText('YEAR-END THANKSGIVING AT CVM-GLOBAL.');

    await page.locator('.vtile-media').first().click();
    const dialog = page.getByRole('dialog', { name: 'YEAR-END THANKSGIVING AT CVM-GLOBAL.' });
    await expect(dialog.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/E2INfjQpjn0\?.*autoplay=1/);
    await expect(dialog.getByRole('link', { name: 'Watch on YouTube →' })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=E2INfjQpjn0');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  for (const [i, v] of FEATURED_VIDEOS.entries()) {
    test(`requested video ${i + 1} (${v.id}) has its YouTube thumbnail and plays in the embedded player`, async ({ page }) => {
      await page.goto('/gallery/');
      const tile = page.locator('.vtile').nth(i);
      await expect(tile.locator('.vtile-title')).toHaveText(v.title);
      await tile.scrollIntoViewIfNeeded();
      const thumb = tile.locator('img');
      await expect(thumb).toHaveAttribute('src', `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`);
      await expect.poll(() => thumb.evaluate((img) => (img.complete ? img.naturalWidth : 0)), { timeout: 15_000 }).toBeGreaterThan(100);
      await tile.locator('.vtile-media').click();
      const frame = page.frameLocator('.lightbox iframe');
      await expect(page.locator('.lightbox iframe')).toHaveAttribute('src', new RegExp(`/embed/${v.id.replace(/[-_]/g, '\\$&')}\\?`));
      // YouTube's own player must load inside the embed (proves the video is public & embeddable).
      await expect(frame.locator('#movie_player, .html5-video-player')).toBeVisible({ timeout: 20_000 });
      await expect(frame.locator('.ytp-error')).toHaveCount(0);
    });
  }

  test('Media page on a phone: no horizontal scroll', async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
    await page.goto('/gallery/');
    await expect(page.locator('.vtile')).toHaveCount(12);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.close();
  });

  test('Live page and homepage keep BoxCast for live worship', async ({ page }) => {
    await page.goto('/live/');
    await expect(page.getByRole('link', { name: /Watch live on BoxCast/ })).toHaveAttribute('href', /boxcast\.tv/);
    await page.goto('/');
    await expect(page.locator('#worship .rule-head-row a')).toHaveAttribute('href', /boxcast\.tv/);
  });

  test('Photo credits page (no longer linked from the footer) lists all 19 photos with licences', async ({ page }) => {
    await page.goto('/photo-credits/');
    await expect(page.locator('.credit-row')).toHaveCount(19);
    await expect(page.locator('.credit-row', { hasText: 'Monrovia, Liberia' })).toContainText('CC BY 3.0');
    await expect(page.locator('.credit-row', { hasText: '231 Main Street, Cherry Valley' })).toContainText('© Christ Vision Ministries Global');
  });
});
